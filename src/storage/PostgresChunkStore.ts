import type { Pool, QueryResultRow } from 'pg';
import { findOrCreateEmbeddingModel } from './findOrCreateEmbeddingModel';
import type {
  ChunkSearchOptions,
  ChunkSearchResult,
  ChunkStore,
  StoredChunk,
} from './ChunkStore';
import { isSameEmbeddingModelInfo } from '../embeddings/isSameEmbeddingModelInfo';

interface SearchRow extends QueryResultRow {
  chunk_id: string;
  contract_id: string;
  document_version_id: string;
  chunk_index: number;
  text: string;
  section_title: string | null;
  start_offset: number;
  end_offset: number;
  score: number | string;
}

const validateVector = (vector: number[], dimensions: number): void => {
  if (
    vector.length !== dimensions ||
    !vector.every(Number.isFinite)
  ) {
    throw new RangeError(
      `Vector must contain ${dimensions} finite values.`,
    );
  }
};

export class PostgresChunkStore implements ChunkStore {
  constructor(private readonly pool: Pool) {}

  async save(records: StoredChunk[]): Promise<void> {
    if (records.length === 0) return;

    const modelInfo = records[0].embedding.model;

    for (const record of records) {
      if (record.chunk.id !== record.embedding.chunkId) {
        throw new Error(
          `Chunk ID ${record.chunk.id} does not match its embedding ID.`,
        );
      }

			if (!isSameEmbeddingModelInfo(record.embedding.model, modelInfo)) {
				throw new Error('A save batch must use one embedding model.');
			}

      validateVector(record.embedding.vector, modelInfo.dimensions);
    }

    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const embeddingModelId = await findOrCreateEmbeddingModel(
        client,
        modelInfo,
      );

      for (const record of records) {
        const chunkResult = await client.query<{ chunk_id: string }>(
          `INSERT INTO chunks (
             document_version_id,
             chunk_index,
             text,
             section_title,
             section_path,
             start_offset,
             end_offset,
             chunking_version
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (document_version_id, chunk_index)
           DO UPDATE SET
             text = EXCLUDED.text,
             section_title = EXCLUDED.section_title,
             section_path = EXCLUDED.section_path,
             start_offset = EXCLUDED.start_offset,
             end_offset = EXCLUDED.end_offset,
             chunking_version = EXCLUDED.chunking_version
           RETURNING chunk_id`,
          [
            record.chunk.versionId,
            record.chunk.index,
            record.chunk.text,
            record.chunk.sectionHeading ?? null,
            record.chunk.sectionHeading
              ? [record.chunk.sectionHeading]
              : [],
            record.chunk.startOffset,
            record.chunk.endOffset,
            'plain-text-v1',
          ],
        );

        const chunkId = chunkResult.rows[0]?.chunk_id;

        if (!chunkId) {
          throw new Error('Could not save the chunk.');
        }

        await client.query(
          `INSERT INTO embeddings (
             chunk_id,
             embedding_model_id,
             embedding
           )
           VALUES ($1, $2, $3::vector)
           ON CONFLICT (chunk_id, embedding_model_id)
           DO UPDATE SET embedding = EXCLUDED.embedding`,
          [
            chunkId,
            embeddingModelId,
            JSON.stringify(record.embedding.vector),
          ],
        );
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async search({
    queryVector,
    modelInfo,
    documentIds,
    topK,
  }: ChunkSearchOptions): Promise<ChunkSearchResult[]> {
    if (!Number.isInteger(topK) || topK <= 0) {
      throw new RangeError('topK must be a positive integer.');
    }

    validateVector(queryVector, modelInfo.dimensions);

    if (documentIds.length === 0) return [];

    const modelResult = await this.pool.query<{
      embedding_model_id: string;
    }>(
      `SELECT embedding_model_id
       FROM embedding_models
       WHERE provider = $1
         AND model_name = $2
         AND model_revision = $3
         AND dimensions = $4
         AND configuration = $5::jsonb`,
      [
        modelInfo.provider,
        modelInfo.model,
        modelInfo.revision,
        modelInfo.dimensions,
        JSON.stringify(modelInfo.configuration),
      ],
    );

    const embeddingModelId =
      modelResult.rows[0]?.embedding_model_id;

    if (!embeddingModelId) return [];

    const result = await this.pool.query<SearchRow>(
      `SELECT
         c.chunk_id,
         dv.contract_id,
         c.document_version_id,
         c.chunk_index,
         c.text,
         c.section_title,
         c.start_offset,
         c.end_offset,
         1 - (e.embedding <=> $1::vector) AS score
       FROM embeddings e
       JOIN chunks c
         ON c.chunk_id = e.chunk_id
       JOIN document_versions dv
         ON dv.document_version_id = c.document_version_id
       WHERE e.embedding_model_id = $2
         AND dv.contract_id = ANY($3::uuid[])
       ORDER BY e.embedding <=> $1::vector, c.chunk_id
       LIMIT $4`,
      [
        JSON.stringify(queryVector),
        embeddingModelId,
        documentIds,
        topK,
      ],
    );

    return result.rows.map((row) => ({
      chunk: {
        id: row.chunk_id,
        documentId: row.contract_id,
        versionId: row.document_version_id,
        index: row.chunk_index,
        text: row.text,
        startOffset: row.start_offset,
        endOffset: row.end_offset,
        sectionHeading: row.section_title ?? undefined,
      },
      score: Number(row.score),
    }));
  }
}