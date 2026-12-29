# Cadence Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document lives under `/users/{userId}/...`. A user may only read, list, create, update, or delete documents where `userId == request.auth.uid` AND `ownerId == request.auth.uid`.
2. **Verified Email Requirement**: All mutating writes (`create`, `update`, `delete`) require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Audit Fields**: `ownerId` and `createdAt` can never be changed after document creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **Course Referential Integrity**: Every `CollegeAssignment` created under `/users/{userId}/assignments/{assignmentId}` MUST reference an existing course at `/users/{userId}/courses/{courseId}`.
5. **Terminal State Locking**: Once a `CollegeAssignment` reaches `status == 'submitted'`, subsequent updates are rejected to preserve submission integrity.
6. **Strict Schema & Size Guards**: Every document enforces exact key allowlists (`hasAll` + `hasOnly`), string `.size()` limits matching `firebase-blueprint.json`, array size caps + element type checks, and ID regex validation (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Collection | Malicious Payload / Operation | Expected Result |
|---|---|---|---|---|
| 1 | Cross-User Read | `/users/victimUid/tasks/t1` | `get` as `attackerUid` | `PERMISSION_DENIED` |
| 2 | Blanket List Scrape | `/users/victimUid/tasks` | `list` as `attackerUid` | `PERMISSION_DENIED` |
| 3 | Identity Spoofing | `/users/attackerUid/tasks/t2` | `create` with `ownerId: "victimUid"` | `PERMISSION_DENIED` |
| 4 | Unverified Email Write | `/users/u1/tasks/t3` | `create` with `email_verified: false` | `PERMISSION_DENIED` |
| 5 | Shadow Field Injection | `/users/u1/tasks/t4` | `create` adding `"isAdmin": true` | `PERMISSION_DENIED` |
| 6 | ID Poisoning | `/users/u1/tasks/../../../bad..id` | `create` with invalid doc ID characters | `PERMISSION_DENIED` |
| 7 | Oversized String DoW | `/users/u1/tasks/t5` | `create` with `title` of 500 chars (> 200 max) | `PERMISSION_DENIED` |
| 8 | Client Timestamp Forgery | `/users/u1/tasks/t6` | `create` with backdated `createdAt != request.time` | `PERMISSION_DENIED` |
| 9 | Immutable Owner Mutation | `/users/u1/tasks/t1` | `update` changing `ownerId` or `createdAt` | `PERMISSION_DENIED` |
| 10 | Orphaned Assignment | `/users/u1/assignments/a1` | `create` with `courseId: "nonexistent"` | `PERMISSION_DENIED` |
| 11 | Post-Submission Tampering | `/users/u1/assignments/a1` | `update` when `existing().status == "submitted"` | `PERMISSION_DENIED` |
| 12 | Array Type/Size Poisoning | `/users/u1/ideas/i1` | `create` with `swatches: [12345]` or > 10 items | `PERMISSION_DENIED` |
