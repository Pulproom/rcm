/** Every year: snow through December and January, the santa hat from the 20th to New Year's Eve. */
export const snowSeason = (now: Date): boolean => now.getMonth() === 11 || now.getMonth() === 0;
export const santaHatSeason = (now: Date): boolean => now.getMonth() === 11 && now.getDate() >= 20;

export function christmasSnowEnabled(now: Date, enabled: boolean, reducedMotion: boolean, preview = false): boolean {
  return enabled && !reducedMotion && (preview || snowSeason(now));
}

/** Own the home lifetime: leaving it releases the layer and every background subscription. */
export function createHomeSnow(document: Document, enabled: () => boolean, preview = false): { update: (home: boolean) => void; dispose: () => void } {
  let snow: ReturnType<typeof mountChristmasSnow> | undefined;
  const dispose = () => { snow?.dispose(); snow = undefined; };
  return {
    update(home) {
      if (!home) { dispose(); return; }
      snow ??= mountChristmasSnow(document, enabled, preview);
      snow.update();
    },
    dispose,
  };
}

/** Re-rendering home keeps the existing flakes moving. */
function mountChristmasSnow(document: Document, enabled: () => boolean, preview = false): { update: () => void; dispose: () => void } {
  const window = document.defaultView!;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const layer = document.createElement("div");
  layer.className = "christmas-snow";
  layer.setAttribute("aria-hidden", "true");
  // Mix distant powder, a few crisp crystals and soft, out-of-focus flakes.
  const pattern = [
    ["dust", 3, 20], ["crystal", 15, 16], ["soft", 14, 10],
    ["dust", 3, 22], ["flake", 6, 13], ["flake", 5, 15],
  ] as const;
  layer.innerHTML = Array.from({ length: 60 }, (_, i) => {
    const [kind, size, seconds] = pattern[i % pattern.length]!;
    const duration = seconds + i % 5;
    // Stagger the starting height independently of the horizontal spacing.
    const delay = -duration * ((i * 23 + 83) % 101) / 101;
    const wind = (i % 4 < 2 ? 1 : -1) * (9 + i * 17 % 24);
    return `<span class="snow-${kind}" style="left:${(i * 37 + 5) % 100}%;--size:${size + i % 5}px;--wind:${wind}px;--fall:${duration}s;--sway:${3 + i % 5}s;--delay:${delay.toFixed(2)}s"></span>`;
  }).join("");
  let visible = true;
  const update = () => {
    const now = new Date();
    layer.hidden = !christmasSnowEnabled(now, enabled(), motion.matches, preview);
    layer.dataset.hat = String(santaHatSeason(now));
    layer.dataset.paused = String(document.hidden || !visible);
  };
  update();
  document.body.append(layer);
  // CSS-hidden host iframes do not necessarily receive a Page Visibility event.
  const observer = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    update();
  });
  observer.observe(document.documentElement);
  document.addEventListener("visibilitychange", update);
  document.addEventListener("change", update);
  motion.addEventListener("change", update);
  // Local midnight matters even if no server activity occurs while the dashboard is open.
  const timer = window.setInterval(update, 30_000);
  return { update, dispose: () => {
    layer.dataset.paused = "true";
    layer.remove();
    window.clearInterval(timer);
    observer.disconnect();
    document.removeEventListener("visibilitychange", update);
    document.removeEventListener("change", update);
    motion.removeEventListener("change", update);
  } };
}

// One small, reusable six-armed ice crystal. No icon font or per-flake SVG nodes.
const arms = `<circle r="2.25"/>${Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${i * 60})" d="M0-2.25V-11M-3-8l3 3 3-3M-1.7-10L0-8.4l1.7-1.6"/>`).join("")}`;
const crystal = (light: boolean) => encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 24 24" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round">
  ${light ? `<g stroke="#5984a9" stroke-opacity=".56" stroke-width="2.85">${arms}</g>` : ""}
  <g stroke-width="${light ? 1.7 : 1.45}">${arms}</g>
</svg>`);
const lightBackground = '[data-theme^="day"]';

export const SNOW_CSS = `
.christmas-snow { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; contain: strict; }
.christmas-snow[hidden] { display: none; }
/* Leave the wallpaper visible through the glass, with all text above the snow. */
body:has(> .christmas-snow:not([hidden])) .lock { z-index: 1; }
.christmas-snow span {
  position: absolute; top: -24px; width: var(--size); height: var(--size);
  background: radial-gradient(circle, white 12%, #ffffffc9 32%, transparent 72%); opacity: .74;
  animation: christmas-snowfall var(--fall) linear infinite, christmas-sway var(--sway) ease-in-out infinite alternate;
  animation-delay: var(--delay);
}
.christmas-snow .snow-dust { opacity: .56; }
.christmas-snow .snow-soft { opacity: .36; background: radial-gradient(circle, white, transparent 70%); }
.christmas-snow .snow-crystal { background: center / contain no-repeat url("data:image/svg+xml,${crystal(false)}"); opacity: .85; }
:root${lightBackground} .christmas-snow .snow-crystal {
  background-image: url("data:image/svg+xml,${crystal(true)}"); opacity: 1; filter: drop-shadow(0 .6px .7px #31547770);
}
:root${lightBackground} .christmas-snow .snow-flake { opacity: .93; filter: drop-shadow(0 .5px 1px #436e99c0); }
:root${lightBackground} .christmas-snow .snow-dust { opacity: .77; filter: drop-shadow(0 .5px .75px #436e99ab); }
:root${lightBackground} .christmas-snow .snow-soft { filter: drop-shadow(0 1px 1.5px #3857858c); }
:root:not(${lightBackground}) .christmas-snow span:nth-child(n+43) { display: none; }
@media (max-width: 899px) {
  .christmas-snow span:nth-child(n+55) { display: none; }
  .christmas-snow span {
    top: -28px; width: calc(var(--size) * 1.5); height: calc(var(--size) * 1.5);
    animation-duration: calc(var(--fall) * 1.15), var(--sway);
    animation-delay: calc(var(--delay) * 1.15), var(--delay);
  }
  .christmas-snow .snow-crystal { width: calc(var(--size) * 1.25); height: calc(var(--size) * 1.25); }
  .christmas-snow .snow-flake { background: radial-gradient(circle, white 21%, #ffffffce 38%, transparent 72%); }
  .christmas-snow .snow-soft { opacity: .55; background: radial-gradient(circle, white 6%, #ffffffba 21%, transparent 70%); }
}
.christmas-snow[data-paused="true"] span, .christmas-snow[hidden] span { animation-play-state: paused; }
@keyframes christmas-snowfall {
  from { transform: translateY(0) rotate(0); }
  to { transform: translateY(calc(var(--home-screen, 100dvh) + 48px)) rotate(165deg); }
}
@keyframes christmas-sway {
  from { translate: calc(var(--wind) * -.6) 0; }
  to { translate: var(--wind) 0; }
}
@media (prefers-reduced-motion: reduce) { .christmas-snow { display: none; } .christmas-snow span { animation: none; } }
`;
