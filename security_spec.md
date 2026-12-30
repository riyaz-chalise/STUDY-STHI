# Study Sahi Firestore Security Specification

## Data Invariants
1. Every document in `/users/{userId}` and `/users/{userId}/mistakes/{mistakeId}` belongs strictly to `request.auth.uid == userId`.
2. No PII (email, phone, address) is ever stored in `/sundayLeague/{entryId}` or readable by another user.
3. All writes require `request.auth != null && request.auth.token.email_verified == true`.
4. All IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
5. All strings have explicit `.size()` bounds and all numeric counters have non-negative range checks.
6. Immutable fields (`ownerId`, `createdAt`) cannot change on update, and timestamps must match `request.time`.
7. Shadow/unknown fields are rejected on create via `keys().hasOnly(...)` and on update via `affectedKeys().hasOnly(...)`.

## Adversarial Dirty Dozen Checklist
1. Anonymous write to `/users/u1` -> DENIED
2. Authenticated unverified-email write to `/users/u1` -> DENIED
3. User A reading User B's `/users/userB` -> DENIED
4. Shadow field `{ isAdmin: true }` injected into `/users/userA` create -> DENIED
5. Changing `ownerId` on `/users/userA` update -> DENIED
6. Changing `createdAt` on `/users/userA` update -> DENIED
7. Client-forged `updatedAt` != `request.time` -> DENIED
8. Negative `xp: -500` or extreme `xp: 999999999` -> DENIED
9. Malformed ID `../admin` or 200-char ID -> DENIED
10. Listing `/users` collection to scrape profiles -> DENIED
11. User A modifying User B's `/sundayLeague/userB` -> DENIED
12. Injecting `email` or `phone` into `/sundayLeague/userA` -> DENIED
