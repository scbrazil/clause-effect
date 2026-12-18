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

const isSectionHeading = (paragraph: string): boolean =>
	/^\d+(?:\.\d+)*\.?\s+\S/.test(paragraph.trim());

export const chunkText = (documentId: string, versionId: string, sourceText: string, maxChunkLength: number): TextChunk[] => {
	if (!Number.isInteger(maxChunkLength) || maxChunkLength <= 0) {
		throw new RangeError('Chunk length must be greater than zero.')
	}

	if (!sourceText.trim()) return [];

	const paragraphTexts = sourceText.split(/\n\s*\n/);
	const chunks: TextChunk[] = [];
	let searchFrom = 0;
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
			text: sourceText.slice(currentStartOffset, currentEndOffset),
			startOffset: currentStartOffset,
			endOffset: currentEndOffset,
			sectionHeading: currentSectionHeading,
		});
	};

	for (const paragraph of paragraphTexts) {
		const startOffset = sourceText.indexOf(paragraph, searchFrom);
		const endOffset = startOffset + paragraph.length;
		searchFrom = endOffset;

		if (!paragraph.trim()) continue;

		const sectionHeading = isSectionHeading(paragraph);

		if (sectionHeading) {
			saveCurrentChunk();
			currentSectionHeading = paragraph.trim();
		}

		if (paragraph.length > maxChunkLength) {
			saveCurrentChunk();
			currentStartOffset = null;

			let segmentStart = startOffset;

			while (segmentStart < endOffset) {
				const hardEnd = Math.min(segmentStart + maxChunkLength, endOffset);
				let segmentEnd = hardEnd;

				if (hardEnd < endOffset) {
					while (
						segmentEnd > segmentStart &&
						!/\s/.test(sourceText[segmentEnd - 1])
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
					text: sourceText.slice(segmentStart, segmentEnd),
					startOffset: segmentStart,
					endOffset: segmentEnd,
					sectionHeading: currentSectionHeading,
				});

				segmentStart = segmentEnd;
			}

			continue;
		}

		if (sectionHeading) {
			currentStartOffset = startOffset;
			currentEndOffset = endOffset;
			continue;
		}

		if (currentStartOffset === null) {
			currentStartOffset = startOffset;
			currentEndOffset = endOffset;
			continue;
		}

		const candidateLength = endOffset - currentStartOffset;

		if (candidateLength <= maxChunkLength) {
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
