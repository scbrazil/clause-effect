import { describe, expect, it, vi } from 'vitest';
import type { TextChunk } from '../ingestion/chunkText';
import { embedChunks } from './embedChunks';
import type { EmbeddingProvider } from './types';

const makeChunk = (id: string, text: string, index: number): TextChunk => ({
	id,
	documentId: 'doc-1',
	versionId: 'version-1',
	index,
	text,
	startOffset: 0,
	endOffset: text.length,
});

const makeProvider = (
	embedDocuments: EmbeddingProvider['embedDocuments'],
	dimensions = 2,
): EmbeddingProvider => ({
	modelInfo: {
		provider: 'test',
		model: 'fake-embedding-model',
		revision: 'test-v1',
		dimensions,
		configuration: {}
	},
	embedDocuments,
	embedQuery: async () => [0.1, 0.2],
});

describe('embedChunks', () => {
	it('embeds chunk text and retains chunk IDs and model identity', async () => {
		const embedDocuments = vi.fn(async (texts: string[]) =>
			texts.map((_, index) => [index + 0.1, 0.2]),
		);
		const chunks = [
			makeChunk('version-1:0', 'First clause.', 0),
			makeChunk('version-1:1', 'Second clause.', 1),
		];

		const result = await embedChunks(chunks, makeProvider(embedDocuments));

		expect(embedDocuments).toHaveBeenCalledWith([
			'First clause.',
			'Second clause.',
		]);
		expect(result).toEqual([
			{
				chunkId: 'version-1:0',
				vector: [0.1, 0.2],
				model: {
					provider: 'test',
					model: 'fake-embedding-model',
					revision: 'test-v1',
					dimensions: 2,
					configuration: {},
				},
			},
			{
				chunkId: 'version-1:1',
				vector: [1.1, 0.2],
				model: {
					provider: 'test',
					model: 'fake-embedding-model',
					revision: 'test-v1',
					dimensions: 2,
					configuration: {},
				},
			},
		]);
	});

	it('returns no vectors and skips the provider for empty input', async () => {
		const embedDocuments = vi.fn(async () => []);

		await expect(
			embedChunks([], makeProvider(embedDocuments)),
		).resolves.toEqual([]);
		expect(embedDocuments).not.toHaveBeenCalled();
	});

	it('rejects a vector count that does not match the chunk count', async () => {
		const provider = makeProvider(async () => [[0.1, 0.2]]);

		await expect(
			embedChunks(
				[
					makeChunk('version-1:0', 'First clause.', 0),
					makeChunk('version-1:1', 'Second clause.', 1),
				],
				provider,
			),
		).rejects.toThrow('Provider returned 1 vectors for 2 chunks.');
	});

	it('rejects vectors with the wrong dimensions', async () => {
		const provider = makeProvider(async () => [[0.1]]);

		await expect(
			embedChunks(
				[makeChunk('version-1:0', 'First clause.', 0)],
				provider,
			),
		).rejects.toThrow('must have 2 dimensions');
	});

	it('rejects vectors containing non-finite values', async () => {
		const provider = makeProvider(async () => [[0.1, Number.NaN]]);

		await expect(
			embedChunks(
				[makeChunk('version-1:0', 'First clause.', 0)],
				provider,
			),
		).rejects.toThrow('contains a non-finite value');
	});
});
