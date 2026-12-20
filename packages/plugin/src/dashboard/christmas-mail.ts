import { estimateTokens, type ChristmasLetter, type LetterContext, type LetterHeader } from "@rcm/shared";
import type { RuntimeState } from "../types.js";
import type { ServerClient } from "../api-client.js";
import { loadSetupPicker, readSetupHost, translatorLore } from "../setup-sources.js";
import { resolveUserPersonaName } from "../persona.js";
import { AuxiliaryModelTimeoutError } from "../worker.js";
import { composeLetter, LETTER_TIMEOUT_MINUTES, letterLimit, recentLetterTurns, writeChristmasLetter } from "../christmas-letter.js";
import { escapeHtml as esc, icon } from "./film/ui.js";

const path = "/v1/christmas-mail";
const unsaved = new WeakMap<RuntimeState, { server: string; token: string; letter: ChristmasLetter }>();
const deliveries = new WeakMap<RuntimeState, Promise<void>>();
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
const date = (letter: LetterHeader) => new Date(letter.createdAt).toLocaleDateString("ko-KR");
const time = (letter: LetterHeader) => new Date(letter.createdAt).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",hour12:false});
const button = (action: string, label: string, style = "") =>
  `<button type="button" class="${style}" data-mail="${action}">${label}</button>`;
const backToInbox = button("inbox","목록");

export function openChristmasMail(state: RuntimeState, client: ServerClient, chatId: string | undefined,
  persona: string | null, available: boolean, confirmDelete: (label: string) => Promise<boolean>) {
  const dialog = document.createElement("dialog");
  dialog.className = "postbox";
  dialog.setAttribute("aria-label", "크리스마스 우체통");
  const server = state.settings.serverUrl;
  const token = state.settings.serverToken;
  const sameServer = () => server === state.settings.serverUrl && token === state.settings.serverToken;
  const request = <T>(url: string, init?: RequestInit) => {
    if (!sameServer()) throw new Error("Server changed");
    return client.request<T>(url,init);
  };
  const current = state.current;
  const bot = current?.characterName || "캐릭터";
  const recipient = current?.identityHints.userPersonaName || persona || "당신";
  const chat = current?.chatTitle || "채팅";
  const canCompose = Boolean(chatId && current?.chatId === chatId);
  let busy = false;
  let action: ((id: string) => Promise<void>) | undefined;

  function page(title: string, body: string, footer = "", leading = "") {
    action = undefined;
    dialog.classList.remove("postbox-reading");
    dialog.setAttribute("aria-label","크리스마스 우체통");
    dialog.innerHTML = `<header>${leading || "<span></span>"}<strong>${title}</strong>
      <button type="button" data-mail="close" aria-label="닫기">${icon("close")}</button></header>
      <div class="postbox-scroll">${body}</div><footer>${footer}</footer>`;
  }
  function notice(text: string) {
    const footer = dialog.querySelector(".letter-actions, footer")!;
    footer.querySelector("[role=alert]")?.remove();
    const error = document.createElement("p");
    error.setAttribute("role","alert");
    error.textContent = text;
    footer.prepend(error);
  }
  function read(letter: ChristmasLetter, pending = false) {
    dialog.classList.add("postbox-reading");
    dialog.setAttribute("aria-label",letter.sender+"의 크리스마스 편지");
    dialog.innerHTML = `<article class="letter-paper">
      ${bow}<button type="button" class="letter-close" data-mail="inbox" aria-label="편지 목록으로 돌아가기">×</button>
      <div class="letter-to">To. ${esc(letter.recipient)}</div>
      <p>${esc(letter.body)}</p>
      ${holly}<div class="letter-from">From. ${esc(letter.sender)}</div>
      ${pending ? `<div class="letter-actions">${button("save","저장 다시 시도","postbox-primary")}</div>` : ""}
    </article>`;
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLButtonElement>(".letter-close")?.focus({preventScroll:true});
    if (pending) notice("서버에 저장하지 못했어요. 다시 저장해도 모델을 호출하지 않아요.");
    action = pending ? async id => { if (id === "save") await save(letter); } : undefined;
  }
  async function save(letter: ChristmasLetter) {
    unsaved.set(state,{server,token,letter});
    page("크리스마스 우체통","편지를 보관하고 있어요…");
    try {
      const saved = await request<ChristmasLetter>(path,{method:"POST",body:JSON.stringify(letter)});
      unsaved.delete(state);
      read(saved);
    } catch { read(letter,true); }
  }
  async function inbox() {
    if (!available) return page("크리스마스 우체통","우체통을 열려면 RCM 서버를 업데이트해 주세요.");
    const delivery = deliveries.get(state);
    if (delivery) {
      page("크리스마스 우체통",`<div class="postbox-empty"><b>편지를 기다리고 있어요…</b></div>`);
      try { await delivery; }
      catch (error) { return failedDelivery(error); }
      if (!dialog.open) return;
    }
    const pending = unsaved.get(state);
    const retry = pending?.server === server && pending.token === token ? button("pending","저장하지 못한 편지 열기","postbox-primary") : "";
    const composeButton = canCompose && !retry ? button("compose","새 편지 받기","postbox-primary") : "";
    page("크리스마스 우체통","편지를 불러오고 있어요…",retry);
    const items = await request<LetterHeader[]>(path).catch(error => {
      if (retry) return null;
      throw error;
    });
    if (!items) return read(pending!.letter,true);
    const rows = items.map((l,i) => `<div class="postbox-item">
      ${button("read-"+i,`<span><b>${esc(l.sender)}의 편지</b>
        <small>${esc(l.bot)} · ${esc(l.chat)}</small></span><small>${date(l)}<span class="postbox-time">${time(l)}</span></small>${icon("chevron")}`,"postbox-row")}
      <button type="button" data-mail="delete-${i}" class="postbox-delete" aria-label="${esc(l.sender)}의 편지 삭제 · ${esc(l.chat)} · ${date(l)} ${time(l)}">삭제</button>
    </div>`).join("");
    page("크리스마스 우체통", rows || `<div class="postbox-empty"><b>아직 우체통이 비어 있어요</b></div>`,
      `<small>같은 RCM 서버의 모든 채팅에서 함께 읽어요.<br>채팅을 지워도 편지는 여기에 남아요.</small>${retry || composeButton}`,
      rows ? button("edit","편집") : "");
    action = async id => {
      if (id === "edit") {
        const edit = dialog.querySelector<HTMLButtonElement>('[data-mail="edit"]')!;
        const editing = dialog.querySelector(".postbox-scroll")!.classList.toggle("is-editing");
        edit.textContent = editing ? "완료" : "편집";
      }
      if (id.startsWith("delete-")) {
        const letter = items[Number(id.slice(7))]!;
        if (!await confirmDelete(`${letter.sender}의 편지 · ${letter.bot} · ${letter.chat} · ${date(letter)} ${time(letter)}`)) return;
        await request(path + "/" + encodeURIComponent(letter.id),{method:"DELETE"});
        await inbox();
      }
      if (id === "pending" && pending) read(pending.letter,true);
      if (id === "compose") await prepare();
      if (id.startsWith("read-")) read(await request<ChristmasLetter>(path+"/"+encodeURIComponent(items[Number(id.slice(5))]!.id)));
    };
  }
  async function prepare() {
    page("새 편지 받기","카드와 기억을 불러오고 있어요…","",backToInbox);
    if (!chatId || !canCompose) return;
    const materials = (sender: string) => request<LetterContext>("/v1/chats/"+encodeURIComponent(chatId)+"/christmas-letter?"+
      new URLSearchParams({sender,recipient:persona || recipient}));
    const settings = () => risuai.getDatabase(["maxContext","maxResponse","personas","selectedPersona"]);
    const [picker,initial,host,db] = await Promise.all([loadSetupPicker(state,chatId),materials(bot),readSetupHost(),settings()]);
    if (picker.fallback || host.chatId !== chatId || resolveUserPersonaName(db,host.chat) !== current?.identityHints.userPersonaName)
      throw new Error("Card unavailable");
    const description = picker.items.find(item => item.kind === "description")?.parsed.trim() || "";
    const botNote = String(host.character?.translatorNote ?? "").trim();
    const lore = picker.items.filter(item => item.kind === "lore" && item.parsed.trim());
    const preferred = state.settings.translationUseLoreNote ? translatorLore(picker.items,state.settings.translationLoreNoteName) : undefined;
    const readTurns = (chat: any) => recentLetterTurns(chat,recipient,state.settings.canonicalizationPolicy);
    const turns = await readTurns(host.chat);
    const limit = letterLimit(db);
    let context = initial;
    const authors = [{name:bot,displayName:bot+" (현재 봇)"}, ...initial.people.filter(p => p.displayName !== initial.sender)];
    const options = authors.map((p,i) => `<option value="${i}">${esc(p.displayName)}</option>`).join("");
    const books = lore.map((l,i) => `<label class="post-book"><input type="checkbox" value="${i}"><span>${esc(l.name)}
      <small>${esc([l.group,l.folder].filter(Boolean).join(" · "))} · 약 ${l.tokens.toLocaleString()}토큰</small></span></label>`).join("");
    page("새 편지 받기",`<section><label>보내는 사람<select id="post-sender">${options}</select></label>
      <div>받는 사람<b>${esc(recipient)}</b></div><small>${esc(bot)} · ${esc(chat)}</small></section>
      <section><div>최근 대화<select id="post-turns" aria-label="최근 대화">${[3,4,5].map(n => `<option value="${n}">${n}턴</option>`).join("")}</select></div>
      <small id="post-count"></small>
      ${botNote ? `<label class="post-note"><input type="checkbox" id="post-bot-note"><span>번역가의 노트 · 봇 카드
        <small>말투와 호칭, 이름 표기 참고 · 약 ${estimateTokens(botNote).toLocaleString()}토큰</small></span></label>` : ""}</section>
      <section class="post-books"><div class="post-books-head"><strong><span id="post-kind">로어북 선택</span> <span id="post-selected"></span></strong>
        <button type="button" id="post-notes" hidden>번역 노트 지정</button></div>
      ${lore.length > 8 ? '<input type="search" placeholder="이름이나 폴더 검색" aria-label="로어북 검색">' : ""}
      ${books || "<small>선택할 로어북이 없어요.</small>"}</section>
      ${picker.unparsed ? "<small>이 환경에서는 카드와 로어북 원문을 사용해요.</small>" : ""}`,
      `<small id="post-cost" aria-live="polite"></small><small>Risu 보조 모델을 호출해요.</small>
      ${button("generate","크리스마스 편지 받기","postbox-primary")}`,backToInbox);
    const send = dialog.querySelector<HTMLButtonElement>('[data-mail="generate"]')!;
    const sender = dialog.querySelector<HTMLSelectElement>("#post-sender")!;
    const count = dialog.querySelector<HTMLSelectElement>("#post-turns")!;
    const useBotNote = dialog.querySelector<HTMLInputElement>("#post-bot-note");
    if (useBotNote) useBotNote.checked = state.settings.translationUseCardNote;
    const notes = dialog.querySelector<HTMLButtonElement>("#post-notes")!;
    const search = dialog.querySelector<HTMLInputElement>('[type="search"]');
    const choices = Array.from(dialog.querySelectorAll<HTMLInputElement>(".post-book input"), (box,i) => ({
      box, row:box.closest("label")!, item:lore[i]!, selected:lore[i] === preferred, asNote:lore[i] === preferred,
    }));
    let pickingNotes = false;
    function showBooks() {
      const query = search?.value.trim().toLowerCase() ?? "";
      if (search) search.hidden = pickingNotes;
      dialog.querySelector("#post-kind")!.textContent = pickingNotes ? "번역 노트 선택" : "로어북 선택";
      notes.textContent = pickingNotes ? "완료" : "번역 노트 지정";
      for (const {box,row,selected,asNote} of choices) {
        row.classList.toggle("is-note",asNote);
        row.hidden = pickingNotes ? !selected : !row.textContent?.toLowerCase().includes(query);
        box.checked = pickingNotes ? asNote : selected;
      }
    }
    notes.onclick = () => { pickingNotes = !pickingNotes; showBooks(); update(); };
    if (search) search.oninput = showBooks;
    function update() {
      const translatorNotes = useBotNote?.checked ? [botNote] : [];
      const settingsLore: string[] = [];
      const selected = choices.filter(c => c.selected);
      for (const {item,asNote} of selected) {
        (asNote ? translatorNotes : settingsLore).push(item.name+"\n"+item.parsed);
      }
      const draft = composeLetter({context,recipient,description,limit,turns:turns.slice(-Number(count.value)),
        lore:settingsLore,translatorNotes});
      notes.hidden = !selected.length;
      const total = pickingNotes ? selected.length - settingsLore.length : selected.length;
      dialog.querySelector("#post-selected")!.textContent = total ? total + "개" : "";
      dialog.querySelector("#post-count")!.textContent = [
        description ? "봇 설명" : "",draft.story && "줄거리", draft.memories && "기억 "+draft.memories+"개",
        draft.current && "현재",draft.relationships && "관계", "최근 "+draft.turns+"턴",
        translatorNotes.length && "번역\u00a0노트\u00a0"+translatorNotes.length+"개",
      ].filter(Boolean).join(" · ");
      dialog.querySelector("#post-cost")!.textContent = `입력 약 ${draft.tokens.toLocaleString()} / ${limit.toLocaleString()}토큰` +
        (draft.tooLarge ? " · 카드, 로어북이나 번역 노트를 줄여 주세요." : "");
      send.disabled = draft.tooLarge;
      return draft;
    }
    showBooks();
    update();
    dialog.querySelector<HTMLElement>(".postbox-scroll")!.onchange = async event => {
      const el = event.target as HTMLInputElement;
      if (el.matches(".post-book input")) {
        const choice = choices[Number(el.value)]!;
        if (pickingNotes) choice.asNote = el.checked;
        else {
          choice.selected = el.checked;
          if (!el.checked) choice.asNote = false;
        }
        choice.row.classList.toggle("is-note",choice.asNote);
      }
      if (event.target === sender) {
        sender.disabled = send.disabled = true;
        try { context = sender.value === "0" ? initial : await materials(authors[Number(sender.value)]!.name); }
        catch { sender.value = "0"; context = initial; notice("인물 기억을 읽지 못해 현재 봇으로 돌아왔어요."); }
        finally { sender.disabled = false; }
      }
      if (send.isConnected && !sender.disabled) update();
    };
    async function deliver(draft: ReturnType<typeof composeLetter>, author: string) {
      page("새 편지 받기",`<div class="postbox-empty"><b>${esc(author)}의 편지를 기다리고 있어요…</b>
        <small>우체통을 닫아도 도착한 편지는 자동으로 보관해요.</small></div>`);
      const body = await writeChristmasLetter(state,draft);
      await save({id:crypto.randomUUID(),bot,chat,sender:author,recipient,body,createdAt:Date.now()});
    }
    action = async id => {
      if (id !== "generate" || send.disabled) return;
      const draft = update();
      const author = context.sender;
      const form = dialog.querySelector<HTMLElement>(".postbox-scroll")!;
      form.inert = send.disabled = true;
      const [fresh,now] = await Promise.all([readSetupHost(),settings()]);
      const latest = fresh.chatId === chatId ? await readTurns(fresh.chat) : [];
      if (!dialog.open || !sameServer() || fresh.chatId !== chatId || state.current?.chatId !== chatId ||
        resolveUserPersonaName(now,fresh.chat) !== resolveUserPersonaName(db,host.chat) ||
        letterLimit(now) !== limit || fresh.character?.chaId !== host.character?.chaId ||
        (useBotNote?.checked && String(fresh.character?.translatorNote ?? "").trim() !== botNote) ||
        JSON.stringify(latest) !== JSON.stringify(turns)) {
        notice("채팅이나 설정이 바뀌었어요. 우체통을 다시 열어 주세요."); return;
      }
      const delivery = deliver(draft,author);
      deliveries.set(state,delivery);
      try { await delivery; }
      finally { deliveries.delete(state); }
    };
  }
  function failedDelivery(error: unknown) {
    page("새 편지 받기", error instanceof AuxiliaryModelTimeoutError
      ? `Risu 보조 모델이 ${LETTER_TIMEOUT_MINUTES}분 안에 편지를 완성하지 못했어요. 잠시 후 다시 시도해 주세요.`
      : "편지를 받지 못했어요. 진행 중인 대화와 Risu 보조 모델 설정을 확인해 주세요.","",backToInbox);
  }
  async function run(id: string) {
    if (busy) return;
    busy = true;
    try {
      if (id === "inbox") await inbox();
      else await action?.(id);
    } catch (error) {
      if (id === "generate") failedDelivery(error);
      else page("크리스마스 우체통","자료를 불러오지 못했어요. 채팅과 서버 연결을 확인해 주세요.", "", backToInbox);
    } finally { busy = false; }
  }
  dialog.addEventListener("click", event => {
    const id = (event.target as Element).closest<HTMLElement>("[data-mail]")?.dataset.mail;
    if (id === "close" || event.target === dialog) dialog.close();
    else if (id) void run(id);
  });
  dialog.addEventListener("close", () => dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
  void run("inbox");
}
