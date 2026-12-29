import { readingExtras } from "./book.js";
import { sticker } from "./holiday-art.js";
import { albumTogetherCss } from "./together.js";

const H = ".alb-album.alb-theme--holiday";
export const HOLIDAY_ALBUM_CSS = readingExtras(H) + albumTogetherCss("holiday", H) + String.raw`
${H}{
 --ink:#131313;--ink-2:#332922;--ink-3:#59483d;--rule:#ad9277;--paper:#fff5e5;--paper-2:#fffdf8;
 --hp-red:#df1915;--hp-green:#32b163;--hp-yellow:#ffdf16;--accent:#b41710;--hp-color:var(--hp-red);--hp-text:var(--paper);
 --sans:"Pretendard Variable",Pretendard,system-ui,sans-serif;--display:var(--sans);--serif:var(--sans);
 --measure:640px;--pad:24px;--sec:56px;--margin:0px;--gap:0px;
 --hp-heart:${sticker("heart")};--hp-icon:${sticker("gift")};--hp-message:${sticker("bubble")};
 --hp-check:conic-gradient(var(--ink) 25%,var(--paper) 0 50%,var(--ink) 0 75%,var(--paper) 0) 0 0/20px 20px;
 --hp-border:3px solid var(--ink);--hp-shadow:5px 5px var(--ink);
 container-type:inline-size;isolation:isolate;min-height:100%;overflow-x:clip;background:var(--paper);color:var(--ink);
 font:450 17px/1.86 var(--sans);word-break:keep-all;overflow-wrap:anywhere;
}
${H} *{box-sizing:border-box;min-width:0}
${H} :is(h1,h2,h3,p,blockquote,ol,ul,dl,dd,figure){margin:0;padding:0}
${H} :is(ol,ul){list-style:none}
${H} :is(.rd-jump,a){font:inherit;color:inherit;cursor:pointer;text-align:inherit;text-decoration:none}
${H} :is(a,button):focus-visible{outline:3px solid var(--ink);outline-offset:4px}
${H} :is(.rd-jump,a):active{transform:translateY(2px)}
${H} .rd-cover{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:clamp(10px,2vh,22px);padding:36px 0 44px;min-height:calc(100svh - 84px);background:#f7ecda}
${H} .hp-edition{display:flex;width:min(82%,470px);align-items:center;gap:14px;font:900 italic 17px/1 "Arial Black",var(--sans);letter-spacing:-.045em;color:var(--accent)}
${H} .hp-edition::before,${H} .hp-edition::after{content:"";flex:1;height:5px;border-block:2px solid}
${H} .hp-tin{width:min(94%,60svh,540px);aspect-ratio:720/610;background:center/contain no-repeat;transform:rotate(-4deg)}
${H} .rd-cover h1{width:min(90%,680px);font:950 clamp(31px,5vh,44px)/1.14 var(--sans);letter-spacing:-.04em;text-wrap:balance}
${H} .rd-cover h1.long{font-size:29px}
${H} .hp-meta{display:grid;gap:5px;max-width:90%}
${H} .hp-pair{font-weight:800;font-size:18px;line-height:1.5}
${H} .rd-cover :is(.rd-who,.rd-card){font:650 14px/1.5 var(--sans);color:#644236;text-wrap:balance}
${H} .rd-cover .rd-card{max-width:min(90%,580px);font-size:16px}
${H} .hp-pair i{display:inline-block;background:var(--hp-heart) center/contain no-repeat;width:1em;height:1em;margin:0 4px;vertical-align:middle}
${H} .rd-cover :is(.rd-jump,a){margin-top:14px;padding:10px 24px;font:850 16px/1.45 var(--sans);border:var(--hp-border);color:var(--paper);background:#ce1611;box-shadow:var(--hp-shadow)}
${H} .rd-cover :is(.rd-jump,a)::after{content:"";position:absolute;inset:0}
${H} .rd-cover :is(.rd-jump,a):active{filter:none;transform:none;box-shadow:2px 2px var(--ink)}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
 ${H} .hp-tin{transition:transform .22s}
 ${H} .rd-cover:has(:is(button,a):hover) .hp-tin{transform:rotate(-1deg)}
}
${H} .hp-extra{max-width:var(--measure);padding:54px var(--pad);margin:auto;text-align:center;font-weight:700}
${H} .hp-extra figure{width:min(100%,300px);margin:0 auto 20px}
${H} .rd-epigraph{white-space:pre-line;font-weight:750}
${H} .rd-epigraph cite{display:block;margin-top:8px;font:600 15px/1.5 var(--sans)}
${H} :is(.hp-page,.rd-toc,.rd-chapter,.rd-sec,.alb-block--story>.rd-scene){max-width:var(--measure);margin-inline:auto}
${H} .hp-page{display:flex;flex-direction:column;justify-content:space-between;gap:14px;padding:64px var(--pad) 94px;min-height:min(100svh,960px);background:var(--hp-color);color:var(--ink)}
${H}.alb-mode--export .hp-page{min-height:min(calc(100svh - 52px),960px);padding-top:24px}
${H}.alb-mode--export .rd-cover{min-height:calc(100svh - 52px)}
${H} .hp-yellow,${H} :is(.hp-ch-2,.rd-toc li:nth-child(3n)){--hp-color:var(--hp-yellow);--hp-icon:var(--hp-message);--hp-text:var(--ink)}
${H} .hp-green,${H} :is(.hp-ch-1,.rd-toc li:nth-child(3n + 2)){--hp-color:var(--hp-green);--hp-icon:${sticker("tree")};--hp-text:var(--ink)}
${H} .hp-track{display:flex;gap:5px}
${H} .hp-track i{height:10px;flex:1;border:var(--hp-border);background:var(--paper)}
${H} .hp-track i.on{background:var(--ink)}
${H} .hp-page h2{font:950 38px/1.13 var(--sans);letter-spacing:-.045em;color:var(--hp-text)}
${H} .hp-title>div{display:flex;align-items:start;justify-content:space-between;gap:6px;flex-wrap:wrap}
${H} :is(.hp-title,.hp-heading) small{display:table;background:var(--ink);color:var(--paper);font:800 14px/1.25 var(--sans);letter-spacing:0;padding:6px 10px;margin-bottom:14px;transform:rotate(-2deg)}
${H} .hp-value,${H} .hp-message{height:min(20svh,180px);background:var(--hp-message) center/contain no-repeat}
${H} .hp-box{background:var(--paper);border:4px solid var(--ink);box-shadow:var(--hp-shadow);padding:16px;font-weight:700;line-height:1.45;font-variant-numeric:tabular-nums}
${H} .hp-days,${H} .hp-hearts{display:grid;grid-template-columns:repeat(15,1fr);gap:4px;margin:0 auto 14px;max-width:min(100%,34svh)}
${H} .hp-days i{aspect-ratio:1;border:2px solid var(--ink);background:var(--hp-red)}
${H} .hp-days i[data-band="1"]{background:var(--hp-green)}
${H} .hp-days i[data-band="2"]{background:var(--hp-yellow)}
${H} .hp-tree{height:clamp(66px,13svh,126px);background:${sticker("tree")} center/contain no-repeat}
${H} .hp-score{height:24px;border:var(--hp-border);margin-bottom:14px}
${H} .hp-score i{display:block;background:var(--hp-green);height:100%}
${H} .hp-days+small{text-align:center}
${H} .hp-box small{display:block;font:650 13px/1.45 var(--sans);color:var(--ink-3)}
${H} .hp-stat{display:flex;align-items:baseline;justify-content:space-between;gap:2px 12px;flex-wrap:wrap}
${H} .hp-stat span{font:800 15px/1.45 var(--sans)}
${H} .hp-stat strong{margin-left:auto;font:900 19px/1.4 var(--sans);color:var(--accent);text-align:right;letter-spacing:-.025em}
${H} .hp-stat small{flex-basis:100%;text-align:right}
${H} .hp-box :is(.rd-note,.hp-stat,small)+:is(.hp-stat,.hp-span){margin-top:12px;padding-top:12px;border-top:2px dashed var(--rule)}
${H} .hp-span{font:800 16px/1.5 var(--sans);text-align:center;text-wrap:balance}
${H} .hp-box :is(.rd-days,.rd-hours){margin:0}
${H} .hp-box .rd-note{margin-top:10px;text-align:center;font:750 15px/1.4 var(--sans)}
${H} .hp-box .rd-note b{color:var(--accent);font-weight:900}
${H} .hp-box .rd-together-cells i:not(.top,.z){background:color-mix(in srgb,#087338 var(--level,8%),transparent)}
${H} .hp-box .l1{--level:28%}${H} .hp-box .l2{--level:48%}${H} .hp-box .l3{--level:72%}${H} .hp-box .l4{--level:100%}
${H} .hp-box .rd-together-bars i{border-radius:0}
${H} .hp-box .rd-together-bars i.pk{outline:2px solid var(--ink)}
${H} .hp-box .rd-together-months{font-size:10px;margin-right:14px}
${H} .hp-box .rd-together-cells{margin-right:14px}
${H} .hp-box .rd-together-ticks{font-weight:700}
${H} .hp-hearts{grid-template-columns:repeat(9,1fr);max-width:360px}
${H} .hp-hearts i{background:var(--hp-heart) center/contain no-repeat;aspect-ratio:1}
${H} .hp-page nav{display:flex;margin-inline:calc(-1 * var(--pad));background:var(--ink);gap:3px;border-block:var(--hp-border)}
${H} .hp-page nav>*{flex:1;text-align:center;padding:14px 0;font:800 16px/1.4 var(--sans);background:var(--paper)}
${H} .hp-page nav>:last-child{background:var(--hp-yellow)}
${H} .rd-toc{padding:32px var(--pad) 32px;background:var(--hp-red)}
${H}.alb-mode--view .alb-block--cover:has(#hp-contents:empty)+.rd-toc{padding-top:56px}
${H} .rd-h2{font:900 30px/1.3 var(--sans);letter-spacing:-.04em}
${H} .alb-block--intro .rd-h2::after{content:"";display:inline-block;width:1em;height:1em;margin-left:10px;vertical-align:middle;background:var(--hp-heart) center/contain no-repeat}
${H} .rd-people{gap:18px;margin:22px 5px 0 0}
${H} .rd-people>figure{align-self:start;background:var(--hp-yellow);border:var(--hp-border);box-shadow:var(--hp-shadow)}
${H} .rd-people>figure+figure{background:var(--hp-green)}
${H} .rd-people figcaption{margin:0;padding:9px;text-align:center;font:850 18px/1.4 var(--sans)}
${H} .rd-people .alb-photo+figcaption{border-top:var(--hp-border)}
${H} .rd-together-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
${H} .rd-together-head .rd-h2{padding:0}
${H} .rd-asof{position:static}
${H} :is(.rd-h2,.rd-together-head)+.rd-ledger{margin:22px 5px 0 0;background:var(--paper-2);border:var(--hp-border);box-shadow:var(--hp-shadow)}
${H} .rd-ledger>.alb-block{display:block;padding:0;border-bottom:0}
${H} .rd-ledger>.alb-block+.alb-block{border-top:var(--hp-border)}
${H} .rd-ledger>.alb-block dt{display:flex;gap:9px;align-items:center;padding:9px 16px;border-bottom:var(--hp-border);background:var(--hp-yellow);font:900 17px/1.4 var(--sans)}
${H} .rd-ledger>.alb-block:nth-child(even) dt{background:var(--hp-green)}
${H} .rd-ledger>.alb-block dt::before{content:"";flex:none;width:18px;height:18px;background:var(--hp-heart) center/contain no-repeat}
${H} .rd-ledger>.alb-block dd{padding:16px}
${H} .rd-ledger>.alb-block dd+dd{border-top:2px dashed var(--rule)}
${H} .rd-ledger>.alb-block :is(b,em){font:850 18px/1.5 var(--sans)}
${H} .rd-ledger>.alb-block small{margin-block:3px 6px;color:var(--accent);font-weight:750}
${H} .rd-steps{display:block;margin-top:6px}
${H} .rd-together-ledger>div{padding:14px;align-items:center;border-bottom:2px solid var(--ink)}
${H} .rd-together-ledger>div:last-child{border-bottom:0}
${H} .rd-together-ledger dt{font-weight:800}
${H} .rd-together-ledger b{font:900 21px/1.4 var(--sans);color:var(--accent)}
${H} .rd-together-h3::before{content:"";display:inline-block;width:1em;height:1em;margin-right:7px;vertical-align:-.1em;background:${sticker("spark")} center/contain no-repeat}
${H} .rd-together-bars i:not(.pk){background:var(--hp-green)}
${H} .rd-toc h2{display:flex;justify-content:space-between;align-items:center;font-size:42px;color:var(--paper);padding-bottom:16px}
${H} .rd-toc h2::after{content:"";width:92px;height:92px;background:${sticker("santa")} center/contain no-repeat}
${H} .rd-toc ol::before,${H} .hp-heading::after{content:"";display:block;height:20px;background:var(--hp-check);margin-inline:calc(-1 * var(--pad))}
${H} .rd-toc li{margin:18px 0}
${H} .rd-toc li>*{width:100%;display:grid;grid-template-columns:22% minmax(0,1fr) 44px;gap:0 14px;align-items:center;background:var(--paper);border:4px solid var(--ink);box-shadow:var(--hp-shadow);text-align:left;padding-right:10px}
${H} .rd-toc li i{display:grid;place-items:center;grid-row:1 / 3;height:100%;min-height:118px;background:var(--hp-color);border-right:3px solid var(--ink);font:950 32px/1 var(--sans);color:var(--hp-text)}
${H} .rd-toc li b{grid-column:2 / 4;font:850 21px/1.25 var(--sans);letter-spacing:-.04em;padding-block:12px}
${H} .rd-toc li span{font:650 13px/1.4 var(--sans);padding-bottom:10px}
${H} .rd-toc li>*::after{content:"";height:40px;margin-bottom:10px;background:var(--hp-icon) center/contain no-repeat}
${H} .rd-after{display:flex;flex-wrap:wrap;gap:8px}
${H} .rd-after>*{display:flex;align-items:center;min-height:44px;background:var(--paper);font:800 15px/1.4 var(--sans);padding:6px 12px;border:var(--hp-border)}
${H} .hp-heading{display:grid;grid-template-columns:minmax(0,1fr) 28%;align-items:center;gap:20px 14px;padding:24px var(--pad) 0;background:var(--hp-color);color:var(--hp-text)}
${H} .hp-heading h2{font:950 33px/1.16 var(--sans);letter-spacing:-.05em;text-wrap:balance}
${H} .hp-heading::before{content:"";grid-column:2;grid-row:1;aspect-ratio:1;width:100%;max-width:120px;justify-self:end;background:var(--hp-icon) center/contain no-repeat}
${H} .hp-heading::after{grid-column:1/-1}
${H} .rd-chapter{padding-block:62px 6px}
${H}.alb-mode--export .rd-chapter{padding-top:22px}
${H} .hp-extra .alb-photo-image{position:relative}
${H} :is(.rd-scene,.rd-sec,.rd-chapter-art,.rd-lede){padding-inline:var(--pad)}
${H} :is(.rd-scene,.rd-lede){padding-top:24px}
${H} .rd-inline-note{display:none}
${H} .rd-scene>.rd-note{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font:750 14px/1.4 var(--sans)}
${H} .rd-scene>.rd-note:not(:empty){margin-bottom:22px}
${H} .rd-day{padding:5px 10px;background:var(--hp-yellow);border:var(--hp-border);box-shadow:3px 3px var(--ink);transform:rotate(-2deg)}
${H} .rd-scene h3{font-size:21px;letter-spacing:-.035em;margin-bottom:10px}
${H} :is(.rd-body,.rd-lede,.rd-line p){white-space:pre-line}
${H} .rd-scene+.rd-scene::before,${H} .rd-divider{content:"";display:block;height:18px;border:none;margin:12px auto 32px;background:${sticker("spark")} center/18px no-repeat, repeating-linear-gradient(90deg,var(--hp-red) 0 8px,var(--paper) 8px 16px) left center/calc(50% - 20px) 8px no-repeat,repeating-linear-gradient(90deg,var(--hp-red) 0 8px,var(--paper) 8px 16px) right center/calc(50% - 20px) 8px no-repeat}
${H} .rd-line{display:flex;flex-direction:column;align-items:flex-start;background:#fffdf9;border:4px solid var(--ink);margin:32px 4px 18px 0;box-shadow:6px 6px var(--hp-color);padding:16px;font:800 18px/1.6 var(--sans)}
${H} .rd-line cite{order:-1;margin:-34px 0 8px;padding:5px 10px;background:var(--hp-color);border:var(--hp-border);color:var(--hp-text);font:850 14px/1.1 var(--sans);max-width:100%}
${H} .rd-line+.rd-line{margin-left:18px}
${H} .rd-line:not(.is-quoted):not(:has([contenteditable])) p::before{content:"“"}
${H} .rd-line:not(.is-quoted):not(:has([contenteditable])) p::after{content:"”"}
${H} .hp-dialogue{display:flex;flex-direction:column;gap:58px;padding:58px 0 56px}
${H} .hp-dialogue blockquote{
 position:relative;align-self:flex-start;display:flex;flex-direction:column;gap:10px;
 width:fit-content;max-width:90%;min-width:min(172px,100%);padding:12px 10px 6px;
 border:12px solid transparent;border-image:${sticker("frame")} 42.857143% fill;break-inside:avoid;
}
${H} .hp-dialogue .hp-reply{align-self:flex-end;--hp-color:var(--hp-green);--hp-text:var(--ink)}
${H} .hp-dialogue blockquote:only-child{align-self:center;max-width:100%}
${H} .hp-dialogue blockquote::before,${H} .hp-dialogue blockquote::after{content:"";position:absolute;pointer-events:none}
${H} .hp-dialogue blockquote::before{bottom:-32px;left:12px;width:28px;height:24px;background:${sticker("tail")} center/contain no-repeat}
${H} .hp-dialogue .hp-reply::before{left:auto;right:12px;transform:scaleX(-1)}
${H} .hp-dialogue blockquote::after{right:2px;top:-23px;width:22px;height:20px;background:var(--hp-heart) center/contain no-repeat}
${H} .hp-dialogue .hp-reply::after{right:auto;left:2px}
${H} .hp-dialogue cite{align-self:flex-start;max-width:calc(100% - 26px);margin-top:-40px;padding:5px 12px;background:var(--hp-color);border:var(--hp-border);color:var(--hp-text);font:850 15px/1.25 var(--sans);transform:rotate(-2deg)}
${H} .hp-dialogue .hp-reply cite{align-self:flex-end;transform:rotate(2deg)}
${H} .hp-dialogue p{white-space:pre-wrap;font:800 18px/1.55 var(--sans);letter-spacing:-.02em;text-wrap:pretty}
${H} .hp-dialogue blockquote:only-child p{font-size:20px;text-align:center;text-wrap:balance}
${H} .hp-dialogue blockquote>span{align-self:flex-end;color:var(--ink-3);font:650 13px/1.4 var(--sans)}
${H} .hp-dialogue .hp-reply>span{align-self:flex-start}
${H} .rd-letter{border:var(--hp-border);box-shadow:var(--hp-shadow)}
${H} .rd-letter h3{font-weight:850}
${H} .rd-said p{font-weight:800}
${H} .rd-colophon{background:var(--hp-red);color:var(--paper);border-top:4px solid var(--ink)}
@container (max-width:480px){
 ${H} .rd-ledger>div{grid-template-columns:1fr}
 ${H} .rd-ledger dd+dd{grid-column:1}
 ${H} .rd-letter{padding:20px}
 ${H} .rd-shots{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-height:700px){
 ${H} .hp-page{gap:10px}
 ${H} .hp-page h2{font-size:30px}
 ${H} .hp-box{padding:10px}
 ${H} .hp-value{height:15svh}
 ${H} .hp-days{max-width:34svh;gap:2px}
}
@media print{${H} .hp-page nav,${H} .rd-cover a{display:none}}
`;
