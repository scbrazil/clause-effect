import type { EmbeddingModelInfo } from "../embeddings/types";
import type { PoolClient } from "pg";

export const findOrCreateEmbeddingModel = async (
	client: PoolClient,
	modelInfo: EmbeddingModelInfo,
): Promise<string> => {
	const values = [
    modelInfo.provider,
    modelInfo.model,
    modelInfo.revision,
    modelInfo.dimensions,
   	JSON.stringify(modelInfo.configuration),
	];

  await client.query(
    `INSERT INTO embedding_models (
       provider,
       model_name,
       model_revision,
       dimensions,
       configuration
     )
     VALUES ($1, $2, $3, $4, $5::jsonb)
     ON CONFLICT (
       provider,
       model_name,
       model_revision,
       dimensions,
       configuration
     ) DO NOTHING`,
    values,
  );

	const result = await client.query<{ embedding_model_id: string }>(
		`SELECT embedding_model_id
		FROM embedding_models
		WHERE provider = $1
			AND model_name = $2
			AND model_revision = $3
			AND dimensions = $4
			AND configuration = $5::jsonb`,
		values,
	);

	const embeddingModelId = result.rows[0]?.embedding_model_id;

	if (!embeddingModelId) {
		throw new Error('Could not find or register the embedding model.');
	}

	return embeddingModelId;
};
