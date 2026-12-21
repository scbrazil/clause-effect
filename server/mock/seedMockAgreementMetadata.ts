import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { Pool } from "pg";
import { MOCK_AGREEMENT_IDS } from "./mockAgreementIds";

export const seedMockAgreementMetadata = async (pool: Pool) => {
	const agreementUrl = new URL(
		'../../src/data/mock-services-agreement.txt',
		import.meta.url,
	);

	const extractedText = await readFile(agreementUrl, 'utf8');
	const contentHash = createHash('sha256')
		.update(extractedText)
		.digest('hex');

	const client = await pool.connect();

	try {
		await client.query('BEGIN');

		await client.query(
			`INSERT INTO workspaces (workspace_id, name)
			VALUES ($1, $2)
			ON CONFLICT (workspace_id) DO NOTHING`,
			[MOCK_AGREEMENT_IDS.workspaceId, 'ClauseEffect local development'],
		);

    await client.query(
      `INSERT INTO contracts (contract_id, workspace_id, title)
       VALUES ($1, $2, $3)
       ON CONFLICT (contract_id) DO NOTHING`,
      [MOCK_AGREEMENT_IDS.contractId, MOCK_AGREEMENT_IDS.workspaceId, 'Mock Services Agreement'],
    );

    await client.query(
      `INSERT INTO document_versions (
         document_version_id,
         contract_id,
         version_number,
         source_filename,
         source_mime_type,
         content_sha256,
         extracted_text
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (document_version_id) DO NOTHING`,
      [
				MOCK_AGREEMENT_IDS.documentVersionId,
				MOCK_AGREEMENT_IDS.contractId,
        1,
        'mock-services-agreement.txt',
        'text/plain',
        contentHash,
        extractedText,
      ],
    );

		const versionResult = await client.query<{
			content_sha256: string | null;
			extracted_text: string;
		}>(
			`SELECT content_sha256, extracted_text
			FROM document_versions
			WHERE document_version_id = $1`,
			[MOCK_AGREEMENT_IDS.documentVersionId],
		)

		const storedVersion = versionResult.rows[0];

		if (!storedVersion) {
			throw new Error('Could not find the seeded document version.');
		}

		if (storedVersion.content_sha256?.trim() !== contentHash) {
			throw new Error(
				'Mock agreement text changed. Create a new document version or reset the local fixture.',
			);
		}

		await client.query('COMMIT');

		return {
			contractId: MOCK_AGREEMENT_IDS.contractId,
			documentVersionId: MOCK_AGREEMENT_IDS.documentVersionId,
			extractedText: storedVersion.extracted_text,
		};
	} catch (error) {
		await client.query('ROLLBACK');
		throw error;
	} finally {
		client.release();
	}
};
