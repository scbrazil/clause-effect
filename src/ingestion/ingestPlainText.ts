import { extractPlainText } from './extractPlainText';
import { ingestExtractedDocument } from './ingestExtractedDocument';

export const ingestPlainText = (
	documentId: string,
	versionId: string,
	sourceText: string,
	maxChunkLength: number,
) =>
	ingestExtractedDocument(
		documentId,
		versionId,
		extractPlainText(sourceText),
		maxChunkLength,
	);