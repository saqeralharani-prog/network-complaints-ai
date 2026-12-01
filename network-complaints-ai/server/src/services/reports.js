import { query, withTransaction } from '../db/pool.js';
import { config } from '../config.js';
import { isValidCategory } from '../domain/categories.js';
import { allowedNextStatuses, canTransition } from '../domain/status.js';
import { normalizeLocation } from '../utils/location.js';
import { decrypt, encrypt, safeEqualHex, sha256 } from '../utils/crypto.js';
import { AppError, badRequest, conflict, gone, notFound } from '../utils/errors.js';

const AI_FIELDS = ['categoryCode', 'summary', 'location', 'affectedService', 'durationText', 'impactLevel'];

async function nextReferenceNumber(client) {
  const year = new Date().getUTCFullYear();
  const { rows } = await client.query(
    `INSERT INTO reference_counters (year, last_value) VALUES ($1, 1)
     ON CONFLICT (year) DO UPDATE SET last_value = reference_counters.last_value + 1
     RETURNING last_value`,
    [year],
  );
  return `NET-${year}-${String(rows[0].last_value).padStart(4, '0')}`;
}

/** Atomic final submission (section 12 of the backend spec). */
export async function submitReport(input) {
  const f = input.confirmedFields;

  return withTransaction(async (client) => {
    let draft = null;
    let reportType;
    let description;

    if (input.draftId) {
      if (!input.draftToken) throw badRequest('رمز المسودة مفقود');
      const { rows } = await client.query('SELECT * FROM report_drafts WHERE id=$1 FOR UPDATE', [input.draftId]);
      draft = rows[0];
      if (!draft || !safeEqualHex(draft.token_hash, sha256(input.draftToken))) throw notFound('المسودة غير موجودة');
      // Idempotency: a retried request returns the same report instead of creating a duplicate
      if (draft.status === 'submitted' && draft.submitted_report_id) {
        const r = await client.query('SELECT reference_number, created_at FROM reports WHERE id=$1', [
          draft.submitted_report_id,
        ]);
        return { referenceNumber: r.rows[0].reference_number, createdAt: r.rows[0].created_at, duplicate: true };
      }
      if (draft.status !== 'analyzed' || new Date(draft.expires_at) < new Date()) {
        throw gone('انتهت صلاحية التحليل. أعد تحليل البلاغ ثم أرسله.');
      }
      reportType = draft.report_type;
      description = draft.description;
    } else {
      if (!input.reportType || !input.description) throw badRequest('نوع البلاغ ونصه مطلوبان');
      reportType = input.reportType;
      description = input.description;
    }

    if (!isValidCategory(reportType, f.categoryCode)) {
      throw badRequest('التصنيف المختار لا يتبع نوع البلاغ', [{ field: 'confirmedFields.categoryCode', message: 'تصنيف غير صالح' }]);
    }
    if (reportType === 'complaint' && !f.location) {
      throw badRequest('اكتب موقع المشكلة', [{ field: 'confirmedFields.location', message: 'الموقع مطلوب للشكوى' }]);
    }

    const ai = draft?.ai_result ?? null;
    const editedFields = ai ? AI_FIELDS.filter((k) => (ai[k] ?? null) !== (f[k] ?? null)) : [];
    const referenceNumber = await nextReferenceNumber(client);

    const { rows } = await client.query(
      `INSERT INTO reports (reference_number, student_name, phone_encrypted, report_type, original_description,
         category_code, summary, location, location_key, affected_service, duration_text, impact_level, scope_status,
         analysis_source, was_ai_edited, edited_fields)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING id, reference_number, created_at`,
      [
        referenceNumber,
        input.studentName,
        encrypt(input.phoneNumber),
        reportType,
        description,
        f.categoryCode,
        f.summary,
        f.location,
        normalizeLocation(f.location),
        f.affectedService,
        f.durationText,
        f.impactLevel,
        ai?.scopeStatus ?? null,
        draft ? 'ai' : 'manual',
        editedFields.length > 0,
        editedFields,
      ],
    );
    const report = rows[0];

    if (draft) {
      await client.query(
        `INSERT INTO ai_analyses (report_id, model_id, prompt_version, result_json, latency_ms) VALUES ($1,$2,$3,$4,$5)`,
        [report.id, draft.model_id || config.groq.model, draft.prompt_version || config.promptVersion, ai, draft.latency_ms],
      );
      await client.query(`UPDATE report_drafts SET status='submitted', submitted_report_id=$2 WHERE id=$1`, [
        draft.id,
        report.id,
      ]);
    }
    await client.query(
      `INSERT INTO report_events (report_id, event_type, new_status, actor_label, note)
       VALUES ($1,'created','submitted','مقدم البلاغ',$2)`,
      [report.id, draft ? 'تم الإرسال بعد مراجعة تحليل الذكاء الاصطناعي' : 'تم الإرسال بتعبئة يدوية'],
    );
    return { referenceNumber: report.reference_number, createdAt: report.created_at, duplicate: false };
  });
}

/* ------------------------------ Admin ------------------------------ */

function buildFilters(q) {
  const where = [];
  const params = [];
  const add = (sql, v) => {
    params.push(v);
    where.push(sql.replace('?', `$${params.length}`));
  };
  if (q.type) add('r.report_type = ?', q.type);
  if (q.status) add('r.status = ?', q.status);
  if (q.category) add('r.category_code = ?', q.category);
  if (q.location) add('r.location_key = ?', normalizeLocation(q.location));
  if (q.from) add('r.created_at >= ?::date', q.from);
  if (q.to) add(`r.created_at < (?::date + interval '1 day')`, q.to);
  if (q.q) {
    params.push(`%${q.q}%`);
    const p = `$${params.length}`;
    where.push(
      `(r.reference_number ILIKE ${p} OR r.student_name ILIKE ${p} OR r.summary ILIKE ${p} OR r.location ILIKE ${p} OR r.original_description ILIKE ${p})`,
    );
  }
  return { whereSql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

export async function listReports(q) {
  const { whereSql, params } = buildFilters(q);
  const total = await query(`SELECT count(*)::int AS n FROM reports r ${whereSql}`, params);
  const offset = (q.page - 1) * q.pageSize;
  const { rows } = await query(
    `SELECT r.id, r.reference_number, r.student_name, r.report_type, r.category_code, c.name_ar AS category_name,
            r.summary, r.location, r.impact_level, r.status, r.was_ai_edited, r.analysis_source, r.created_at
     FROM reports r JOIN categories c ON c.code = r.category_code
     ${whereSql}
     ORDER BY r.created_at DESC
     LIMIT ${q.pageSize} OFFSET ${offset}`,
    params,
  );
  return { items: rows.map(toListItem), total: total.rows[0].n, page: q.page, pageSize: q.pageSize };
}

function toListItem(r) {
  return {
    id: r.id,
    referenceNumber: r.reference_number,
    studentName: r.student_name,
    reportType: r.report_type,
    categoryCode: r.category_code,
    categoryName: r.category_name,
    summary: r.summary,
    location: r.location,
    impactLevel: r.impact_level,
    status: r.status,
    wasAiEdited: r.was_ai_edited,
    analysisSource: r.analysis_source,
    createdAt: r.created_at,
  };
}

export async function getReport(id) {
  const { rows } = await query(
    `SELECT r.*, c.name_ar AS category_name FROM reports r JOIN categories c ON c.code=r.category_code WHERE r.id=$1`,
    [id],
  );
  const r = rows[0];
  if (!r) throw notFound('البلاغ غير موجود');
  const [ai, events, notes, similar] = await Promise.all([
    query('SELECT model_id, prompt_version, result_json, latency_ms, created_at FROM ai_analyses WHERE report_id=$1', [id]),
    query('SELECT event_type, old_status, new_status, actor_label, note, created_at FROM report_events WHERE report_id=$1 ORDER BY created_at', [id]),
    query('SELECT id, admin_name, body, created_at FROM report_notes WHERE report_id=$1 ORDER BY created_at DESC', [id]),
    r.location_key
      ? query(
          `SELECT count(*)::int AS n FROM reports WHERE category_code=$1 AND location_key=$2 AND id<>$3 AND created_at > now() - interval '30 days'`,
          [r.category_code, r.location_key, id],
        )
      : Promise.resolve({ rows: [{ n: 0 }] }),
  ]);
  return {
    id: r.id,
    referenceNumber: r.reference_number,
    studentName: r.student_name,
    phoneNumber: decrypt(r.phone_encrypted),
    reportType: r.report_type,
    originalDescription: r.original_description,
    categoryCode: r.category_code,
    categoryName: r.category_name,
    summary: r.summary,
    location: r.location,
    affectedService: r.affected_service,
    durationText: r.duration_text,
    impactLevel: r.impact_level,
    scopeStatus: r.scope_status,
    status: r.status,
    allowedNextStatuses: allowedNextStatuses(r.status),
    analysisSource: r.analysis_source,
    wasAiEdited: r.was_ai_edited,
    editedFields: r.edited_fields,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    aiAnalysis: ai.rows[0]
      ? {
          modelId: ai.rows[0].model_id,
          promptVersion: ai.rows[0].prompt_version,
          result: ai.rows[0].result_json,
          latencyMs: ai.rows[0].latency_ms,
          createdAt: ai.rows[0].created_at,
        }
      : null,
    events: events.rows.map((e) => ({
      eventType: e.event_type,
      oldStatus: e.old_status,
      newStatus: e.new_status,
      actor: e.actor_label,
      note: e.note,
      createdAt: e.created_at,
    })),
    notes: notes.rows.map((n) => ({ id: n.id, adminName: n.admin_name, body: n.body, createdAt: n.created_at })),
    similarCount: similar.rows[0].n,
  };
}

export async function changeStatus(id, { status, note }, admin) {
  return withTransaction(async (client) => {
    const { rows } = await client.query('SELECT status FROM reports WHERE id=$1 FOR UPDATE', [id]);
    if (!rows[0]) throw notFound('البلاغ غير موجود');
    const from = rows[0].status;
    if (from === status) throw conflict('البلاغ بهذه الحالة بالفعل');
    if (!canTransition(from, status)) throw new AppError(422, 'invalid_transition', 'لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية');
    await client.query(
      `UPDATE reports SET status=$2::varchar, updated_at=now(),
         completed_at = CASE WHEN $2::varchar='completed' THEN now() ELSE completed_at END,
         closed_at = CASE WHEN $2::varchar='closed' THEN now() ELSE closed_at END
       WHERE id=$1`,
      [id, status],
    );
    await client.query(
      `INSERT INTO report_events (report_id, event_type, old_status, new_status, actor_id, actor_label, note)
       VALUES ($1,'status_changed',$2,$3,$4,$5,$6)`,
      [id, from, status, admin.id, admin.name, note],
    );
    return { status, allowedNextStatuses: allowedNextStatuses(status) };
  });
}

export async function addNote(id, body, admin) {
  const exists = await query('SELECT 1 FROM reports WHERE id=$1', [id]);
  if (!exists.rows[0]) throw notFound('البلاغ غير موجود');
  const { rows } = await query(
    `INSERT INTO report_notes (report_id, admin_id, admin_name, body) VALUES ($1,$2,$3,$4) RETURNING id, admin_name, body, created_at`,
    [id, admin.id, admin.name, body],
  );
  return { id: rows[0].id, adminName: rows[0].admin_name, body: rows[0].body, createdAt: rows[0].created_at };
}

export async function exportReportsCsv(q) {
  const { whereSql, params } = buildFilters(q);
  const { rows } = await query(
    `SELECT r.reference_number, r.created_at, r.report_type, c.name_ar AS category_name, r.status, r.location,
            r.summary, r.affected_service, r.duration_text, r.impact_level, r.student_name, r.was_ai_edited, r.analysis_source
     FROM reports r JOIN categories c ON c.code=r.category_code ${whereSql} ORDER BY r.created_at DESC LIMIT 10000`,
    params,
  );
  const header = ['رقم البلاغ', 'التاريخ', 'النوع', 'التصنيف', 'الحالة', 'الموقع', 'الملخص', 'الخدمة المتأثرة', 'المدة', 'الأثر', 'مقدم البلاغ', 'عُدّل بعد AI', 'المصدر'];
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    // Prevent CSV/formula injection in spreadsheet apps
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = rows.map((r) =>
    [
      r.reference_number,
      new Date(r.created_at).toISOString(),
      r.report_type === 'complaint' ? 'شكوى' : 'مقترح',
      r.category_name,
      r.status,
      r.location,
      r.summary,
      r.affected_service,
      r.duration_text,
      r.impact_level,
      r.student_name,
      r.was_ai_edited ? 'نعم' : 'لا',
      r.analysis_source,
    ]
      .map(esc)
      .join(','),
  );
  return '\uFEFF' + [header.map(esc).join(','), ...lines].join('\r\n');
}
