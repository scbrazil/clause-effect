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
		const results = await retrieveFromStore(
			evaluationCase.query,
			provider,
			store,
			[documentId],
			TOP_K,
		);

		const relevantResultIndex = results.findIndex(({ chunk }) =>
			evaluationCase.relevantSectionHeadings.includes(
				chunk.sectionHeading ?? '',
			),
		);

		const rank = relevantResultIndex + 1;

		if (relevantResultIndex !== -1) {
			hitsAtK++;
			reciprocalRankTotal += 1 / rank;
		}

		const rankedSections = results.map(
			({ chunk, score }, index) =>
				`${index + 1}. ${chunk.sectionHeading ?? '(no heading)'} (${score.toFixed(3)})`,
		);

		console.log(`\nQuery: ${evaluationCase.query}`);
		console.log(`Relevant: ${evaluationCase.relevantSectionHeadings.join(', ')}`);
		console.log(`Ranked: ${rankedSections.join(' | ') || '(no results)'}`);
		console.log(`Relevant section rank: ${relevantResultIndex === -1 ? 'not in top K' : rank}`);
	};

	const hitRate = hitsAtK / retrievalEvaluationCases.length;
	const meanReciprocalRank =
	reciprocalRankTotal / retrievalEvaluationCases.length;

	console.log('\nEvaluation summary');
	console.log(`Hit@${TOP_K}: ${hitsAtK}/${retrievalEvaluationCases.length} (${(hitRate * 100).toFixed(1)}%)`);
	console.log(`MRR@${TOP_K}: ${meanReciprocalRank.toFixed(3)}`);
};

await evaluateRetrieval();
