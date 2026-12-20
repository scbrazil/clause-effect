import { describe, expect, it } from 'vitest';
import type { StoredChunk } from './ChunkStore';
import { InMemoryChunkStore } from './InMemoryChunkStore';

const makeRecord = (
	id: string,
	documentId: string,
	text: string,
): StoredChunk => ({
	chunk: {
		id,
		documentId,
		versionId: 'version-1',
		index: 0,
		text,
		startOffset: 0,
		endOffset: text.length,
	},
	embedding: {
		chunkId: id,
		vector: [1, 0],
		model: {
			provider: 'test-provider',
			model: 'test-model',
			revision: 'test-v1',
			dimensions: 2,
			configuration: {},
		},
	},
});

describe('InMemoryChunkStore', () => {
	it('saves records and retrieves them by document ID', async () => {
		const store = new InMemoryChunkStore();
		const first = makeRecord('chunk-1', 'document-1', 'First clause');
		const second = makeRecord('chunk-2', 'document-2', 'Second clause');

		await store.save([first, second]);

		await expect(store.getByDocumentIds(['document-1'])).resolves.toEqual([
			first,
		]);
	});

	it('replaces an existing record with the same chunk ID', async () => {
		const store = new InMemoryChunkStore();
		const original = makeRecord('chunk-1', 'document-1', 'Original text');
		const updated = makeRecord('chunk-1', 'document-1', 'Updated text');

		await store.save([original]);
		await store.save([updated]);

		await expect(store.getByDocumentIds(['document-1'])).resolves.toEqual([
			updated,
		]);
	});

	it('rejects a record when the chunk and embedding IDs differ', async () => {
		const store = new InMemoryChunkStore();
		const validRecord = makeRecord('chunk-1', 'document-1', 'Valid');
		const mismatchedRecord = makeRecord(
			'chunk-2',
			'document-1',
			'Invalid',
		);
		mismatchedRecord.embedding.chunkId = 'different-id';

		await expect(
			store.save([validRecord, mismatchedRecord]),
		).rejects.toThrow(/does not match/);

		// Validation happens before any record in the batch is saved.
		await expect(store.getByDocumentIds(['document-1'])).resolves.toEqual([]);
	});

	it('searches scoped documents and ranks by similarity', async () => {
		const store = new InMemoryChunkStore();
		const weakerMatch = makeRecord('chunk-1', 'document-1', 'Weaker match');
		const bestMatch = makeRecord('chunk-2', 'document-1', 'Best match');
		const outOfScope = makeRecord('chunk-3', 'document-2', 'Other document');

		weakerMatch.embedding.vector = [1, 0];
		bestMatch.embedding.vector = [0, 1];
		outOfScope.embedding.vector = [0, 1];

		await store.save([weakerMatch, bestMatch, outOfScope]);

		const results = await store.search({
			queryVector: [0, 1],
			modelInfo: bestMatch.embedding.model,
			documentIds: ['document-1'],
			topK: 1,
		});

		expect(results).toEqual([{ chunk: bestMatch.chunk, score: 1 }]);
	});
});
