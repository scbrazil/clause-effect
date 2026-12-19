import { describe, expect, it } from "vitest";
import { ingestExtractedDocument } from "./ingestExtractedDocument";
import { ingestPlainText } from "./ingestPlainText";
import { extractPlainText } from "./extractPlainText";


describe('document ingestion', () => {
	it('chunks an extraction result while retaining its text and IDs', () => {
		const sourceText = '1. Scope\n\nThe parties agree.';
		const extraction = extractPlainText(sourceText);

		const result = ingestExtractedDocument(
			'doc-1',
			'version-1',
			extraction,
			100,
		);

		expect(result.extraction).toBe(extraction);
		expect(result.extraction.text).toBe(sourceText);
		expect(result.chunks).toHaveLength(1);
		expect(result.chunks[0].documentId).toBe('doc-1');
		expect(result.chunks[0].versionId).toBe('version-1');
		expect(result.chunks[0].text).toBe(sourceText);
	});

	it('extracts and chunks plain text', () => {
		const sourceText = '1. Scope\n\nThe parties agree.';

		const result = ingestPlainText(
			'doc-1',
			'version-1',
			sourceText,
			100,
		);

		expect(result.extraction.text).toBe(sourceText);
		expect(result.chunks).toHaveLength(1);
	});

	it('rejects an invalid chunk length', () => {
		expect(() =>
			ingestPlainText('doc-1', 'version-1', 'Some text.', 0),
		).toThrow(RangeError);
	});
});