import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import type { EmbeddingProvider } from '../../src/embeddings/types';
import type {
	AnswerVerification,
	AnswerVerifier,
	GeneratedAnswer,
	GenerationProvider,
} from '../../src/generation/types';
import type { TextChunk } from '../../src/ingestion/chunkText';
import type {
	ChunkSearchResult,
	ChunkStore,
} from '../../src/storage/ChunkStore';

const chunk: TextChunk = {
	id: 'version-1:0',
	documentId: 'contract-1',
	versionId: 'version-1',
	index: 0,
	text: 'Neither party is liable for indirect damages.',
	startOffset: 0,
	endOffset: 45,
	sectionHeading: 'Limitation of Liability',
};

const modelInfo = {
	provider: 'test',
	model: 'test-embedding-model',
	revision: '1',
	dimensions: 2,
	configuration: {},
};

const answerVerification: AnswerVerification = {
	claims: [
		{
			claim: 'Neither party may recover indirect damages.',
			status: 'unclear',
			reviewedChunkIds: [chunk.id],
			evidence: [
				{
						spanIds: [`${chunk.id}:sentence:0`],
					relation: 'context',
				},
			],
			explanation: 'The excerpt does not address whether other remedies apply.',
		},
	],
};

const createTestApp = (
	searchResults: ChunkSearchResult[] = [{ chunk, score: 0.82 }],
	includeGenerationProvider = true,
	generatedAnswer: GeneratedAnswer = {
		status: 'answered',
		answer: 'The agreement excludes indirect damages.',
		citedChunkIds: [chunk.id],
	},
	includeAnswerVerifier = false,
	verificationResult: AnswerVerification = answerVerification,
) => {
	const embedQuery = vi.fn(async () => [0.1, 0.2]);
	const search = vi.fn(async () => searchResults);
	const generateAnswer = vi.fn(async () => generatedAnswer);
	const verifyAnswer = vi.fn(async () => verificationResult);

	const embeddingProvider: EmbeddingProvider = {
		modelInfo,
		embedDocuments: async () => [],
		embedQuery,
	};

	const store: ChunkStore = {
		save: async () => {},
		search,
	};

	const generationProvider: GenerationProvider = { generateAnswer };
	const answerVerifier: AnswerVerifier = { verifyAnswer };

	const app = createApp({
		store,
		provider: embeddingProvider,
		generationProvider: includeGenerationProvider
			? generationProvider
			: undefined,
		answerVerifier: includeAnswerVerifier ? answerVerifier : undefined,
		documentIds: ['contract-1'],
	});

	return { app, embedQuery, search, generateAnswer, verifyAnswer };
};

const postAnswer = async (
	app: ReturnType<typeof createApp>,
	body: unknown,
) => {
	const server = app.listen(0, '127.0.0.1');

	await new Promise<void>((resolve, reject) => {
		server.once('error', reject);
		server.once('listening', resolve);
	});

	try {
		const address = server.address();

		if (!address || typeof address === 'string') {
			throw new Error('Could not determine the test server address.');
		}

		const response = await fetch(
			`http://127.0.0.1:${address.port}/api/answer`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body),
			},
		);

		return {
			status: response.status,
			body: await response.json(),
		};
	} finally {
		await new Promise<void>((resolve, reject) => {
			server.close((error) => {
				if (error) reject(error);
				else resolve();
			});
		});
	}
};

describe('POST /api/answer', () => {
	it('retrieves excerpts, generates an answer, and returns the sources', async () => {
		const { app, embedQuery, search, generateAnswer } = createTestApp();

		const result = await postAnswer(app, {
			query: 'Who pays for indirect damages?',
			topK: 2,
		});

		expect(result.status).toBe(200);
		expect(result.body).toMatchObject({
			answer: 'The agreement excludes indirect damages.',
			sources: [
				{
					chunkId: chunk.id,
					documentId: chunk.documentId,
					versionId: chunk.versionId,
					sectionHeading: chunk.sectionHeading,
					score: 0.82,
				},
			],
			verification: { status: 'not_run', claims: [] },
		});

		expect(embedQuery).toHaveBeenCalledWith(
			'Who pays for indirect damages?',
		);
		expect(search).toHaveBeenCalledWith({
			queryVector: [0.1, 0.2],
			modelInfo,
			documentIds: ['contract-1'],
			topK: 2,
		});
		expect(generateAnswer).toHaveBeenCalledWith({
			question: 'Who pays for indirect damages?',
			contextChunks: [
				{
					chunkId: chunk.id,
					sectionHeading: chunk.sectionHeading,
					text: chunk.text,
				},
			],
		});
	});

	it('returns verification findings with exact source offsets', async () => {
		const { app, verifyAnswer } = createTestApp(
			undefined,
			true,
			undefined,
			true,
		);

		const result = await postAnswer(app, {
			query: 'What is the liability exclusion?',
		});

		expect(result.status).toBe(200);
		expect(result.body).toMatchObject({
			verification: {
				status: 'needs_review',
				claims: [
					{
						claim: 'Neither party may recover indirect damages.',
						status: 'unclear',
						explanation:
							'The excerpt does not address whether other remedies apply.',
						evidence: [
							{
								spanIds: [`${chunk.id}:sentence:0`],
								relation: 'context',
								spans: [
									{
										spanId: `${chunk.id}:sentence:0`,
										chunkId: chunk.id,
										documentId: chunk.documentId,
										versionId: chunk.versionId,
										sectionHeading: chunk.sectionHeading,
										text: chunk.text,
										startOffset: chunk.startOffset,
										endOffset: chunk.endOffset,
									},
								],
							},
						],
					},
				],
			},
		});

		expect(verifyAnswer).toHaveBeenCalledWith({
			question: 'What is the liability exclusion?',
			answer: 'The agreement excludes indirect damages.',
			contextSpans: [
				{
					spanId: `${chunk.id}:sentence:0`,
					chunkId: chunk.id,
					documentId: chunk.documentId,
					versionId: chunk.versionId,
					sectionHeading: chunk.sectionHeading,
					text: chunk.text,
					startOffset: chunk.startOffset,
					endOffset: chunk.endOffset,
				},
			],
		});
	});

	it('flags a contradicted claim and returns the contradicting passage', async () => {
		const contradictedVerification: AnswerVerification = {
			claims: [
				{
					claim: 'Customer may recover indirect damages.',
					status: 'contradicted',
					reviewedChunkIds: [chunk.id],
					evidence: [
						{
							spanIds: [`${chunk.id}:sentence:0`],
							relation: 'contradicts',
						},
					],
					explanation:
						'The excerpt says neither party is liable for indirect damages.',
				},
			],
		};

		const { app } = createTestApp(
			undefined,
			true,
			{
				status: 'answered',
				answer: 'Customer may recover indirect damages.',
				citedChunkIds: [chunk.id],
			},
			true,
			contradictedVerification,
		);

		const result = await postAnswer(app, {
			query: 'Can Customer recover indirect damages?',
		});

		expect(result.status).toBe(200);
		expect(result.body).toMatchObject({
			answer: 'Customer may recover indirect damages.',
			verification: {
				status: 'needs_review',
				claims: [
					{
						status: 'contradicted',
						explanation:
							'The excerpt says neither party is liable for indirect damages.',
						evidence: [
							{
								spanIds: [`${chunk.id}:sentence:0`],
								relation: 'contradicts',
								spans: [
									{
										spanId: `${chunk.id}:sentence:0`,
										chunkId: chunk.id,
										documentId: chunk.documentId,
										versionId: chunk.versionId,
										sectionHeading: chunk.sectionHeading,
										text: chunk.text,
										startOffset: chunk.startOffset,
										endOffset: chunk.endOffset,
									},
								],
							},
						],
					},
				],
			},
		});
	});

	it('returns multiple cited spans in original document order', async () => {
		const repeatedText = `${chunk.text} ${chunk.text}`;
		const repeatedChunk: TextChunk = {
			...chunk,
			text: repeatedText,
			endOffset: chunk.startOffset + repeatedText.length,
		};
		const repeatedVerification: AnswerVerification = {
			claims: [
				{
					claim: 'Neither party may recover indirect damages.',
					status: 'unclear',
					reviewedChunkIds: [repeatedChunk.id],
					evidence: [
						{
							spanIds: [
								`${repeatedChunk.id}:sentence:1`,
								`${repeatedChunk.id}:sentence:0`,
							],
							relation: 'context',
						},
					],
					explanation: 'The quote occurs more than once in the excerpt.',
				},
			],
		};
		const { app } = createTestApp(
			[{ chunk: repeatedChunk, score: 0.82 }],
			true,
			undefined,
			true,
			repeatedVerification,
		);

		const result = await postAnswer(app, {
			query: 'What does this section say?',
		});

		expect(result.status).toBe(200);
		expect(result.body).toMatchObject({
			verification: {
				claims: [
					{
						evidence: [
							{
								spanIds: [
									`${repeatedChunk.id}:sentence:0`,
									`${repeatedChunk.id}:sentence:1`,
								],
								spans: [
									{
										spanId: `${repeatedChunk.id}:sentence:0`,
										startOffset: repeatedChunk.startOffset,
										text: chunk.text,
									},
									{
										spanId: `${repeatedChunk.id}:sentence:1`,
										startOffset: repeatedChunk.startOffset + chunk.text.length + 1,
										text: chunk.text,
									},
								],
							},
						],
					},
				],
			},
		});
	});

	it('rejects citations to chunks that were not retrieved', async () => {
		const { app, generateAnswer } = createTestApp(
			undefined,
			true,
			{
				status: 'answered',
				answer: 'The agreement excludes indiret damages.',
				citedChunkIds: ['made-up-chunk-id'],
			},
		);

		const result = await postAnswer(app, {
			query: 'Who pays for indiret damages?',
		});

		expect(result.status).toBe(502);
		expect(result.body).toEqual({
			error: 'Generation returned invalid source references.',
		});
		expect(generateAnswer).toHaveBeenCalled();
	});

	it('returns the generated answer when retrieved evidence is insufficient', async () => {
		const { app, generateAnswer } =
			createTestApp(
				undefined,
				true,
				{
					status: 'insufficient_evidence',
					answer: 'The retrieved excerpt does not say who pays.',
					citedChunkIds: [],
				},
			);

			const result = await postAnswer(app, {
				query: 'Who pays for indirect damages?',
			});

			expect(result.status).toBe(200);
			expect(result.body).toEqual({
				status: 'insufficient_evidence',
				answer: 'The retrieved excerpt does not say who pays.',
				citedChunkIds: [],
				sources: [],
				verification: { status: 'not_run', claims: [] },
			});
			expect(generateAnswer).toHaveBeenCalled();
	});

	it('returns 503 when generation is not configured', async () => {
		const { app, search, generateAnswer } = createTestApp(
			undefined,
			false,
		);

		const result = await postAnswer(app, {
			query: 'Who pays for indirect damages?',
		});

		expect(result.status).toBe(503);
		expect(result.body).toEqual({
			error: 'Answer generation is not configured.',
		});
		expect(search).not.toHaveBeenCalled();
		expect(generateAnswer).not.toHaveBeenCalled();
	});

	it('returns a no-evidence answer when retrieval finds no chunks', async () => {
		const { app, generateAnswer } = createTestApp([]);

		const result = await postAnswer(app, {
			query: 'What does the agreement say about llamas?',
		});

		expect(result.status).toBe(200);
		expect(result.body).toEqual({
			status: 'insufficient_evidence',
			answer:
				'I could not find relevant agreement excerpts to answer this question.',
			citedChunkIds: [],
			sources: [],
				verification: { status: 'not_run', claims: [] },
		});
		expect(generateAnswer).not.toHaveBeenCalled();
	});

	it('rejects an empty query', async () => {
		const { app, search, generateAnswer } = createTestApp();

		const result = await postAnswer(app, { query: '   ' });

		expect(result.status).toBe(400);
		expect(result.body).toEqual({
			error: 'query must be non-empty text.',
		});
		expect(search).not.toHaveBeenCalled();
		expect(generateAnswer).not.toHaveBeenCalled();
	});
});
