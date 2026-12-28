export const LETTER_OCCASIONS = ["christmas", "new-year"] as const;
export type LetterOccasion = typeof LETTER_OCCASIONS[number];

export interface ChristmasLetter {
  /** Letters saved before the New Year update are Christmas letters. */
  occasion?: LetterOccasion;
  id: string;
  bot: string;
  chat: string;
  sender: string;
  recipient: string;
  body: string;
  createdAt: number;
}
export type LetterHeader = Omit<ChristmasLetter, "body">;

export interface LetterContext {
  people: { name: string; displayName: string }[];
  sender: string;
  story: string[];
  current: string[];
  relationships: string[];
  /** Ordered by selection priority, with chronology retained for presentation. */
  memories: { order: number; text: string; details?: string[] }[];
}
