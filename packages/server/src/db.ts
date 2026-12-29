import { repairSourceCoverage } from './source-coverage.js';
import { repairAbbreviationEvidence } from './abbreviation-evidence-repair.js';
import { backfillLegacyParticipantAccess } from "./access-migration.js";
import { installSetupStorageGuards, migrateSetupStorage, reconcileSetupQueue } from "./setup-storage.js";
import { installStateCorpusTracking, removePersistentStateCorpusTracking } from "./state-corpus-revision.js";
import { migrateTranslationKeys } from "./translation-cache.js";
import Database from "better-sqlite3";
import { migrateMemoryGaps } from './gap-recovery.js';
import { repairInheritedRevisions } from './lineage-revisions.js';
import * as sqliteVec from "sqlite-vec";
import { randomUUID } from "node:crypto";
import { isInitialCalibrationMemory, processingRunId } from "@rcm/shared";
import { refreshAlbumSummaries } from "./album-summary.js";
import { snapshotBeforeMigration } from "./db-snapshot.js";
import { cleanupUnsupportedEntities } from "./entity-cleanup.js";
import { processingSchema, migrateLegacyProcessingRecords, repairProcessingOwnership } from "./processing-records.js";

export type RcmDatabase = Database.Database;
export const DATABASE_SCHEMA_VERSION = 71 as const;

const entityColorColumn = "color TEXT CHECK(color IS NULL OR color GLOB '#[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]')";

const albumSchema = `
-- Albums are independent snapshots: source_chat_id deliberately has no chat FK.
CREATE TABLE IF NOT EXISTS albums (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  source_chat_id TEXT,
  source_available INTEGER NOT NULL CHECK(source_available IN (0,1)),
  document_json TEXT NOT NULL,
  summary_json TEXT,
  revision INTEGER NOT NULL CHECK(revision > 0),
  cover_photo_id TEXT,
  period_label TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_albums_updated ON albums(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_albums_source ON albums(source_chat_id);
CREATE TABLE IF NOT EXISTS album_photos (
  id TEXT PRIMARY KEY,
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  mime TEXT NOT NULL,
  ext TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  bytes INTEGER NOT NULL,
  source TEXT NOT NULL CHECK(source IN ('upload','inlay')),
  inlay_id TEXT,
  public_url TEXT,
  caption TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(album_id, inlay_id)
);
CREATE TABLE IF NOT EXISTS album_versions (
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL,
  document_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(album_id, revision)
);

`;

const schema = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS server_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Holds can precede the first sync, so this chat-owned setting has no chat FK.
CREATE TABLE IF NOT EXISTS chat_work_state (
  chat_id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1))
);

CREATE TABLE IF NOT EXISTS chats (
  id TEXT PRIMARY KEY,
  rebuilt_contract TEXT,
  chat_title TEXT,
  character_id TEXT NOT NULL,
  profile TEXT NOT NULL CHECK(profile IN ('companion','simulation')),
  include_user_messages INTEGER NOT NULL DEFAULT 1,
  extraction_group_turns INTEGER NOT NULL DEFAULT 6,
  edit_protection_turns INTEGER NOT NULL DEFAULT 2,
  normalization_policy_json TEXT NOT NULL DEFAULT '{"useLightboard":false,"useGigaTrans":false,"customRules":[]}',
  completed_turn_count INTEGER NOT NULL DEFAULT 0,
  memory_language TEXT NOT NULL DEFAULT 'en' CHECK(memory_language IN ('en','ko','ja','zh')),
  pending_memory_language TEXT CHECK(pending_memory_language IS NULL OR pending_memory_language IN ('en','ko','ja','zh')),
  post_extraction_review INTEGER NOT NULL DEFAULT 0,
  is_internal INTEGER NOT NULL DEFAULT 0,
  ingestion_state TEXT NOT NULL DEFAULT 'managed' CHECK(ingestion_state IN ('historical_pending','managed','cleared')),
  revision INTEGER NOT NULL DEFAULT 0,
  static_hash TEXT,
  static_json TEXT,
  relationship_setup_fingerprint TEXT,
  relationship_pending_fingerprint TEXT,
  relationship_seed_status TEXT NOT NULL DEFAULT 'unseeded',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS initial_calibrations (
  chat_id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'unseeded',
  origin TEXT NOT NULL,
  setup_fingerprint TEXT,
  confirmation_required INTEGER NOT NULL DEFAULT 0,
  locked_at INTEGER,
  confirmed_at INTEGER,
  last_error TEXT,
  setup_json TEXT,
  pending_force_backfill INTEGER NOT NULL DEFAULT 0,
  pending_extraction_review INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS messages (
  chat_id TEXT NOT NULL,
  message_id TEXT NOT NULL,
  role TEXT NOT NULL,
  ordinal INTEGER NOT NULL,
  content TEXT,
  content_hash TEXT NOT NULL,
  canonical_content TEXT DEFAULT '',
  canonical_hash TEXT NOT NULL DEFAULT '',
  completed_turn_seq INTEGER,
  lifecycle TEXT NOT NULL,
  visible INTEGER NOT NULL DEFAULT 1,
  event_time INTEGER,
  generation_id TEXT,
  source_kind TEXT NOT NULL DEFAULT 'host',
  host_visibility TEXT NOT NULL DEFAULT 'active',
  extraction_state TEXT NOT NULL DEFAULT 'pending',
  memory_excluded INTEGER NOT NULL DEFAULT 0 CHECK(memory_excluded IN (0,1)),
  updated_at INTEGER NOT NULL,
  source_record_id TEXT,
  display_content_hash TEXT,
  display_comparison_hash TEXT,
  PRIMARY KEY(chat_id, message_id),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_messages_chat_ordinal ON messages(chat_id, ordinal);
CREATE INDEX IF NOT EXISTS idx_messages_extraction ON messages(chat_id, lifecycle, extraction_state);

CREATE TABLE IF NOT EXISTS gap_recovery_messages (
  chat_id TEXT NOT NULL,
  message_id TEXT NOT NULL,
  PRIMARY KEY(chat_id,message_id),
  FOREIGN KEY(chat_id,message_id) REFERENCES messages(chat_id,message_id) ON DELETE CASCADE
);
CREATE TRIGGER IF NOT EXISTS gap_recovery_source_changed AFTER UPDATE ON messages
WHEN NEW.content_hash<>OLD.content_hash OR NEW.canonical_hash<>OLD.canonical_hash
  OR NEW.memory_excluded=1 OR NEW.lifecycle IN ('deleted','superseded','truncated')
BEGIN DELETE FROM gap_recovery_messages WHERE chat_id=NEW.chat_id AND message_id=NEW.message_id; END;

CREATE TABLE IF NOT EXISTS message_revisions (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  message_id TEXT NOT NULL,
  content TEXT,
  content_hash TEXT NOT NULL,
  canonical_content TEXT,
  canonical_hash TEXT NOT NULL DEFAULT '',
  lifecycle TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  purge_after INTEGER,
  FOREIGN KEY(chat_id, message_id) REFERENCES messages(chat_id, message_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS entities (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  entity_key TEXT NOT NULL,
  name TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,
  origin TEXT NOT NULL DEFAULT 'transcript',
  setup_prominence TEXT NOT NULL DEFAULT 'supporting',
  source_json TEXT NOT NULL DEFAULT '[]',
  user_managed INTEGER NOT NULL DEFAULT 0,
  ${entityColorColumn},
  birthday_json TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(chat_id, entity_key),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS aliases (
  entity_id TEXT NOT NULL,
  alias TEXT NOT NULL,
  normalized TEXT NOT NULL,
  PRIMARY KEY(entity_id, normalized),
  FOREIGN KEY(entity_id) REFERENCES entities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS episodes (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  start_revision INTEGER NOT NULL,
  end_revision INTEGER,
  status TEXT NOT NULL DEFAULT 'capsuled',
  start_ordinal INTEGER,
  end_ordinal INTEGER,
  source_tokens INTEGER NOT NULL DEFAULT 0,
  resolution TEXT,
  memory_id TEXT,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS episode_messages (
  episode_id TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  message_id TEXT NOT NULL,
  ordinal INTEGER NOT NULL,
  turn_index INTEGER NOT NULL,
  PRIMARY KEY(episode_id,message_id),
  FOREIGN KEY(episode_id) REFERENCES episodes(id) ON DELETE CASCADE,
  FOREIGN KEY(chat_id,message_id) REFERENCES messages(chat_id,message_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_episode_messages_chat ON episode_messages(chat_id,ordinal);
CREATE TABLE IF NOT EXISTS episode_sections (
  id TEXT PRIMARY KEY,
  episode_id TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  ordinal INTEGER NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  source_message_ids_json TEXT NOT NULL DEFAULT '[]',
  evidence_json TEXT NOT NULL DEFAULT '[]',
  key_dialogues_json TEXT NOT NULL DEFAULT '[]',
  token_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  FOREIGN KEY(episode_id) REFERENCES episodes(id) ON DELETE CASCADE,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_episode_sections_episode ON episode_sections(episode_id,ordinal);
CREATE TABLE IF NOT EXISTS evidence_spans (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  memory_id TEXT,
  message_id TEXT NOT NULL,
  quote TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_evidence_spans_chat_message_memory ON evidence_spans(chat_id,message_id,memory_id);
CREATE INDEX IF NOT EXISTS idx_evidence_spans_memory_chat_message ON evidence_spans(memory_id,chat_id,message_id);

CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  memory_key TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  participants_json TEXT NOT NULL DEFAULT '[]',
  known_by_json TEXT NOT NULL DEFAULT '[]',
  perspective TEXT,
  story_time TEXT,
  story_time_normalized TEXT,
  locations_json TEXT NOT NULL DEFAULT '[]',
  landmark INTEGER NOT NULL DEFAULT 0,
  landmark_kinds_json TEXT NOT NULL DEFAULT '[]',
  evidence_json TEXT NOT NULL DEFAULT '[]',
  salience REAL NOT NULL DEFAULT 0.5,
  strength REAL NOT NULL DEFAULT 0.5,
  recall_count INTEGER NOT NULL DEFAULT 0,
  last_recalled_revision INTEGER,
  pinned INTEGER NOT NULL DEFAULT 0,
  always_inject INTEGER NOT NULL DEFAULT 0 CHECK(always_inject IN (0,1)),
  active INTEGER NOT NULL DEFAULT 1,
  capsule_parent_id TEXT,
  retention_class TEXT NOT NULL DEFAULT 'arc' CHECK(retention_class IN ('scene','arc','durable')),
  atom_access_version INTEGER NOT NULL DEFAULT 0,
  card_shape INTEGER NOT NULL DEFAULT 0,
  replacement_memory_key TEXT,
  source_batch_id TEXT,
  user_managed INTEGER NOT NULL DEFAULT 0,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(chat_id, memory_key),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_memories_chat_active ON memories(chat_id, active, created_revision);
-- Album watermarks are nonnegative. Keep this index specific to badge range
-- reads so it does not change the scan order of unrelated episode readers.
CREATE INDEX IF NOT EXISTS idx_memories_album_since ON memories(chat_id,created_at,participants_json)
  WHERE active=1 AND type='episode' AND capsule_parent_id IS NULL AND created_at>=0;
CREATE TABLE IF NOT EXISTS memory_dialogues (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  memory_id TEXT NOT NULL,
  speaker TEXT NOT NULL,
  text TEXT NOT NULL,
  message_id TEXT NOT NULL,
  evidence_json TEXT NOT NULL,
  kind TEXT NOT NULL,
  ordinal INTEGER NOT NULL DEFAULT 0,
  user_edited INTEGER NOT NULL DEFAULT 0 CHECK(user_edited IN (0,1)),
  user_hidden INTEGER NOT NULL DEFAULT 0 CHECK(user_hidden IN (0,1)),
  created_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_memory_dialogues_memory ON memory_dialogues(memory_id, ordinal);
CREATE TABLE IF NOT EXISTS memory_details (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  memory_id TEXT NOT NULL,
  detail_key TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'supporting',
  original_kind TEXT,
  seed_json TEXT,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  user_edited INTEGER NOT NULL DEFAULT 0 CHECK(user_edited IN (0,1)),
  user_hidden INTEGER NOT NULL DEFAULT 0 CHECK(user_hidden IN (0,1)),
  original_text TEXT,
  participants_json TEXT NOT NULL DEFAULT '[]',
  known_by_json TEXT NOT NULL DEFAULT '[]',
  hidden_from_json TEXT NOT NULL DEFAULT '[]',
  locations_json TEXT NOT NULL DEFAULT '[]',
  epistemic TEXT NOT NULL,
  salience REAL NOT NULL DEFAULT 0.5,
  retention_class TEXT NOT NULL DEFAULT 'arc',
  evidence_json TEXT NOT NULL DEFAULT '[]',
  source_start_ordinal INTEGER,
  source_end_ordinal INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(chat_id,memory_id,detail_key),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_memory_details_chat_kind ON memory_details(chat_id,active,kind,source_start_ordinal);
CREATE VIRTUAL TABLE IF NOT EXISTS memory_detail_fts USING fts5(
  detail_id UNINDEXED,
  chat_id UNINDEXED,
  memory_id UNINDEXED,
  text,
  participants,
  locations,
  tokenize='unicode61 remove_diacritics 2'
);
CREATE VIRTUAL TABLE IF NOT EXISTS memory_fts USING fts5(
  memory_id UNINDEXED,
  chat_id UNINDEXED,
  title,
  content,
  participants,
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TABLE IF NOT EXISTS memory_edges (
  chat_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 0.5,
  kind TEXT NOT NULL DEFAULT 'association',
  reinforced_at INTEGER,
  PRIMARY KEY(chat_id, source_id, target_id),
  FOREIGN KEY(source_id) REFERENCES memories(id) ON DELETE CASCADE,
  FOREIGN KEY(target_id) REFERENCES memories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS memory_traces (
  memory_id TEXT NOT NULL,
  character_name TEXT NOT NULL,
  strength REAL NOT NULL DEFAULT 0.5,
  salience REAL NOT NULL DEFAULT 0.5,
  recall_count INTEGER NOT NULL DEFAULT 0,
  last_recalled_revision INTEGER,
  last_recalled_turn_seq INTEGER,
  detail_level TEXT NOT NULL DEFAULT 'gist',
  distortion_type TEXT,
  PRIMARY KEY(memory_id,character_name),
  FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS memory_activation_state (
  chat_id TEXT NOT NULL,
  perspective TEXT NOT NULL,
  memory_id TEXT NOT NULL,
  activation REAL NOT NULL,
  via_memory_id TEXT,
  last_turn_seq INTEGER NOT NULL,
  path_expires_turn INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(chat_id,perspective,memory_id),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_memory_activation_lookup ON memory_activation_state(chat_id,perspective,last_turn_seq);

CREATE TABLE IF NOT EXISTS memory_recall_events (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  memory_id TEXT NOT NULL,
  holder TEXT NOT NULL,
  action TEXT NOT NULL CHECK(action IN ('mentioned','recalled','reexperienced')),
  confidence REAL NOT NULL,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  source_batch_id TEXT,
  created_revision INTEGER NOT NULL,
  completed_turn_seq INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  UNIQUE(source_batch_id,memory_id,holder),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_memory_recall_events_chat_holder ON memory_recall_events(chat_id,holder,created_revision);

CREATE TABLE IF NOT EXISTS assertions (
  id TEXT PRIMARY KEY,
  always_inject INTEGER NOT NULL DEFAULT 0 CHECK(always_inject IN (0,1)),
  chat_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  predicate TEXT NOT NULL,
  value TEXT NOT NULL,
  state_kind TEXT NOT NULL DEFAULT 'condition' CHECK(state_kind IN ('condition','goal','secret')),
  social_relation_json TEXT,
  confidence REAL NOT NULL,
  valid_from_revision INTEGER NOT NULL,
  valid_to_revision INTEGER,
  valid_from_ordinal INTEGER,
  valid_to_ordinal INTEGER,
  source_memory_id TEXT,
  source_batch_id TEXT,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  retention_class TEXT NOT NULL DEFAULT 'arc',
  created_at INTEGER NOT NULL,
  user_edit_ordinal INTEGER,
  auto_locked INTEGER NOT NULL DEFAULT 0 CHECK(auto_locked IN (0,1)),
  automatic_closure_evidence_json TEXT,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_assertions_current ON assertions(chat_id, subject, predicate, valid_to_revision);

CREATE TABLE IF NOT EXISTS beliefs (
  id TEXT PRIMARY KEY,
  always_inject INTEGER NOT NULL DEFAULT 0 CHECK(always_inject IN (0,1)),
  chat_id TEXT NOT NULL,
  holder TEXT NOT NULL,
  subject TEXT NOT NULL,
  predicate TEXT NOT NULL,
  value TEXT NOT NULL,
  polarity TEXT NOT NULL,
  confidence REAL NOT NULL,
  source TEXT,
  deleted_through_ordinal INTEGER,
  source_batch_id TEXT,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','superseded','disputed','pending_review')),
  superseded_by TEXT,
  retention_class TEXT NOT NULL DEFAULT 'arc',
  created_revision INTEGER NOT NULL,
  valid_from_ordinal INTEGER,
  valid_to_ordinal INTEGER,
  created_at INTEGER NOT NULL,
  user_edit_ordinal INTEGER,
  auto_locked INTEGER NOT NULL DEFAULT 0 CHECK(auto_locked IN (0,1)),
  automatic_closure_evidence_json TEXT,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS item_access (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  item_kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  holder TEXT NOT NULL,
  basis TEXT NOT NULL CHECK(basis IN ('experienced','witnessed','told','heard','inferred','internal')),
  evidence_json TEXT NOT NULL DEFAULT '[]',
  confidence REAL NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  source_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(chat_id,item_kind,item_id,holder),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_item_access_lookup ON item_access(chat_id,item_kind,item_id,active,holder);

CREATE TABLE IF NOT EXISTS extraction_audits (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending_review','applied','failed','stale')),
  source_message_ids_json TEXT NOT NULL DEFAULT '[]',
  source_fingerprint_json TEXT NOT NULL DEFAULT '[]',
  source_revision INTEGER NOT NULL,
  draft_json TEXT NOT NULL,
  patch_json TEXT,
  error TEXT,
  usage_json TEXT NOT NULL DEFAULT '{}',
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(job_id),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_extraction_audits_queue ON extraction_audits(chat_id,status,updated_at);

CREATE TABLE IF NOT EXISTS social_knowledge_events (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  holder TEXT NOT NULL,
  subject TEXT NOT NULL,
  action TEXT NOT NULL,
  level TEXT,
  known_as_json TEXT NOT NULL DEFAULT '[]',
  address_terms_json TEXT NOT NULL DEFAULT '[]',
  cognition_detail_ids_json TEXT NOT NULL DEFAULT '[]',
  evidence_json TEXT NOT NULL DEFAULT '[]',
  source_memory_id TEXT,
  source_batch_id TEXT,
  source_start_ordinal INTEGER,
  source_end_ordinal INTEGER,
  manual INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  user_edit_ordinal INTEGER,
  auto_locked INTEGER NOT NULL DEFAULT 0 CHECK(auto_locked IN (0,1)),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_social_knowledge_chat_pair ON social_knowledge_events(chat_id,holder,subject,active,source_end_ordinal,created_at);

CREATE TABLE IF NOT EXISTS promises (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  promise_key TEXT NOT NULL,
  promisor TEXT NOT NULL,
  promisee TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL,
  scheduled_for TEXT,
  status_reason TEXT,
  source_memory_id TEXT,
  source_batch_id TEXT,
  retention_scope TEXT NOT NULL DEFAULT 'arc',
  updated_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  user_edit_ordinal INTEGER,
  auto_locked INTEGER NOT NULL DEFAULT 0 CHECK(auto_locked IN (0,1)),
  pinned INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0,1)),
  ended_at_turn INTEGER,
  recency_until_turn INTEGER,
  UNIQUE(chat_id, promise_key),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS promise_events (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  promise_id TEXT NOT NULL,
  promise_key TEXT NOT NULL,
  promisor TEXT NOT NULL,
  promisee TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL,
  scheduled_for TEXT,
  status_reason TEXT,
  source_memory_id TEXT,
  source_batch_id TEXT,
  source_ordinal INTEGER,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  user_authored INTEGER NOT NULL DEFAULT 0 CHECK(user_authored IN (0,1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  ended_at_turn INTEGER,
  recency_until_turn INTEGER,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_promise_events_chat_ordinal ON promise_events(chat_id,source_ordinal,created_at);

CREATE TABLE IF NOT EXISTS chat_lineage (
  child_chat_id TEXT PRIMARY KEY,
  parent_chat_id TEXT,
  parent_title TEXT,
  kind TEXT NOT NULL,
  fork_message_id TEXT,
  fork_ordinal INTEGER,
  ordinal_offset INTEGER NOT NULL DEFAULT 0,
  detection TEXT NOT NULL,
  status TEXT NOT NULL,
  counts_json TEXT NOT NULL DEFAULT '{}',
  candidates_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  applied_at INTEGER,
  reverted_at INTEGER,
  acknowledged_at INTEGER,
  FOREIGN KEY(child_chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS chat_lineage_items (
  child_chat_id TEXT NOT NULL,
  item_kind TEXT NOT NULL,
  child_item_id TEXT NOT NULL,
  parent_item_id TEXT NOT NULL,
  PRIMARY KEY(child_chat_id,item_kind,child_item_id),
  FOREIGN KEY(child_chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS conflicts (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  existing_json TEXT NOT NULL,
  incoming_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  resolution TEXT,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  resolved_at INTEGER,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reconciliation_items (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  item_ref TEXT NOT NULL,
  item_kind TEXT NOT NULL,
  incoming_json TEXT NOT NULL,
  candidates_json TEXT NOT NULL,
  model_decision_json TEXT,
  model_error TEXT,
  source_message_ids_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  resolution_json TEXT,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  resolved_at INTEGER,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_reconciliation_items_chat_status ON reconciliation_items(chat_id,status,created_at);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  lease_owner TEXT,
  leased_until INTEGER,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS extraction_batches (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  job_id TEXT UNIQUE,
  generation_id TEXT NOT NULL DEFAULT 'active',
  kind TEXT NOT NULL DEFAULT 'extract',
  source_message_ids_json TEXT NOT NULL,
  source_fingerprint_json TEXT NOT NULL,
  start_ordinal INTEGER NOT NULL,
  end_ordinal INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('queued','processing','pending_review','applied','failed','stale','superseded')),
  draft_json TEXT,
  final_json TEXT,
  audit_patch_json TEXT,
  producer_event_contract TEXT,
  producer_state_contract TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_extraction_batches_chat_range ON extraction_batches(chat_id,generation_id,start_ordinal,end_ordinal);

CREATE TABLE IF NOT EXISTS atom_relations (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  source_detail_id TEXT NOT NULL,
  target_detail_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('continuation_of','consequence_of','resolution_of','fulfillment_of','contradiction_of','callback_to','same_referent')),
  confidence REAL NOT NULL CHECK(confidence>0 AND confidence<=1),
  evidence_json TEXT NOT NULL,
  source_batch_id TEXT,
  source_start_ordinal INTEGER,
  source_end_ordinal INTEGER,
  created_revision INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(source_detail_id) REFERENCES memory_details(id) ON DELETE CASCADE,
  FOREIGN KEY(target_detail_id) REFERENCES memory_details(id) ON DELETE CASCADE,
  FOREIGN KEY(source_batch_id) REFERENCES extraction_batches(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_atom_relations_source ON atom_relations(chat_id,source_detail_id,active);
CREATE INDEX IF NOT EXISTS idx_atom_relations_target ON atom_relations(chat_id,target_detail_id,active);
CREATE INDEX IF NOT EXISTS idx_atom_relations_source_active_confidence ON atom_relations(chat_id,source_detail_id,confidence DESC,id) WHERE active=1;
CREATE INDEX IF NOT EXISTS idx_atom_relations_target_active_confidence ON atom_relations(chat_id,target_detail_id,confidence DESC,id) WHERE active=1;
CREATE UNIQUE INDEX IF NOT EXISTS idx_atom_relations_active_pair ON atom_relations(chat_id,source_detail_id,target_detail_id) WHERE active=1;
CREATE TRIGGER IF NOT EXISTS atom_relation_delete_access AFTER DELETE ON atom_relations BEGIN
  DELETE FROM item_access WHERE chat_id=old.chat_id AND item_kind='atom_relation' AND item_id=old.id;
END;
CREATE TRIGGER IF NOT EXISTS atom_relation_deactivate_access AFTER UPDATE OF active ON atom_relations WHEN new.active=0 BEGIN
  UPDATE item_access SET active=0 WHERE chat_id=new.chat_id AND item_kind='atom_relation' AND item_id=new.id;
END;

CREATE TABLE IF NOT EXISTS regeneration_runs (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('episode','canonical_suffix','upgrade')),
  batch_id TEXT,
  shadow_chat_id TEXT,
  job_id TEXT,
  source_fingerprint_json TEXT NOT NULL,
  post_extraction_review INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK(status IN ('queued','processing','ready','finishing','applied','discarded','failed','stale')),
  phase INTEGER,
  range_json TEXT,
  contract TEXT,
  backup_path TEXT,
  last_progress_at INTEGER,
  preview_json TEXT,
  error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(batch_id) REFERENCES extraction_batches(id) ON DELETE CASCADE,
  FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS story_spine_nodes (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  generation_id TEXT NOT NULL DEFAULT 'active',
  level TEXT NOT NULL CHECK(level IN ('segment','arc','overview')),
  scope TEXT NOT NULL CHECK(scope IN ('shared','perspective')),
  holder TEXT,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  beats_json TEXT NOT NULL DEFAULT '[]',
  active_transitions_json TEXT NOT NULL DEFAULT '[]',
  start_ordinal INTEGER NOT NULL,
  end_ordinal INTEGER NOT NULL,
  source_token_count INTEGER NOT NULL DEFAULT 0,
  source_fingerprint TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active','stale','superseded')),
  pinned INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  CHECK((scope='shared' AND holder IS NULL) OR (scope='perspective' AND holder IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_story_spine_nodes_chat_range ON story_spine_nodes(chat_id,generation_id,status,level,start_ordinal,end_ordinal);

CREATE TABLE IF NOT EXISTS story_spine_support (
  node_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  ordinal INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(node_id,item_id),
  FOREIGN KEY(node_id) REFERENCES story_spine_nodes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS story_spine_sources (
  node_id TEXT NOT NULL,
  source_node_id TEXT NOT NULL,
  ordinal INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(node_id,source_node_id),
  FOREIGN KEY(node_id) REFERENCES story_spine_nodes(id) ON DELETE CASCADE,
  FOREIGN KEY(source_node_id) REFERENCES story_spine_nodes(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_regeneration_runs_chat ON regeneration_runs(chat_id,status,updated_at);

CREATE TABLE IF NOT EXISTS relationship_baselines (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  from_entity TEXT NOT NULL,
  to_entity TEXT NOT NULL,
  qualitative_json TEXT NOT NULL DEFAULT '{}',
  known_axes_json TEXT NOT NULL DEFAULT '[]',
  reason TEXT NOT NULL,
  source TEXT NOT NULL,
  source_quote TEXT,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  setup_fingerprint TEXT,
  projection_axes_json TEXT,
  initial_summary TEXT,
  user_managed INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(chat_id,from_entity,to_entity),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS relationship_events (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  from_entity TEXT NOT NULL,
  to_entity TEXT NOT NULL,
  changes_json TEXT NOT NULL,
  reason TEXT NOT NULL,
  user_edited INTEGER NOT NULL DEFAULT 0 CHECK(user_edited IN (0,1)),
  user_hidden INTEGER NOT NULL DEFAULT 0 CHECK(user_hidden IN (0,1)),
  original_text TEXT,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  source_memory_id TEXT,
  source_detail_id TEXT,
  source_job_id TEXT,
  source_batch_id TEXT,
  source_start_ordinal INTEGER,
  source_end_ordinal INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(source_memory_id) REFERENCES memories(id) ON DELETE SET NULL,
  FOREIGN KEY(source_detail_id) REFERENCES memory_details(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_relationship_events_pair ON relationship_events(chat_id,from_entity,to_entity,active,source_start_ordinal,created_at);
CREATE TABLE IF NOT EXISTS relationship_projections (
  chat_id TEXT NOT NULL,
  from_entity TEXT NOT NULL,
  to_entity TEXT NOT NULL,
  axes_json TEXT NOT NULL,
  summary TEXT NOT NULL,
  active_tensions_json TEXT NOT NULL DEFAULT '[]',
  basis_event_ids_json TEXT NOT NULL DEFAULT '[]',
  overrides_json TEXT NOT NULL DEFAULT '{}',
  event_cursor_json TEXT NOT NULL DEFAULT '{"revision":-1,"eventIds":[]}',
  projection_origin TEXT NOT NULL DEFAULT 'llm',
  level_definition_version INTEGER NOT NULL DEFAULT 1,
  stale INTEGER NOT NULL DEFAULT 0,
  updated_revision INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  user_edit_ordinal INTEGER,
  auto_locked INTEGER NOT NULL DEFAULT 0 CHECK(auto_locked IN (0,1)),
  PRIMARY KEY(chat_id,from_entity,to_entity),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS relationship_projection_queue (
  chat_id TEXT NOT NULL,
  from_entity TEXT NOT NULL,
  to_entity TEXT NOT NULL,
  queued_at INTEGER NOT NULL,
  mode TEXT NOT NULL DEFAULT 'incremental',
  PRIMARY KEY(chat_id,from_entity,to_entity),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS physical_intimacy_milestones (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  participant_a TEXT NOT NULL,
  participant_b TEXT NOT NULL,
  milestone_key TEXT NOT NULL,
  act TEXT NOT NULL,
  custom_label TEXT,
  initiator TEXT,
  interaction_context TEXT NOT NULL DEFAULT 'ambiguous',
  circumstance TEXT,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  source_quote TEXT,
  source_memory_id TEXT,
  source_batch_id TEXT,
  source_start_ordinal INTEGER,
  auto_inject INTEGER NOT NULL DEFAULT 1,
  manual_override INTEGER NOT NULL DEFAULT 0,
  deleted_by_user INTEGER NOT NULL DEFAULT 0,
  deleted_through_ordinal INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  created_revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(chat_id,participant_a,participant_b,milestone_key),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(source_memory_id) REFERENCES memories(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_intimacy_milestones_pair ON physical_intimacy_milestones(chat_id,participant_a,participant_b,source_start_ordinal,created_at);
CREATE TABLE IF NOT EXISTS entity_scene_presence (
  chat_id TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  scene_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(chat_id,entity_name,scene_key),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS entity_prominence (
  chat_id TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'incidental',
  scene_count INTEGER NOT NULL DEFAULT 0,
  durable_links INTEGER NOT NULL DEFAULT 0,
  pinned INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(chat_id,entity_name),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_jobs_queue ON jobs(status, leased_until, created_at);
-- Status-only entity cleanup probes must not load pending JSON documents.
CREATE INDEX IF NOT EXISTS idx_jobs_chat_status_type ON jobs(chat_id,status,type);
CREATE INDEX IF NOT EXISTS idx_conflicts_chat_status_resolution ON conflicts(chat_id,status,resolution,kind);
CREATE INDEX IF NOT EXISTS idx_batches_chat_status ON extraction_batches(chat_id,status);
CREATE INDEX IF NOT EXISTS idx_regeneration_shadow_status ON regeneration_runs(shadow_chat_id,status);
CREATE INDEX IF NOT EXISTS idx_episodes_chat_status ON episodes(chat_id,status);
CREATE INDEX IF NOT EXISTS idx_lineage_parent_status ON chat_lineage(parent_chat_id,status);

CREATE TABLE IF NOT EXISTS recall_logs (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  query TEXT NOT NULL,
  perspective TEXT,
  selected_json TEXT NOT NULL,
  elapsed_ms INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS memory_vector_map (
  rowid INTEGER PRIMARY KEY,
  memory_id TEXT NOT NULL UNIQUE,
  model TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS embedding_blocks (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  message_ids_json TEXT NOT NULL,
  start_ordinal INTEGER NOT NULL,
  end_ordinal INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  model TEXT NOT NULL DEFAULT 'voyage-context-4',
  chunk_count INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(chat_id, content_hash, model),
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_embedding_blocks_pending ON embedding_blocks(status, created_at);

CREATE TABLE IF NOT EXISTS embedding_items (
  rowid INTEGER PRIMARY KEY,
  item_id TEXT NOT NULL UNIQUE,
  chat_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('memory','memory_detail','transcript_chunk','story_segment','story_arc','story_overview')),
  source_id TEXT NOT NULL,
  block_id TEXT,
  source_json TEXT NOT NULL DEFAULT '[]',
  content TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  model TEXT NOT NULL,
  dimension INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE,
  FOREIGN KEY(block_id) REFERENCES embedding_blocks(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_embedding_items_chat_kind ON embedding_items(chat_id, kind);

CREATE TABLE IF NOT EXISTS embedding_failures (
  item_id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS source_passages (
  id TEXT PRIMARY KEY, chat_id TEXT NOT NULL, message_id TEXT NOT NULL,
  canonical_hash TEXT NOT NULL, start_offset INTEGER NOT NULL, end_offset INTEGER NOT NULL,
  quote TEXT NOT NULL, speaker TEXT, epistemic TEXT NOT NULL, access_json TEXT NOT NULL,
  source_batch_id TEXT, active INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY(chat_id,message_id) REFERENCES messages(chat_id,message_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_source_passages_message ON source_passages(chat_id,message_id,active);
CREATE VIRTUAL TABLE IF NOT EXISTS source_fts USING fts5(chat_id UNINDEXED,message_id UNINDEXED,body);
-- The source index shares the owning message rowid; edits/deletes never scan FTS metadata.
CREATE TRIGGER IF NOT EXISTS source_fts_insert AFTER INSERT ON messages WHEN new.memory_excluded=0 BEGIN
  INSERT INTO source_fts(rowid,chat_id,message_id,body) VALUES(new.rowid,new.chat_id,new.message_id,COALESCE(new.canonical_content,new.content,''));
END;
CREATE TRIGGER IF NOT EXISTS source_fts_update AFTER UPDATE OF canonical_content,content,memory_excluded,chat_id,message_id ON messages
WHEN old.memory_excluded IS NOT new.memory_excluded OR (new.memory_excluded=0 AND (
  COALESCE(old.canonical_content,old.content,'') IS NOT COALESCE(new.canonical_content,new.content,'')
  OR old.chat_id IS NOT new.chat_id OR old.message_id IS NOT new.message_id)) BEGIN
  DELETE FROM source_fts WHERE rowid=old.rowid;
  INSERT INTO source_fts(rowid,chat_id,message_id,body) SELECT new.rowid,new.chat_id,new.message_id,COALESCE(new.canonical_content,new.content,'') WHERE new.memory_excluded=0;
END;
CREATE TRIGGER IF NOT EXISTS source_fts_delete AFTER DELETE ON messages BEGIN
  DELETE FROM source_fts WHERE rowid=old.rowid;
END;

CREATE TABLE IF NOT EXISTS translation_cache (
  model TEXT NOT NULL DEFAULT '',
  cache_key TEXT PRIMARY KEY,
  server_instance_id TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  item_kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  source_hash TEXT NOT NULL,
  provider TEXT NOT NULL,
  source_language TEXT NOT NULL,
  target_language TEXT NOT NULL,
  translated TEXT NOT NULL,
  used_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_translation_cache_lru ON translation_cache(used_at);
CREATE INDEX IF NOT EXISTS idx_translation_cache_item ON translation_cache(chat_id,item_id);
CREATE TABLE IF NOT EXISTS quiz_items (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  batch_id TEXT NOT NULL,
  format TEXT NOT NULL CHECK(format IN ('choice4','ox')),
  difficulty TEXT NOT NULL CHECK(difficulty IN ('easy','medium','hard')),
  question TEXT NOT NULL,
  options_json TEXT NOT NULL,
  answer_index INTEGER NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  quote TEXT,
  memory_id TEXT NOT NULL,
  memory_fingerprint TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  answered_at INTEGER,
  chosen_index INTEGER,
  correct INTEGER,
  retry_after INTEGER,
  retired_at INTEGER,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_quiz_items_open ON quiz_items(chat_id, answered_at, retired_at, created_at, position);
-- Keep reference tombstones after memory/chat deletion: an address is never reassigned.
CREATE TABLE IF NOT EXISTS memory_references (
  chat_id TEXT NOT NULL,
  ref TEXT NOT NULL,
  memory_id TEXT NOT NULL,
  PRIMARY KEY(chat_id, ref),
  UNIQUE(chat_id, memory_id)
);
CREATE TABLE IF NOT EXISTS quiz_state (
  chat_id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  answered INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  last_batch_scene_count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
);
`;

export interface DatabaseHandle {
  db: RcmDatabase;
  vectorEnabled: boolean;
}

/** Retire unfinished legacy work without changing applied prose or the originals in payload_json. */
export function retireCanonicalTranslationJobs(db: RcmDatabase, chatId?: string): void {
  db.prepare(`UPDATE jobs SET status='cancelled', lease_owner=NULL, leased_until=NULL, updated_at=?
    WHERE type='canonical_translation' AND status IN ('queued','leased','processing','failed')
      AND (? IS NULL OR chat_id=?)`).run(Date.now(), chatId ?? null, chatId ?? null);
}

export function openDatabase(path: string): DatabaseHandle {
  const db = new Database(path);
  db.function("is_initial_calibration_memory", { deterministic: true }, (memory_key: unknown) => Number(isInitialCalibrationMemory({ memory_key })));
  db.function('processing_run_id',{deterministic:true},(value:unknown)=>{try{return processingRunId(JSON.parse(String(value)));}catch{return null;}});
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  removePersistentStateCorpusTracking(db);
  const hasSchemaLedger = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='schema_migrations'").get());
  let version = 0;
  let vectorLoadedForSnapshot = false;
  if (hasSchemaLedger) {
    version = Number((db.prepare("SELECT MAX(version) AS version FROM schema_migrations").get() as { version: number | null }).version ?? 0);
    if (version === 59 && db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name IN ('albums','album_photos','album_versions') LIMIT 1").get()) {
      db.close();
      throw Object.assign(new Error("Unreleased album schema 59 cannot be upgraded in place: it conflicts with released 1.0.25 schema 59. Preserve this development database and start with a fresh schema 62, or use a released schema 58/59 database."), { code: "ALBUM_SCHEMA_59_RESET_REQUIRED" });
    }
    if (![46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, DATABASE_SCHEMA_VERSION].includes(version)) {
      db.close();
      throw Object.assign(new Error(`RCM pre-release schema ${version} cannot be upgraded in place. Archive the database and start with a fresh schema.`), { code: "PRE_RELEASE_SCHEMA_RESET_REQUIRED" });
    }
    if (version < DATABASE_SCHEMA_VERSION && db.name !== ":memory:") {
      try {
        // VACUUM must recognize the released database's existing vec0 tables.
        sqliteVec.load(db);
        vectorLoadedForSnapshot = true;
        snapshotBeforeMigration(db, DATABASE_SCHEMA_VERSION);
      } catch (error) {
        db.close();
        throw error;
      }
    }
    if (version === 46) {
      db.transaction(() => {
        db.exec("ALTER TABLE translation_cache ADD COLUMN model TEXT NOT NULL DEFAULT ''");
        migrateTranslationKeys(db);
        db.prepare("INSERT INTO schema_migrations(version,applied_at) VALUES(47,?)").run(Date.now());
      })();
    }
  }
  db.transaction(() => {
    if (hasSchemaLedger && version < 56 && !(db.pragma("table_info(entities)") as Array<{ name: string }>).some(column => column.name === "birthday_json")) {
      db.exec("ALTER TABLE entities ADD COLUMN birthday_json TEXT");
    }
    if (hasSchemaLedger && version < 55) {
      for (const table of ['memory_details', 'relationship_events']) {
        const columns = new Set((db.pragma(`table_info(${table})`) as Array<{name:string}>).map(row => row.name));
        for (const name of ['user_edited', 'user_hidden']) if (!columns.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} INTEGER NOT NULL DEFAULT 0 CHECK(${name} IN (0,1))`);
        if (!columns.has('original_text')) db.exec(`ALTER TABLE ${table} ADD COLUMN original_text TEXT`);
      }
    }
    if (hasSchemaLedger && version < 52 && !(db.pragma("table_info(entities)") as Array<{ name: string }>).some(column => column.name === "color")) {
      db.exec(`ALTER TABLE entities ADD COLUMN ${entityColorColumn}`);
    }
    if (hasSchemaLedger && version < 51) {
      for (const [table, columns] of Object.entries({ promises: ["pinned", "ended_at_turn", "recency_until_turn"], promise_events: ["ended_at_turn", "recency_until_turn"] })) {
        const existing = new Set((db.pragma(`table_info(${table})`) as Array<{ name: string }>).map(column => column.name));
        for (const column of columns) if (!existing.has(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${column === "pinned" ? "INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0,1))" : "INTEGER"}`);
      }
    }
    if (hasSchemaLedger && !(db.pragma("table_info(messages)") as Array<{ name: string }>).some(column => column.name === "memory_excluded")) {
      db.exec("ALTER TABLE messages ADD COLUMN memory_excluded INTEGER NOT NULL DEFAULT 0 CHECK(memory_excluded IN (0,1))");
      db.exec("DROP TRIGGER IF EXISTS source_fts_insert; DROP TRIGGER IF EXISTS source_fts_update");
    }
    if (hasSchemaLedger && version < 50) {
      db.exec("DROP TRIGGER IF EXISTS source_fts_insert; DROP TRIGGER IF EXISTS source_fts_update; DROP TRIGGER IF EXISTS source_fts_delete");
    }
    db.exec(schema);
    if (!(db.pragma('table_info(relationship_projections)') as Array<{name:string}>).some(column => column.name === 'level_definition_version')) {
      db.exec('ALTER TABLE relationship_projections ADD COLUMN level_definition_version INTEGER NOT NULL DEFAULT 1');
    }
    // Additive to unreleased DB64, including early DB64 databases.
    for (const table of ['physical_intimacy_milestones', 'beliefs']) {
      if (!(db.pragma(`table_info(${table})`) as Array<{name:string}>).some(column => column.name === 'deleted_through_ordinal')) {
        db.exec(`ALTER TABLE ${table} ADD COLUMN deleted_through_ordinal INTEGER`);
      }
    }
    db.exec(`CREATE TABLE IF NOT EXISTS incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_id TEXT,
      kind TEXT NOT NULL,
      detail_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`);
    // DB64 is unreleased. Rebuild even an early DB64 snapshot: ALTER COLUMN
    // cannot widen SQLite CHECK constraints. No table references this control
    // table, so its outbound FKs can stay enabled throughout the transaction.
    if (!(db.pragma('table_info(regeneration_runs)') as Array<{name:string}>).some(column => column.name === 'phase')) {
      const ddl = schema.match(/CREATE TABLE IF NOT EXISTS regeneration_runs \([\s\S]*?\n\);/)![0];
      const columns = (db.pragma('table_info(regeneration_runs)') as Array<{name:string}>).map(column => column.name).join(',');
      db.exec(ddl.replace('IF NOT EXISTS regeneration_runs', 'regeneration_runs_v64'));
      db.exec(`INSERT INTO regeneration_runs_v64(${columns}) SELECT ${columns} FROM regeneration_runs;
        DROP TABLE regeneration_runs;
        ALTER TABLE regeneration_runs_v64 RENAME TO regeneration_runs;
        CREATE INDEX idx_regeneration_runs_chat ON regeneration_runs(chat_id,status,updated_at)`);
    }
    if (!(db.pragma('table_info(regeneration_runs)') as Array<{name:string}>).some(column => column.name === 'last_progress_at')) {
      db.exec('ALTER TABLE regeneration_runs ADD COLUMN last_progress_at INTEGER');
      // Recover early DB64 progress once. Lease selection never scans job history.
      db.exec(`UPDATE regeneration_runs AS u SET last_progress_at=MAX(u.created_at,COALESCE((
        SELECT MAX(MAX(COALESCE(json_extract(p.payload_json,'$.upgradeLastLeasedAt'),
          CASE WHEN p.status='leased' THEN p.updated_at ELSE 0 END),CASE WHEN p.status='done' THEN p.updated_at ELSE 0 END))
        FROM jobs p WHERE p.chat_id IN (u.chat_id,u.shadow_chat_id)
          AND COALESCE(json_extract(p.payload_json,'$.upgradeRunId'),json_extract(p.payload_json,'$.upgradePhase2RunId'))=u.id
      ),0)) WHERE u.mode='upgrade' AND u.status NOT IN ('applied','discarded','stale')`);
    }
    // Every completion service writes job status. This one owner records actual
    // lease/completion progress atomically, across both phases; renewals do not.
    db.exec(`CREATE TRIGGER IF NOT EXISTS upgrade_job_progress AFTER UPDATE OF status ON jobs
      WHEN NEW.status IN ('leased','done') AND
        COALESCE(json_extract(NEW.payload_json,'$.upgradeRunId'),json_extract(NEW.payload_json,'$.upgradePhase2RunId')) IS NOT NULL
      BEGIN
        UPDATE regeneration_runs SET last_progress_at=MAX(COALESCE(last_progress_at,created_at),NEW.updated_at)
        WHERE id=COALESCE(json_extract(NEW.payload_json,'$.upgradeRunId'),json_extract(NEW.payload_json,'$.upgradePhase2RunId'))
          AND mode='upgrade' AND status NOT IN ('applied','discarded','stale');
      END`);
    const batchColumns = new Set((db.pragma('table_info(extraction_batches)') as Array<{name:string}>).map(column => column.name));
    for (const column of ['producer_event_contract', 'producer_state_contract']) {
      if (!batchColumns.has(column)) db.exec(`ALTER TABLE extraction_batches ADD COLUMN ${column} TEXT`);
    }
    if (!(db.pragma('table_info(chats)') as Array<{name:string}>).some(column => column.name === 'rebuilt_contract'))
      db.exec('ALTER TABLE chats ADD COLUMN rebuilt_contract TEXT');
    if (hasSchemaLedger && version < 64) {
      // Only a surviving producer's pinned payload is evidence; never infer defaults.
      for (const [column, key] of [['producer_event_contract', 'promptContract'], ['producer_state_contract', 'stateContract']]) {
        db.exec(`UPDATE extraction_batches SET ${column}=(SELECT CASE WHEN json_valid(payload_json)
          THEN CASE WHEN json_type(payload_json,'$.${key}')='text' THEN json_extract(payload_json,'$.${key}') END END
          FROM jobs WHERE jobs.id=extraction_batches.job_id) WHERE ${column} IS NULL`);
      }
    }
    for (const table of ['assertions', 'beliefs', 'promise_events']) {
      if (!(db.pragma(`table_info(${table})`) as Array<{name:string}>).some(column => column.name === 'linked_detail_ids_json'))
        db.exec(`ALTER TABLE ${table} ADD COLUMN linked_detail_ids_json TEXT`);
    }
    // DB63 is unreleased; older snapshots have no typed contribution boundary.
    if (!(db.pragma('table_info(promise_events)') as Array<{name:string}>).some(column => column.name === 'event_kind'))
      db.exec('ALTER TABLE promise_events ADD COLUMN event_kind TEXT');
    if (!(db.pragma('table_info(promise_events)') as Array<{name:string}>).some(column => column.name === 'amendment_text'))
      db.exec('ALTER TABLE promise_events ADD COLUMN amendment_text TEXT');
    if (!(db.pragma('table_info(promise_events)') as Array<{name:string}>).some(column => column.name === 'scheduled_for_delta'))
      db.exec('ALTER TABLE promise_events ADD COLUMN scheduled_for_delta TEXT');
    // DB62 is unreleased: also upgrade databases created before this column was added.
    if (hasSchemaLedger && !(db.pragma('table_info(memories)') as Array<{name:string}>).some(row => row.name === 'card_shape')) {
      db.exec('ALTER TABLE memories ADD COLUMN card_shape INTEGER NOT NULL DEFAULT 0');
    }
    if (hasSchemaLedger && !(db.pragma('table_info(memories)') as Array<{name:string}>).some(row => row.name === 'replacement_memory_key')) {
      db.exec('ALTER TABLE memories ADD COLUMN replacement_memory_key TEXT');
    }
    if (hasSchemaLedger && version < 61) {
      const columns = (table: string) => new Set((db.pragma(`table_info(${table})`) as Array<{name: string}>).map(row => row.name));
      for (const table of ['memory_details', 'memory_dialogues']) {
        const existing = columns(table);
        for (const name of ['user_edited', 'user_hidden']) if (!existing.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} INTEGER NOT NULL DEFAULT 0 CHECK(${name} IN (0,1))`);
      }
    }
    if (hasSchemaLedger && !(db.pragma('table_info(memory_details)') as Array<{name:string}>).some(row => row.name === 'hidden_from_json')) {
      db.exec("ALTER TABLE memory_details ADD COLUMN hidden_from_json TEXT NOT NULL DEFAULT '[]'");
    }
    if (hasSchemaLedger && version < 59) {
      if (!(db.pragma('table_info(memories)') as Array<{name:string}>).some(row=>row.name==='always_inject'))
        db.exec('ALTER TABLE memories ADD COLUMN always_inject INTEGER NOT NULL DEFAULT 0 CHECK(always_inject IN (0,1))');
      migrateMemoryGaps(db);
      db.prepare("INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(59,?)").run(Date.now());
    }
    db.exec(albumSchema);
    const chatColumns = new Set((db.pragma("table_info(chats)") as { name: string }[]).map(row => row.name));
    if (!chatColumns.has("engaged_at")) db.exec("ALTER TABLE chats ADD COLUMN engaged_at INTEGER");
    if (!chatColumns.has("last_seen_at")) db.exec("ALTER TABLE chats ADD COLUMN last_seen_at INTEGER NOT NULL DEFAULT 0");
    db.exec(`CREATE TRIGGER IF NOT EXISTS chat_first_seen AFTER INSERT ON chats BEGIN
      UPDATE chats SET last_seen_at=CASE WHEN NEW.last_seen_at=0 THEN CAST(strftime('%s','now') AS INTEGER)*1000 ELSE NEW.last_seen_at END,
        engaged_at=COALESCE(NEW.engaged_at,(SELECT CAST(value AS INTEGER) FROM server_meta WHERE key='chat_engaged_pending:'||NEW.id)) WHERE id=NEW.id;
      DELETE FROM server_meta WHERE key='chat_engaged_pending:'||NEW.id; END`);
    if (version < 58) {
      db.prepare("UPDATE chats SET last_seen_at=? WHERE last_seen_at=0").run(Date.now());
      db.exec(`UPDATE chats SET engaged_at=COALESCE(engaged_at,updated_at) WHERE
        EXISTS(SELECT 1 FROM memories WHERE chat_id=chats.id) OR EXISTS(SELECT 1 FROM jobs WHERE chat_id=chats.id)
        OR EXISTS(SELECT 1 FROM messages WHERE chat_id=chats.id AND source_kind='archive')`);
    }
    for (const table of ["memories", "jobs", "messages"]) {
      for (const event of ["INSERT", "UPDATE"]) db.exec(`CREATE TRIGGER IF NOT EXISTS engage_chat_${table}_${event.toLowerCase()}
        AFTER ${event}${event === "UPDATE" ? ` OF chat_id${table === "messages" ? ",source_kind" : ""}` : ""} ON ${table}
        ${table === "messages" ? "WHEN NEW.source_kind='archive'" : ""}
        BEGIN UPDATE chats SET engaged_at=COALESCE(engaged_at,CAST(strftime('%s','now') AS INTEGER)*1000) WHERE id=NEW.chat_id; END`);
    }
    db.exec(`CREATE TABLE IF NOT EXISTS pair_progress (
      id TEXT PRIMARY KEY, chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
      persona TEXT NOT NULL, character TEXT NOT NULL, item_id TEXT NOT NULL,
      label TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('each','mutual')),
      hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0,1)), custom INTEGER NOT NULL DEFAULT 0 CHECK(custom IN (0,1)),
      cells_json TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      UNIQUE(chat_id,persona,character,item_id)
    )`);
    // Delivery views keep user omission separate from source lifecycle and axis calculation.
    db.exec(`CREATE VIEW IF NOT EXISTS visible_memory_details AS SELECT rowid AS rowid,* FROM memory_details WHERE user_hidden=0;
      CREATE VIEW IF NOT EXISTS visible_relationship_events AS SELECT * FROM relationship_events WHERE user_hidden=0;`);
    for (const table of ['assertions','beliefs']) {
      if (!(db.pragma(`table_info(${table})`) as Array<{name:string}>).some(row=>row.name==='always_inject'))
        db.exec(`ALTER TABLE ${table} ADD COLUMN always_inject INTEGER NOT NULL DEFAULT 0 CHECK(always_inject IN (0,1))`);
    }
    installSetupStorageGuards(db);
    installStateCorpusTracking(db);
    if (hasSchemaLedger && version < 53) migrateSetupStorage(db);
    if (hasSchemaLedger && version < 50) {
      // Older FTS rowids were independent and changed on every source edit.
      // Rebuild this derived index once, atomically with the trigger upgrade.
      db.exec(`DELETE FROM source_fts;
        INSERT INTO source_fts(rowid,chat_id,message_id,body)
        SELECT rowid,chat_id,message_id,COALESCE(canonical_content,content,'') FROM messages WHERE memory_excluded=0`);
    }
    if (hasSchemaLedger && version < 48) db.prepare("INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(48,?)").run(Date.now());
    if (hasSchemaLedger && version < 49) db.prepare("INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(49,?)").run(Date.now());
    if (hasSchemaLedger && version < 62) { backfillLegacyParticipantAccess(db); }
    if (hasSchemaLedger && version < 67 && !(db.pragma("table_info(albums)") as Array<{ name: string }>).some(c => c.name === "summary_json")) db.exec("ALTER TABLE albums ADD COLUMN summary_json TEXT");
    refreshAlbumSummaries(db);
    db.exec(processingSchema);
    const processingColumns=new Set((db.pragma('table_info(processing_calls)') as Array<{name:string}>).map(c=>c.name));
    if(!processingColumns.has('repair_reason'))db.exec('ALTER TABLE processing_calls ADD COLUMN repair_reason TEXT');
    if(!processingColumns.has('source_transport_json'))db.exec('ALTER TABLE processing_calls ADD COLUMN source_transport_json TEXT');
    if(!processingColumns.has('completed_items'))db.exec('ALTER TABLE processing_calls ADD COLUMN completed_items INTEGER');
    if(hasSchemaLedger && version<68)migrateLegacyProcessingRecords(db);
    if(hasSchemaLedger && version<69)repairProcessingOwnership(db);
    retireCanonicalTranslationJobs(db);
    reconcileSetupQueue(db);
    db.prepare("INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(?,?)").run(DATABASE_SCHEMA_VERSION, Date.now());
  })();
  if (!hasSchemaLedger) {
    db.prepare("INSERT OR IGNORE INTO server_meta(key,value) VALUES('instance_id',?)").run(randomUUID());
  }
  migrateTranslationKeys(db);
  repairInheritedRevisions(db);
  repairSourceCoverage(db);
  repairAbbreviationEvidence(db);
  cleanupUnsupportedEntities(db);
  let currentVectorEnabled = false;
  try {
    if (!vectorLoadedForSnapshot) sqliteVec.load(db);
    db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS embedding_vectors_v4_chat USING vec0(embedding float[1024], chat_id TEXT PARTITION KEY)");
    currentVectorEnabled = true;
  } catch (error) {
    console.warn("[RCM] sqlite-vec unavailable; continuing with FTS and lexical search", error);
  }
  return { db, vectorEnabled: currentVectorEnabled };
}

export function purgeExpiredRevisionBodies(db: RcmDatabase): number {
  return db.prepare(`
    UPDATE message_revisions
    SET content = NULL
    WHERE purge_after IS NOT NULL AND purge_after <= ? AND content IS NOT NULL
  `).run(Date.now()).changes;
}
