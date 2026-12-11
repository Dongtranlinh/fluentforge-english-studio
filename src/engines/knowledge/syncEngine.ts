import { SupabaseClient } from '@supabase/supabase-js';
import {
  getDomainRecords,
  getRecordById,
  getSyncMeta,
  KB_STORES,
  listOutboxEntries,
  putDomainRecordsBulk,
  removeOutboxEntries,
  setSyncMeta,
} from './db';
import { promoteLocalMediaLinksInMarkdown } from './mediaService';
import {
  KbExamSession,
  KbExercise,
  KbLesson,
  KbModel,
  KbReference,
  KbTableName,
  KbTopic,
  KbUserProgress,
} from './types';

const SQL_TABLE_MAP: Record<KbTableName, string> = {
  topics: 'kb_topics',
  references: 'kb_references',
  lessons: 'kb_lessons',
  exercises: 'kb_exercises',
  models: 'kb_models',
  user_progress: 'kb_user_progress',
  exam_sessions: 'kb_exam_sessions',
};

function formatKbSupabaseError(err: { message?: string; code?: string }): Error {
  const msg = err.message || 'Lỗi đồng bộ Supabase.';
  if (
    msg.includes('kb_') &&
    (msg.includes('does not exist') ||
      msg.includes('schema cache') ||
      err.code === '42P01' ||
      err.code === 'PGRST205')
  ) {
    return new Error(
      'Chưa tạo bảng kb_* trên Supabase. Dữ liệu vẫn lưu an toàn trên trình duyệt — hãy mở Supabase → SQL Editor → chạy lại file supabase/schema.sql để bật đồng bộ Cloud cho phân hệ này.'
    );
  }
  return new Error(msg);
}

async function toRemoteRow(
  table: KbTableName,
  rec: Record<string, unknown>,
  userId: string,
  supabase: SupabaseClient,
  domainId: string
): Promise<Record<string, unknown>> {
  const promote = (md: unknown) =>
    typeof md === 'string'
      ? promoteLocalMediaLinksInMarkdown(md, supabase, userId, domainId)
      : Promise.resolve('');

  switch (table) {
    case 'topics': {
      const t = rec as unknown as KbTopic;
      return {
        user_id: userId,
        id: t.id,
        domain_id: t.domainId,
        slug: t.slug,
        parent_slug: t.parentSlug ?? null,
        tab_group: t.tabGroup,
        template_kind: t.templateKind,
        asset_type: t.assetType ?? null,
        title: t.title,
        description: t.description ?? '',
        sort_order: t.sortOrder ?? 0,
        is_active: t.isActive ?? true,
        is_seed: Boolean(t.isSeed),
        meta: t.meta ?? {},
        created_at: t.createdAt,
        updated_at: t.updatedAt,
        deleted_at: t.deletedAt ?? null,
      };
    }
    case 'references': {
      const r = rec as unknown as KbReference;
      return {
        user_id: userId,
        id: r.id,
        domain_id: r.domainId,
        code: r.code,
        ref_type: r.refType,
        doc_number: r.docNumber ?? '',
        effective_status: r.effectiveStatus ?? 'active',
        symbol_notation: r.symbolNotation ?? '',
        title: r.title,
        summary_md: await promote(r.summaryMd),
        content_md: await promote(r.contentMd),
        related_ref_codes: r.relatedRefCodes ?? [],
        tags: r.tags ?? [],
        sort_order: r.sortOrder ?? 0,
        is_seed: Boolean(r.isSeed),
        created_at: r.createdAt,
        updated_at: r.updatedAt,
        deleted_at: r.deletedAt ?? null,
      };
    }
    case 'lessons': {
      const l = rec as unknown as KbLesson;
      return {
        user_id: userId,
        id: l.id,
        domain_id: l.domainId,
        topic_slug: l.topicSlug,
        approach: l.approach ?? 'general',
        method_tag: l.methodTag ?? '',
        title: l.title,
        summary_md: await promote(l.summaryMd),
        content_md: await promote(l.contentMd),
        ref_ids: l.refIds ?? [],
        sort_order: l.sortOrder ?? 0,
        is_seed: Boolean(l.isSeed),
        created_at: l.createdAt,
        updated_at: l.updatedAt,
        deleted_at: l.deletedAt ?? null,
      };
    }
    case 'exercises': {
      const e = rec as unknown as KbExercise;
      return {
        user_id: userId,
        id: e.id,
        domain_id: e.domainId,
        topic_slug: e.topicSlug,
        type: e.type,
        approach: e.approach ?? 'general',
        method_tag: e.methodTag ?? '',
        difficulty: e.difficulty ?? 2,
        source_label: e.sourceLabel ?? '',
        question_md: await promote(e.questionMd),
        options: e.options ?? {},
        correct_answer: e.correctAnswer ?? '',
        solution_md: await promote(e.solutionMd),
        ref_ids: e.refIds ?? [],
        interactive_payload: e.interactivePayload ?? null,
        sort_order: e.sortOrder ?? 0,
        is_seed: Boolean(e.isSeed),
        created_at: e.createdAt,
        updated_at: e.updatedAt,
        deleted_at: e.deletedAt ?? null,
      };
    }
    case 'models': {
      const m = rec as unknown as KbModel;
      return {
        user_id: userId,
        id: m.id,
        domain_id: m.domainId,
        topic_slug: m.topicSlug,
        asset_type: m.assetType ?? '',
        model_kind: m.modelKind,
        title: m.title,
        schema_json: m.schemaJson ?? {},
        saved_scenarios_json: m.savedScenariosJson ?? [],
        is_seed: Boolean(m.isSeed),
        created_at: m.createdAt,
        updated_at: m.updatedAt,
        deleted_at: m.deletedAt ?? null,
      };
    }
    case 'user_progress': {
      const p = rec as unknown as KbUserProgress;
      return {
        user_id: userId,
        id: p.id,
        domain_id: p.domainId,
        exercise_id: p.exerciseId,
        is_wrong: Boolean(p.isWrong),
        is_marked: Boolean(p.isMarked),
        attempts: p.attempts ?? 0,
        wrong_count: p.wrongCount ?? 0,
        last_answer: p.lastAnswer ?? '',
        personal_note: p.personalNote ?? '',
        last_practiced_at: p.lastPracticedAt,
        updated_at: p.updatedAt,
        deleted_at: p.deletedAt ?? null,
      };
    }
    case 'exam_sessions': {
      const s = rec as unknown as KbExamSession;
      return {
        user_id: userId,
        id: s.id,
        domain_id: s.domainId,
        title: s.title,
        status: s.status,
        config_json: s.configJson ?? {},
        question_ids: s.questionIds ?? [],
        answers_json: s.answersJson ?? {},
        result_json: s.resultJson ?? null,
        started_at: s.startedAt,
        ends_at: s.endsAt,
        submitted_at: s.submittedAt ?? null,
        updated_at: s.updatedAt,
        deleted_at: s.deletedAt ?? null,
      };
    }
  }
}

function fromRemoteRow(table: KbTableName, row: Record<string, unknown>): Record<string, unknown> {
  switch (table) {
    case 'topics':
      return {
        id: String(row.id),
        domainId: String(row.domain_id),
        slug: String(row.slug),
        parentSlug: (row.parent_slug as string | null) ?? null,
        tabGroup: String(row.tab_group),
        templateKind: String(row.template_kind || 'theory-practice'),
        assetType: (row.asset_type as string | null) ?? null,
        title: String(row.title),
        description: String(row.description ?? ''),
        sortOrder: Number(row.sort_order ?? 0),
        isActive: row.is_active !== false,
        isSeed: Boolean(row.is_seed),
        meta: (row.meta as Record<string, unknown>) ?? {},
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
        deletedAt: (row.deleted_at as string | null) ?? null,
      };
    case 'references':
      return {
        id: String(row.id),
        domainId: String(row.domain_id),
        code: String(row.code),
        refType: String(row.ref_type || 'law'),
        docNumber: String(row.doc_number ?? ''),
        effectiveStatus: String(row.effective_status || 'active'),
        symbolNotation: String(row.symbol_notation ?? ''),
        title: String(row.title),
        summaryMd: String(row.summary_md ?? ''),
        contentMd: String(row.content_md ?? ''),
        relatedRefCodes: Array.isArray(row.related_ref_codes) ? row.related_ref_codes : [],
        tags: Array.isArray(row.tags) ? row.tags : [],
        sortOrder: Number(row.sort_order ?? 0),
        isSeed: Boolean(row.is_seed),
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
        deletedAt: (row.deleted_at as string | null) ?? null,
      };
    case 'lessons':
      return {
        id: String(row.id),
        domainId: String(row.domain_id),
        topicSlug: String(row.topic_slug),
        approach: String(row.approach || 'general'),
        methodTag: String(row.method_tag ?? ''),
        title: String(row.title),
        summaryMd: String(row.summary_md ?? ''),
        contentMd: String(row.content_md ?? ''),
        refIds: Array.isArray(row.ref_ids) ? row.ref_ids : [],
        sortOrder: Number(row.sort_order ?? 0),
        isSeed: Boolean(row.is_seed),
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
        deletedAt: (row.deleted_at as string | null) ?? null,
      };
    case 'exercises':
      return {
        id: String(row.id),
        domainId: String(row.domain_id),
        topicSlug: String(row.topic_slug),
        type: String(row.type || 'mcq'),
        approach: String(row.approach || 'general'),
        methodTag: String(row.method_tag ?? ''),
        difficulty: Number(row.difficulty ?? 2),
        sourceLabel: String(row.source_label ?? ''),
        questionMd: String(row.question_md ?? ''),
        options:
          row.options && typeof row.options === 'object'
            ? (row.options as Record<string, string>)
            : {},
        correctAnswer: String(row.correct_answer ?? ''),
        solutionMd: String(row.solution_md ?? ''),
        refIds: Array.isArray(row.ref_ids) ? row.ref_ids : [],
        interactivePayload:
          (row.interactive_payload as Record<string, unknown> | null) ?? null,
        sortOrder: Number(row.sort_order ?? 0),
        isSeed: Boolean(row.is_seed),
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
        deletedAt: (row.deleted_at as string | null) ?? null,
      };
    case 'models':
      return {
        id: String(row.id),
        domainId: String(row.domain_id),
        topicSlug: String(row.topic_slug),
        assetType: String(row.asset_type ?? ''),
        modelKind: String(row.model_kind || 'custom'),
        title: String(row.title),
        schemaJson: (row.schema_json as Record<string, unknown>) ?? {},
        savedScenariosJson: Array.isArray(row.saved_scenarios_json)
          ? row.saved_scenarios_json
          : [],
        isSeed: Boolean(row.is_seed),
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
        deletedAt: (row.deleted_at as string | null) ?? null,
      };
    case 'user_progress':
      return {
        id: String(row.id),
        domainId: String(row.domain_id),
        exerciseId: String(row.exercise_id),
        isWrong: Boolean(row.is_wrong),
        isMarked: Boolean(row.is_marked),
        attempts: Number(row.attempts ?? 0),
        wrongCount: Number(row.wrong_count ?? 0),
        lastAnswer: String(row.last_answer ?? ''),
        personalNote: String(row.personal_note ?? ''),
        lastPracticedAt: String(row.last_practiced_at),
        updatedAt: String(row.updated_at),
        deletedAt: (row.deleted_at as string | null) ?? null,
      };
    case 'exam_sessions':
      return {
        id: String(row.id),
        domainId: String(row.domain_id),
        title: String(row.title),
        status: String(row.status || 'in-progress'),
        configJson: (row.config_json as Record<string, unknown>) ?? {},
        questionIds: Array.isArray(row.question_ids) ? row.question_ids : [],
        answersJson: (row.answers_json as Record<string, unknown>) ?? {},
        resultJson: (row.result_json as Record<string, unknown> | null) ?? null,
        startedAt: String(row.started_at),
        endsAt: String(row.ends_at),
        submittedAt: (row.submitted_at as string | null) ?? null,
        updatedAt: String(row.updated_at),
        deletedAt: (row.deleted_at as string | null) ?? null,
      };
  }
}

export async function syncKnowledgeDomain(params: {
  supabase: SupabaseClient;
  userId: string;
  domainId: string;
  forceFullResync?: boolean;
}): Promise<{ pushedCount: number; pulledCount: number; pendingOutboxCount: number }> {
  const { supabase, userId, domainId, forceFullResync = false } = params;
  const watermarkKey = `watermark:${userId}:${domainId}`;

  // 1. Flush pending Outbox records (deduplicated by table + recordId)
  const outbox = await listOutboxEntries(domainId);
  const byTable = new Map<KbTableName, Set<string>>();
  const processedOutboxIds: number[] = [];

  for (const item of outbox) {
    if (typeof item.outboxId === 'number') {
      processedOutboxIds.push(item.outboxId);
    }
    if (!byTable.has(item.table)) {
      byTable.set(item.table, new Set());
    }
    byTable.get(item.table)!.add(item.recordId);
  }

  // If forceFullResync requested, push all non-seed local records
  if (forceFullResync) {
    for (const store of KB_STORES) {
      const allLocal = await getDomainRecords<{
        id: string;
        domainId: string;
        isSeed?: boolean;
        deletedAt?: string | null;
      }>(store, domainId, true);
      for (const rec of allLocal) {
        if (!rec.isSeed) {
          if (!byTable.has(store)) byTable.set(store, new Set());
          byTable.get(store)!.add(rec.id);
        }
      }
    }
  }

  let pushedCount = 0;
  for (const [table, idSet] of byTable.entries()) {
    const remoteRows: Record<string, unknown>[] = [];
    for (const recordId of idSet) {
      const localRec = await getRecordById<Record<string, unknown>>(table, recordId);
      if (localRec && !localRec.isSeed) {
        remoteRows.push(await toRemoteRow(table, localRec, userId, supabase, domainId));
      }
    }
    if (remoteRows.length > 0) {
      const conflictTarget =
        table === 'topics'
          ? 'user_id,id'
          : table === 'references'
            ? 'user_id,id'
            : table === 'user_progress'
              ? 'user_id,domain_id,exercise_id'
              : 'user_id,id';

      const { error } = await supabase
        .from(SQL_TABLE_MAP[table])
        .upsert(remoteRows, { onConflict: conflictTarget });

      if (error) {
        throw formatKbSupabaseError(error);
      }
      pushedCount += remoteRows.length;
    }
  }

  if (processedOutboxIds.length > 0) {
    await removeOutboxEntries(processedOutboxIds);
  }

  // 2. Pull Delta updates since last watermark
  const lastPulledAt = forceFullResync ? null : await getSyncMeta(watermarkKey);
  let maxUpdatedAt = lastPulledAt || '';
  let pulledCount = 0;

  for (const table of KB_STORES) {
    let query = supabase
      .from(SQL_TABLE_MAP[table])
      .select('*')
      .eq('user_id', userId)
      .eq('domain_id', domainId);

    if (lastPulledAt) {
      query = query.gt('updated_at', lastPulledAt);
    }

    const { data, error } = await query;
    if (error) {
      throw formatKbSupabaseError(error);
    }

    if (Array.isArray(data) && data.length > 0) {
      const mapped: Array<{ id: string; domainId: string; isSeed?: boolean }> = [];
      for (const row of data) {
        const converted = fromRemoteRow(table, row as Record<string, unknown>) as {
          id: string;
          domainId: string;
          updatedAt: string;
          isSeed?: boolean;
        };
        if (converted.updatedAt > maxUpdatedAt) {
          maxUpdatedAt = converted.updatedAt;
        }
        // Only apply remote if newer than local
        const existing = await getRecordById<{ updatedAt?: string }>(table, converted.id);
        if (!existing?.updatedAt || converted.updatedAt >= existing.updatedAt) {
          mapped.push(converted);
        }
      }

      if (mapped.length > 0) {
        await putDomainRecordsBulk(table, mapped, { enqueueSync: false });
        pulledCount += mapped.length;
      }
    }
  }

  const nextWatermark = maxUpdatedAt || new Date().toISOString();
  await setSyncMeta(watermarkKey, nextWatermark);

  const remainingOutbox = await listOutboxEntries(domainId);
  return {
    pushedCount,
    pulledCount,
    pendingOutboxCount: remainingOutbox.length,
  };
}
