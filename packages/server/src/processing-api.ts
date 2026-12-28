import type { Hono } from "hono";
import { z } from "zod";
import type { RcmDatabase } from "./db.js";
import { assertUserChat } from "./chat-work.js";
import { recordTranslationCall } from "./processing-records.js";
import { readProcessingHistory, readProcessingToday, readProcessingUnit, readProcessingCalls, readTranslationCalls } from './processing-history.js';

export function registerProcessingRoutes(app: Hono, db: RcmDatabase): void {
  const processingQuery = z.object({ offset:z.coerce.number().int().min(0).max(100_000).default(0),
    translationOffset:z.coerce.number().int().min(0).max(100_000).default(0),
    timezoneMinutes:z.coerce.number().int().min(-840).max(840).default(0) });
  app.get('/v1/chats/:id/processing', context => {
    const query=processingQuery.parse(context.req.query());
    return context.json(readProcessingHistory(db,{chatId:context.req.param('id'),...query}));
  });
  app.get('/v1/processing', context => context.json(readProcessingHistory(db,processingQuery.parse(context.req.query()))));
  app.get('/v1/processing/today', context => {
    const query=processingQuery.parse(context.req.query()),chatId=context.req.query('chatId');
    if(chatId) assertUserChat(db,chatId);
    return context.json(readProcessingToday(db,chatId,query.timezoneMinutes));
  });
  app.get('/v1/chats/:id/processing/runs/:runId',context=>{
    const query=processingQuery.parse(context.req.query());
    const unit=readProcessingUnit(db,context.req.param('id'),`run:${context.req.param('runId')}`,query.offset);
    return unit?context.json(unit):context.json({error:'Run not found'},404);
  });
  app.get('/v1/chats/:id/processing/jobs/:jobId',context=>{
    const unit=readProcessingUnit(db,context.req.param('id'),`job:${context.req.param('jobId')}`);
    return unit?context.json(unit):context.json({error:'Job not found'},404);
  });
  app.get('/v1/chats/:id/processing/jobs/:jobId/calls',context=>{
    const query=processingQuery.parse(context.req.query());
      if(!db.prepare('SELECT 1 FROM processing_jobs WHERE id=? AND chat_id=? UNION ALL SELECT 1 FROM jobs WHERE id=? AND chat_id=?').get(context.req.param('jobId'),context.req.param('id'),context.req.param('jobId'),context.req.param('id'))) return context.json({error:'Job not found'},404);
    return context.json(readProcessingCalls(db,context.req.param('jobId'),query.offset));
  });
  app.get('/v1/processing/translations/:day',context=>{
    const query=processingQuery.parse(context.req.query()),chatId=context.req.query('chatId'),day=context.req.param('day');
    if(chatId) assertUserChat(db,chatId);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(`${day}T00:00:00Z`))) return context.json({error:'Invalid day'},400);
    return context.json(readTranslationCalls(db,chatId,day,query.timezoneMinutes,query.offset));
  });
  app.post('/v1/chats/:id/processing/translations',async context=>{
    if(!db.prepare('SELECT 1 FROM chats WHERE id=?').get(context.req.param('id'))) return context.json({code:'CHAT_NOT_FOUND',error:'Chat not found'},404);
    const record=z.object({id:z.string().uuid(),slot:z.enum(['model','static','memory','otherAx','translate','emotion','submodel']),
      model:z.string().max(200).optional(),provider:z.string().max(200).optional(),
      startedAt:z.number().int().min(Date.now()-86_400_000).max(Date.now()+60_000),durationMs:z.number().int().min(0).max(3_600_000),
      itemCount:z.number().int().min(1).max(500),completedItems:z.number().int().min(0).max(500).optional(),outcome:z.enum(['succeeded','failed']),
      usage:z.record(z.string(),z.number().nonnegative()).optional(),code:z.string().regex(/^[A-Z][A-Z0-9_]{0,79}$/).optional()}).strict().parse(await context.req.json());
    if((record.completedItems??0)>record.itemCount)return context.json({error:'Invalid completed item count'},400);
    recordTranslationCall(db,{...record,chatId:context.req.param('id'),site:'risu',failure:record.code?{code:record.code}:undefined});
    return context.json({ok:true});
  });
}
