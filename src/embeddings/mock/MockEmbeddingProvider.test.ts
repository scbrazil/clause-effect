import { describe, expect, it } from 'vitest';
import { MockEmbeddingProvider } from './MockEmbeddingProvider';

describe('MockEmbeddingProvider', () => {
	const provider = new MockEmbeddingProvider();

	it('maps indemnification terms to the indemnification vector', async () => {
		await expect(
			provider.embedQuery('How are indemnification claims handled?'),
		).resolves.toEqual([1, 0, 0]);
	});

	it('maps liability terms to the liability vector', async () => {
		await expect(
			provider.embedQuery('Who pays for indirect damages?'),
		).resolves.toEqual([0, 1, 0]);
	});

	it('maps other text to the fallback vector', async () => {
		await expect(
			provider.embedQuery('What is the governing law?'),
		).resolves.toEqual([0, 0, 1]);
	});

	it('maps each document input to a vector', async () => {
		await expect(
			provider.embedDocuments([
				'Indemnification claim',
				'Liability for damages',
			]),
		).resolves.toEqual([
			[1, 0, 0],
			[0, 1, 0],
		]);
	});
});
