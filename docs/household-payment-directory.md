# Household Payment Directory — Low-Level Design

Status: implementation design for PR #213. Related to #176 and payment initiation in PR #202.

## Scope and responsibility

The household payment directory is the server-backed source for recipient-owned UPI IDs. PR #213 owns the backend model, the single database migration, authorization and directory API. Frontend integration is maintained separately and consumes these APIs.

PR #202 owns external payment initiation: provider URL generation and the payment-link UI. It does not own the shared directory, database schema or migration. RoomMate does not process payments or verify transfer completion.

## Architecture overview

The diagram describes only the directory lifecycle. For provider URL generation and settlement confirmation, see [PR #202 payment-link design](https://github.com/souravseal99/RoomMate/pull/202/files).

```mermaid
flowchart TD
  A["Recipient submits their UPI ID"] --> B["Authenticated directory API"]
  B --> C["Persist as unconfirmed"]
  C --> D["Recipient confirms their own entry"]
  D --> E["Confirmed UPI ID visible to authorized household members"]
  E --> F["Confirmed recipient handle supplied to payment UI"]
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

```mermaid
erDiagram
    User ||--o{ HouseholdMember : joins
    Household ||--o{ HouseholdMember : contains
    HouseholdMember ||--o| HouseholdPaymentHandle : owns
    HouseholdPaymentHandle {
        string householdMemberId PK, FK
        string upiId
        boolean confirmed
        string version
        datetime updatedAt
    }
```

## API contract

All routes are mounted under `/payment-directory` and require a bearer token plus active household membership.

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
- A stale version returns HTTP 409; malformed or missing required version fields return HTTP 400. Clients should refresh before retrying.
- Membership deletion cascades to the corresponding payment entry.
- Confirmation is recipient self-attestation, not bank verification.

## Payment integration boundary

Only confirmed recipient entries may be supplied to the payment UI. Payment initiation and manual ledger confirmation are documented in PR #202.

## Out of scope

- Payment gateway integration, fund custody or automatic transaction verification.
- UPI PIN, bank credential or other sensitive authentication collection.
- Treating pending/unconfirmed entries as trusted payment destinations.
- A second payment-directory schema or migration in the frontend PR.
- Automatic ledger updates after opening an external payment app.

## Validation

Validate backend authorization and API behavior (including cross-household access, recipient-only confirmation, invalid UPI IDs, stale versions and membership deletion) alongside frontend formatting, type checks and settlement-flow tests. CI status must be checked on the current PR head; this document does not imply that checks have passed.
