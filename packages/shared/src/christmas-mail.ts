export interface ChristmasLetter {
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
