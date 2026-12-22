import { describe, expect, it } from 'vitest';
import { createVerificationSpans } from './createVerificationSpans';

describe('createVerificationSpans', () => {
	it('keeps sentence text in source order with absolute offsets', () => {
		const text = 'First sentence.  Second sentence!\nThird?';
		const laterChunk = {
			chunkId: 'chunk-2',
			documentId: 'document-1',
			versionId: 'version-1',
			text: 'Later section.',
			startOffset: 300,
		};
		const firstChunk = {
			chunkId: 'chunk-1',
			documentId: 'document-1',
			versionId: 'version-1',
			sectionHeading: 'Terms',
			text,
			startOffset: 120,
		};

		const spans = createVerificationSpans([laterChunk, firstChunk]);

		expect(spans.map(({ text: spanText }) => spanText)).toEqual([
			'First sentence.',
			'Second sentence!',
			'Third?',
			'Later section.',
		]);

		expect(spans.map(({ spanId }) => spanId)).toEqual([
			'chunk-1:sentence:0',
			'chunk-1:sentence:1',
			'chunk-1:sentence:2',
			'chunk-2:sentence:0',
		]);

		for (const span of spans) {
			const sourceChunk = span.chunkId === firstChunk.chunkId
				? firstChunk
				: laterChunk;

			expect(
				sourceChunk.text.slice(
					span.startOffset - sourceChunk.startOffset,
					span.endOffset - sourceChunk.startOffset,
				),
			).toBe(span.text);
		}
	});
});
