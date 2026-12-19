export interface EmbeddingModelInfo {
	provider: string;
	model: string;
	dimensions: number;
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
