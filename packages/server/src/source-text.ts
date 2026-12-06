import { stripThoughtBlocksText } from "@rcm/shared";

export function stripThoughtBlocks(value: string): string {
  return stripThoughtBlocksText(value).trimStart();
}
