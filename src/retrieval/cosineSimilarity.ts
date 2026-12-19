export const cosineSimilarity = (
	left: number[],
	right: number[],
): number => {
	if (left.length === 0 || right.length === 0) {
		throw new RangeError('Vectors cannot be empty.');
	}

	if (left.length !== right.length) {
		throw new RangeError('Vectors must have the same number of dimensions.');
	}

	let dotProduct = 0;
	let leftMagnitudeSquared = 0;
	let rightMagnitudeSquared = 0;

	for (let index = 0; index < left.length; index++) {
		const leftValue = left[index];
		const rightValue = right[index];

		if (!Number.isFinite(leftValue) || !Number.isFinite(rightValue)) {
			throw new RangeError('Vectors must contain only finite numbers.');
		}

		dotProduct += leftValue * rightValue;
		leftMagnitudeSquared += leftValue ** 2;
		rightMagnitudeSquared += rightValue ** 2;
	}

	if (leftMagnitudeSquared === 0 || rightMagnitudeSquared === 0) {
		throw new RangeError('Zero-length vectors cannot be compared.');
	}

	return dotProduct / Math.sqrt(leftMagnitudeSquared * rightMagnitudeSquared);
};
