import { estimateTokens } from "./token-estimate.js";
import type { MemoryLanguage, SearchQuerySignal } from "./contracts.js";

export const RISU_CONTINUATION_MARKER = "*says nothing*";

const FOCUS_QUERY_TOKEN_LIMIT = 1_200;
const SCENE_QUERY_TOKEN_LIMIT = 1_200;
const SCENE_MESSAGE_LIMIT = 4;

const QUERY_OMISSION = "\n[…]\n";

function splitOversizedQueryUnit(value: string, tokenLimit: number): string[] {
  const text = value.trim();
  if (!text || estimateTokens(text) <= tokenLimit) return text ? [text] : [];
  const words = text.split(/\s+/u).filter(Boolean);
  if (words.length <= 1) {
    const characters = [...text];
    const chunks: string[] = [];
    let current = "";
    for (const character of characters) {
      const candidate = `${current}${character}`;
      if (current && estimateTokens(candidate) > tokenLimit) {
        chunks.push(current);
        current = character;
      } else current = candidate;
    }
    if (current) chunks.push(current);
    return chunks;
  }
  const chunks: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && estimateTokens(candidate) > tokenLimit) {
      chunks.push(current);
      current = word;
    } else current = candidate;
  }
  if (current) chunks.push(current);
  return chunks.flatMap((chunk) => estimateTokens(chunk) > tokenLimit
    ? splitOversizedQueryUnit(chunk, tokenLimit)
    : [chunk]);
}

function queryUnits(value: string, tokenLimit: number): string[] {
  const paragraphs = value.split(/\n\s*\n+/u).map((item) => item.trim()).filter(Boolean);
  const source = paragraphs.length > 0 ? paragraphs : [value.trim()];
  const maximumUnitTokens = Math.max(48, Math.floor(tokenLimit / 5));
  return source.flatMap((paragraph) => {
    const sentences = paragraph.split(/(?<=[.!?。！？])\s+/u).map((item) => item.trim()).filter(Boolean);
    return (sentences.length > 0 ? sentences : [paragraph])
      .flatMap((sentence) => splitOversizedQueryUnit(sentence, maximumUnitTokens));
  });
}

function boundedQueryText(value: string, tokenLimit: number): string {
  const text = value.trim();
  if (estimateTokens(text) <= tokenLimit) return text;
  const units = queryUnits(text, tokenLimit);
  if (units.length === 0) return "";
  const selected = new Set<number>([units.length - 1]);
  const assembled = (indexes: Set<number>): string => [...indexes]
    .sort((left, right) => left - right)
    .map((index) => units[index]!)
    .join(QUERY_OMISSION);
  while (selected.size < units.length) {
    const candidates = units.map((_, index) => index).filter((index) => !selected.has(index));
    candidates.sort((left, right) => {
      const normalized = (index: number): number => units.length <= 1 ? 1 : index / (units.length - 1);
      const distance = (index: number): number => Math.min(...[...selected].map((picked) => Math.abs(normalized(index) - normalized(picked))));
      return (distance(right) + normalized(right) * 0.02) - (distance(left) + normalized(left) * 0.02);
    });
    const next = candidates.find((index) => estimateTokens(assembled(new Set([...selected, index]))) <= tokenLimit);
    if (next === undefined) break;
    selected.add(next);
  }
  const result = assembled(selected);
  if (estimateTokens(result) <= tokenLimit) return result;
  return splitOversizedQueryUnit(units.at(-1)!, tokenLimit)[0] ?? "";
}

function focusInformation(value: string): number {
  const tokens = new Set(normalizeSearchTokens(value));
  const tokenSignal = Math.min(1, tokens.size / 8);
  const lengthSignal = Math.min(1, value.trim().length / 80);
  return tokenSignal * 0.7 + lengthSignal * 0.3;
}

export function composeQuerySignals(
  messages: Array<{ role: "user" | "assistant" | "system"; content: string; disabled?: boolean; id?: string }>,
): SearchQuerySignal[] {
  const active = messages.filter((message) => !message.disabled && message.role !== "system" && message.content.trim());
  const lastUser = [...active].reverse().findIndex(message => message.role === 'user');
  const focusIndex = lastUser < 0 ? -1 : active.length - lastUser - 1;
  const rawFocus = focusIndex >= 0 ? active[focusIndex]!.content : active.at(-1)?.content ?? "continue";
  // PocketRisu owns this exact empty-input marker. It remains in the source
  // ledger and extraction input, but it is not natural-language recall intent.
  const continuation = rawFocus.trim() === RISU_CONTINUATION_MARKER;
  const focus = continuation ? "" : boundedQueryText(rawFocus, FOCUS_QUERY_TOKEN_LIMIT);
  const sceneSource = (focusIndex >= 0 ? active.slice(0, focusIndex) : active.slice(0, -1))
    .filter((message) => !(message.role === "user" && message.content.trim() === RISU_CONTINUATION_MARKER))
    .slice(-SCENE_MESSAGE_LIMIT);
  const scene = boundedQueryText(sceneSource.map((message) => `${message.role.toUpperCase()}: ${message.content}`).join("\n\n"), SCENE_QUERY_TOKEN_LIMIT);
  const provenance = (rows: typeof messages) => rows.some(row => row.id !== undefined) ? { sourceMessageIds: rows.flatMap(row => row.id ? [row.id] : []) } : {};
  const focusSource = focusIndex >= 0 ? [active[focusIndex]!] : active.slice(-1);
  if (continuation) return scene
    ? [
      { kind: "continuation", text: RISU_CONTINUATION_MARKER, weight: 0, ...provenance(focusSource) },
      { kind: "scene", text: scene, weight: 1, ...provenance(sceneSource) },
    ]
    : [{ kind: "continuation", text: RISU_CONTINUATION_MARKER, weight: 0, ...provenance(focusSource) }];
  if (!scene) return [{ kind: "focus", text: focus || "continue", weight: 1, ...provenance(focusSource) }];
  const focusWeight = 0.2 + focusInformation(focus) * 0.4;
  return [
    { kind: "focus", text: focus || "continue", weight: Number(focusWeight.toFixed(3)), ...provenance(focusSource) },
    { kind: "scene", text: scene, weight: Number((1 - focusWeight).toFixed(3)), ...provenance(sceneSource) },
  ];
}

const inferredSearchLanguage = (text: string): MemoryLanguage => {
  if (/[가-힣]/u.test(text)) return "ko";
  if (/[ぁ-ゖァ-ヺ]/u.test(text)) return "ja";
  if (/\p{Script=Han}/u.test(text)) return "zh";
  return "en";
};

const cjkNgrams = (value: string, sizes: number[]): string[] => {
  const characters = [...value];
  const result: string[] = [];
  for (const size of sizes) {
    if (characters.length < size) continue;
    for (let index = 0; index <= characters.length - size; index += 1) result.push(characters.slice(index, index + size).join(""));
  }
  return result;
};

export const normalizeSearchTokens = (text: string, language?: MemoryLanguage, limit = 96): string[] => {
  const normalized = text.normalize("NFKC").toLocaleLowerCase();
  const selectedLanguage = language ?? inferredSearchLanguage(normalized);
  const tokens: string[] = [];
  const seen = new Set<string>();
  const add = (value: string): void => {
    if (tokens.length < limit && !seen.has(value) && [...value].length >= 2) {
      seen.add(value);
      tokens.push(value);
    }
  };
  const raw = normalized.match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  // Once the requested prefix is full, later tokens cannot change it.
  for (const token of raw) {
    add(token);
    if (tokens.length >= limit) return tokens;
  }

  const appendKorean = (): void => {
    if (!/[가-힣]/u.test(normalized)) return;
    for (const token of raw) {
      if (!/[가-힣]/u.test(token)) continue;
      const stem = token.replace(/(?:에게서|한테서|으로부터|이라고|라고|에서는|에서|으로|에게|한테|까지|부터|처럼|보다|이나|나|와|과|은|는|이|가|을|를|에|의|도|만)$/u, "")
        .replace(/(?:했습니다|하였다|했다|했던|하는|하고|하며|였다|였던|이다|된다|되었다|있는|있던)$/u, "");
      add(stem);
      if ([...stem].length >= 3) cjkNgrams(stem, [2, 3]).forEach(add);
      if (tokens.length >= limit) return;
    }
  };

  const appendCjk = (): void => {
    const hasCjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(normalized);
    if (!hasCjk && selectedLanguage !== "ja" && selectedLanguage !== "zh") return;
    const chunks = normalized.match(/[\p{Script=Han}々〆ヵヶ]+|[\p{Script=Hiragana}ー]+|[\p{Script=Katakana}ー]+|[\p{Script=Latin}\p{N}]{2,}/gu) ?? [];
    for (const chunk of chunks) {
      add(chunk);
      if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(chunk)) cjkNgrams(chunk, [2, 3]).forEach(add);
      if (tokens.length >= limit) return;
    }
  };

  if (selectedLanguage === "ko") {
    appendKorean();
    if (tokens.length < limit) appendCjk();
  } else {
    appendCjk();
    if (tokens.length < limit) appendKorean();
  }
  return tokens;
};

export const augmentSearchText = (text: string, language?: MemoryLanguage): string => {
  const words = text.match(/\S+/gu) ?? [];
  if (words.length <= 32) {
    const normalized = normalizeSearchTokens(text, language).join(" ");
    return normalized ? `${text} ${normalized}` : text;
  }
  // FTS5 unicode61 already indexes plain standalone ASCII words directly from `text`.
  // Skip those in long-document augmentation so they do not exhaust the token cap before
  // trailing CJK/Korean segments are decomposed.
  const rawAscii = new Set((text.toLocaleLowerCase().match(/\b[a-z0-9]{2,}\b/gu) ?? []));
  const seen = new Set<string>();
  const augmented: string[] = [];
  for (let offset = 0; offset < words.length && augmented.length < 512; offset += 32) {
    for (const token of normalizeSearchTokens(words.slice(offset, offset + 32).join(" "), language)) {
      if (seen.has(token) || (/^[a-z0-9]{2,}$/.test(token) && rawAscii.has(token))) continue;
      seen.add(token);
      augmented.push(token);
      if (augmented.length >= 512) break;
    }
  }
  return augmented.length ? `${text} ${augmented.join(" ")}` : text;
};
