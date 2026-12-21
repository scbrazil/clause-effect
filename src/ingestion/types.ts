export type ExtractedBlockKind =
	'heading' | 'paragraph' | 'table' | 'other';

export interface ExtractedBlock {
	kind: ExtractedBlockKind;
	text: string;
	order: number;
	startOffset: number;
	endOffset: number;
}

export interface ExtractionResult {
	text: string;
	blocks: ExtractedBlock[];
	warnings: string[];
}