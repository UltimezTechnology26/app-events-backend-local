// modules/professionals-email-audit/professionals-email-audit.types.ts

export type EmailAuditTab = 'with_email' | 'without_email' | 'duplicates'

export interface AdminAuthFailure {
  status: false
  message: unknown
}

export interface AdminAuthSuccess {
  status: true
  message: unknown
}

export type AdminAuthResult = AdminAuthSuccess | AdminAuthFailure

/** One professional as shown in every tab - only the fields the audit table needs. */
export interface EmailAuditProfessional {
  _id: number
  full_name?: string
  user_name?: string
  email_id?: string
  login_status?: number
  created_date_n_time?: string | Date
}

/** A professional that shares its email with at least one other professional. */
export interface EmailAuditDuplicateRow extends EmailAuditProfessional {
  normalized_email: string
  group_size: number
}

/** One group out of the duplicate aggregation: every professional sharing one trimmed, lowercased email. */
export interface DuplicateGroupDoc {
  _id: string
  members: EmailAuditProfessional[]
}

export interface EmailAuditOverview {
  total: number
  with_email: number
  without_email: number
  without_email_blank: number
  without_email_missing: number
  duplicate_emails: number
  duplicate_professionals: number
  duplicate_extra_rows: number
  duplicate_largest_group: number
  duplicate_emails_exact: number
  duplicate_professionals_exact: number
  generated_at: string
}

export interface EmailAuditPage {
  rows: EmailAuditProfessional[] | EmailAuditDuplicateRow[]
  count: number
}

export interface EmailAuditListParams {
  skip: number
  limit: number
  search: string
  refresh: boolean
}
