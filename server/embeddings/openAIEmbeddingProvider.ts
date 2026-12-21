import type OpenAI from 'openai';
import type {
	EmbeddingModelInfo,
	EmbeddingProvider
} from '../../src/embeddings/types';

type OpenAIEmbeddingsClient = Pick<OpenAI, 'embeddings'>;

export interface OpenAIEmbeddingProviderOptions {
	model?: string;
	dimensions?: number;
}

const MAX_TOKENS_PER_INPUT = 8_192;
const MAX_TOKENS_PER_REQUEST = 300_000;
const MAX_INPUTS_PER_REQUEST = Math.floor(
	MAX_TOKENS_PER_REQUEST / MAX_TOKENS_PER_INPUT,
);

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
	readonly modelInfo: EmbeddingModelInfo;

	constructor(
		private readonly client: OpenAIEmbeddingsClient,
		options: OpenAIEmbeddingProviderOptions = {},
	) {
		const model = options.model ?? 'text-embedding-3-small';
		const dimensions = options.dimensions ?? 1_536;

		if (!model.trim()) {
			throw new RangeError('Embedding model name cannot be empty.');
		}

		if (!Number.isInteger(dimensions) || dimensions <= 0) {
			throw new RangeError(
				'Embedding dimensions must be a positive integer.',
			);
		}

		this.modelInfo = {
			provider: 'openai',
			model,
			revision: 'provider-managed',
			dimensions,
			configuration: {
				encodingFormat: 'float',
			},
		};
	}

	async embedDocuments(texts: string[]): Promise<number[][]> {
		if (texts.length === 0) return [];

		if (texts.some((text) => !text.trim())) {
			throw new RangeError(
				'Embedding inputs cannot be empty or whitespace-only.',
			);
		}

		const vectors: number[][] = [];
		
		for (
			let start = 0;
			start < texts.length;
			start += MAX_INPUTS_PER_REQUEST
		) {
			const batch = texts.slice(
				start,
				start + MAX_INPUTS_PER_REQUEST,
			);

			const response = await this.client.embeddings.create({
				model: this.modelInfo.model,
				input: batch,
				dimensions: this.modelInfo.dimensions,
				encoding_format: 'float',
			});

			const orderedEmbeddings = [...response.data].sort(
				(left, right) => left.index - right.index,
			);

			if (orderedEmbeddings.length !== batch.length) {
				throw new Error(
					`OpenAI returned ${orderedEmbeddings.length} embeddings for ${batch.length} inputs.`,
				);
			}

			for (const [index, item] of orderedEmbeddings.entries()) {
				if (item.index !== index) {
					throw new Error(
						'OpenAI returned missing or duplicate embedding indexes.',
					);
				}

				if (item.embedding.length !== this.modelInfo.dimensions) {
					throw new Error(
						`OpenAI returned ${item.embedding.length} dimensions; expected ${this.modelInfo.dimensions}.`,
					);
				}

				if (!item.embedding.every(Number.isFinite)) {
					throw new Error(
						'OpenAI returned an embedding with a non-finite value.',
					);
				}

				vectors.push([...item.embedding]);
			}
		}

		return vectors;
	}

	async embedQuery(text: string): Promise<number[]> {
		const [vector] = await this.embedDocuments([text]);

		if (!vector) {
			throw new Error('OpenAI returned no embedding for the query.');
		}

		return vector;
	}
}