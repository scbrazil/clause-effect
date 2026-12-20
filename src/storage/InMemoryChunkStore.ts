import { rankChunks } from '../retrieval/rankChunks';
import type {
	ChunkSearchOptions,
	ChunkSearchResult,
	ChunkStore,
	StoredChunk
} from "./ChunkStore";

export class InMemoryChunkStore implements ChunkStore {
	private readonly records = new Map<string, StoredChunk>();

	async save(records: StoredChunk[]): Promise<void> {
		for (const record of records) {
			if (record.chunk.id !== record.embedding.chunkId) {
				throw new Error(
					`Chunk ID ${record.chunk.id} does not match embedding ID ${record.embedding.chunkId}.`,
				);
			}
		}

		for (const record of records) {
			this.records.set(record.chunk.id, record);
		}
	}

	async getByDocumentIds(documentIds: string[]): Promise<StoredChunk[]> {
		const requestedIds = new Set(documentIds);

		return [...this.records.values()].filter((record) =>
			requestedIds.has(record.chunk.documentId),
		);
	}

	async search({
		queryVector,
		modelInfo,
		documentIds,
		topK,
	}: ChunkSearchOptions): Promise<ChunkSearchResult[]> {
		const records = await this.getByDocumentIds(documentIds);
		const ranked = rankChunks(
			queryVector,
			modelInfo,
			records.map(({ embedding }) => embedding),
			topK,
		);

		const recordsByChunkId = new Map(
			records.map((record) => [record.chunk.id, record]),
		);

		return ranked.map(({ chunkId, score }) => {
			const record = recordsByChunkId.get(chunkId);

			if (!record) {
				throw new Error(`Ranked chunk ${chunkId} has no stored record.`);
			}

			return { chunk: record.chunk, score };
		})
	}
}
