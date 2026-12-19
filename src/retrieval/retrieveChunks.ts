import type { EmbeddingProvider, EmbeddedChunk } from '../embeddings/types';
import type { TextChunk } from '../ingestion/chunkText';
import { rankChunks } from './rankChunks';

export interface RetrievedChunk {
	chunk: TextChunk;
	score: number;
}

export const retrieveChunks = async (
	queryText: string,
	provider: EmbeddingProvider,
	candidateChunks: TextChunk[],
	candidateEmbeddings: EmbeddedChunk[],
	topK: number,
): Promise<RetrievedChunk[]> => {
	if (!queryText.trim()) {
		throw new RangeError('Query text cannot be empty.');
	}

	if (!Number.isInteger(topK) || topK <= 0) {
		throw new RangeError('topK must be a positive integer.');
	}

	const chunksById = new Map(
		candidateChunks.map((chunk) => [chunk.id, chunk]),
	)

	if (chunksById.size !== candidateChunks.length) {
		throw new Error('Candidate chunks contain duplicate IDs.');
	}

	const candidateIds = new Set(chunksById.keys());
	const scopedEmbeddings = candidateEmbeddings.filter((embedding) =>
		candidateIds.has(embedding.chunkId),
	)

	if (scopedEmbeddings.length === 0) return [];

	const queryVector = await provider.embedQuery(queryText);
	const rankedChunks = rankChunks(
		queryVector,
		provider.modelInfo,
		scopedEmbeddings,
		topK,
	);

	return rankedChunks.map(({ chunkId, score }) => {
		const chunk = chunksById.get(chunkId);

		if (!chunk) {
			throw new Error(`Ranked chunk ${chunkId} has no matching source chunk.`);
		}

		return { chunk, score };
	});
};