import type { VerificationContextSpan } from './types';

export interface VerificationSourceChunk {
	chunkId: string;
	documentId: string;
	versionId: string;
	sectionHeading?: string;
	text: string;
	startOffset: number;
}

export const createVerificationSpans = (
	chunks: VerificationSourceChunk[],
): VerificationContextSpan[] => {
	const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
	const spans: VerificationContextSpan[] = [];

	const chunksInDocumentOrder = [...chunks].sort(
		(first, second) => first.startOffset - second.startOffset,
	);

	for (const chunk of chunksInDocumentOrder) {
		let sentenceIndex = 0;

		for (const segment of segmenter.segment(chunk.text)) {
			const leadingWhitespace = segment.segment.length - segment.segment.trimStart().length;
			const trailingWhitespace =
				segment.segment.length - segment.segment.trimEnd().length;
			const localStart = segment.index + leadingWhitespace;
			const localEnd = segment.index + segment.segment.length - trailingWhitespace;
			const text = chunk.text.slice(localStart, localEnd);

			if (!text) continue;

			spans.push({
				spanId: `${chunk.chunkId}:sentence:${sentenceIndex}`,
				chunkId: chunk.chunkId,
				documentId: chunk.documentId,
				versionId: chunk.versionId,
				sectionHeading: chunk.sectionHeading,
				text,
				startOffset: chunk.startOffset + localStart,
				endOffset: chunk.startOffset + localEnd,
			});
			sentenceIndex++;
		}
	}

	return spans;
};
