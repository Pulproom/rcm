import type { ChristmasLetter } from "@rcm/shared";
import { KYOBO_HANDWRITING_FACE } from "../album/themes/paper.js";
import { visibleLetterBody } from "../christmas-letter.js";
import { escapeHtml as esc } from "./film/ui.js";
import { LETTER_PAPER_CSS } from "./phone/mail-css.js";

const bow = `<svg class="letter-bow" viewBox="0 0 48 30" aria-hidden="true">
  <path d="M23 14c-2 5-5 10-9 14l4 .5 1.5-3.5c1.5-3 3.5-7 5-10z" fill="#a8332d"/>
  <path d="M25 14c2 5 5 10 9 14l-4 .5-1.5-3.5c-1.5-3-3.5-7-5-10z" fill="#a8332d"/>
  <path d="M24 13C18 4 6 2 5 9s9 8 19 4z" fill="#c8423b"/>
  <path d="M24 13c6-9 18-11 19-4s-9 8-19 4z" fill="#c8423b"/>
  <path d="M21 11.5C16 7 10 6.5 8.5 9" fill="none" stroke="#e8857c" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M27 11.5c5-4.5 11-5 12.5-2.5" fill="none" stroke="#e8857c" stroke-width="1.2" stroke-linecap="round"/>
  <rect x="21.2" y="10" width="5.6" height="6.4" rx="2.2" fill="#b53a33"/>
  <circle cx="24" cy="5" r="1.3" fill="#e9c46a"/>
</svg>`;
const holly = `<svg class="letter-sprig" viewBox="0 0 120 16" aria-hidden="true">
  <g stroke="#cdb9a3" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="0.1 5">
    <path d="M8 8h32"/><path d="M80 8h32"/>
  </g>
  <path d="M60 8c-6-5-13-4-16 0 3 4 10 5 16 0z" fill="#4e7a5a"/>
  <path d="M60 8c6-5 13-4 16 0-3 4-10 5-16 0z" fill="#5d8a68"/>
  <path d="M59 8H47M61 8h12" stroke="#cfe0d2" stroke-width=".8" stroke-linecap="round"/>
  <circle cx="57" cy="10" r="2.2" fill="#c8423b"/>
  <circle cx="63" cy="10" r="2.2" fill="#c8423b"/>
  <circle cx="60" cy="6.4" r="2.2" fill="#d9524a"/>
  <circle cx="59.3" cy="5.7" r=".6" fill="#fcf7ee"/>
</svg>`;

type PaperLetter = Pick<ChristmasLetter, "sender" | "recipient" | "body" | "createdAt">;

export function letterPaper(letter: PaperLetter): string {
  const body = visibleLetterBody(letter.body);
  if (!body) return "";
  return `${bow}<div class="letter-to">To. ${esc(letter.recipient)}</div>
    <p>${esc(body)}</p>
    ${holly}<div class="letter-from">From. ${esc(letter.sender)}</div>`;
}

export function letterHtmlFile(letter: PaperLetter) {
  const content = letterPaper(letter);
  if (!content) throw new Error("Empty letter");
  const date = new Date(letter.createdAt);
  const day = [date.getFullYear(), date.getMonth()+1, date.getDate()].map(n => String(n).padStart(2,"0")).join("-");
  const title = `${letter.sender}의 크리스마스 편지`;
  const sender = Array.from(letter.sender.replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,"_").trim()).slice(0,55).join("") || "캐릭터";
  const filename = `${sender}의 크리스마스 편지_${day}.html`;
  const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${esc(title)}</title>
<style>
${KYOBO_HANDWRITING_FACE}
${LETTER_PAPER_CSS}
body { display:flex; flex-direction:column; min-height:100vh; min-height:100dvh; margin:0; box-sizing:border-box;
  padding:clamp(32px,6vw,64px) 14px; background:#ede5d9; }
@media print { body { display:block; padding:0; background:white; } .letter-paper { box-shadow:none; } }
</style></head>
<body><article class="letter-paper">${content}</article></body></html>`;
  return {filename,html};
}
