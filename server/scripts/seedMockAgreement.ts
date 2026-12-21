import process from 'node:process';
import { LocalEmbeddingProvider } from '../../src/embeddings/LocalEmbeddingProvider';
import { createPostgresPool } from '../../src/storage/createPostgresPool';
import { seedMockAgreement } from '../mock/seedMockAgreement';

process.loadEnvFile();

const run = async () => {
	const connectionString = process.env.DATABASE_URL;

	if (!connectionString) {
		throw new Error('DATABASE_URL is required to seed the mock agreement');
	}

	const pool = createPostgresPool(connectionString);

	try {
		const result = await seedMockAgreement(
			pool,
			new LocalEmbeddingProvider(),
		);

		console.log(
			`Seeded ${result.chunkCount} chunks for contract ${result.contractId}.`,
		);
	} finally {
		await pool.end();
	}
};

run().catch((error: unknown) => {
	console.error('Failed to seed the mock agreement.', error);
	process.exitCode = 1;
});
