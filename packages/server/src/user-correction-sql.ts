/** Source cleanup/rollback never revokes a user's correction, regardless of lock. */
export const UNCORRECTED_SQL = "user_edit_ordinal IS NULL AND auto_locked=0";

/** Parents must survive automatic replacement while any of their lines is user-owned. */
export function memoryHasLineCorrectionSql(alias='memories'):string {
  return `EXISTS(SELECT 1 FROM memory_details corrected WHERE corrected.chat_id=${alias}.chat_id AND corrected.memory_id=${alias}.id AND (corrected.user_edited=1 OR corrected.user_hidden=1 OR corrected.original_text IS NOT NULL
      OR corrected.id IN (SELECT key FROM json_each(COALESCE((SELECT value FROM server_meta WHERE key='detail_access_edits:' || ${alias}.chat_id),'{}')))))
    OR EXISTS(SELECT 1 FROM memory_dialogues corrected WHERE corrected.chat_id=${alias}.chat_id AND corrected.memory_id=${alias}.id AND (corrected.user_edited=1 OR corrected.user_hidden=1))
    OR EXISTS(SELECT 1 FROM relationship_events corrected WHERE (corrected.source_memory_id=${alias}.id
      OR corrected.source_detail_id IN (SELECT id FROM memory_details WHERE chat_id=${alias}.chat_id AND memory_id=${alias}.id)) AND (corrected.user_edited=1 OR corrected.user_hidden=1))`;
}
