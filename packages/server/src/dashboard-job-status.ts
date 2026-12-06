import type { RcmDatabase } from './db.js';

/** Read the small status inputs once, without copying job sources/checkpoints to JS. */
export function dashboardJobStatus(db: RcmDatabase, chatId: string, overview = false) {
  // Completed history is needed only while an active backfill progress meter is on screen.
  const activeBackfill = overview && Boolean(db.prepare(`SELECT 1 FROM jobs WHERE chat_id=? AND status IN ('queued','leased')
    AND json_extract(payload_json,'$.backfillRunId') IS NOT NULL LIMIT 1`).get(chatId));
  const rows = (db.prepare(`SELECT rowid AS sequence,type,status,created_at,updated_at,
    json_extract(payload_json,'$.backfillRunId','$.pipelineStage','$.operationStage','$.pipelineManualRetry',
      '$.pipelineRetryAttempt','$.pipelineMaxAttempts','$.operationStageOrdinal','$.operationStageTotal',
      '$.llmCallStats.total','$.llmCallStats.repairs') AS summary
    FROM jobs WHERE chat_id=? ${overview && !activeBackfill ? "AND status IN ('queued','leased','failed')" : ""} ORDER BY created_at DESC,rowid DESC`).all(chatId) as Array<{
      sequence: number; type: string; status: string; created_at: number; updated_at: number; summary: string;
    }>).map(row => ({ ...row, values: JSON.parse(row.summary) as any[] }));
  const active = (row: typeof rows[number]) => ['queued','leased'].includes(row.status);
  const done = (row: typeof rows[number]) => ['done','archived'].includes(row.status);
  const failed = (row: typeof rows[number]) => row.status === 'failed';
  const progress = (items: typeof rows) => ({ total: items.length, processed: items.filter(done).length, failed: items.filter(failed).length });
  const tasks = rows.filter(row => row.type !== 'quiz');
  const latest = rows.find(row => ['initial_calibration','extract','episode','ledger_consistency','relationship_projection','story_consolidation'].includes(row.type) && row.values[0] != null);
  const latestBackfill = latest ? { runId: latest.values[0], createdAt: latest.created_at } : undefined;
  const run = latestBackfill?.runId ? rows.filter(row => row.values[0] === latestBackfill.runId) : [];
  const groups = rows.filter(row => ['extract','episode','social_backfill'].includes(row.type));
  const projections = run.filter(row => row.type === 'relationship_projection');
  const stories = run.filter(row => row.type === 'story_consolidation');
  const pipeline = (latestBackfill?.runId ? run : rows).filter(active).sort((a,b) => Number(b.status === 'leased')-Number(a.status === 'leased')
    || Number(b.values[1] === 'retrying')-Number(a.values[1] === 'retrying') || a.created_at-b.created_at || a.sequence-b.sequence)[0];
  const terminal = (items: typeof rows) => items.filter(row => done(row) || failed(row)).length;
  return {
    jobs: { queued: tasks.filter(active).length, completed: tasks.filter(done).length,
      lastCompleted: tasks.filter(done).reduce<number | null>((value,row) => Math.max(value ?? -Infinity,row.updated_at),null),
      failed: tasks.filter(failed).length,
      blockingFailed: rows.filter(row => failed(row) && ['extract','audit_retry','episode','social_backfill','initial_calibration'].includes(row.type)).length,
      advisoryFailed: rows.filter(row => failed(row) && ['ledger_consistency','relationship_projection','story_consolidation'].includes(row.type)).length },
    latestBackfill,
    groupProgress: progress(latestBackfill?.runId ? groups.filter(row => row.values[0] === latestBackfill.runId) : groups),
    taskProgress: progress(rows.filter(row => ['extract','episode','social_backfill','audit_retry','ledger_consistency','relationship_projection','story_consolidation'].includes(row.type))),
    downstreamJobs: { projectionTotal: projections.length, projectionProcessed: terminal(projections), projectionJobs: projections.filter(active).length, projectionFailed: projections.filter(failed).length,
      storyTotal: stories.length, storyProcessed: terminal(stories), storyJobs: stories.filter(active).length, storyFailed: stories.filter(failed).length },
    activePipeline: pipeline ? { stage: pipeline.values[1] ?? pipeline.values[2], manualRetry: Number(pipeline.values[3]), retryAttempt: pipeline.values[4], retryMax: pipeline.values[5],
      groupOrdinal: pipeline.type === 'extract' ? pipeline.values[6] : null, groupTotal: pipeline.type === 'extract' ? pipeline.values[7] : null } : undefined,
    ledgerProgress: { ...progress(run.filter(row => row.type === 'ledger_consistency')), processed: terminal(run.filter(row => row.type === 'ledger_consistency')) },
    ledgerBarrierActive: run.some(row => active(row) && ['extract','episode','ledger_consistency'].includes(row.type)),
    callProgress: { total: run.reduce((sum,row) => sum + Number(row.values[8] ?? 0),0), repairs: run.reduce((sum,row) => sum + Number(row.values[9] ?? 0),0), active: run.filter(active).length },
  };
}
