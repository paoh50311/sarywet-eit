# Security Specification — Sarywet Eit (စာရွက်အိတ်)

## 1. Data Invariants
1. **Strict Single-Tenant Isolation**: Every document lives under `/users/{userId}` and includes an immutable `ownerId` strictly matching `request.auth.uid == userId`.
2. **Verified Identity Gate**: Every write requires `request.auth != null && request.auth.token.email_verified == true`. No anonymous writes or cross-user reads are permitted.
3. **PII Isolation**: User email, display name, and avatar URL live exclusively in `/users/{userId}/private/profile` (never world-readable or signed-in readable).
4. **Master Gate Relational Sync**: Every subcollection write verifies the parent `/users/{userId}` document exists (`exists(...)`), and every `members/{memberId}` write verifies its parent `/users/{userId}/households/{householdId}` exists and belongs to `request.auth.uid`.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on creation and update.
6. **Zero Unbounded Payloads**: All strings enforce `.size()` bounds; all arrays enforce `.size() <= MAX` and first-element type validation; all path IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
7. **Binary Isolation**: Raw scanned PDFs, Office documents, and high-res photos are stored locally in IndexedDB — never stored as 1MB+ base64 blobs in Firestore.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST return `PERMISSION_DENIED`)
1. **Unauthenticated read**: Anonymous `get(/users/alice/nrcCards/c1)`.
2. **Cross-tenant read (PII leak)**: Bob reads `/users/alice/private/profile`.
3. **Cross-tenant list scrape**: Bob lists `/users/alice/nrcCards` without owning `alice`.
4. **Unverified email write**: Alice with `email_verified: false` creates `/users/alice/notes/n1`.
5. **Identity spoofing on create**: Alice creates `/users/alice/notes/n1` with `{ ownerId: "bob", ... }`.
6. **Owner takeover on update**: Alice updates `/users/alice/notes/n1` changing `ownerId` to `"bob"`.
7. **Shadow / Ghost field injection**: Alice creates or updates `/users/alice/nrcCards/c1` with extra field `isAdmin: true`.
8. **Invalid path ID poisoning**: Alice creates `/users/alice/notes/bad..id$with/chars` or >128-char ID.
9. **Client timestamp forgery**: Alice creates `/users/alice/notes/n1` with client-supplied `createdAt` != `request.time`.
10. **Immutable createdAt mutation**: Alice updates `/users/alice/notes/n1` modifying `createdAt`.
11. **Denial-of-wallet string overflow**: Alice creates `/users/alice/notes/n1` with `content` > 5000 chars or `documentMeta` with `keyPoints.size() > 15`.
12. **Orphaned household member**: Alice creates `/users/alice/households/nonexistent/members/m1` where the parent household doc does not exist, or `incoming().householdId != householdId`.

## 3. Red Team Audit Checklist
- Default-deny catch-all `match /{document=**} { allow read, write: if false; }` present first.
- Every `allow update` starts with `isValid[Entity](incoming())` and uses named `affectedKeys().hasOnly(...)` action branches.
- Every `allow list` explicitly checks `resource.data.ownerId == request.auth.uid`.
- No `incoming()` or `request.resource` inside `read` or `delete` rules.
- Every string check enforces `.size()`.
