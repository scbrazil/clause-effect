import express from 'express';
import type { EmbeddingProvider } from '../src/embeddings/types';
import type { ChunkStore } from '../src/storage/ChunkStore';
import type { AnswerVerifier, GenerationProvider } from '../src/generation/types';
import { createHealthRouter } from './routes/healthRoutes';
import { createRetrievalRouter } from './routes/retrievalRoutes';
import { createAnswerRouter } from './routes/answerRoutes';

interface AppDependencies {
	store: ChunkStore;
	provider: EmbeddingProvider;
	documentIds: string[];
	generationProvider?: GenerationProvider;
	answerVerifier?: AnswerVerifier;
}

export const createApp = ({
	store,
	provider,
	generationProvider,
	answerVerifier,
	documentIds,
}: AppDependencies) => {
	const app = express();

	app.use(express.json({ limit: '32kb' }));
	app.use('/health', createHealthRouter());
	app.use(
		'/api/retrieval',
		createRetrievalRouter({ store, provider, documentIds }),
	);
	app.use(
		'/api/answer',
		createAnswerRouter({
			store,
			embeddingProvider: provider,
			generationProvider,
				answerVerifier,
			documentIds,
		})
	)

	return app;
};
