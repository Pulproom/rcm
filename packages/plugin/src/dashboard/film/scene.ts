import { formatStoryTime } from "@rcm/shared";
import { lex } from "../lexicon.js";

export function slugline(no: number, place: string | null): string {
  return lex().slug(no, place);
}

/** Date-only credits use the same formatter as all other dashboard story times. */
export function sceneDate(storyTime: string | null): string | null {
  return storyTime ? formatStoryTime(storyTime, true) : null;
}
