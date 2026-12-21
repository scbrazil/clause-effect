import type { EmbeddingModelInfo } from "./types";

export const isSameEmbeddingModelInfo = (
	left: EmbeddingModelInfo,
	right: EmbeddingModelInfo,
): boolean => {
	const sameConfiguration =
		Object.keys(left.configuration).length ===
			Object.keys(right.configuration).length &&
		Object.entries(left.configuration).every(
				([key, value]) => right.configuration[key] === value,
		);

	return (
		left.provider === right.provider &&
		left.model === right.model &&
		left.revision === right.revision &&
		left.dimensions === right.dimensions &&
		sameConfiguration
	);
};
