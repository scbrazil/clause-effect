import {
	pipeline,
	type FeatureExtractionPipeline,
} from '@huggingface/transformers';
import type {
	EmbeddingModelInfo,
	EmbeddingProvider,
} from './types';

const MODEL_ID = 'onnx-community/all-MiniLM-L6-v2-ONNX';
const DIMENSIONS = 384;
const MODEL_REVISION = 'main';
const POOLING = 'mean';
const NORMALIZE = true;

export class LocalEmbeddingProvider implements EmbeddingProvider {
	readonly modelInfo: EmbeddingModelInfo = {
		provider: 'huggingface-transformers',
		model: MODEL_ID,
		revision: MODEL_REVISION,
		dimensions: DIMENSIONS,
		configuration: {
			pooling: POOLING,
			normalize: NORMALIZE,
		},
	};

	private extractorPromise?: Promise<FeatureExtractionPipeline>;

	private getExtractor(): Promise<FeatureExtractionPipeline> {
		this.extractorPromise ??= pipeline(
			'feature-extraction',
			MODEL_ID,
		{ revision: MODEL_REVISION },
		);
		return this.extractorPromise;
	}

	async embedDocuments(texts: string[]): Promise<number[][]> {
		if (texts.length === 0) return [];

		if (texts.some((text) => !text.trim())) {
			throw new RangeError(
				'Embedding inputs cannot be empty or whitespace-only.',
			);
		}

		const extractor = await this.getExtractor();
		const output = await extractor(texts, {
			pooling: POOLING,
			normalize: NORMALIZE,
		});
		const vectors: unknown = output.tolist();

		if (!Array.isArray(vectors) || vectors.length !== texts.length) {
			throw new Error('The local model returned an unexpected number of vectors');
		}

		return vectors.map((vector: unknown) => {
			if (
				!Array.isArray(vector) ||
				vector.length !== DIMENSIONS ||
				!vector.every(
					(value): value is number =>
						typeof value === 'number' && Number.isFinite(value),
				)
			) {
				throw new Error(
					`The local model must return finite vectors with ${DIMENSIONS} dimensions.`,
				);
			}

			return [...vector];
		});
	}

	async embedQuery(text: string): Promise<number[]> {
		const [vector] = await this.embedDocuments([text]);

		if (!vector) {
			throw new Error('The local model returned no vector for the query.');
		}

		return vector;
	}
}