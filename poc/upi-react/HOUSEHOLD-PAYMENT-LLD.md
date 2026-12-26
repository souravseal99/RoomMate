# Household Payment Directory — Low-Level Design

Status: implementation design for PR #213. Related to #176 and payment initiation in PR #202.

## Scope and responsibility

The household payment directory is the server-backed source for recipient-owned UPI IDs. PR #213 owns the backend model, the single database migration, authorization and directory API. Frontend integration is maintained separately and consumes these APIs.

PR #202 owns external payment initiation: provider URL generation and the payment-link UI. It does not own the shared directory, database schema or migration. RoomMate does not process payments or verify transfer completion.

## Architecture overview

The architecture below is aligned with the updated payment-link architecture in PR #202. The two responsibilities remain separate, with the confirmed directory entry supplied to the payment UI when available.

```mermaid
flowchart TD
  subgraph Directory["PR #213 — shared household payment directory"]
    A["Recipient submits their UPI ID"] --> B["Authenticated directory API"]
    B --> C["Persist as unconfirmed"]
    C --> D["Recipient confirms their own entry"]
    D --> E["Confirmed UPI ID is visible to authorized household members"]
  end

  subgraph Initiation["PR #202 — external payment initiation"]
    F["SettlementModal / QuickSettleModal"] --> G["PaymentLinkActions"]
    G --> H["paymentLinkService"]
    H --> I{"Valid handle and INR amount?"}
    I -- No --> J["Do not show a UPI payment link"]
    I -- Yes --> K["Build encoded UPI payment URL"]
    K --> L["Open UPI app"]
    L --> M["Payment happens outside RoomMate"]
    M --> N["Payer manually confirms in RoomMate"]
    N --> O["Existing settlement mutation updates ledger"]
  end

  E -. "confirmed recipient UPI ID only" .-> F
```

### Responsibility boundary

- **PR #213 — directory backend:** Prisma model and migration, authenticated household-scoped APIs, recipient confirmation, validation, version checks and membership cleanup.
- **PR #202 — payment initiation:** payment-link service, reusable payment actions, external UPI/PayPal.Me URL generation and explicit manual settlement confirmation.
- The frontend directory/settings and settlement integration must consume the backend API; it must not introduce another Prisma model or migration.
- An unconfirmed or missing directory entry must never be used to initiate a UPI payment.

## Data model

`HouseholdPaymentHandle` is keyed by `household_member_id`, so each household membership has at most one UPI entry.

| Field | Purpose |
| --- | --- |
| `householdMemberId` | Primary key and foreign key to `HouseholdMember`; cascades on membership deletion |
| `upiId` | Normalized UPI ID |
| `confirmed` | Recipient self-confirmation state; defaults to false |
| `version` | Opaque UUID used for optimistic concurrency |
| `updatedAt` | Last successful mutation timestamp |

The database schema and its one migration are owned exclusively by PR #213.

## API contract

All routes are mounted under `/payment-directory` and require authentication plus active household membership.

| Method and route | Behavior |
| --- | --- |
| `GET /:householdId` | Returns confirmed household entries and the caller's own pending entry |
| `PUT /:householdId/me` | Creates an entry with `version: null`, or updates the caller's entry using its expected version; updates clear confirmation |
| `POST /:householdId/me/confirm` | Recipient confirms their own entry using the expected version |
| `DELETE /:householdId/me` | Recipient removes their own entry using the expected version |

- UPI IDs are trimmed, normalized and validated before persistence.
- Only confirmed entries are visible to other authorized household members.
- A recipient can see and manage their own pending entry.
- A successful mutation returns a new opaque version token.
- A stale or missing version returns a conflict; clients should refresh before retrying.
- Membership deletion cascades to the corresponding payment entry.
- Confirmation is recipient self-attestation, not bank verification.

## Payment and settlement safety

1. The frontend retrieves the recipient's directory entry from the backend.
2. Only a confirmed UPI ID may be passed to the payment-link UI.
3. UPI links are generated only for INR settlements and valid positive amounts.
4. The browser opens the external UPI provider; RoomMate does not handle credentials, PINs or funds.
5. Opening a payment link is not proof of payment.
6. The payer must explicitly confirm the transfer in RoomMate. Only the existing settlement mutation updates the ledger.
7. A failed settlement mutation must remain an error and must not display a success state.

## Out of scope

- Payment gateway integration, fund custody or automatic transaction verification.
- UPI PIN, bank credential or other sensitive authentication collection.
- Treating pending/unconfirmed entries as trusted payment destinations.
- A second payment-directory schema or migration in the frontend PR.
- Automatic ledger updates after opening an external payment app.

## Validation

Validate backend authorization and API behavior (including cross-household access, recipient-only confirmation, invalid UPI IDs, stale versions and membership deletion) alongside frontend formatting, type checks and settlement-flow tests. CI status must be checked on the current PR head; this document does not imply that checks have passed.
