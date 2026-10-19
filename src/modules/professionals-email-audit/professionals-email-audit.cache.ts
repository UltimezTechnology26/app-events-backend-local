// modules/professionals-email-audit/professionals-email-audit.cache.ts
//
// The audit is an expensive read (a full-collection group for duplicates plus several counts)
// over data that changes slowly, so it is cached with a short TTL. The module never writes to
// cln_professionals, so there is no write path here to invalidate from - callers pass
// `refresh=1` to bypass the cache, and the TTL bounds how stale a cached answer can be.
const { getCache, setCache } = require('../../../config/cache_helper')

export const EMAIL_AUDIT_CACHE_TTL_SECONDS = 600

export const EMAIL_AUDIT_OVERVIEW_KEY = 'admin:professionals-email-audit:overview'
export const EMAIL_AUDIT_DUPLICATES_KEY = 'admin:professionals-email-audit:duplicates'

export async function readCached<T>(key: string): Promise<T | null> {
  const cached = await getCache({ key })
  return cached.status ? (cached.message as T) : null
}

export async function writeCached<T>(key: string, value: T): Promise<void> {
  await setCache({ key, value, ttl: EMAIL_AUDIT_CACHE_TTL_SECONDS })
}
