import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { Pool } from "pg";

const DEV_WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';
const DEV_CONTRACT_ID = '00000000-0000-4000-8000-000000000002';
const DEV_VERSION_ID = '00000000-0000-4000-8000-000000000003';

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
			[DEV_WORKSPACE_ID, 'ClauseEffect local development'],
		);

    await client.query(
      `INSERT INTO contracts (contract_id, workspace_id, title)
       VALUES ($1, $2, $3)
       ON CONFLICT (contract_id) DO NOTHING`,
      [DEV_CONTRACT_ID, DEV_WORKSPACE_ID, 'Mock Services Agreement'],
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
        DEV_VERSION_ID,
        DEV_CONTRACT_ID,
        1,
        'mock-services-agreement.txt',
        'text/plain',
        contentHash,
        extractedText,
      ],
    );

		await client.query('COMMIT');

		return {
			contractId: DEV_CONTRACT_ID,
			documentVersionId: DEV_VERSION_ID,
			extractedText,
		};
	} catch (error) {
		await client.query('ROLLBACK');
		throw error;
	} finally {
		client.release();
	}
};
