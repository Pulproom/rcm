import type { PluginSettings } from "../../types.js";
import { santaHatUrl } from "./santa-hat.js";

type Wallpaper = Pick<PluginSettings, "homeWallpaper">;
const colors = [["bloom", "블룸"], ["ocean", "바다"], ["sage", "세이지"], ["sunset", "노을"], ["cinema", "시네마"], ["mono", "모노"]] as const;

export function selectWallpaper(value: unknown): Wallpaper {
  const color = colors.find(([id]) => id === value)?.[0];
  return color ? { homeWallpaper: color } : {};
}

export function applyWallpaper(document: Document, settings: Wallpaper) {
  const {dataset} = document.documentElement;
  dataset.wallpaper = settings.homeWallpaper ?? "bloom";
  delete dataset.scene;
}

/**
 * The height the home photo and snow are laid out on. A phone's address bar and keyboard resize the page while it is
 * being scrolled, so touch devices use the screen itself; elsewhere the window is the screen.
 */
export function homeScreenHeight(view: Window): number {
  if (!view.matchMedia("(pointer:coarse)").matches) return view.innerHeight;
  // iOS never swaps screen.width and screen.height, so the width in use tells which way the device is held.
  const { width, height } = view.screen;
  const short = Math.min(width, height), long = Math.max(width, height);
  return view.innerWidth > short * 1.2 ? short : long;
}

export function holdHomeScreen(view: Window) {
  view.document.documentElement.style.setProperty("--home-screen", `${homeScreenHeight(view)}px`);
}

export function wallpaperPicker(settings: Wallpaper): string {
  const current = settings.homeWallpaper ?? "bloom";
  return `<div class="field field--wallpaper"><span class="label">홈 배경</span>
  <div class="wp-picker" role="radiogroup" aria-label="홈 배경">${colors.map(([value,label]) =>
    `<label class="wp-opt"><input type="radio" name="homeWallpaper" value="${value}"${current === value ? " checked" : ""}><span class="wp-swatch wp-swatch--${value}" aria-hidden="true"></span><span class="wp-name">${label}</span></label>`).join("")}</div>
    <div class="wp-photo">
      <button type="button" data-wp="select" aria-pressed="false" disabled>내 사진</button>
      <button type="button" data-wp="edit" hidden>위치 조정</button>
      <button type="button" data-wp="upload" disabled>사진 선택</button>
      <button type="button" data-wp="delete" hidden>삭제</button>
      <small role="status"></small>
    </div></div>`;
}

export const WALLPAPER_CSS = `
.film .settingspage .setting-group > .form__row > .field.field--wallpaper { grid-template-rows:auto auto auto; }
.wp-photo { grid-row:3; grid-column:1/-1; display:flex; align-items:center; flex-wrap:wrap; gap:0 12px; border-top:.5px solid var(--sep); margin:0 16px; padding:4px 0 14px; }
.wp-photo button,.wp-editor button { appearance:none; font:inherit; font-size:var(--t-ui); color:var(--accent-text); border:0; background:none; padding:0; min-height:44px; cursor:pointer; }
.wp-photo button:first-child { margin-right:auto; font-weight:600; }
.wp-photo button[aria-pressed="true"]::before { content:"✓ "; }
.wp-photo button:disabled { color:var(--ink-3); cursor:default; }
.wp-photo [data-wp="delete"] { color:var(--cut); }
.wp-photo small,.wp-editor p { flex-basis:100%; font-size:var(--t-meta); color:var(--ink-3); line-height:1.5; margin:0; }
.wp-editor { background:var(--screen); color:var(--ink); border:none; width:min(560px,94vw); max-height:94dvh; padding:14px 18px; border-radius:var(--r-glass); text-align:center; }
.wp-editor::backdrop { background:var(--scrim); }
.wp-editor header { display:flex; align-items:center; justify-content:space-between; font-size:var(--t-body); }
.wp-editor header button:last-child { font-weight:650; }
.wp-modes { border-radius:var(--r-ctrl); padding:3px; display:flex; background:var(--fill); margin:8px 0 16px; }
.wp-modes button { flex:1; color:var(--ink); min-height:34px; border-radius:var(--r-ctrl); }
.wp-modes button[aria-pressed="true"] { background:var(--seg-selected); box-shadow:var(--lift); }
.wp-stage { height:min(44dvh,380px); display:grid; grid-template-columns:minmax(0,1fr); place-items:center; margin-bottom:12px; }
.wp-frame { container-type:inline-size; border-radius:var(--r-card); overflow:hidden; position:relative; touch-action:none; user-select:none; cursor:grab; }
.wp-frame:active { cursor:grabbing; }
.wp-frame img,.wp-frame::after { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; pointer-events:none; }
.wp-frame::after { content:""; background:var(--photo-shade); }
.wp-frame b { position:absolute; z-index:1; top:53%; left:20%; transform:translateY(-50%); width:48%; font-size:7cqw; color:var(--avatar-light-ink); text-shadow:0 1px 5px var(--avatar-dark-ink); }
.wp-frame.mobile b { width:100%; font-size:17cqw; top:14%; left:0; transform:none; }
.wp-frame span { display:block; text-shadow:none; padding:2cqw 0; margin:1.5cqw auto 0; width:72%; border-radius:var(--r-ctrl); background:var(--glass-strong); color:var(--ink); font-size:2cqw; }
.wp-frame.mobile span { font-size:5cqw; padding:5cqw 0; margin-top:16cqw; width:90%; }
.wp-frame:not(.mobile)::before { content:""; position:absolute; z-index:1; inset:3% 81% 3% 1%; background:var(--glass); border-radius:var(--r-ctrl); }
.wp-frame b::after { content:""; position:absolute; top:-55%; left:98%; width:58%; height:175%; background:var(--glass); border-radius:var(--r-ctrl); }
.wp-frame.mobile b::after { top:114%; left:5%; width:90%; height:60%; }
.wp-editor [role="status"] { color:var(--ink-2); }
:root { --photo-shade:linear-gradient(180deg,rgba(0,0,0,.28),rgba(0,0,0,.12) 60%); }
:root[data-photo-pending] .app { --lock-wallpaper:var(--house); }
:root[data-scene]:has(.lock,.home--loading) { scrollbar-gutter:auto; scrollbar-width:none; }
:root[data-scene] body.film:has(.lock,.home--loading) { isolation:isolate; }
:root[data-scene] body.film:has(.lock,.home--loading)::before { content:""; position:fixed; inset:0 0 auto; height:var(--home-screen,100dvh); pointer-events:none; z-index:-2;
  background-image:var(--photo-shade),var(--home-photo); background-size:cover; background-position:var(--photo-desktop); }
@media(max-width:899px) {
  :root[data-scene] body.film:has(.lock,.home--loading)::before { background-position:var(--photo-mobile); }
}
:root[data-scene] .app:has(.lock,.home--loading):not(:has(.album-shelf,.album-wizard,.album-view)) { background:transparent; color:var(--ink); }
:root[data-scene] .lock { --lock-glass:var(--glass-strong); --date-ink:var(--avatar-light-ink); --date-shadow:0 2px 12px var(--avatar-dark-ink); }
:root[data-scene] .lock__time { position:relative; }
:root[data-scene] :is(.lock__date,.lock__day) { color:var(--date-ink); text-shadow:var(--date-shadow); }
:root[data-scene] .lock__side :is(.msg,.noti,.daily-memory__card,.tile) { background-color:var(--lock-glass); }
:root[data-scene] .daily-memory__heading :is(h2,button) { background:var(--lock-glass); color:var(--lock-ink); border-radius:var(--r-pill); padding:4px 11px; }
:root[data-scene] .lock__widgets { backdrop-filter:blur(14px); }
:root[data-scene] .christmas-snow { z-index:-1; }
body:has(> .christmas-snow:not([hidden])) .lock__widgets {
  position: relative; overflow: visible;
  & > .lw:first-child { border-radius: var(--r-glass) 0 0 var(--r-glass); }
  & > .lw:last-child { border-radius: 0 var(--r-glass) var(--r-glass) 0; }
  & > .lw:only-child { border-radius: var(--r-glass); }
  body:has(> .christmas-snow[data-hat="true"]) &::after {
    content: ""; position: absolute; pointer-events: none;
    width: clamp(66px, 19%, 76px); aspect-ratio: 3 / 2; top: 0; right: 0;
    transform: translate(39%, -51%) rotate(30deg);
    background: center / contain no-repeat url("${santaHatUrl}");
    filter: drop-shadow(0 2px 2px #33102138);
  }
}
@container lock-home (max-width: 899px) {
  /* The rotated hat's transparent corners must not widen the mobile page. */
  body:has(> .christmas-snow:not([hidden])) .lock { overflow-x: clip; }
  /* Leave the mailbox clear even with a short, free-form date. */
  :root:not([data-scene]) body:has(> .christmas-snow:not([hidden])) .lock__date { min-height: 66px; }
}
body:has(> .christmas-snow:not([hidden])) .lock__widgets::before {
  position:absolute; content:""; left:4px; right:4px; top:-11px; height:19px; transform-origin:50% 79%; pointer-events:none;
  animation:drift-settle 18s ease-out both; filter:drop-shadow(0 2px 2px #25437038); background:center / 100% 100% no-repeat url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20380%2019%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22ice%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23fff%22%2F%3E%3Cstop%20offset%3D%22.63%22%20stop-color%3D%22%23f6fbff%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23bfdaf2%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20fill%3D%22url(%23ice)%22%20d%3D%22M1%2017%20Q6%208%2016%208%20C22%208%2025%203%2035%204%20S47%206%2053%204%20Q68%20-2%2087%205%20C101%209%20113%205%20130%208%20Q140%2010%20163%209%20T200%208%20Q212%208%20224%2010%20Q247%2010%20261%207%20T286%205%20Q298%203%20304%205%20C311%206%20327%20-2%20340%203%20S354%206%20362%207%20Q376%208%20379%2017%20Q367%2012%20361%2013%20T349%2014%20Q344%2013%20339%2015%20Q331%2018%20326%2014%20C319%2010%20307%2014%20298%2014%20Q277%2012%20254%2013%20C235%2012%20226%2010%20190%2012%20Q156%2013%20143%2012%20T118%2013%20C101%2013%2085%2011%2076%2013%20Q69%2014%2065%2013%20C59%2012%2058%2019%2052%2017%20S43%2012%2032%2014%20Q12%2012%201%2017Z%22%2F%3E%3Cpath%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%221.5%22%20stroke-linecap%3D%22round%22%20d%3D%22M16%209%20Q21%209%2026%207%20T40%205%20M55%204%20Q68%200%2084%205%20M321%204%20Q332%201%20339%204%22%2F%3E%3C%2Fsvg%3E");
}
@keyframes drift-settle {from{transform:scaleY(.28)} to{transform:scaleY(1)}}
@media(max-width:899px) {
  :root[data-scene] .lock__time .lock__date { margin:clamp(48px,calc(var(--home-screen,100dvh) * .08),106px) 0 0; }
  :root[data-scene] .lock__time .lock__date:not(.lock__date--free) { font-size:clamp(54px,17vw,82px); }
  :root[data-scene] .lock__time .lock__widgets { margin-top:clamp(42px,calc(var(--home-screen,100dvh) * .088),95px); }
  :root[data-scene] .lock__notes { margin-top:26px; }
}
@media(prefers-reduced-transparency:reduce) {
  :root[data-scene] .lock { --lock-glass:var(--screen); }
  :root[data-scene] .lock__widgets { backdrop-filter:none; }
}
`;
