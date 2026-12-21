import express from 'express';
import type { EmbeddingProvider } from '../src/embeddings/types';
import type { ChunkStore } from '../src/storage/ChunkStore';
import { retrieveFromStore } from '../src/retrieval/retrieveFromStore';

interface AppDependencies {
	store: ChunkStore;
	provider: EmbeddingProvider;
	documentIds: string[];
}

export const createApp = ({
	store,
	provider,
	documentIds,
}: AppDependencies) => {
	const app = express();

	app.use(express.json({ limit: '32kb' }));

	app.get('/health', (_request, response) => {
		response.json({ status: 'ok' });
	});

	app.post('/api/retrieval', async (request, response) => {
		const body: unknown = request.body;

		if (body === null || typeof body !== 'object' || Array.isArray(body)) {
			return response.status(400).json({ error: 'Request body must be an object.' });
		}

		const { query, topK: requestedTopK } = body as {
			query?: unknown;
			topK?: unknown;
		};

		if (typeof query !== 'string' || !query.trim()) {
			return response.status(400).json({ error: 'query must be non-empty text.' });
		}

		const topK = requestedTopK === undefined ? 3 : requestedTopK;

		if (
			typeof topK !== 'number' ||
			!Number.isInteger(topK) ||
			topK <= 0 ||
			topK > 20
		) {
			return response.status(400).json({ error: 'topK must be an integer from 1 to 20.' });
		}

		try {
			const results = await retrieveFromStore(
				query,
				provider,
				store,
				documentIds,
				topK,
			)

			return response.json({
				results: results.map(({ chunk, score }) => ({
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
			return response.status(500).json({ error: 'Retrieval failed.' });
		}
	});

	return app;
}
