/**
 * One-off backfill: creates the missing SEO row in `cln_app_seo_details` (entity_type 'professional')
 * for every professional that has none, built from their basic details with the SAME rules the app uses when
 * a professional saves their profile (professionals.self-service.service.ts):
 *   meta_title / og_title / twitter_title = "<full_name> | Coinpedia User Profile"
 *   meta_keywords                         = <full_name>
 *   meta_description / og_ / twitter_     = user_bio with HTML removed, cut to 160 characters (blank when no bio)
 *   robots_index / robots_follow          = index / follow (the model's own defaults)
 *
 * Rules
 *   - Only professionals with NO shared row yet get one; existing rows are never read for change or modified.
 *   - Professionals without a full_name are skipped (nothing to build a title from).
 *   - Fresh numeric _id from the shared counter; rows carry `migration_batch: 'backfill-professional-seo'`, so they
 *     can be found / removed:  db.cln_app_seo_details.deleteMany({ migration_batch: 'backfill-professional-seo' })
 *   - Dry-run by default: prints the plan and writes NOTHING. Pass --apply to insert.
 *   - --approved-only limits it to approved + active professionals (approval_status 1, login_status 1).
 *   - Idempotent: a second run finds nothing left to insert.
 *
 * Run: node scripts/migrations/backfill-professional-seo.js [--approved-only] [--apply]
 */
require('dotenv').config({ quiet: true })
const mongoose = require('mongoose')
const indentityCounterM = require('../../models/indentity_counterM')

const SHARED = 'cln_app_seo_details'
const COUNTER_KEY = 'cln_app_seo_details'
const BATCH_TAG = 'backfill-professional-seo'
const BATCH_SIZE = 1000
const DESCRIPTION_MAX = 160
const TITLE_SUFFIX = ' | Coinpedia User Profile'

const apply = process.argv.includes('--apply')
const approvedOnly = process.argv.includes('--approved-only')

const stripHtml = (value) => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim()

function buildDoc(id, professional, now) {
  const fullName = String(professional.full_name).trim()
  const title = `${fullName}${TITLE_SUFFIX}`
  const description = stripHtml(professional.user_bio).slice(0, DESCRIPTION_MAX)
  return {
    _id: id,
    entity_type: 'professional',
    entity_row_id: professional._id,
    meta_title: title,
    meta_keywords: fullName,
    meta_description: description,
    robots_index: 'index',
    robots_follow: 'follow',
    og_title: title,
    og_description: description,
    twitter_title: title,
    twitter_description: description,
    twitter_creator: '',
    header_structure: [],
    created_by: { type: 'system', id: null },
    created_at: now,
    updated_by: null,
    updated_at: null,
    migration_batch: BATCH_TAG,
  }
}

async function reserveIds(count) {
  const res = await indentityCounterM.findOneAndUpdate({ model: COUNTER_KEY }, { $inc: { count } }, { upsert: true, new: true })
  return res.count - count + 1
}

async function main() {
  await mongoose.connect(process.env.LIVE_MAIN_DB_URL.trim(), { serverSelectionTimeoutMS: 20000 })
  const db = mongoose.connection.db
  const shared = db.collection(SHARED)
  console.log(`database: ${db.databaseName}   mode: ${apply ? 'APPLY (writing)' : 'DRY RUN (no writes)'}   scope: ${approvedOnly ? 'approved + active only' : 'all professionals'}`)

  const have = new Set(await shared.distinct('entity_row_id', { entity_type: 'professional' }))
  const filter = approvedOnly ? { approval_status: 1, login_status: 1 } : {}
  const todo = []
  let alreadyHave = 0
  let noName = 0
  for await (const p of db.collection('cln_professionals').find(filter).project({ full_name: 1, user_bio: 1 })) {
    if (have.has(p._id)) { alreadyHave++; continue }
    if (!p.full_name || !String(p.full_name).trim()) { noName++; continue }
    todo.push(p)
  }
  console.log(`professionals in scope with a row already=${alreadyHave} | skipped (no full_name)=${noName} | to INSERT=${todo.length}`)
  todo.slice(0, 3).forEach((p) => console.log(`  e.g. #${p._id}  "${buildDoc(0, p, new Date()).meta_title}"  desc: "${buildDoc(0, p, new Date()).meta_description.slice(0, 50)}"`))

  if (!apply) {
    console.log('\nDry run only - nothing written. Re-run with --apply to insert.')
    return
  }

  // Keep the counter at or above the highest existing _id before reserving ids.
  const [top] = await shared.find({}).sort({ _id: -1 }).limit(1).project({ _id: 1 }).toArray()
  await indentityCounterM.updateOne({ model: COUNTER_KEY }, { $max: { count: top ? top._id : 0 } }, { upsert: true })

  const now = new Date()
  let inserted = 0
  for (let i = 0; i < todo.length; i += BATCH_SIZE) {
    const chunk = todo.slice(i, i + BATCH_SIZE)
    const firstId = await reserveIds(chunk.length)
    try {
      await shared.insertMany(chunk.map((p, n) => buildDoc(firstId + n, p, now)), { ordered: false })
      inserted += chunk.length
    } catch (err) {
      // Unique (entity_type, entity_row_id) index: a row the live app created in the meantime is rejected; keep the rest.
      if (err?.code !== 11000 && !err?.writeErrors?.every((w) => w.code === 11000)) throw err
      inserted += err.result?.insertedCount ?? err.insertedCount ?? 0
    }
    process.stdout.write(`  inserted ${inserted}/${todo.length}\r`)
  }
  console.log(`\napplied: inserted=${inserted}`)
}

// The shared DB config keeps timers running, so exit explicitly once finished.
main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('FAILED:', err.message)
    process.exit(1)
  })
