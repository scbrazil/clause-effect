CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE workspaces (
	workspace_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	name text NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE contracts (
	contract_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	workspace_id uuid NOT NULL
		REFERENCES workspaces (workspace_id) ON DELETE RESTRICT,
	title text NOT NULL,
	status text NOT NULL DEFAULT 'active'
		CHECK (status IN ('active', 'archived')),
	created_at timestamptz NOT NULL DEFAULT now(),
	updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE document_versions (
	document_version_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	contract_id uuid NOT NULL
		REFERENCES contracts (contract_id) ON DELETE CASCADE,
	version_number integer NOT NULL CHECK (version_number > 0),
	source_filename text,
	source_mime_type text,
	source_storage_key text,
	content_sha256 char(64),
	extracted_text text NOT NULL,
	ingestion_status text NOT NULL DEFAULT 'pending'
		CHECK (ingestion_status IN ('pending', 'processing', 'ready', 'failed')),
	created_at timestamptz NOT NULL DEFAULT now(),
	UNIQUE (contract_id, version_number)
);

CREATE TABLE chunks (
	chunk_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	document_version_id uuid NOT NULL
		REFERENCES document_versions (document_version_id) ON DELETE CASCADE,
	chunk_index integer NOT NULL CHECK (chunk_index >= 0),
	text text NOT NULL,
	section_number text,
	section_title text,
	section_path text[] NOT NULL DEFAULT '{}',
	start_offset integer NOT NULL CHECK (start_offset >= 0),
	end_offset integer NOT NULL CHECK (end_offset >= start_offset),
	page_start integer,
	page_end integer,
	chunking_version text NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	CHECK (
		(page_start IS NULL AND page_end IS NULL)
		OR (
			page_start IS NOT NULL
			AND page_end IS NOT NULL
			AND page_start > 0
			AND page_end >= page_start
		)
	),
	UNIQUE (document_version_id, chunk_index)
);

CREATE TABLE embedding_models (
	embedding_model_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	provider text NOT NULL,
	model_name text NOT NULL,
	model_revision text NOT NULL,
	dimensions integer NOT NULL CHECK (dimensions > 0),
	configuration jsonb NOT NULL default '{}',
	created_at timestamptz NOT NULL default now(),
	UNIQUE (
		provider,
		model_name,
		model_revision,
		dimensions,
		configuration
	)
);

CREATE TABLE embeddings (
	chunk_id uuid NOT NULL
		REFERENCES chunks (chunk_id) ON DELETE CASCADE,
	embedding_model_id uuid NOT NULL
		REFERENCES embedding_models (embedding_model_id) ON DELETE RESTRICT,
	embedding vector NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (chunk_id, embedding_model_id)
);

CREATE INDEX contracts_workspace_idx
	ON contracts (workspace_id);

CREATE INDEX embeddings_model_idx
	ON embeddings (embedding_model_id);
