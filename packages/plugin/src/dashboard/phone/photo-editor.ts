import type { HomePhoto, WallpaperPosition } from "@rcm/shared";
import { homeScreenHeight } from "./wallpaper.js";

export const photoPosition = ({x,y}: WallpaperPosition) => `${x}% ${y}%`;
const center = () => ({ x: 50, y: 50 });
const clamp = (value: number) => Math.max(0, Math.min(100, value));

export async function prepareWallpaper(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, 2880 / Math.max(image.width, image.height));
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale)));
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const webp = await canvas.convertToBlob({ type:"image/webp", quality:.9 });
    // Some webviews can decode WebP but their canvas encoder returns PNG.
    return webp.type === "image/webp" ? webp : await canvas.convertToBlob({ type:"image/jpeg", quality:.92 });
  } finally { image.close(); }
}

export async function editWallpaper(blob: Blob, existing?: HomePhoto): Promise<HomePhoto | undefined> {
  const photo: HomePhoto = { id: existing?.id ?? "", active: true,
    desktop: existing ? { ...existing.desktop } : center(), mobile: existing ? { ...existing.mobile } : center() };
  const dialog = document.createElement("dialog");
  dialog.className = "wp-editor";
  dialog.setAttribute("aria-label", "배경 사진 위치");
  dialog.innerHTML = `<header><button type="button" value="cancel">취소</button><strong>배경 사진</strong><button type="button" value="done">완료</button></header>
    <div class="wp-modes"><button type="button" value="desktop">데스크탑</button><button type="button" value="mobile">모바일</button></div>
    <div class="wp-stage"><div class="wp-frame" tabindex="0" aria-label="드래그하거나 방향키로 사진 위치 조정">
      <img alt="" draggable="false"><b aria-hidden="true">12.19<span>기억　 함께한 날　 장면</span></b>
    </div></div>
    <p class="wp-guide"></p>
    <button type="button" value="reset">위치 초기화</button>
    <p role="status"></p>`;
  const frame = dialog.querySelector<HTMLElement>(".wp-frame")!;
  const img = frame.querySelector("img")!;
  const url = URL.createObjectURL(blob);
  const device = matchMedia("(max-width:899px)").matches ? "mobile" : "desktop";
  let mode: "desktop" | "mobile" = device;
  const paint = () => {
    const ratio = device === mode ? innerWidth / homeScreenHeight(window) : mode === "desktop" ? 16/9 : 375/812;
    frame.style.aspectRatio = String(ratio);
    frame.style.width = `min(100%, ${ratio * 44}dvh, ${ratio * 380}px)`;
    frame.classList.toggle("mobile", mode === "mobile");
    img.style.objectPosition = photoPosition(photo[mode]);
    for (const button of dialog.querySelectorAll<HTMLButtonElement>(".wp-modes button")) {
      button.setAttribute("aria-pressed", String(button.value === mode));
    }
    const range = overflow();
    dialog.querySelector(".wp-guide")!.textContent = range.x > .5 ? "사진을 좌우로 밀어 위치를 맞춰 주세요."
      : range.y > .5 ? "사진을 위아래로 밀어 위치를 맞춰 주세요." : "사진 전체가 화면에 꼭 맞아요.";
    const desktop = img.naturalWidth < 1920 || img.naturalHeight < 1080;
    const mobile = img.naturalWidth < 640 || img.naturalHeight < 1386;
    const target = desktop && mobile ? "두 화면" : desktop ? "데스크탑" : "모바일";
    const resolution = desktop || mobile
      ? ` · ${target}에서 흐려질 수 있어요. ${desktop ? "2560 × 1440" : "900 × 1950"} 이상을 권장해요.` : "";
    dialog.querySelector('[role="status"]')!.textContent =
      `${img.naturalWidth} × ${img.naturalHeight} · ${Math.ceil(blob.size/1024).toLocaleString()} KB${resolution}`;
  };
  const overflow = () => {
    const { width, height } = frame.getBoundingClientRect();
    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    return { x: img.naturalWidth * scale - width, y: img.naturalHeight * scale - height };
  };
  let drag: { id:number; x:number; y:number; start:WallpaperPosition } | undefined;
  frame.onpointerdown = e => {
    if (!e.isPrimary) return;
    frame.setPointerCapture(e.pointerId);
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, start:{...photo[mode]} };
  };
  frame.onlostpointercapture = () => { drag = undefined; };
  frame.onpointermove = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const range = overflow();
    if (range.x > .5) photo[mode].x = clamp(drag.start.x - 100 * (e.clientX - drag.x) / range.x);
    if (range.y > .5) photo[mode].y = clamp(drag.start.y - 100 * (e.clientY - drag.y) / range.y);
    img.style.objectPosition = photoPosition(photo[mode]);
  };
  frame.onkeydown = e => {
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const axis = e.key === "ArrowLeft" || e.key === "ArrowRight" ? "x" : "y";
    if (overflow()[axis] > .5) photo[mode][axis] = clamp(photo[mode][axis] + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? 5 : -5));
    paint();
  };
  dialog.onclick = event => {
    const action = (event.target as HTMLElement).closest("button")?.value;
    if (action === "done" || action === "cancel") dialog.close(action);
    else if (action === "desktop" || action === "mobile") { mode = action; paint(); }
    else if (action === "reset") { photo[mode] = center(); paint(); }
  };
  try {
    img.src = url;
    await img.decode();
    document.body.append(dialog);
    await new Promise<void>(resolve => {
      dialog.onclose = () => resolve();
      dialog.showModal();
      paint();
    });
    return dialog.returnValue === "done" ? photo : undefined;
  } finally {
    dialog.remove();
    URL.revokeObjectURL(url);
  }
}
