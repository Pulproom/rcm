const quotePairs = ['""', "''", "“”", "‘’", "「」", "『』", "«»"];

export function hasOuterQuotes(text: string): boolean {
  const line = text.trim();
  return line.length >= 2 && quotePairs.includes(line.charAt(0) + line.charAt(line.length - 1));
}

/** Format the visible line before HTML escaping, leaving quotes inside the dialogue alone. */
export function quoteDialogue(text: string): string {
  const line = text.trim();
  return !line || hasOuterQuotes(line) ? line : `“${line}”`;
}
