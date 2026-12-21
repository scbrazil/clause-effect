import { describe, expect, it, vi } from 'vitest';
import type { TextChunk } from '../ingestion/chunkText';
import type { EmbeddingProvider, EmbeddedChunk } from '../embeddings/types';
import { retrieveChunks } from './retrieveChunks';

const modelInfo = {
	provider: 'test-provider',
	model: 'test-model',
	revision: 'test-v1',
	dimensions: 2,
	configuration: {},
};

const chunks: TextChunk[] = [
	{
		id: 'chunk-a',
		documentId: 'doc-1',
		versionId: 'version-1',
		index: 0,
		text: 'First clause',
		startOffset: 0,
		endOffset: 12,
	},
	{
		id: 'chunk-b',
		documentId: 'doc-1',
		versionId: 'version-1',
		index: 1,
		text: 'Second clause',
		startOffset: 13,
		endOffset: 26,
	},
];

const embeddings: EmbeddedChunk[] = [
	{ chunkId: 'chunk-a', vector: [1, 0], model: modelInfo },
	{ chunkId: 'chunk-b', vector: [0, 1], model: modelInfo },
	{ chunkId: 'unrelated-chunk', vector: [1, 0], model: modelInfo },
];

const createProvider = (): EmbeddingProvider => ({
	modelInfo,
	embedDocuments: vi.fn(),
	embedQuery: vi.fn().mockResolvedValue([1, 0]),
});

describe('retrieveChunks', () => {
	it('returns ranked source chunks with their scores', async () => {
		const provider = createProvider();

		const results = await retrieveChunks(
			'payment terms',
			provider,
			chunks,
			embeddings,
			2,
		);

		expect(results.map(({ chunk }) => chunk.id)).toEqual([
			'chunk-a',
			'chunk-b',
		]);
		expect(results[0].chunk).toEqual(chunks[0]);
		expect(results[0].score).toBeCloseTo(1);
		expect(results[1].score).toBeCloseTo(0);
		expect(provider.embedQuery).toHaveBeenCalledOnce();
		expect(provider.embedQuery).toHaveBeenCalledWith('payment terms');
	});

	it('returns no results and does not embed the query when there are no candidates', async () => {
		const provider = createProvider();

		const results = await retrieveChunks(
			'payment terms',
			provider,
			[],
			embeddings,
			2,
		);

		expect(results).toEqual([]);
		expect(provider.embedQuery).not.toHaveBeenCalled();
	});

	it('rejects blank query text', async () => {
		const provider = createProvider();

		await expect(
			retrieveChunks('   ', provider, chunks, embeddings, 2),
		).rejects.toThrow(RangeError);
	});

	it('rejects duplicate candidate chunk IDs', async () => {
		const provider = createProvider();

		await expect(
			retrieveChunks(
				'payment terms',
				provider,
				[chunks[0], chunks[0]],
				embeddings,
				2,
			),
		).rejects.toThrow(/duplicate IDs/);
	});
});
