# Security Specification & Hardened Rules Audit — SkillsBridge Kakuma

## 1. Data Invariants
1. **PII Isolation**: User email, phone number, masked ID, and birth year are strictly stored in `/users/{userId}/private/info` and are readable/writable ONLY by the account owner (`request.auth.uid == userId`) or verified Admin (`isAdmin()`). Public/general listing of users is forbidden for non-admins.
2. **Official Verification Authority**: Regular learners CANNOT set `isOfficiallyVerified: true`, `authorizedInstitution`, `verifierNotes`, or set `verificationStage` to `under_review`, `preliminary_assessed`, `officially_verified`, or `rejected` on `applications` or `skills_assessments`. Only verified Admins (`isAdmin()`) representing authorized institutions can transition records to `officially_verified`.
3. **Referential Integrity**: Enrollments, scholarship applications, and mentorship requests MUST reference an existing `courseId`, `scholarshipId`, or `mentorId` via `exists()` during `create`.
4. **Terminal State Locking**: Once a qualification application reaches `officially_verified` or `rejected` (or `under_review`), non-admin owners cannot alter uploaded documents or notes.
5. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on creation and update; `userId` is immutable after creation.
6. **Zero Client Query Trust**: Every `allow list` on private/user-owned collections enforces `resource.data.userId == request.auth.uid || isTokenAdmin()` with zero `get()`/`exists()` calls inside `allow list`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Verification Forgery (Application)**: User creates `/applications/app1` with `isOfficiallyVerified: true, verificationStage: "officially_verified", authorizedInstitution: "Fake Inst"`. -> DENIED by `verificationStage == 'submitted' && isOfficiallyVerified == false`.
2. **Shadow Ghost Field (User Profile)**: User creates `/users/{uid}` with extra field `isAdmin: true` or `role: "admin"`. -> DENIED by `keys().hasOnly(...)`.
3. **Email Spoofing Admin Bypass**: Attacker authenticates with unverified token (`email_verified: false`) claiming admin email. -> DENIED by `request.auth.token.email_verified == true`.
4. **PII Blanket Read**: Signed-in User B calls `get(/users/{userA}/private/info)` or `list(/users)`. -> DENIED by `isOwner(userId) || isAdmin()` and `isTokenAdmin()`.
5. **Identity Spoofing on Application**: User A creates `/applications/app2` with `userId: "userB"`. -> DENIED by `incoming().userId == request.auth.uid`.
6. **Path ID Poisoning**: User creates `/applications/../../bad$id` or a 200-char ID. -> DENIED by `isValidId(applicationId)`.
7. **Orphaned Enrollment**: User creates `/enrollments/e1` with `courseId: "nonexistent_course"`. -> DENIED by `exists(.../courses/$(incoming().courseId))`.
8. **Terminal State Tampering**: User updates their `officially_verified` application to attach a new `documentSha256`. -> DENIED by terminal state lock (`existing().verificationStage in ['submitted', 'needs_info']`).
9. **Timestamp Spoofing**: User creates `/skills_assessments/s1` with `createdAt: "2020-01-01T00:00:00Z"`. -> DENIED by `incoming().createdAt == request.time`.
10. **Array Exhaustion**: User submits `/skills_assessments/s2` with 500 items in `coreSkills`. -> DENIED by `data.coreSkills.size() <= 15`.
11. **Value Poisoning on Update**: User updates `/applications/app1` setting `notes` to a 100KB string or number. -> DENIED by `isValidApplication(incoming())`.
12. **Catalog Tampering**: Non-admin learner attempts to create or delete a `/courses/c1` or `/scholarships/s1` document. -> DENIED by `isAdmin()`.
