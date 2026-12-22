import { FILM_CSS } from "../film/css.js";

/**
 * Phone skin layer. It loads after FILM_CSS, which keeps the layout mechanics (split columns, scroll owners,
 * phone detail views); this layer remaps the film tokens to an iOS palette and redraws the components.
 */
export const PHONE_SKIN_CSS = `
/* ===== RCM · Phone skin =====
   Loaded after FILM_CSS (which keeps the layout mechanics: split columns, scroll owners, phone detail views).
   This layer remaps the film tokens to an iOS palette and redraws the components. */
:root, :root[data-theme="night"] {
  color-scheme: dark;
  --seg-selected: #636366;
  --house: #000000; --screen: #1C1C1E; --screen-2: #2C2C2E; --screen-3: #2C2C2E;
  --rule: rgba(84,84,88,.45); --rule-2: rgba(84,84,88,.65); --edge: rgba(84,84,88,.65);
  --ink: #FFFFFF; --ink-2: rgba(235,235,245,.82); --ink-3: rgba(235,235,245,.6); --sub: #FFFFFF;
  --tungsten: #0A84FF; --tungsten-ink: #FFFFFF; --tungsten-dim: rgba(10,132,255,.22); --accent-text: #3D9BFF; --focus: #0A84FF;
  --cut: #FF453A; --cut-dim: rgba(255,69,58,.18); --cut-ink: #FFFFFF; --ok: #30D158;
  --scrim: rgba(0,0,0,.5); --shadow: 0 16px 40px -12px rgba(0,0,0,.7); --lift: none;
  --credit: var(--sans);
  --t-title: 1.625rem; --t-sheet: 1.375rem; --t-head: 1.25rem; --t-read: 1rem; --t-body: 1.0625rem; --t-ui: 0.9375rem; --t-meta: 0.8125rem; --t-cap: 0.75rem;
  /* Aliases for selectors inherited from Film. */
  --t-small: var(--t-meta); --t-sub: var(--t-meta); --t-list: var(--t-ui); --t-micro: var(--t-meta); --t-credit: var(--t-cap);
  --r: 12px; --control: 36px; --hit: 44px;
  --button-height: var(--control); --button-padding: var(--s4);
  --avatar-light-ink: #ffffff; --avatar-dark-ink: #000000;
  /* phone-only */
  --sep: rgba(84,84,88,.65); --fill: rgba(118,118,128,.24); --bubble: #26252A;
  --glass: rgba(30,30,32,.72); --glass-edge: rgba(255,255,255,.12); --glass-shade: 0 8px 24px -10px rgba(0,0,0,.6);
  --k-green: #30D158; --k-orange: #FF9F0A; --k-red: #FF453A; --k-teal: #40C8E0; --k-indigo: #5E5CE6; --k-pink: #FF375F; --k-yellow: #FFD60A; --k-gray: #8E8E93; --pink-text: #FF6482;
}
:root[data-theme^="day"], :root[data-theme="day"], :root[data-theme="day-velvet"], :root[data-theme="day-bulb"], :root[data-theme="day-print"] {
  color-scheme: light;
  --seg-selected: var(--screen);
  --house: #F2F2F7; --screen: #FFFFFF; --screen-2: #E9E9EE; --screen-3: #FFFFFF;
  --rule: rgba(60,60,67,.18); --rule-2: rgba(60,60,67,.29); --edge: rgba(60,60,67,.29);
  --ink: #000000; --ink-2: rgba(60,60,67,.85); --ink-3: #6C6C70; --sub: #000000;
  --tungsten: #007AFF; --tungsten-ink: #FFFFFF; --tungsten-dim: rgba(0,122,255,.12); --accent-text: #0066D6; --focus: #007AFF;
  --cut: #FF3B30; --cut-dim: rgba(255,59,48,.1); --cut-ink: #FFFFFF; --ok: #248A3D;
  --scrim: rgba(0,0,0,.25); --shadow: 0 12px 34px -10px rgba(0,0,0,.18);
  --sep: rgba(60,60,67,.29); --fill: rgba(118,118,128,.12); --bubble: #E9E9EB;
  --glass: rgba(250,250,252,.74); --glass-edge: rgba(255,255,255,.8); --glass-shade: 0 8px 24px -10px rgba(0,0,0,.22);
  --k-green: #34C759; --k-orange: #FF9500; --k-red: #FF3B30; --k-teal: #30B0C7; --k-indigo: #5856D6; --k-pink: #FF2D55; --k-yellow: #FFCC00; --k-gray: #8E8E93; --pink-text: #C7194A;
}

/* base: no film lettering anywhere */
.film { font: 400 var(--t-body)/1.45 var(--sans); letter-spacing: -.005em; }
.credit, .name, .name.is-cjk, .titles .nm, .titles .nm.is-cjk, .chapter .no, .act__no, .actmenu .menu__item .no {
  font-family: var(--sans); font-stretch: normal; text-transform: none; letter-spacing: 0; padding-left: 0;
}
.name { font-weight: 600; }
:where(.film) ::selection { background: var(--tungsten-dim); }
.tc { font-size: var(--t-meta); font-weight: 400; letter-spacing: 0; }
.tag, .mark, .inject .tag, .tab .count { font-size: var(--t-cap); font-weight: 600; }
.credit, .starring, .and { font-weight: 600; }
.i { stroke-width: 1.8; }

/* page header: the iOS large title */
.pagetitle { margin: 6px 0 12px; font-size: 34px; font-weight: 700; line-height: 1.2; letter-spacing: -.02em; }
:is(h2, h3).sec { margin: 24px 4px 7px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); letter-spacing: 0; }
:is(h2, h3).sec .n { font-size: var(--t-meta); }
.sub { color: var(--ink-3); font-size: var(--t-meta); }
/* One detail title role; page and lock-screen display titles keep their own scale. */
.reader__title, .person__name, .pair-name, .titlecard h1, .film .settingspage .setting-section-copy h2.sr-only {
  font-size: var(--t-sheet); font-weight: 700; line-height: 1.25; letter-spacing: -.01em;
}

/* controls */
.btn { height: var(--button-height); padding: 0 var(--button-padding); border-radius: var(--r); font-size: var(--t-ui); font-weight: 600; }
/* Labelled actions are text-only; back, pagers and disclosure triggers keep navigation icons. */
.btn:not(.back):not(.pager .btn):not(.srclog__bar .btn):not(summary) > .i { display: none; }
.btn--primary { background: var(--tungsten); color: #fff; }
.btn--primary:hover, .btn--primary.is-hover { background: color-mix(in srgb, var(--tungsten) 88%, #000); }
.btn--secondary { background: var(--fill); color: var(--tungsten); }
.btn--secondary:hover, .btn--secondary.is-hover { background: color-mix(in srgb, var(--fill) 70%, var(--ink) 8%); }
.btn--quiet { color: var(--accent-text); padding: 0 var(--s2); }
.btn--quiet:hover, .btn--quiet.is-hover { color: var(--accent-text); background: var(--fill); }
.btn--danger { color: var(--cut); background: var(--cut-dim); }
@media (max-width: 760px) {
  :root, :root[data-theme] { --button-height: 32px; --button-padding: var(--s3); }
  .btn:not(.btn--quiet) { padding-inline: var(--button-padding); }
}
.iconbtn { border-radius: 50%; color: var(--tungsten); }
.iconbtn:hover, .iconbtn.is-hover, .iconbtn[aria-expanded="true"] { color: var(--tungsten); background: var(--fill); }
.linkbtn { color: var(--accent-text); text-decoration: none; }
.linkbtn:hover, .linkbtn.is-hover { color: var(--accent-text); text-decoration: underline; }

/* segmented controls: 번역/원문, sort, radio groups, and section tabs */
.seg { padding: 2px; gap: 0; border-radius: 9px; background: var(--fill); }
:is(.seg,.album-view .seg) button, .seg label span { min-height: 30px; height: auto; padding: 0 12px; border-radius: 7px; font-size: var(--t-ui); font-weight: 500; color: var(--ink); }
:is(.seg,.album-view .seg) button[aria-pressed="true"], .seg label input:checked + span { background: var(--seg-selected); color: var(--ink); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.14), 0 0 0 .5px rgba(0,0,0,.04); }
.tabs { display: flex; gap: 0; padding: 2px; border-bottom: 0; border-radius: 9px; background: var(--fill); }
.tab { min-height: 30px; height: auto; padding: 0 10px; border-radius: 7px; font-size: var(--t-ui); font-weight: 500; color: var(--ink); }
.tab { flex-grow: 1; }
.tab::after { display: none; }
.tab[aria-selected="true"] { background: var(--screen); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.14); }
:root[data-theme="night"] .tab[aria-selected="true"] { background: #636366; }
.tab .count { color: var(--cut); }

/* filters: rounded pills */
.filter { height: 30px; padding: 0 12px; border-radius: 15px; background: var(--fill); color: var(--ink); font-size: var(--t-ui); font-weight: 500; }
.filter:hover, .filter.is-hover { background: color-mix(in srgb, var(--fill) 60%, var(--ink) 10%); color: var(--ink); }
.filter[aria-pressed="true"] { background: var(--tungsten); color: #fff; }
.filter[aria-pressed="true"] .n { color: rgba(255,255,255,.8); }
.filter .n { color: var(--ink-3); }

/* fields */
.input, .select, .textarea { min-height: 36px; padding: 0 12px; border: 0; border-radius: 10px; background: var(--fill); color: var(--ink); font: 400 var(--t-body)/1.4 var(--sans); }
.textarea { padding: 10px 12px; }
.input:hover, .select:hover, .textarea:hover { border-color: transparent; }
.input:focus, .select:focus, .textarea:focus, .input.is-focus { box-shadow: 0 0 0 2px var(--tungsten-dim); }
.input::placeholder, .textarea::placeholder { color: var(--ink-3); }
.search .i { color: var(--ink-3); width: 17px; height: 17px; left: 9px; }
.search .input { padding-left: 32px; }
.field > label, .field > .label { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.check input { border-radius: 50%; width: 22px; height: 22px; border: 1.5px solid var(--ink-3); background: transparent; }
.check input:checked { background: var(--tungsten); border-color: var(--tungsten); }
.check input:checked::after { border-color: #fff; }
.switch input { width: 51px; height: 31px; background: var(--fill); }
.switch input::after { left: 2px; top: 2px; width: 27px; height: 27px; background: #fff; box-shadow: 0 3px 8px rgba(0,0,0,.15); }
.switch input:checked { background: var(--k-green); }
.switch input:checked::after { transform: translateX(20px); background: #fff; }

/* menus, sheets, dialogs */
.menu__list { padding: 6px; border-radius: 14px; background: var(--screen); box-shadow: var(--shadow), 0 0 0 .5px var(--rule); }
.menu__item { height: 44px; padding: 0 12px; border-radius: 9px; font-size: var(--t-ui); }
.menu__item .i { color: var(--ink); }
.menu__item:hover, .menu__item.is-hover { background: var(--fill); }
.menu__sep { height: 6px; margin: 4px -6px; background: var(--fill); }
.dialog { border-radius: 14px; background: var(--screen); box-shadow: var(--shadow); }
.notice { border-radius: 12px; background: var(--screen); padding: 12px 16px; font-size: var(--t-ui); }
.notice .i { color: var(--tungsten); }
.notice--cut .i { color: var(--cut); }
.empty { color: var(--ink-3); font-size: var(--t-ui); }
.empty b { color: var(--ink); font-size: var(--t-body); }
.meter i::after { background: var(--tungsten); }
.packet { border-radius: 12px; background: var(--screen); }

/* grouped lists: every list item is a cell; a run of cells reads as one rounded group */
:is(.row, .pairrow, .entry, .scene, .acquaintance) {
  margin: 0; width: 100%; padding: 11px 16px; border-radius: 0; box-shadow: none;
  background-color: var(--screen); background-repeat: no-repeat;
}
:is(.row, .pairrow, .entry, .scene, .acquaintance) + :is(.row, .pairrow, .entry, .scene, .acquaintance) {
  background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; box-shadow: none; border-top: 0;
}
:is(.row, .pairrow, .entry, .scene, .acquaintance):not(:is(.row, .pairrow, .entry, .scene, .acquaintance) + *) { border-top-left-radius: 12px; border-top-right-radius: 12px; }
:is(.row, .pairrow, .entry, .scene, .acquaintance):not(:has(+ :is(.row, .pairrow, .entry, .scene, .acquaintance))) { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
.list > li { background: var(--screen); }
:is(.row, .pairrow):hover, :is(.row, .pairrow).is-hover { --row-fill: color-mix(in srgb, var(--screen) 92%, var(--ink)); background-color: var(--row-fill); }
.row__slug { font-size: var(--t-meta); color: var(--ink-3); }
.row__slug b { color: var(--ink-3); font-weight: 400; }
.row__title { font-size: var(--t-ui); font-weight: 600; line-height: 1.35; }
.row__sub { font-size: var(--t-meta); color: var(--ink-3); line-height: 1.4; }
.row__end { color: var(--ink-3); }
/* selection is shown only where list and detail sit side by side */
@media (min-width: 900px) {
  :is(.row, .pairrow)[aria-current="true"] { --row-fill: var(--tungsten); background-color: var(--row-fill); }
  :is(.row, .pairrow)[aria-current="true"] :is(.row__title, .row__slug, .row__slug b, .row__sub, .row__end, .names, .meta, .meta__who, .meta__text, .row__count, .x, .name, .mecard__k, .tc, .row__signals) { color: #fff; }
}
@media (max-width: 899px) { :is(.row, .pairrow)[aria-current="true"] { --row-fill: var(--screen); background-color: var(--row-fill); } }
.day { margin: 22px 4px 7px; font-size: var(--t-meta); color: var(--ink-3); }
.day b { color: var(--ink-3); font-weight: 400; }
.day__retry-act { margin-inline-end: calc(-1 * var(--s1)); }

.tl-rows > .day:first-child { margin-top: 8px; }
.entries > .entry + .entry, .acquaintance + .acquaintance, .scenelog > .scene + .scene, .scenelog > .gap + .scene, .scenelog > .scene + .gap { border-top: 0; }
.entry { grid-template-columns: 48px minmax(0, 1fr); font-size: var(--t-ui); font-weight: 400; line-height: 1.5; color: var(--ink); }
.entry__k { font-size: var(--t-meta); color: var(--ink-3); }
.entry__src { font-size: var(--t-meta); }
.subhead { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }

/* disclosure: a cell with a chevron */
.fold { margin-top: 12px; }
.fold > summary { min-height: 44px; padding: 0 16px; border-bottom: 0; border-radius: 12px; background: var(--screen); font-size: var(--t-body); font-weight: 400; color: var(--ink); }
.fold > summary:hover { color: var(--ink); }
.fold > summary .n { font-size: var(--t-body); color: var(--ink-3); margin-left: auto; }
.fold > summary .chev { margin-left: 0; color: var(--ink-3); }
.fold > summary > span:first-child:not(.chev) { flex: 1; }
.nr__pin { display: inline-flex; align-items: center; gap: 3px; color: var(--ink-2); }
.nr__pin svg { width: 12px; height: 12px; }
/* promise edit: when did the status change happen */
.promise-when { display: grid; gap: 10px; margin: 4px 0 6px; padding: 0; border: 0; }
.promise-when legend { padding: 0; margin-bottom: 8px; font-size: var(--t-meta); color: var(--ink-2); }
.check input[type="radio"] { border-radius: 50%; }
/* withheld recognition: a quiet note inside a finished job, never an error tone */
.withheld { margin: 4px 0 14px; padding: 12px 14px; border-radius: var(--r); background: var(--screen-2); }
.withheld__head { margin: 0 0 8px; font-size: var(--t-meta); font-weight: 600; color: var(--ink-2); }
.withheld__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.withheld__list li { display: grid; grid-template-columns: minmax(2.5em, max-content) 1fr; gap: 12px; align-items: baseline; font-size: var(--t-ui); color: var(--ink); line-height: 1.45; }
.withheld__list b { font-weight: 600; color: var(--ink-2); overflow-wrap: anywhere; }
.withheld__list span { min-width: 0; overflow-wrap: anywhere; }
.withheld__why { margin: 10px 0 6px; font-size: var(--t-meta); color: var(--ink-3); line-height: 1.5; }
.withheld .btn { margin-left: -8px; }
/* a summary of bare text: the chevron is its only span and keeps to its icon size at the right */
.fold > summary > .chev:first-child { flex: none; margin-left: auto; }
.fold[open] > summary { border-radius: 12px 12px 0 0; }
.fold > .fold__body { padding: 0; }
.fold:not(.fold--section)[open] > .fold__body > :first-child:is(.row, .pairrow, .entry, .scene, .acquaintance) { border-top-left-radius: 0; border-top-right-radius: 0; background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; }
.fold:not(.fold--section)[open] > .fold__body > :is(.entries, .list, .tl-rows) > :first-child { border-top-left-radius: 0; border-top-right-radius: 0; }
.foldbox__acts { right: 44px; top: 4px; }

/* Keep the editor or log and its disclosure header on one inset surface. */
.fold:is(.fold--reconciliation-edit, .fold--error-details) { min-width: 0; border-radius: var(--r); background: var(--screen); }
.fold:is(.fold--reconciliation-edit, .fold--error-details) > summary { background: transparent; }
.fold:is(.fold--reconciliation-edit, .fold--error-details) > .fold__body { margin: 0 16px; padding: 10px 0 14px; border-top: .5px solid var(--sep); }
.fold--reconciliation-edit .reconciliation-edit { gap: 8px; }
.fold--reconciliation-edit .reconciliation-edit > .sub { margin: 0; }
:root[data-skin="phone"] .fold--reconciliation-edit .field > textarea.textarea { min-height: 84px; padding: 8px 10px; background: var(--house); }
.fold--error-details .error-report { border-radius: 8px; background: var(--house); }
.fold--error-details [data-action="copy-error-details"] { color: var(--accent-text); }
@supports (interpolate-size: allow-keywords) and selector(::details-content) {
  .fold:is(.fold--reconciliation-edit, .fold--error-details) { interpolate-size: allow-keywords; }
  .fold:is(.fold--reconciliation-edit, .fold--error-details)::details-content { block-size: 0; overflow: clip; transition: block-size 200ms var(--ease), content-visibility 200ms allow-discrete; }
  .fold:is(.fold--reconciliation-edit, .fold--error-details)[open]::details-content { block-size: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .fold:is(.fold--reconciliation-edit, .fold--error-details)::details-content { transition: none; }
}

/* frames and cards: flat, no lift */
.frame { border-radius: 12px; background: var(--screen); box-shadow: none; padding: 14px 16px 16px; }
.frame:hover, .frame.is-hover { box-shadow: none; background: color-mix(in srgb, var(--screen) 94%, var(--ink)); }
.frame.is-mark { box-shadow: none; }
.frame__slug { font-size: var(--t-meta); }
.frame__slug b { color: var(--ink-3); font-weight: 400; }
.frame__slug .tag { color: var(--k-red); font-weight: 600; }
.frame__title { font-size: var(--t-ui); font-weight: 600; line-height: 1.4; color: var(--ink); }
.subtitle { color: var(--ink); font-size: var(--t-ui); }
.subtitle small { font-size: var(--t-meta); }

/* shell: glass chrome only */
.app { background: var(--house); }
.app:has(.lock):not(:has(.album-shelf,.album-wizard,.album-view)) { background: var(--lock-wallpaper); }
.topbar { height: 48px; top: 14px; margin: 14px 14px -14px; padding-inline: 20px 12px; border-bottom: 0; border-radius: 24px; background: var(--glass); box-shadow: inset 0 0 0 .5px var(--glass-edge), var(--glass-shade); }
.topbar .where { font-size: var(--t-ui); color: var(--ink-3); }
.topbar .where b { font-size: var(--t-body); font-weight: 600; }
.topbar .where button { color: var(--accent-text); }
.topbar .where .sep { color: var(--ink-3); }
.back { height: 36px; padding: 0 14px 0 8px; border-radius: 18px; color: var(--tungsten); font-size: var(--t-ui); background: var(--glass); box-shadow: inset 0 0 0 .5px var(--glass-edge), var(--glass-shade); }
.back:hover { color: var(--tungsten); }
.back .i { width: 20px; height: 20px; stroke-width: 2.2; }
@media (max-width: 899px) {
  .app { --nav-clearance: calc(104px + env(safe-area-inset-bottom)); }
  .main { padding: 14px 16px calc(var(--nav-clearance) + 8px); }
  .nav { position: fixed; left: 16px; right: 16px; bottom: calc(16px + env(safe-area-inset-bottom)); z-index: 20; height: 62px; padding: 0 6px; border: 0; border-radius: 31px; align-items: center; background: var(--glass); box-shadow: inset 0 0 0 .5px var(--glass-edge), var(--glass-shade); }
  .nav > button { height: 52px; border-radius: 26px; gap: 2px; font-size: var(--t-cap); font-weight: 600; color: var(--ink); }
  .nav > button .i { width: 24px; height: 24px; stroke-width: 1.7; }
  .nav > button[aria-current="page"] { color: var(--tungsten); background: var(--fill); font-weight: 600; }
  .nav > button[aria-current="page"]::before { display: none; }
  .nav .badge { top: 5px; background: var(--k-red); color: #fff; font-size: var(--t-cap); }
  .main .form__bar { bottom: var(--nav-clearance); background: var(--house); }
}
@media (min-width: 900px) {
  .app { grid-template-columns: 252px minmax(0, 1fr); }
  .nav { top: 14px; height: calc(100vh - 28px); height: calc(100dvh - 28px); margin: 14px 0 14px 14px; padding: 18px 12px; border-right: 0; border-radius: 26px; background: var(--glass); box-shadow: inset 0 0 0 .5px var(--glass-edge), var(--glass-shade); }
  .brand { padding: 4px 10px 18px; }
  .brand .credit { font-size: var(--t-body); font-weight: 700; letter-spacing: 0; }
  .brand small { font-size: var(--t-meta); }
  .nav > button { height: 40px; padding: 0 12px; border-radius: 12px; font-size: var(--t-ui); color: var(--ink); }
  .nav > button .i { width: 20px; height: 20px; color: var(--tungsten); }
  .nav > button:hover { background: var(--fill); color: var(--ink); }
  .nav > button[aria-current="page"] { background: var(--tungsten-dim); color: var(--accent-text); font-weight: 600; }
  .nav > button[aria-current="page"]::before { display: none; }
  .nav .badge { min-width: 20px; height: 20px; border-radius: 10px; background: var(--k-red); color: #fff; font-size: var(--t-cap); line-height: 20px; }
  .split { grid-template-columns: clamp(330px, 32%, 400px) minmax(0, 1fr); gap: 0 28px; }
  .split > .readercol { padding-left: 28px; border-left: .5px solid var(--sep); }
}

/* glass needs support; without it, and for reduced transparency, chrome turns opaque */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .topbar, .back, .nav { background: var(--screen); }
}
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .topbar, .back, .nav { -webkit-backdrop-filter: blur(20px) saturate(1.8); backdrop-filter: blur(20px) saturate(1.8); }
}
@media (prefers-reduced-transparency: reduce) {
  .topbar, .back, .nav { background: var(--screen); -webkit-backdrop-filter: none; backdrop-filter: none; }
}

/* avatars: monogram circles, hue from the name */
.av { text-shadow: var(--av-shade, none); text-box: trim-both cap alphabetic; display: inline-grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 50%; color: var(--av-ink, var(--avatar-light-ink)); font: 600 var(--t-ui)/1 var(--sans); --avatar-fill: linear-gradient(var(--av-top, hsl(var(--av-h, 220) 62% 66%)), var(--av-base, hsl(var(--av-h, 220) 52% 50%))); background: var(--avatar-fill); }
.av--sm { width: 28px; height: 28px; font-size: var(--t-cap); }
.av--xl { width: 88px; height: 88px; font-size: 34px; }
/* ---- 인물 · 관계 ---- */
/* group headers read like a contacts index: small grey label, the group's cells below */
.people-group { margin-top: 6px; }
.people-group > summary { min-height: 32px; padding: 0 4px; background: none; border-radius: 0; font-size: var(--t-meta); color: var(--ink-3); }
.people-group > summary .n { font-size: var(--t-meta); margin-left: 4px; }
.people-group > summary > span:first-child { flex: none; }
.people-group > summary .chev { margin-left: auto; }
.people-group[open] > summary { border-radius: 0; }
.fold.people-group[open] > .fold__body > :first-child:is(.row) { border-top-left-radius: 12px; border-top-right-radius: 12px; background-image: none; }
.contact-row { display: flex; align-items: center; gap: 12px; }
.contact-row__avs { display: flex; flex: none; align-items: center; }
.contact-row__avs .av { width: 34px; height: 34px; font-size: var(--t-ui); }
.contact-row__avs .av + .av { margin-left: -12px; box-shadow: 0 0 0 2px var(--row-fill, var(--screen)); }
.contact-row__body { flex: 1; min-width: 0; }
.contact-row .row__title { display: block; font-size: var(--t-ui); font-weight: 600; }
.contact-row .row__title .name, .contact-row .row__title .name.is-cjk { font-size: var(--t-ui); font-weight: 600; }
.contact-row .row__sub { display: block; margin-top: 2px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.contact-row .row__end { flex: none; color: var(--ink-3); }
.contact-group > h3.sec { margin: 18px 4px 7px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.mecard { margin: 0 0 14px; }
.relgroup + .relgroup { margin-top: 0; }
.pairrow .names { align-items: center; gap: 2px 8px; font-size: var(--t-ui); }
.pairrow .names .name { font-weight: 600; }
.names .av { width: 28px; height: 28px; font-size: var(--t-cap); }
.names .av + .av { margin-left: -12px; box-shadow: 0 0 0 2px var(--row-fill, var(--screen)); }
.pairrow .x { color: var(--ink-3); }
.pairrow .meta { font-size: var(--t-meta); }
.pairrow .meta.is-label { color: var(--ink-3); font-weight: 400; }
.relgroup .pairrow .meta__who, .person .pairrow .meta__who { color: var(--ink-3); font-weight: 400; font-size: var(--t-meta); }
.relgroup .pairrow .meta__text, .person .pairrow .meta__text { color: var(--ink-2); font-size: var(--t-ui); font-weight: 400; line-height: 1.5; }
.pairrow .end { color: var(--ink-3); }

/* person card: the contact header */
.person__name { flex-direction: column; align-items: center; gap: 10px; margin: 4px 0 2px; text-align: center; }
.person__name .name, .person__name .name.is-cjk { font: inherit; letter-spacing: inherit; }
.person__head { text-align: center; }
.person__aka { margin: 2px 0 0; font-size: var(--t-ui); color: var(--ink-2); overflow-wrap: anywhere; }
.kind-chip { padding: 1px 7px; border-radius: 6px; background: var(--fill); font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.person__role { display: inline-block; margin: 8px 0 0; padding: 2px 9px; border-radius: 9px; background: var(--fill); font-size: var(--t-cap); font-weight: 600; color: var(--ink-2); }
/* 나와의 관계: the one shortcut under the head, to this person's sheet with the persona */
.person__mine { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 60px; margin-top: 16px; padding: 10px 16px 10px 14px; border: 0; border-radius: 14px; background: var(--screen); color: inherit; font: inherit; text-align: left; cursor: pointer; }
@media (hover: hover) { .person__mine:hover { background: color-mix(in srgb, var(--ink) 4%, var(--screen)); } }
.person__mine-avs { display: flex; flex: none; }
.person__mine-avs .av { width: 34px; height: 34px; font-size: var(--t-ui); }
.person__mine-avs .av + .av { margin-left: -10px; box-shadow: 0 0 0 2px var(--screen); }
.person__mine-tx { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.person__mine-k { font-size: var(--t-cap); color: var(--ink-3); }
.person__mine-t { overflow: hidden; font-size: var(--t-ui); font-weight: 600; white-space: nowrap; text-overflow: ellipsis; }
.person__mine-t .name, .person__mine-t .name.is-cjk { font-size: inherit; font-weight: inherit; }
.person__mine-label { margin-left: 6px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.person__mine-n { flex: none; font-size: var(--t-meta); color: var(--ink-3); font-variant-numeric: tabular-nums; }
.person__mine > .i { flex: none; width: 14px; height: 14px; color: var(--ink-3); }
/* 정보: contact fields — a grey label over its value, one card */
.pfields { border-radius: 14px; background: var(--screen); }
.pfield { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0 8px; padding: 9px 12px 10px 16px; }
.pfield + .pfield::before { content: ""; position: absolute; top: 0; right: 0; left: 16px; border-top: .5px solid var(--sep); }
.pfield__v { grid-column: 1; display: flex; flex-wrap: wrap; gap: 5px; padding: 3px 0; font-size: var(--t-read); color: var(--ink); overflow-wrap: anywhere; }
.pfield > .menu { grid-column: 2; grid-row: 1; }
/* One card per section: open rows, 더 보기 and the ended fold run on as one inset group, hairlines between */
.stack { overflow: hidden; border-radius: 14px; background: var(--screen); }
.stack > :is(.pfields, .pair-card), .stack .entries > .entry { border-radius: 0; }
.stack .fold.fold--section, .stack .fold.fold--more { margin: 0; }
.stack .fold.fold--section > summary { min-height: 44px; padding: 0 16px; border-radius: 0; background: var(--screen) linear-gradient(var(--sep), var(--sep)) right top / calc(100% - 16px) .5px no-repeat; font-size: var(--t-ui); color: var(--ink-2); }
.stack > .fold.fold--section:first-child > summary { background-image: none; }
.stack .fold.fold--section > summary .n { margin-left: 6px; font-size: var(--t-ui); color: var(--ink-3); }
.stack .fold > .fold__body > .entries > .entry:first-child { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; }
/* 인식: the holder's face leads each row; one section switches between their view and others' view of them */
.entry__lead { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.entry__lead .av { width: 18px; height: 18px; font-size: 9px; }
.entry__lead b { font-weight: 600; color: var(--ink); }
.entry__lead > .i { width: 10px; height: 10px; }
.beliefs > .sec-head { flex-wrap: wrap; gap: 8px; }
.beliefs .seg--sm label span { min-height: 28px; padding: 0 10px; font-size: var(--t-meta); }
/* two short choices never scroll; a scrolling segment let the touch hit area (taller than the pill) nudge the pill upward */
.beliefs .seg--sm { overflow: visible; }
.person-row .row__sub { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.contact-row .row__end { display: flex; align-items: center; gap: 6px; }
.contact-row .row__count { font-size: var(--t-meta); color: var(--ink-3); font-variant-numeric: tabular-nums; }
.psec > :is(h2, h3).sec { margin: 24px 4px 7px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.psec > :is(h2, h3).sec .n { font-size: inherit; color: inherit; font-weight: 400; }
.subsec { margin: 18px 4px 7px; padding: 0; border: 0; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.entry__title { font-size: var(--t-ui); font-weight: 600; }
.entry__body { font-size: var(--t-ui); font-weight: 400; line-height: 1.5; color: var(--ink-2); }
.entry__who { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.entry--promise > .entry__body { font-size: var(--t-ui); color: var(--ink); }
.entry__src { color: var(--ink-3); }
.entry__src .linkbtn { color: var(--accent-text); font-size: var(--t-meta); }
.entry__tag { font-size: var(--t-meta); color: var(--ink-3); font-weight: 400; }
.pairsheet .entry__v > b { display: block; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }

/* pair sheet: contact header for two */
.titles--plain { padding: 6px 0 2px; background: none; text-align: center; }
.titles--plain::before, .titles--plain::after { display: none; }
.pairsheet .titles--plain { margin: 0; }
.pair-avs { display: flex; justify-content: center; }
.pair-avs .av + .av { margin-left: -18px; box-shadow: 0 0 0 3px var(--house); }
.pair-name { margin: 12px 0 2px; overflow-wrap: anywhere; }
.pair-name .name, .pair-name .name.is-cjk { font: inherit; letter-spacing: inherit; }
.pair-tie { margin: 0; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.pairsheet .facts { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 14px; padding: 4px 0 6px; border: 0; }
.pairsheet .facts > div { display: flex; align-items: baseline; gap: 4px; }
.pairsheet .facts dd { font-size: var(--t-ui); font-weight: 600; letter-spacing: 0; }
.pairsheet .facts dt { font-size: var(--t-meta); color: var(--ink-3); }
.pairsheet .facts__empty { align-items: center; gap: 6px; font-size: var(--t-meta); color: var(--ink-3); }
.pairsheet .facts__empty .btn { min-height: 0; padding: 4px 6px; font-size: var(--t-meta); }

/* Directional prose stays in now; both directions share one fixed-axis table. */
.povs { grid-template-columns: 1fr; gap: 0; }
.pov { padding: 0; }
.pov + .pov { border-top: 0; }
.pov__head { margin: 12px 4px 7px; }
.pov__head h3, .pov__head h3 .name, .pov__head h3 .name.is-cjk { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); letter-spacing: 0; }
.pov__to { font-size: var(--t-meta); }
.pov > .clamp { padding: 11px 16px 13px; background: var(--screen); border-radius: 12px; }
.pov > .clamp:has(+ .tensions) { border-radius: 12px 12px 0 0; }
.pov__text { font-size: var(--t-ui); font-weight: 400; color: var(--ink-2); line-height: 1.5; }
.pov .tensions { margin: 0; padding: 0 16px 12px 34px; background: var(--screen); border-radius: 0 0 12px 12px; font-size: var(--t-ui); line-height: 1.5; }
.emotion-table { margin-top: 14px; border-collapse: separate; border-spacing: 0; border-radius: 12px; overflow: hidden; background: var(--screen); }
.emotion-table th, .emotion-table td { padding: 11px 12px; }
.emotion-table thead th { font-size: var(--t-meta); }
.emotion-table tbody tr { border: 0; }
.emotion-table tbody :is(th, td) { border-top: .5px solid var(--sep); }
.emotion-table tbody th { font-size: var(--t-ui); color: var(--ink); }
.emotion-note { font-size: var(--t-meta); }

/* anniversaries: a calendar list, D+ on the right */
.pairsheet .reel { display: block; margin: 0; padding: 0; border-radius: 12px; background: var(--screen); }
/* the list stays unclipped so a card's 더보기 popover can open past its edge; the end rows round their own hover */
.pairsheet .reel > .anni:first-child .anni__open { border-radius: 12px 12px 0 0; }
.pairsheet .reel > .anni:last-child .anni__open { border-radius: 0 0 12px 12px; }
.pairsheet .reel > .anni:only-child .anni__open { border-radius: 12px; }
.anni:has(> .anni__acts > details[open]) { position: relative; z-index: 2; }
.anni { border-radius: 0; background: none; box-shadow: none; }
.anni + .anni { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
.anni__open { grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; padding: 11px 48px 12px 16px; }
.anni__open:hover { background: color-mix(in srgb, var(--screen) 92%, var(--ink)); }
.anni__label { grid-column: 1; font-size: var(--t-ui); font-weight: 600; color: var(--ink); }
.anni__when { grid-column: 2; grid-row: 1; font-size: var(--t-meta); color: var(--ink-3); }
.anni__pin .i { color: var(--k-red); }
.anni__scene, .anni .subtitle { grid-column: 1 / -1; }
.anni .subtitle { font-size: var(--t-ui); color: var(--ink-2); }
.anni__acts { top: 6px; right: 6px; }

/* scene log rows */
.scene__slug { font-size: var(--t-meta); }
.scene__slug b { color: var(--ink-3); font-weight: 500; }
/* a scene reads like every other sheet row: small slug line, then plain text */
.scene__title { font-size: var(--t-ui); font-weight: 400; }
button.scene__title:hover { color: var(--accent-text); }
.mark.is-key { color: var(--k-pink); }
.gap > summary { color: var(--ink-3); }
.logbar { margin: 4px 0 8px; }
/* people fixes: one heading per point of view; a fold's own ··· sits clear of its count */

.foldbox > .fold > summary .n { margin-right: 34px; }
/* ---- 기억 · 타임라인과 장면 ---- */
.listcol > .sub { margin: 10px 4px 0; }
.tl-rows .row__slug { font-size: var(--t-meta); }
.tl-rows .row__sub { -webkit-line-clamp: 2; }
.row__signals { color: var(--ink-3); }
.capsule-children > summary { min-height: 36px; font-size: var(--t-ui); color: var(--accent-text); background: var(--screen); }
.reader .frame__slug { margin-top: 4px; font-size: var(--t-meta); color: var(--ink-3); }
.reader .frame__slug b { color: var(--ink-3); font-weight: 400; }
.reader__title { margin: 6px 0 10px; }
.participants { align-items: center; gap: 6px 4px; font-size: var(--t-ui); color: var(--ink-2); }
.reader > .participants { margin-bottom: 16px; }
.reader > .participants:has(+ .marks) { margin-bottom: 8px; }
.reader > .marks { margin: 0 0 16px; }
.participants .dot { display: none; }
.participants .av { width: 24px; height: 24px; font-size: var(--t-cap); }
.participants .name, .participants .name.is-cjk { margin-right: 8px; font-size: var(--t-ui); font-weight: 500; color: var(--ink-2); letter-spacing: 0; }
/* key lines are a chat thread: the persona's on the right in tint, everyone else on the left */
.lines { display: flex; flex-direction: column; gap: 6px; margin: 18px 0 0; padding: 12px 12px 14px; border-radius: 12px; background: var(--screen); }
.lines .subtitle { display: flex; flex-direction: column-reverse; padding: 8px 13px 9px; border-radius: 19px 19px 19px 5px; background: var(--bubble); color: var(--ink); text-align: left; font-size: var(--t-read); line-height: 1.35; overflow-wrap: anywhere; }
.lines .subtitle small { margin: 0 0 2px; font-weight: 600; font-size: var(--t-cap); color: var(--ink-3); }
.lines .subtitle[data-side="out"] { border-radius: 19px 19px 5px 19px; background: color-mix(in srgb, var(--tungsten) 84%, #000); color: #fff; }
.lines .subtitle[data-side="out"] small { display: none; }
.lines .subtitle[data-side="out"] .orig-mark { color: rgba(255,255,255,.75); }
.rec { margin: 0 0 18px; padding: 0; border-radius: 0; background: none; font-size: var(--t-body); line-height: 1.6; color: var(--ink); }
/* Native disclosures share one inset card, without nested section folds. */
.memory-card { overflow: hidden; border-radius: 12px; background: var(--screen); }
.memory-block > h3.sec { margin-top: 20px; }
.memory-detail-row > summary { list-style: none; display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 11px 16px; font-size: var(--t-ui); font-weight: 400; color: var(--ink); cursor: pointer; }
.memory-detail-row > summary::-webkit-details-marker { display: none; }
.memory-detail-row + .memory-detail-row > summary, .fold--more .memory-detail-row:first-child > summary { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
.memory-detail-row__preview { flex: 1; min-width: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; line-height: 1.5; }
.memory-detail-row__preview b { font-weight: 600; }
.memory-detail-row__preview .n { margin-left: 4px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.memory-detail-row .tag { display: inline-block; margin-right: 6px; padding: 1px 7px; border-radius: 6px; background: var(--fill); font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); vertical-align: 1px; }
/* Correcting a line: actions sit as a quiet toolbar under the opened row; 빼기 reads as the destructive one. */
.memory-detail-row .memory-line-actions { justify-content: flex-end; gap: 0; margin: 6px -12px -6px 0; padding: 0; border: 0; }
.memory-line-actions .btn--quiet { padding: 0 12px; background: none; font-size: var(--t-ui); font-weight: 500; color: var(--accent-text); }
.memory-line-actions .btn--quiet .i { width: 16px; height: 16px; }
.memory-line-actions .btn[data-action^="hide-"] { color: var(--k-red); }
.memory-line-actions .btn:disabled { color: var(--ink-3); }
#memory-line-form { margin-top: 12px; padding-top: 12px; border-top: .5px solid var(--sep); }
#memory-line-form .field { display: grid; gap: 6px; }
#memory-line-form .textarea { width: 100%; min-height: 88px; padding: 10px 12px; border: 0; border-radius: 10px; background: var(--fill); color: var(--ink); font: inherit; font-size: var(--t-ui); line-height: 1.5; resize: vertical; }
#memory-line-form .textarea:focus { outline: 2px solid var(--accent); outline-offset: 0; }
#memory-line-form .memory-line-actions { justify-content: flex-end; gap: 8px; margin: 10px 0 0; padding: 0; border: 0; }
#memory-line-form .btn--primary { padding: 0 18px; border-radius: 999px; }
.fold.fold--hidden-lines { margin-top: 10px; background: none; }
.fold.fold--hidden-lines > summary { min-height: 44px; padding: 0 16px; background: none; font-size: var(--t-cap); font-weight: 500; color: var(--ink-3); }
.fold.fold--hidden-lines > summary .n { font-size: inherit; font-weight: 500; color: inherit; }
.fold.fold--hidden-lines > .fold__body { margin: 0 0 4px; padding: 4px 16px; border-radius: 12px; background: var(--screen); }
.memory-line-hidden { display: flex; align-items: center; gap: 8px; min-height: 44px; color: var(--ink-3); }
.memory-line-hidden + .memory-line-hidden { border-top: .5px solid var(--sep); }
.memory-line-hidden p { flex: 1; margin: 0; font-size: var(--t-ui); }
.memory-line-hidden .memory-line-actions { margin: 0 -12px 0 0; }
.memory-line-hidden .btn[data-action^="restore-"] { color: var(--accent-text); }
.rel-change__who { display: flex; align-items: center; gap: 5px; margin: 0; font-size: var(--t-meta); color: var(--ink-3); }
.rel-change__who b { font-weight: 600; color: var(--ink-2); }
.rel-change__who .i { width: 12px; height: 12px; }
.memory-detail-row .rel-change__chips { margin-top: 8px; }
.memory-detail-row .rel-chip { min-height: 26px; padding: 0 10px 0 7px; border-radius: 13px; background: var(--fill); font-size: var(--t-meta); }
.memory-detail-row .rel-chip small { font-size: var(--t-cap); }
.memory-detail-row .tag.is-core { background: color-mix(in srgb, var(--k-orange) 14%, transparent); color: var(--k-orange); }
:root[data-theme^="day"] .memory-detail-row .tag.is-core { color: #B25E00; }
.memory-detail-row > summary .chev { flex: none; color: var(--ink-3); transition: transform var(--fast) var(--ease); }
.memory-detail-row[open] > summary .chev { transform: rotate(90deg); }
.memory-detail-row__body { padding: 0 16px 12px; font-size: var(--t-ui); font-weight: 400; line-height: 1.5; color: var(--ink); overflow-wrap: anywhere; }
.memory-detail-row__body p { margin: 0 0 8px; white-space: pre-line; }
.memory-detail-row__body .sub { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
/* A scene-section row has one summary paragraph; the other rows keep their separate meta line. */
.memory-detail-row__body > p.sub:only-child { font-size: var(--t-ui); line-height: 1.5; color: var(--ink-2); }
.memory-detail-row__body .quote { margin-top: 8px; padding-left: 10px; border-left: 2px solid var(--sep); font-size: var(--t-ui); line-height: 1.5; }
.reader .kv dd { font-size: var(--t-ui); font-weight: 400; line-height: 1.5; }
.pager { border-top: 0; margin-top: 18px; padding-top: 0; }
.reader .notice { margin-top: 12px; }
/* ---- 현재: reminders ---- */
.who { margin-top: 0; }
.who-h { margin: 24px 4px 7px; padding: 0; border: 0; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.who-h .n { font-size: var(--t-meta); }
.who-h .name, .who-h .name.is-cjk { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); letter-spacing: 0; }
.who--due .who-h, .who--due .who-h .n { color: var(--cut); font-weight: 600; }
.st-row { padding: 11px 16px; background-color: var(--screen); background-repeat: no-repeat; }
.st-row + .st-row { border-top: 0; background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; }
.st-row:not(.st-row + .st-row) { border-top-left-radius: 12px; border-top-right-radius: 12px; }
.st-row:not(:has(+ .st-row)) { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
.st-row__kind { font-size: var(--t-meta); color: var(--ink-3); }
.st-row.is-due .st-row__kind, .st-row__meta .is-due { color: var(--cut); }
.st-row__who { font-size: var(--t-meta); color: var(--ink-3); font-weight: 400; }
.st-row__title { font-size: var(--t-ui); font-weight: 600; }
.st-row__what { font-size: var(--t-ui); font-weight: 400; line-height: 1.5; }
.st-row__text { font-size: var(--t-ui); font-weight: 400; line-height: 1.5; color: var(--ink); }
.st-row__meta { margin-top: 3px; font-size: var(--t-meta); }
.st-row__meta .linkbtn { font-size: var(--t-meta); }
.who--due .st-row__acts .btn { height: 30px; padding: 0 12px; border-radius: 15px; background: var(--fill); color: var(--tungsten); font-size: var(--t-meta); }
.who .fold { margin-top: 8px; }

/* long text: three lines, then 더 보기 unfolds it in place */
.clamp__more { display: block; margin-top: 4px; font-size: var(--t-ui); color: var(--accent-text); }
.clamp[open] .clamp__more { display: none; }
.clamp[data-fits] .clamp__more { display: none; }
.clamp[data-fits] > summary { cursor: default; pointer-events: none; }
.clamp > summary:hover .clamp__text { color: inherit; }

/* ---- 기억 정리: a screen pushed over the timeline. Its own large title; the ranges are one inset list with iOS check circles;
   the selection floats in a glass bar that offers only the actions the current choice allows ---- */
.main:has(.organization) > .subnav { display: none; }
.org-intro { display: grid; justify-items: start; gap: 2px; margin: 0 0 4px; }
.org-intro .back { display: inline-flex; align-items: center; }
.org-intro .pagetitle { margin: 10px 0 0; }
.org-intro .sub { margin: 0; }
.organization .org-h { margin: 24px 4px 7px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.organization .org-work .org-h { margin-top: 18px; }
.organization .org-h .n { font-weight: 600; color: var(--k-red); }
.organization .rdiff__tallies, .organization .rdiff__lead { margin-left: 4px; margin-right: 4px; }
.organization .rdiff__list { border: 0; border-radius: 14px; padding: 0 14px; background: var(--screen); }
.organization .rdiff__list > li:last-child { border-bottom: 0; }
.organization .org-work .row { border-radius: 12px; }
.organization .tl-rows { flex: 0 1 auto; margin-top: 0; border-radius: 12px; background: var(--screen); }
.org-segments { border-radius: 10px; background: var(--screen-2); }
.org-segments button { border: 0; border-radius: 8px; background: transparent; color: var(--ink-2); font: inherit; font-size: var(--t-small); font-weight: 500; transition: background-color var(--fast) var(--ease), color var(--fast) var(--ease); }
.org-segments button[aria-pressed="true"] { background: var(--screen); color: var(--ink); font-weight: 600; box-shadow: 0 1px 3px rgba(0, 0, 0, .12); }
.org-pill { border: 0; border-radius: 999px; background: var(--screen); color: var(--ink-2); font: inherit; font-size: var(--t-meta); font-weight: 500; box-shadow: inset 0 0 0 .5px var(--sep); transition: background-color var(--fast) var(--ease), color var(--fast) var(--ease); }
.org-pill[aria-selected="true"] { background: var(--tungsten); color: #fff; font-weight: 600; box-shadow: none; }
.org-pill__n { padding: 0 6px; border-radius: 999px; background: var(--screen-2); color: var(--ink-2); font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; }
.org-pill[aria-selected="true"] .org-pill__n { background: rgba(255, 255, 255, .24); color: #fff; }
.org-safety { border-radius: 14px; background: var(--screen); }
.org-safety__ic { border-radius: 999px; background: var(--tungsten-dim); color: var(--accent-text); }
.org-safety__copy b { color: var(--ink); }
.org-safety__copy p { color: var(--ink-2); }
.org-status, .org-lead, .org-hint, .org-card__meta, .org-date, .org-member__title small, .org-single-row__meta, .org-single-row__hint, .org-slider-box__desc, .org-slider-box__scale { color: var(--ink-3); }
.org-panel, .org-summary, .org-card, .org-picker { border-radius: 14px; background: var(--screen); }
.org-chip { border: 0; border-radius: 8px; background: var(--house); color: var(--ink-2); font: inherit; font-size: var(--t-meta); font-weight: 500; }
.org-chip[aria-pressed="true"] { background: var(--tungsten-dim); color: var(--accent-text); font-weight: 600; }
.org-slider-box { border-radius: 11px; background: var(--house); }
.org-slider-box__val { border-radius: 6px; background: var(--screen); color: var(--ink); font-weight: 600; }
.org-unit { border: 0; border-radius: 11px; background: var(--house); color: var(--ink); font: inherit; }
.org-unit small { color: var(--ink-3); }
.org-unit[aria-pressed="true"] { background: var(--tungsten-dim); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tungsten) 42%, transparent); }
.org-unit[aria-pressed="true"] b { color: var(--accent-text); }
.org-toggle-row { border-top: .5px solid var(--sep); }
.org-toggle-row__copy b { color: var(--ink); }
.org-toggle-row__copy small { color: var(--ink-3); }
.org-tile { border-radius: 11px; background: var(--house); }
.org-tile b { color: var(--ink); }
.org-tile--accent b { color: var(--accent-text); }
.org-tile small { color: var(--ink-3); }
.org-bundle.is-muted { opacity: .52; }
.org-kind--accent { color: var(--accent-text); }
.org-kind--warm { color: #b45309; }
.film[data-theme="dark"] .org-kind--warm { color: #fbbf24; }
.org-single-row + .org-single-row { border-top: .5px solid var(--sep); }
.org-single-row__title { color: var(--ink); }
.org-card__body { color: var(--ink-2); }
.org-badge { border-radius: 999px; background: var(--screen-2); color: var(--ink-2); }
.org-badge--accent { background: var(--tungsten-dim); color: var(--accent-text); }
.org-badge--warm { background: rgba(245, 158, 11, .12); color: #b45309; }
.film[data-theme="dark"] .org-badge--warm { background: rgba(251, 191, 36, .16); color: #fbbf24; }
.org-member + .org-member, .org-pick-row + .org-pick-row { border-top: .5px solid var(--sep); }
.org-pick-row.is-picked { background: var(--tungsten-dim); }
.org-scene-no { font-weight: 600; color: var(--accent-text); font-variant-numeric: tabular-nums; }
.org-compression input[type="range"] { accent-color: var(--tungsten); }
.org-compress-cta { border-radius: 18px; background: var(--glass); -webkit-backdrop-filter: blur(24px) saturate(1.8); backdrop-filter: blur(24px) saturate(1.8); box-shadow: inset 0 0 0 .5px var(--glass-edge), var(--glass-shade); }
.org-compress-cta__meta { color: var(--ink-3); }
.org-compress-cta__meta b, .org-compress-cta__prog-row b { color: var(--ink); }
.org-compress-cta__prog-row span { color: var(--ink-3); }
.org-progbar { border-radius: 999px; background: var(--screen-2); }
.org-progbar span { border-radius: 999px; background: var(--tungsten); }
.org-range { grid-template-columns: minmax(0, 1fr) auto; background: transparent; }
.org-range.is-hl { box-shadow: none; background-color: var(--tungsten-dim); }
.org-range + .org-range { box-shadow: none; background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - var(--s4)) .5px; background-position: right top; background-repeat: no-repeat; }
.organization .org-range .row { min-width: 0; padding-left: var(--s4); border-radius: 0; background: transparent; }
.org-check { align-self: stretch; padding: 0; place-items: center; }
.org-check input { -webkit-appearance: none; appearance: none; width: 22px; height: 22px; margin: 0; border: 1.5px solid var(--rule-2); border-radius: 50%; background: transparent; cursor: pointer; transition: background-color var(--fast) var(--ease), border-color var(--fast) var(--ease); }
.org-check input:checked { border-color: var(--tungsten); background: var(--tungsten) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='white' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 15px no-repeat; }
.org-check input:disabled { opacity: .35; cursor: default; }
.org-check input:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
/* the selection bar: a summary, then the primary action across the bar and the single-range actions side by side */
.organization .org-sel { gap: 10px; margin-top: 12px; padding: 12px 14px 14px; border: 0; border-radius: 20px; background: var(--screen); }
.organization .org-sel__sum { gap: 1px; font-size: var(--t-meta); color: var(--ink-3); }
.organization .org-sel__sum b { font-size: var(--t-ui); font-weight: 600; color: var(--ink); }
.organization .org-sel__acts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.organization .org-sel__acts .btn { width: 100%; }
.organization .org-sel__acts .btn--primary { grid-column: 1 / -1; }
.organization .org-sel__acts .btn:disabled { display: none; }
.organization .org-sel__acts:not(:has(.btn:not(:disabled))) { display: none; }
@media (max-width: 899px) {
  .organization .org-sel { position: sticky; bottom: var(--nav-clearance); z-index: 5; margin: 12px 0 0; padding: 12px 14px 14px; border-radius: 22px; background: var(--glass); -webkit-backdrop-filter: blur(24px) saturate(1.8); backdrop-filter: blur(24px) saturate(1.8); box-shadow: inset 0 0 0 .5px var(--glass-edge), var(--glass-shade); }
}
@media (min-width: 900px) {
  .org-range:has(> .row[aria-current="true"]) { background-color: var(--tungsten); }
  .org-range:has(> .row[aria-current="true"]), .org-range:has(> .row[aria-current="true"]) + .org-range { background-image: none; }
  .org-range:has(> .row[aria-current="true"]) .org-check input { border-color: rgba(255,255,255,.8); }
  .org-range:has(> .row[aria-current="true"]) .org-check input:checked { border-color: #fff; background-color: #fff; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='%23007AFF' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
  .organization .org-sel { position: sticky; bottom: 0; }
}
/* the range and candidate readers: inset cards for memories and sources, grey labels above them */
.organization .org-mems { gap: 8px; }
.organization .org-mem { padding: 14px 16px; border: 0; border-radius: 12px; background: var(--screen); }
.organization .org-mem h4 { margin: 0 0 4px; font-size: var(--t-ui); font-weight: 600; line-height: 1.4; }
.organization .org-mem p { font-size: var(--t-ui); line-height: 1.55; color: var(--ink-2); }
.organization .org-mem .lab, .organization .org-cmp > div > .lab { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.organization .org-cmp > div > .lab { margin: 0 4px 7px; }
.organization .org-cmp { gap: 20px; }
/* a compare column is a labelled group, not a card: its memories are the cards */
.organization .org-cmp > div { padding: 0; border-radius: 0; background: none; box-shadow: none; }
.organization .org-cmp .new > .lab { color: var(--accent-text); }
.organization .org-cmp > div > .sub, .organization .reader > p.sub { margin: 0 4px; font-size: var(--t-meta); line-height: 1.45; color: var(--ink-3); }
.organization .org-cmp .new > h4 { margin: 0 4px 8px; font-size: var(--t-body); font-weight: 700; }
.organization .reader > .sub { margin-bottom: 4px; }
.organization .reader > details.fold { margin-top: 8px; border-radius: 12px; overflow: hidden; background: var(--screen); }
.organization .reader > details.fold > summary { background: transparent; }
.organization .reader > details.fold > :not(summary) { padding: 0 16px 14px; }
.organization .reader .rec { margin: 0; font-size: var(--t-ui); line-height: 1.6; color: var(--ink-2); white-space: pre-line; }
.organization .reader .form__bar { margin-top: 20px; padding-top: 0; border-top: 0; }
/* ---- 종료 · 삭제: the record as one inset card under the large title, then what will happen, then the verbs ---- */
.world-confirm .reader__title { margin-bottom: 14px; }
.world-confirm__card { padding: 14px 16px; border-radius: 12px; background: var(--screen); }
.world-confirm__who { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-size: var(--t-meta); color: var(--ink-3); }
.world-confirm__person { margin: 0; font-size: 17px; font-weight: 600; color: var(--ink); }
.world-confirm__card .rec { margin: 0; font-size: var(--t-body); line-height: 1.5; color: var(--ink); }
.world-confirm .notice { margin-top: 12px; }
.world-confirm .form__bar { margin-top: 16px; padding-top: 0; border-top: 0; }
.delete-impact { margin: 12px 0 0; padding-top: 10px; border-top: .5px solid var(--sep); font-size: var(--t-ui); }
.delete-impact { grid-template-columns: minmax(0, 1fr) auto; row-gap: 6px; }
.delete-impact dd { text-align: right; color: var(--ink); font-weight: 600; }
.entry__body.is-empty { color: var(--ink-3); }
@media (max-width: 899px) {
  /* on a phone the verbs read like an action sheet: full width, the consequential one first */
  .world-confirm .form__bar { display: flex; flex-direction: column-reverse; align-items: stretch; gap: 8px; }
  .world-confirm .form__bar .btn { width: 100%; min-height: 44px; justify-content: center; border-radius: 14px; font-size: var(--t-body); }
}

/* ---- 랜드마크 chips and the 기본 관계 form: filled pills like iOS tokens; the relation reads back on its own card ---- */
.kindpick > .hint { font-size: var(--t-meta); }
.kindpick__chip span { min-height: 34px; padding: 0 14px; border: 0; background: var(--fill); font-size: var(--t-ui); color: var(--ink); }
.kindpick__chip input:checked + span { background: var(--tungsten); color: #fff; font-weight: 600; }
.relation-swap { color: var(--tungsten); }

/* ---- 인물 profile and 아는 사이: names open under the title as an inset list; each acquaintance names which names it shows ---- */
.pair-list > .entry > .detail-know { margin: 0 16px 0 60px; padding: 5px 0 7px; }
.pair-list > .entry > .detail-know-form { margin: 0 16px 12px; }
.detail-know { font-size: var(--t-meta); border-top: .5px solid var(--sep); }
.sec-head > .btn { min-height: 32px; }
.anniversary-new { padding: 14px 16px; border-radius: 12px; background: var(--screen); }

/* ---- 관리 ---- */
.subnav .tabs, .settings-tabs { margin-bottom: 4px; }
.check input { border-radius: 6px; }
/* ---- 홈 · 잠금화면 ---- */
.daily-memory--phone { --t-memory-quote: 1.40625rem; --t-memory-meta: .78125rem; margin: 0 0 16px; }
.daily-memory--phone .daily-memory__heading h2 { color: var(--lock-ink); font-size: var(--t-head); font-weight: 700; }
/* Same glass as the other home widgets; the memory shows itself through one gradient label and a blush on the quote. */
.daily-memory--phone .daily-memory__card { position: relative; overflow: hidden; padding: 18px 20px 16px; border-radius: 22px; color: var(--lock-ink); text-shadow: none;
  background: var(--lock-glass); box-shadow: inset 0 0 0 .5px var(--lock-edge), 0 10px 26px -18px rgba(0,0,0,.3); transition: box-shadow var(--fast) var(--ease), transform var(--fast) var(--ease); }
/* Smooth gradient wallpaper sits behind home cards; avoiding nested backdrop-filter prevents Chromium topbar scroll flicker. */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { .daily-memory--phone .daily-memory__card { background: var(--screen); } }
.daily-memory--phone .daily-memory__card:hover { box-shadow: inset 0 0 0 .5px var(--lock-edge), 0 16px 34px -14px rgba(0,0,0,.4); }
.daily-memory--phone .daily-memory__card:active { transform: scale(.985); }
/* Six curated label tones, rotated per scene; every pair keeps white text legible. */
.daily-memory__card[data-tone="0"] { --mh1: #FF5E8E; --mh2: #FF9A5C; }
.daily-memory__card[data-tone="1"] { --mh1: #5E5CE6; --mh2: #AF52DE; }
.daily-memory__card[data-tone="2"] { --mh1: #FF7A45; --mh2: #FF5E8E; }
.daily-memory__card[data-tone="3"] { --mh1: #A64DDB; --mh2: #FF5E8E; }
.daily-memory__card[data-tone="4"] { --mh1: #2F7BF0; --mh2: #7A5CFF; }
.daily-memory__card[data-tone="5"] { --mh1: #1C9DBE; --mh2: #2F7BF0; }
.daily-memory--phone .daily-memory__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.daily-memory--phone .daily-memory__top > .i { width: 16px; height: 16px; margin-top: 5px; color: var(--lock-ink-2); opacity: .7; }
.daily-memory--phone .daily-memory__reason { display: inline-block; max-width: 100%; padding: 6px 12px; border-radius: 14px; background: linear-gradient(135deg, var(--mh1), var(--mh2)); color: #fff; font-size: var(--t-cap); font-weight: 600; line-height: 1.2; }
.daily-memory--phone .daily-memory__body { padding: 16px 0 16px; }
.daily-memory--phone .daily-memory__body blockquote { margin: 0; text-shadow: none; text-align: left; font-size: var(--t-memory-quote); font-weight: 700; line-height: 1.45; letter-spacing: -.01em;
  color: var(--lock-ink); background: linear-gradient(100deg, var(--lock-ink) 55%, color-mix(in srgb, var(--mh1) 82%, var(--lock-ink))); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
.daily-memory--phone .daily-memory__body blockquote .orig-mark { -webkit-text-fill-color: var(--lock-ink-2); }
.daily-memory--phone .daily-memory__speaker { margin-top: 10px; color: var(--lock-ink-2); font-size: var(--t-meta); }
.daily-memory--phone .daily-memory__foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; color: var(--lock-ink-2); font-size: var(--t-memory-meta); }
.daily-memory--phone .daily-memory__meta { margin: 0; min-width: 0; color: inherit; font-size: inherit; }
.daily-memory--phone .orig-mark { color: inherit; }
.daily-memory--phone .daily-memory__card:has(.daily-memory__hit:focus-visible) { outline: 2px solid var(--focus); outline-offset: 3px; }
@media (prefers-reduced-transparency: reduce) { .daily-memory--phone .daily-memory__card { background: var(--screen); -webkit-backdrop-filter: none; backdrop-filter: none; } }
@media (prefers-reduced-motion: reduce) { .daily-memory--phone .daily-memory__card { transition: none; } .daily-memory--phone .daily-memory__card:active { transform: none; } }
.lock { --lock-ink: rgba(20,20,30,.9); --lock-ink-2: rgba(30,30,40,.76); --lock-glass: rgba(255,255,255,.58); --lock-edge: rgba(255,255,255,.78);
  position: relative; isolation: isolate; margin: -14px -16px 0; padding: 18px 16px 120px; min-height: calc(100vh - 48px); min-height: calc(100dvh - 48px); color: var(--lock-ink); }
:root[data-theme="night"] .lock { --lock-ink: rgba(255,255,255,.94); --lock-ink-2: rgba(255,255,255,.66); --lock-glass: rgba(38,38,46,.66); --lock-edge: rgba(255,255,255,.16); }
.lock__wall { display:none; position: absolute; inset: 0; z-index: -1;
  background: var(--lock-wallpaper); }
:root { --lock-wallpaper: radial-gradient(110% 60% at 15% 0%, #F6C9D6 0%, transparent 62%), radial-gradient(100% 60% at 100% 18%, #C9D8F6 0%, transparent 60%), radial-gradient(120% 70% at 50% 100%, #E9DDF3 0%, transparent 65%), #EEEAF2; }
:root[data-theme="night"] { --lock-wallpaper: radial-gradient(110% 60% at 15% 0%, #5A2340 0%, transparent 62%), radial-gradient(100% 60% at 100% 18%, #1E3470 0%, transparent 60%), radial-gradient(120% 70% at 50% 100%, #3A2552 0%, transparent 65%), #0B0B10; }
.lock__time { text-align: center; padding-top: 8px; }
.lock__date { margin: 2px 0 0; font-size: 88px; font-weight: 700; line-height: 1; letter-spacing: -.04em; font-variant-numeric: tabular-nums; color: var(--lock-ink); }
.lock__day { margin: 6px 0 0; font-size: var(--t-meta); font-weight: 400; color: var(--lock-ink-2); }
.lock__widgets { display: flex; gap: 8px; margin: 18px 6px 0; }
.lw { flex: 1 1 0; min-width: 0; display: grid; justify-items: center; gap: 3px; padding: 9px 4px 10px; border-radius: 16px; color: var(--lock-ink); text-align: center; }
.lw b { font-size: var(--t-head); font-weight: 700; line-height: 1.1; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
.lw span { font-size: var(--t-meta); color: var(--lock-ink-2); }
.lock__notes { display: grid; gap: 8px; margin-top: clamp(24px, 7vh, 72px); }
.noti { display: grid; grid-template-columns: 38px minmax(0, 1fr); gap: 1px 10px; width: 100%; padding: 12px 14px 13px; border-radius: 22px; color: var(--lock-ink); text-align: left; }
.noti__ic { grid-row: span 3; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 9px; color: #fff; background: var(--k-gray); }
.noti__ic .i { width: 21px; height: 21px; stroke-width: 2; }
.noti__ic--green { background: var(--k-green); } .noti__ic--orange { background: var(--k-orange); } .noti__ic--red { background: var(--k-red); } .noti__ic--gray { background: var(--k-gray); }
.noti__hd { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; min-width: 0; }
.noti__hd b { min-width: 0; font-size: var(--t-ui); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.noti__hd span { flex: none; font-size: var(--t-meta); color: var(--lock-ink-2); }
.noti__bd { font-size: var(--t-ui); line-height: 1.35; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.noti__bd:empty { display: none; }
.noti__ft { margin-top: 2px; font-size: var(--t-meta); color: var(--lock-ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.noti__ft .orig-mark, .noti__bd .orig-mark { color: var(--lock-ink-2); }
.noti__acts { grid-column: 2; display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.noti.noti--done { grid-template-columns: 38px minmax(0, 1fr) auto; align-items: center; }
.noti.noti--done > .noti__ic { grid-row: span 2; }
.noti.noti--done > .noti__hd { grid-column: 2; }
.noti.noti--done > .noti__bd { grid-column: 2; grid-row: 2; }
.noti.noti--done > .iconbtn { grid-column: 3; grid-row: 1 / span 2; align-self: center; margin: -6px -6px -6px 0; color: var(--lock-ink-2); }
.noti.noti--done.noti--one > .noti__ic { grid-row: 1; }
.noti.noti--done.noti--one > .iconbtn { grid-row: 1; }
.lock__notes :is(.noti__acts, .msg__acts, .notice__acts) .btn--quiet { background: var(--tungsten-dim); color: var(--accent-text); }
.dashboard-error:empty { display: none; }
.dashboard-error > .notice { border-radius: 18px; }
.lock__notes > .dashboard-error { color: var(--lock-ink); background: var(--lock-glass); border-radius: 18px; box-shadow: inset 0 0 0 .5px var(--lock-edge); }
.lock__notes > .dashboard-error > .notice { margin: 0; background: none; color: inherit; }
.lock__notes > .dashboard-error > .fold { margin: 0; }
.lock__notes > .notice, .lock__notes > .msg { border-radius: 18px; }
/* Notification body never outranks its title: both sit at the UI size, the title carries the weight. */
.msg__body p { font-size: var(--t-ui); line-height: 1.5; }
/* App notices on the lock screen read as notifications: the same square app icon and column as .noti. */
.lock__notes > .msg { grid-template-columns: 38px minmax(0, 1fr); gap: 1px 10px; margin: 0; padding: 12px 14px 13px; border-radius: 22px; color: var(--lock-ink); }
.lock__notes > .msg > .msg__icon { grid-row: span 2; align-self: start; display: grid; place-items: center; width: 38px; height: 38px; padding: 0; border-radius: 9px; color: #fff; background: var(--k-gray); }
.lock__notes > .msg--warning > .msg__icon, .lock__notes > .msg--danger > .msg__icon { background: var(--k-red); color: #fff; }
.lock__notes > .msg--success > .msg__icon { background: var(--k-green); color: #fff; }
.lock__notes > .msg > .msg__icon .i { width: 21px; height: 21px; stroke-width: 2; }
.lock__notes > .msg .msg__body p { margin-top: 1px; color: var(--lock-ink); }
.lock__notes > .msg .msg__acts { margin-top: 10px; }
.home-backfill__details.fold > summary { min-height: 32px; padding: 0; border-radius: 0; background: none; color: var(--lock-ink-2); font-size: var(--t-meta); }
.home-backfill__details.fold[open] > summary { border-radius: 0; }
.home-backfill__calls { border-radius: 12px; background: color-mix(in srgb, var(--lock-ink) 6%, transparent); color: var(--lock-ink-2); font-size: var(--t-meta); }
.lock__notes > .msg .msg__body .home-backfill__calls p { margin: 0; color: inherit; font-size: inherit; line-height: inherit; }
.lock__notes > .msg .msg__body p.home-backfill__hint { color: var(--lock-ink-2); font-size: var(--t-meta); }
.lw, .noti, .wg, .lock__notes > .notice, .lock__notes > .msg { background: var(--lock-glass); box-shadow: inset 0 0 0 .5px var(--lock-edge); }
@media (prefers-reduced-transparency: reduce) {
  .lw, .noti, .wg, .lock__notes > .notice, .lock__notes > .msg { background: var(--screen); }
}
button.lw:hover, button.noti:hover, button.wg__row:hover { box-shadow: inset 0 0 0 .5px var(--lock-edge), 0 6px 18px -10px rgba(0,0,0,.3); }
.main:has(> .page > .lock) { container: lock-home / inline-size; }
@container lock-home (min-width: 900px) {
  .lock { display: grid; grid-template-columns: minmax(0, 1fr) clamp(380px, 42%, 560px); gap: 0 32px; align-items: center; margin: -28px -40px -60px -26px; padding: 48px 56px; min-height: calc(100vh - 54px); min-height: calc(100dvh - 54px); border-radius: 0; }
  .lock__date { font-size: 112px; }
  .lock__widgets { max-width: 420px; margin: 26px auto 0; }
  .lock__notes { margin-top: 0; }
}
/* a story time that is not a plain date (free text, ranges) stays a headline, not a clock */
.lock__date--free { margin-top: 8px; font-size: 30px; line-height: 1.2; letter-spacing: -.02em; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
@container lock-home (min-width: 900px) { .lock__date--free { font-size: 40px; } }
.chg-n { color: var(--accent-text); }
.rec-who { margin: 6px 4px 2px; font-size: var(--t-meta); }
.rec .reader__title { margin: 0 4px; }
.rec-now, .chg { border-radius: 12px; }
.rec-now__end { font-size: var(--t-meta); }
.rec-now__meta > div { border-top: 0; background: linear-gradient(var(--sep), var(--sep)) right top / calc(100% - 16px) .5px no-repeat; }
.rec-truth { font-size: var(--t-meta); }
.chg__when b, .chg__scene { font-size: var(--t-meta); }
.chg__scene { color: var(--accent-text); }
.chg__why { font-size: var(--t-meta); }
.chg__tag { border-radius: 9px; background: var(--fill); }
/* ---- pair header: names open the person, address terms under the tie ---- */
.pair-name__who { font: inherit; color: inherit; border-radius: 8px; }
.pair-name__who:hover { color: var(--accent-text); }
.titles--plain .calls { margin-top: 6px; font-size: var(--t-ui); color: var(--ink-2); }
.titles--plain .calls small { display: inline; margin-left: 6px; font-size: var(--t-meta); color: var(--ink-3); }
/* ---- 홈 · 위젯 페이지 (잠금화면 아래로 스크롤) ---- */
.lock__more { display: grid; gap: 12px; margin-top: 20px; }
.wg { display: block; width: 100%; padding: 12px 16px; border-radius: 22px; color: var(--lock-ink); text-align: left; }
.wg__h { display: flex; align-items: center; gap: 6px; margin: 2px 0 4px; font-size: var(--t-meta); font-weight: 600; color: var(--ink-3); }
.wg__h .i { width: 15px; height: 15px; }
.wg__list { display: grid; }
.wg__row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; width: 100%; min-height: 46px; padding: 6px 0; color: inherit; text-align: left; border-radius: 0; }
.wg__row + .wg__row { border-top: .5px solid color-mix(in srgb, var(--lock-ink) 14%, transparent); }
button.wg__row:hover { box-shadow: none; color: var(--accent-text); }
.wg__main { min-width: 0; font-size: var(--t-ui); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wg__main .name, .wg__main .name.is-cjk { font-size: var(--t-ui); font-weight: 600; letter-spacing: 0; }
.wg__main small { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.wg__avs { display: flex; }
.wg__avs .av + .av { margin-left: -10px; box-shadow: 0 0 0 2px var(--lock-edge); }
.wg__no { min-width: 3.4em; font-size: var(--t-meta); font-weight: 400; color: var(--lock-ink-2); font-variant-numeric: tabular-nums; }
.wg__end { display: inline-flex; align-items: center; gap: 6px; font-size: var(--t-meta); color: var(--ink-3); font-variant-numeric: tabular-nums; white-space: nowrap; }
.wg__end .i { width: 15px; height: 15px; }
.wg__empty { margin: 6px 0; font-size: var(--t-meta); color: var(--ink-3); }
.wg__processing > summary { display: block; min-height: 44px; padding-block: 8px; list-style: none; cursor: pointer; }
.wg__processing > summary::-webkit-details-marker { display: none; }
.wg__status { display: flex; align-items: center; gap: 8px; }
.wg__status > span:first-child { flex: 1; min-width: 0; }
.wg__status b { font-size: var(--t-ui); font-weight: 600; }
.wg__status small { font-size: var(--t-meta); color: var(--ink-3); }
.wg__processing[open] .chev { transform: rotate(90deg); }
.wg__meter { display: block; height: 4px; margin-top: 8px; border-radius: 2px; background: color-mix(in srgb, var(--ink-3) 20%, transparent); overflow: hidden; }
.wg__meter i { display: block; width: var(--v); height: 100%; background: var(--tungsten); }
.wg__processing > .fold__body { margin-top: 10px; padding: 12px 0 0; border-top: .5px solid var(--sep); }
/* 이번 턴에 전달한 기억: a widget on glass, then inset grouped lists in the full view */
.wg--sent .wg__h .wg__time { margin-left: auto; font-weight: 400; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.wg--sent .sent-mix { margin: 6px 0 4px; border: 0; border-radius: 14px; background: color-mix(in srgb, var(--lock-ink) 6%, transparent); }
.wg--sent .sent-mix > div + div { border-left: 0; box-shadow: inset .5px 0 0 color-mix(in srgb, var(--lock-ink) 16%, transparent); }
.wg--sent .sent-mix b { color: var(--lock-ink); }
.wg--sent .sent-mix small, .wg--sent .sent-mix .is-off b { font-size: var(--t-meta); color: var(--lock-ink-2); }
.wg--sent .sent-widget .wg__row { min-height: 46px; border-top: 0; }
.wg--sent .sent-widget .wg__row + .wg__row, .wg--sent .sent-budget + .wg__row { border-top: .5px solid color-mix(in srgb, var(--lock-ink) 14%, transparent); }
.wg--sent .sent-widget .wg__no { font-size: var(--t-meta); color: var(--lock-ink-2); }
.wg--sent .sent-widget .wg__end, .wg--sent .sent-widget .wg__haze { font-size: var(--t-meta); color: var(--ink-3); }
.wg--sent .sent-widget .wg__more { min-height: 44px; }
.wg--sent .sent-widget .wg__more .wg__end { color: var(--lock-ink-2); }
.wg--sent .sent-budget { font-size: var(--t-meta); color: var(--lock-ink-2); }
.wg--sent .sent-budget i { height: 4px; background: color-mix(in srgb, var(--lock-ink) 14%, transparent); }
.wg--sent .sent-budget i::after { border-radius: 2px; }
.sent { padding: 4px 0 48px; }
.sent__when, .sent__h small, .sent-row__m, .sent-q small, .sent-raw > summary small { font-size: var(--t-meta); }
.sent__note { margin: 0 4px 20px; color: var(--ink-3); font-size: var(--t-meta); }
.sent .sent-mix { border: 0; border-radius: 12px; background: var(--screen); }
.sent .sent-mix > div + div { border-left: 0; box-shadow: inset .5px 0 0 var(--sep); }
.sent .sent-mix small { font-size: var(--t-meta); }
.sent__h { margin: 26px 4px 8px; }
.sent-list, .sent-off { border: 0; border-radius: 12px; background: var(--screen); overflow: hidden; }
.sent-list > li { border: 0; }
.sent-off { padding: 14px 16px; }
.sent-row { padding: 11px 14px 11px 16px; }
.sent-row__k, .sent-row__end { font-size: var(--t-meta); }
.sent-row__end .i { width: 15px; height: 15px; }
.sent-list > li + li > .sent-row, .sent-list > li + li > .sent-more, .sent-list > li + li > .sent-q {
  background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
button.sent-row:hover { background-color: color-mix(in srgb, var(--ink) 4%, transparent); }
button.sent-row:hover .sent-row__t { color: inherit; }
.pill { padding: 1px 7px; background: var(--fill); }
.pill--haze { background: color-mix(in srgb, var(--tungsten) 12%, transparent); }
.sent-more { padding: 12px 16px; }
/* A call's raw response is a quiet disclosure under its question, aligned with the question text. */
.sent-call__kind { font-size: var(--t-meta); }
.sent-call__memory { color: var(--accent-text); font-weight: 600; text-decoration: none; }
.sent-call__raw { margin: 0 16px 10px 39px; }
.sent-call__raw.fold > summary { min-height: 36px; padding: 6px 0; gap: 6px; border-radius: 0; background: none; font-size: var(--t-meta); color: var(--ink-3); }
.sent-call__raw.fold > summary small { margin-left: 2px; font-size: inherit; }
.sent-call__raw.fold > summary .chev { margin-left: 0; }
.sent-call__raw.fold[open] > summary { border-radius: 0; }
.sent-call__raw .packet { margin: 2px 0 0; background: var(--fill); }
.sent-q small.is-fail { color: var(--cut); }
.sent-q { padding: 12px 16px 4px; }
.sent-q + .sent-row { padding-top: 6px; }
.sent-raw > summary { padding: 12px 16px; border: 0; border-radius: 12px; background: var(--screen); }
/* Opened, the summary, its translate tools and the packet read as one card. */
.sent-raw[open] > .sent-raw__tools, .sent-raw[open] > .sent-raw__error { margin: 0; padding: 0 16px 4px; background: var(--screen); }
.sent-raw[open] > .sent-raw__tools .btn { min-height: 32px; padding-inline: 0; background: none; }
.sent-raw[open] > .sent-raw__tools small, .sent-raw[open] > .sent-raw__error { font-size: var(--t-meta); }
.sent-raw[open] > .packet { margin: 0; border-radius: 0 0 12px 12px; box-shadow: inset 0 .5px 0 var(--sep); }
@media (min-width: 900px) { .sent { padding: 16px 0 56px; } }
/* 현재: one pinned bar (range, kinds as Reminders-coloured chips, sort, add), then rows read alike */
.nowbook { --kc: var(--tungsten); }
.now-bar { position: sticky; top: 48px; z-index: 5; margin: 0 -16px 4px; padding: 8px 16px 10px; background: color-mix(in srgb, var(--house) 88%, transparent); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); }
/* A backdrop filter would anchor the fixed add menu to this toolbar instead of the viewport. */
.now-bar:has(.menu[open]) { -webkit-backdrop-filter: none; backdrop-filter: none; }
.now-chip { height: 34px; padding: 0 12px 0 6px; border: 0; border-radius: 17px; background: var(--screen); font-size: var(--t-ui); font-weight: 600; color: var(--ink); box-shadow: inset 0 0 0 .5px var(--sep); }
.now-chip__ic { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; color: #fff; background: var(--kc); }
.now-chip__ic .i { width: 13px; height: 13px; stroke-width: 2.2; }
.now-chip .n { font-weight: 600; color: var(--ink-3); }
.now-chip[aria-pressed="true"] { background: var(--kc); color: #fff; box-shadow: none; }
.now-chip[aria-pressed="true"] .now-chip__ic { background: rgba(255,255,255,.25); }
.now-chip[aria-pressed="true"] .n { color: rgba(255,255,255,.85); }
.now-chip.is-empty { opacity: 1; color: var(--ink-3); }
.now-chip.is-empty .now-chip__ic { opacity: .45; }
:is(.now-chip, .nr)[data-kind="all"] { --kc: var(--tungsten); }
:is(.now-chip, .nr)[data-kind="promise"] { --kc: var(--k-orange); }
:is(.now-chip, .nr)[data-kind="belief"] { --kc: var(--k-indigo); }
:is(.now-chip, .nr)[data-kind="condition"] { --kc: var(--k-teal); }
:is(.now-chip, .nr)[data-kind="goal"] { --kc: var(--k-green); }
:is(.now-chip, .nr)[data-kind="secret"] { --kc: var(--k-gray); }
.now-sort { height: 34px; border-radius: 17px; font-size: var(--t-meta); }
.now-chips { -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent); padding-right: 24px; }
.now-note { margin: 4px 0 6px; padding: 10px 14px; border: 0; border-radius: 12px; background: var(--screen); font-size: var(--t-meta); }
.now-hint { margin: 4px 4px 6px; font-size: var(--t-meta); }
.nowbook .who-h { margin: 18px 4px 6px; }
.nowbook .who-h .name, .nowbook .who-h .name.is-cjk { font-size: var(--t-ui); font-weight: 650; color: var(--ink); }
.nr { padding: 11px 16px 12px; border-top: 0; background-color: var(--screen); background-repeat: no-repeat; }
.nr + .nr { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; }
.nr:not(.nr + .nr) { border-top-left-radius: 12px; border-top-right-radius: 12px; }
.nr:not(:has(+ .nr)) { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
.nr.has-ring { padding-left: 50px; }
.nr__ring { position: absolute; left: 10px; top: 7px; }
.nr__ring .menu.ring > summary { width: 34px; height: 34px; color: var(--ink-3); }
.nr__ring .menu.ring > summary .i { width: 24px; height: 24px; stroke-width: 1.5; }
.nr__ring .menu.ring > summary:hover, .nr__ring .menu.ring[open] > summary { color: var(--kc); background: none; }
.nr__k { font-size: var(--t-meta); }
:is(.nr__k, .rec-who) > .signal { color: var(--accent-text); }
.nr__kind { font-weight: 600; color: var(--kc); }
.nr__t { font-size: var(--t-ui); line-height: 1.5; }
.nr__what:hover .nr__t { color: inherit; }
.nr__m { display: flex; flex-wrap: wrap; align-items: center; column-gap: .3em; margin-top: 2px; font-size: var(--t-meta); font-variant-numeric: tabular-nums; }
.nr__m .linkbtn { padding: 0; line-height: inherit; }
.nr__m .linkbtn { font-size: var(--t-meta); }
.nr.is-due .nr__kind { color: var(--cut); }
@media (min-width: 900px) { .nr.is-selected { background-color: var(--fill); } }
.who .fold .nr:first-child { border-top-left-radius: 12px; border-top-right-radius: 12px; }
@media (min-width: 900px) {
  .now-bar { position: static; margin: 0 0 12px; padding: 0; background: none; -webkit-backdrop-filter: none; backdrop-filter: none; }
  .nowbook .now-rows { padding: 0 12px 40px 0; margin: 0; }
}
/* 관계: cards open their own verbs; one-verb rows are plain buttons with a chevron */
.entry > .cardmenu { border-radius: inherit; }
.entry__face { padding: 11px 16px; }
.entry__tap > .i { width: 15px; height: 15px; }
.entry__face > .entry__src { font-size: var(--t-meta); }
.cardmenu[open] > summary, .entry__tap:active { background-color: var(--fill); }
.pairsheet .povs > .pov { padding: 0; }
.pairsheet .pov > .cardmenu { border-radius: inherit; }
.pairsheet .povs > .pov:first-child { border-radius: 12px 12px 0 0; }
.pairsheet .povs > .pov:last-child { border-radius: 0 0 12px 12px; }
.pairsheet .povs > .pov:only-child { border-radius: 12px; }
.pairsheet .pov__face { padding: 11px 16px 12px; }
.pickbar { margin: 0 0 10px; padding: 8px 8px 8px 14px; border: 0; border-radius: 12px; background: color-mix(in srgb, var(--tungsten) 12%, var(--screen)); font-size: var(--t-meta); }
.scene__slug > .btn { height: 30px; min-height: 30px; padding: 0 12px; border-radius: 15px; background: var(--fill); color: var(--accent-text); font-size: var(--t-meta); font-weight: 600; }
/* 아는 사이: the person list's contact rows in one card; an open contact shows names as tags */
.acq__acts { margin-bottom: -8px; }
.acquaintances > .sec-head { margin-bottom: 7px; }
.acquaintances > .sec-head > .sec { margin-top: 24px; }
.acq-list { border: 0; border-radius: 12px; background: var(--screen); overflow: hidden; }
.acq-list > li { border-top: 0; }
.acq-list .acq__row { border-radius: 0; background-color: transparent; }
.acq-list > li + li > .acq > .acq__row { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 62px) .5px; background-position: right top; background-repeat: no-repeat; }
@media (hover: hover) { .acq__row:hover { background-color: color-mix(in srgb, var(--ink) 4%, transparent); } }
.acq[open] > .acq__row { background-color: color-mix(in srgb, var(--ink) 3%, transparent); }
.acq[open] > .acq__row .row__title .name { color: inherit; }
.acq__how.is-met { color: var(--k-green); font-weight: 600; }
.acq__how .i { stroke-width: 2.6; }
.acq__body { margin: 0; padding: 0 16px 6px 62px; border: 0; }
.acq__side { padding: 10px 0 12px; }
.acq__side + .acq__side { padding-top: 10px; border-top: .5px solid var(--sep); }
.acq__h { gap: 6px; margin-bottom: 6px; font-size: var(--t-meta); }
.acq__lv { font-size: var(--t-cap); font-weight: 600; }
.acq__lv.is-met { color: var(--k-green); }
.acq__edit { padding: 4px 6px; margin: -4px -6px; border-radius: 8px; font-size: var(--t-meta); font-weight: 600; }
.acq__tagrow { grid-template-columns: 4.6em minmax(0, 1fr); }
.acq__k { padding-top: 3px; font-size: var(--t-cap); letter-spacing: 0; }
.acq__tagrow > .is-empty { padding-top: 2px; font-size: var(--t-meta); line-height: 1.5; color: var(--ink-3); }
.acq__tags { gap: 5px; }
.acq__tag { padding: 2px 9px; border: 0; border-radius: 10px; font-size: var(--t-meta); line-height: 1.5; background: var(--fill); }
.acq__tag--call { color: var(--accent-text); background: color-mix(in srgb, var(--tungsten) 13%, transparent); font-weight: 600; }
.acq__memo { margin-top: 8px; max-width: none; font-size: var(--t-ui); line-height: 1.5; }
/* Film's injection and processing sections, set on glass */
.wg--film > section > h2.sec { margin: 2px 0 6px; color: var(--lock-ink-2); font-weight: 600; }
.wg h2.wg__h:has(> .n) { flex-wrap: wrap; row-gap: 2px; }
.wg h2.wg__h > .n { flex-basis: 100%; margin: 0; font-weight: 400; color: var(--ink-3); }
.wg--film > * + * { margin-top: 14px; }
.wg--film > .wg__processing { margin-top: 0; }
.wg--film .inject { font-size: var(--t-ui); font-weight: 400; color: var(--ink-2); }
.wg--film .inject .tag { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.wg--film .sub, .wg--film .meter { color: var(--lock-ink-2); }
.wg--film .fold > summary { background: none; padding-left: 0; padding-right: 0; }
.wg--film .fold > summary, .wg--film .fold > summary .fold__label { font-size: var(--t-ui); font-weight: 600; }
/* the wallpaper runs under the tab bar to the bottom of the page */
@media (max-width: 899px) { .lock { margin-bottom: calc(-1 * (var(--nav-clearance) + 8px)); } }
/* ---- quieter lists: one line per memory, two-line reminders ---- */
/* timeline: the title on one line with its date, scene and place in grey below; the summary waits in the reader */
#memory-rows .row { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 2px 8px; padding: 10px 16px; }
#memory-rows .row > * { grid-column: 1 / -1; order: 3; }
#memory-rows .row__slug { display: contents; }
#memory-rows .row__slug .canonical-mixed { grid-row: 3; grid-column: 1 / -1; order: 3; }
#memory-rows .canonical-mixed { background: color-mix(in srgb, var(--cut) 80%, #000000); }
#memory-rows .row__title { order: 1; grid-row: 1; grid-column: 1 / -1; font-size: var(--t-ui); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#memory-rows .row__slug .tc { order: 1; grid-row: 2; grid-column: 2; align-self: center; font-size: var(--t-meta); white-space: nowrap; color: var(--ink-3); }
#memory-rows .row__slug b { order: 2; grid-row: 2; grid-column: 1; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#memory-rows .row__slug .row__signals { order: 2; grid-row: 2; grid-column: 3; justify-self: end; }
#memory-rows .row__sub { display: none; }
@media (min-width: 900px) { #memory-rows .row[aria-current="true"] :is(.row__slug b, .row__slug .tc, .row__signals) { color: rgba(255,255,255,.86); } }
.st-row, .who .st-row, .who .st-row--plain { position: relative; grid-template-columns: minmax(0, 1fr); }
.st-row__kind { position: absolute; top: 11px; left: 16px; padding: 0; line-height: 1.5; }
.st-row__kind::after { content: " ·"; }
.st-row__kind + .st-row__what > :first-child { padding-left: 2.8em; }
.who .st-row__what, .who .st-row__meta { grid-column: 1; }
.who .st-row__acts { grid-column: 1; grid-row: auto; }
.st-row__who { line-height: 1.5; }
.st-row__text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
.who--due .st-row__acts .btn { height: 28px; }
/* ---- critique pass: reach, filters, second-level tabs ---- */
/* inline links (S#, sources) keep a 44px touch target on phones, like .btn */
@media (max-width: 760px) {
  .linkbtn { position: relative; }
  .linkbtn::after { content: ""; position: absolute; left: 50%; top: 50%; width: max(100%, var(--hit)); height: max(100%, var(--hit)); transform: translate(-50%, -50%); }
}
/* the timeline's filters live in its ··· menu; the chip row returns only while one is on, so it can be switched off */
/* Timeline filters live in its ··· menu; only active ones show as chips. People and relationship tiers stay visible. */
.timeline .listcol > .filters:not(:has([aria-pressed="true"])) { display: none; }
.timeline .listcol > .filters .filter:not([aria-pressed="true"]) { display: none; }
/* settings sections are a second level: plain text tabs with an underline, not another segmented control */
.settingspage .tabs { gap: 18px; padding: 0 4px; background: none; border-radius: 0; box-shadow: inset 0 -.5px 0 var(--sep); }
.settingspage .tab { height: 38px; padding: 0; border-radius: 0; background: none; color: var(--ink-3); font-weight: 500; }
.settingspage .tab[aria-selected="true"], :root[data-theme="night"] .settingspage .tab[aria-selected="true"] { background: none; color: var(--ink); font-weight: 600; box-shadow: inset 0 -2px 0 var(--tungsten); }
/* ---- critique pass 2 ---- */
/* the overdue count is the lock screen's one urgent number; the promise notification carries the same tint */
.noti:has(> .noti__ic--orange) { background: color-mix(in srgb, var(--k-orange) 12%, var(--lock-glass)); }
/* a folded people group previews its first faces */
.people-group > summary .fold-avs { display: flex; order: 2; margin-left: auto; }
.people-group > summary .chev { order: 3; margin-left: 8px; }
.people-group > summary .fold-avs .av + .av { margin-left: -8px; box-shadow: 0 0 0 2px var(--house); }
.people-group[open] > summary .fold-avs { display: none; }
.people-group[open] > summary .chev { margin-left: auto; }
/* phones: lists fade out under the floating tab bar instead of being cut by it */
@media (max-width: 899px) {
  .film:not(:has(.lock)):not(:has(.album-wizard)):not(.dialog)::after { content: ""; position: fixed; left: 0; right: 0; bottom: 0; z-index: 19; height: calc(96px + env(safe-area-inset-bottom)); background: linear-gradient(color-mix(in srgb, var(--house) 0%, transparent), var(--house) 78%); pointer-events: none; }
}
/* ---- iOS fidelity ---- */
/* the system face first: SF Pro and Apple SD Gothic Neo on Apple devices, Pretendard elsewhere */
.film { --sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Pretendard Variable", Pretendard, "Pretendard JP", "Noto Sans JP", "Noto Sans SC", "Noto Sans TC", system-ui, "Apple SD Gothic Neo", "Hiragino Sans", "Malgun Gothic", sans-serif; -webkit-tap-highlight-color: transparent; }
/* cells darken while pressed, like a table view; no web tap flash */
:is(.row, .pairrow, .wg__row, .menu__item, .anni__open, button.noti, button.lw, .st-row__what, .people-group > summary):active { background-color: color-mix(in srgb, var(--ink) 8%, var(--screen)); }
@media (max-width: 899px) {
  /* a pushed detail has only its back button on top; the large title and section tabs belong to the list */
  .main:has(> .page > .is-detail) > .subnav { display: none; }
  /* top-level screens show the large title; the bar's inline title appears only once it scrolls away */
  .film:not(:has(.page > .is-detail)) .topbar .where { visibility: hidden; }
  @supports (animation-timeline: scroll()) {
    .film:not(:has(.page > .is-detail)):not(:has(.lock)):not(:has(.page > .timeline)) .topbar .where { visibility: visible; animation: rcm-inline-title linear both; animation-timeline: scroll(root); animation-range: 36px 72px; }
  }
}
@keyframes rcm-inline-title { from { opacity: 0; } to { opacity: 1; } }
/* menus read like iOS context menus: label first, its symbol trailing; the sheet title centred */
.menu__item { justify-content: flex-start; gap: 12px; }
.menu__item > span { order: 1; flex: 1; min-width: 0; text-align: left; }
.menu__item > .k { order: 2; flex: none; }
.menu__item > .i { order: 3; flex: none; }
.menu__title { text-align: center; }
/* switches, not checkboxes */
:is(.field--check, label.check) input[type="checkbox"] { appearance: none; position: relative; flex: none; display: block; width: 51px; height: 31px; margin: 0; padding: 0; border: 0; border-radius: 16px; background: rgba(120,120,128,.16); cursor: pointer; transition: background-color .2s ease; }
:root[data-theme="night"] :is(.field--check, label.check) input[type="checkbox"] { background: rgba(120,120,128,.36); }
:is(.field--check, label.check) input[type="checkbox"]::after, :is(.field--check, label.check) input[type="checkbox"]:checked::after { content: ""; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 3px 8px rgba(0,0,0,.15), 0 3px 1px rgba(0,0,0,.06); transform: none; transition: transform .2s ease; }
:is(.field--check, label.check) input[type="checkbox"]:checked, :root[data-theme="night"] :is(.field--check, label.check) input[type="checkbox"]:checked { background: var(--k-green); border-color: transparent; }
:is(.field--check, label.check) input[type="checkbox"]:checked::after { transform: translateX(20px); }
:is(.field--check, label.check) input[type="checkbox"]:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { :is(.field--check, label.check) input[type="checkbox"], :is(.field--check, label.check) input[type="checkbox"]::after { transition: none; } }
label.check:has(> input[type="checkbox"]) { display: flex; flex-direction: row-reverse; justify-content: space-between; align-items: center; width: 100%; }
/* ---- wide screens: the lock screen's wallpaper fills the whole content area; its content stays in a centred column ---- */
@media (min-width: 900px) {
  .main:has(> .page > .lock) { max-width: none; }
  /* the wallpaper sits behind the whole window, so the glass rail and toolbar show it instead of a hard edge */
  .lock__wall { display: none; }
}
@container lock-home (min-width: 900px) {
  .lock { padding-inline: max(56px, calc((100% - 1160px) / 2)); }
  .lock__date:not(.lock__date--free) { font-size: clamp(64px, 8.5vw, 112px); white-space: nowrap; }
}
/* ---- desktop lock screen: the page holds still; only the notification and widget column scrolls ---- */
.lock__side { display: contents; }
@container lock-home (min-width: 900px) {
  .lock { height: calc(100vh - 48px); height: calc(100dvh - 48px); min-height: 0; padding-block: 0; align-items: stretch; overflow: hidden; }
  .lock__time { grid-row: 1; align-self: center; position: static; padding-top: 0; }
  .lock__side { display: block; grid-column: 2; grid-row: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 14vh 6px 48px; scrollbar-width: none; -webkit-mask-image: linear-gradient(transparent, #000 28px, #000 calc(100% - 40px), transparent); mask-image: linear-gradient(transparent, #000 28px, #000 calc(100% - 40px), transparent); }
  .lock__side::-webkit-scrollbar { display: none; }
  .lock__side > .lock__notes { margin-top: 0; }
}
/* ---- iOS review pass ---- */
/* the content never shifts sideways when a page gains or loses its scrollbar */
:root[data-skin="phone"] { scrollbar-gutter: stable; }
/* section segments size to their labels on wide screens, like an iPad toolbar control */
@media (min-width: 900px) { .subnav .tabs { max-width: 420px; } }
/* 현재: Reminders' ring holds the promise verbs; the ··· sits at the row's end */
.st-row__ring { position: absolute; left: 10px; top: 7px; }
.st-row__ring .menu.ring > summary { width: 34px; height: 34px; color: var(--ink-3); }
.st-row__ring .menu.ring > summary .i { width: 24px; height: 24px; stroke-width: 1.5; }
.st-row__ring .menu.ring > summary:hover, .st-row__ring .menu.ring[open] > summary { color: var(--tungsten); background: none; }
.st-row:has(> .st-row__ring) { padding-left: 50px; }
.st-row:has(> .st-row__ring) > .st-row__kind { left: 50px; }
.who .st-row__acts { position: absolute; top: 6px; right: 6px; }
.who .st-row__what { padding-right: 30px; }
/* Labelled thread panel; a speaker's run names them once. */
.lines { gap: 6px; margin: 0; padding: 12px; border-radius: 16px; background: var(--fill); }
:root[data-theme^="day"] .lines { background: rgba(118,118,128,.07); }
.lines .subtitle:not([data-side="out"]) { background: var(--screen); }
:root[data-theme="night"] .lines .subtitle:not([data-side="out"]) { background: var(--bubble); }
.lines .subtitle[data-cont] small { display: none; }
.lines__speaker { margin: 2px 10px 0; font-size: var(--t-cap); font-weight: 600; color: var(--ink-3); }
.lines__speaker:not(:first-child) { margin-top: 9px; }
.lines__row { align-items: flex-start; gap: 2px; text-align: start; }
.lines__row[data-side="out"] { align-items: flex-end; }
.lines__row > :is(.subtitle, .detail-know) { max-width: 83%; }
.lines__row > .detail-know { grid-template-columns: 14px minmax(0, max-content) 32px; gap: 5px; margin: 0 5px; padding-top: 0; }
/* ---- 설정: the Settings app. A section list (icon tile, name, ›) opens each section; on a phone as its own screen, on PC beside the list ---- */
.settings-nav { display: grid; margin: 10px 0 0; overflow: hidden; border-radius: 12px; background: var(--screen); }
.settings-nav__row { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 8px 14px 8px 16px; color: var(--ink); text-align: left; }
.settings-nav__row + .settings-nav__row { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 58px) .5px; background-position: right top; background-repeat: no-repeat; }
.settings-nav__ic { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 7px; color: #fff; background: var(--k-gray); }
.settings-nav__ic .i { width: 18px; height: 18px; stroke-width: 2; }
.settings-nav__ic--green { background: var(--k-green); } .settings-nav__ic--indigo { background: var(--k-indigo); } .settings-nav__ic--gray { background: var(--k-gray); } .settings-nav__ic--teal { background: var(--k-teal); } .settings-nav__ic--orange { background: var(--k-orange); }
.settings-nav__t { min-width: 0; font-size: var(--t-body); }
.settings-nav__t small { display: block; margin-top: 1px; font-size: var(--t-meta); color: var(--ink-3); }
.settings-nav__row > .i { width: 15px; height: 15px; color: var(--ink-3); }
@media (max-width: 899px) {
  .settingspage:not(.is-open) .settings-panel { display: none; }
  .settingspage.is-open > :is(.settings-nav, .intro) { display: none; }
  .main:has(.settingspage.is-open) > .subnav { display: none; }
  .settings-back { margin: 0 0 14px; }
}
@media (min-width: 900px) {
  .settingspage { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 0 28px; align-items: start; }
  .settingspage > .intro { grid-column: 1 / -1; }
  .settings-nav { position: sticky; top: 64px; }
  .settings-nav__row[aria-current="true"] { background-color: var(--tungsten); color: #fff; }
  .settings-nav__row[aria-current="true"] small, .settings-nav__row[aria-current="true"] > .i { color: rgba(255,255,255,.82); }
  .settings-nav__row[aria-current="true"] + .settings-nav__row, .settings-nav__row:has(+ [aria-current="true"]) + [aria-current="true"] { background-image: none; }
  .settings-back { display: none; }
  .settingspage .settings-panel { margin-top: 0; max-width: 700px; }
}
/* each setting is its own inset cell; its explanation reads as the grey footer beneath */
.film .settingspage .setting-group { padding: 0; border: 0; }
.film .settingspage .setting-group + .setting-group { border-top: 0; }
.film .settingspage .setting-group > h3 { margin: 26px 16px 7px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 0; background: none; }
.film .settingspage :is(.setting-group, .setting-group > form) > .field:not(.scope-row) { margin-bottom: 12px; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) { position: relative; isolation: isolate; display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto auto auto; gap: 0 12px; min-height: 0; margin: 0; padding: 0; background: none; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row)::before { content: ""; grid-row: 1 / 3; grid-column: 1 / -1; z-index: -1; border-radius: 12px; background: var(--screen); }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > span:first-child { grid-row: 1; grid-column: 1; align-self: center; padding: 12px 0 12px 16px; font-size: var(--t-body); font-weight: 400; color: var(--ink); }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > :is(select, input[type="number"]) { grid-row: 1; grid-column: 2; align-self: center; width: auto; max-width: 48vw; min-height: 32px; margin-right: 14px; border: 0; background-color: transparent; color: var(--ink-3); text-align: right; text-align-last: right; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > select { padding: 0 22px 0 0; background-position: right 0 center; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > input[type="number"] { width: 84px; border-radius: 8px; background: var(--fill); color: var(--ink); text-align: center; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row)[data-memory-budget] > input[type="number"] { grid-row: 2; grid-column: 1 / -1; width: auto; max-width: none; min-height: 44px; margin: 0 16px 12px; text-align: left; text-align-last: left; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > :is(input:not([type="checkbox"]):not([type="radio"]):not([type="number"]), textarea, p.sub, .secret-input) { grid-row: 2; grid-column: 1 / -1; width: auto; margin: 0 16px 12px; border: 0; }
.film .settingspage .secret-input > input { border: 0; background: var(--fill); }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > :is(input:not([type="checkbox"]):not([type="radio"]):not([type="number"]), textarea) { background: var(--fill); }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > small { grid-row: 3; grid-column: 1 / -1; padding: 7px 16px 0; font-size: var(--t-meta); line-height: 1.4; color: var(--ink-3); }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field--check > span:first-child { grid-column: 1 / -1; display: flex; flex-direction: row-reverse; justify-content: space-between; align-items: center; gap: 12px; padding: 7px 16px; }
/* Two scopes retain the phone skin's inset cells and native switches. */
.film .settingspage .field.scope-row { padding:11px 16px; background:var(--screen); border:0; margin:0; }
.film .settingspage .scope-row:first-of-type { border-radius:12px 12px 0 0; }
.film .settingspage .scope-row:last-child { border-radius:0 0 12px 12px; }
.film .settingspage .scope-row:only-of-type { border-radius:12px; }
.film .settingspage .scope-row + .scope-row { background-image:linear-gradient(var(--sep),var(--sep)); background-size:calc(100% - 16px) .5px; background-position:right top; background-repeat:no-repeat; }
.film .settingspage .scope-row__text { font-size:17px; }
.film .settingspage .scope-row__text > small { font-size:var(--t-meta); }
.film .settingspage .scope-control { border-radius:8px; background:var(--fill); }
.film .settingspage .scope-control.is-following { background:none; box-shadow:inset 0 0 0 1px var(--sep); }
.film .settingspage .scope-control.is-own { background:var(--tungsten-dim); }
.film .settingspage .scope-header { top:70px; padding:8px 16px; }
.film .settingspage .scope-slot:empty::after { background:var(--sep); }
.film .settingspage .settings-context { margin-inline:4px; }
.film .settingspage .scope-tail { margin-inline:16px; }
@media (max-width:760px) {
  .film .settingspage .scope-row__text { font-size:16px; }
  .film .settingspage .scope-tail { margin-inline:4px; }
}
/* ---- owner pass: acquaintances, chapter picker, state rows, act close, settings odds ---- */
/* Acquaintances share the ledger's meta, names and description rhythm. */
.entry.acquaintance { grid-template-columns: minmax(0, 1fr); }
.acquaintance .entry__title { font-size: var(--t-ui); font-weight: 600; color: var(--ink); }
.acquaintance .entry__body { font-size: var(--t-ui); font-weight: 400; color: var(--ink-2); }
/* the row's ··· keeps its hit area without pushing the names line down */
.acquaintance .entry__head { align-items: center; justify-content: space-between; }
.acquaintance .entry__head > .menu { margin-block: -8px -8px; }
.entry.acquaintance { row-gap: 2px; }
.acquaintance > :is(.entry__title, .entry__body) { margin-top: 0; }
/* film's full-width row rules stay out of grouped cells; contact cells inset the hairline to the name */
:is(.list > .row + .row, .list > li + li > .row, .tl-rows > .row + .row, .tl-rows > .fold + .row, .pairrow + .pairrow) { box-shadow: none; }
.contact-row + .contact-row { background-size: calc(100% - 62px) .5px; }
.relationship-row + .relationship-row { background-size: calc(100% - 84px) .5px; }
/* a body with no title above it is the row's text: who → whom, then the words in ink */
.entry__who + .entry__body, .entry__head + .entry__body { color: var(--ink); }
/* every first-line ··· (promise, milestone, scene) sits on that line without pushing the text down */
:is(.entry__head, .scene__slug) { align-items: center; }
:is(.entry__head, .scene__slug) > .menu { margin-block: -8px; }
.entry--promise { row-gap: 2px; }
/* pair 지금: one grouped card, each direction a cell with its who line inside, like a promise */
.pairsheet .povs { border-radius: 12px; background: var(--screen); }
.pairsheet .pov { padding: 11px 16px 12px; }
.pairsheet .pov + .pov { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
.pairsheet .pov__head { display: flex; align-items: center; margin: 0 0 2px; }
.pairsheet .pov__head > .menu { margin-block: -8px; }
.pairsheet .pov__head h3 { gap: 0; }
.pairsheet .pov__to { margin-left: 4px; }
.pairsheet .pov > .clamp, .pairsheet .pov > .clamp:has(+ .tensions) { padding: 0; border-radius: 0; background: none; }
.pairsheet .pov__text { color: var(--ink); }
.pov__none { margin: 0; font-size: var(--t-ui); color: var(--ink-3); }
/* an opened detail row reads its whole line in the header; the body only adds what follows */
.memory-detail-row[open] > summary .memory-detail-row__preview { display: block; -webkit-line-clamp: unset; overflow: visible; }
/* the sheet's closing folds (세부 정보 · 스킨십 기록 · 부르는 이름) read as one short list of disclosure lines */
.pairsheet > details.fold--section { margin-top: 24px; }
.pairsheet > .psec > details.fold--section:only-child { margin-top: 0; }
/* Processing uses inset cells, quiet labels and the shared bounded call tables. */
.ph-scope { width: 100%; border-radius: 9px; background: var(--fill); }
.ph-scope button { border-radius: 7px; font-size: var(--t-ui); color: var(--ink); }
.ph-scope button[aria-pressed="true"] { background: var(--screen); color: var(--ink); }
.ph-scope button[aria-pressed="true"]:hover { color: var(--ink); }
.ph-totals { margin-top: 10px; padding: 12px 16px; gap: 4px; border: 0; border-radius: 12px; background: var(--screen); }
.ph-totals b { font-size: var(--t-head); font-weight: 700; }
.ph-totals p { margin-top: 4px; }
.ph-day > .sec { margin: 24px 16px 7px; font-size: var(--t-meta); font-weight: 400; }
.ph-card { border: 0; border-radius: 12px; background: var(--screen); margin-bottom: 10px; padding: 0 16px; }
.ph-card-head { padding-top: 12px; }
.ph-title h3 { font-size: var(--t-ui); font-weight: 600; }
.ph-model > span { background: var(--fill); border-radius: 6px; }
.ph-model > .ph-site { background: var(--tungsten-dim); }
.ph-table tbody :is(th,td) { border-top: .5px solid var(--sep); }
.ph-table th, .ph-table td { padding-top: 7px; padding-bottom: 7px; }
.ph-table tbody th { font-size: var(--t-meta); }
.ph-batch { border-color: var(--sep); border-top-width: .5px; }
.ph-batch > summary { font-size: var(--t-ui); }
.ph-tag { background: var(--fill); border-radius: 5px; }
.ph-chat { color: var(--accent-text); background: var(--tungsten-dim); border-radius: 5px; }
.ph-subhead { font-weight: 400; }
.ph-all { padding-block: 4px; }
.ph-all .ph-table > tbody > tr:first-child > :is(th,td) { border-top: 0; }
.ph-all .ph-unit-button { font-size: var(--t-ui); }
.ph-bar { background: var(--fill); }
:is(.ph-run-action, .ph-tech-copy) .btn { min-height: 44px; padding-left: 0; }
.ph-card .fold.fold--section > summary { padding-inline: 0; }
/* 데이터: chats grouped under their bot, each chat one cell */
.chats > .chats__bot { margin: 22px 4px 7px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.chats > .chats__bot:first-child { margin-top: 8px; }
.chats > .chat { padding: 0 16px; background: var(--screen); }
.chats > .chat + .chat { border-top: 0; background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
.chats > .chat:not(.chat + .chat) { border-top-left-radius: 12px; border-top-right-radius: 12px; }
.chats > .chat:not(:has(+ .chat)) { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
.chats .chatrow { align-items: center; padding: 11px 0; }
.chats .chatrow__main b { font-size: var(--t-ui); font-weight: 600; color: var(--ink); }
.chats .chatrow__meta { margin-top: 2px; font-size: var(--t-meta); line-height: 1.4; color: var(--ink-3); }
.chats .chatrow__acts > .menu { margin-block: -8px; }
/* Chat families as one card each: original row, then a 분기·복사 fold one step in. */
.chats > .fam { border-radius: 12px; background: var(--screen); overflow: hidden; }
.chats > .fam + .fam { margin-top: 10px; border-top: 0; }
.fam .chat { padding: 0 6px 0 16px; }
.chats .chat:has(> .confirm) { padding-bottom: 14px; }
.chats .chat > .confirm { margin: 0; }
.fam .chat > .confirm { margin-right: 10px; }
.fam .chat--kid > .confirm { margin-right: 16px; }
.fam .chatrow { align-items: center; padding: 10px 0; }
.chat--kid { padding-left: 22px !important; border-top: .5px solid var(--sep); }
.chat.is-current { background: var(--tungsten-dim); }
.chat.is-current > .chatrow { box-shadow: none; padding-left: 0; }
.chatrow__glyph { margin-top: 0; }
.chatrow__glyph .i { width: 15px; height: 15px; }
.chatrow__from { font-size: var(--t-meta); color: var(--ink-2); }
.chatrow__tag { padding: 1px 7px; border: 0; border-radius: 8px; background: var(--fill); font: 600 11px/1.5 var(--sans); letter-spacing: 0; color: var(--ink-2); }
.chatrow__tag--now { background: var(--tungsten-dim); color: var(--accent-text); }
.chatrow__tag--gone { background: var(--cut-dim); color: var(--cut); }
.fam__fold > summary { justify-content: space-between; min-height: 40px; padding: 0 14px 0 16px; border-top: .5px solid var(--sep); font: 600 var(--t-meta)/1.2 var(--sans); letter-spacing: 0; color: var(--accent-text); }
.fam__fold[open] > summary .chev { transform: rotate(-90deg); }
.fam__fold:not([open]) > summary .chev { transform: rotate(90deg); }
.datatools { flex-wrap: nowrap; }
.datatools .search { flex: 1; flex-basis: auto; }
.datatools .relperson { flex: none; width: auto; }
.datatools .relperson .select { width: auto; padding-right: 30px; }
.datapage > .sub:last-child { margin: 12px 4px 0; font-size: var(--t-meta); color: var(--ink-3); }
/* relationship edit: an axis's 상태 and 변화 sit side by side, one row per axis */
.pairsheet__edit .form__row:has(> .field > select) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
.pairsheet .pov .tensions { padding: 6px 0 0 18px; border-radius: 0; background: none; color: var(--ink-2); }
/* an anniversary: its name leads, the scene title reads as text, the line and its speaker share a row */
.anni__title { font-weight: 400; color: var(--ink); }
.anni__open { padding-right: 60px; }
/* 세부 정보's two lists are labelled like any other section */
.pairsheet .subhead { margin: 18px 4px 7px; padding: 0; border: 0; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.pairsheet .fold__body > .subhead:first-child { margin-top: 4px; }
.anni__acts { top: 3px; right: 16px; }
.anni .subtitle { display: block; margin-top: 2px; }
.anni .subtitle > span { display: inline; }
.anni .subtitle small { display: inline; margin-left: 6px; padding: 0; color: var(--ink-3); }
/* the chapter picker sits right, where its list opens */
@media (min-width: 900px) { .reelnav { display: flex; justify-content: flex-end; } }
/* a state or goal row: its kind is a small line above the title, like the who line of a promise */
.st-row__kind + .st-row__what > .st-row__title { padding-left: 0; padding-top: 19px; }
.st-row:has(> .st-row__what > .st-row__title) > .st-row__kind::after { content: ""; }
/* 설정 odds: prompt placement as a cell, the cache line as a value row, extra exclusion rules as their own group */
.settings-injection { padding: 12px 16px; border-radius: 12px; background: var(--screen); font-size: var(--t-body); }
.settings-injection p { margin: 0; }
.settings-injection p.sub { margin-top: 6px; font-size: var(--t-meta); }
.settings-injection code { padding: 1px 5px; border-radius: 5px; background: var(--fill); font-size: .92em; }
.film .settingspage .source-pdf-font > .source-pdf-number { grid-row: 1; grid-column: 2; justify-self: end; display: flex; align-items: center; gap: 6px; padding-right: 16px; }
.film .settingspage .source-pdf-number input { width: 84px; min-width: 0; height: 32px; padding: 4px 10px; border: 0; border-radius: 8px; color: var(--ink); background: var(--fill); font-size: 17px; text-align: right; }
.source-pdf-controls .field--check input[type="checkbox"] { width: 51px; height: 31px; background: rgba(120,120,128,.16); }
:root[data-theme="night"] .source-pdf-controls .field--check input[type="checkbox"] { background: rgba(120,120,128,.36); }
.source-pdf-controls .field--check input[type="checkbox"]::after { left: 2px; top: 2px; width: 27px; height: 27px; background: #fff; }
.source-pdf-controls .field--check input[type="checkbox"]:checked { background: var(--k-green); }
.source-pdf-controls .field--check input[type="checkbox"]:checked::after { left: 2px; top: 2px; width: 27px; height: 27px; transform: translateX(20px); background: #fff; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field > .settings-cache-row { grid-row: 1; grid-column: 2; align-self: center; display: flex; align-items: center; gap: 4px; margin-right: 8px; }
.film .settingspage .field > [data-quiz-controls] { grid-row: 2; grid-column: 1 / -1; margin: 0 6px 6px; }
.settings-cache-row .sub { font-size: var(--t-ui); color: var(--ink-3); }
.settings-regex-toolbar { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin: 26px 16px 7px; }
.settings-regex-toolbar strong { display: block; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.settings-regex-toolbar span { display: block; margin-top: 2px; font-size: var(--t-meta); color: var(--ink-3); }
.settings-regex-toolbar .btn { height: auto; padding: 0; background: none; color: var(--accent-text); font-weight: 400; }
.settings-regex-disclosure { margin-top: 0; }
.settings-regex-summary strong { font-weight: 400; }
.settings-regex-summary small { color: var(--ink-3); font-size: var(--t-ui); }
.settings-regex-body { padding: 0 16px 12px; border-radius: 0 0 12px 12px; background: var(--screen); }
.settings-regex-empty { padding: 10px 0 4px; font-size: var(--t-ui); color: var(--ink-3); }
.settings-regex-note { margin: 8px 0 0; font-size: var(--t-meta); color: var(--ink-3); }
.settings-regex-rule { grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; padding: 12px 0; border-radius: 0; background: none; box-shadow: inset 0 .5px 0 var(--sep); }
.settings-regex-rule > .field { grid-column: 1 / -1; }
.settings-regex-rule > .field > span:first-child { font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.film .settings-regex-rule > .field > input { border: 0; background: var(--fill); }
.settings-regex-enabled { grid-row: 1; grid-column: 1; justify-content: space-between; flex-direction: row-reverse; width: 100%; font-size: var(--t-body); }
.settings-regex-remove { grid-row: 1; grid-column: 2; color: var(--cut); }
.settings-regex-enabled input[type="checkbox"] { appearance: none; position: relative; flex: none; width: 51px; height: 31px; margin: 0; border: 0; border-radius: 16px; background: rgba(120,120,128,.16); cursor: pointer; transition: background-color .2s ease; }
.settings-regex-enabled input[type="checkbox"]::after { content: ""; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 3px 8px rgba(0,0,0,.15), 0 3px 1px rgba(0,0,0,.06); transition: transform .2s ease; }
.settings-regex-enabled input[type="checkbox"]:checked { background: var(--k-green); }
.settings-regex-enabled input[type="checkbox"]:checked::after { transform: translateX(20px); }
@media (prefers-reduced-motion: reduce) { .settings-regex-enabled input[type="checkbox"], .settings-regex-enabled input[type="checkbox"]::after { transition: none; } }
/* a short segmented choice (밤/낮, 영화/폰) sits at the row's end, like a Settings value */
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field > .seg { grid-row: 1; grid-column: 2; align-self: center; margin: 0 14px 0 0; }
/* settings: the open section names itself; settings without their own footer share one inset group, hairline between */
.film .settingspage .setting-section-copy h2.sr-only { position: static; width: auto; height: auto; overflow: visible; clip-path: none; white-space: normal; margin: 14px 0 4px; color: var(--ink); }
.film .settingspage .setting-section-copy p { margin: 0 0 8px; font-size: var(--t-meta); }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row > .field:not(:has(> small)):has(+ .field)::before { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row > .field:not(:has(> small)) + .field { margin-top: -14px; }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row > .field:not(:has(> small)) + .field::before { border-top-left-radius: 0; border-top-right-radius: 0; background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
/* settings: one group is one card. A footnote belongs to its row and sits inside the cell under the label,
   so a group never breaks into separate cards; hairlines separate the rows, the first and last visible rows round the card. */
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row { gap: 0; }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row > .field:not(:has(> small)) + .field { margin-top: 0; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field::before { grid-row: 1 / -1; border-radius: 0; background-image: none; }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row > .field:not([hidden]) ~ .field::before { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.field:not([hidden]) ~ .field)::before { border-top-left-radius: 12px; border-top-right-radius: 12px; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(:has(~ .field:not([hidden])))::before { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field > small { padding: 0 16px 11px; margin-top: -4px; }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row > .btn { justify-self: start; margin: 10px 4px 0; }
.film .settingspage .settings-advanced[open] > .form__row > .field:not(.field:not([hidden]) ~ .field)::before { border-top-left-radius: 0; border-top-right-radius: 0; background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
/* an opened section names itself like any detail screen */
.settings-pane__title { margin: 4px 4px 2px; font-size: var(--t-sheet); font-weight: 700; line-height: 1.25; letter-spacing: -.01em; color: var(--ink); }
.settingspage .setting-group:first-of-type > h3, .settings-pane__title + .setting-group > h3, .settings-pane__title + .settings-connection { margin-top: 18px; }
@media (min-width: 900px) { .settings-pane__title { display: none; } }
/* ---- disclosures have explicit roles; settings/cells keep the default 17px row ---- */
.fold.fold--more { margin-top: 0; }
.fold.fold--more > summary { min-height: 44px; gap: 4px; border-radius: 0 0 12px 12px; background: var(--screen); background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; font-size: var(--t-ui); font-weight: 500; color: var(--accent-text); }
.fold.fold--more > summary > span:first-child { flex: none; }
.fold.fold--more > summary .chev { color: inherit; transform: rotate(90deg); }
.fold.fold--more[open] > summary { display: none; }
.fold.fold--more > .fold__body { padding: 0; }
:is(.row, .pairrow, .entry, .scene, .acquaintance, .st-row):has(+ .fold--more),
:is(.scenelog, .entries, .list, .tl-rows):has(+ .fold--more) > :last-child { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.fold--more[open] > .fold__body > :first-child:is(.st-row, .scene),
.fold--more[open] > .fold__body > :first-child:is(.scenelog, .entries, .list, .tl-rows) > :first-child { border-top-left-radius: 0; border-top-right-radius: 0; background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
/* a revealed run that opens on a new date is a new group: the card above closes, the date keeps its own gap */
:is(.scenelog, .tl-rows):has(+ .fold--more[open] > .fold__body > :first-child > .day:first-child) > :last-child { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
.fold--more[open] > .fold__body > :is(.scenelog, .tl-rows) > .day:first-child { margin-top: 22px; background-image: none; }
.fold--more > .fold__body > :last-child:is(.st-row, .row, .pairrow, .entry, .scene),
.fold--more > .fold__body > :last-child:is(.scenelog, .entries, .list, .tl-rows) > :last-child { border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; }
.fold.fold--section { margin-top: 16px; }
.fold.fold--section:not([open]) + .fold.fold--section:not([open]) { margin-top: 0; }
.fold.fold--section > summary { min-height: 44px; padding: 4px; border-radius: 0; background: none; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.fold.fold--section > summary > span:first-child { flex: none; }
.fold.fold--section > summary .n { margin-left: 2px; font-size: var(--t-meta); font-weight: 400; color: inherit; }
.fold.fold--section > summary .chev { margin-left: auto; }
.fold.fold--section > .fold__body { padding: 0; }
.fold--section > .fold__body > :is(.kv, .packet, .sub, .status) { padding: 12px 16px; border-radius: 12px; background: var(--screen); }
/* ---- 기억 · 줄거리: a series in glass. One soft light, the chosen act's two hues, sits behind the whole app;
   every surface over it is frosted glass and the type stays quiet, so the light is the only loud thing on the page ---- */
/* the hues are registered colours, so choosing another act slowly re-lights the page instead of cutting to it */
@property --h1 { syntax: "<color>"; inherits: true; initial-value: #FF375F; }
@property --h2 { syntax: "<color>"; inherits: true; initial-value: #FF9F0A; }
.app:has(.series) { --h1: var(--k-pink); --h2: var(--k-orange); --g: 58%; background: transparent; transition: --h1 1.4s var(--ease), --h2 1.4s var(--ease); }
:root[data-theme^="day"] .app:has(.series) { --g: 56%; }
.app:has(.series[data-cover="1"]) { --h1: var(--k-indigo); --h2: var(--k-teal); }
.app:has(.series[data-cover="2"]) { --h1: var(--k-orange); --h2: var(--k-yellow); }
.app:has(.series[data-cover="3"]) { --h1: #AF52DE; --h2: var(--k-pink); }
.app:has(.series[data-cover="4"]) { --h1: var(--tungsten); --h2: var(--k-indigo); }
.app:has(.series[data-cover="5"]) { --h1: var(--k-teal); --h2: var(--k-green); }
/* one blurred layer fixed behind the app, so the light has no edge anywhere */
.app:has(.series)::before { content: ""; position: fixed; inset: -12%; z-index: -1; pointer-events: none;
  background:
    radial-gradient(42% 38% at 14% 18%, color-mix(in srgb, var(--h1) var(--g), transparent), transparent 100%),
    radial-gradient(46% 42% at 88% 38%, color-mix(in srgb, var(--h2) var(--g), transparent), transparent 100%),
    radial-gradient(52% 44% at 48% 92%, color-mix(in srgb, color-mix(in srgb, var(--h1) 50%, var(--h2)) var(--g), transparent), transparent 100%);
  filter: blur(70px); }
.series { padding-bottom: 56px; }
.series :is(.titlecard, .season-tab:not([aria-current="true"]), .ep__still, .actview__lead, .actview .frame, .actview .flowcard, .story-card, .story__top .notice, .reel__btn) {
  background: color-mix(in srgb, var(--screen) 54%, transparent); -webkit-backdrop-filter: blur(28px) saturate(1.7); backdrop-filter: blur(28px) saturate(1.7);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 12px 32px -16px rgba(0,0,0,.34); }
:root[data-theme^="day"] .series :is(.titlecard, .season-tab:not([aria-current="true"]), .ep__still, .actview__lead, .actview .frame, .actview .flowcard, .story-card, .story__top .notice, .reel__btn) {
  background: color-mix(in srgb, var(--screen) 68%, transparent);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.72), inset 0 0 0 .5px var(--glass-edge), 0 10px 26px -16px rgba(24,20,30,.18); }
/* unified top utility row: glass pending pill on the left, act index & page menu on the right */
.series .story__top { position: relative; z-index: 6; display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px 10px; max-width: 1120px; margin: 0 0 10px; }
.series .story__top .notice { margin: 0 auto 0 0; min-height: 34px; padding: 6px 13px; border-radius: var(--r-pill); gap: 7px; font-size: var(--t-meta); font-weight: 500; color: var(--ink-2); }
.series .story__top .notice .i { width: 14px; height: 14px; color: var(--h1); }
:root[data-theme^="day"] .series .story__top .notice .i { color: color-mix(in srgb, var(--h1) 78%, #000); }
.series .reelnav { position: relative; top: auto; z-index: 6; display: flex; align-items: center; justify-content: flex-end; gap: 6px; margin: 0 0 0 auto; height: auto; padding: 0; border: 0; background: transparent; -webkit-backdrop-filter: none; backdrop-filter: none; }
.series .reelnav > .actmenu > summary,
.series .reelnav > .menu:not(.actmenu) > summary,
.series .story__bar > .menu > summary { height: 34px; border-radius: var(--r-pill); background: color-mix(in srgb, var(--screen) 54%, transparent); -webkit-backdrop-filter: blur(22px) saturate(1.7); backdrop-filter: blur(22px) saturate(1.7); box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge); color: var(--ink); }
:root[data-theme^="day"] .series .reelnav > .actmenu > summary,
:root[data-theme^="day"] .series .reelnav > .menu:not(.actmenu) > summary,
:root[data-theme^="day"] .series .story__bar > .menu > summary { background: color-mix(in srgb, var(--screen) 70%, transparent); }
.series .reelnav > .actmenu > summary { width: auto; min-width: 0; padding: 0 13px; gap: 5px; font-size: var(--t-meta); font-weight: 600; white-space: nowrap; }
.series .reelnav > .menu:not(.actmenu) > summary,
.series .story__bar > .menu > summary { width: 34px; min-width: 34px; }

/* hero: compact editorial overview with native collapsible clamp for long summaries */
.series .titlecard { position: relative; margin: 0; padding: 22px 20px 20px; border-radius: var(--r-glass); display: grid; gap: 6px; text-align: left; overflow: hidden; color: var(--ink); }
.series .titlecard::before, .series .titlecard::after { display: none; }
.series .titlecard h1 { order: 1; max-width: 24ch; margin: 0; font-size: 28px; font-weight: 800; line-height: 1.15; letter-spacing: -.025em; text-wrap: balance; color: var(--ink); }
.series .titlecard .presents { order: 2; justify-content: flex-start; margin-top: 2px; }
.series .titlecard .presents, .series .titlecard .presents .name, .series .titlecard .presents .name.is-cjk, .series .titlecard .presents .amp, .series .titlecard .presents .more { font-size: var(--t-ui); font-weight: 600; letter-spacing: 0; color: var(--ink); }
.series .titlecard .presents .amp, .series .titlecard .presents .more { font-weight: 400; color: var(--ink-2); }
.series .titlecard .runtime { order: 3; justify-content: flex-start; justify-self: start; gap: 0; font-size: var(--t-meta); color: var(--ink-3); }
.series .titlecard .runtime span + span::before { content: "·"; margin: 0 6px; }
.series .titlecard .logline { order: 4; max-width: none; margin: 12px 0 0; padding: 14px 0 0; border-top: .5px solid var(--sep); border-radius: 0; background: none; font-size: var(--t-ui); line-height: 1.66; color: var(--ink-2); }
.series .titlecard .logline p { margin: 0; white-space: pre-line; }
.series .titlecard .logline--collapsible:not(.is-expanded) .logline__text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; -webkit-mask-image: linear-gradient(180deg, #000 66%, rgba(0,0,0,.45) 100%); mask-image: linear-gradient(180deg, #000 66%, rgba(0,0,0,.45) 100%); }
.series .titlecard .logline__toggle { display: inline-flex; align-items: center; gap: 3px; margin-top: 6px; min-height: 28px; padding: 2px 0; border: 0; border-radius: 0; background: none; font-size: var(--t-meta); font-weight: 600; line-height: 1; color: var(--h1); cursor: pointer; transition: opacity var(--fast) var(--ease); }
:root[data-theme^="day"] .series .titlecard .logline__toggle { color: color-mix(in srgb, var(--h1) 76%, #000); }
.series .titlecard .logline__toggle:hover { opacity: .72; }
.series .titlecard .logline__toggle .i { width: 14px; height: 14px; color: inherit; transition: transform var(--fast) var(--ease); }
.series .titlecard .logline__toggle[aria-expanded="true"] .i { transform: rotate(180deg); }
.series .titlecard .orig-mark { color: var(--ink-3); }

/* seasons: glass pills; the chosen one carries the act's hue */
.series .seasons { display: flex; gap: 8px; margin: 20px -16px 0; padding: 2px 16px; overflow-x: auto; scrollbar-width: none; }
.series .seasons::-webkit-scrollbar { display: none; }
.season-tab { flex: none; display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 16px; border-radius: var(--r-pill); color: var(--ink); font-size: var(--t-ui); font-weight: 600; transition: background-color var(--fast) var(--ease), color var(--fast) var(--ease); }
.series .season-tab[aria-current="true"] { background: color-mix(in srgb, var(--h1) 82%, var(--ink) 18%); color: #fff; box-shadow: inset 0 1px 0 rgba(255,255,255,.34), 0 6px 18px -6px color-mix(in srgb, var(--h1) 58%, transparent); }
.season-tab__now { font-size: var(--t-cap); font-weight: 600; color: var(--accent-text); }
.series .season-tab[aria-current="true"] .season-tab__now { color: rgba(255,255,255,.86); }
.series .season__head { display: grid; gap: 4px; margin: 20px 4px 0; }
.season__titlebar { display: flex; align-items: flex-start; gap: 8px; }
.season__titlebar .menu { margin: -6px -8px 0 0; }
.season__title { flex: 1; min-width: 0; margin: 0; font-size: var(--t-sheet); font-weight: 700; line-height: 1.25; letter-spacing: -.01em; color: var(--ink); text-wrap: pretty; }
.series .season__head .tc { color: var(--ink-3); }
.series .season__head .syn { margin: 4px 0 0; font-size: var(--t-ui); line-height: 1.55; color: var(--ink-2); }
.season__more { justify-self: start; display: inline-flex; align-items: center; gap: 2px; min-height: 40px; font-size: var(--t-ui); font-weight: 600; color: var(--accent-text); }
.season__more .i { width: 14px; height: 14px; }

/* episodes: balanced act cards with normal-flow header, crisp quote, and speaker footer */
.series .episodes { display: grid; grid-auto-flow: column; grid-auto-columns: min(74%, 272px); gap: 12px; margin: 14px -16px 0; padding: 2px 16px 6px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 16px; scrollbar-width: none; }
.series .episodes::-webkit-scrollbar { display: none; }
.ep { display: grid; align-content: start; gap: 3px; min-width: 0; text-align: left; scroll-snap-align: start; }
.ep__still { position: relative; display: flex; flex-direction: column; gap: 8px; min-height: 132px; margin-bottom: 6px; padding: 13px 15px 14px; border-radius: var(--r-card); overflow: hidden; color: var(--ink); transition: transform 280ms var(--ease), box-shadow var(--fast) var(--ease), background-color var(--fast) var(--ease); }
.ep:hover .ep__still { transform: translateY(-2px); }
.ep:active .ep__still { transform: scale(.985); }
.series .ep[aria-current="true"] .ep__still {
  background: linear-gradient(155deg, color-mix(in srgb, var(--h1) 15%, color-mix(in srgb, var(--screen) 66%, transparent)), color-mix(in srgb, var(--screen) 56%, transparent));
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 1.5px color-mix(in srgb, var(--h1) 58%, transparent), 0 14px 28px -14px color-mix(in srgb, var(--h1) 36%, rgba(0,0,0,.3)); }
:root[data-theme^="day"] .series .ep[aria-current="true"] .ep__still {
  background: linear-gradient(155deg, color-mix(in srgb, var(--h1) 13%, rgba(255,255,255,.78)), rgba(255,255,255,.68)); }
.ep__top { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 22px; }
.ep__no { font-size: var(--t-meta); font-weight: 700; color: var(--ink-3); }
.series .ep[aria-current="true"] .ep__no { color: var(--h1); }
:root[data-theme^="day"] .series .ep[aria-current="true"] .ep__no { color: color-mix(in srgb, var(--h1) 80%, #000); }
.ep__now { height: 22px; padding: 0 9px; border-radius: var(--r-pill); background: color-mix(in srgb, var(--h1) 16%, transparent); font-size: var(--t-cap); font-weight: 600; line-height: 22px; color: var(--h1); }
:root[data-theme^="day"] .ep__now { color: color-mix(in srgb, var(--h1) 80%, #000); }
.ep__line { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; font-size: 14.5px; font-weight: 600; line-height: 1.42; letter-spacing: -.01em; text-wrap: pretty; overflow-wrap: anywhere; }
.ep__line.is-quote::before { content: "\\201C"; }
.ep__line.is-quote::after { content: "\\201D"; }
.ep__line .orig-mark, .ep__who { color: var(--ink-3); }
.ep__who { margin-top: auto; padding-top: 2px; font-size: var(--t-cap); font-weight: 600; }
.ep__title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: var(--t-ui); font-weight: 600; line-height: 1.35; color: var(--ink); padding: 0 2px; }
.ep__syn { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 1; overflow: hidden; font-size: var(--t-meta); line-height: 1.4; color: var(--ink-3); padding: 0 2px; }
.ep__meta { margin-top: 1px; font-size: var(--t-cap); color: var(--ink-3); padding: 0 2px; }

/* the chosen act: editorial lead, 1-row horizontal scene rail, glass people/threads/beats */
.series .actview { margin-top: 32px; scroll-margin-top: 72px; }
.actview__lead { padding: 20px 18px 20px; border-radius: var(--r-glass); color: var(--ink); }
.actview__head { display: flex; align-items: flex-start; gap: 8px; }
.actview__head .menu { margin: -8px -10px 0 0; }
.actview__head .menu > summary { color: var(--ink-3); }
.actview__head h2 { flex: 1; min-width: 0; margin: 0; font-size: 24px; font-weight: 800; line-height: 1.18; letter-spacing: -.022em; color: var(--ink); text-wrap: balance; overflow-wrap: anywhere; }
.series .actview .act__no { display: none; }
.series .actview__lead > .tc { display: inline-flex; flex-wrap: wrap; align-items: center; margin-top: 10px; padding: 3px 10px; border-radius: var(--r-pill); background: color-mix(in srgb, var(--h1) 12%, transparent); font-size: var(--t-cap); font-weight: 600; color: var(--ink-2); }
.actview__syn { max-width: 68ch; margin: 12px 0 0; font-size: 15.5px; line-height: 1.66; color: var(--ink); white-space: pre-line; text-wrap: pretty; }
.actview__syn .orig-mark { color: var(--ink-3); }
.series .actsec { margin-top: 28px; }
.series .actsec__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 4px 12px; }
.series .actsec__head > .sec { margin: 0; }
.series .actsec > .sec { margin: 0 4px 12px; font-size: 1.125rem; font-weight: 700; line-height: 1.25; letter-spacing: -.015em; color: var(--ink); }
.series .actsec .sec .n { font-size: .92em; font-weight: 600; color: var(--ink-3); }
.series .reel__nav { display: none; align-items: center; gap: 6px; flex: none; }
.series .reel__btn { display: inline-grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; color: var(--ink-2); transition: background-color var(--fast) var(--ease), color var(--fast) var(--ease), transform var(--fast) var(--ease); }
.series .reel__btn:hover { background: color-mix(in srgb, var(--screen) 86%, transparent); color: var(--ink); }
.series .reel__btn:active { transform: scale(.94); }
.series .reel__btn .i { width: 15px; height: 15px; }

/* scenes: horizontal 1-row swipeable rail on BOTH phones and desktop */
.series .actsec .reel { display: flex; align-items: stretch; gap: 12px; margin: 0 -16px; padding: 4px 16px 12px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding-inline: 16px; scrollbar-width: none; }
.series .actsec .reel::-webkit-scrollbar { display: none; }
.series .actsec .reel > .frame { flex: 0 0 min(82%, 300px); scroll-snap-align: start; display: flex; flex-direction: column; gap: 10px; min-width: 0; min-height: 170px; padding: 16px 16px 15px; border-radius: var(--r-card); overflow: hidden; transition: transform 240ms var(--ease), background-color var(--fast) var(--ease), box-shadow var(--fast) var(--ease); }
.series .actsec .reel > .frame > * { min-width: 0; max-width: 100%; }
.series .actview .frame:hover { transform: translateY(-2px); background: color-mix(in srgb, var(--screen) 78%, transparent); }
:root[data-theme="night"] .series .actview .frame:hover { background: color-mix(in srgb, var(--screen) 68%, transparent); }
.series .actview .frame__slug { font-size: var(--t-cap); }
.series .actview .frame__title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: var(--t-ui); font-weight: 600; line-height: 1.42; color: var(--ink); }
.series .actview .subtitle { margin-top: auto; padding-top: 10px; border-top: .5px solid var(--sep); text-align: left; }
.series .actview .subtitle > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; font-size: 14.5px; font-weight: 600; line-height: 1.45; letter-spacing: -.01em; color: var(--ink); }
.series .actview .subtitle small { display: block; margin-top: 5px; font-size: var(--t-cap); font-weight: 600; color: var(--ink-3); }

/* people: 2-column Liquid Glass cards with avatars */
.series .actview .flowcards { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.series .actview .flowcard { position: relative; padding: 18px; border-radius: var(--r-card); transition: background-color var(--fast) var(--ease), transform 240ms var(--ease); }
.series .actview .flowcard:hover { background: color-mix(in srgb, var(--screen) 76%, transparent); transform: translateY(-1px); }
:root[data-theme="night"] .series .actview .flowcard:hover { background: color-mix(in srgb, var(--screen) 68%, transparent); }
.flowcard__open { display: inline-flex; align-items: center; gap: 8px; text-align: left; width: 100%; }
.flowcard__open::after { content: ""; position: absolute; inset: 0; border-radius: inherit; }
.flowcard__open .av { flex: none; }
.flowcard__open .i { width: 14px; height: 14px; margin-left: auto; color: var(--ink-3); }
.series .actview .flowcard h4 { margin: 0 0 10px; }
.series .actview .flowcard h4 .name, .series .actview .flowcard h4 .name.is-cjk { font-size: 16px; font-weight: 700; letter-spacing: -.01em; }
.flowcard__text { margin: 0; font-size: var(--t-ui); line-height: 1.58; color: var(--ink-2); }
.series .actview .threadlist { margin: 0; }
.series .actview .threadlist .i { color: var(--h1); opacity: .82; }
:root[data-theme^="day"] .series .actview .threadlist .i { color: color-mix(in srgb, var(--h1) 76%, #000); }
.series .actview .flowcard .threadlist { margin-top: 12px; padding-top: 10px; border-top: .5px solid var(--sep); }
.series .actview .flowcard .threadlist li { font-size: var(--t-meta); line-height: 1.5; color: var(--ink-2); }

/* glass inset cards for ongoing threads & collapsible story beats */
.series .story-card { border-radius: var(--r-card); overflow: hidden; }
.series .story-card--threads { padding: 6px 18px; }
.series .story-card--threads .threadlist { max-width: none; margin: 0; }
.series .story-card--threads .threadlist li { padding: 11px 0; font-size: var(--t-ui); line-height: 1.56; color: var(--ink); }
.series .story-card--threads .threadlist li + li { border-top: .5px solid var(--sep); }
.series .story-card--rail { padding: 6px 18px; }
.series .story-card--rail .rail { max-width: none; margin: 0; }
.series .story-card--rail .rail li { grid-template-columns: 28px minmax(0, 1fr); gap: 10px; padding: 11px 0; }
.series .story-card--rail .rail li + li { border-top: .5px solid var(--sep); }
.series .story-card--rail .rail li::before { display: none; }
.series .story-card--rail .rail__no { display: inline-grid; place-items: center; width: 24px; height: 24px; margin: 1px 0 0; border: 0; border-radius: var(--r-pill); background: color-mix(in srgb, var(--ink) 7%, transparent); font-size: var(--t-cap); font-weight: 700; color: var(--ink-2); font-variant-numeric: tabular-nums; }
.series .story-card--rail .rail p { margin: 0; font-size: var(--t-ui); line-height: 1.58; color: var(--ink); }
.series .story-card--rail .story-beats-more { margin: 0; border-top: .5px solid var(--sep); }
.series .story-card--rail .story-beats-more > summary { min-height: 44px; padding: 0; border-radius: 0; background: none; font-size: var(--t-meta); font-weight: 600; color: var(--ink-2); }
.series .story-card--rail .story-beats-more > summary::before,
.series .story-card--rail .story-beats-more > summary::after { content: none !important; display: none !important; }
.series .story-card--rail .story-beats-more > summary:hover { color: var(--ink); }
.series .story-card--rail .story-beats-more > .fold__body { padding: 0; }
.series .story-card--rail .story-beats-more > .fold__body .rail li:first-child { border-top: .5px solid var(--sep); }

@media (min-width: 900px) {
  .series .titlecard { padding: 28px 30px 24px; }
  .series .titlecard h1 { max-width: 26ch; font-size: 34px; }
  .series .titlecard .logline { max-width: none; font-size: var(--t-body); }
  .series .titlecard .logline p { max-width: 72ch; }
  .series .seasons { margin-inline: 0; padding-inline: 0; }
  .series .episodes { grid-auto-flow: row; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 18px 14px; margin-inline: 0; padding-inline: 0; overflow: visible; }
  .actview__lead { padding: 26px 28px 24px; border-radius: var(--r-glass); }
  .actview__head h2 { font-size: 30px; }
  .actview__syn { font-size: 16.5px; }
  .series .actsec { margin-top: 32px; }
  .series .reel__nav { display: inline-flex; }
  .series .actsec .reel { margin: 0 -6px; padding: 4px 6px 14px; scroll-padding-inline: 6px; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--ink) 22%, transparent) transparent; }
  .series .actsec .reel::-webkit-scrollbar { display: block; height: 6px; }
  .series .actsec .reel::-webkit-scrollbar-track { background: transparent; }
  .series .actsec .reel::-webkit-scrollbar-thumb { border-radius: 999px; background: color-mix(in srgb, var(--ink) 20%, transparent); }
  .series .actsec .reel::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--ink) 34%, transparent); }
  .series .actsec .reel > .frame { flex: 0 0 288px; min-height: 178px; }
}
@media (prefers-reduced-motion: reduce) {
  .app:has(.series) { transition: none; }
  .ep__still, .series .actview .frame, .series .actview .flowcard, .series .reel__btn { transition: none; }
  .ep:hover .ep__still, .ep:active .ep__still, .series .actview .frame:hover, .series .actview .flowcard:hover { transform: none; }
}

/* ---- scene sheet: one scene read in a glass sheet; it rises from the bottom on a phone and floats centred on a desktop ---- */
.scene-sheet { width: min(640px, 100vw); max-width: 100vw; max-height: min(88vh, 900px); margin: auto auto 0; padding: 0; border: 0; border-radius: 28px 28px 0 0; overflow: hidden; color: var(--ink);
  background: color-mix(in srgb, var(--screen) 74%, transparent); -webkit-backdrop-filter: blur(40px) saturate(1.7); backdrop-filter: blur(40px) saturate(1.7);
  box-shadow: inset 0 0 0 .5px var(--glass-edge), 0 -12px 40px -12px rgba(0,0,0,.45); }
.scene-sheet[open] { display: flex; flex-direction: column; animation: scene-sheet-rise 420ms cubic-bezier(.2,.9,.25,1); }
.scene-sheet::backdrop { background: rgba(0,0,0,.3); animation: scene-sheet-fade 300ms ease-out; }
@keyframes scene-sheet-rise { from { transform: translateY(40%); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes scene-sheet-pop { from { transform: scale(.96); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes scene-sheet-fade { from { opacity: 0; } }
.scene-sheet__grip { flex: none; width: 36px; height: 5px; margin: 8px auto 0; border-radius: 3px; background: var(--rule-2); }
.scene-sheet__bar { flex: none; display: flex; align-items: center; gap: 8px; padding: 8px 10px 2px 22px; }
.scene-sheet__slug { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--t-meta); color: var(--ink-3); }
.scene-sheet__bar .iconbtn { color: var(--ink-2); }
.scene-sheet__body { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 4px 22px 24px; }
.scene-sheet__title { margin: 0; font-size: 24px; font-weight: 800; line-height: 1.2; letter-spacing: -.02em; text-wrap: balance; }
.scene-sheet__line { margin: 20px 0 0; padding: 0; }
.scene-sheet__line p { margin: 0; font-size: 20px; font-weight: 600; line-height: 1.4; letter-spacing: -.01em; text-wrap: pretty; }
.scene-sheet__line p::before { content: "\\201C"; }
.scene-sheet__line p::after { content: "\\201D"; }
.scene-sheet__line cite { display: block; margin-top: 6px; font-style: normal; font-size: var(--t-meta); color: var(--ink-3); }
.scene-sheet__lede { margin: 14px 0 0; font-size: 19px; font-weight: 500; line-height: 1.5; letter-spacing: -.01em; color: var(--ink); }
.scene-sheet .sheet-sec { margin-top: 28px; }
.scene-sheet .sheet-sec > .sec { margin: 0 0 10px; font-size: 17px; font-weight: 700; color: var(--ink); }
.scene-sheet .sheet-sec > .sec .n { font-size: inherit; font-weight: 600; color: var(--ink-3); }
.scene-sheet .rail { max-width: none; margin: 0; }
.scene-sheet .rail li { grid-template-columns: 26px minmax(0, 1fr); gap: 8px; padding-bottom: 12px; }
.scene-sheet .rail li::before { display: none; }
.scene-sheet .rail__no { display: block; width: auto; height: auto; margin: 0; padding-top: 2px; border: 0; border-radius: 0; font-size: var(--t-ui); font-weight: 600; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.scene-sheet .rail p { font-size: var(--t-body); line-height: 1.55; color: var(--ink); }
.scene-sheet .threadlist { max-width: none; margin: 0; }
.scene-sheet .threadlist li { font-size: var(--t-body); line-height: 1.5; color: var(--ink); }
.scene-sheet .threadlist .i { color: var(--ink-3); }
.sheet-people { display: grid; gap: 10px; }
.sheet-person { padding: 16px 16px 6px; border-radius: 18px; background: color-mix(in srgb, var(--ink) 5%, transparent); }
.sheet-person h4 { margin: 0 0 6px; }
.sheet-person h4 .name, .sheet-person h4 .name.is-cjk { font-size: 17px; font-weight: 700; }
.sheet-person > .flowcard__text { margin-bottom: 12px; }
.sheet-person .rail p, .sheet-person .threadlist li { font-size: var(--t-ui); color: var(--ink-2); }
.scene-sheet__record { margin-top: 22px; font-size: var(--t-body); line-height: 1.65; color: var(--ink-2); white-space: pre-line; }
.scene-sheet__foot { flex: none; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 4px; padding: 8px 10px calc(10px + env(safe-area-inset-bottom)); border-top: .5px solid var(--sep); }
.scene-sheet__foot > :first-child { justify-self: start; }
.scene-sheet__foot > :last-child { justify-self: end; }
@media (min-width: 900px) {
  .scene-sheet { margin: auto; max-height: 82vh; border-radius: 28px; box-shadow: inset 0 0 0 .5px var(--glass-edge), 0 30px 80px -20px rgba(0,0,0,.5); }
  .scene-sheet[open] { animation-name: scene-sheet-pop; animation-duration: 280ms; }
  .scene-sheet__grip { display: none; }
  .scene-sheet__bar { padding: 14px 14px 4px 30px; }
  .scene-sheet__body { padding: 6px 30px 30px; }
  .scene-sheet__title { font-size: 30px; }
  .scene-sheet__line p { font-size: 22px; }
}
.scene-sheet.is-shown[open], .scene-sheet.is-shown::backdrop { animation: none; }
@media (prefers-reduced-motion: reduce) { .scene-sheet[open], .scene-sheet::backdrop { animation: none; } }

/* Model group titles outrank the grey setting sub-labels. */
.film .settingspage h3.model-section-title, .film .settingspage .setting-group > h3.model-section-title { margin: 32px 16px 12px; font-size: var(--t-body); font-weight: 600; color: var(--ink); }
.film .settingspage .model-section-title + .setting-group { padding-top: 0; }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row.connection-card, .film .settingspage form.connection-card { background: var(--screen); border-radius: 12px; }
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row.connection-card > .field::before { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
.film .settingspage .connection-card .settings-action { margin: 0 16px; padding: 0; border-color: var(--sep); }
.film .settingspage .settings-action .btn { padding: 0 4px; margin: 0; background: transparent; box-shadow: none; border: 0; text-align: left; }
.film .settingspage .settings-action .btn--danger { color: var(--cut); }
.film .settingspage .settings-action .btn--quiet { color: var(--accent-text); }
/* Inside a memory-tool call everything hangs from the question's text edge: no empty number column. */
.sent-call .sent-row { grid-template-columns: minmax(0, 1fr) auto; padding-left: 39px; }
.sent-call .sent-row__k { display: none; }
.sent-call .sent-row__m { grid-column: 1; }
/* Two-person relationship flow: the same composition in the Phone palette. */
.duet { --duet-a: hsl(var(--flow-a-h) var(--flow-a-s) clamp(58%, var(--flow-a-l), 74%)); --duet-b: hsl(var(--flow-b-h) var(--flow-b-s) clamp(58%, var(--flow-b-l), 74%)); }
:root[data-theme^="day"] .duet { --duet-a: hsl(var(--flow-a-h) var(--flow-a-s) clamp(28%, var(--flow-a-l), 42%)); --duet-b: hsl(var(--flow-b-h) var(--flow-b-s) clamp(28%, var(--flow-b-l), 42%)); }
.duet-head { gap: 14px; margin-block: 16px 20px; }
.duet-avatars .av { width: 34px; height: 34px; font-size: var(--t-meta); background: var(--avatar-fill); color: var(--av-ink, var(--avatar-light-ink)); border: 0; font-weight: 600; }
.duet-avatars .av + .av { margin-left: -12px; }
.duet-credit { display: none; }
.duet-head h3 { font-size: var(--t-head); font-weight: 700; letter-spacing: -.025em; }
.duet-meta { font-family: var(--sans); font-size: var(--t-meta); }
.duet-chips { gap: 8px; margin-bottom: 6px; padding-bottom: 12px; scrollbar-width: none; }
/* one-line pills: the axis, then its present word */
.duet-chips .duet-chip { display: inline-flex; align-items: baseline; gap: 5px; min-height: 36px; padding: 8px 14px; border: 0; border-radius: 999px; background: var(--screen); }
.duet-chip b { font-size: var(--t-ui); font-weight: 600; }
.duet-chip b, .duet-chip small { display: inline; margin: 0; }
.duet-chip small { font-size: var(--t-meta); color: var(--ink-2); }
.duet-chip[aria-pressed="true"] { background: var(--ink); }
.duet-chip[aria-pressed="true"] b, .duet-chip[aria-pressed="true"] small { color: var(--house); }
.duet-chip[aria-pressed="true"]::after { display: none; }
.duet-panel { padding: 20px 18px 16px; border-radius: 16px; background: var(--screen); }
.duet-legend { font-size: var(--t-meta); }
.duet-legend i { border-radius: 2px; width: 18px; }
.duet-plot { height: 210px; }
.duet-grid { stroke: var(--sep); opacity: .65; }
.duet-floor { stroke: var(--sep); }
.duet-end-word { font-size: var(--t-cap); font-weight: 600; }
.duet-edge { font: 400 var(--t-cap)/1 var(--sans); letter-spacing: 0; }
.duet-pin > i::before { display: none; }
.duet-pin .i { display: block; width: 12px; height: 12px; fill: currentColor; stroke-width: 0; }
.duet-pin__label { font: 400 var(--t-cap)/1.3 var(--sans); letter-spacing: 0; }
.duet-ruler { font: 400 var(--t-cap)/1.3 var(--sans); letter-spacing: 0; }
.duet-sync small { font: 500 var(--t-cap)/1.3 var(--sans); }
.duet-readout { border-color: var(--sep); font-size: var(--t-meta); }
.duet-readout .btn, .duet-memory .btn { color: var(--accent-text); font-size: var(--t-ui); }
.duet-memory { border: 0; border-radius: 16px; padding: 18px; background: var(--screen); }
.duet-memory figcaption { display: flex; align-items: center; gap: 6px; font: 500 var(--t-meta)/1.4 var(--sans); letter-spacing: 0; text-transform: none; color: var(--ink-3); }
.duet-memory figcaption::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--duet-a); }
.duet-memory blockquote { font-size: var(--t-head); font-weight: 600; line-height: 1.5; }
.duet-memory > p { font-size: var(--t-meta); }
.duet-recent { padding: 18px; background: var(--screen); border-radius: 16px; }
.duet-recent h4 { font-size: var(--t-ui); font-weight: 600; color: var(--ink); }
.duet-recent li + li { border-color: var(--sep); }
.duet-scene { padding: 3px 5px; border-radius: 4px; font: 500 var(--t-cap)/1.3 var(--sans); background: color-mix(in srgb, currentColor 10%, transparent); }
.duet-recent li > button > span:nth-child(2) { font-size: var(--t-meta); }
.duet-recent .duet-trend.is-up { color: color-mix(in srgb, var(--k-teal) 65%, var(--ink)); }
.duet-recent .duet-trend.is-down { color: color-mix(in srgb, var(--k-red) 70%, var(--ink)); }
.duet-quiet, .duet-hint { font-size: var(--t-meta); }

.person__avatar-button { display: inline-flex; border-radius: 50%; justify-self: center; }
.person__avatar-button:focus-visible { outline: 2px solid var(--focus); outline-offset: 4px; }
.person-color-dialog { max-width: 340px; }
.person-color-dialog .form { padding: 20px; }
.person-color-head { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
.person-color-preview { display: grid; place-items: center; flex: none; width: 56px; height: 56px; border-radius: 50%; color: #fff; font: 600 var(--t-head)/1 var(--sans);
  background: linear-gradient(160deg, color-mix(in srgb, var(--pick) 70%, #fff), var(--pick)); text-shadow: 0 1px 2px rgba(0,0,0,.25); transition: background var(--fast) var(--ease); }
.person-color-dialog h2 { margin: 0; font-size: var(--t-head); font-weight: 700; letter-spacing: -.01em; }
.person-color-note { margin: 3px 0 0; color: var(--ink-3); font-size: var(--t-meta); }
/* the whole bar is the swatch; tapping it opens the platform colour picker */
.person-color-field { position: relative; display: block; margin-bottom: 20px; }
.person-color-field input { display: block; width: 100%; height: 52px; padding: 0; border: 0; border-radius: 14px; background: none; cursor: pointer; -webkit-appearance: none; appearance: none; }
.person-color-field input::-webkit-color-swatch-wrapper { padding: 0; }
.person-color-field input::-webkit-color-swatch { border: 0; border-radius: 14px; }
.person-color-field input::-moz-color-swatch { border: 0; border-radius: 14px; }
.person-color-field input:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
.person-color-hint { position: absolute; inset: 0; display: grid; place-items: center; color: #fff; font-size: var(--t-meta); font-weight: 600; text-shadow: 0 1px 3px rgba(0,0,0,.35); pointer-events: none; }
.person-color-dialog .form__bar { margin: 0; padding: 0; border: 0; background: none; }
.person-color-dialog .form__bar > :first-child { margin-right: auto; }


/* Setup source picker: inset grouped cells, round selection circles, glass dock. */
.setup-back, .setup-link { font-size: var(--t-body); }
.setup-back .i { width: 22px; height: 22px; stroke-width: 2.4; }
.setup__title { margin-top: 2px; font: 700 2rem/1.2 var(--sans); letter-spacing: -.02em; }
.setup__lede { font-size: var(--t-ui); line-height: 1.45; color: var(--ink-3); }
.setup-search { height: 36px; border: 0; border-radius: 10px; background: var(--fill); }
.setup-search input { font-size: var(--t-body); }
.setup-group__h { margin: 22px 4px 7px; min-height: 0; font: 400 var(--t-meta)/1.3 var(--sans); letter-spacing: 0; text-transform: none; color: var(--ink-3); }
.setup-group__h .setup-link { min-height: 28px; font-size: var(--t-meta); }
.setup-cells { border: 0; border-radius: 12px; background: var(--screen); overflow: hidden; }
.setup-cells + .setup-cells { margin-top: 10px; }
.setup-row, .setup-folder { position: relative; border: 0; }
.setup-row + .setup-row::before, .setup-folder .setup-row::before { content: ""; position: absolute; top: 0; right: 0; left: 50px; border-top: .5px solid var(--rule); }
.setup-folder .setup-row { border: 0; padding-left: 0; }
.setup-row__line, .setup-folder__head { min-height: 44px; padding: 0 16px 0 8px; gap: 6px; }
.setup-folder__name { font-size: var(--t-body); }
.setup-folder__count, .setup-row__tok { font-size: var(--t-ui); }
.setup-row__tok { padding-right: 0; }
.setup-pick { margin: 0; }
.setup-pick__dot { width: 24px; height: 24px; border-color: var(--ink-3); opacity: .9; }
.setup-pick[aria-checked="true"] .setup-pick__dot, .setup-pick[aria-checked="mixed"] .setup-pick__dot, .setup-row--held .setup-pick__dot { opacity: 1; }
.setup-pick[aria-checked="true"] .setup-pick__dot::after, .setup-row--held .setup-pick__dot::after { width: 10px; height: 5.5px; border-width: 2.2px; border-color: #fff; }
.setup-pick[aria-checked="mixed"] .setup-pick__dot::after { width: 10px; height: 2.4px; background: #fff; }
.setup-row--held .setup-pick__dot { opacity: .45; }
.setup-row__main { padding: 10px 0; gap: 2px; }
.setup-row__name { font-size: var(--t-body); line-height: 1.3; }
.setup-row:not(.is-on):not(.setup-row--held) .setup-row__name { color: var(--ink-3); }
.setup-row__meta { font-size: var(--t-meta); }
.setup-tag { font-weight: 500; }
.setup-tag::before { width: 6px; height: 6px; }
.setup-tag--used { color: var(--ok); }
.setup-tag--always { color: #5856D6; }
:root[data-theme="night"] .setup-tag--always { color: #7D7AFF; }
.setup-tag--cbs { color: #FF9500; }
:root[data-theme="night"] .setup-tag--cbs { color: #FF9F0A; }
.setup-row__peek { padding: 0 16px 14px 50px; }
.setup-row__peek p { border: 0; border-radius: 10px; background: var(--screen-2); font-size: var(--t-meta); line-height: 1.55; }
:root[data-theme^="day"] .setup-row__peek p { background: #F2F2F7; }
.setup-hold { border: 0; border-radius: 12px; background: color-mix(in srgb, #FF9500 13%, var(--screen)); }
.setup-foot-note { margin-left: 4px; font-size: var(--t-meta); }
.setup__dock { margin: 0 -16px; padding: 12px 16px; border-top: .5px solid var(--rule-2); background: var(--glass, var(--screen)); -webkit-backdrop-filter: blur(20px) saturate(1.8); backdrop-filter: blur(20px) saturate(1.8); }
.setup__total { font-size: var(--t-meta); }
.setup__acts .btn--primary { min-height: 50px; border-radius: 14px; font-size: var(--t-body); font-weight: 600; }
.setup__acts .btn--quiet { min-height: 50px; color: var(--accent-text); }
@media (prefers-reduced-transparency: reduce) { .setup__dock { -webkit-backdrop-filter: none; backdrop-filter: none; background: var(--screen); } }
@media (min-width: 900px) {
  .setup__dock { margin: 0; border-radius: 14px; border: 0; background: var(--screen); }
  .setup__acts .btn--primary { min-height: 44px; border-radius: 10px; }
  .setup__acts .btn--quiet { min-height: 44px; }
  .setup-row.is-open > .setup-row__line { box-shadow: none; background: color-mix(in srgb, var(--tungsten) 12%, var(--screen)); }
  .setup-preview__kicker { font: 500 var(--t-meta)/1.2 var(--sans); letter-spacing: 0; text-transform: none; }
  .setup-preview h2 { font: 700 1.5rem/1.25 var(--sans); letter-spacing: -.01em; }
  .setup-preview__doc { border: 0; border-radius: 14px; }
}
.setup-folder.fold > summary, .setup-row--held.fold > summary { min-height: 44px; padding: 0 16px 0 8px; border: 0; border-radius: 0; background: none; font: inherit; }
.setup-folder.fold > summary .chev .i { width: 14px; height: 14px; color: var(--ink-3); }
.setup-note dl { border: 0; border-radius: 12px; background: var(--screen-2); }
.setup-note dt, .setup-note dd { font-size: var(--t-ui); }
.setup-note dt { color: var(--accent-text); }
/* Mobile menus float as a card just above the tab bar (no strip of page peeking under a square sheet). */
@media (max-width: 899px) {
  .main .menu[open] > .menu__pop { width: auto; left: 10px; right: 10px; bottom: calc(var(--nav-clearance) - 2px); padding-bottom: 8px; border-radius: 20px; background: var(--screen);
    box-shadow: inset 0 0 0 .5px var(--glass-edge), 0 18px 44px -14px rgba(0,0,0,.42), 0 0 0 100vmax color-mix(in srgb, #000 14%, transparent); }
  :root[data-theme="night"] .main .menu[open] > .menu__pop { box-shadow: inset 0 0 0 .5px var(--glass-edge), 0 18px 44px -14px rgba(0,0,0,.7), 0 0 0 100vmax rgba(0,0,0,.36); }
}

/* ===== Pair sheet as a couple app (phone) =====
   Hero (two avatars, names, 기본 관계, one grey line of numbers) → each part as its own card under a bold title.
   Person tones --pc / --pc2 are the same chart colours 흐름 uses. */
.appsheet .psec > :is(h2, h3).sec, .appsheet .psec > .sec-head > .sec { margin: 28px 4px 8px; font-size: var(--t-head); font-weight: 700; letter-spacing: -.01em; color: var(--ink); }
.appsheet .psec > .sec-head { margin: 28px 4px 8px; }
.appsheet .psec > .sec-head > .sec { margin: 0; }
.appsheet .psec > :is(h2, h3).sec .n, .appsheet .psec > .sec-head > .sec .n { margin-left: 4px; font-size: var(--t-ui); font-weight: 500; color: var(--ink-3); }

.appsheet .pair-hero { margin: 4px 0 0; text-align: center; }
.appsheet .pair-avs { display: inline-flex; }
.appsheet .pair-avs .av { width: 64px; height: 64px; font-size: 26px; font-weight: 700; box-shadow: 0 0 0 3px var(--house); }
.appsheet .pair-avs .av + .av { margin-left: -14px; }
.appsheet .pair-name { margin: 10px 0 0; font-size: 24px; font-weight: 700; letter-spacing: -.02em; }
.appsheet .pair-name__amp { margin: 0 6px; font-weight: 400; color: var(--ink-3); }
.pair-rels { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 8px; }
.pair-rels > .menu { position: relative; }
.pair-rel { display: inline-flex; align-items: center; min-height: 28px; padding: 0 2px; font-size: var(--t-meta); color: var(--ink-3); list-style: none; cursor: pointer; }
.pair-rels { gap: 0 8px; margin-top: 4px; }
.pair-rels > .menu + .menu::before { content: "·"; margin-right: 8px; color: var(--ink-3); }
.pair-rel::-webkit-details-marker { display: none; }
.pair-rel .orig-mark { margin-left: 4px; font-weight: 400; }

.pair-facts { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; margin: 6px 0 0; font-size: var(--t-meta); color: var(--ink-3); }
.pair-facts > * + *::before { content: "·"; margin: 0 7px; color: var(--ink-3); }
.pair-facts b { font-weight: 600; color: var(--ink-2); font-variant-numeric: tabular-nums; }
.pair-facts__add { display: inline-flex; align-items: center; gap: 2px; padding: 0; border: 0; background: none; font: inherit; color: var(--accent-text); cursor: pointer; }
.pair-facts__add .i { width: 13px; height: 13px; }

.says { display: grid; gap: 12px; padding: 12px 14px 14px; border-radius: 14px; background: var(--screen); }
.say { display: flex; align-items: flex-end; gap: 8px; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; }
button.say { cursor: pointer; }
.say--r { flex-direction: row-reverse; text-align: right; }
.say__bub { max-width: 78%; padding: 8px 13px; border-radius: 18px; background: var(--fill); font-size: var(--t-ui); line-height: 1.35; color: var(--ink); }
.say--l .say__bub { border-bottom-left-radius: 6px; }
.say--r .say__bub { border-bottom-right-radius: 6px; }
.say.is-mine .say__bub { background: var(--tungsten); color: var(--tungsten-ink); }
.say__bub.is-empty { font-size: var(--t-meta); color: var(--ink-3); }
.say.is-mine .say__bub.is-empty { background: var(--fill); color: var(--ink-3); }
.say__bub b { font-weight: 600; }
.pair-rel__way { white-space: pre-wrap; font-size: inherit; }
button.say:hover .say__bub { filter: brightness(.97); }

.meters { padding: 10px 14px 4px; border-radius: 14px; background: var(--screen); }
.meters__head { display: flex; justify-content: space-between; padding-bottom: 6px; }
.meters__dir { display: inline-flex; align-items: center; gap: 4px; color: var(--ink-3); }
.meters__dir .av { width: 20px; height: 20px; font-size: 10px; }
.meters__dir .i { width: 11px; height: 11px; }
/* no rules between feelings; each name sits on its bars' line, the words hang below */
.feel { display: grid; grid-template-columns: minmax(0, 1fr) 60px minmax(0, 1fr); grid-template-areas: "l axis r"; align-items: start; padding: 9px 0 5px; }
.feel__axis { grid-area: axis; margin-top: -4px; font-size: var(--t-meta); font-weight: 600; line-height: 16px; text-align: center; }
.feel__side { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.feel__side--l { grid-area: l; align-items: flex-end; }
.feel__side--r { grid-area: r; align-items: flex-start; }
.feel__bar { position: relative; width: 100%; height: 8px; overflow: hidden; border-radius: 4px; background: var(--fill); }
.feel__bar i { position: absolute; top: 0; bottom: 0; min-width: 0; border-radius: 4px; }
.feel__side--l .feel__bar i { right: 0; background: var(--pc); }
.feel__side--r .feel__bar i { left: 0; background: var(--pc2); }
.feel__bar.is-conflicted i { background: repeating-linear-gradient(135deg, var(--ink-3) 0 3px, color-mix(in srgb, var(--ink-3) 40%, transparent) 3px 6px); }
.feel__word { display: inline-flex; align-items: center; gap: 2px; font-size: var(--t-cap); color: var(--ink-3); }
.feel__word.is-strong { font-weight: 700; color: var(--ink); }
.feel__trend { display: inline-flex; }
.feel__trend .i { width: 11px; height: 11px; stroke-width: 2.4; }
.feel__trend.is-up { color: var(--k-green); }
.feel__trend.is-down { color: var(--k-red); }
.meters__basis { margin: 4px -14px 0; border-top: .5px solid var(--sep); }
.meters__basis > summary { display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 40px; list-style: none; font-size: var(--t-cap); color: var(--ink-3); cursor: pointer; }
.meters__basis > summary::-webkit-details-marker { display: none; }
.meters__basis > summary .chev { display: inline-flex; color: inherit; transition: transform var(--fast) var(--ease); }
.meters__basis > summary .chev .i { width: 12px; height: 12px; }
.meters__basis[open] > summary .chev { transform: rotate(90deg); }
.meters__basis ul { margin: 0; padding: 0 16px 12px 32px; font-size: var(--t-meta); line-height: 1.5; color: var(--ink-2); }
.meters__basis li + li { margin-top: 6px; }

.appsheet .pov__head h3 { display: flex; align-items: center; gap: 8px; }
.appsheet .pov__head .av { width: 26px; height: 26px; font-size: 11px; }
.appsheet .pov__head h3 .name, .appsheet .pov__head h3 .name.is-cjk { font-size: var(--t-ui); font-weight: 600; color: var(--ink); }
.appsheet .pov__to { margin-left: 0; color: var(--ink-3); }
.appsheet .pov .tensions { margin: 10px 0 0; padding: 10px 0 0; border-top: .5px solid var(--sep); list-style: none; }
.appsheet .pov .tensions li { display: flex; gap: 8px; font-size: var(--t-meta); line-height: 1.5; color: var(--ink-2); }
.appsheet .pov .tensions li + li { margin-top: 6px; }
.appsheet .pov .tensions li .i { flex: none; width: 14px; height: 14px; margin-top: 2px; color: var(--ink-3); }
.povs--initial { margin-top: 10px; border-radius: 0; background: none; }
.povs--initial > .pov { padding: 10px 0 0; }
.povs--initial > .pov + .pov { margin-top: 10px; background: none; border-top: .5px solid var(--sep); }

.pair-card { border-radius: 14px; background: var(--screen); }
.pair-list { margin: 0; background: none; }
.pair-card > .pair-list:first-child > .entry:first-child .pair-row { border-radius: 14px 14px 0 0; }
.pair-card > .pair-list:last-child > .entry:last-child .pair-row, .pair-card .fold__body > .pair-list > .entry:last-child .pair-row { border-radius: 0 0 14px 14px; }
.pair-card > .fold--more { margin: 0; background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
.pair-card > .fold--more > summary { background: none; }
.pair-card > .fold--more > .fold__body > .pair-list > .entry:first-child { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
.pair-list > .entry { display: block; }
.pair-list > .entry + .entry { background-image: linear-gradient(var(--sep), var(--sep)); background-size: calc(100% - 16px) .5px; background-position: right top; background-repeat: no-repeat; }
.appsheet .pair-row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 58px; padding: 11px 16px; text-align: left; }
.pair-row__ic { display: grid; flex: none; place-items: center; width: 32px; height: 32px; border-radius: 9px; }
.pair-row__ic .i { width: 17px; height: 17px; }
.pair-row__ic.is-blue { background: color-mix(in srgb, var(--accent-text) 13%, transparent); color: var(--accent-text); }
.pair-row__ic.is-rose { background: color-mix(in srgb, var(--k-pink) 13%, transparent); color: var(--pink-text); }
.pair-row__tx { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.pair-row__t { font-size: var(--t-ui); line-height: 1.35; color: var(--ink); }
.pair-row__t b { font-weight: 600; }
.pair-row__clamp { display: -webkit-box; overflow: hidden; -webkit-line-clamp: 1; -webkit-box-orient: vertical; font-size: var(--t-meta); color: var(--ink-2); }
.pair-row__s { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; font-size: var(--t-cap); color: var(--ink-3); }
.pair-row__s .dot { color: var(--ink-3); }
.pair-row__who { display: inline-flex; align-items: center; gap: 2px; }
.pair-row__who .av { width: 16px; height: 16px; font-size: 8px; }
.pair-row__who .i { width: 9px; height: 9px; }
.pair-row > .i { flex: none; width: 14px; height: 14px; color: var(--ink-3); }
.pair-pill { padding: 1px 7px; border-radius: 6px; background: color-mix(in srgb, var(--accent-text) 12%, transparent); font-size: 11px; font-weight: 600; color: var(--accent-text); }

.pair-next { display: flex; align-items: center; gap: 14px; margin-bottom: 10px; padding: 14px 16px; border-radius: 14px; background: var(--screen); }
.pair-cal { display: grid; flex: none; place-items: stretch; width: 52px; overflow: hidden; border-radius: 12px; background: var(--house); text-align: center; }
.pair-cal__m { padding: 3px 0 2px; background: var(--k-pink); font-size: 10px; font-weight: 700; color: #fff; }
.pair-cal__d { padding: 3px 0 5px; font-size: 22px; font-weight: 700; line-height: 1.1; }
.pair-cal__icon { display: grid; place-items: center; height: 52px; color: var(--pink-text); }
.pair-cal__icon .i { width: 22px; height: 22px; fill: currentColor; stroke: none; }
.pair-next__tx { display: flex; flex: 1; flex-direction: column; gap: 1px; min-width: 0; }
.pair-next__k { font-size: var(--t-cap); font-weight: 600; color: var(--pink-text); }
.pair-next__t { font-size: var(--t-body); font-weight: 600; }
.pair-next__dd { flex: none; font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--pink-text); }

.appsheet .anni--row .anni__open { display: flex; align-items: center; gap: 12px; padding: 11px 48px 11px 16px; }
.anni__date { display: flex; flex: none; flex-direction: column; width: 46px; font-size: var(--t-meta); font-weight: 700; font-variant-numeric: tabular-nums; color: var(--ink); }
.anni__date small { font-size: var(--t-cap); font-weight: 500; color: var(--ink-3); }
.anni__tx { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.anni--row .anni__slug { overflow: hidden; font-size: var(--t-cap); white-space: nowrap; text-overflow: ellipsis; color: var(--ink-3); }
.anni--row .anni__acts { top: 0; bottom: 0; display: flex; align-items: center; }
.appsheet .anni + .anni { background-size: calc(100% - 74px) .5px; }

.appsheet .scenelog .mark .i { stroke-width: 2.4; }
.appsheet .scenelog .mark:has(> .i path[d^="M12 19V5"]) .i { color: var(--k-green); }
.appsheet .scenelog .mark:has(> .i path[d^="M12 5v14"]) .i { color: var(--k-red); }
.appsheet .meters__basis > summary > .chev { margin-left: 0; }
.appsheet .scenelog .marks { gap: 5px; }
.appsheet .scenelog .mark { display: inline-flex; align-items: center; gap: 3px; min-height: 22px; padding: 0 8px 0 6px; border-radius: 11px; background: var(--fill); }
.appsheet .psec > .fold--section { overflow: hidden; margin-top: 0; border-radius: 14px; background: var(--screen); }
.appsheet .psec > .fold--section > summary { min-height: 48px; padding: 0 16px; font-size: var(--t-ui); font-weight: 600; color: var(--ink); }
.appsheet .psec > .fold--section > .fold__body { padding: 0 16px 14px; }

/* ===== 작은 확인 (phone): calm, already-saved fragments; prepared choices only ===== */
.row.row--small { display: grid; grid-template-columns: 32px minmax(0, 1fr); column-gap: 12px; align-items: center; }
.row--small > .review-small__mark { grid-row: 1 / span 3; }
.row--small > :not(.review-small__mark) { grid-column: 2; }
.review-small__mark { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px; }
.review-small__mark .i { width: 17px; height: 17px; }
.review-small__mark--dialogue, .review-small__mark--passage { background: color-mix(in srgb, var(--accent-text) 12%, transparent); color: var(--accent-text); }
.review-small__mark--recognition { background: color-mix(in srgb, var(--k-indigo) 14%, transparent); color: var(--k-indigo); }
.review-small__list > .sec { display: flex; justify-content: space-between; }
.review-small__bulk { display: flex; justify-content: flex-end; gap: 0; margin: 4px -12px 0 0; }
.review-small__bulk .btn { min-height: 40px; padding: 0 12px; background: none; font-size: var(--t-meta); font-weight: 600; color: var(--accent-text); }
.review-small__bulk .btn[data-resolution="discard"] { color: var(--k-red); }
.review-small__calm { margin: 6px 4px 0; font-size: var(--t-cap); line-height: 1.5; color: var(--ink-3); }

.review-small .reader__title { margin: 4px 0 6px; }
.review-small__why { margin: 0 0 4px; font-size: var(--t-ui); line-height: 1.55; color: var(--ink-2); }
.review-small > .sec { margin: 18px 4px 6px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }
.review-small__card { display: block; padding: 14px 16px; border-radius: 14px; background: var(--screen); }
.review-small__card + .review-small__card { margin-top: 8px; }
.review-small__speaker { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: var(--t-meta); }
.review-small__speaker .av { width: 24px; height: 24px; font-size: 11px; }
.review-small__quote { display: block; font-size: var(--t-ui); line-height: 1.5; }
.review-small__quote.is-bubble { display: inline-block; max-width: 100%; padding: 9px 13px; border-radius: 18px; border-bottom-left-radius: 6px; background: var(--fill); }
.review-small__source { margin: 6px 0 0; padding-left: 10px; border-left: 2px solid var(--sep); font-size: var(--t-ui); line-height: 1.55; color: var(--ink-2); }
.review-small__missing { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: var(--t-meta); color: var(--ink-3); }
.review-small__missing .i { flex: none; width: 16px; height: 16px; }
.attention .reader > .decide, .review-small__acts { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 22px; }
.decide > .btn, .review-small__acts > .btn { width: auto; height: 36px; min-height: 36px; padding: 0 16px; border-radius: 18px; font-size: var(--t-meta); font-weight: 600; }
.decide > :is(.btn--secondary, .btn--quiet), .review-small__acts > .btn--secondary { background: var(--screen); color: var(--accent-text); }
:is(.decide, .review-small__acts) > .btn--danger { margin-right: auto; background: none; color: var(--k-red); }
.review-small__note { margin: 10px 4px 0; text-align: center; font-size: var(--t-cap); color: var(--ink-3); }

.review-small__choice { border-radius:14px; border-color:transparent; }
.review-small__match { background: color-mix(in srgb, var(--ok) 22%, transparent); color: var(--ink); border-radius: 3px; }
.review-small__unmatched { color: var(--ink-3); }
.review-small__legend { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; font-size: var(--t-meta); color: var(--ink-3); }
.review-small__legend i { display: inline-block; width: 10px; height: 10px; margin-right: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ok) 30%, transparent); }
.review-small__legend .is-missing { background: var(--rule-2); }

/* film-only words inside the shared pair markup */
.pair-row__names, .pair-next__date { display: none; }

.meters__note { margin: 6px 0 4px; text-align: center; font-size: var(--t-cap); color: var(--ink-3); }

/* 기념일 종류 reads like every other form label */
.anniversary-kind > legend.label { padding: 0; margin-bottom: 6px; font-size: var(--t-meta); font-weight: 400; color: var(--ink-3); }

/* 두 사람의 진도: one card like Reminders, round ticks, green when done */
.prog__card { padding: 0 4px 0 16px; border-radius: var(--r); background: var(--screen); }
.prog__cols { padding: 10px 0 0; font-size: var(--t-cap); }
.prog__row { min-height: 56px; border-top: .5px solid var(--sep); }
.prog__t { font-size: var(--t-ui); }
.prog__s { font-size: var(--t-meta); }
.prog__tick { color: #fff; }
.prog__tick > span { width: 24px; height: 24px; border: 1.5px solid var(--ink-3); border-radius: 50%; }
.prog__tick.is-unknown > span { border-color: var(--rule-2); }
.prog__tick[aria-pressed=true] > span { border-color: var(--k-green); background: var(--k-green); }
.prog__tick .i { width: 14px; height: 14px; }
.prog__source { text-decoration: none; color: var(--accent-text); }
.prog__fold { margin: 0 0 0 -16px; padding-left: 16px; border-top: .5px solid var(--sep); }
.prog__fold > summary { min-height: 40px; font: 600 var(--t-meta)/1.2 var(--sans); letter-spacing: 0; color: var(--ink-3); }
.prog__actions { margin-left: -16px; padding: 2px 16px; border-top: .5px solid var(--sep); justify-content: center; }
.prog__actions > .btn { color: var(--accent-text); }
.appsheet .psec.prog > .fold.fold--section { margin-top: 28px; }
.prog__add .form { margin: 4px 0 10px; padding: 14px 16px; border-radius: 12px; background: var(--screen); }
.prog__add .form .form__bar { margin: 14px 0 0; padding: 0; border-top: 0; background: none; }

/* Lineage choice on the lock screen: blue app icon, candidate rows on a frosted inset */
.lock__notes > .msg.lc:not(.msg--warning) > .msg__icon { background: var(--tungsten); color: #fff; }
.lc__list { border: 0; border-radius: 12px; background: rgba(255,255,255,.55); }
:root[data-theme="night"] .lc__list { background: rgba(255,255,255,.08); }
.lc__row { color: inherit; }
.lc__row + .lc__row { border-top: .5px solid var(--sep); }
.lc__row:hover:not(:disabled) { background: rgba(255,255,255,.35); }
.lc__av { border-radius: 8px; color: #fff; background: linear-gradient(hsl(212 58% 64%), hsl(212 50% 48%)); }
.lc__av[data-tone="1"] { background: linear-gradient(hsl(28 70% 62%), hsl(20 60% 48%)); }
.lc__tx small, .lc__chev { color: var(--lock-ink-2, var(--ink-3)); }
.lc__fresh { font-size: var(--t-meta); }

.noti:has([data-action="retry-extraction"]) .noti__bd { display: block; overflow: visible; -webkit-line-clamp: unset; }
.gap-card.noti { display: grid; }
.gap-card .noti__bd { display: block; overflow: visible; -webkit-line-clamp: unset; }
.gap-card .noti__hd b { white-space: normal; overflow: visible; }
.gap-card .noti__acts { width: auto; min-width: 0; }
.gap-card .gap-progress { flex-basis: 100%; }
.gap-open { display: block; padding: 0; border: 0; text-align: left; background: none; color: inherit; font: inherit; cursor: pointer; }

/* 현재 · 복선과 선택 정리 */

.now-chip[data-kind="seed"], .nr[data-kind="seed"] { --kc: var(--k-pink); }
.now-chip[data-kind="seed"] { border-style: none; }
.nr--seed { grid-template-columns: 26px minmax(0, 1fr) auto; column-gap: 12px; padding-left: 14px; }
.nr--seed .seed-ic { width: 26px; height: 26px; place-items: center; padding: 0; border-radius: 50%; color: var(--kc); background: color-mix(in srgb, var(--kc) 14%, transparent); }
.nr--seed .seed-ic .i { width: 15px; height: 15px; stroke-width: 2; }
.nr--seed .nr__kind { color: var(--kc); }
.nr--seed .nr__t { color: var(--ink); font-size: var(--t-ui); }
.nr--seed + .nr--seed { background-size: calc(100% - 52px) .5px; }
.nr--seed.is-closed .seed-ic { color: var(--ink-3); background: var(--fill); opacity: 1; }
.seed-section .who-h { border: 0; }
.seed-h .i { color: var(--k-pink); }
.seed-hint { margin: 4px 4px 8px; }
.seed-hint .i { color: var(--k-pink); }
.now-select { height: 34px; padding: 0 12px; font-size: var(--t-ui); font-weight: 400; color: var(--tungsten); }
.now-select.is-on { font-weight: 600; }
.nr.is-pickable { grid-template-columns: 30px minmax(0, 1fr) auto; padding-left: 10px; }
.nr--seed.is-pickable { grid-template-columns: 30px 26px minmax(0, 1fr) auto; }
.nr.is-pickable .nr__check { padding-top: 6px; }
.nr.is-pickable:has(input:checked) { background-color: var(--screen); }
.now-sel .org-sel__acts { grid-template-columns: 1fr 1fr; }
.now-sel .org-sel__acts .btn--primary { grid-column: auto; }
.now-sel .org-sel__acts .btn:disabled { display: inline-flex; opacity: .4; }
.now-sel .org-sel__acts:not(:has(.btn:not(:disabled))) { display: grid; }
.seed-kind { color: var(--k-pink); }
.seed-acts .btn { flex: 1 1 0; justify-content: center; }

.lr-facts li, .lr-opt { border-top-color: var(--sep); }
.lr-lock { background: var(--screen); }

#memory-rows .row.retry-pick { display: flex; flex-direction: row; gap: var(--s3); }
.retry-pick > .org-check input { width: calc(var(--s5) + var(--s1) / 2); height: calc(var(--s5) + var(--s1) / 2); }
.retry-pick__body .row__title { order: -1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.retry-pick__body .row__sub { display: none; }
.retry-sel { border: 0; }
@media (max-width: 899px) {
  .retry-sel { position: fixed; left: var(--s3); right: var(--s3); bottom: calc(var(--nav-clearance) - var(--s2)); border-radius: var(--s4); background: var(--screen); box-shadow: var(--shadow); }
  .retry-sel .org-sel__acts { flex: none; }
}

/* ==========================================================================
   Phase 2 · Liquid Glass Foundation, 6 Wallpaper Palettes & Component Unification
   ========================================================================== */
:root, :root[data-theme="night"] {
  --r-pill: 999px; --r-ctrl: 12px; --r-card: 16px; --r-glass: 24px;
  --r: var(--r-ctrl);
  --glass-rim: rgba(255,255,255,.22);
  --glass-strong: rgba(34,34,42,.84);
  --wp-accent: #B388FF;
  --lock-wallpaper: radial-gradient(115% 62% at 14% 0%, #5B2444 0%, transparent 60%), radial-gradient(95% 58% at 96% 16%, #1D356E 0%, transparent 58%), radial-gradient(110% 65% at 50% 100%, #37234E 0%, transparent 65%), #090A10;
}
:root[data-theme^="day"], :root[data-theme="day"] {
  --glass-rim: rgba(255,255,255,.92);
  --glass-strong: rgba(255,255,255,.86);
  --wp-accent: #7D52E6;
  --lock-wallpaper: radial-gradient(115% 62% at 14% 0%, #F7C7D8 0%, transparent 60%), radial-gradient(95% 58% at 96% 16%, #C5D7FA 0%, transparent 58%), radial-gradient(110% 65% at 50% 100%, #ECE1F5 0%, transparent 65%), #F1EEF5;
}
:root[data-wallpaper="ocean"] { --lock-wallpaper: radial-gradient(115% 60% at 10% 0%, #0E3E5A 0%, transparent 60%), radial-gradient(100% 60% at 95% 22%, #152B5C 0%, transparent 58%), radial-gradient(110% 65% at 45% 100%, #103A44 0%, transparent 65%), #070C14; --wp-accent: #40C8E0; }
:root[data-theme^="day"][data-wallpaper="ocean"] { --lock-wallpaper: radial-gradient(115% 60% at 10% 0%, #B8E5F8 0%, transparent 60%), radial-gradient(100% 60% at 95% 22%, #C4D6FA 0%, transparent 58%), radial-gradient(110% 65% at 45% 100%, #D9F0EE 0%, transparent 65%), #ECF3F8; --wp-accent: #0066D6; }
:root[data-wallpaper="sage"] { --lock-wallpaper: radial-gradient(115% 62% at 12% 0%, #1D4130 0%, transparent 62%), radial-gradient(100% 58% at 95% 18%, #3A3925 0%, transparent 58%), radial-gradient(110% 65% at 50% 100%, #17332A 0%, transparent 65%), #0A0E0C; --wp-accent: #52C488; }
:root[data-theme^="day"][data-wallpaper="sage"] { --lock-wallpaper: radial-gradient(115% 62% at 12% 0%, #CDE3D0 0%, transparent 62%), radial-gradient(100% 58% at 95% 18%, #E9E6D2 0%, transparent 58%), radial-gradient(110% 65% at 50% 100%, #D9E8DE 0%, transparent 65%), #EFF2EE; --wp-accent: #247849; }
:root[data-wallpaper="sunset"] { --lock-wallpaper: radial-gradient(115% 62% at 14% 0%, #5F2B24 0%, transparent 60%), radial-gradient(100% 58% at 96% 18%, #4F1F3E 0%, transparent 58%), radial-gradient(110% 65% at 50% 100%, #442C18 0%, transparent 65%), #0F0A0A; --wp-accent: #FF9F68; }
:root[data-theme^="day"][data-wallpaper="sunset"] { --lock-wallpaper: radial-gradient(115% 62% at 14% 0%, #FBD1B7 0%, transparent 60%), radial-gradient(100% 58% at 96% 18%, #F4C3D4 0%, transparent 58%), radial-gradient(110% 65% at 50% 100%, #F8E5C8 0%, transparent 65%), #F6EFEA; --wp-accent: #C94D36; }
:root[data-wallpaper="cinema"] { --lock-wallpaper: radial-gradient(115% 58% at 18% 0%, #4A331B 0%, transparent 56%), radial-gradient(95% 55% at 90% 24%, #3B1722 0%, transparent 56%), linear-gradient(180deg, #100F12, #070708); --wp-accent: #DBA35A; }
:root[data-theme^="day"][data-wallpaper="cinema"] { --lock-wallpaper: radial-gradient(115% 62% at 15% 0%, #ECD5C9 0%, transparent 58%), radial-gradient(100% 58% at 92% 20%, #E7DDD0 0%, transparent 58%), linear-gradient(180deg, #F4EFEA, #EAE4DC); --wp-accent: #9E1F3A; }
:root[data-wallpaper="mono"] { --lock-wallpaper: radial-gradient(115% 60% at 20% 0%, #272930 0%, transparent 60%), radial-gradient(100% 60% at 90% 25%, #1A1C22 0%, transparent 60%), linear-gradient(180deg, #0E0F12, #070709); --wp-accent: #A0A5B1; }
:root[data-theme^="day"][data-wallpaper="mono"] { --lock-wallpaper: radial-gradient(115% 60% at 20% 0%, #FFFFFF 0%, transparent 60%), radial-gradient(100% 60% at 90% 25%, #DFE2EA 0%, transparent 60%), linear-gradient(180deg, #F3F4F7, #E7E9EF); --wp-accent: #4E535F; }

/* Settings -> 화면 -> 홈 배경 색감 swatch picker */
.film .settingspage :is(.setting-group > .form__row, .setting-group) > .field.field--wallpaper { grid-template-columns: minmax(0, 1fr); }
.film .settingspage :is(.setting-group > .form__row, .setting-group) > .field.field--wallpaper > .label { grid-row: 1; grid-column: 1 / -1; padding: 12px 16px 4px; font-size: var(--t-body); font-weight: 400; color: var(--ink); }
.wp-picker { grid-row: 2; grid-column: 1 / -1; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; padding: 6px 14px 14px; }
.wp-opt { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; min-width: 0; }
.wp-opt input { position: absolute; opacity: 0; pointer-events: none; }
.wp-swatch { width: 34px; height: 34px; border-radius: 50%; border: 2px solid transparent; box-shadow: inset 0 0 0 .5px rgba(0,0,0,.14); transition: transform var(--fast) var(--ease), box-shadow var(--fast) var(--ease); }
.wp-opt input:checked + .wp-swatch { border-color: var(--tungsten); box-shadow: 0 0 0 2px var(--screen), 0 0 0 4px var(--tungsten); transform: scale(1.06); }
.wp-opt input:focus-visible + .wp-swatch { outline: 2px solid var(--focus); outline-offset: 4px; }
.wp-name { font-size: var(--t-cap); font-weight: 500; color: var(--ink-3); white-space: nowrap; }
.wp-opt input:checked ~ .wp-name { color: var(--accent-text); font-weight: 600; }
.wp-swatch--bloom  { background: linear-gradient(135deg, #F6C2D4, #B8CDF8); }
.wp-swatch--ocean  { background: linear-gradient(135deg, #9DD7F5, #6DA6E8); }
.wp-swatch--sage   { background: linear-gradient(135deg, #C6DEC8, #E8E5D2); }
.wp-swatch--sunset { background: linear-gradient(135deg, #F8C4A0, #E89BB5); }
.wp-swatch--cinema { background: linear-gradient(135deg, #DBA35A, #7B2239); }
.wp-swatch--mono   { background: linear-gradient(135deg, #E4E6EC, #8E93A0); }

/* Liquid Glass Topbar: sticky top:0 scrim (zero text peeking above!) + floating glass control island */
.topbar:has(> .bar__island) {
  position: sticky; top: 0; z-index: 25;
  display: flex; align-items: center; justify-content: space-between; flex-wrap: nowrap; gap: 8px;
  height: auto; min-height: 54px; margin: 0; padding: 10px 14px 8px;
  border: 0; border-radius: 0;
  background: linear-gradient(var(--house) 0%, color-mix(in srgb, var(--house) 97%, transparent) 84%, transparent 100%);
  box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none;
}
.app:has(.lock) .topbar:has(> .bar__island),
.app:has(.series) .topbar:has(> .bar__island) {
  --bar-shade: rgba(0,0,0,.04);
  background: linear-gradient(var(--bar-shade), transparent);
}
:root[data-theme="night"] .app:has(.lock) .topbar:has(> .bar__island),
:root[data-theme="night"] .app:has(.series) .topbar:has(> .bar__island) {
  --bar-shade: rgba(0,0,0,.32);
}
.topbar:has(> .bar__island) .bar__island {
  display: inline-flex; align-items: center; gap: 4px; flex: none; margin-left: auto; white-space: nowrap;
  height: 38px; padding: 0 5px 0 9px; border-radius: var(--r-pill);
  background: var(--glass);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 6px 18px -8px rgba(0,0,0,.22);
  -webkit-backdrop-filter: blur(26px) saturate(2); backdrop-filter: blur(26px) saturate(2);
  transform: translateZ(0);
}
.topbar:has(> .bar__island) .bar__island .seg { background: color-mix(in srgb, var(--ink) 7%, transparent); border-radius: var(--r-pill); padding: 2px; }
.topbar:has(> .bar__island) .bar__island .seg button { min-height: 28px; padding: 0 9px; border-radius: var(--r-pill); font-size: var(--t-meta); }
.topbar:has(> .bar__island) .bar__island .iconbtn { width: 30px; height: 30px; min-width: 30px; min-height: 30px; }
.topbar:has(> .bar__island) .bar__state { padding-right: 2px; }
.topbar:has(> .bar__island) .where {
  display: inline-flex; align-items: center; flex: 0 1 auto; min-width: 0; overflow: hidden; white-space: nowrap;
  height: 38px; max-width: min(44vw, 340px); padding: 0 14px; border-radius: var(--r-pill);
  background: var(--glass);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 6px 18px -8px rgba(0,0,0,.18);
  -webkit-backdrop-filter: blur(26px) saturate(2); backdrop-filter: blur(26px) saturate(2);
}
.topbar:has(> .bar__island) .where button,
.topbar:has(> .bar__island) .where .sep { flex: none; }
.topbar:has(> .bar__island) .where b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
/* Eliminate duplicate titles: hide single-level tab crumb on mobile top-level & desktop non-detail screens */
.film:not(:has(.page > .is-detail)) .topbar:has(> .bar__island) .where:not(:has(.sep)) { visibility: hidden; opacity: 0; pointer-events: none; animation: none; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none; }
@media (max-width: 899px) {
  .film:not(:has(.page > .is-detail)) .topbar:has(> .bar__island) .where { visibility: hidden; opacity: 0; pointer-events: none; animation: none; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none; }
  .film:has(.page > .is-detail) .topbar:has(> .bar__island) .where { visibility: visible; opacity: 1; max-width: calc(100vw - 232px); padding: 0 11px; font-size: var(--t-meta); }
  .film:has(.page > .is-detail) .topbar:has(> .bar__island) .where b { font-size: var(--t-ui); }
  .topbar.screen-bar:not(:has(> .bar__island)) { top: 0; margin: 0; border-radius: 0; }
}
@media (min-width: 900px) {
  .topbar:has(> .bar__island) { padding: 12px 24px 8px; }
  /* The home bar starts after the sidebar. Fade its shadow out before that edge. */
  .app:has(.lock) .topbar:has(> .bar__island) {
    background: radial-gradient(90% 100% at right top, var(--bar-shade), transparent);
  }
  .film:has(.split .reader) .topbar:has(> .bar__island) .where { visibility: visible; opacity: 1; pointer-events: auto; }
}

/* Liquid Glass Floating Bottom Tab Bar & Desktop Sidebar */
@media (max-width: 899px) {
  .app { --nav-clearance: calc(96px + env(safe-area-inset-bottom)); }
  .main { padding: 6px 16px calc(var(--nav-clearance) + 12px); }
  .nav {
    left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom));
    height: 58px; padding: 4px; border-radius: var(--r-pill);
    box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 14px 32px -10px rgba(0,0,0,.28);
    -webkit-backdrop-filter: blur(28px) saturate(2); backdrop-filter: blur(28px) saturate(2);
  }
  .nav > button { height: 48px; border-radius: var(--r-pill); font-size: 10.5px; font-weight: 500; gap: 2px; color: var(--ink-2); }
  .nav > button .i { width: 20px; height: 20px; stroke-width: 1.75; }
  .nav > button[aria-current="page"] {
    color: var(--tungsten); font-weight: 650;
    background: color-mix(in srgb, var(--tungsten) 13%, var(--glass-strong));
    box-shadow: inset 0 .5px 0 var(--glass-rim), 0 2px 8px -3px rgba(0,0,0,.14);
  }
  /* Floating Liquid Glass Settings Save Capsule (zero cards peeking beneath!) */
  .main .form__bar.settings-bar {
    position: fixed; left: 14px; right: 14px; bottom: calc(80px + env(safe-area-inset-bottom)); z-index: 19;
    margin: 0; padding: 8px 8px 8px 16px; border: 0; border-radius: var(--r-glass);
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    background: var(--glass-strong);
    box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 12px 28px -10px rgba(0,0,0,.28);
    -webkit-backdrop-filter: blur(28px) saturate(2); backdrop-filter: blur(28px) saturate(2);
  }
  .main .form__bar.settings-bar:not(:has([data-scope-count]:not([hidden]))) { left: auto; width: fit-content; padding: 6px; border-radius: var(--r-pill); }
  .main .form__bar.settings-bar > .btn--primary { margin-left: auto; border-radius: var(--r-pill); padding-inline: 18px; }
  .settingspage.is-open .settings-panel { padding-bottom: 72px; }
  .film:has(.settingspage.is-open)::after { height: calc(146px + env(safe-area-inset-bottom)); }
  /* Back button matches Liquid Glass island */
  .back {
    height: 36px; border-radius: var(--r-pill);
    box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 6px 18px -8px rgba(0,0,0,.2);
    -webkit-backdrop-filter: blur(24px) saturate(1.9); backdrop-filter: blur(24px) saturate(1.9);
  }
  /* Keep sticky headers aligned cleanly under sticky topbar without gap */
  .now-bar { top: 54px; }
  .film .settingspage .scope-header { top: 48px; padding-top: 10px; }
}
@media (min-width: 900px) {
  .nav {
    border-radius: var(--r-glass);
    box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), var(--glass-shade);
  }
  .film .settingspage .scope-header { top: 58px; }
  .main .form__bar.settings-bar {
    padding: 12px 16px; margin-top: 16px; border-top: 0; border-radius: var(--r-card);
    background: var(--glass-strong);
    box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 8px 22px -12px rgba(0,0,0,.2);
    -webkit-backdrop-filter: blur(22px) saturate(1.8); backdrop-filter: blur(22px) saturate(1.8);
  }
  .main .form__bar.settings-bar > .btn--primary { margin-left: auto; border-radius: var(--r-pill); padding-inline: 20px; }
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .topbar:has(> .bar__island) .bar__island, .topbar:has(> .bar__island) .where, .main .form__bar.settings-bar { background: var(--screen); }
}
@media (prefers-reduced-transparency: reduce) {
  .topbar:has(> .bar__island) .bar__island, .topbar:has(> .bar__island) .where, .main .form__bar.settings-bar { background: var(--screen); -webkit-backdrop-filter: none; backdrop-filter: none; }
}

/* Unified 4-Radius, 2-Heading & Button Consistency System */
.btn { border-radius: var(--r-ctrl); font-weight: 600; }
:is(.decide, .review-small__acts, .noti__acts, .msg__acts, .org-sel__acts, .who--due .st-row__acts) > .btn,
#memory-line-form .btn--primary { border-radius: var(--r-pill); }
:is(.row, .pairrow, .entry, .scene, .acquaintance):not(:is(.row, .pairrow, .entry, .scene, .acquaintance) + *),
.nr:not(.nr + .nr), .st-row:not(.st-row + .st-row), .chats > .chat:not(.chat + .chat) { border-top-left-radius: var(--r-card); border-top-right-radius: var(--r-card); }
:is(.row, .pairrow, .entry, .scene, .acquaintance):not(:has(+ :is(.row, .pairrow, .entry, .scene, .acquaintance))),
.nr:not(:has(+ .nr)), .st-row:not(:has(+ .st-row)), .chats > .chat:not(:has(+ .chat)) { border-bottom-left-radius: var(--r-card); border-bottom-right-radius: var(--r-card); }
.frame, .notice, .packet, .memory-card, .settings-nav, .pfields, .stack, .pair-card, .pair-next, .ph-totals, .ph-card, .chats > .fam, .dialog, .menu__list, .settings-injection, .acq-list, .pairsheet .povs, .pairsheet .reel, .prog__card, .review-small__card, .organization .tl-rows, .organization .org-mem, .organization .rdiff__list, .world-confirm__card, .anniversary-new, .sent-list, .sent-off, .sent .sent-mix, .sent-raw > summary { border-radius: var(--r-card); }
.fold > summary { border-radius: var(--r-card); }
.fold[open] > summary { border-radius: var(--r-card) var(--r-card) 0 0; }
.fold.fold--more > summary { border-radius: 0 0 var(--r-card) var(--r-card); }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.field:not([hidden]) ~ .field)::before,
.film .settingspage .scope-row:first-of-type { border-top-left-radius: var(--r-card); border-top-right-radius: var(--r-card); }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(:has(~ .field:not([hidden])))::before,
.film .settingspage .scope-row:last-child { border-bottom-left-radius: var(--r-card); border-bottom-right-radius: var(--r-card); }
.film .settingspage .scope-row:only-of-type { border-radius: var(--r-card); }

/* Tier 1 (quiet group labels) vs Tier 2 (story & sheet major section headings) */
:is(h2, h3).sec, .day, .who-h, .film .settingspage .setting-group > h3, .ph-day > .sec, .chats > .chats__bot, .subhead, .organization .org-h {
  font-size: var(--t-meta); font-weight: 500; color: var(--ink-3); letter-spacing: 0;
}
.appsheet .psec > :is(h2, h3).sec,
.appsheet .psec > .sec-head > .sec,
.series .actsec > .sec,
.film .settingspage h3.model-section-title,
.film .settingspage .setting-group > h3.model-section-title {
  font-size: 1.125rem; font-weight: 700; letter-spacing: -.015em; color: var(--ink);
}

/* Bug fix: never split participant avatar and name across lines */
.participants { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.participant { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.participants .name, .participants .name.is-cjk { margin-right: 0; }

/* Bug fix: keep left initial readable in overlapping pair avatars */
.contact-row__avs .av:first-child, .names .av:first-child { padding-right: 3px; }
.contact-row__avs .av + .av, .names .av + .av { margin-left: -7px; box-shadow: 0 0 0 2.5px var(--row-fill, var(--screen)); }
.contact-row + .contact-row { background-size: calc(100% - 62px) .5px; }
.relationship-row + .relationship-row { background-size: calc(100% - 80px) .5px; }

/* Story (줄거리) · clean duplicate override removed; unified in Story section above */
.series .actsec__head > .sec { font-size: 1.125rem; font-weight: 700; letter-spacing: -.015em; color: var(--ink); }

/* ==========================================================================
   Phase 3 · Home Lock Screen, Daily Memory, Activity Status, People & Now Tabs
   ========================================================================== */
/* Home Lock Screen Hero: story date + unified 3-col Liquid Glass stats dock */
.lock__date { letter-spacing: -.045em; font-weight: 750; }
.lock__widgets {
  gap: 0; width: calc(100% - 4px); margin: 20px auto 0; border-radius: var(--r-glass); overflow: hidden;
  background: var(--lock-glass);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--lock-edge), 0 14px 30px -16px rgba(0,0,0,.24);
}
.lock__widgets:has(> .lw:nth-child(2):last-child) { max-width: 300px; }
@container lock-home (min-width: 900px) {
  .lock__widgets { max-width: 420px; margin: 26px auto 0; }
  .lock__widgets:has(> .lw:nth-child(2):last-child) { max-width: 300px; }
}
.lock__widgets .lw {
  background: transparent; box-shadow: none; border-radius: 0; -webkit-backdrop-filter: none; backdrop-filter: none;
  padding: 13px 6px 14px; gap: 3px;
}
.lock__widgets .lw + .lw { border-left: .5px solid color-mix(in srgb, var(--lock-ink) 12%, transparent); }
.lock__widgets button.lw:hover { box-shadow: none; background: color-mix(in srgb, var(--lock-ink) 6%, transparent); }
.lock__widgets .lw--due b { color: var(--k-orange); }

/* Unified translucent glass surface across Home cards, notifications & widgets (no nested backdrop-filter over wallpaper) */
.noti, .wg, .lock__notes > .msg, .lock__notes > .notice {
  border-radius: var(--r-glass);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--lock-edge), 0 12px 28px -18px rgba(0,0,0,.22);
}

/* Editorial Liquid Glass 오늘의 추억 (calmer accent pill, crisp solid ink, hairline footer) */
.daily-memory--phone .daily-memory__heading { display: flex; align-items: center; justify-content: space-between; margin: 0 4px 8px; }
.daily-memory--phone .daily-memory__heading h2 { font-size: 1.0625rem; font-weight: 700; letter-spacing: -.015em; }
.daily-memory--phone .daily-memory__heading .btn {
  height: 30px; min-height: 30px; padding: 0 12px; border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--lock-glass) 86%, transparent);
  box-shadow: inset 0 .5px 0 var(--glass-rim), inset 0 0 0 .5px var(--lock-edge);
  color: var(--lock-ink); font-size: var(--t-meta); font-weight: 600;
}
.daily-memory--phone .daily-memory__card {
  padding: 18px 20px 15px; border-radius: var(--r-glass);
  background: linear-gradient(155deg, color-mix(in srgb, var(--wp-accent) 14%, var(--lock-glass)), var(--lock-glass));
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--lock-edge), 0 16px 34px -18px rgba(0,0,0,.28);
}
.daily-memory--phone .daily-memory__reason:not([data-holiday]) {
  padding: 4px 11px; border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--wp-accent) 16%, transparent);
  color: var(--wp-accent); font-size: var(--t-cap); font-weight: 650;
}
.daily-memory--phone .daily-memory__body { padding: 14px 0 12px; }
.daily-memory--phone .daily-memory__body blockquote {
  background: none; -webkit-background-clip: border-box; background-clip: border-box; -webkit-text-fill-color: currentColor;
  color: var(--lock-ink); font-size: 1.25rem; font-weight: 700; line-height: 1.48; letter-spacing: -.015em;
}
.daily-memory--phone .daily-memory__speaker { margin-top: 8px; font-weight: 500; }
.daily-memory--phone .daily-memory__foot {
  margin-top: 2px; padding-top: 10px;
  border-top: .5px solid color-mix(in srgb, var(--lock-ink) 10%, transparent);
}

/* Home Activity Widget · 처리 상태 & unified 4-tile metric grid */
.wg__h { margin: 2px 0 8px; color: var(--lock-ink-2); }
.wg__processing > summary { min-height: 40px; padding-block: 4px 2px; }
.wg__status { display: flex; align-items: center; gap: 8px; }
.wg-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: var(--r-pill);
  font-size: var(--t-meta); font-weight: 650; line-height: 1.2;
  background: color-mix(in srgb, var(--k-green) 16%, transparent); color: var(--ok);
}
.wg__status > span.wg-pill:first-child { flex: none; width: fit-content; }
.wg__avs .av:first-child, .person__mine-avs .av:first-child { padding-right: 3px; }
.wg__avs .av + .av, .person__mine-avs .av + .av { margin-left: -6px; }
.wg-pill > i { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.wg-pill--run { background: color-mix(in srgb, var(--tungsten) 16%, transparent); color: var(--accent-text); }
.wg-pill--wait { background: color-mix(in srgb, var(--k-orange) 18%, transparent); color: #B25E00; }
:root[data-theme="night"] .wg-pill--wait { color: var(--k-orange); }
.wg-pill--bad { background: var(--cut-dim); color: var(--cut); }
.wg-turns { margin-left: auto; font-size: var(--t-ui); font-weight: 650; font-variant-numeric: tabular-nums; color: var(--lock-ink); }
.wg__status .chev { margin-left: 2px; color: var(--lock-ink-2); }
.wg-prog { display: block; margin-top: 10px; }
.wg-prog__track {
  position: relative; display: block; height: 6px; border-radius: var(--r-pill); overflow: hidden;
  background: color-mix(in srgb, var(--lock-ink) 12%, transparent);
}
.wg-prog__total, .wg-prog__ready {
  position: absolute; top: 0; bottom: 0; left: 0; width: var(--v, 0%); border-radius: var(--r-pill);
}
.wg-prog__total { background: color-mix(in srgb, var(--k-orange) 62%, var(--tungsten) 25%); }
.wg-prog__ready { background: var(--tungsten); }
.wg-prog__meta {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-top: 6px; font-size: var(--t-cap); color: var(--lock-ink-2); font-variant-numeric: tabular-nums;
}
.wg__processing > .fold__body { margin-top: 12px; padding: 12px 0 2px; border-top: .5px solid color-mix(in srgb, var(--lock-ink) 12%, transparent); }
.wg-issue { margin: 0 0 10px; font-size: var(--t-meta); color: var(--lock-ink); }
.wg-tiles, .wg--sent .sent-mix {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px;
  margin: 0 0 10px; padding: 0; border: 0; background: none;
}
.wg--sent .sent-mix:has(> div:nth-child(5)) { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.wg-tiles > div, .wg--sent .sent-mix > div {
  display: grid; justify-items: center; gap: 2px; min-width: 0;
  padding: 9px 4px; border-radius: var(--r-ctrl);
  background: color-mix(in srgb, var(--lock-ink) 6%, transparent);
  box-shadow: none; border-left: 0;
}
.wg--sent .sent-mix > div + div { box-shadow: none; }
.wg-tiles b, .wg--sent .sent-mix b { font-size: 1.0625rem; font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums; color: var(--lock-ink); }
.wg-tiles small, .wg--sent .sent-mix small { font-size: 11px; color: var(--lock-ink-2); }
.wg-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.wg-chip {
  display: inline-flex; align-items: center; gap: 5px; max-width: 100%;
  padding: 4px 10px; border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--lock-ink) 6%, transparent);
  font-size: var(--t-cap); color: var(--lock-ink-2);
}
.wg-chip > i { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--k-green); }
.wg-chip--wait > i { background: var(--k-orange); }
.wg-chip--bad > i { background: var(--cut); }
.wg-chip--bad { color: var(--cut); background: var(--cut-dim); }
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .lock__widgets { background: var(--screen); }
}
@media (prefers-reduced-transparency: reduce) {
  .lock__widgets { background: var(--screen); -webkit-backdrop-filter: none; backdrop-filter: none; }
}

/* People & Pair Sheet Polish: clamp long aliases & top-align promise row icons */
.person__aka {
  max-width: 320px; margin: 4px auto 0;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  font-size: var(--t-meta); color: var(--ink-3);
}
.appsheet .pair-row { align-items: flex-start; }
.appsheet .pair-row__ic { margin-top: 2px; }
.appsheet .pair-row > .i { margin-top: 7px; }

/* Now Tab · Mobile 2-row compact toolbar so all Reminders filter chips breathe edge-to-edge */
@media (max-width: 899px) {
  .now-bar {
    display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 8px 10px;
    top: 52px; padding: 6px 16px 8px;
  }
  .now-bar > .now-mode { grid-row: 1; grid-column: 1; width: auto; max-width: 100%; overflow: visible; }
  .now-bar > .now-mode button { flex: 0 0 auto; min-width: 0; padding-inline: 11px; }
  .now-bar > .now-bar__end { grid-row: 1; grid-column: 2; justify-self: end; display: inline-flex; align-items: center; gap: 2px; }
  .now-bar > .now-chips {
    grid-row: 2; grid-column: 1 / -1;
    margin-inline: -16px; padding: 2px 28px 2px 16px;
    -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 26px), transparent);
    mask-image: linear-gradient(90deg, #000 calc(100% - 26px), transparent);
  }
}

/* ==========================================================================
   Phase 4 · Memory Organization, Management Hierarchy & Liquid Glass Overlays
   ========================================================================== */
/* Memory Organization · Hide empty selection dock; float Liquid Glass dock only when ranges selected */
.organization .org-sel.is-empty { display: none; }
.organization .org-sel {
  border-radius: var(--r-glass);
  background: var(--glass-strong);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 14px 32px -12px rgba(0,0,0,.28);
  -webkit-backdrop-filter: blur(26px) saturate(2); backdrop-filter: blur(26px) saturate(2);
}
.organization .org-sel__acts .btn { border-radius: var(--r-pill); }
.organization .org-find { gap: 8px; }
.organization .org-find__field { border-radius: var(--r-ctrl); background: var(--fill); border: 0; }
.organization .org-h .n { font-weight: 500; color: var(--ink-3); }
.organization .org-work .org-h .n { font-weight: 600; color: var(--k-red); }
.organization .org-h-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 24px 4px 7px; }
.organization .org-h-row > .org-h { margin: 0; }
.organization .org-h-row > .btn { height: 28px; min-height: 28px; padding: 0 10px; border-radius: var(--r-pill); font-size: var(--t-meta); }
/* Inline 2-line raw message preview cards so users can compare sources with memories at a glance */
.org-sources { display: grid; gap: 8px; }
.org-sources > details.fold { margin-top: 0; border-radius: var(--r-card); overflow: hidden; background: var(--screen); }
.org-sources > details.fold > summary {
  display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 12px 16px; min-height: 44px; background: transparent; border-radius: 0;
}
.org-src__top { display: flex; align-items: center; gap: 8px; width: 100%; }
.org-role {
  display: inline-flex; align-items: center; padding: 2px 9px; border-radius: var(--r-pill);
  font-size: var(--t-cap); font-weight: 650; line-height: 1.3;
  background: var(--fill); color: var(--ink-2);
}
.org-role--user { background: color-mix(in srgb, var(--tungsten) 14%, transparent); color: var(--accent-text); }
.org-role--char { background: color-mix(in srgb, var(--k-pink) 14%, transparent); color: var(--pink-text); }
.org-src__no { font-size: var(--t-meta); font-weight: 600; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.org-sources > details.fold > summary .org-src__top .chev { margin-left: auto; color: var(--ink-3); transition: transform var(--fast) var(--ease); }
.org-sources > details[open] .org-src__top .chev { transform: rotate(90deg); }
.org-src__pv {
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  font-size: var(--t-ui); font-weight: 400; line-height: 1.48; color: var(--ink-2); overflow-wrap: anywhere;
}
.org-sources > details[open] .org-src__pv { display: none; }
.org-sources > details.fold > .rec { margin: 0; padding: 0 16px 14px; font-size: var(--t-ui); line-height: 1.62; color: var(--ink); white-space: pre-line; overflow-wrap: anywhere; }
.organization .org-detail__action { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 4px; }
.organization .org-detail__action .btn { border-radius: var(--r-pill); }

/* Management · Processing: separate level-2 scope toggle from level-1 segmented bar */
.ph-scope {
  display: inline-flex; grid-template-columns: none; width: auto; gap: 6px; padding: 0; margin: 2px 0 10px;
  border-radius: 0; background: none;
}
.ph-scope button {
  flex: none; width: auto; white-space: nowrap;
  height: 32px; min-height: 32px; padding: 0 14px; border-radius: var(--r-pill);
  background: var(--screen); color: var(--ink-2); font-size: var(--t-meta); font-weight: 600;
  box-shadow: inset 0 0 0 .5px var(--sep);
}
.ph-scope button[aria-pressed="true"],
:root[data-theme="night"] .ph-scope button[aria-pressed="true"] {
  background: var(--tungsten); color: #fff; box-shadow: none;
}
.ph-scope button[aria-pressed="true"]:hover { color: #fff; }
.ph-totals {
  margin-top: 4px; padding: 12px; gap: 8px; border-radius: var(--r-card);
}
.ph-totals > div { padding: 8px 6px; border-radius: var(--r-ctrl); background: var(--house); text-align: center; }
.ph-totals > div > span { font-size: var(--t-cap); color: var(--ink-3); }
.ph-totals b { font-size: 1.1875rem; font-weight: 700; font-variant-numeric: tabular-nums; }

/* Liquid Glass Overlays · Context Menus & Dialogs */
.menu__list {
  border-radius: var(--r-card);
  background: var(--glass-strong);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), var(--shadow);
  -webkit-backdrop-filter: blur(26px) saturate(2); backdrop-filter: blur(26px) saturate(2);
}
.dialog {
  border-radius: var(--r-glass);
  background: var(--glass-strong);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), var(--shadow);
  -webkit-backdrop-filter: blur(28px) saturate(2); backdrop-filter: blur(28px) saturate(2);
}
@media (max-width: 899px) {
  .main .menu[open] > .menu__pop {
    border-radius: var(--r-glass);
    background: var(--glass-strong);
    -webkit-backdrop-filter: blur(28px) saturate(2); backdrop-filter: blur(28px) saturate(2);
  }
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .organization .org-sel, .menu__list, .dialog, .main .menu[open] > .menu__pop { background: var(--screen); }
}
@media (prefers-reduced-transparency: reduce) {
  .organization .org-sel, .menu__list, .dialog, .main .menu[open] > .menu__pop { background: var(--screen); -webkit-backdrop-filter: none; backdrop-filter: none; }
}

/* ==========================================================================
   Management Omakase Polish · Settings, Reviews, Operations, Data & Server
   ========================================================================== */
/* Fix specificity bug where .field:not(.scope-row)::before (1/3) split footnotes out of grouped cards */
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row)::before {
  grid-row: 1 / -1;
  border-radius: 0;
  background-image: none;
}
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row > .field:not(.scope-row):not([hidden]) ~ .field:not(.scope-row)::before {
  background-image: linear-gradient(var(--sep), var(--sep));
  background-size: calc(100% - 16px) .5px;
  background-position: right top;
  background-repeat: no-repeat;
}
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row):not(.field:not([hidden]) ~ .field)::before {
  border-top-left-radius: var(--r-card); border-top-right-radius: var(--r-card);
}
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row):not(:has(~ .field:not([hidden])))::before {
  border-bottom-left-radius: var(--r-card); border-bottom-right-radius: var(--r-card);
}
.film .settingspage .settings-advanced[open] > .form__row > .field:not(.scope-row):not(.field:not([hidden]) ~ .field)::before {
  border-top-left-radius: 0; border-top-right-radius: 0;
  background-image: linear-gradient(var(--sep), var(--sep));
  background-size: calc(100% - 16px) .5px;
  background-position: right top;
  background-repeat: no-repeat;
}
/* Never let scroll-driven '관리' crumb pop up on Settings sub-screens */
.film:has(.settingspage.is-open) .topbar:has(> .bar__island) .where { display: none; }
/* Desktop: compact floating pill save capsule when scope-count is hidden (Display / Model / Server) */
@media (min-width: 900px) {
  .main .form__bar.settings-bar:not(:has([data-scope-count]:not([hidden]))) {
    width: fit-content; margin-left: auto; padding: 6px; border-radius: var(--r-pill);
  }
}
@media (max-width: 899px) {
  .film:has(.settingspage.is-open)::after {
    height: calc(156px + env(safe-area-inset-bottom));
    background: linear-gradient(color-mix(in srgb, var(--house) 0%, transparent) 0%, var(--house) 56%);
  }
}

/* Settings -> Model: quick-jump navigation pills & clean scroll-margin */
.model-jump {
  display: flex; flex-wrap: nowrap; gap: 6px; overflow-x: auto; scrollbar-width: none;
  margin: 10px 0 4px; padding: 2px 0;
}
.model-jump::-webkit-scrollbar { display: none; }
.model-jump button {
  flex: none; height: 32px; padding: 0 13px; border: 0; border-radius: var(--r-pill);
  background: var(--screen); color: var(--ink-2); font-size: var(--t-meta); font-weight: 600;
  box-shadow: inset 0 0 0 .5px var(--sep); cursor: pointer; white-space: nowrap;
  transition: background-color var(--fast) var(--ease), color var(--fast) var(--ease);
}
.model-jump button:hover { background: var(--tungsten-dim); color: var(--accent-text); box-shadow: none; }
[data-model-anchor], [data-mcp-selector] { scroll-margin-top: 72px; }
.film .settingspage .model-jump + h3.model-section-title { margin-top: 16px; }

/* Reviews (상태): inset kv card, breathing fold padding & edge-to-edge mobile filters */
.attention .reader > dl.kv {
  margin: 14px 0 12px; padding: 4px 16px; border-radius: var(--r-card); background: var(--screen);
  display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0;
}
.attention .reader > dl.kv > :is(dt, dd) {
  padding: 10px 0; font-size: var(--t-ui); border-top: .5px solid var(--sep);
}
.attention .reader > dl.kv > dt:first-of-type,
.attention .reader > dl.kv > dt:first-of-type + dd { border-top: 0; }
.attention .reader > dl.kv > dt { padding-right: 12px; color: var(--ink-3); font-weight: 400; font-size: var(--t-meta); align-self: center; }
.attention .reader > dl.kv > dd { padding-left: 12px; color: var(--ink); font-weight: 500; text-align: right; }
.attention .reader > .fold > summary { padding: 11px 16px; line-height: 1.42; }
@media (max-width: 899px) {
  .attention .filters {
    margin-inline: -16px; padding: 2px 28px 2px 16px;
    -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 26px), transparent);
    mask-image: linear-gradient(90deg, #000 calc(100% - 26px), transparent);
  }
}

/* Operations (처리): unified status + control card */
.operations .opstate {
  display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px;
  margin: 4px 0 14px; padding: 14px 16px; border-radius: var(--r-card); background: var(--screen);
}
.opstate__head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.opstate__head .n { font-size: var(--t-meta); color: var(--ink-3); font-variant-numeric: tabular-nums; }
.operations .opstate > .sub { grid-column: auto; margin: 0; font-size: var(--t-meta); color: var(--ink-2); }
.opstate__acts {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  margin-top: 4px; padding-top: 10px; border-top: .5px solid var(--sep);
}
.opstate__acts > .btn { border-radius: var(--r-pill); }
.opstate__acts > .menu { margin-left: auto; }
.ph-totals > p, .ph-totals > .ph-note { margin: 2px 2px 0; font-size: var(--t-cap); color: var(--ink-3); }

/* Data (데이터) & Server (서버): crisper current chat tint, bolder bot headers, circular status badge */
.chats > .chats__bot { font-weight: 650; color: var(--ink-2); }
.chats > .chats__bot .n { margin-left: 4px; font-weight: 400; color: var(--ink-3); }
.chat.is-current {
  background: color-mix(in srgb, var(--tungsten) 8%, var(--screen));
  box-shadow: inset 3px 0 0 var(--tungsten);
}
.settings-connection {
  padding: 14px 16px; border-radius: var(--r-card); gap: 12px;
}
.settings-connection__mark {
  display: grid; place-items: center; flex: none; width: 34px; height: 34px; border-radius: 50%;
  background: var(--fill);
}
.settings-connection.is-ok .settings-connection__mark { background: color-mix(in srgb, var(--k-green) 16%, transparent); color: var(--ok); }
.settings-connection.is-error .settings-connection__mark { background: var(--cut-dim); color: var(--cut); }
.settings-connection.is-pending .settings-connection__mark { background: var(--tungsten-dim); color: var(--accent-text); }

/* Combobox (<select>) alignment & chevron fixes across Settings, Scope controls, and shared .select */
.select {
  height: 36px; line-height: 1.25;
  padding: 0 30px 0 12px;
  background-color: var(--fill);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238E8E93' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 9px center;
  background-size: 14px;
}
.sortpick .select { height: 32px; min-height: 32px; padding: 0 28px 0 12px; font-size: var(--t-meta); font-weight: 500; border-radius: var(--r-pill); }
.datatools .relperson .select { padding: 0 30px 0 12px; }
.film .settingspage .scope-control select {
  height: 36px; line-height: 1.25;
  padding: 0 26px;
  text-align: center; text-align-last: center;
}
.film .settingspage .scope-control:has(select)::after {
  top: 50%; right: 11px;
  transform: translateY(-65%) rotate(45deg);
}
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > select {
  height: 36px; min-height: 36px; line-height: 1.25;
  padding: 0 24px 0 8px;
  font-size: var(--t-body);
  background-position: right 2px center;
}
@media (max-width: 760px) {
  .film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > select {
    font-size: 16px;
  }
}

/* Settings footnotes, disclosures & card alignment fixes */
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > small {
  margin: -6px 0 0;
  padding: 0 16px 12px;
  font-size: var(--t-meta);
  line-height: 1.45;
  color: var(--ink-3);
}
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field--check:not(.scope-row) > small {
  margin-top: -2px;
}
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > p.sub {
  margin: -4px 16px 12px;
  font-size: var(--t-meta);
  line-height: 1.45;
  color: var(--ink-3);
}
.film .settingspage :is(.setting-group, [data-settings-pane]) > p.sub {
  margin: 8px 16px 0;
  font-size: var(--t-meta);
  line-height: 1.45;
  color: var(--ink-3);
}
.film .settingspage .settings-advanced > p.sub {
  margin: 0;
  padding: 12px 16px 14px;
  border-radius: 0 0 var(--r-card) var(--r-card);
  background-color: var(--screen);
  background-image: linear-gradient(var(--sep), var(--sep));
  background-size: calc(100% - 16px) .5px;
  background-position: right top;
  background-repeat: no-repeat;
  font-size: var(--t-meta);
  line-height: 1.55;
  color: var(--ink-2);
}
.film .settingspage :is(.setting-group, .setting-group > details) > .form__row.connection-card,
.film .settingspage form.connection-card {
  border-radius: var(--r-card);
}
.film .settingspage .settings-advanced[open] > .form__row.connection-card {
  border-radius: 0 0 var(--r-card) var(--r-card);
}
.settings-regex-body {
  padding: 10px 16px 14px;
  border-radius: 0 0 var(--r-card) var(--r-card);
  background-image: linear-gradient(var(--sep), var(--sep));
  background-size: calc(100% - 16px) .5px;
  background-position: right top;
  background-repeat: no-repeat;
}
.settings-regex-empty { padding: 2px 0 4px; }
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field > .settings-cache-row {
  margin-right: 16px;
}
.film .settingspage :is(:is(.setting-group, .setting-group > details) > .form__row, .setting-group, .setting-group > form) > .field:not(.scope-row) > select {
  max-width: min(62vw, 320px);
}
.settings-connection small {
  display: block;
  margin-top: 2px;
  font-size: var(--t-meta);
  line-height: 1.4;
}

/* Deep sub-screen polish: mobile edit form capsule, sent scroll crumb, avatar centering & hairlines */
.film:has(.sent) .topbar:has(> .bar__island) .where { display: none; }
.contact-row__avs .av:only-child, .names .av:only-child { padding-right: 0; }
.appsheet .pair-avs .av:first-child:not(:only-child), .duet-avatars .av:first-child:not(:only-child) { padding-right: 4px; }
.relationship-row:has(.contact-row__avs > .av:only-child) + .relationship-row { background-size: calc(100% - 62px) .5px; }
@media (max-width: 899px) {
  .film:not(:has(.lock)):not(:has(.album-wizard)):not(.dialog)::after { z-index: 18; }
  .main :is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar {
    position: fixed; left: 14px; right: 14px; bottom: calc(80px + env(safe-area-inset-bottom)); z-index: 19;
    margin: 0; padding: 8px; border: 0; border-radius: var(--r-pill);
    display: flex; flex-wrap: nowrap; align-items: center; gap: 6px;
    background: var(--glass-strong);
    box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 12px 28px -10px rgba(0,0,0,.28);
    -webkit-backdrop-filter: blur(28px) saturate(2); backdrop-filter: blur(28px) saturate(2);
  }
  .main :is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar > .sp { display: none; }
  .main :is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar > .btn {
    flex: 1 1 0; width: auto; justify-content: center; white-space: nowrap; border-radius: var(--r-pill);
  }
  .main :is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar:has(> .btn--danger) > .btn--danger {
    flex: none; padding-inline: 12px; background: transparent; color: var(--cut);
  }
  .main :is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar:has(> .btn--danger) > .btn--quiet {
    flex: none; padding-inline: 12px;
  }
  .main :is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar:has(> .btn--danger) > .btn--primary {
    flex: 1 1 auto;
  }
  .main:has(:is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar) .page {
    padding-bottom: 72px;
  }
  .film:has(:is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar)::after {
    height: calc(156px + env(safe-area-inset-bottom));
    background: linear-gradient(color-mix(in srgb, var(--house) 0%, transparent) 0%, var(--house) 56%);
  }
  .duet-chips {
    margin-inline: -16px; padding-inline: 16px 28px;
    -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 26px), transparent);
    mask-image: linear-gradient(90deg, #000 calc(100% - 26px), transparent);
  }
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .main :is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar { background: var(--screen); }
}
@media (prefers-reduced-transparency: reduce) {
  .main :is(.reader > form.form, .pairsheet__edit > form.form) > .form__bar { background: var(--screen); -webkit-backdrop-filter: none; backdrop-filter: none; }
}

/* Timeline source message range tags & clickable detail chip */
#memory-rows .row__slug .row__slug-end {
  order: 2; grid-row: 2; grid-column: 2; align-self: center;
  display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;
}
#memory-rows .row__slug .row__slug-end .tc { order: 0; grid-row: auto; grid-column: auto; }
.src-range {
  display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 6px;
  background: var(--fill); color: var(--ink-3);
  font-size: 11px; font-weight: 500; line-height: 1; font-variant-numeric: tabular-nums;
}
@media (min-width: 900px) {
  #memory-rows .row[aria-current="true"] .src-range { background: rgba(255,255,255,.2); color: rgba(255,255,255,.94); }
}
.reader .frame__slug { align-items: center; gap: 6px 10px; }
.src-range-btn {
  display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border: 0; border-radius: var(--r-pill);
  background: var(--tungsten-dim); color: var(--accent-text);
  font: 600 11.5px/1 var(--sans); font-variant-numeric: tabular-nums; cursor: pointer;
  transition: background-color var(--fast) var(--ease), transform var(--fast) var(--ease);
}
.src-range-btn:hover { background: color-mix(in srgb, var(--tungsten) 22%, transparent); }
.src-range-btn:active { transform: scale(.96); }

/* UX Polish: Person inline row menus, Timeline selection grid, Settings scope groups & clean topbar */
.person .entries--flat > .entry:has(> .entry__v) { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; column-gap: 8px; }
.person .entries--flat > .entry > .entry__v { grid-column: 1; grid-row: 1; min-width: 0; }
.person .entries--flat > .entry > .entry__v + .entry__src { grid-column: 2; grid-row: 1; display: inline-flex; align-items: center; gap: 2px; justify-self: end; }
.person .entry__src > .menu { margin-block: -8px; margin-right: -8px; }
/* Keep timeline selection rows identical to normal 2-row timeline cards */
#memory-rows .row.retry-pick { align-items: center; padding: 10px 14px; gap: 10px; }
#memory-rows .retry-pick__body {
  display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 2px 8px;
  flex: 1; min-width: 0; padding: 0; border: 0; background: none; text-align: left;
}
#memory-rows .retry-pick__body .row__title { order: 1; grid-row: 1; grid-column: 1 / -1; }
@media (max-width: 899px) {
  .retry-sel {
    position: fixed; left: 14px; right: 14px; bottom: calc(80px + env(safe-area-inset-bottom)); z-index: 19;
    padding: 8px 8px 8px 16px; border-radius: var(--r-pill);
    background: var(--glass-strong);
    box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 0 0 .5px var(--glass-edge), 0 12px 28px -10px rgba(0,0,0,.28);
    -webkit-backdrop-filter: blur(28px) saturate(2); backdrop-filter: blur(28px) saturate(2);
  }
  .retry-sel .org-sel__acts .btn { border-radius: var(--r-pill); }
  .film:has(.retry-sel)::after {
    height: calc(156px + env(safe-area-inset-bottom));
    background: linear-gradient(color-mix(in srgb, var(--house) 0%, transparent) 0%, var(--house) 56%);
  }
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .retry-sel { background: var(--screen); }
}
@media (prefers-reduced-transparency: reduce) {
  .retry-sel { background: var(--screen); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
.scope-badge {
  display: inline-flex; align-items: center; margin-left: 6px; padding: 1px 7px; border-radius: var(--r-pill);
  background: var(--tungsten-dim); color: var(--accent-text);
  font-size: 11px; font-weight: 600; line-height: 1.4; vertical-align: 1px;
}
.scope-dual { margin-top: 16px; }
.film .settingspage h3.scope-section-title { margin: 28px 16px 4px; }
.film .settingspage .scope-section-title + .setting-group > h3 { margin-top: 12px; }
/* Hide translation toggle on management pages that do not show translated memories */
.film:has(:is(.operations, .datapage, .settingspage)) .topbar:has(> .bar__island) .bar__island .seg { display: none; }
@keyframes ux-where-reveal { from { opacity: 0; } to { opacity: 1; } }
@media (max-width: 899px) {
  /* Keep final Settings row clear of floating save capsule */
  .settingspage.is-open .settings-panel { padding-bottom: 108px; }
  /* Avoid duplicating the hero title at scrollY=0 on mobile detail screens; reveal on scroll */
  @supports (animation-timeline: scroll()) {
    .film:has(.page > .is-detail) .topbar:has(> .bar__island) .where {
      animation: ux-where-reveal linear both;
      animation-timeline: scroll(root block);
      animation-range: 84px 136px;
    }
  }
}

/* Unified 3-way milestone semantics: 기념일 (calendar/rose), 스킨십 (heart/pink), 스토리 전환점 (landmark/indigo) */
.kindpick__group { display: grid; gap: 8px; margin-top: 10px; }
.kindpick__group + .kindpick__group { margin-top: 14px; padding-top: 12px; border-top: .5px solid var(--sep); }
.kindpick__sub { display: inline-flex; align-items: center; gap: 5px; font-size: var(--t-meta); font-weight: 600; color: var(--ink-2); }
.kindpick__sub .i { width: 13px; height: 13px; color: var(--ink-3); }
.kindpick__group:first-of-type .kindpick__sub .i { color: var(--pink-text); }
.kindpick__sub small { font-size: var(--t-cap); font-weight: 400; color: var(--ink-3); }
.kindpick__chip--anniversary input:checked + span {
  background: color-mix(in srgb, var(--k-pink) 16%, transparent);
  color: var(--pink-text);
  border-color: color-mix(in srgb, var(--k-pink) 42%, transparent);
}
.marks .mark--anniversary { color: var(--pink-text); }
.marks .mark--intimacy { color: var(--pink-text); }
.marks .mark--story { color: var(--k-indigo); }
:root[data-theme="night"] .marks .mark--story { color: #7D7AFF; }

/* Memory Organization · iOS inset cards for linked memories, details, preserved dialogues & states */
.organization .org-mems { display: grid; gap: 12px; }
.organization .org-mem {
  display: grid; gap: 6px; padding: 16px; border: 0; border-radius: var(--r-card);
  background: var(--screen); overflow: hidden;
}
.organization .org-mem:has(> details.fold:last-child) { padding-bottom: 6px; }
.organization .org-mem > .lab {
  justify-self: start; margin: 0 0 2px; padding: 2px 9px; border-radius: var(--r-pill);
  background: var(--fill); font-size: var(--t-cap); font-weight: 600; color: var(--ink-2);
}
.organization .org-cmp .new .org-mem > .lab { background: var(--tungsten-dim); color: var(--accent-text); }
.organization .org-mem > h4 {
  margin: 0; font-size: var(--t-body); font-weight: 700; line-height: 1.4;
  letter-spacing: -.015em; color: var(--ink);
}
.organization .org-mem > p.sub {
  margin: 0; font-size: var(--t-cap); font-weight: 500; color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}
.organization .org-mem > p:not(.sub) { margin: 2px 0 0; font-size: var(--t-ui); line-height: 1.62; color: var(--ink-2); }
.organization .org-mem > details.fold {
  margin: 8px -16px 0; padding: 0; border-top: .5px solid var(--sep); border-radius: 0; background: transparent;
}
.organization .org-mem > details.fold + details.fold { margin-top: 0; }
.organization .org-mem > details.fold > summary {
  min-height: 44px; padding: 0 16px; border-radius: 0; background: transparent;
  font-size: var(--t-ui); font-weight: 600; color: var(--ink); gap: 8px;
}
.organization .org-mem > details.fold > summary:active { background-color: color-mix(in srgb, var(--ink) 6%, transparent); }
.organization .org-mem > details.fold > summary .n {
  margin-left: auto; font-size: var(--t-meta); font-weight: 500; color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}
.organization .org-mem > details.fold:not(:has(.quote)) > .fold__body {
  margin: 0 12px 12px; padding: 2px 14px; border-radius: var(--r-ctrl); background: var(--house);
}
.organization .org-mem > details.fold > .fold__body > p {
  margin: 0; padding: 10px 0; font-size: var(--t-ui); line-height: 1.55;
  color: var(--ink); white-space: pre-line; overflow-wrap: anywhere;
}
.organization .org-mem > details.fold > .fold__body > p + p { border-top: .5px solid var(--sep); }
.organization .org-mem > details.fold > .fold__body > p > .sub {
  font-size: var(--t-cap); color: var(--ink-3); font-variant-numeric: tabular-nums;
}
.organization .org-mem > details.fold:has(.quote) > .fold__body {
  display: flex; flex-direction: column; gap: 8px; padding: 2px 16px 14px;
}
.organization .org-mem > details.fold > .fold__body > p.quote {
  margin: 0; padding: 9px 13px 10px; border: 0; border-radius: 16px 16px 16px 5px;
  background: var(--bubble); color: var(--ink); font-size: var(--t-ui); line-height: 1.5;
}
.organization .org-mem > details.fold > .fold__body > p.quote + p.quote { border-top: 0; }
.organization .org-mem > details.fold > .fold__body > p.quote > b {
  display: block; margin: 0 0 2px; font-size: var(--t-cap); font-weight: 600; color: var(--ink-3);
}
.organization .org-mem .orig-mark {
  display: inline-flex; align-items: center; margin-left: 6px; padding: 1px 6px; border-radius: 5px;
  background: var(--fill); font-size: 10.5px; font-weight: 600; line-height: 1.35;
  color: var(--ink-3); vertical-align: 1px;
}
.organization .org-states { list-style: none; margin: 0; padding: 0; font-size: var(--t-ui); line-height: 1.52; color: var(--ink); }
.organization .org-states > li { padding: 9px 0; }
.organization .org-states > li + li { border-top: .5px solid var(--sep); }
.organization .org-states > li > .sub { font-size: var(--t-cap); color: var(--ink-3); }

/* ==========================================================================
   iOS-Style Story Calendar (Home Widget, 현재 → 달력 Tab, Widget Picker)
   ========================================================================== */
:root {
  --cal-event: #0A84FF;
  --cal-ann: #FF375F;
  --cal-bday: #FF9F0A;
  --cal-sched: #30D158;
  --cal-sun: #FF453A;
  --cal-sat: #5AC8FA;
}
:root[data-theme^="day"], :root[data-theme="day"] {
  --cal-event: #007AFF;
  --cal-ann: #FF2D55;
  --cal-bday: #E58600;
  --cal-sched: #248A3D;
  --cal-sun: #FF3B30;
  --cal-sat: #007AFF;
}

.wg-manage { display: flex; justify-content: center; padding: 6px 0 12px; }
.wg-manage__btn { border-radius: 999px; padding: 7px 16px; font-size: var(--t-small); background: var(--lock-glass, var(--screen)); border: .5px solid var(--lock-edge, var(--sep)); }
.wg-picker { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }

.wg--cal .wg__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.wg--cal .wg__head .wg__h { margin: 0; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.wg--cal .wg__more { display: inline-flex; align-items: center; gap: 2px; border: 0; background: transparent; color: var(--ink-3); font-size: var(--t-small); font-weight: 500; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
.wg--cal .wg__more:hover { color: var(--ink); background: var(--fill); }
.cal-wg-asof { font-size: var(--t-cap); font-weight: 500; color: var(--cal-sun); background: color-mix(in srgb, var(--cal-sun) 12%, transparent); padding: 1px 7px; border-radius: 999px; font-variant-numeric: tabular-nums; }
.cal-wg-body { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 480px) {
  .cal-wg-body { grid-template-columns: 1fr; gap: 12px; }
}

.cal-mini { display: flex; flex-direction: column; gap: 4px; }
.cal-mini__wd, .cal-mini__grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; text-align: center; }
.cal-mini__wd span { font-size: 10.5px; font-weight: 600; color: var(--ink-3); padding-bottom: 2px; }
.cal-mini__wd .is-sun { color: var(--cal-sun); }
.cal-mini__wd .is-sat { color: var(--cal-sat); }
.cal-mini__cell { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-height: 28px; padding: 2px 0; border: 0; border-radius: 9px; background: transparent; color: var(--ink); font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; cursor: pointer; transition: background .12s ease; }
.cal-mini__cell:hover { background: var(--fill); }
.cal-mini__cell.is-sun { color: var(--cal-sun); }
.cal-mini__cell.is-sat { color: var(--cal-sat); }
.cal-mini__cell > span:first-child { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; }
.cal-mini__cell.is-today > span:first-child { border-radius: 50%; background: var(--cal-sun); color: #fff; font-weight: 700; }
.cal-mini__empty { min-height: 28px; }

.cal-dots { display: inline-flex; align-items: center; justify-content: center; gap: 2.5px; height: 5px; flex-shrink: 0; }
.cal-dot { display: inline-block; width: 4.5px; height: 4.5px; border-radius: 50%; flex: none; }
.cal-dot--event { background: var(--cal-event); }
.cal-dot--ann { background: var(--cal-ann); }
.cal-dot--bday { background: var(--cal-bday); }
.cal-dot--sched { background: var(--cal-sched); }
.cal-dot--scene { background: var(--ink-3); opacity: .45; }

.cal-up { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.cal-up__hd { display: flex; align-items: center; justify-content: space-between; font-size: var(--t-cap); font-weight: 600; color: var(--ink-3); padding: 0 2px; }
.cal-up__add { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border: 0; border-radius: 50%; background: var(--fill); color: var(--ink-2); cursor: pointer; }
.cal-up__add:hover { background: var(--tungsten); color: var(--tungsten-ink); }
.cal-up__list { display: flex; flex-direction: column; gap: 6px; }
.cal-up__row { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 9px; border: 0; border-radius: 12px; background: var(--fill); text-align: left; color: var(--ink); cursor: pointer; transition: background .12s ease; }
.cal-up__row:hover { background: color-mix(in srgb, var(--fill) 65%, var(--ink) 8%); }
.cal-up__bar { width: 3px; align-self: stretch; min-height: 24px; border-radius: 99px; flex: none; }
.cal-up__row--event .cal-up__bar { background: var(--cal-event); }
.cal-up__row--anniversary .cal-up__bar { background: var(--cal-ann); }
.cal-up__row--birthday .cal-up__bar { background: var(--cal-bday); }
.cal-up__row--schedule .cal-up__bar { background: var(--cal-sched); }
.cal-up__main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 1px; }
.cal-up__main b { font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cal-up__main small { font-size: 11px; color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.cal-up__dd { flex: none; font-size: 11px; font-weight: 700; color: var(--ink-2); background: var(--screen); padding: 2px 7px; border-radius: 999px; font-variant-numeric: tabular-nums; }
.cal-up__dd.is-today { background: var(--cal-sun); color: #fff; }
.cal-up__empty { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 8px 4px; color: var(--ink-3); font-size: var(--t-small); }
.cal-up__empty p { margin: 0; }

/* Full 현재 → 달력 screen */
.calbook { min-width: 0; max-width: 100%; width: 100%; }
.now-bar .now-mode { flex: 0 0 auto; width: auto; max-width: 100%; display: inline-flex; overflow: visible; }
.now-bar .now-mode button { flex: 0 0 auto; min-width: 0; padding: 0 12px; }
.calbook .now-bar { display: flex; align-items: center; justify-content: flex-start; }
.cal-layout { display: grid; grid-template-columns: minmax(310px, 380px) minmax(0, 1fr); gap: 16px; align-items: start; margin-top: 8px; min-width: 0; max-width: 100%; width: 100%; }
@media (max-width: 899px) {
  .cal-layout { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .app:has(.calbook) .topbar:has(> .bar__island) { background: var(--house); }
  .cal-agenda { scroll-margin-top: 112px; } /* Clear the top bar and calendar tabs. */
  .now-bar .now-mode button { padding: 0 11px; }
  .calbook .now-bar { top: 54px; background: color-mix(in srgb, var(--house) 94%, transparent); }
}
.cal-pane, .cal-agenda { box-sizing: border-box; min-width: 0; max-width: 100%; width: 100%; overflow: hidden; background: var(--screen); border-radius: var(--r-card); padding: 16px; }
.cal-nav { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.cal-nav__ym { display: flex; align-items: center; gap: 4px; }
.cal-nav__title { margin: 0; font-size: 17px; font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; min-width: 96px; text-align: center; }
.cal-nav__acts { display: flex; align-items: center; gap: 6px; }
.cal-legend { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 10px; font-size: 11.5px; color: var(--ink-3); }
.cal-legend span { display: inline-flex; align-items: center; gap: 5px; }
.cal-wd, .cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; text-align: center; }
.cal-wd { margin-bottom: 4px; }
.cal-wd span { font-size: 11.5px; font-weight: 600; color: var(--ink-3); padding: 4px 0; }
.cal-wd .is-sun { color: var(--cal-sun); }
.cal-wd .is-sat { color: var(--cal-sat); }
.cal-cell { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-height: 44px; padding: 4px 2px; border: 0; border-radius: 12px; background: transparent; color: var(--ink); font-variant-numeric: tabular-nums; cursor: pointer; transition: background .12s ease, transform .08s ease; }
.cal-cell:hover { background: var(--fill); }
.cal-cell.is-empty { pointer-events: none; }
.cal-cell__num { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; font-size: 14px; font-weight: 500; }
.cal-cell.is-sun .cal-cell__num { color: var(--cal-sun); }
.cal-cell.is-sat .cal-cell__num { color: var(--cal-sat); }
.cal-cell.is-today .cal-cell__num { box-shadow: inset 0 0 0 1.5px var(--cal-sun); color: var(--cal-sun); font-weight: 700; }
.cal-cell.is-selected .cal-cell__num { background: var(--tungsten); color: var(--tungsten-ink); font-weight: 700; box-shadow: none; }
.cal-cell.is-selected.is-today .cal-cell__num { background: var(--cal-sun); color: #fff; }

.cal-day__head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.cal-day__head > div { display: flex; align-items: center; gap: 8px; }
.cal-day__title { margin: 0; font-size: 16.5px; font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.cal-day__diff { font-size: 11.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: var(--fill); color: var(--ink-2); font-variant-numeric: tabular-nums; }
.cal-day__diff.is-today { background: var(--cal-sun); color: #fff; }

.cal-cards { display: flex; flex-direction: column; gap: 10px; }
.cal-card { display: flex; gap: 10px; padding: 12px; border-radius: 14px; background: var(--fill); }
.cal-card__bar { width: 4px; border-radius: 99px; flex: none; }
.cal-card--event .cal-card__bar { background: var(--cal-event); }
.cal-card--anniversary .cal-card__bar { background: var(--cal-ann); }
.cal-card--birthday .cal-card__bar { background: var(--cal-bday); }
.cal-card--schedule .cal-card__bar { background: var(--cal-sched); }
.cal-card__body { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
.cal-card__meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 11.5px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.cal-card__kind { font-weight: 600; color: var(--ink-2); }
.cal-card__title { margin: 0; font-size: 14.5px; font-weight: 600; color: var(--ink); line-height: 1.4; overflow-wrap: anywhere; }
.cal-card__who { font-size: 12.5px; color: var(--ink-2); }
.cal-card__note { margin: 2px 0 0; font-size: 12.5px; color: var(--ink-3); line-height: 1.45; }
.cal-card__acts { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }

.cal-scenes { margin-top: 18px; padding-top: 14px; border-top: .5px solid var(--sep); min-width: 0; max-width: 100%; }
.cal-scenes .sec { margin: 0 0 8px; }
.cal-scenes__list { display: flex; flex-direction: column; gap: 6px; min-width: 0; max-width: 100%; }
.cal-scene-row { box-sizing: border-box; display: flex; align-items: center; gap: 8px; width: 100%; max-width: 100%; min-width: 0; overflow: hidden; padding: 9px 11px; border: 0; border-radius: 12px; background: var(--fill); color: var(--ink); text-align: left; cursor: pointer; }
.cal-scene-row:hover { background: color-mix(in srgb, var(--fill) 65%, var(--ink) 8%); }
.cal-scene-row__no { font-size: 11.5px; font-weight: 700; color: var(--ink-3); font-variant-numeric: tabular-nums; flex: none; }
.cal-scene-row__t { flex: 1 1 0%; min-width: 0; font-size: 13.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cal-scene-row__tm { font-size: 11.5px; color: var(--ink-3); font-variant-numeric: tabular-nums; flex: none; }
.cal-scene-row .i { flex: none; }

.cal-form { display: flex; flex-direction: column; gap: 12px; }
.cal-form fieldset { min-inline-size: 0; margin: 0; padding: 0; border: 0; }
.cal-form legend { padding: 0; margin-bottom: 6px; }
@media (max-width: 760px) {
  /* Keep the actions below the fields inside the clipped agenda card. */
  .cal-form > .form__bar { position: static; margin: 0; padding: 12px 0 0; background: none; border-top: .5px solid var(--sep); }
}
.cal-form__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cal-form__head h3 { margin: 0; font-size: 16px; font-weight: 700; }
.cal-form__time-field[data-all-day] { opacity: .45; }
.cal-recur { display: grid; grid-template-columns: repeat(3, 1fr); }
.cal-recur__opt { position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.cal-recur__opt input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
.cal-recur__opt span { width: 100%; text-align: center; padding: 6px 8px; border-radius: 8px; font-size: 13px; font-weight: 500; color: var(--ink-2); }
.cal-recur__opt input:checked + span { background: var(--screen); color: var(--ink); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.14); }
.cal-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.cal-chip { position: relative; display: inline-flex; min-width: 0; overflow-wrap: anywhere; cursor: pointer; }
.cal-chip input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
.cal-chip span { padding: 5px 11px; border-radius: 999px; font-size: 12.5px; font-weight: 500; background: var(--fill); color: var(--ink-2); border: 1px solid transparent; transition: all .12s ease; }
.cal-chip input:checked + span { background: color-mix(in srgb, var(--cal-event) 16%, transparent); color: var(--cal-event); border-color: color-mix(in srgb, var(--cal-event) 45%, transparent); font-weight: 600; }
.cal-form__hint { display: flex; align-items: center; gap: 6px; margin: 0; }
`;

export const PHONE_CSS: string = FILM_CSS + PHONE_SKIN_CSS;
