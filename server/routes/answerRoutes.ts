import { Router } from "express";
import type { EmbeddingProvider } from "../../src/embeddings/types";
import type { GenerationProvider } from "../../src/generation/types";
import type { ChunkStore } from "../../src/storage/ChunkStore";
import { retrieveFromStore } from "../../src/retrieval/retrieveFromStore";
import { parseQueryRequest } from "./parseQueryRequest";

interface AnswerRouteDependencies {
	store: ChunkStore;
	embeddingProvider: EmbeddingProvider;
	generationProvider?: GenerationProvider;
	documentIds: string[];
}

export const createAnswerRouter = ({
	store,
	embeddingProvider,
	generationProvider,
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
				.json({ error: 'Answer generation is not configured.'});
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
					answer: 'I could not find relevant agreement excerpts to answer this question.',
					citedChunkIds: [],
					sources: [],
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
			const retrievedChunkIds = new Set(results.map(({ chunk}) => chunk.id));

			if ((
				generated.status === 'answered' &&
				citedChunkIds.length === 0) ||
				citedChunkIds.some((chunkId) =>
				!retrievedChunkIds.has(chunkId))
			) {
				return response
					.status(502)
					.json({ error: 'Generation returned invalid source references.'});
			}

			const sources = results.filter(({ chunk }) =>
				citedChunkIds.includes(chunk.id)).map(({ chunk, score}) => ({
					chunkId: chunk.id,
					documentId: chunk.documentId,
					versionId: chunk.versionId,
					text: chunk.text,
					startOffset: chunk.startOffset,
					endOffset: chunk.endOffset,
					sectionHeading: chunk.sectionHeading,
					score,
				})
			);

			return response.json({
				status: generated.status,
				answer: generated.answer,
				citedChunkIds,
				sources,
			});
		} catch {
			return response.status(500).json({ error: 'Answer generation failed.'});
		}
	});

	return router;
};
