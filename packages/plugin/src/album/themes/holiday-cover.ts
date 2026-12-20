import { albumPeriod, type AlbumBlock, type AlbumDocument } from "@rcm/shared";
import { escapeHtml as esc } from "../../dashboard/film/ui.js";
import { readingTogetherDays, readingTogetherHours, togetherAsOf, togetherCardText, togetherDay, togetherLocal, togetherNumber, togetherStreakRows, visibleTogetherCards } from "../together.js";
import { holidayTin, pixelNumber } from "./holiday-art.js";

type Jump = (id: string, html: string) => string;
interface Cover {
  title: string; photo: string; period: string; subtitle: string; quote: string; chapters: number;
  jump?: Jump; together?: AlbumBlock;
}

// Keep the grid small even for a multi-year conversation.
function dayGrid(days: number, start: string) {
  const step = Math.ceil(days / 90);
  const date = new Date(start), month = date.getUTCMonth();
  const cells = Array.from({ length: Math.ceil(days / step) }, () => {
    const band = (date.getUTCMonth() - month + 12) % 3;
    date.setUTCDate(date.getUTCDate() + step);
    return `<i data-band="${band}"></i>`;
  });
  return `<div class="hp-days" aria-hidden="true">${cells.join("")}</div>${step > 1 ? `<small>한 칸에 최대 ${step}일</small>` : ""}`;
}

function stat(label: string, value: string, note = "") {
  return `<div class="hp-stat"><span>${esc(label)}</span><strong>${esc(value)}</strong>${note ? `<small>${esc(note)}</small>` : ""}</div>`;
}

/** Only visible selections may contribute a number, including the daily average. */
function memoryBites(block: AlbumBlock | undefined, quote: string, reading: boolean) {
  const cards: { title: string; value?: number; color: string; detail: string; icon?: "tree" }[] = [];
  const r = block?.together, visible = block ? visibleTogetherCards(block) : [];
  const days = visible.includes("first") ? r?.dayNumber : undefined;
  if (!reading) return { days, cards };
  if (r) {
    const calendar = visible.includes("days"), span = visible.includes("two-times");
    if (days || calendar || span) {
      const start = days && r.firstAt !== undefined ? togetherLocal(r, r.firstAt).date : "";
      const grid = calendar ? readingTogetherDays(r) : days && start ? dayGrid(days, start) : "";
      const first = days && start ? stat("처음 대화한 날", togetherDay(start, true), `${togetherNumber(days)}일째`) : "";
      const times = span ? `<p class="hp-span">${esc(togetherCardText(r, "two-times").value)}</p>` : "";
      cards.push({ title: days ? "우리가 함께한 날" : calendar ? "만난 날들" : "두 개의 시간",
        value: days ?? (span ? r.storyDays : undefined), icon: "tree", color: "red", detail: grid + first + times });
    }

    const stories = visible.includes("stories"), words = visible.includes("words");
    if (stories || words) {
      const rate = stories && days ? r.stories / days : 0;
      const hearts = rate >= .5 ? `<div class="hp-hearts" aria-hidden="true">${"<i></i>".repeat(Math.min(18, Math.round(rate)))}</div>` : "";
      const count = stories ? stat("대화 횟수", `${togetherNumber(r.stories)}번`,
        rate ? `하루 평균 ${rate.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}번` : "") : "";
      const text = togetherCardText(r, "words");
      cards.push({ title: stories ? "주고받은 이야기" : text.label, value: stories ? r.stories : r.chars,
        color: "yellow", detail: hearts + count + (words ? stat(stories ? text.label : "글자 수", text.value, text.note) : "") });
    }

    const hours = visible.includes("hours"), streak = visible.includes("streak");
    if (hours || streak) {
      const rows = streak ? togetherStreakRows(r).map(row => stat(row.label, row.value, row.note)).join("") : "";
      cards.push({ title: hours ? "주로 만난 시간" : "연속 기록", color: "green", icon: "tree",
        detail: (hours ? readingTogetherHours(r) : "") + rows });
    }
    if (visible.includes("quiz") && r.quiz) {
      const quiz = togetherCardText(r, "quiz");
      const percent = Math.round(100 * r.quiz.correct / r.quiz.answered);
      cards.push({ title: quiz.label, value: r.quiz.correct, color: "red",
        detail: `<div class="hp-score" aria-hidden="true"><i style="width:${percent}%"></i></div>` +
          stat("정답률", `${percent}%`, quiz.value) + `<p class="hp-span">${esc(quiz.note)}</p>` });
    }
  }
  if (quote) cards.push({ title: "기억하고 싶은 한마디", color: "green", detail: quote });
  return { days, cards };
}

export function holidayCover(doc: AlbumDocument, cover: Cover): string {
  const { jump, title, period, photo, subtitle, chapters, quote } = cover;
  const { days, cards } = memoryBites(cover.together, quote, Boolean(jump));
  const tin = holidayTin(days ?? albumPeriod(doc.periodLabel).days, chapters);
  const target = (i: number) => i < cards.length ? `hp-card-${i}` : "hp-contents";
  const open = jump ? jump(target(0), "틴케이스 열기 →") : "";
  const name = `<p class="hp-pair">${esc(doc.people.me.name)} <i role="img" aria-label="그리고"></i> ${esc(doc.people.partner.name)}</p>`;
  const front = `<header class="rd-cover"><div class="hp-edition">HOLIDAY POP!</div>
    <div class="hp-tin" aria-hidden="true" style="background-image:${esc(tin)}"></div>
    ${title}${subtitle}<div class="hp-meta">${name}${period}</div>${open}</header>`;
  const extras = photo || !jump ? `<div class="hp-extra">${photo}${jump ? "" : quote}</div>` : "";
  const pages = jump ? cards.map(({ title, value, color, detail, icon }, i) => {
    const progress = cards.map((_, n) => `<i${n <= i ? ' class="on"' : ""}></i>`).join("");
    const graphic = value !== undefined
      ? `<div class="hp-value" aria-hidden="true" style="background-image:${esc(pixelNumber(togetherNumber(value), color === "red"))}"></div>`
      : `<div class="hp-${icon ?? "message"}" aria-hidden="true"></div>`;
    const stamp = i === 0 && cover.together?.together ? `<span class="rd-asof">${esc(togetherAsOf(cover.together.together))}</span>` : "";
    const previous = i ? jump(target(i - 1), "이전") : jump("hp-lid", "표지");
    const last = i === cards.length - 1;
    return `<section class="hp-page hp-${color}" id="${target(i)}" tabindex="-1">
      <div class="hp-track" aria-hidden="true">${progress}</div>
      <div class="hp-title"><div><small>MEMORY BITES · ${i + 1}/${cards.length}</small>${stamp}</div><h2>${title}</h2></div>${graphic}
      <div class="hp-box">${detail}</div>
      <nav>${previous}${last ? "" : jump("hp-contents", "건너뛰기")}${jump(target(i + 1), last ? "열어보기" : "다음")}</nav>
    </section>`;
  }).join("") : "";
  return `<div id="hp-lid" tabindex="-1">${front}</div>${pages}<div id="hp-contents" tabindex="-1">${extras}</div>`;
}
