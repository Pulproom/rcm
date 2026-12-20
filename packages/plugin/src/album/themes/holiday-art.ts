/** Local artwork only. Isolate SVG fragment ids from the dashboard and other covers. */
const image = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

function paths(pattern: string, offset = 0) {
  const rows = pattern.split("|"), colors: Record<string, string> = {};
  let width = 0;
  rows.forEach((row, y) => {
    let x = offset;
    for (const [, count, key] of row.matchAll(/(\d*)([a-z.])/g)) {
      const n = Number(count) || 1;
      if (key && key !== ".") colors[key] = (colors[key] ?? "") + `M${x} ${y}h${n}v1h-${n}z`;
      x += n;
    }
    width = Math.max(width, x);
  });
  return { width, height: rows.length, colors };
}

export function sticker(name: keyof typeof patterns): string {
  const { width, height, colors } = paths(patterns[name]);
  const shapes = Object.entries(colors).map(([key, d]) => `<path fill="${inks[key]}" d="${d}"/>`).join("");
  return image(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${shapes}</svg>`);
}

const digits: Record<string, string> = {
  0: ".4k|6k|2k2.2k|2k2.2k|2k2.2k|2k2.2k|6k|.4k",
  1: "2.2k|.3k|4k|2.2k|2.2k|2.2k|6k|6k",
  2: ".4k|6k|2k2.2k|3.3k|2.3k|.3k|6k|6k",
  3: "5k|6k|4.2k|.5k|.5k|4.2k|6k|5k",
  4: "3.3k|2.4k|.2k.2k|2k2.2k|6k|6k|4.2k|4.2k",
  5: "6k|6k|2k|5k|6k|4.2k|6k|5k",
  6: ".4k|5k|2k|5k|6k|2k2.2k|6k|.4k",
  7: "6k|6k|4.2k|3.2k|3.2k|2.2k|2.2k|2.2k",
  8: ".4k|6k|2k2.2k|.4k|.4k|2k2.2k|6k|.4k",
  9: ".4k|6k|2k2.2k|6k|.5k|4.2k|.5k|.4k",
  ",": "||||||2k|2k|.k", ".": "||||||2k|2k",
};

export function pixelNumber(value: string, yellow: boolean): string {
  let x = 0, d = "";
  for (const char of value) {
    const glyph = paths(digits[char]!, x);
    d += glyph.colors.k;
    x = glyph.width + 2;
  }
  return image(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-.7 -.7 ${x} 11">
    <path d="${d}" transform="translate(.6 .6)" stroke="#131313"/>
    <path d="${d}" stroke="#131313" fill="#131313"/>
    <path d="${d}" fill="${yellow ? inks.y : inks.w}" shape-rendering="crispEdges"/></svg>`);
}

export function holidayTin(days = 0, chapters = 0): string {
  return image(`<svg viewBox="0 0 720 610" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="hp-title" style="display:block;height:auto">
<title id="hp-title">등대 꼭대기에서 지도를 든 픽셀 산타가 손을 흔드는 빨간 크리스마스 틴케이스</title>
<defs>
<linearGradient id="hp-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ee2b2b"/><stop offset=".5" stop-color="#dc1820"/><stop offset="1" stop-color="#bd0f18"/></linearGradient>
<linearGradient id="hp-skirt" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#7d0710"/><stop offset=".09" stop-color="#d9232a"/><stop offset=".16" stop-color="#f0564f"/><stop offset=".28" stop-color="#c4131c"/><stop offset=".86" stop-color="#b20f18"/><stop offset=".94" stop-color="#e0433f"/><stop offset="1" stop-color="#70060e"/></linearGradient>
<linearGradient id="hp-shade" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#2a0508" stop-opacity=".55"/><stop offset=".1" stop-color="#2a0508" stop-opacity=".08"/><stop offset=".18" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#2a0508" stop-opacity="0"/><stop offset=".84" stop-color="#2a0508" stop-opacity=".08"/><stop offset="1" stop-color="#2a0508" stop-opacity=".6"/></linearGradient>
<linearGradient id="hp-steel" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#777"/><stop offset=".13" stop-color="#fff"/><stop offset=".3" stop-color="#b9b6b1"/><stop offset=".6" stop-color="#f1eeea"/><stop offset=".85" stop-color="#a5a29e"/><stop offset=".94" stop-color="#fff"/><stop offset="1" stop-color="#696663"/></linearGradient>
<linearGradient id="hp-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<pattern id="hp-dots" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M1 1h4v4h-4zM6.500 6.500h4v4h-4z" fill="#7f0710"/></pattern>
<filter id="hp-blur" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="10"/></filter>
<clipPath id="hp-print"><rect x="12" y="12" width="596" height="376" rx="50"/></clipPath>
<clipPath id="hp-body"><path d="M8 60L-3 162V438A60 60 0 0 0 57 500H541A60 60 0 0 0 601 440L612 344Z"/></clipPath>
<path id="hp-h" d="M0 0h31v33h26v-33h31v100h-31v-36h-26v36h-31z"/>
<path id="hp-o" fill-rule="evenodd" d="M40 0h14a40 40 0 0 1 40 40v20a40 40 0 0 1-40 40h-14a40 40 0 0 1-40-40v-20a40 40 0 0 1 40-40zM47 28a14 14 0 0 0-14 14v16a14 14 0 0 0 28 0v-16a14 14 0 0 0-14-14z"/>
<g id="hp-word">
<use href="#hp-h"/><use href="#hp-o" x="94"/><use href="#hp-h" x="216"/><use href="#hp-o" x="310"/>
<use href="#hp-h" x="4" y="118"/>
<path d="M138 118h14a40 40 0 0 1 40 40v20a40 40 0 0 1-40 40h-14a40 40 0 0 1-40-40v-20a40 40 0 0 1 40-40z"/>
<path d="M198 118h32l24 40 24-40h32v100h-30v-52l-26 40-26-40v52h-30z"/>
<path d="M316 118h76v27h-45v11h39v25h-39v10h45v27h-76z"/>
<path d="M400 118h34l-5 62h-24zM402 188h30v30h-30z"/>
</g>
<path id="hp-heart" d="M1 0h2v1h1v-1h2v1h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-2h1z"/>
<path id="hp-flake" d="M2 0h1v2h2v1h-2v2h-1v-2h-2v-1h2z" fill="#fff3dc"/>
<g id="hp-person">
<path d="M1 0h3v1h1v8h-5v-8h1z" fill="#17120f" stroke="#17120f" stroke-width="1.700"/>
<path d="M0 5h5v3h-5z" fill="currentColor"/>
<path d="M1 2h3v2h-3z" fill="#ffd0a0"/>
<path d="M1 3h.8v1h-.8zM3.200 3h.8v1h-.8z" fill="#17120f"/>
<path d="M0 4h5v1h-1v1h-1v-1h-3z" fill="#ffd33d"/>
</g>
</defs>
<path d="M50 190L62 505Q70 566 132 568L604 521Q690 506 699 430L690 300Z" fill="#3b1712" opacity=".4" filter="url(#hp-blur)"/>
<g transform="matrix(.985 -.1 .1 .93 30 80)">
<path d="M8 60L-3 162V438A60 60 0 0 0 57 500H541A60 60 0 0 0 601 440L612 344Z" fill="#fff0d8"/>
<g clip-path="url(#hp-body)">
<path d="M24 420h22l-40 86h-22zM96 420h44l-52 86h-44zM184 420h44l-52 86h-44zM272 420h44l-52 86h-44zM360 420h44l-52 86h-44zM448 420h44l-52 86h-44zM536 412h38l-46 94h-40zM596 390h18l-32 110h-20z" fill="#d51b23"/>
<path d="M-3 94V374A62 62 0 0 0 59 436H555A62 62 0 0 0 617 378" fill="none" stroke="#320609" stroke-width="16" opacity=".4"/>
<path d="M-12 50H622V510H-12Z" fill="url(#hp-shade)"/>
</g>
<path d="M-3 162V438A60 60 0 0 0 57 500H541A60 60 0 0 0 601 440" fill="none" stroke="#54504d" stroke-width="7"/>
<path d="M-3 162V437A60 60 0 0 0 57 498H541A60 60 0 0 0 601 439" fill="none" stroke="url(#hp-steel)" stroke-width="4"/>
<rect x="148" y="449" width="318" height="40" rx="10" fill="#17120f"/>
<rect x="143" y="444" width="318" height="40" rx="10" fill="#fff3dc" stroke="#17120f" stroke-width="4"/>
<g fill="#17120f" font-family="'Arial Black',Arial,sans-serif" font-weight="1000" font-size="22">
<text x="157" y="472" textLength="106" lengthAdjust="spacingAndGlyphs">${days ? days + (days === 1 ? " DAY" : " DAYS") : "XMAS"}</text>
<text x="311" y="472" textLength="136" lengthAdjust="spacingAndGlyphs">${chapters ? chapters + (chapters === 1 ? " STORY" : " STORIES") : "EDITION"}</text>
</g>
<use href="#hp-heart" transform="translate(276 455) scale(3.200)" fill="#d51b23" stroke="#17120f" stroke-width="1.200" paint-order="stroke"/>
<path d="M.3 55.700L-2.500 82.700V365A62 62 0 0 0 59.200 427H555A62 62 0 0 0 616.900 371L619.700 344Z" fill="url(#hp-skirt)"/>
<path d="M-2.500 82V365A62 62 0 0 0 59.200 427H555A62 62 0 0 0 617 371L619 350" fill="none" stroke="#4d4845" stroke-width="8"/>
<path d="M-2.500 82V364A62 62 0 0 0 59.200 426H555A62 62 0 0 0 617 370L619 350" fill="none" stroke="url(#hp-steel)" stroke-width="5"/>
<rect width="620" height="400" rx="62" fill="url(#hp-red)"/>
<g clip-path="url(#hp-print)">
<path d="M410 12H608V130L560 84 510 56 450 40Z" fill="url(#hp-dots)" opacity=".7"/>
<path d="M566 220H608V340H560Z" fill="url(#hp-dots)" opacity=".6"/>
<path d="M486 165L0 104V306L486 197Z" fill="#ffd33d" stroke="#17120f" stroke-width="5"/>
<path d="M486 176L0 168V232L486 187Z" fill="#fff0a8"/>
<path d="M0 410V334h42v-8h84v8h60v8h84v-8h54v-8h84v8h42v-8h126v8h50v76z" fill="#fff3dc" stroke="#17120f" stroke-width="5"/>
<path d="M170 345V400M310 338V400M450 338V400M0 377H620" fill="none" stroke="#dfc9a5" stroke-width="3"/>
<path d="M144 370H280V378H430V368H466" fill="none" stroke="#d51b23" stroke-width="6" stroke-dasharray="12 8"/>
<path d="M572 350h7v7h7v-7h7v7h-7v7h7v7h-7v-7h-7v7h-7v-7h7v-7h-7z" fill="#d51b23"/>
</g>
<g transform="translate(34 62) rotate(-3) scale(.9)">
<g fill="#17120f" stroke="#17120f" stroke-width="11" stroke-linejoin="round">
<use href="#hp-word" x="16" y="17"/><use href="#hp-word" x="12" y="13"/><use href="#hp-word" x="8" y="9"/><use href="#hp-word" x="4" y="4"/><use href="#hp-word"/>
</g>
<use href="#hp-word" fill="#fff3dc"/>
<use href="#hp-heart" transform="translate(121 147) scale(7)" fill="#e3212a" stroke="#17120f" stroke-width="1.300" paint-order="stroke"/>
</g>
<g transform="translate(62 302) scale(6)">
<path d="M5 0h4v1h2v1h2v2h-1v6h-10v-6h-1v-2h2v-1h2zM10-1h2v3h-2z" fill="#17120f" stroke="#17120f" stroke-width="1.700"/>
<path d="M10-1h2v3h-2zM1 3h12v1h-12z" fill="#d51b23"/>
<path d="M5 0h4v1h2v1h2v1h-12v-1h2v-1h2zM10-1h2v1h-2z" fill="#fffaf0"/>
<path d="M2 4h10v6h-10z" fill="#f2a53a"/>
<path d="M3 5h3v3h-3z" fill="#fff0a8"/>
<path d="M8 6h3v4h-3z" fill="#16794a"/>
<path d="M4.200 5h.6v3h-.6zM3 6.200h3v.6h-3zM10 8h.6v.6h-.6z" fill="#17120f"/>
</g>
<g transform="translate(176 309) scale(6)" color="#16794a"><use href="#hp-person"/><path d="M1 0h3v1h1v3h-1v-2h-3v2h-1v-3h1z" fill="#6b3420"/></g>
<g transform="translate(222 309) scale(6)" color="#e3212a"><use href="#hp-person"/><path d="M1 0h3v1h1v1h-1v1h-1v-1h-2v1h-1v-2h1z" fill="#4e5660"/></g>
<g transform="translate(336 296) scale(6)">
<path d="M4 1h1v1h1v1h1v1h1v1h-1v1h1v1h1v2h-4v2h-1v-2h-4v-2h1v-1h1v-1h-1v-1h1v-1h1v-1h1z" fill="#17120f" stroke="#17120f" stroke-width="1.700"/>
<path d="M4-1h1v1h1v1h-3v-1h1z" fill="#ffd33d" stroke="#17120f" stroke-width="1.400" paint-order="stroke"/>
<path d="M4 1h1v1h1v1h1v1h1v1h-1v1h1v1h1v2h-9v-2h1v-1h1v-1h-1v-1h1v-1h1v-1h1z" fill="#16794a"/>
<path d="M6 4h2v1h-2zM7 7h2v2h-2z" fill="#0c5735"/>
<path d="M3 4h1v1h-1zM6 7h1v1h-1z" fill="#ff4a3d"/><path d="M5 5h1v1h-1zM2 7h1v1h-1z" fill="#ffd33d"/>
<path d="M4 9h1v2h-1z" fill="#8b4a25"/>
</g>
<g transform="translate(450 48) scale(6.500)">
<path d="M7 1h5v2h-5zM6 2h8v2h-8zM4 4h11v7h-11zM15 3h2v3h-2zM3 10h13v5h-13zM0 3h3v3h-3zM1 6h2v4h2v2h-4zM17 8h5v5h-5zM16 10h1v3h-1z" fill="#17120f" stroke="#17120f" stroke-width="2"/>
<path d="M7 1h5v1h2v2h-8v-2h1zM3 10h13v5h-13zM1 6h2v4h2v2h-4z" fill="#f03030"/>
<path d="M12 2h2v2h-2zM14 11h2v4h-2z" fill="#a80d17"/>
<path d="M0 3h3v2h-3zM16 10h1v2h-1z" fill="#16794a"/>
<path d="M0 5h3v1h-3zM15 3h2v3h-2zM4 4h10v2h-10z" fill="#fffaf0"/>
<path d="M5 6h9v2h-9z" fill="#ffd0a0"/>
<path d="M4 6h1v2h9v-2h1v4h-1v1h-1v1h-2v1h-3v-1h-2v-1h-1v-1h-1z" fill="#fffaf0"/>
<path d="M7 6h1v2h-1zM11 6h1v2h-1zM8 9h3v1h-3zM3 13h13v1h-13z" fill="#17120f"/>
<path d="M9 7h1v1h-1z" fill="#e9824f"/>
<path d="M8 13h3v1h-3z" fill="#ffd33d"/>
<path d="M17 8h5v5h-5z" fill="#fff3dc"/>
<path d="M18 9h1v1h1v-1h1v1h-1v1h1v1h-1v-1h-1v1h-1v-1h1v-1h-1z" fill="#d51b23"/>
</g>
<g stroke="#17120f" stroke-width="6">
<path d="M482 215h60v44h7v44h7v48h-88v-48h7v-44h7z" fill="#fff3dc"/>
<path d="M480 156h64v48h-64z" fill="#ffd33d"/>
<path d="M468 143h88v14h-88z" fill="#fffaf0"/>
<path d="M466 203h92v13h-92z" fill="#fff3dc"/>
</g>
<path d="M485 237h17v-7h20v-7h17v20h-17v7h-20v7h-17zM478 281h22v-7h25v-7h21v22h-21v7h-25v7h-22zM471 326h27v-7h30v-7h25v21h-25v7h-30v7h-27z" fill="#d51b23"/>
<path d="M498 166h28v28h-28z" fill="#fffbe0"/>
<path d="M509 160h6v41h-6z" fill="#17120f"/>
<path d="M533 219h6v40h7v44h7v45h-8v-41h-7v-44h-5z" fill="#4b0b0e" opacity=".25"/>
<use href="#hp-flake" transform="translate(572 178) scale(5)"/>
<use href="#hp-flake" transform="translate(579 278) scale(3.500)"/>
<use href="#hp-flake" transform="translate(422 282) scale(5)"/>
<use href="#hp-flake" transform="translate(292 286) scale(3.500)"/>
<path d="M62 5H300L190 120 12 250V62A50 50 0 0 1 62 5Z" fill="url(#hp-gloss)" opacity=".6"/>
<rect x="12" y="12" width="596" height="376" rx="50" fill="none" stroke="#76060e" stroke-width="3" opacity=".75"/>
<rect x="9" y="9" width="602" height="382" rx="53" fill="none" stroke="#ff7b70" stroke-width="2.500" opacity=".8"/>
<rect x="1.500" y="1.500" width="617" height="397" rx="60.500" fill="none" stroke="#a20c16" stroke-width="3"/>
<path d="M3 300V62A59 59 0 0 1 62 3H420" fill="none" stroke="#ffc3b5" stroke-width="3" stroke-linecap="round" opacity=".85"/>
<path d="M80 397H548A59 59 0 0 0 602 365" fill="none" stroke="#ff9183" stroke-width="3" stroke-linecap="round" opacity=".75"/>
</g>
</svg>`);
}

// Pixel rows use run lengths followed by a palette key. A dot is transparent.
const inks: Record<string, string> = {
  c:'#FFFDF8',
  k:'#131313',r:'#E91D16',d:'#B8000F',h:'#FF9F51',w:'#FFF5E5',s:'#E9CDB5',p:'#FFB49B',q:'#EB241A',o:'#E91D16',n:'#FFF5E5',g:'#32B163',y:'#FFDF16',
};
const patterns = {
  // The outer three pixels on each side are fixed corners for the speech bubble.
  frame: '2.3k2.|.2kc2k.|2k3c2k|k5ck|2k3c2k|.2kc2k.|2.3k2.',
  tail: 'k5ck|k4c2k|k3c2k.|k2c2k2.|kc2k3.|3k4.',
  santa: '9.9k|7.2k9r2k|5.2k2r3h8r2k|4.k2r2h13r2k|3.k2r2h16r2k|2.k2rh20r2k|2.k2rh14r2d6r2k|2.k18r2d7rk|2.22kd6rk|1.k22w2k5rk|k24w7k|k24w2k5wk|k24wk7wk|k24sk6wsk|1.25k5w2sk|1.k2wk16pk2wk.k5sk|k3wk2p3k7p3kpk3wk.5k|k3wk2pkwk5p3k3pk3wk|k3wk2p3k5p3k3pk3wk|k3wk2p3k7p3kpk3wk|k3wk3q3p4k3p3qk3wk|k3wk4qpkn3okp4qk3wk|k4w6k4o6k4wk|k9wk4ok9wk|k10w4k10wk|k24wk|k7wk8wk7wk|k8w2k4w2k8wk|1.k9w4k9wk|1.k20w2sk|2.k18w2sk|3.2k14w2s2k|5.2k10w2s2k|7.3k4w2s3k|10.6k',
  heart: '2.2k3.2k|1.k2rk.k2rk|krw2rk4rk|krw7rk|k9rk|1.k7rk|2.k5rk|3.k3rk|4.krk|5.k',
  bubble: '2.13k|1.k13wk|k5w2rw2r5wk|k4w7r4wk|k4w7r4wk|k5w5r5wk|k6w3r6wk|k7wr7wk|k15wk|1.k13wk|2.3k3w7k|4.k2wk|4.kwk|4.2k',
  spark: '4.k|3.kyk|3.kyk|1.2k3y2k|k7yk|1.2k3y2k|3.kyk|3.kyk|4.k',
  gift: '3.3k3.3k|2.k3rk.k3rk|2.k4rk4rk|3.9k|15k|k5w3r5wk|k5s3d5sk|15k|1.k4w3r4wk|1.k4w3r4wk|1.k4w3r4wk|1.k4w3r4wk|1.k4s3d4sk|1.13k',
  tree: '8.k|7.kyk|5.2k3y2k|6.k3yk|6.5k|6.k3gk|5.k5gk|4.k7gk|3.k2gq6gk|3.3k5g3k|4.k7gk|3.k9gk|2.k7gy3gk|1.k3gq9gk|1.15k|6.k3rk|6.5k',
};
