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