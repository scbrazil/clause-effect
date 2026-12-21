import { Router } from "express";
import type { EmbeddingProvider } from "../../src/embeddings/types";
import type { ChunkStore } from "../../src/storage/ChunkStore";
import { retrieveFromStore } from "../../src/retrieval/retrieveFromStore";
import { parseQueryRequest } from "./parseQueryRequest";

interface RetrievalRouteDependencies {
	store: ChunkStore,
	provider: EmbeddingProvider;
	documentIds: string[];
}

export const createRetrievalRouter = ({
	store,
	provider,
	documentIds,
}: RetrievalRouteDependencies) => {
	const router = Router();

	router.post('/', async (request, response) => {
		const parsed = parseQueryRequest(request.body);

		if (!parsed.ok) {
			return response.status(400).json({ error: parsed.error });
		}

		try {
			const results = await retrieveFromStore(
				parsed.query,
				provider,
				store,
				documentIds,
				parsed.topK,
			)

			return response.json({
				results: results.map(({ chunk, score}) => ({
					chunkId: chunk.id,
					documentId: chunk.documentId,
					versionId: chunk.versionId,
					text: chunk.text,
					startOffset: chunk.startOffset,
					endOffset: chunk.endOffset,
					sectionHeading: chunk.sectionHeading,
					score,
				})),
			});
		} catch {
			return response.status(500).json({ error: 'Retrieval failed.' })
		}
	});

	return router;
};
