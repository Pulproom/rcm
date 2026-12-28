import type { HomePhoto, WallpaperPosition } from "@rcm/shared";
import type { ServerClient } from "../../api-client.js";
import type { PluginSettings } from "../../types.js";
import { editWallpaper, photoPosition, prepareWallpaper } from "./photo-editor.js";
import { applyWallpaper } from "./wallpaper.js";

const path = "/v1/wallpaper";
type Result = { photo: HomePhoto | null };
type Connection = Pick<PluginSettings, "serverUrl" | "serverToken">;
// One compressed image per running plugin. Always revalidate the id with the authenticated server.
let cache: { server: string; id: string; blob: Blob; url?: string } | undefined;

function clearCache() {
  if (cache?.url) URL.revokeObjectURL(cache.url);
  cache = undefined;
}

function remember(server: string, id: string, blob: Blob) {
  if (cache?.server === server && cache.id === id) return cache;
  clearCache();
  cache = { server, id, blob };
  return cache;
}

// Editing one screen must not undo a newer position saved on the other device.
function changedPlacement(previous: HomePhoto, next: HomePhoto) {
  const changed = (a: WallpaperPosition, b: WallpaperPosition) => a.x !== b.x || a.y !== b.y;
  return {
    active: next.active,
    ...(changed(previous.desktop, next.desktop) && {desktop:next.desktop}),
    ...(changed(previous.mobile, next.mobile) && {mobile:next.mobile}),
  };
}

export function createHomePhoto(root: HTMLElement, client: ServerClient, settings: () => PluginSettings,
  edited: () => void, confirmDelete: () => Promise<boolean>) {
  let saved: HomePhoto | null = null;
  let draft: HomePhoto | null = null;
  let replacement: Blob | undefined;
  let ready = false, busy = false, message = "";
  let generation = 0, editSession = 0;
  let server = settings().serverUrl;
  const html = document.documentElement;

  function clearPhoto() {
    html.style.removeProperty("--home-photo");
    delete html.dataset.scene;
    delete html.dataset.photoPending;
  }

  async function download(id: string) {
    if (cache?.server === server && cache.id === id) return cache.blob;
    const response = await client.raw(path + "/" + encodeURIComponent(id));
    return response.blob();
  }

  async function display() {
    const photo = saved;
    if (!photo?.active) { clearPhoto(); return; }
    const current = generation;
    try {
      const blob = await download(photo.id);
      if (current !== generation || saved !== photo) return;
      const entry = remember(server, photo.id, blob);
      if (!entry.url) {
        // Decode the same resource CSS will paint, not a separate throwaway bitmap.
        const image = new Image();
        const url = URL.createObjectURL(blob);
        try {
          image.src = url;
          await image.decode();
          if (current !== generation || saved !== photo || cache !== entry) return;
          entry.url = url;
        } finally {
          if (entry.url !== url) URL.revokeObjectURL(url);
        }
      }
      html.style.setProperty("--home-photo", `url("${entry.url}")`);
      html.style.setProperty("--photo-desktop", photoPosition(photo.desktop));
      html.style.setProperty("--photo-mobile", photoPosition(photo.mobile));
      html.dataset.scene = "photo";
      delete html.dataset.photoPending;
    } catch {
      if (current !== generation || saved !== photo) return;
      clearCache();
      clearPhoto();
      message = "사진을 불러오지 못해 색상 배경으로 표시해요.";
      sync();
    }
  }

  function sync() {
    const row = root.querySelector<HTMLElement>(".wp-photo");
    if (!row) return;
    const button = (key: string) => row.querySelector<HTMLButtonElement>(`[data-wp="${key}"]`)!;
    button("edit").hidden = button("delete").hidden = !draft;
    button("upload").textContent = draft ? "교체" : "사진 선택";
    button("select").setAttribute("aria-pressed", String(!!draft?.active));
    for (const control of row.querySelectorAll("button")) control.disabled = !ready || busy || (!draft && control.dataset.wp === "select");
    row.querySelector("small")!.textContent = message || (busy ? "사진을 준비하고 있어요…" :
      !ready ? "서버에 연결하면 사진을 선택할 수 있어요." :
      saved && !draft ? "설정을 저장하면 서버에서 사진이 삭제돼요." :
      draft && !draft.active ? "색상을 사용해도 사진과 위치는 서버에 남아 있어요." :
      draft !== saved ? "설정을 저장하면 모든 채팅과 기기에 적용돼요." :
      "모든 채팅과 기기에 공통 적용 · 권장 2560 × 1440");
    for (const radio of root.querySelectorAll<HTMLInputElement>('input[name="homeWallpaper"]')) {
      radio.disabled = busy;
      radio.checked = !draft?.active && radio.value === html.dataset.wallpaper;
    }
  }

  async function load(configured: boolean) {
    const current = ++generation;
    clearPhoto();
    applyWallpaper(document, settings());
    ready = false;
    saved = draft = null;
    replacement = undefined;
    server = settings().serverUrl;
    message = "";
    sync();
    if (!configured) { clearCache(); return; }
    html.dataset.photoPending = "";
    try {
      const result = await client.request<Result>(path);
      if (current !== generation) return;
      saved = draft = result.photo;
      ready = true;
      if (cache?.id !== saved?.id || cache?.server !== server) clearCache();
      void display();
    } catch (error) {
      if (current !== generation) return;
      clearCache();
      clearPhoto();
      message = (error as {status?:number}).status === 404 ? "사진을 사용하려면 RCM 서버를 업데이트해 주세요." : "서버에서 배경 설정을 읽지 못했어요.";
    }
    sync();
  }

  async function change(action: string, file?: File) {
    if (!ready || busy) return;
    const current = ++editSession;
    busy = true;
    message = "";
    sync();
    try {
      if (action === "delete") {
        if (!await confirmDelete() || current !== editSession) return;
        draft = null;
        replacement = undefined;
      } else if (action === "select" && draft) {
        draft = { ...draft, active:true };
      } else {
        const blob = file ? await prepareWallpaper(file) : replacement ?? await download(draft!.id);
        if (current !== editSession) return;
        if (blob.size > 8 * 1024 * 1024) { message = "변환한 사진이 8MB를 넘어요. 조금 작은 사진을 골라 주세요."; return; }
        const photo = await editWallpaper(blob, file ? undefined : draft!);
        if (!photo || current !== editSession) return;
        draft = photo;
        if (file) replacement = blob;
        else if (!replacement) remember(server, photo.id, blob);
      }
      edited();
    } catch {
      message = "사진을 열 수 없어요. 다른 사진을 선택해 주세요.";
    } finally { busy = false; sync(); }
  }

  root.addEventListener("click", event => {
    const action = (event.target as Element).closest<HTMLElement>("[data-wp]")?.dataset.wp;
    if (!action || !ready || busy) return;
    if (action !== "upload") { void change(action); return; }
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/*";
    picker.onchange = () => { if (picker.files?.[0]) void change(action, picker.files[0]); };
    picker.click();
  });

  async function save(next: Connection) {
    if (busy) throw new Error("배경 사진을 준비하고 있어요. 잠시만 기다려 주세요.");
    if (draft === saved) return;
    if (next.serverUrl !== server || next.serverToken !== settings().serverToken) {
      throw new Error("서버 연결과 배경 사진은 따로 저장해 주세요.");
    }
    const current = generation;
    busy = true;
    sync();
    try {
      const route = replacement ? path : path + "/" + encodeURIComponent(saved!.id);
      const init: RequestInit = replacement ? {
        method:"POST", body:new Uint8Array(await replacement.arrayBuffer()),
        headers: { "Content-Type":replacement.type, "X-RCM-Photo-Meta":JSON.stringify({ ...draft, previous:saved?.id ?? null }) },
      } : draft ? { method:"PATCH", body:JSON.stringify(changedPlacement(saved!, draft)) } : { method:"DELETE" };
      const result = await client.request<Result>(route, init, 30000);
      if (current !== generation) return;
      saved = draft = result.photo;
      if (replacement && saved) remember(server, saved.id, replacement);
      if (!saved) clearCache();
      replacement = undefined;
      void display();
    } catch (error) {
      message = (error as {status?:number}).status === 409 ? "다른 기기에서 사진이 바뀌었어요. 대시보드를 다시 열어 주세요." : "배경 사진을 저장하지 못했어요. 다시 시도해 주세요.";
      throw error;
    } finally { busy = false; sync(); }
  }

  return {
    sync, load, save,
    changed: () => draft !== saved || Boolean(replacement),
    color(value: string) {
      html.dataset.wallpaper = value;
      if (draft?.active) draft = { ...draft, active:false };
      sync();
    },
    cancel() {
      editSession++;
      draft = saved;
      replacement = undefined;
      html.dataset.wallpaper = settings().homeWallpaper ?? "bloom";
      if (ready) message = "";
    },
    dispose() { generation++; editSession++; ready = false; replacement = undefined; clearPhoto(); },
  };
}
