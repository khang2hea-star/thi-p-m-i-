# Firestore Security Spec — Kỷ Yếu Cuối Cấp 2

## 1. Data Invariants
1. Every document under `/rsvps/{rsvpId}` MUST have a valid identifier `rsvpId` (`^[a-zA-Z0-9_-]+$`, `<= 64` chars) matching `submitterKey` and `id` so each IP maintains only its single latest submission.
2. Required fields (`id`, `guestName`, `message`, `status`, `submitterKey`, `createdAt`, `updatedAt`) and optional `invitationSnapshot` are strictly allowlisted via `hasAll` and `hasOnly` — zero shadow/ghost fields permitted.
3. All string fields enforce bounded `.size()` checks matching `firebase-blueprint.json` (`guestName` 1..60, `message` `<= 300`, `invitationSnapshot.polaroidImageUrl` `<= 24000`, etc.).
4. `status` MUST be `'attending'` or `'declined'`.
5. Timestamps `createdAt` and `updatedAt` MUST equal `request.time` on create; on update `createdAt`, `id`, and `submitterKey` are immutable and `updatedAt == request.time`.
6. Default-deny catch-all `match /{document=**}` blocks access to all unmapped collections.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Shadow field injection on create: `{ ..., isAdmin: true }`.
2. Oversized `rsvpId` (> 64 chars) or invalid characters (`../etc`).
3. Missing required field (`guestName` omitted).
4. Empty `guestName: ""` or > 60 chars.
5. Invalid `status: "maybe"`.
6. Client-forged `createdAt` not equal to `request.time`.
7. Client-forged `updatedAt` on update not equal to `request.time`.
8. Mutating immutable `createdAt` or `submitterKey` on update.
9. Oversized `message` (> 300 chars).
10. Oversized `invitationSnapshot.polaroidImageUrl` (> 24000 chars) or non-string type.
11. Unknown nested key inside `invitationSnapshot` (`{ hostName: "A", hacked: true }`).
12. Accessing an unmapped collection (`/secrets/doc`).
