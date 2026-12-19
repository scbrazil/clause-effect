export const isSectionHeading = (text: string): boolean =>
	/^\d+(?:\.\d+)*\.?\s+\S/.test(text.trim());