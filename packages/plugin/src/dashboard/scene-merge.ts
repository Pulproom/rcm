import { dialogItems } from "./film/sheet.js";
import { MAX_MERGEABLE_SCENES, type ContiguousSceneMergeValidation } from '@rcm/shared';
import { btn, selectionBar } from './film/ui.js';

export function sceneMergeConfirmation(scenes: Array<{ slug: string; title: string }>): string {
  return `${dialogItems(scenes.map((scene) => ({ title: scene.title, sub: scene.slug })))}<p class="sub">세부 기억·주요 대사·비밀 권한·현재 상태 연결은 그대로 유지되고, AI가 제목과 줄거리만 자연스럽게 하나로 정리해요.</p>`;
}

export function sceneMergeSelectionBar(count: number, check: ContiguousSceneMergeValidation, mergeBusy = false): string {
  let hint = "";
  if (mergeBusy) {
    hint = "AI가 제목과 줄거리를 하나로 합치고 있어요…";
  } else if (count > 0) {
    if (check.ok) hint = "연속된 장면이에요 · 세부·대사는 그대로 유지돼요";
    else if (check.reason === "need_two") hint = "연속된 장면 2개 이상 고르면 합칠 수 있어요";
    else if (check.reason === "not_contiguous") hint = "타임라인에서 연속된 장면만 합칠 수 있어요";
    else if (check.reason === "mixed_dated_undated") hint = "날짜가 있는 장면과 없는 장면은 따로 합칠 수 있어요";
    else if (check.reason === "too_many") hint = `한 번에 최대 ${MAX_MERGEABLE_SCENES}개까지 합칠 수 있어요`;
    else hint = "일반 활성 장면만 합칠 수 있어요";
  }
  return selectionBar({
    title: `${count}개 선택`,
    hint,
    verbs: btn("선택 취소", { kind: "quiet", action: "timeline-memory-select", disabled: mergeBusy })
      + btn(mergeBusy ? "합치는 중…" : "합치기", { kind: "primary", action: "merge-scenes", disabled: mergeBusy || !check.ok }),
  });
}
