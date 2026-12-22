export interface GenerationContextChunk {
	chunkId: string;
	sectionHeading?: string;
	text: string;
}

export interface GenerationRequest {
	question: string;
	contextChunks: GenerationContextChunk[];
}

export type GeneratedAnswerStatus =
	| 'answered'
	| 'insufficient_evidence';

export interface GeneratedAnswer {
	status: GeneratedAnswerStatus;
	answer: string;
	citedChunkIds: string[];
}

export interface GenerationProvider {
	generateAnswer(request: GenerationRequest): Promise<GeneratedAnswer>;
}

export type ClaimSupportStatus =
	| 'supported'
	| 'contradicted'
	| 'unclear';

export type VerificationEvidenceRelation =
	| 'supports'
	| 'contradicts'
	| 'context';

export interface VerificationContextSpan {
	spanId: string;
	chunkId: string;
	documentId: string;
	versionId: string;
	sectionHeading?: string;
	text: string;
	startOffset: number;
	endOffset: number;
}

export interface VerificationEvidence {
	spanIds: string[];
	relation: VerificationEvidenceRelation;
}

export interface VerifiedClaim {
	claim: string;
	status: ClaimSupportStatus;
	reviewedChunkIds: string[];
	evidence: VerificationEvidence[];
	explanation: string;
}

export interface AnswerVerificationRequest {
	question: string;
	answer: string;
	contextSpans: VerificationContextSpan[];
}

export interface AnswerVerification {
	claims: VerifiedClaim[];
}

export interface AnswerVerifier {
	verifyAnswer(
		request: AnswerVerificationRequest,
	): Promise<AnswerVerification>;
}
