import type { Pool } from "pg";
import type { EmbeddingProvider } from "../../src/embeddings/types";
import { embedChunks } from "../../src/embeddings/embedChunks";
import { ingestPlainText } from "../../src/ingestion/ingestPlainText";
import { PostgresChunkStore } from "../../src/storage/PostgresChunkStore";
import { seedMockAgreementMetadata } from "./seedMockAgreementMetadata";

const MAX_CHUNK_LENGTH = 500;

export const seedMockAgreement = async (
	pool: Pool,
	provider: EmbeddingProvider,
) => {
	const agreement = await seedMockAgreementMetadata(pool);

	const chunks = ingestPlainText(
		agreement.contractId,
		agreement.documentVersionId,
		agreement.extractedText,
		MAX_CHUNK_LENGTH,
	).chunks;

	const embeddings = await embedChunks(chunks, provider);
	const store = new PostgresChunkStore(pool);

	await store.save(
		chunks.map((chunk, index) => {
			const embedding = embeddings[index];

			if (!embedding) {
				throw new Error(`Missing embedding for chunk ${chunk.id}`);
			}

			return { chunk, embedding };
		}),
	);

	await pool.query(
		`UPDATE document_versions
		SET ingestion_status = 'ready'
		WHERE document_version_id = $1`,
		[agreement.documentVersionId],
	);

	return {
		contractId: agreement.contractId,
		documentVersionId: agreement.documentVersionId,
		chunkCount: chunks.length,
	};
};
