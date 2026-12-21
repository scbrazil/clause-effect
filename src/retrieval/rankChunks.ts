import type {
	EmbeddedChunk,
	EmbeddingModelInfo,
} from '../embeddings/types';
import { cosineSimilarity } from './cosineSimilarity';

export interface RankedChunk {
	chunkId: string;
	score: number;
}

export const rankChunks = (
	queryVector: number[],
	queryModelInfo: EmbeddingModelInfo,
	embeddedChunks: EmbeddedChunk[],
	topK: number,
): RankedChunk[] => {
	if (!Number.isInteger(topK) || topK <= 0) {
		throw new RangeError('topK must be a positive integer.');
	}

	if (queryVector.length !== queryModelInfo.dimensions) {
		throw new RangeError(
			`Query vector has ${queryVector.length} dimensions; expected ${queryModelInfo.dimensions}.`,
		);
	}

	cosineSimilarity(queryVector, queryVector);

	const rankedChunks = embeddedChunks.map((embeddedChunk) => {
		const { model } = embeddedChunk;

		const sameConfiguration =
			Object.keys(model.configuration).length ===
				Object.keys(queryModelInfo.configuration).length &&
			Object.entries(model.configuration).every(
				([key, value]) => queryModelInfo.configuration[key] === value,
			);

		if (
			model.provider !== queryModelInfo.provider ||
			model.model !== queryModelInfo.model ||
			model.dimensions !== queryModelInfo.dimensions ||
			model.revision !== queryModelInfo.revision ||
			!sameConfiguration
		) {
			throw new Error(
				`Chunk ${embeddedChunk.chunkId} was embedded with an incompatible model.`,
			);
		}

		return {
			chunkId: embeddedChunk.chunkId,
			score: cosineSimilarity(queryVector, embeddedChunk.vector),
		};
	});

	return rankedChunks
		.sort(
			(left, right) =>
				right.score - left.score ||
			left.chunkId.localeCompare(right.chunkId),
		)
		.slice(0, topK);
};
