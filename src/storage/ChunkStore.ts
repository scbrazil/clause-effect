import type {
	EmbeddedChunk,
	EmbeddingModelInfo
} from "../embeddings/types";
import type { TextChunk } from "../ingestion/chunkText";

export interface StoredChunk {
	chunk: TextChunk;
	embedding: EmbeddedChunk;
}

export interface ChunkSearchOptions {
	queryVector: number[];
	modelInfo: EmbeddingModelInfo;
	documentIds: string[];
	topK: number;
}

export interface ChunkSearchResult {
	chunk: TextChunk;
	score: number;
}

export interface ChunkStore {
	save(records: StoredChunk[]): Promise<void>;
	search(options: ChunkSearchOptions): Promise<ChunkSearchResult[]>;
}