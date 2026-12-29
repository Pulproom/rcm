import { estimateTokens, LETTER_OCCASIONS, type LetterOccasion, type ChristmasLetter, type LetterContext, type LetterHeader } from "@rcm/shared";
import type { RuntimeState } from "../types.js";
import type { ServerClient } from "../api-client.js";
import { loadSetupPicker, readSetupHost, translatorLore } from "../setup-sources.js";
import { resolveUserPersona } from "../persona.js";
import { AuxiliaryModelTimeoutError } from "../worker.js";
import { composeLetter, EmptyLetterError, LetterDuringChatError, LETTER_TIMEOUT_MINUTES, letterLimit, recentLetterTurns, writeChristmasLetter } from "../christmas-letter.js";
import { triggerBackupDownload } from "./data-actions.js";
import { letterHtmlFile, letterPaper, occasionNames, paperClass } from "./letter-paper.js";
import { escapeHtml as esc, icon, seg } from "./film/ui.js";

declare const __RCM_EARLY_NEW_YEAR__: boolean;
const earlyNewYear = typeof __RCM_EARLY_NEW_YEAR__ !== "undefined" && __RCM_EARLY_NEW_YEAR__;

/** Local calendar, independent of the story clock and snow preferences. */
export function availableLetters(now: Date, early = earlyNewYear): LetterOccasion[] {
  if (now.getMonth() === 0) return ["new-year"];
  if (now.getMonth() !== 11) return [];
  return now.getDate() >= 30 || (early && now.getFullYear() === 2026) ? ["christmas","new-year"] : ["christmas"];
}

const path = "/v1/christmas-mail";
type PendingLetter = { server: string; token: string; letter: ChristmasLetter; saving: Promise<ChristmasLetter | null> };
const unsaved = new WeakMap<RuntimeState, PendingLetter>();
const deliveries = new WeakMap<RuntimeState, Promise<void>>();
const date = (letter: LetterHeader) => new Date(letter.createdAt).toLocaleDateString("ko-KR");
const time = (letter: LetterHeader) => new Date(letter.createdAt).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",hour12:false});
const button = (action: string, label: string, style = "") =>
  `<button type="button" class="${style}" data-mail="${action}">${label}</button>`;
const backToInbox = button("inbox","목록");

export function openChristmasMail(state: RuntimeState, client: ServerClient, chatId: string | undefined,
  persona: string | null, authors: LetterContext["people"], capabilities: {christmasMail?: boolean; newYearMail?: boolean} | undefined,
  confirmDelete: (title: string, sub: string) => Promise<boolean>) {
  const dialog = document.createElement("dialog");
  dialog.className = "postbox";
  dialog.setAttribute("aria-label", "우체통");
  const server = state.settings.serverUrl;
  const token = state.settings.serverToken;
  const sameServer = () => server === state.settings.serverUrl && token === state.settings.serverToken;
  const request = async <T>(url: string, init?: RequestInit, timeoutMs?: number) => {
    if (!sameServer()) throw new Error("Server changed");
    return client.request<T>(url,init,timeoutMs);
  };
  const current = state.current;
  const bot = current?.characterName || "캐릭터";
  const recipient = current?.identityHints.userPersonaName || persona || "당신";
  const chat = current?.chatTitle || "채팅";
  const canCompose = Boolean(chatId && current?.chatId === chatId);
  let filter: "all" | LetterOccasion = "all";
  let headers: LetterHeader[] | undefined;
  let busy = false;
  let action: ((id: string) => Promise<void>) | undefined;

  function page(title: string, body: string, footer = "", leading = "") {
    action = undefined;
    dialog.classList.remove("postbox-reading");
    dialog.setAttribute("aria-label","우체통");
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
  function read(letter: ChristmasLetter, pending?: PendingLetter) {
    const content = letterPaper(letter);
    if (!content) return page("우체통", "이 편지에는 표시할 본문이 없어요.", "", backToInbox);
    dialog.classList.add("postbox-reading");
    dialog.setAttribute("aria-label",letter.sender+"의 "+occasionNames[letter.occasion ?? "christmas"]+" 편지");
    dialog.innerHTML = `<article class="${paperClass(letter)}">
      <div class="letter-tools">
        <button type="button" class="letter-tool letter-download" data-mail="download" title="HTML로 저장" aria-label="편지를 HTML로 저장">${icon("download")}</button>
        <button type="button" class="letter-tool letter-close" data-mail="inbox" aria-label="편지 목록으로 돌아가기">${icon("close")}</button>
      </div>
      ${content}
      ${pending ? '<div class="letter-actions" role="status">우체통에 보관 중…</div>' : ""}
    </article>`;
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLButtonElement>(".letter-close")?.focus({preventScroll:true});
    if (pending) {
      const status = dialog.querySelector(".letter-actions")!;
      void pending.saving.then(saved => {
        if (!status.isConnected) return;
        if (saved) return status.remove();
        status.innerHTML = button("save","저장 다시 시도","postbox-primary");
        notice("보관을 확인하지 못했어요. 다시 저장해도 모델을 호출하지 않아요.");
      });
    }
    action = async id => {
      if (id === "download") {
        const {filename,html} = letterHtmlFile(letter);
        triggerBackupDownload(new Blob([html], {type:"text/html;charset=utf-8"}), filename);
      }
      if (id === "save" && pending) save(letter);
    };
  }
  function remember({body: _body, ...header}: ChristmasLetter) {
    if (headers && !headers.some(item => item.id === header.id)) headers.unshift(header);
  }
  function save(letter: ChristmasLetter) {
    const saving = request<ChristmasLetter>(path,{method:"POST",body:JSON.stringify(letter)}).then(saved => {
      if (unsaved.get(state)?.letter === letter) unsaved.delete(state);
      remember(saved);
      return saved;
    }, () => null);
    const pending = {server,token,letter,saving};
    unsaved.set(state,pending);
    read(letter,pending);
  }
  async function inbox() {
    if (!capabilities?.christmasMail) return page("우체통","우체통을 열려면 RCM 서버를 업데이트해 주세요.");
    const delivery = deliveries.get(state);
    if (delivery) {
      page("우체통",`<div class="postbox-empty"><b>편지를 기다리고 있어요…</b></div>`);
      try { await delivery; }
      catch (error) { return failedDelivery(error); }
      if (!dialog.open) return;
    }
    if (!sameServer()) return page("우체통","서버 설정이 바뀌었어요. 우체통을 다시 열어 주세요.");
    const draft = unsaved.get(state);
    const pending = draft?.server === server && draft.token === token ? draft : undefined;
    if (pending && delivery) return read(pending.letter,pending);
    const retry = pending ? button("pending","보관 중인 편지 열기","postbox-primary") : "";
    if (!headers) {
      page("우체통","편지를 불러오고 있어요…");
      try { headers = await request<LetterHeader[]>(path,{},5000); }
      catch {
        page("우체통","편지 목록을 불러오지 못했어요.",(pending ? button("pending","완성된 편지 열기") : "") + button("inbox","다시 불러오기","postbox-primary"));
        action = async id => { if (id === "pending" && pending) read(pending.letter,pending); };
        return;
      }
    }
    // A background save may finish while a row is being opened or deleted.
    const items = headers.slice();
    const compose = !availableLetters(new Date()).length ? "<small>다음 편지가 도착할 날을 기다리고 있어요.</small>"
      : canCompose ? button("compose","새 편지 받기","postbox-primary") : "";
    const tabs = ["all", ...LETTER_OCCASIONS] as const;
    const filters = seg("편지 종류", tabs.map(value => ({
      value, label:value === "all" ? "전체" : occasionNames[value], pressed:filter === value, data:{mail:"filter-"+value},
    })));
    page("우체통", filters + '<div class="postbox-list"></div>',
      `<small>같은 RCM 서버의 모든 채팅에서 함께 읽어요.<br>채팅을 지워도 편지는 여기에 남아요.</small>${retry || compose}`,
      items.length ? button("edit","편집") : "");
    const showRows = () => {
      const rows = items.map((l,i) => {
        const occasion = l.occasion ?? "christmas";
        if (filter !== "all" && filter !== occasion) return "";
        return `<div class="postbox-item">
          ${button("read-"+i,`<span><b>${esc(l.sender)}의 ${occasionNames[occasion]} 편지</b>
            <small>${esc(l.bot)} · ${esc(l.chat)}</small></span><small>${date(l)}<span class="postbox-time">${time(l)}</span></small>${icon("chevron")}`,"postbox-row")}
          <button type="button" data-mail="delete-${i}" class="postbox-delete" aria-label="${esc(l.sender)}의 ${occasionNames[occasion]} 편지 삭제 · ${esc(l.chat)} · ${date(l)} ${time(l)}">삭제</button>
        </div>`;
      }).join("");
      const empty = filter === "all" ? "아직 우체통이 비어 있어요" : "아직 받은 "+occasionNames[filter]+" 편지가 없어요";
      dialog.querySelector(".postbox-list")!.innerHTML = rows || `<div class="postbox-empty"><b>${empty}</b></div>`;
    };
    showRows();
    if (pending) {
      const open = dialog.querySelector('[data-mail="pending"]')!;
      void pending.saving.then(saved => {
        if (saved) remember(saved);
        if (!open.isConnected) return;
        if (!saved) { open.textContent = "보관을 확인하지 못한 편지 열기"; return; }
        void inbox();
      });
    }
    action = async id => {
      const tab = tabs.find(value => id === "filter-"+value);
      if (tab) {
        filter = tab;
        dialog.querySelectorAll<HTMLButtonElement>(".seg button").forEach(b => b.setAttribute("aria-pressed",String(b.dataset.value === tab)));
        showRows();
        return;
      }
      if (id === "edit") {
        const edit = dialog.querySelector<HTMLButtonElement>('[data-mail="edit"]')!;
        const editing = dialog.querySelector(".postbox-scroll")!.classList.toggle("is-editing");
        edit.textContent = editing ? "완료" : "편집";
      }
      if (id.startsWith("delete-")) {
        const letter = items[Number(id.slice(7))]!;
        const kind = occasionNames[letter.occasion ?? "christmas"];
        if (!await confirmDelete(letter.sender, `${kind} 편지 · ${letter.chat} · ${date(letter)} ${time(letter)}`)) return;
        await request(path + "/" + encodeURIComponent(letter.id),{method:"DELETE"});
        headers = headers!.filter(item => item.id !== letter.id);
        await inbox();
      }
      if (id === "pending" && pending) read(pending.letter,pending);
      if (id === "compose") {
        const options = availableLetters(new Date());
        if (!options.length) return inbox();
        if (options.length === 1) return prepare(options[0]!);
        page("새 편지 받기", `<section>${options.map(kind => button(kind, occasionNames[kind]+" 편지"+icon("chevron"),"postbox-row")).join("")}</section>`, "", backToInbox);
        action = async choice => {
          const kind = options.find(value => value === choice);
          if (kind) await prepare(kind);
        };
      }
      if (id.startsWith("read-")) read(await request<ChristmasLetter>(path+"/"+encodeURIComponent(items[Number(id.slice(5))]!.id)));
    };
  }
  async function prepare(occasion: LetterOccasion) {
    if (occasion === "new-year" && !capabilities?.newYearMail) {
      return page("신년 편지", "신년 편지를 받으려면 RCM 서버를 업데이트해 주세요.", "", backToInbox);
    }
    if (!chatId || !canCompose) return;
    if (!authors.length) return page("새 편지 받기","편지를 보낼 주연이 없어요. 인물 목록에서 받는 사람 외에 한 명을 주연으로 지정해 주세요.","",backToInbox);
    page("새 편지 받기","카드와 기억을 불러오고 있어요…","",backToInbox);
    const materials = async (sender: string) => {
      const result = await request<LetterContext>("/v1/chats/"+encodeURIComponent(chatId)+"/christmas-letter?"+
        new URLSearchParams({sender,recipient:persona || recipient}));
      if (!result.people.some(p => p.name === sender)) throw new Error("Sender unavailable");
      return result;
    };
    const settings = () => risuai.getDatabase(["maxContext","maxResponse","personas","selectedPersona"]);
    const [picker,initial,host,db] = await Promise.all([loadSetupPicker(state,chatId),
      authors.length === 1 ? materials(authors[0]!.name) : undefined,readSetupHost(),settings()]);
    const personaSource = picker.items.find(item => item.kind === "persona");
    const samePersona = (database: typeof db, chat: typeof host.chat) => {
      const active = resolveUserPersona(database, chat);
      return active.name === current?.identityHints.userPersonaName && active.prompt === (personaSource?.raw ?? "");
    };
    if (picker.fallback || host.chatId !== chatId || !samePersona(db,host.chat))
      throw new Error("Card unavailable");
    const description = picker.items.find(item => item.kind === "description")?.parsed.trim() || "";
    const personaDescription = personaSource?.parsed.trim() || "";
    const botNote = String(host.character?.translatorNote ?? "").trim();
    const lore = picker.items.filter(item => item.kind === "lore" && item.parsed.trim());
    const preferred = state.settings.translationUseLoreNote ? translatorLore(picker.items,state.settings.translationLoreNoteName) : undefined;
    const readTurns = (chat: any) => recentLetterTurns(chat,recipient,state.settings.canonicalizationPolicy);
    const turns = await readTurns(host.chat);
    const limit = letterLimit(db);
    let context = initial;
    const options = (initial ? "" : '<option value="" disabled selected>주연 선택</option>') +
      authors.map(p => `<option value="${esc(p.name)}">${esc(p.displayName || p.name)}</option>`).join("");
    const books = lore.map((l,i) => `<label class="post-book"><input type="checkbox" value="${i}"><span>${esc(l.name)}
      <small>${esc([l.group,l.folder].filter(Boolean).join(" · "))} · 약 ${l.tokens.toLocaleString()}토큰</small></span></label>`).join("");
    page("새 편지 받기",`<section><label>보내는 사람<select id="post-sender">${options}</select></label>
      <div>받는 사람<b>${esc(recipient)}</b></div><small>${esc(bot)} · ${esc(chat)}</small></section>
      <section>
      <div>최근 대화<select id="post-turns" aria-label="최근 대화">${[3,4,5].map(n => `<option value="${n}">${n}턴</option>`).join("")}</select></div>
      <small id="post-count"></small>
      ${botNote ? `<label class="post-note"><input type="checkbox" id="post-bot-note"><span>번역가의 노트 · 봇 카드
        <small>말투와 호칭, 이름 표기 참고 · 약 ${estimateTokens(botNote).toLocaleString()}토큰</small></span></label>` : ""}</section>
      <section class="post-books"><div class="post-books-head"><strong><span id="post-kind">로어북 선택</span> <span id="post-selected"></span></strong>
        <button type="button" id="post-notes" hidden>번역 노트 지정</button></div>
      ${lore.length > 8 ? '<input type="search" placeholder="이름이나 폴더 검색" aria-label="로어북 검색">' : ""}
      ${books || "<small>선택할 로어북이 없어요.</small>"}</section>
      ${picker.unparsed ? "<small>이 환경에서는 카드와 로어북 원문을 사용해요.</small>" : ""}`,
      `<small id="post-cost" aria-live="polite"></small><small>Risu 보조 모델을 호출해요.</small>
      ${button("generate",occasionNames[occasion]+" 편지 받기","postbox-primary")}`,backToInbox);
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
      notes.hidden = !selected.length;
      const total = pickingNotes ? selected.length - settingsLore.length : selected.length;
      dialog.querySelector("#post-selected")!.textContent = total ? total + "개" : "";
      if (!context) {
        send.disabled = true;
        dialog.querySelector("#post-count")!.textContent = "";
        dialog.querySelector("#post-cost")!.textContent = sender.disabled ? "인물 기억을 불러오고 있어요…" : "보내는 사람을 선택해 주세요.";
        return;
      }
      const draft = composeLetter({occasion,context,recipient,description,persona:personaDescription,limit,turns:turns.slice(-Number(count.value)),
        lore:settingsLore,translatorNotes});
      dialog.querySelector("#post-count")!.textContent = [
        description && "봇 설명",personaDescription && "페르소나",draft.story && "줄거리", draft.memories && "기억 "+draft.memories+"개",
        draft.current && "현재",draft.relationships && "관계", "최근 "+draft.turns+"턴",
        translatorNotes.length && "번역\u00a0노트\u00a0"+translatorNotes.length+"개",
      ].filter(Boolean).join(" · ");
      dialog.querySelector("#post-cost")!.textContent = `입력 약 ${draft.tokens.toLocaleString()} / ${limit.toLocaleString()}토큰` +
        (draft.tooLarge ? " · 카드, 페르소나, 로어북이나 번역 노트를 줄여 주세요." : "");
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
        sender.disabled = true;
        context = undefined;
        dialog.querySelector("footer [role=alert]")?.remove();
        update();
        try { context = await materials(sender.value); }
        catch {
          if (!send.isConnected) return;
          sender.value = "";
          notice("인물 기억을 읽지 못했어요. 보내는 사람을 다시 선택해 주세요.");
        }
        finally { sender.disabled = false; }
      }
      if (send.isConnected && !sender.disabled) update();
    };
    async function deliver(draft: ReturnType<typeof composeLetter>, author: string) {
      page("새 편지 받기",`<div class="postbox-empty"><b>${esc(author)}의 편지를 기다리고 있어요…</b>
        <small>우체통을 닫아도 도착한 편지는 자동으로 보관해요.</small></div>`);
      const body = await writeChristmasLetter(state,draft);
      save({id:crypto.randomUUID(),occasion,bot,chat,sender:author,recipient,body,createdAt:Date.now()});
    }
    action = async id => {
      if (id !== "generate" || send.disabled) return;
      if (!availableLetters(new Date()).includes(occasion)) {
        return page("새 편지 받기", "이 편지를 받을 수 있는 기간이 끝났어요.", "", backToInbox);
      }
      const draft = update();
      if (!draft || draft.tooLarge || !context) return;
      const author = context.sender;
      const form = dialog.querySelector<HTMLElement>(".postbox-scroll")!;
      form.inert = send.disabled = true;
      const [fresh,now] = await Promise.all([readSetupHost(),settings()]);
      const latest = fresh.chatId === chatId ? await readTurns(fresh.chat) : [];
      if (!dialog.open || !sameServer() || fresh.chatId !== chatId || state.current?.chatId !== chatId ||
        !samePersona(now,fresh.chat) ||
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
    if (error instanceof LetterDuringChatError) {
      return page("새 편지 받기", "지금은 채팅 답변을 작성 중이에요. 답변이 끝나면 다시 시도해 주세요.", "", backToInbox);
    }
    if (error instanceof EmptyLetterError) {
      return page("새 편지 받기", "응답에 편지 본문이 없어 저장하지 않았어요. 다시 시도해 주세요.", "", backToInbox);
    }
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
      else page("우체통","자료를 불러오지 못했어요. 채팅과 서버 연결을 확인해 주세요.", "", backToInbox);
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
