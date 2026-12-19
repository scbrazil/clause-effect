import { describe, expect, it } from 'vitest';
import { chunkText } from './chunkText';
import { extractPlainText } from './extractPlainText';

describe('chunkText', () => {
	it('rejects non-positive and non-integer chunk lengths', () => {
		for (const maxChunkLength of [0, -1, 1.5, Number.NaN]) {
			expect(() => chunkText('doc-1', 'version-1', extractPlainText('Test.'), maxChunkLength))
				.toThrow(RangeError);
		}
	});

	it('returns no chunks for empty or whitespace-only input', () => {
		expect(chunkText('doc-1', 'version-1', extractPlainText(''), 100)).toEqual([]);
		expect(chunkText('doc-1', 'version-1', extractPlainText(' \n\t '), 100)).toEqual([]);
	});

	it('groups paragraphs within the limit and preserves source offsets and IDs', () => {
		const sourceText = 'First paragraph.\n\nSecond paragraph.';

		expect(chunkText('doc-1', 'version-1', extractPlainText(sourceText), 100)).toEqual([
			{
				id: 'version-1:0',
				documentId: 'doc-1',
				versionId: 'version-1',
				index: 0,
				text: sourceText,
				startOffset: 0,
				endOffset: sourceText.length,
				sectionHeading: undefined,
			},
		]);
	});

	it('starts a new chunk at a numbered section heading and records its heading', () => {
		const sourceText = 'Opening text.\n\n1. Scope\n\nThe parties agree.';
		const chunks = chunkText('doc-1', 'version-1', extractPlainText(sourceText), 100);

		expect(chunks).toHaveLength(2);
		expect(chunks[0].text).toBe('Opening text.');
		expect(chunks[0].sectionHeading).toBeUndefined();
		expect(chunks[1].text).toBe('1. Scope\n\nThe parties agree.');
		expect(chunks[1].sectionHeading).toBe('1. Scope');
	});

	it('splits an overlong paragraph at whitespace without losing its text or offsets', () => {
		const sourceText = 'Alpha beta gamma delta epsilon';
		const chunks = chunkText('doc-1', 'version-1', extractPlainText(sourceText), 12);

		expect(chunks.map(({ text }) => text).join('')).toBe(sourceText);
		expect(chunks.every(({ text }) => text.length <= 12)).toBe(true);
		expect(chunks[0].startOffset).toBe(0);
		expect(chunks.at(-1)?.endOffset).toBe(sourceText.length);
		for (const [index, chunk] of chunks.entries()) {
			expect(sourceText.slice(chunk.startOffset, chunk.endOffset)).toBe(chunk.text);
			expect(chunk.index).toBe(index);
			expect(chunk.id).toBe(`version-1:${index}`);
		}
	});

	it('also makes progress through an overlong unbroken token', () => {
		const sourceText = 'abcdefghijklmnop';
		const chunks = chunkText('doc-1', 'version-1', extractPlainText(sourceText), 5);

		expect(chunks.map(({ text }) => text).join('')).toBe(sourceText);
		expect(chunks.every(({ text }) => text.length <= 5)).toBe(true);
	});

	it('retains section metadata when the heading itself is split', () => {
		const heading = '1. An unusually long heading';
		const chunks = chunkText('doc-1', 'version-1', extractPlainText(`${heading}\n\nBody text.`), 10);

		expect(chunks.length).toBeGreaterThan(2);
		expect(chunks.slice(0, -1).map(({ text }) => text).join('')).toBe(heading);
		expect(chunks.slice(0, -1).every(({ sectionHeading }) => sectionHeading === heading)).toBe(true);
		expect(chunks.at(-1)?.text).toBe('Body text.');
		expect(chunks.at(-1)?.sectionHeading).toBe(heading);
	});
});
