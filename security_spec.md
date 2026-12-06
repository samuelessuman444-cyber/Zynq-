# ZYNQ Security Specification (Phase 2)

## 1. Data Invariants
1. **PII Isolation**: Private email addresses live strictly in `/users/{userId}` and are readable/writable only when `request.auth.uid == userId`. Public creator data lives in `/profiles/{userId}`.
2. **Ownership & Authorship**: Posts, comments, likes, saves, follows, topic_follows, and messages must match `request.auth.uid` on creation. Users can only delete their own posts, likes, saves, follows, and topic_follows.
3. **Immutable History**: `createdAt`, `authorId`, `followerId`, `userId`, and `senderId` cannot be reassigned after creation. Server time (`request.time`) is enforced on `createdAt` and `updatedAt`.
4. **Scoped Messaging & Notifications**: Conversations and messages can only be read, listed, or created by their active participants (`senderId` / `recipientId` or `participantIds`). Notifications can only be listed, read, or marked read by `recipientId`.
5. **Strict Counter Updates**: Post counters (`likesCount`, `commentsCount`, `sharesCount`) and profile `followersCount` only permit bounded updates via explicit `affectedKeys().hasOnly(...)` action branches.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-user PII Read**: `GET /users/otherUid` by `uidA` -> `PERMISSION_DENIED`.
2. **Author Spoofing on Post**: `CREATE /posts/p1` with `authorId: "victimUid"` by `uidA` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Profile**: `CREATE /profiles/uidA` with extra `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Oversized Document ID Poisoning**: `CREATE /posts/<200-char-id>` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: `CREATE /posts/p1` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
6. **Unauthorized Post Deletion**: `DELETE /posts/pByB` by `uidA` -> `PERMISSION_DENIED`.
7. **Profile Counter Manipulation**: `UPDATE /profiles/uidB` altering `xp` or `bio` by `uidA` -> `PERMISSION_DENIED`.
8. **Message Eavesdropping**: `LIST /messages` without `senderId == uid || recipientId == uid` constraint -> `PERMISSION_DENIED`.
9. **Conversation Hijack**: `CREATE /conversations/c1` where `uidA` is not in `participantIds` -> `PERMISSION_DENIED`.
10. **Notification Spoofing / Snooping**: `GET /notifications/nForB` by `uidA` -> `PERMISSION_DENIED`.
11. **Unbounded Array Injection**: `CREATE /profiles/uidA` with 20 interests -> `PERMISSION_DENIED`.
12. **Learning XP Spoofing for Another User**: `UPDATE /learning_progress/uidB` by `uidA` -> `PERMISSION_DENIED`.
