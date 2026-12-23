# Lead Desk — Incident Investigation Report

**Project:** Lead Desk  
**Assignment:** Software Developer Intern — Round 1  
**Repository:** https://github.com/N1n4d0413/lead-desk  
**Developer:** Ninad Kathe  
**Status:** In Progress

---

## Table of Contents

1. [Bug 1 — Missing Late-Night Leads](#bug-1--missing-late-night-leads)
2. [Bug 2 — Leads Today Counter Resets](#bug-2--leads-today-counter-resets)
3. [Bug 3 — Slow Leads Listing](#bug-3--slow-leads-listing)
4. [Bug 4 — Unauthorized Lead Visibility](#bug-4--unauthorized-lead-visibility)
5. [Bug 5 — Missing Notes After Migration](#bug-5--missing-notes-after-migration)
6. [Bug 6 — Duplicate Leads and Thank-You Messages](#bug-6--duplicate-leads-and-thank-you-messages)

---

# Bug 1 — Missing Late-Night Leads

**Status:** Not Started  
**Affected Area:** Daily Digest  
**Relevant Files:** `server/lib/digest.js`

### 1. Problem Description
Describe the reported problem and its impact on the application.

### 2. Reproduction Steps
Document how the problem was reproduced.

### 3. Investigation
Explain the relevant code paths, observations and debugging process.

### 4. Root Cause
Explain the actual technical reason behind the problem.

### 5. Fix Implemented
Describe the changes made and why they resolve the problem.

### 6. Regression Test
- Test file:
- Test case:
- Expected behaviour:
- Actual result:

### 7. Verification
- [ ] Regression test fails before the fix.
- [ ] Regression test passes after the fix.
- [ ] Existing tests pass.
- [ ] Manual verification completed.

### 8. Commit
- Commit hash:
- Commit message:

---

# Bug 2 — Leads Today Counter Resets

**Status:** Not Started  
**Affected Area:** Dashboard Statistics  
**Relevant Files:** `server/app.js`

### 1. Problem Description

### 2. Reproduction Steps

### 3. Investigation

### 4. Root Cause

### 5. Fix Implemented

### 6. Regression Test
- Test file:
- Test case:
- Expected behaviour:
- Actual result:

### 7. Verification
- [ ] Regression test fails before the fix.
- [ ] Regression test passes after the fix.
- [ ] Existing tests pass.
- [ ] Server restart behaviour verified.

### 8. Commit
- Commit hash:
- Commit message:

---

# Bug 3 — Slow Leads Listing

**Status:** Not Started  
**Affected Area:** Leads API / Database Queries  
**Relevant Files:** `server/app.js`, database migrations

### 1. Problem Description

### 2. Reproduction Steps

### 3. Investigation

### 4. Root Cause

### 5. Fix Implemented

### 6. Regression Test
- Test file:
- Test case:
- Expected behaviour:
- Actual result:

### 7. Performance Verification
- Initial query count:
- Optimized query count:
- Initial response time:
- Optimized response time:

### 8. Verification
- [ ] Regression tests pass.
- [ ] Lead ownership is preserved.
- [ ] Notes count is correct.
- [ ] Existing tests pass.

### 9. Commit
- Commit hash:
- Commit message:

---

# Bug 4 — Unauthorized Lead Visibility

**Status:** Not Started  
**Affected Area:** Role-Based Access Control  
**Relevant Files:** `server/lib/access.js`, `server/app.js`

### 1. Problem Description

### 2. Expected Permission Model

| Role | Expected Access |
|---|---|
| Admin | All leads |
| Manager | All leads belonging to their team |
| Member | Own assigned and unassigned team leads |

### 3. Reproduction Steps

### 4. Investigation

### 5. Root Cause

### 6. Fix Implemented

### 7. Regression Tests
- Admin access:
- Manager team restriction:
- Member ownership restriction:
- Direct lead retrieval:
- Unauthorized note creation:

### 8. Verification
- [ ] Admin permissions verified.
- [ ] Manager permissions verified.
- [ ] Member permissions verified.
- [ ] Unauthorized API requests rejected.
- [ ] Existing tests pass.

### 9. Commit
- Commit hash:
- Commit message:

---

# Bug 5 — Missing Notes After Migration

**Status:** Not Started  
**Affected Area:** Database Migrations  
**Relevant Files:** `server/migrations/`, `server/db.js`

### 1. Problem Description

### 2. Reproduction Steps

### 3. Investigation

### 4. Root Cause

### 5. Fix Implemented
Document the new migration and the data backfill strategy.

### 6. Regression Test
- Test file:
- Legacy data setup:
- Expected behaviour:
- Actual result:

### 7. Verification
- [ ] Existing notes restored.
- [ ] New notes remain functional.
- [ ] Historical migrations preserved.
- [ ] New migration runs successfully.
- [ ] Existing tests pass.

### 8. Commit
- Commit hash:
- Commit message:

---

# Bug 6 — Duplicate Leads and Thank-You Messages

**Status:** Not Started  
**Affected Area:** Enquiry Submission / Email Delivery  
**Relevant Files:** `server/app.js`, `web/src/EnquiryForm.jsx`, database migrations

### 1. Problem Description

### 2. Reproduction Steps

### 3. Investigation

### 4. Root Cause

### 5. Fix Implemented
Document the idempotency mechanism and duplicate request handling.

### 6. Regression Test
- Same submission ID:
- Repeated submission:
- Different submission IDs:
- Thank-you email count:

### 7. Verification
- [ ] Duplicate leads prevented.
- [ ] Duplicate thank-you messages prevented.
- [ ] Different submissions work normally.
- [ ] Concurrent requests handled correctly.
- [ ] Existing tests pass.

### 8. Commit
- Commit hash:
- Commit message:

---

# Final Verification Summary

| Bug | Fix Implemented | Regression Test | Verified |
|---|---|---|---|
| 1. Late-night leads | Pending | Pending | Pending |
| 2. Daily counter | Pending | Pending | Pending |
| 3. Slow listing | Pending | Pending | Pending |
| 4. Access control | Pending | Pending | Pending |
| 5. Missing notes | Pending | Pending | Pending |
| 6. Duplicate submissions | Pending | Pending | Pending |

## Final Submission Checklist

- [ ] All six bugs fixed.
- [ ] Regression tests added.
- [ ] All existing tests pass.
- [ ] No unnecessary application rewrites.
- [ ] Database migrations verified.
- [ ] INCIDENTS.md completed.
- [ ] TRANSCRIPT.md completed.
- [ ] Changes committed and pushed.
- [ ] Repository is publicly accessible.