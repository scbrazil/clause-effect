import type { EmbeddingProvider } from '../embeddings/types';
import type { ChunkStore } from '../storage/ChunkStore';
import { retrieveChunks } from './retrieveChunks';

export const retrieveFromStore = async (
	queryText: string,
	provider: EmbeddingProvider,
	store: ChunkStore,
	documentIds: string[],
	topK: number,
) => {
	const requestedDocumentIds = new Set(documentIds);
	const records = await store.getByDocumentIds(documentIds);

	const scopedRecords = records.filter((record) =>
		requestedDocumentIds.has(record.chunk.documentId),
	);

	return retrieveChunks(
		queryText,
		provider,
		scopedRecords.map((record) => record.chunk),
		scopedRecords.map((record) => record.embedding),
		topK,
	);
};
