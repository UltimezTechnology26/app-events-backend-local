# Professionals - collection usage (app-events DB)

Scope: the live app-events DB (`main_db` on `cluster0`, 215 collections), checked on 2026-10-14 against `app-events-backend-local`.
**Core set** = the 28 collections whose name contains "professional". **Related set** = 10 professional-only collections without that word in the name.

Method: every `.js`/`.ts` file reachable from `index.js` through `require`/`import` (805 of 866 files); a collection counts as **used** when a model or `$lookup` for it appears in one of those files. Dead model files (never imported) do not count. Read/write split comes from the call names (`find`/`aggregate`/`count` vs `save`/`insert`/`update`/`delete`).

**Limits:** reachability is per file, not per function, so a collection used only by a dead function in a live file still shows "Used". The three frontends and the Markets backend were not traced per collection (the Markets backend was only searched by name).

## Core set (name contains "professional"): 28 collections - 26 used, 2 not used

| Collection | Used? | Status | Live docs | Latest row | Where used (reachable code) | Notes |
|---|---|---|---|---|---|---|
| `cln_professionals_podcast_statuses` | **No** | Dead model | 62 | - | - | Model `models/app/professionals_podcast_statusM.js` exists but nothing imports it; no `$lookup` or raw access anywhere. Historical data only. |
| `cln_professionals_wallet_statuses` | **No** | Dead model | 27 | - | - | Model `models/app/professionals_nft_wallet_statusM.js` exists but nothing imports it; no `$lookup` or raw access anywhere. Historical data only. |
| `cln_email_newsletters_sent_professionals` | **Yes** | Used - read only | 139,818 | - | `c/admin_panel/app/newsletter/email_newsletter.js`, `utils/helpers/newsletter_helper.js` | Read-only here (newsletter reports); no writer found in this backend. |
| `cln_event_notify_professionals` | **Yes** | Used - read and write | 794 | 2026-10-13 | `c/admin_panel/app/user.js`, `c/admin_panel/events/event.js`, `c/app/events/event_ticket.js` +5 |  |
| `cln_events_collaboration_professionals_requests` | **Yes** | Used - read and write | 537 | 2026-06-20 | `c/app/events/front_page_events.js`, `c/events/collaboration.js`, `services/events/front_page.ts` |  |
| `cln_professional_feeds` | **Yes** | Used - read only | 476 | 2026-09-01 | `m/sources/sources.feeds.service.ts`, `m/sources/sources.service.ts` | Read through `src/modules/sources` (Sources admin page, `ProfessionalFeedM`). No writer in this backend. |
| `cln_professional_source_urls` | **Yes** | Used - read only | 3,311 | 2026-09-08 | `m/sources/sources.service.ts` | Read through `src/modules/sources` (Sources admin page, `ProfessionalSourceUrlM`). No writer in this backend. |
| `cln_professionals_apple_ids` | **Yes** | Used - read and write | 348 | - | `c/app/users/auth.js`, `utils/helpers/app_helper.js` |  |
| `cln_professionals_awards` | **Yes** | Used - read and write | 1,883 | - | `c/app/link_pages.js`, `c/app/users/awards.js`, `services/app/linkPageServices.ts` +4 |  |
| `cln_professionals_claim_requests` | **Yes** | Used - read and write | 150 | 2026-02-09 | `c/admin_panel/app/user.js`, `c/app/link_pages.js`, `m/professionals-claims/professionals-claims.service.ts` +2 |  |
| `cln_professionals_created_by_admins` | **Yes** | Used - read and write | 3,182 | 2024-03-02 | `c/admin_panel/app/user.js`, `c/admin_panel/events/event.js`, `c/app/link_pages.js` +2 |  |
| `cln_professionals_delete_actions` | **Yes** | Used - read only | 334 | 2026-04-20 | `c/admin_panel/app/user.js`, `c/admin_panel/events/event.js`, `c/app/link_pages.js` +5 | Read by the delete lifecycle screens; no writer found in this backend. |
| `cln_professionals_delete_verifications` | **Yes** | Used - read and write | 308 | 2026-10-03 | `c/admin_panel/app/user.js`, `c/app/users/auth.js`, `c/app/users/setting.js` +3 |  |
| `cln_professionals_disables` | **Yes** | Used - read and write | 1,649 | 2026-10-09 | `c/admin_panel/app/user.js`, `c/admin_panel/events/event.js`, `c/app/users/auth.js` +4 |  |
| `cln_professionals_feedbacks` | **Yes** | Used - read and write | 166 | 2026-10-13 | `c/admin_panel/app/feedback.js`, `c/app/users/feedback.js`, `m/professionals-feedback/professionals-feedback.admin.service.ts` +1 |  |
| `cln_professionals_followers` | **Yes** | Used - read and write | 1,876 | 2026-10-13 | `c/admin_panel/app/user.js`, `c/admin_panel/events/event.js`, `c/app/events/front_page_events.js` +21 | Followers workflow; read by 14 files and joined 17 times. |
| `cln_professionals_google_ids` | **Yes** | Used - read and write | 74,393 | - | `c/admin_panel/app/user.js`, `c/app/users/auth.js`, `utils/helpers/app_helper.js` |  |
| `cln_professionals_ip_addreses` | **Yes** | Used - read and write | 131,089 | 2026-10-14 | `c/admin_panel/app/user.js`, `c/admin_panel/events/event.js`, `m/professionals-audit/professionals-audit.service.ts` +1 | Written by `trackUsers` in `utils/helpers/app_helper.js` on every login (email, Google, Apple). About 1,200-1,700 new rows a month recently; newest 2026-10-14. 137 rows have ObjectId `_id`s, so something other than this model also inserts rows. |
| `cln_professionals_manual_retrievals` | **Yes** | Used - read and write | 10,358 | 2026-10-13 | `c/admin_panel/app/user.js`, `c/admin_panel/app/user/manual_users.js`, `c/admin_panel/app/user/work_experiences.js` +34 |  |
| `cln_professionals_points_lists` | **Yes** | Used - read and write | 20 | 2026-10-11 | `c/admin_panel/app/user.js`, `c/app/users/points.js`, `c/app/users/setting.js` +9 |  |
| `cln_professionals_portfolios` | **Yes** | Used - read only, legacy | 503 | 2024-05-27 | `c/admin_panel/dashboard.js` | Only a `$lookup` in `controllers/admin_panel/dashboard.js` (`GET /admin_panel/dashboard/total_counting_detail`) to count professionals that have a portfolio. No model and no writer; last row 2024-05-27. |
| `cln_professionals_profile_images` | **Yes** | Used - read and write | 6,564 | - | `c/admin_panel/app/feedback.js`, `c/admin_panel/app/meetings/meetings.js`, `c/admin_panel/app/newsletter/email_newsletter.js` +81 |  |
| `cln_professionals_search_locations` | **Yes** | Used - read and write | 157 | 2025-07-01 | `c/admin_panel/events/event.js`, `c/app/events/front_page_events.js`, `m/events-location/events-location-detail.service.ts` | Written from `front_page_events.js`. Latest row 2025-07-01. |
| `cln_professionals_social_links` | **Yes** | Used - read and write | 4,642 | - | `c/admin_panel/app/user.js`, `c/admin_panel/events/event.js`, `c/app/analytics.js` +17 |  |
| `cln_professionals_update_verify_emails` | **Yes** | Used - read and write | 349 | 2026-10-10 | `c/app/users/setting.js`, `m/professionals-account-settings/professionals-account-settings.service.ts` |  |
| `cln_professionals_work_experiences` | **Yes** | Used - read and write | 10,993 | - | `c/admin_panel/app/newsletter/email_newsletter.js`, `c/admin_panel/app/newsletter/subscribe_category.js`, `c/admin_panel/app/user.js` +57 |  |
| `cln_professionals` | **Yes** | Used - read and write | 84,991 | 2026-10-14 | `c/admin_panel/app/feedback.js`, `c/admin_panel/app/meetings/meetings.js`, `c/admin_panel/app/newsletter/email_newsletter.js` +171 | Core user table: signup, login, profile, admin lists, and joins from almost every module. Also read by the Markets backend. |
| `cln_static_professionals_work_positions` | **Yes** | Used - read and write | 108 | 2026-04-08 | `c/admin_panel/app/user.js`, `c/admin_panel/app/user/work_experiences.js`, `c/admin_panel/category_tags/positions.js` +23 |  |

## Related set (professional-only, other names): 10 collections - 10 used, 0 not used

| Collection | Used? | Status | Live docs | Latest row | Where used (reachable code) | Notes |
|---|---|---|---|---|---|---|
| `cln_auth_facebook_accounts` | **Yes** | Used - read only | 5 | - | `c/app/users/auth.js` | Read-only; no writer found in this backend. 5 rows. |
| `cln_auth_telegram_accounts` | **Yes** | Used - read only | 29 | - | `c/app/users/auth.js` | Read-only; no writer found in this backend. 29 rows. |
| `cln_auth_verify_emails` | **Yes** | Used - read and write | 19,949 | - | `c/admin_panel/app/user.js`, `c/admin_panel/app/user_approvals.js`, `c/app/users/auth.js` +8 |  |
| `cln_auth_verify_mobile_numbers` | **Yes** | Used - read and write | 499 | - | `c/app/users/auth.js`, `c/app/users/setting.js`, `m/professionals/professionals.self-service.service.ts` |  |
| `cln_blocked_domains` | **Yes** | Used - read and write | 0 | - | `c/admin_panel/blocked_domian.js`, `c/app/users/auth.js`, `c/app/users/setting.js` +2 | Checked at signup (`controllers/app/users/auth.js`); the collection is empty. |
| `cln_manual_user_positions` | **Yes** | Used - read and write | 2,576 | 2026-09-22 | `c/app/link_pages.js`, `c/app/users/followers.js`, `c/app/users/referrals.js` +8 |  |
| `cln_podcast_user_channels` | **Yes** | Used - read and write | 54 | 2022-02-13 | `c/admin_panel/app/user.js`, `m/professionals/professionals.lifecycle-apply.ts`, `m/professionals/professionals.service.ts` | Written by the professionals admin/lifecycle code; latest data 2022-02-13. |
| `cln_static_user_default_profile_images` | **Yes** | Used - read only | 8 | - | `c/admin_panel/app/user.js`, `c/admin_panel/events/event.js`, `c/app/link_pages.js` +8 |  |
| `cln_static_user_designations` | **Yes** | Used - read and write | 66 | 2025-12-03 | `c/admin_panel/app/user.js`, `c/admin_panel/app/user_approvals.js`, `c/admin_panel/category_tags/user_expertise.js` +19 |  |
| `cln_static_user_looking_for_lists` | **Yes** | Used - read and write | 6 | 2025-12-27 | `c/admin_panel/app/user.js`, `c/admin_panel/app/user_approvals.js`, `c/admin_panel/category_tags/area_of_interests.js` +13 |  |
