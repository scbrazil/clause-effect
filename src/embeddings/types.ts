export interface EmbeddingModelInfo {
	provider: string;
	model: string;
	revision: string;
	dimensions: number;
	configuration: Record<string, string | number | boolean>;
}

export interface EmbeddingProvider {
	readonly modelInfo: EmbeddingModelInfo;
	embedDocuments(texts: string[]): Promise<number[][]>;
	embedQuery(text: string): Promise<number[]>;
}

export interface EmbeddedChunk {
	chunkId: string;
	vector: number[];
	model: EmbeddingModelInfo;
}
