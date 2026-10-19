// modules/professionals-email-audit/professionals-email-audit.service.ts
//
// Read-only audit of cln_professionals email data: who has an email, who doesn't, and which
// emails are shared by more than one professional (compared trimmed and lowercased, with the
// stricter "identical text" figure reported alongside it).
import {
  EMAIL_AUDIT_DUPLICATES_KEY,
  EMAIL_AUDIT_OVERVIEW_KEY,
  readCached,
  writeCached,
} from './professionals-email-audit.cache'
import {
  aggregateDuplicateGroups,
  countAllProfessionals,
  countBlankEmail,
  countMissingEmail,
  countProfessionals,
  EmailAuditKind,
  findProfessionalsPage,
} from './professionals-email-audit.repository'
import {
  DuplicateGroupDoc,
  EmailAuditDuplicateRow,
  EmailAuditListParams,
  EmailAuditOverview,
} from './professionals-email-audit.types'
import { MAX_PAGE_LIMIT, MAX_SEARCH_LENGTH } from './professionals-email-audit.validation'

const DEFAULT_PAGE_LIMIT = 20
const REGEX_SPECIAL_CHARS = /[.*+?^${}()|[\]\\]/g

interface DuplicateStats {
  duplicate_emails: number
  duplicate_professionals: number
  duplicate_extra_rows: number
  duplicate_largest_group: number
  duplicate_emails_exact: number
  duplicate_professionals_exact: number
}

interface DuplicateDataset {
  rows: EmailAuditDuplicateRow[]
  stats: DuplicateStats
}

function toNonNegativeInt(raw: unknown, fallback: number): number {
  const parsed = Number.parseInt(String(raw), 10)
  return Number.isNaN(parsed) || parsed < 0 ? fallback : parsed
}

export function normalizeListParams(skipRaw: unknown, limitRaw: unknown, searchRaw: unknown, refreshRaw: unknown): EmailAuditListParams {
  const limit = Math.min(Math.max(toNonNegativeInt(limitRaw, DEFAULT_PAGE_LIMIT), 1), MAX_PAGE_LIMIT)
  return {
    skip: toNonNegativeInt(skipRaw, 0),
    limit,
    search: typeof searchRaw === 'string' ? searchRaw.trim().slice(0, MAX_SEARCH_LENGTH) : '',
    refresh: refreshRaw === '1',
  }
}

// The search text is escaped before it becomes a RegExp, so user input is only ever matched literally.
function buildSearchRegex(search: string): RegExp | null {
  return search ? new RegExp(search.replace(REGEX_SPECIAL_CHARS, '\\$&'), 'i') : null
}

function countExactDuplicates(groups: DuplicateGroupDoc[]): { emails: number; professionals: number } {
  let emails = 0
  let professionals = 0
  for (const group of groups) {
    const byRawEmail = new Map<string, number>()
    for (const member of group.members) {
      const raw = member.email_id ?? ''
      byRawEmail.set(raw, (byRawEmail.get(raw) ?? 0) + 1)
    }
    for (const count of byRawEmail.values()) {
      if (count > 1) {
        emails += 1
        professionals += count
      }
    }
  }
  return { emails, professionals }
}

function buildDuplicateDataset(groups: DuplicateGroupDoc[]): DuplicateDataset {
  const rows: EmailAuditDuplicateRow[] = groups.flatMap((group) =>
    group.members
      .slice()
      .sort((a, b) => a._id - b._id)
      .map((member) => ({ ...member, normalized_email: group._id, group_size: group.members.length })),
  )
  rows.sort((a, b) => b.group_size - a.group_size || a.normalized_email.localeCompare(b.normalized_email) || a._id - b._id)
  const exact = countExactDuplicates(groups)
  return {
    rows,
    stats: {
      duplicate_emails: groups.length,
      duplicate_professionals: rows.length,
      duplicate_extra_rows: rows.length - groups.length,
      duplicate_largest_group: groups.reduce((max, group) => Math.max(max, group.members.length), 0),
      duplicate_emails_exact: exact.emails,
      duplicate_professionals_exact: exact.professionals,
    },
  }
}

async function getDuplicateDataset(refresh: boolean): Promise<DuplicateDataset> {
  if (!refresh) {
    const cached = await readCached<DuplicateDataset>(EMAIL_AUDIT_DUPLICATES_KEY)
    if (cached) return cached
  }
  const dataset = buildDuplicateDataset(await aggregateDuplicateGroups())
  await writeCached(EMAIL_AUDIT_DUPLICATES_KEY, dataset)
  return dataset
}

export async function getEmailAuditOverview(refresh: boolean) {
  if (!refresh) {
    const cached = await readCached<EmailAuditOverview>(EMAIL_AUDIT_OVERVIEW_KEY)
    if (cached) return { status: true, message: cached }
  }
  const [total, withEmail, withoutEmail, blank, missing, duplicates] = await Promise.all([
    countAllProfessionals(),
    countProfessionals('with_email', null),
    countProfessionals('without_email', null),
    countBlankEmail(),
    countMissingEmail(),
    getDuplicateDataset(refresh),
  ])
  const overview: EmailAuditOverview = {
    total,
    with_email: withEmail,
    without_email: withoutEmail,
    without_email_blank: blank,
    without_email_missing: missing,
    ...duplicates.stats,
    generated_at: new Date().toISOString(),
  }
  await writeCached(EMAIL_AUDIT_OVERVIEW_KEY, overview)
  return { status: true, message: overview }
}

export async function listProfessionalsByEmail(kind: EmailAuditKind, params: EmailAuditListParams) {
  const searchRegex = buildSearchRegex(params.search)
  const [rows, count] = await Promise.all([
    findProfessionalsPage(kind, searchRegex, params.skip, params.limit),
    countProfessionals(kind, searchRegex),
  ])
  return { status: true, message: rows, count }
}

export async function listDuplicateProfessionals(params: EmailAuditListParams) {
  const dataset = await getDuplicateDataset(params.refresh)
  const needle = params.search.toLowerCase()
  const matches = needle
    ? dataset.rows.filter((row) => [row.normalized_email, row.full_name, row.user_name].some((value) => value?.toLowerCase().includes(needle)))
    : dataset.rows
  return { status: true, message: matches.slice(params.skip, params.skip + params.limit), count: matches.length }
}
