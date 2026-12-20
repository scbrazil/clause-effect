import type {
	EmbeddingModelInfo,
	EmbeddingProvider,
} from '../types';

export class MockEmbeddingProvider implements EmbeddingProvider {
	readonly modelInfo: EmbeddingModelInfo = {
		provider: 'mock',
		model: 'keyword-vector-v1',
		revision: 'v1',
		dimensions: 3,
		configuration: {
			strategy: 'keyword-rules',
		},
	};

	async embedDocuments(texts: string[]): Promise<number[][]> {
		return texts.map((text) => this.vectorFor(text));
	}

	async embedQuery(text: string): Promise<number[]> {
		return this.vectorFor(text);
	}

	private vectorFor(text: string): number[] {
		const normalizedText = text.toLowerCase();

		if (/\b(liability|liable|damages|fraud|misconduct)\b/.test(normalizedText)) {
			return [0, 1, 0];
		}

		if (/\b(indemnif\w*|claim|loss(?:es)?|breach)\b/.test(normalizedText)) {
			return [1, 0, 0];
		}

		return [0, 0, 1];
	}
}
