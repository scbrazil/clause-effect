import { Router } from 'express';
import type { EmbeddingProvider } from '../../src/embeddings/types';
import type {
	AnswerVerifier,
	GenerationProvider,
} from '../../src/generation/types';
import type { ChunkStore } from '../../src/storage/ChunkStore';
import { createVerificationSpans } from '../../src/generation/createVerificationSpans';
import { retrieveFromStore } from '../../src/retrieval/retrieveFromStore';
import { parseQueryRequest } from './parseQueryRequest';

interface AnswerRouteDependencies {
	store: ChunkStore;
	embeddingProvider: EmbeddingProvider;
	generationProvider?: GenerationProvider;
	answerVerifier?: AnswerVerifier;
	documentIds: string[];
}

const notRunVerification = {
	status: 'not_run' as const,
	claims: [],
};

export const createAnswerRouter = ({
	store,
	embeddingProvider,
	generationProvider,
	answerVerifier,
	documentIds,
}: AnswerRouteDependencies) => {
	const router = Router();

	router.post('/', async (request, response) => {
		const parsed = parseQueryRequest(request.body);

		if (!parsed.ok) {
			return response.status(400).json({ error: parsed.error });
		}

		if (!generationProvider) {
			return response
				.status(503)
				.json({ error: 'Answer generation is not configured.' });
		}

		try {
			const results = await retrieveFromStore(
				parsed.query,
				embeddingProvider,
				store,
				documentIds,
				parsed.topK,
			);

			if (results.length === 0) {
				return response.json({
					status: 'insufficient_evidence',
					answer:
						'I could not find relevant agreement excerpts to answer this question.',
					citedChunkIds: [],
					sources: [],
					verification: notRunVerification,
				});
			}

			const generated = await generationProvider.generateAnswer({
				question: parsed.query,
				contextChunks: results.map(({ chunk }) => ({
					chunkId: chunk.id,
					sectionHeading: chunk.sectionHeading,
					text: chunk.text,
				})),
			});

			const citedChunkIds = [...new Set(generated.citedChunkIds)];
			const retrievedChunkIds = new Set(
				results.map(({ chunk }) => chunk.id),
			);

			if (
				(generated.status === 'answered' && citedChunkIds.length === 0) ||
				citedChunkIds.some((chunkId) => !retrievedChunkIds.has(chunkId))
			) {
				return response
					.status(502)
					.json({ error: 'Generation returned invalid source references.' });
			}

			const citedResults = results.filter(({ chunk }) =>
				citedChunkIds.includes(chunk.id),
			);
			const sources = citedResults.map(({ chunk, score }) => ({
				chunkId: chunk.id,
				documentId: chunk.documentId,
				versionId: chunk.versionId,
				text: chunk.text,
				startOffset: chunk.startOffset,
				endOffset: chunk.endOffset,
				sectionHeading: chunk.sectionHeading,
				score,
			}));

			const verificationSpans = createVerificationSpans(
				citedResults.map(({ chunk }) => ({
					chunkId: chunk.id,
					documentId: chunk.documentId,
					versionId: chunk.versionId,
					sectionHeading: chunk.sectionHeading,
					text: chunk.text,
					startOffset: chunk.startOffset,
				})),
			);

			const verification =
				generated.status === 'answered' && answerVerifier
					? await answerVerifier.verifyAnswer({
							question: parsed.query,
							answer: generated.answer,
							contextSpans: verificationSpans,
						})
					: undefined;

			const spansById = new Map(
				verificationSpans.map((span) => [span.spanId, span]),
			);
			const verificationClaims = verification?.claims.map((claim) => ({
				...claim,
				evidence: claim.evidence.map((evidence) => {
					const spans = evidence.spanIds
						.map((spanId) => spansById.get(spanId))
						.filter((span) => span !== undefined)
						.sort((first, second) => first.startOffset - second.startOffset);

					if (spans.length !== evidence.spanIds.length) {
						throw new Error(
							'Verification evidence references an unknown span.',
						);
					}

					return {
						...evidence,
						spanIds: spans.map(({ spanId }) => spanId),
						spans: spans.map((span) => ({
							spanId: span.spanId,
							chunkId: span.chunkId,
							documentId: span.documentId,
							versionId: span.versionId,
							sectionHeading: span.sectionHeading,
							text: span.text,
							startOffset: span.startOffset,
							endOffset: span.endOffset,
						})),
					};
				}),
			}));

			const verificationStatus = !verification
				? 'not_run'
				: verification.claims.some((claim) => claim.status !== 'supported')
					? 'needs_review'
					: 'no_dispute_detected';

			return response.json({
				status: generated.status,
				answer: generated.answer,
				citedChunkIds,
				sources,
				verification: {
					status: verificationStatus,
					claims: verificationClaims ?? [],
				},
			});
		} catch {
			return response.status(500).json({
				error: 'Answer generation or verification failed.',
			});
		}
	});

	return router;
};
