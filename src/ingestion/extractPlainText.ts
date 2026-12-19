import { isSectionHeading } from "./structures";
import type { ExtractedBlock, ExtractionResult } from "./types";

export const extractPlainText = (sourceText: string): ExtractionResult => {
	const blocks: ExtractedBlock[] = [];
	let blockStart = 0;

	const addBlock = (blockEnd: number) => {
		const text = sourceText.slice(blockStart, blockEnd);

		if (!text.trim()) return;

		blocks.push({
			kind: isSectionHeading(text) ? 'heading' : 'paragraph',
			text,
			order: blocks.length,
			startOffset: blockStart,
			endOffset: blockEnd,
		});
	};

	for (const separator of sourceText.matchAll(/\n\s*\n/g)) {
		const separatorStart = separator.index;

		addBlock(separatorStart);
		blockStart = separatorStart + separator[0].length;
	}

	addBlock(sourceText.length);

	return {
		text: sourceText,
		blocks,
		warnings: [],
	};
};