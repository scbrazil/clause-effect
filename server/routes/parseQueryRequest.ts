type QueryRequestResult =
	| { ok: true; query: string; topK: number}
	| { ok: false; error: string };

export const parseQueryRequest = (body: unknown): QueryRequestResult => {
	if (body === null || typeof body !== 'object' || Array.isArray(body)) {
		return { ok: false, error: 'Request body must be an object.'};
	}

	const { query, topK: requestedTopK } = body as {
		query?: unknown;
		topK?: unknown;
	};

	if (typeof query !== 'string' || !query.trim()) {
		return { ok: false, error: 'query must be non-empty text.' };
	}

	const topK = requestedTopK === undefined ? 3 : requestedTopK;

	if (
		typeof topK !== 'number' ||
		!Number.isInteger(topK) ||
		topK <= 0 ||
		topK > 20
	) {
		return { ok: false, error: 'topK must be an integer from 1 to 20.'};
	}

	return { ok: true, query, topK };
};
