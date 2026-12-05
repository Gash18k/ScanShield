# ScamShield AI Firestore Security Specification

## 1. Data Invariants
1. **Strict Account Isolation**: No user may read, list, create, update, or delete another user's `/users/{userId}` profile or `/users/{userId}/scans/{scanId}` records.
2. **Email Verification Gate**: All authenticated reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: On creation, `uid`/`ownerId` must equal `request.auth.uid`, and `createdAt` must equal `request.time`. Updates cannot change `uid` or `createdAt`, and historical scans are immutable (`allow update: if false`).
4. **Master Gate on Subcollections**: A scan document under `/users/{userId}/scans/{scanId}` cannot be created unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
5. **Strict Schema & Size Bounds**: Every string and array enforces explicit `.size()` limits and `keys().hasAll(...)` / `keys().hasOnly(...)` checks to prevent ghost fields and resource exhaustion.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated read**: Anonymous client attempts `get /users/user123/scans/scan1` -> `PERMISSION_DENIED`.
2. **Cross-user profile read (PII leak)**: User B attempts `get /users/userA` -> `PERMISSION_DENIED`.
3. **Cross-user scan list**: User B attempts `list /users/userA/scans` -> `PERMISSION_DENIED`.
4. **Spoofed ownerId on create**: User A creates `/users/userA/scans/scan1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
5. **Unverified email**: Authenticated user with `email_verified: false` writes `/users/userA` -> `PERMISSION_DENIED`.
6. **Ghost field injection**: User A creates `/users/userA` with extra `isAdmin: true` field -> `PERMISSION_DENIED`.
7. **Orphaned scan without parent user profile**: User A creates `/users/userA/scans/scan1` before `/users/userA` exists -> `PERMISSION_DENIED`.
8. **Oversized document ID**: User A creates `/users/userA/scans/<200-char-id>` -> `PERMISSION_DENIED`.
9. **Client-forged timestamp**: User A creates scan with `createdAt: "2020-01-01T00:00:00Z"` instead of server `request.time` -> `PERMISSION_DENIED`.
10. **Invalid verdict enum**: User A creates scan with `verdict: "Malicious"` -> `PERMISSION_DENIED`.
11. **Out-of-range risk score**: User A creates scan with `riskScore: 999` -> `PERMISSION_DENIED`.
12. **Immutable field tampering on profile update**: User A updates `/users/userA` trying to alter `createdAt` or `uid` -> `PERMISSION_DENIED`.
