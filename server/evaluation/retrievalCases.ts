export interface RetrievalEvaluationCase {
	query: string;
	relevantSectionHeadings: string[];
}

export const retrievalEvaluationCases: RetrievalEvaluationCase[] = [
	{
		query: 'What can the customer do with the subscription?',
		relevantSectionHeadings: ['1. Agreement and Services'],
	},
	{
		query: 'Can the provider remove important features during the paid term?',
		relevantSectionHeadings: ['1. Agreement and Services'],
	},
	{
		query: 'How much downtime is allowed?',
		relevantSectionHeadings: ['2. Availability and Support'],
	},
	{
		query: 'How quickly should the provider acknowledge a serious outage?',
		relevantSectionHeadings: ['2. Availability and Support'],
	},
	{
		query: 'How long does the customer have to pay an invoice?',
		relevantSectionHeadings: ['3. Fees and Payment'],
	},
	{
		query: 'When can the provider suspend access over a late bill?',
		relevantSectionHeadings: ['3. Fees and Payment'],
	},
	{
		query: 'How should each side handle private business information?',
		relevantSectionHeadings: ['4. Confidentiality'],
	},
	{
		query: 'What kinds of information are excluded from the confidentiality duties?',
		relevantSectionHeadings: ['4. Confidentiality'],
	},
	{
		query: 'What safeguards protect the customer’s business records?',
		relevantSectionHeadings: ['5. Customer Data and Security'],
	},
	{
		query: 'What must the provider do after unauthorized access to customer data?',
		relevantSectionHeadings: ['5. Customer Data and Security'],
	},
	{
		query: 'Who owns the software and the submitted business records?',
		relevantSectionHeadings: [
			'5. Customer Data and Security',
			'6. Ownership and License',
		],
	},
	{
		query: 'Can the provider use the customer’s product suggestions?',
		relevantSectionHeadings: ['6. Ownership and License'],
	},
	{
		query: 'What does the provider promise about how the service works?',
		relevantSectionHeadings: ['7. Warranties and Disclaimers'],
	},
	{
		query: 'What should the customer do when the service fails to meet that promise?',
		relevantSectionHeadings: ['7. Warranties and Disclaimers'],
	},
	{
		query: 'Who handles a third-party claim that the software infringes someone’s rights?',
		relevantSectionHeadings: ['8. Indemnification'],
	},
	{
		query: 'What does the customer need to do after receiving such a claim?',
		relevantSectionHeadings: ['8. Indemnification'],
	},
	{
		query: 'Who pays for indirect damages?',
		relevantSectionHeadings: ['9. Limitation of Liability'],
	},
	{
		query: 'Can either side recover lost profits?',
		relevantSectionHeadings: ['9. Limitation of Liability'],
	},
	{
		query: 'How is the maximum amount of liability calculated?',
		relevantSectionHeadings: ['9. Limitation of Liability'],
	},
	{
		query: 'How much notice is needed to prevent renewal?',
		relevantSectionHeadings: ['10. Term and Termination'],
	},
	{
		query: 'When can a party end the agreement after a breach?',
		relevantSectionHeadings: ['10. Term and Termination'],
	},
	{
		query: 'Which state’s law governs the agreement?',
		relevantSectionHeadings: ['11. General Terms'],
	},
	{
		query: 'Can either party transfer the agreement without permission?',
		relevantSectionHeadings: ['11. General Terms'],
	},
];
