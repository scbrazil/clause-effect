import process from 'node:process';
import { createApp } from './app';
import { createMockAgreementStore } from './mock/createMockAgreementStore';
import { LocalEmbeddingProvider } from '../src/embeddings/LocalEmbeddingProvider';

const PORT = 3001;

const startServer = async () => {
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