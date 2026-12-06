/** Home keeps scene selection/provenance and its two quote pickers, not reader bodies. */
export function dashboardHomeMemory(memory: Record<string, any>): Record<string, any> {
  const item = Object.fromEntries([
    'id','cardShape','memoryKey','recognitionOnly','type','title','participants','story_time','story_time_normalized',
    'locations','landmark','landmarkKinds','evidence_json','active','bookmarked','capsule_parent_id',
    'source_ordinal','source_end_ordinal','created_revision','created_at','updated_at',
  ].filter(key => memory[key] !== undefined).map(key => [key, memory[key]]));
  const lines: any[] = memory.keyDialogues ?? [];
  const first = lines.findIndex(line => String(line.text ?? '').trim());
  const visible = lines.findIndex(line => !line.hidden && String(line.text ?? '').trim());
  return { ...item,
    // Preserve every message ID and the original dialogue indexes. Daily candidates use
    // these IDs for play dates; home and today's memory use different quote pickers.
    keyDialogues: lines.map((line, index) => ({ messageId: line.messageId,
      ...(index === first || index === visible ? { speaker: line.speaker, text: line.text, hidden: line.hidden } : {}) })),
    sections: (memory.sections ?? []).map((section: any) => ({ sourceMessageIds: section.sourceMessageIds })),
  };
}
