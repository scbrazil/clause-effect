import { Pool } from 'pg';

export const createPostgresPool = (connectionString: string) => {
	if (!connectionString.trim()) {
		throw new Error('PostgreSQL connection string must not be empty.');
	}

	return new Pool({ connectionString });
};
