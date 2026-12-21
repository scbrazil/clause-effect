import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import type { EmbeddingProvider } from '../../src/embeddings/types';
import type { GeneratedAnswer, GenerationProvider } from '../../src/generation/types';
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

const createTestApp = (
	searchResults: ChunkSearchResult[] = [{ chunk, score: 0.82 }],
	includeGenerationProvider = true,
	generatedAnswer: GeneratedAnswer = {
		status: 'answered',
		answer: 'The agreement excludes indirect damages.',
		citedChunkIds: [chunk.id],
	},
) => {
	const embedQuery = vi.fn(async () => [0.1, 0.2]);
	const search = vi.fn(async () => searchResults);
	const generateAnswer = vi.fn(async () => generatedAnswer);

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

	const app = createApp({
		store,
		provider: embeddingProvider,
		generationProvider: includeGenerationProvider
			? generationProvider
			: undefined,
		documentIds: ['contract-1'],
	});

	return { app, embedQuery, search, generateAnswer };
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
