# MEATER Pro Firestore Security Specification

## Data Invariants
1. Every document in `cookSessions` and `customPresets` belongs exclusively to an authenticated, email-verified owner (`ownerId == request.auth.uid`).
2. Document IDs must match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters.
3. Timestamps (`createdAt`, `updatedAt`) must equal `request.time` on creation/update, and `createdAt` and `ownerId` are immutable after creation.
4. Array field `tempCurve` is strictly bounded between 1 and 40 numeric temperature samples.
5. No user can read, list, update, or delete another user's cook sessions or custom presets.

## Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated create on `cookSessions/{id}` -> PERMISSION_DENIED
2. Unverified email user attempting to create a cook session -> PERMISSION_DENIED
3. Identity spoofing (`ownerId` != `request.auth.uid`) -> PERMISSION_DENIED
4. Oversized document ID (>128 chars or invalid chars `../`) -> PERMISSION_DENIED
5. Shadow field injection (`isAdmin: true` or `extra: 1`) on create -> PERMISSION_DENIED
6. Client-forged `createdAt` timestamp not equal to `request.time` -> PERMISSION_DENIED
7. Oversized `notes` string (>1000 chars) -> PERMISSION_DENIED
8. Unbounded `tempCurve` array (>40 points) or non-numeric first element -> PERMISSION_DENIED
9. Invalid temperature bounds (`targetTempF: 999` or `peakAmbientF: 1500`) -> PERMISSION_DENIED
10. Cross-user `get` or `list` query without `ownerId == request.auth.uid` -> PERMISSION_DENIED
11. Update attempting to mutate `ownerId` or `createdAt` -> PERMISSION_DENIED
12. Update attempting to inject disallowed keys via `affectedKeys` -> PERMISSION_DENIED
