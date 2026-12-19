import { describe, expect, it } from 'vitest';
import { extractPlainText } from './extractPlainText';

describe('extractPlainText', () => {
	it('returns ordered paragraph and heading blocks with source offsets', () => {
		const sourceText = 'Intro text.\n\n1. Scope\n\nBody text.';
		const result = extractPlainText(sourceText);

		expect(result.text).toBe(sourceText);
		expect(result.warnings).toEqual([]);
		expect(result.blocks.map(({ kind, text, order }) => ({ kind, text, order })))
			.toEqual([
				{ kind: 'paragraph', text: 'Intro text.', order: 0 },
				{ kind: 'heading', text: '1. Scope', order: 1 },
				{ kind: 'paragraph', text: 'Body text.', order: 2 },
			])

		for (const block of result.blocks) {
			expect(sourceText.slice(block.startOffset, block.endOffset))
				.toBe(block.text);
		}
	});

	it('returns no blocks for empty or whitespace-only input', () => {
		expect(extractPlainText('').blocks).toEqual([]);
		expect(extractPlainText(' \n\t ').blocks).toEqual([]);
	});
});