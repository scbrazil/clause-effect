import type { EmbeddingProvider } from '../embeddings/types';
import type { ChunkStore } from '../storage/ChunkStore';

export const retrieveFromStore = async (
	queryText: string,
	provider: EmbeddingProvider,
	store: ChunkStore,
	documentIds: string[],
	topK: number,
) => {
	if (!queryText.trim()) {
		throw new RangeError('Query text cannot be empty.');
	}

	if (!Number.isInteger(topK) || topK <= 0) {
		throw new RangeError('topK must be a positive integer.');
	}

	if (documentIds.length === 0) return [];

	const queryVector = await provider.embedQuery(queryText);

	return store.search({
		queryVector,
		modelInfo: provider.modelInfo,
		documentIds,
		topK
	});
};
