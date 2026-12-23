# Lead Desk — Incident Report

## Overview

This document records the six issues identified in the Lead Desk application, their root causes, the fixes implemented, and the regression tests added to prevent recurrence.

All six incidents have been resolved and tested.

---

## Incident 1: Late-Night Leads Missing from Daily Summary

**Status:** Resolved  
**Area:** Daily digest / Date handling

### Issue
Leads submitted late at night were missing from the following morning's daily summary.

### Root Cause
The digest date-window calculation handled date boundaries inconsistently. This could result in records near midnight being excluded from the intended reporting day.

### Fix Implemented
- Made the digest window explicitly use the Asia/Kolkata timezone (IST).
- Calculated the previous calendar day's boundaries in IST.
- Converted those boundaries to UTC for querying the database.
- Changed the query to use a half-open interval (`>= start` and `< end`) to avoid boundary ambiguity.

### Regression Test
Added tests covering:
- The expected previous-day date.
- The exact UTC boundaries of the IST reporting window.
- Leads submitted late at night.
- Leads outside the reporting window.

**Result:** Regression tests pass.

---

## Incident 2: Leads Today Counter Resets on the Live Site

**Status:** Resolved  
**Area:** Dashboard statistics / Data persistence

### Issue
The dashboard's Leads Today counter reset unexpectedly on the live application, even though the leads were still stored in the database.

### Root Cause
The counter was maintained using an in-memory variable inside the application process. It was therefore not persistent and could reset when the application restarted or another application instance handled the request.

### Fix Implemented
- Removed the in-memory counter.
- Made SQLite the source of truth for the statistic.
- Calculate the count directly from persisted lead records.
- Use IST calendar-day boundaries converted to UTC.
- Use a half-open date interval to avoid counting records from adjacent days.

### Regression Test
Added tests covering:
- Counting leads created on the current IST calendar day.
- Excluding leads from previous and future days.
- Returning zero when no leads exist for the current day.

**Result:** Regression tests pass.

---

## Incident 3: Lead List Takes Several Seconds to Load

**Status:** Resolved  
**Area:** Database queries / Performance

### Issue
The lead list became slow when loading a few hundred records.

### Root Cause
The endpoint used an N+1 query pattern. It first fetched the leads and then executed additional database queries for individual lead records to retrieve owner information and note counts.

This caused the number of database queries to increase with the number of leads.

### Fix Implemented
- Replaced the repeated per-lead queries with a consolidated SQL query.
- Used a `LEFT JOIN` to retrieve owner information.
- Used an aggregated subquery to calculate note counts.
- Preserved the existing access-control filtering and ordering.

### Regression Test
Added tests verifying:
- Correct owner information.
- Correct note counts.
- Correct handling of leads without assigned owners.

**Result:** Regression tests pass.

---

## Incident 4: Sales Manager Can Access Accounts Team Leads

**Status:** Resolved  
**Area:** Authorization / Role-based access control

### Issue
A manager could access leads belonging to another team.

### Root Cause
The original access-control logic treated managers as having unrestricted lead access. Additionally, individual lead-detail and note-creation endpoints did not consistently enforce the same access restrictions as the lead-list endpoint.

### Fix Implemented
Updated the authorization logic to enforce role-based access:

- **Admin:** Can access all leads.
- **Manager:** Can access leads belonging to their own team.
- **Member:** Can access leads within their team according to assignment rules.

Applied the access scope to:
- Lead listing.
- Individual lead retrieval.
- Note creation.

Unauthorized lead access returns `404` to avoid revealing whether an inaccessible resource exists.

### Regression Test
Added tests covering:
- Manager access to their own team's leads.
- Manager restrictions against other teams.
- Member and admin access rules.
- Direct access to leads outside the user's scope.
- Attempts to add notes to inaccessible leads.

**Result:** All regression tests pass.

---

## Incident 5: Existing Notes Appear Empty After Database Migration

**Status:** Resolved  
**Area:** Database migrations / Data integrity

### Issue
Existing notes appeared empty after the database migration that introduced the `content` column.

### Root Cause
The original migration added the `content` column but used an incorrect condition in its backfill statement:

```sql
UPDATE notes
SET content = body
WHERE content IS NOT NULL;
```

Newly added columns contain `NULL` for existing records, so the condition prevented the required backfill.

### Fix Implemented
- Preserved the previously applied migrations.
- Added a new migration to backfill records where `content` is `NULL`.

```sql
UPDATE notes
SET content = body
WHERE content IS NULL;
```

This ensures existing note content is retained without overwriting records that already contain a value.

### Regression Test
Added migration tests covering:
- Applying the original notes migrations.
- Creating notes using the original schema.
- Applying the new backfill migration.
- Verifying that existing content is restored.
- Verifying that non-null content remains unchanged.
- Verifying that the migration is not applied repeatedly.

**Result:** Migration regression tests pass.

---

## Incident 6: Duplicate Thank-You Emails and Duplicate Leads

**Status:** Resolved  
**Area:** API idempotency / Duplicate submissions

### Issue
Users could submit the enquiry form multiple times, resulting in duplicate lead records and duplicate thank-you emails.

### Root Cause
Although the frontend generated a `submission_id`, the backend did not enforce idempotency using that identifier.

Repeated requests with the same submission identifier could therefore create multiple records and trigger multiple email sends.

### Fix Implemented
- Added a partial unique index on `submission_id`.
- Kept support for existing requests where `submission_id` is `NULL`.
- Used an SQLite conflict-handling insert to prevent duplicate records.
- Returned the existing lead when a duplicate submission was received.
- Triggered the thank-you email only when a new lead was successfully created.

### Regression Test
Added tests covering:
- Repeated requests with the same submission identifier.
- Concurrent duplicate submissions.
- Ensuring only one lead is created.
- Ensuring only one thank-you email is generated.
- Allowing separate submissions with different identifiers.

**Result:** Regression tests pass.

---

## Final Verification

| # | Incident | Status |
|---|---|---|
| 1 | Late-night leads missing from daily summary | Resolved |
| 2 | Leads Today counter resetting | Resolved |
| 3 | Slow lead-list loading | Resolved |
| 4 | Cross-team lead access | Resolved |
| 5 | Existing notes appearing empty | Resolved |
| 6 | Duplicate leads and thank-you emails | Resolved |

### Verification Summary

- All six reported issues have been addressed.
- Regression tests have been added for all six fixes.
- The test suite has been executed successfully.
- Existing application structure and technology stack have been retained.

**Final Status: All six incidents resolved.**