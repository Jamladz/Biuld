# Build Wallet Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Zero-Trust Catch-All**: All unmatched paths across `/databases/{database}/documents/{document=**}` are denied by default.
2. **Strict Ownership & Verified Identity**: A `/wallets/{walletId}` document can only be read, created, or updated by an authenticated user with `request.auth.token.email_verified == true` whose `request.auth.uid == walletId` and `data.ownerId == request.auth.uid`.
3. **Non-Negative Balances**: All token balance fields (`usdtBalance`, `buildBalance`, `gramBalance`, `dogsBalance`, `notBalance`) must be numbers greater than or equal to `0` and bounded (`<= 1000000000000`).
4. **Immutable Ownership & Creation Time**: `ownerId` and `createdAt` cannot be altered on update (`incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt`).
5. **Temporal Integrity**: `createdAt` on creation and `updatedAt` on creation/update must strictly equal `request.time`.
6. **No Shadow Fields**: Document keys must strictly match the allowlist `['ownerId', 'telegramId', 'telegramUsername', 'usdtBalance', 'buildBalance', 'gramBalance', 'dogsBalance', 'notBalance', 'createdAt', 'updatedAt']`.

## 2. The "Dirty Dozen" Payloads

1. **Unauthenticated Write**: `auth = null`, creating `/wallets/user_1`.
2. **Unverified Email Spoof**: `auth = { uid: 'user_1', token: { email_verified: false } }`, creating `/wallets/user_1`.
3. **Cross-User Identity Spoofing**: `auth.uid = 'attacker_1'`, writing to `/wallets/victim_1` or setting `ownerId: 'victim_1'`.
4. **ID Poisoning Attack**: Document ID containing invalid characters or length > 128.
5. **Shadow Field Injection**: Adding `isAdmin: true` or `vipBonus: 9999` to `/wallets/user_1`.
6. **Negative Balance Exploit**: Setting `usdtBalance: -500` in `/wallets/user_1`.
7. **Type Poisoning Attack**: Setting `buildBalance: "1000000"` (string instead of number).
8. **String Overflow (Denial of Wallet)**: Setting `telegramUsername` to a 5,000-character string (`> 64`).
9. **Immortal Field Tampering (ownerId)**: Updating `ownerId` to another UID during an update operation.
10. **Immortal Field Tampering (createdAt)**: Modifying `createdAt` during a balance update.
11. **Forged Client Timestamp**: Supplying a past or future `updatedAt` timestamp that does not equal `request.time`.
12. **Unauthorized Blanket List/Delete**: Attempting to `delete` `/wallets/user_1` or `list` other users' wallet documents.
