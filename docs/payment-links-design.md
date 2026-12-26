# Household Payments — Unified Architecture and Implementation

This is the **single design reference** for the related RoomMate payment pull requests:

- **PR #202 — payment initiation:** browser-local UPI/PayPal.Me preferences, provider-link generation, reusable payment actions and explicit manual settlement confirmation.
- **PR #213 — household payment directory:** authenticated, household-scoped persistent UPI IDs; Prisma schema and migration; recipient confirmation and optimistic concurrency.
- **PR #214 — frontend directory integration:** directory management in Settings and use of confirmed recipient UPI IDs in settlement workflows.

These are complementary layers, **not three implementations of the same payment storage system**. Each PR retains ownership of its code and tests. The backend migration belongs only to #213. No PR introduces payment processing or automatic confirmation of transfers.

## 1. Payment initiation architecture (PR #202)

The implementation has distinct responsibilities:

- **Payment initiation (PR #202):** browser-local payment handles, reusable UI actions, and provider-specific URL generation.
- **Shared household directory (PR #213):** recipient-owned UPI details persisted on the server, visible to household members only after the recipient confirms them. PR #202's browser-local payment links remain independently usable.

```mermaid
flowchart TD
    subgraph Current["PR #202 — payment initiation"]
      A["Recipient saves UPI ID / PayPal.Me in Settings"] --> B["Browser localStorage"]
      B --> C["SettlementModal / QuickSettleModal"]
      C --> D["PaymentLinkActions"]
      D --> E["paymentLinkService"]
      E --> F{"Valid handle and supported currency?"}
      F -- No --> G["Do not show a payment link"]
      F -- Yes --> H["Build provider URL"]
      H --> I["Open UPI app or PayPal.Me"]
      I --> J["Payment happens outside RoomMate"]
      J --> K["Payer manually confirms in RoomMate"]
      K --> L["Settlement mutation updates ledger"]
    end

```

## 2. Payment-link components and data flow

1. A user enters a UPI ID or PayPal.Me username in Settings.
2. The application saves the values in browser `localStorage`; they are not uploaded to the server or shared automatically.
3. Settlement interfaces resolve the recipient's available payment handles and render the reusable `PaymentLinkActions` component.
4. `paymentLinkService.ts` validates the handle, amount, and currency, then builds a provider URL.
5. The browser opens the external provider. RoomMate does not process or verify the payment.
6. The payer returns to RoomMate and explicitly confirms the transfer. Only the existing settlement mutation updates the ledger.

### Main modules

| Module                                         | Responsibility                                                                                     |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Settings / preference utilities                | Capture and persist browser-local payment handles                                                  |
| `PaymentLinkActions.tsx`                       | Reusable payment actions and user-facing safety notice                                             |
| `paymentLinkService.ts`                        | Handle validation and UPI / PayPal.Me URL construction                                             |
| `SettlementModal.tsx` / `QuickSettleModal.tsx` | Supply recipient, amount, and currency to the payment actions; retain explicit ledger confirmation |

## 3. Household payment directory (PR #213)

The directory is the **server-backed source for recipient-owned UPI IDs**. A household member controls their own entry and explicitly confirms it before other members can use it. Confirming an entry means _self-attestation_, not independent bank-account verification.

```mermaid
flowchart TD
  A["Recipient enters UPI ID in household settings"] --> B["Authenticated household-scoped API"]
  B --> C["Store normalized ID as unconfirmed"]
  C --> D["Recipient confirms their own entry"]
  D --> E["Confirmed handle visible to authorized household members"]
  E --> F["Settlement UI may offer external UPI payment link"]
  F --> G["Payer manually records the settlement after transfer"]
```

### Data model

`HouseholdPaymentHandle` is keyed by `household_member_id`, so each household membership has at most one UPI entry.

| Field               | Purpose                                                                           |
| ------------------- | --------------------------------------------------------------------------------- |
| `householdMemberId` | Primary key and foreign key to `HouseholdMember`; cascades on membership deletion |
| `upiId`             | Normalized UPI ID                                                                 |
| `confirmed`         | Recipient self-confirmation state; defaults to false                              |
| `version`           | Opaque UUID used for optimistic concurrency                                       |
| `updatedAt`         | Last successful mutation timestamp                                                |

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

### API contract

All routes are mounted under `/payment-directory` and require a bearer token plus active household membership.

| Method and route                | Behavior                                                                                                                    |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `GET /:householdId`             | Returns confirmed household entries and the caller's own pending entry                                                      |
| `PUT /:householdId/me`          | Creates an entry with `version: null`, or updates the caller's entry using its expected version; updates clear confirmation |
| `POST /:householdId/me/confirm` | Recipient confirms their own entry using the expected version                                                               |
| `DELETE /:householdId/me`       | Recipient removes their own entry using the expected version                                                                |

- UPI IDs are trimmed, normalized and validated before persistence.
- Only confirmed entries are visible to other authorized household members.
- A recipient can see and manage their own pending entry.
- A successful mutation returns a new opaque version token.
- A stale version returns HTTP 409; malformed or missing required version fields return HTTP 400. Clients should refresh before retrying.
- Membership deletion cascades to the corresponding payment entry.
- Confirmation is recipient self-attestation, not bank verification.

### Payment integration boundary

Only confirmed recipient entries may be supplied to the payment UI. Payment initiation and manual ledger confirmation are documented in PR #202.

## 4. Directory frontend and settlement integration (PR #214)

- Settings provides a household-scoped UPI directory. A member may save, update, confirm or remove **their own** UPI ID; the UI shows whether that entry is confirmed.
- The React Query directory cache is keyed by household ID. Mutations refresh the corresponding household's data; an HTTP 409 requires refresh before retrying.
- Other household members can view only confirmed entries; a member can also view their own pending entry.
- Settlement UI looks up the selected recipient's **confirmed** UPI handle and constructs an external `upi://pay` link only for INR. It must never use an unconfirmed or missing entry.
- If a verified-for-display handle is unavailable, the UI must not invent a payment destination. The existing manual settlement flow remains available.
- A payment link does **not** settle a debt or verify receipt of funds. Opening an external app and recording a settlement are separate user actions.

**Integration dependency:** PR #214 calls the backend endpoints introduced in #213. Deploy/merge the backend migration and routes before enabling the integrated frontend. PR #202 can merge independently because it currently stores its own payment preferences in browser `localStorage`.

## 5. Safety and product constraints

- Supported providers in PR #202: UPI (INR only) and PayPal.Me.
- No payment gateway, payment processing, bank credential collection, or UPI PIN collection.
- Opening a provider link is not evidence that a payment succeeded.
- No automatic payment verification or automatic ledger update. The payer must explicitly confirm in RoomMate.
- Browser-local handles in PR #202 are device/browser-specific. Confirmed cross-household-member sharing is handled only by the household-scoped backend in PR #213 and its frontend integration in PR #214.
- Never use an unconfirmed directory entry to populate a payment action.

## 6. Currency and localization

PR #202 uses the application's currently selected currency. When i18n/localization is implemented in version 2, the default currency should be derived from the browser's regional settings (with an explicit user preference taking precedence where applicable). UPI link generation must remain restricted to INR regardless of the display-currency default.

## 7. Validation

Validate browser-local link generation, recipient selection, frontend filtering of confirmed handles, backend membership authorization, recipient-only confirmation, invalid IDs, stale version conflicts, concurrent updates and membership deletion. Run the repository's app lint, formatting, TypeScript checks, server checks/tests and security workflows. CI status is reported by the pull request checks; this document does not treat a historical workflow snapshot as proof that the current head has passed.
