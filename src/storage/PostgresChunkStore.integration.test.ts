import { randomUUID } from "node:crypto";
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
} from 'vitest';
import { createPostgresPool } from "./createPostgresPool";
import { PostgresChunkStore } from "./PostgresChunkStore";
import type { EmbeddingModelInfo } from "../embeddings/types";
import type { StoredChunk } from "./ChunkStore";

const TEST_MODEL_PROVIDER = 'clauseeffect-postgres-test';
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

interface TestDocument {
	contractId: string;
	versionId: string;
}

const makeRecord = (
	document: TestDocument,
	index: number,
	text: string,
	vector: number[],
	model: EmbeddingModelInfo,
	sectionHeading: string,
): StoredChunk => {
	const chunkId = `${document.versionId}:${index}`

	return {
		chunk: {
			id: chunkId,
			documentId: document.contractId,
			versionId: document.versionId,
			index,
			text,
			startOffset: 0,
			endOffset: text.length,
			sectionHeading,
		},
		embedding: {
			chunkId,
			vector,
			model,
		},
	};
};

describe.skipIf(!testDatabaseUrl)('PostgresChunkStore integration', () => {
	let pool: ReturnType<typeof createPostgresPool> | undefined;
	let store: PostgresChunkStore | undefined;
	const workspaceIds: string[] = [];

	const firstModel: EmbeddingModelInfo = {
		provider: TEST_MODEL_PROVIDER,
		model: 'two-dimensional-model-a',
		revision: '1',
		dimensions: 2,
		configuration: {},
	};

	const secondModel: EmbeddingModelInfo = {
		...firstModel,
		model: 'two-dimensional-model-b',
	};

	const createDocument = async (): Promise<TestDocument> => {
		if (!pool) {
			throw new Error('Test database pool has not been initialized.');
		}

		const workspaceId = randomUUID();
		const contractId = randomUUID();
		const versionId = randomUUID();

		workspaceIds.push(workspaceId);

		await pool.query(
			'INSERT INTO workspaces (workspace_id, name) VALUES ($1, $2)',
			[workspaceId, 'Postgres integration test'],
		);

		await pool.query(
			'INSERT INTO contracts (contract_id, workspace_id, title) VALUES ($1, $2, $3)',
			[contractId, workspaceId, 'Postgres integration test contract'],
		);

		await pool.query(
			`INSERT INTO document_versions (
				document_version_id,
				contract_id,
				version_number,
				extracted_text
			) VALUES ($1, $2, $3, $4)`,
			[versionId, contractId, 1, 'Integration test source text.'],
		);

		return { contractId, versionId };
	};

	beforeAll(() => {
		if (!testDatabaseUrl) {
			throw new Error('TEST_DATABASE_URL is required.');
		}

		pool = createPostgresPool(testDatabaseUrl);
		store = new PostgresChunkStore(pool);
	});

	afterEach(async () => {
		if (!pool) return;

		for (const workspaceId of workspaceIds) {
			await pool.query(
				'DELETE FROM contracts WHERE workspace_id = $1',
				[workspaceId],
			);
			await pool.query(
				'DELETE FROM workspaces WHERE workspace_id = $1',
				[workspaceId],
			);
		}

		workspaceIds.length = 0;

		await pool.query(
			'DELETE FROM embedding_models WHERE provider = $1',
			[TEST_MODEL_PROVIDER],
		);
	});

	afterAll(async () => {
		if (pool) await pool.end();
	});

	it('saves and retrieves source text and metadata', async () => {
		if (!store) throw new Error('Test store has not been initialized.');

		const document = await createDocument();
		const text = 'Neither party is liable for indirect damages.';

		await store.save([
			makeRecord(
				document,
				0,
				text,
				[1, 0],
				firstModel,
				'Limitation of Liability',
			),
		]);

		const results = await store.search({
			queryVector: [1, 0],
			modelInfo: firstModel,
			documentIds: [document.contractId],
			topK: 1,
		});

		expect(results).toHaveLength(1);
		expect(results[0]?.chunk).toMatchObject({
			documentId: document.contractId,
			versionId: document.versionId,
			index: 0,
			text,
			startOffset: 0,
			endOffset: text.length,
			sectionHeading: 'Limitation of Liability',
		});
		expect(results[0]?.score).toBeCloseTo(1);
	});

	it('limits search to the requested contract and topK', async () => {
		if (!store) throw new Error('Test store has not been initialized.');

		const requestedDocument = await createDocument();
		const otherDocument = await createDocument();

		await store.save([
			makeRecord(
				requestedDocument,
				0,
				'Weaker match.',
				[0, 1],
				firstModel,
				'Weaker Section',
			),
			makeRecord(
				requestedDocument,
				1,
				'Best match.',
				[1, 0],
				firstModel,
				'Best Section',
			),
			makeRecord(
				otherDocument,
				0,
				'Strong match in another contract.',
				[1, 0],
				firstModel,
				'Other Contract Section',
			),
		]);

		const results = await store.search({
			queryVector: [1, 0],
			modelInfo: firstModel,
			documentIds: [requestedDocument.contractId],
			topK: 1,
		});

		expect(results).toHaveLength(1);
		expect(results[0]?.chunk.documentId).toBe(
			requestedDocument.contractId,
		);
		expect(results[0]?.chunk.text).toBe('Best match.');
	});

	it('searches the embedding for the requested model', async () => {
		if (!store) throw new Error('Test store has not been initialized.');

		const document = await createDocument();
		const text = 'A chunk embedded by two models.';

		await store.save([
			makeRecord(document, 0, text, [1, 0], firstModel, 'Test Section'),
		]);
		await store.save([
			makeRecord(document, 0, text, [0, 1], secondModel, 'Test Section'),
		]);

		const firstModelResults = await store.search({
			queryVector: [1, 0],
			modelInfo: firstModel,
			documentIds: [document.contractId],
			topK: 1,
		});
		const secondModelResults = await store.search({
			queryVector: [1, 0],
			modelInfo: secondModel,
			documentIds: [document.contractId],
			topK: 1,
		});

		expect(firstModelResults[0]?.score).toBeCloseTo(1);
		expect(secondModelResults[0]?.score).toBeCloseTo(0);
	});
});