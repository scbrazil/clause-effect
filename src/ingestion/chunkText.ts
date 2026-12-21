import type { ExtractionResult } from "./types";

export interface TextChunk {
	id: string;
	documentId: string;
	versionId: string;
	index: number;
	text: string;
	startOffset: number;
	endOffset: number;
	sectionHeading?: string;
};

export const chunkText = (
	documentId: string,
	versionId: string,
	extraction: ExtractionResult,
	maxChunkLength: number
): TextChunk[] => {
	if (!Number.isInteger(maxChunkLength) || maxChunkLength <= 0) {
		throw new RangeError('Chunk length must be greater than zero.')
	}

	if (!extraction.text.trim()) return [];

	const chunks: TextChunk[] = [];
	let currentStartOffset: number | null = null;
	let currentEndOffset = 0;
	let currentSectionHeading: string | undefined;

	const saveCurrentChunk = () => {
		if (currentStartOffset === null) return;

		const index = chunks.length;

		chunks.push({
			id: `${versionId}:${index}`,
			documentId,
			versionId,
			index,
			text: extraction.text.slice(currentStartOffset, currentEndOffset),
			startOffset: currentStartOffset,
			endOffset: currentEndOffset,
			sectionHeading: currentSectionHeading,
		});
	};

	for (const block of extraction.blocks) {
		const { startOffset, endOffset } = block;
		if (!block.text.trim()) continue;

		const isHeading = block.kind === 'heading';

		if (isHeading) {
			saveCurrentChunk();
			currentSectionHeading = block.text.trim();
		}

		if (endOffset - startOffset > maxChunkLength) {
			saveCurrentChunk();
			currentStartOffset = null;

			let segmentStart = startOffset;

			while (segmentStart < endOffset) {
				const hardEnd = Math.min(segmentStart + maxChunkLength, endOffset);
				let segmentEnd = hardEnd;

				if (hardEnd < endOffset) {
					while (
						segmentEnd > segmentStart &&
						!/\s/.test(extraction.text[segmentEnd - 1])
					) {
						segmentEnd--;
					}
				}

				if (segmentEnd === segmentStart) {
					segmentEnd = hardEnd;
				}

				const index = chunks.length;

				chunks.push({
					id: `${versionId}:${index}`,
					documentId,
					versionId,
					index,
					text: extraction.text.slice(segmentStart, segmentEnd),
					startOffset: segmentStart,
					endOffset: segmentEnd,
					sectionHeading: currentSectionHeading,
				});

				segmentStart = segmentEnd;
			}

			continue;
		}

		if (isHeading) {
			currentStartOffset = startOffset;
			currentEndOffset = endOffset;
			continue;
		}

		if (currentStartOffset === null) {
			currentStartOffset = startOffset;
			currentEndOffset = endOffset;
			continue;
		}

		if (endOffset - currentStartOffset <= maxChunkLength) {
			currentEndOffset = endOffset;
		} else {
			saveCurrentChunk();
			currentStartOffset = startOffset;
			currentEndOffset = endOffset;
		}
	}

	saveCurrentChunk();

	return chunks;
};
