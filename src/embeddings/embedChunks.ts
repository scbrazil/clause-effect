import type { TextChunk } from '../ingestion/chunkText';
import type { EmbeddedChunk, EmbeddingProvider } from './types';

export const embedChunks = async (
	chunks: TextChunk[],
	provider: EmbeddingProvider,
): Promise<EmbeddedChunk[]> => {
	const { dimensions } = provider.modelInfo;

	if (!Number.isInteger(dimensions) || dimensions <= 0) {
		throw new RangeError('Embedding dimensions must be a positive integer.');
	}

	if (chunks.length === 0) return [];

	const vectors = await provider.embedDocuments(
		chunks.map((chunk) => chunk.text),
	);

	if (vectors.length !== chunks.length) {
		throw new Error(
			`Provider returned ${vectors.length} vectors for ${chunks.length} chunks.`,
		);
	}

	return chunks.map((chunk, index) => {
		const vector = vectors[index];

		if (!Array.isArray(vector) || vector.length !== dimensions) {
			throw new Error(
				`Embedding for chunk ${chunk.id} must have ${dimensions} dimensions.`,
			);
		}

		if (!vector.every(Number.isFinite)) {
			throw new Error(
				`Embedding for chunk ${chunk.id} contains a non-finite value.`,
			);
		}

		return {
			chunkId: chunk.id,
			vector: [...vector],
			model: { ...provider.modelInfo },
		};
	});
};
