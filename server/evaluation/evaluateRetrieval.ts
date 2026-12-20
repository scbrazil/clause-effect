import { LocalEmbeddingProvider } from "../../src/embeddings/LocalEmbeddingProvider";
import { retrieveFromStore } from "../../src/retrieval/retrieveFromStore";
import { createMockAgreementStore } from "../mock/createMockAgreementStore";
import { retrievalEvaluationCases } from "./retrievalCases";

const TOP_K = 3;

const evaluateRetrieval = async () => {
	const provider = new LocalEmbeddingProvider();
	const { store, documentId } = await createMockAgreementStore(provider);

	let hitsAtK = 0;
	let reciprocalRankTotal = 0;

	for (const evaluationCase of retrievalEvaluationCases) {
		const allResults = await retrieveFromStore(
			evaluationCase.query,
			provider,
			store,
			[documentId],
			Number.MAX_SAFE_INTEGER,
		);

		const results = allResults.slice(0, TOP_K);

		const relevantResultIndex = allResults.findIndex(({ chunk }) =>
			evaluationCase.relevantSectionHeadings.includes(
				chunk.sectionHeading ?? '',
			),
		);

		const rank = relevantResultIndex + 1;

		if (relevantResultIndex !== -1 && relevantResultIndex < TOP_K) {
			hitsAtK++;
			reciprocalRankTotal += 1 / rank;
		}

		const rankedSections = results.map(
			({ chunk, score }, index) => {
				const excerpt = chunk.text.replace(/\s+/g, ' ').trim();
				const preview = excerpt.length > 180 ? `${excerpt.slice(0, 180)}...` : excerpt;

				return `${index + 1}. ${chunk.sectionHeading ?? '(no heading)'} [${chunk.id}] (${score.toFixed(3)}): ${preview}`;
			});

		console.log(`\nQuery: ${evaluationCase.query}`);
		console.log(`Relevant: ${evaluationCase.relevantSectionHeadings.join(', ')}`);
		console.log(`Ranked: ${rankedSections.join(' | ') || '(no results)'}`);
		console.log(`Relevant section rank: ${
			relevantResultIndex === -1
				? 'not retrieved'
				: rank <= TOP_K
					? rank
					: `${rank} (outside top K)`
			}`,
		);
	};

	const hitRate = hitsAtK / retrievalEvaluationCases.length;
	const meanReciprocalRank =
	reciprocalRankTotal / retrievalEvaluationCases.length;

	console.log('\nEvaluation summary');
	console.log(`Hit@${TOP_K}: ${hitsAtK}/${retrievalEvaluationCases.length} (${(hitRate * 100).toFixed(1)}%)`);
	console.log(`MRR@${TOP_K}: ${meanReciprocalRank.toFixed(3)}`);
};

await evaluateRetrieval();
