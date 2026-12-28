import type { ChristmasLetter, LetterOccasion } from "@rcm/shared";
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

const firework = `<svg class="letter-firework" viewBox="141 0 78 54" aria-hidden="true">
  <path d="M183.52,25.06Q189.84,25.59 197.47,26.96" fill="none" stroke="#fff0c6" stroke-width="0.66" stroke-linejoin="round" stroke-linecap="round" opacity="0.57"/>
  <circle cx="200.5" cy="27.72" r="0.95" fill="#fff0c6"/>
  <path d="M185.69,26.76Q189.17,28.08 193.49,29.97" fill="none" stroke="#e5c590" stroke-width="0.63" stroke-linejoin="round" stroke-linecap="round" opacity="0.75"/>
  <circle cx="199.1" cy="32.85" r="0.6" fill="#e5c590"/>
  <path d="M182.47,26.5Q188.43,30.61 195.11,35.98" fill="none" stroke="#cca875" stroke-width="0.85" stroke-linejoin="round" stroke-linecap="round" opacity="0.64"/>
  <circle cx="197.56" cy="38.16" r="0.94" fill="#cca875"/>
  <path d="M183.85,29.18Q186.25,32.02 190.16,37.02" fill="none" stroke="#fff0c6" stroke-width="0.60" stroke-linejoin="round" stroke-linecap="round" opacity="0.74"/>
  <circle cx="193.03" cy="40.99" r="0.47" fill="#fff0c6"/>
  <path d="M181.41,27.92Q183.57,32.72 184.8,35.64" fill="none" stroke="#e5c590" stroke-width="0.64" stroke-linejoin="round" stroke-linecap="round" opacity="0.55"/>
  <circle cx="187.43" cy="42.3" r="0.66" fill="#e5c590"/>
  <path d="M180.59,27.69Q181.72,33.28 182.48,37.22" fill="none" stroke="#cca875" stroke-width="0.89" stroke-linejoin="round" stroke-linecap="round" opacity="0.57"/>
  <circle cx="183.59" cy="43.45" r="0.79" fill="#cca875"/>
  <path d="M179.87,27.51Q179.55,34.47 179.2,42.69" fill="none" stroke="#fff0c6" stroke-width="0.68" stroke-linejoin="round" stroke-linecap="round" opacity="0.6"/>
  <circle cx="179.06" cy="46.08" r="0.74" fill="#fff0c6"/>
  <path d="M178.45,29.31Q176.95,33.78 175.65,37.87" fill="none" stroke="#e5c590" stroke-width="0.65" stroke-linejoin="round" stroke-linecap="round" opacity="0.6"/>
  <circle cx="173.64" cy="44.62" r="0.55" fill="#e5c590"/>
  <path d="M177.42,28.66Q174.6,32.98 170.18,40.41" fill="none" stroke="#cca875" stroke-width="0.62" stroke-linejoin="round" stroke-linecap="round" opacity="0.56"/>
  <circle cx="168.74" cy="43.01" r="0.46" fill="#cca875"/>
  <path d="M175.94,28.48Q172.21,32 167.77,36.59" fill="none" stroke="#fff0c6" stroke-width="0.65" stroke-linejoin="round" stroke-linecap="round" opacity="0.75"/>
  <circle cx="163.77" cy="41.1" r="0.65" fill="#fff0c6"/>
  <path d="M177.36,26.25Q170.52,29.98 163.12,34.83" fill="none" stroke="#e5c590" stroke-width="0.83" stroke-linejoin="round" stroke-linecap="round" opacity="0.69"/>
  <circle cx="160.24" cy="36.95" r="0.94" fill="#e5c590"/>
  <path d="M175.44,25.82Q171.69,26.74 165.66,28.71" fill="none" stroke="#cca875" stroke-width="0.70" stroke-linejoin="round" stroke-linecap="round" opacity="0.72"/>
  <circle cx="162.7" cy="29.9" r="0.98" fill="#cca875"/>
  <path d="M175.24,24.59Q170.08,24.49 162.75,24.98" fill="none" stroke="#fff0c6" stroke-width="0.90" stroke-linejoin="round" stroke-linecap="round" opacity="0.67"/>
  <circle cx="159.33" cy="25.46" r="0.51" fill="#fff0c6"/>
  <path d="M175.84,23.41Q171.63,22.1 165.77,20.8" fill="none" stroke="#e5c590" stroke-width="0.85" stroke-linejoin="round" stroke-linecap="round" opacity="0.85"/>
  <circle cx="162.57" cy="20.34" r="0.93" fill="#e5c590"/>
  <path d="M176.9,22.67Q173.41,20.35 169.59,18.17" fill="none" stroke="#cca875" stroke-width="0.56" stroke-linejoin="round" stroke-linecap="round" opacity="0.83"/>
  <circle cx="166.28" cy="16.59" r="0.67" fill="#cca875"/>
  <path d="M178.13,22.29Q174.47,17.44 170.67,13.01" fill="none" stroke="#fff0c6" stroke-width="0.80" stroke-linejoin="round" stroke-linecap="round" opacity="0.76"/>
  <circle cx="168.49" cy="10.76" r="0.66" fill="#fff0c6"/>
  <path d="M179.18,22.64Q177.56,18.28 176.45,15.56" fill="none" stroke="#e5c590" stroke-width="0.75" stroke-linejoin="round" stroke-linecap="round" opacity="0.75"/>
  <circle cx="174.91" cy="12.15" r="0.75" fill="#e5c590"/>
  <path d="M179.78,22.23Q179.3,16.55 179,13.29" fill="none" stroke="#cca875" stroke-width="0.87" stroke-linejoin="round" stroke-linecap="round" opacity="0.69"/>
  <circle cx="178.54" cy="8.77" r="0.94" fill="#cca875"/>
  <path d="M180.95,20.51Q181.56,17.84 182.35,14.6" fill="none" stroke="#fff0c6" stroke-width="0.71" stroke-linejoin="round" stroke-linecap="round" opacity="0.71"/>
  <circle cx="183.25" cy="11.27" r="0.62" fill="#fff0c6"/>
  <path d="M181.3,22.43Q183.35,18.7 185.66,14.94" fill="none" stroke="#e5c590" stroke-width="0.88" stroke-linejoin="round" stroke-linecap="round" opacity="0.59"/>
  <circle cx="186.98" cy="13.02" r="0.65" fill="#e5c590"/>
  <path d="M183.98,21.06Q186.77,18.57 191.66,14.74" fill="none" stroke="#cca875" stroke-width="0.75" stroke-linejoin="round" stroke-linecap="round" opacity="0.63"/>
  <circle cx="194.1" cy="13.09" r="0.75" fill="#cca875"/>
  <path d="M182.61,23.47Q187.72,20.86 191.82,19.16" fill="none" stroke="#fff0c6" stroke-width="0.72" stroke-linejoin="round" stroke-linecap="round" opacity="0.68"/>
  <circle cx="196.09" cy="17.76" r="0.51" fill="#fff0c6"/>
  <path d="M183.37,24.15Q188.67,23.18 192.6,22.75" fill="none" stroke="#e5c590" stroke-width="0.80" stroke-linejoin="round" stroke-linecap="round" opacity="0.59"/>
  <circle cx="198.05" cy="22.56" r="0.93" fill="#e5c590"/>
  <path transform="translate(180 25) scale(0.75)" d="M0-7Q.4-.7 4 0Q.4.5 0 7Q-.4.6-4 0Q-.5-.6 0-7" fill="#fff0c6"/>
  <path transform="translate(146 25) scale(0.61)" d="M0-7Q.4-.7 4 0Q.4.5 0 7Q-.4.6-4 0Q-.5-.6 0-7" fill="#e5c590"/>
  <path transform="translate(214 25) scale(0.61)" d="M0-7Q.4-.7 4 0Q.4.5 0 7Q-.4.6-4 0Q-.5-.6 0-7" fill="#e5c590"/>
  <circle cx="153" cy="25" r="0.86" fill="#fff0c6"/>
  <circle cx="207" cy="25" r="0.86" fill="#fff0c6"/>
</svg>`;
const greeting = `<svg class="letter-greeting" viewBox="0 0 176 20" aria-hidden="true">
  <text x="88" y="14.5" font-family="Georgia,serif" font-style="italic" text-anchor="middle" font-size="13.5" letter-spacing=".3" fill="#e5c590">Happy New Year</text>
  <path d="M3 10H22M154 10H173" fill="none" stroke="#e5c590" stroke-width="0.9" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray=".3 4"/>
  <path transform="translate(28 10) scale(0.57)" d="M0-7Q.4-.7 4 0Q.4.5 0 7Q-.4.6-4 0Q-.5-.6 0-7" fill="#e5c590"/>
  <path transform="translate(148 10) scale(0.57)" d="M0-7Q.4-.7 4 0Q.4.5 0 7Q-.4.6-4 0Q-.5-.6 0-7" fill="#e5c590"/>
</svg>`;

export const occasionNames: Record<LetterOccasion,string> = {christmas:"크리스마스","new-year":"신년"};

type PaperLetter = Pick<ChristmasLetter, "occasion" | "sender" | "recipient" | "body" | "createdAt">;

export function paperClass(letter: PaperLetter) {
  return letter.occasion === "new-year" ? "letter-paper letter-new-year" : "letter-paper";
}

export function letterPaper(letter: PaperLetter): string {
  const body = visibleLetterBody(letter.body);
  if (!body) return "";
  const newYear = letter.occasion === "new-year";
  return `${newYear ? firework : bow}<div class="letter-to">To. ${esc(letter.recipient)}</div>
    <p>${esc(body)}</p>
    ${newYear ? greeting : holly}<div class="letter-from">From. ${esc(letter.sender)}</div>`;
}

export function letterHtmlFile(letter: PaperLetter) {
  const content = letterPaper(letter);
  if (!content) throw new Error("Empty letter");
  const date = new Date(letter.createdAt);
  const day = [date.getFullYear(), date.getMonth()+1, date.getDate()].map(n => String(n).padStart(2,"0")).join("-");
  const kind = occasionNames[letter.occasion ?? "christmas"];
  const title = `${letter.sender}의 ${kind} 편지`;
  const sender = Array.from(letter.sender.replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,"_").trim()).slice(0,55).join("") || "캐릭터";
  const filename = `${sender}의 ${kind} 편지_${day}.html`;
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
<body><article class="${paperClass(letter)}">${content}</article></body></html>`;
  return {filename,html};
}
