import { readFile } from 'node:fs/promises';
import { embedChunks } from '../../src/embeddings/embedChunks';
// import { MockEmbeddingProvider } from '../../src/embeddings/mock/MockEmbeddingProvider';
import { ingestPlainText } from '../../src/ingestion/ingestPlainText';
import { InMemoryChunkStore } from '../../src/storage/InMemoryChunkStore';
import type { EmbeddingProvider } from '../../src/embeddings/types';

const DOCUMENT_ID = 'mock-agreement-1';
const VERSION_ID = 'version-1';
const MAX_CHUNK_LENGTH = 500;

export const createMockAgreementStore = async (
	provider: EmbeddingProvider
) => {
	const agreementUrl = new URL(
		'../../src/data/mock-services-agreement.txt',
		import.meta.url,
	);
	const agreementText = await readFile(agreementUrl, 'utf8');

	const chunks = ingestPlainText(
		DOCUMENT_ID,
		VERSION_ID,
		agreementText,
		MAX_CHUNK_LENGTH,
	).chunks;

	// const provider = new MockEmbeddingProvider();
	const embeddings = await embedChunks(chunks, provider);

	const store = new InMemoryChunkStore();

	await store.save(
		chunks.map((chunk, index) => ({
			chunk,
			embedding: embeddings[index],
		})),
	);

	return { store, provider, documentId: DOCUMENT_ID };
};
