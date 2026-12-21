import { describe, expect, it } from 'vitest';
import { cosineSimilarity } from './cosineSimilarity';

describe('cosineSimilarity', () => {
	it('returns 1 for vectors pointing in the same direction', () => {
		expect(cosineSimilarity([1, 2], [2, 4])).toBeCloseTo(1);
	});

	it('returns 0 for orthogonal vectors', () => {
		expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
	});

	it('returns -1 for vectors pointing in opposite directions', () => {
		expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1);
	});

	it('rejects empty vectors', () => {
		expect(() => cosineSimilarity([], [])).toThrow(RangeError);
	});

	it('rejects vectors with different dimensions', () => {
		expect(() => cosineSimilarity([1, 2], [1])).toThrow(RangeError);
	});

	it('rejects zero-length vectors', () => {
		expect(() => cosineSimilarity([0, 0], [1, 2])).toThrow(RangeError);
	});

	it('rejects non-finite values', () => {
		expect(() => cosineSimilarity([1, Number.NaN], [1, 2]))
			.toThrow(RangeError);
	});
});
