import { describe, expect, it } from 'vitest';
import type { EmbeddedChunk, EmbeddingModelInfo } from '../embeddings/types';
import { rankChunks } from './rankChunks';

const modelInfo: EmbeddingModelInfo = {
	provider: 'test-provider',
	model: 'test-model',
	revision: 'test-v1',
	dimensions: 2,
	configuration: {},
};

const embeddedChunks: EmbeddedChunk[] = [
	{
		chunkId: 'chunk-a',
		vector: [1, 0],
		model: modelInfo,
	},
	{
		chunkId: 'chunk-b',
		vector: [0, 1],
		model: modelInfo,
	},
	{
		chunkId: 'chunk-c',
		vector: [-1, 0],
		model: modelInfo,
	},
];

describe('rankChunks', () => {
	it('ranks the most similar chunk first', () => {
		const ranked = rankChunks([1, 0], modelInfo, embeddedChunks, 3);

		expect(ranked.map(({ chunkId }) => chunkId)).toEqual([
			'chunk-a',
			'chunk-b',
			'chunk-c',
		]);
	});

	it('limits the results to topK', () => {
		const ranked = rankChunks([1, 0], modelInfo, embeddedChunks, 1);

		expect(ranked).toHaveLength(1);
		expect(ranked[0].chunkId).toBe('chunk-a');
	});

	it('orders tied scores by chunk ID', () => {
		const tiedChunks = [embeddedChunks[1], embeddedChunks[0]];

		const ranked = rankChunks([1, 1], modelInfo, tiedChunks, 2);

		expect(ranked.map(({ chunkId }) => chunkId)).toEqual([
			'chunk-a',
			'chunk-b',
		]);
	});

	it('rejects a non-positive or non-integer topK', () => {
		expect(() => rankChunks([1, 0], modelInfo, embeddedChunks, 0))
			.toThrow(RangeError);
		expect(() => rankChunks([1, 0], modelInfo, embeddedChunks, 1.5))
			.toThrow(RangeError);
	});

	it('rejects a query vector with the wrong dimensions', () => {
		expect(() => rankChunks([1], modelInfo, embeddedChunks, 2))
			.toThrow(RangeError);
	});

	it('rejects chunks embedded with a different model', () => {
		const incompatibleChunks: EmbeddedChunk[] = [
			{
				...embeddedChunks[0],
				model: { ...modelInfo, model: 'different-model' },
			},
		];

		expect(() => rankChunks([1, 0], modelInfo, incompatibleChunks, 1))
			.toThrow(/incompatible model/);
	});

	it('rejects chunks with a different revision or configuration', () => {
		const incompatibleModels = [
			{ ...modelInfo, revision: 'test-v2' },
			{ ...modelInfo, configuration: { pooling: 'cls' } },
		];

		for (const model of incompatibleModels) {
			expect(() =>
				rankChunks(
					[1, 0],
					modelInfo,
					[{ ...embeddedChunks[0], model }],
					1,
				),
			).toThrow(/incompatible model/);
		}
	});
});
