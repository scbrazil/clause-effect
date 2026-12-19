import type { EmbeddedChunk } from "../embeddings/types";
import type { TextChunk } from "../ingestion/chunkText";

export interface StoredChunk {
	chunk: TextChunk;
	embedding: EmbeddedChunk;
}

export interface ChunkStore {
	save(records: StoredChunk[]): Promise<void>;
	getByDocumentIds(documentIds: string[]): Promise<StoredChunk[]>;
}