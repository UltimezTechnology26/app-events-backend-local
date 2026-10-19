// modules/professionals-email-audit/professionals-email-audit.repository.ts
//
// Every query for the Professionals email audit lives here. Read-only: nothing in this module
// writes to cln_professionals.
import { FilterQuery, PipelineStage } from 'mongoose'
import { ProfessionalM } from '../professionals/professionals.models'
import { DuplicateGroupDoc, EmailAuditProfessional } from './professionals-email-audit.types'

// A usable email is a string with at least one non-space character.
const HAS_EMAIL_FILTER: FilterQuery<EmailAuditProfessional> = { email_id: { $type: 'string', $regex: /\S/ } }
const WITHOUT_EMAIL_FILTER: FilterQuery<EmailAuditProfessional> = { $nor: [HAS_EMAIL_FILTER] }
const BLANK_EMAIL_FILTER: FilterQuery<EmailAuditProfessional> = { email_id: { $type: 'string', $regex: /^\s*$/ } }
const MISSING_EMAIL_FILTER: FilterQuery<EmailAuditProfessional> = { email_id: { $exists: false } }

const AUDIT_PROJECTION = { _id: 1, full_name: 1, user_name: 1, email_id: 1, login_status: 1, created_date_n_time: 1 }
const MIN_DUPLICATE_GROUP_SIZE = 2

export type EmailAuditKind = 'with_email' | 'without_email'

const KIND_FILTER: Record<EmailAuditKind, FilterQuery<EmailAuditProfessional>> = {
  with_email: HAS_EMAIL_FILTER,
  without_email: WITHOUT_EMAIL_FILTER,
}

function buildFilter(kind: EmailAuditKind, searchRegex: RegExp | null): FilterQuery<EmailAuditProfessional> {
  if (!searchRegex) return KIND_FILTER[kind]
  return {
    $and: [KIND_FILTER[kind], { $or: [{ full_name: searchRegex }, { user_name: searchRegex }, { email_id: searchRegex }] }],
  }
}

export function findProfessionalsPage(kind: EmailAuditKind, searchRegex: RegExp | null, skip: number, limit: number) {
  return ProfessionalM.find(buildFilter(kind, searchRegex), AUDIT_PROJECTION)
    .sort({ _id: -1 })
    .skip(skip)
    .limit(limit)
    .lean<EmailAuditProfessional[]>()
}

export function countProfessionals(kind: EmailAuditKind, searchRegex: RegExp | null) {
  return ProfessionalM.countDocuments(buildFilter(kind, searchRegex))
}

export function countAllProfessionals() {
  return ProfessionalM.countDocuments({})
}

export function countBlankEmail() {
  return ProfessionalM.countDocuments(BLANK_EMAIL_FILTER)
}

export function countMissingEmail() {
  return ProfessionalM.countDocuments(MISSING_EMAIL_FILTER)
}

/** Groups professionals by trimmed, lowercased email and keeps only emails shared by 2+ professionals. */
export function aggregateDuplicateGroups() {
  const pipeline: PipelineStage[] = [
    { $match: HAS_EMAIL_FILTER },
    {
      $group: {
        _id: { $toLower: { $trim: { input: '$email_id' } } },
        members: { $push: { _id: '$_id', full_name: '$full_name', user_name: '$user_name', email_id: '$email_id', login_status: '$login_status', created_date_n_time: '$created_date_n_time' } },
      },
    },
    { $match: { $expr: { $gte: [{ $size: '$members' }, MIN_DUPLICATE_GROUP_SIZE] } } },
    { $sort: { _id: 1 } },
  ]
  return ProfessionalM.aggregate<DuplicateGroupDoc>(pipeline).allowDiskUse(true)
}
