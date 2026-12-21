import { chunkText, type TextChunk } from "./chunkText";
import type { ExtractionResult } from "./types";

export interface IngestedDocument {
	documentId: string;
	versionId: string;
	extraction: ExtractionResult;
	chunks: TextChunk[];
}

export const ingestExtractedDocument = (
	documentId: string,
	versionId: string,
	extraction: ExtractionResult,
	maxChunkLength: number,
): IngestedDocument => ({
	documentId,
	versionId,
	extraction,
	chunks: chunkText(documentId, versionId, extraction, maxChunkLength),
})