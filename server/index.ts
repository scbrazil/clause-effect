import process from 'node:process';
import { createApp } from './app';
import { createMockAgreementStore } from './mock/createMockAgreementStore';
import { LocalEmbeddingProvider } from '../src/embeddings/LocalEmbeddingProvider';
import { createPostgresPool } from '../src/storage/createPostgresPool';

const PORT = 3001;

const startServer = async () => {
	const connectionString = process.env.DATABASE_URL;

	if (!connectionString) {
		throw new Error('DATABASE_URL is required to start the server.');
	}

	const pool = createPostgresPool(connectionString);
	await pool.query('SELECT 1');
	console.log('Connected to PostgreSQL.');

	const provider = new LocalEmbeddingProvider();
	const { store, documentId } =
		await createMockAgreementStore(provider);

	const app = createApp({
		store,
		provider,
		documentIds: [documentId],
	});

	app.listen(PORT, '127.0.0.1', () => {
		console.log(`Retrieval API listening at http://127.0.0.1:${PORT}`);
	});
};

startServer().catch((error: unknown) => {
	console.error('Failed to start retrieval API.', error);
	process.exitCode = 1;
});