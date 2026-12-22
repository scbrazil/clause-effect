import process from 'node:process';
import { createApp } from './app';
import { MOCK_AGREEMENT_IDS } from './mock/mockAgreementIds';
import { LocalEmbeddingProvider } from '../src/embeddings/LocalEmbeddingProvider';
import { PostgresChunkStore } from '../src/storage/PostgresChunkStore';
import { createPostgresPool } from '../src/storage/createPostgresPool';
import OpenAI from 'openai';
import { OpenAIGenerationProvider } from '../src/generation/OpenAIGenerationProvider';
import { OpenAIAnswerVerifier } from '../src/generation/OpenAIAnswerVerifier';

process.loadEnvFile();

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
	const store = new PostgresChunkStore(pool);

	const apiKey = process.env.OPENAI_API_KEY;
	const generationModel = process.env.OPENAI_GENERATION_MODEL;
	const verificationModel = process.env.OPENAI_VERIFICATION_MODEL;
	const openAIClient = apiKey ? new OpenAI({ apiKey }) : undefined;

	const generationProvider =
		openAIClient && generationModel
			? new OpenAIGenerationProvider(openAIClient, generationModel)
			: undefined;

	const answerVerifier =
		openAIClient && verificationModel
			? new OpenAIAnswerVerifier(openAIClient, verificationModel)
			: undefined;

	const app = createApp({
		store,
		provider,
		generationProvider,
		answerVerifier,
		documentIds: [MOCK_AGREEMENT_IDS.contractId],
	});

	app.listen(PORT, '127.0.0.1', () => {
		console.log(`Retrieval API listening at http://127.0.0.1:${PORT}`);
	});
};

startServer().catch((error: unknown) => {
	console.error('Failed to start retrieval API.', error);
	process.exitCode = 1;
});
