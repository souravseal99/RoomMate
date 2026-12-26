# Payment Links — Architecture and Implementation

This document describes the payment-link flow introduced in PR #202 and the planned household payment directory tracked separately in PR #213. Keeping these responsibilities separate avoids coupling external payment initiation to the persistence and authorization layer.

## 1. Architecture overview

The feature has two distinct layers:

- **Payment initiation (PR #202):** browser-local payment handles, reusable UI actions, and provider-specific URL generation.
- **Shared household directory (PR #213):** recipient-owned UPI details, persisted by the server and exposed to household members only after recipient confirmation. This is a separate follow-up and is not required by the current PR #202 implementation.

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

    subgraph FollowUp["PR #213 — shared directory (separate follow-up)"]
      M["Recipient submits UPI ID"] --> N["Server stores as unconfirmed"]
      N --> O["Recipient confirms their own entry"]
      O --> P["Authorized household members can read confirmed entry"]
      P -. "Recipient handle supplied to payment UI" .-> C
    end
```

## 2. Current PR #202 components and data flow

1. A user enters a UPI ID or PayPal.Me username in Settings.
2. The application saves the values in browser `localStorage`; they are not uploaded to the server or shared automatically.
3. Settlement interfaces resolve the recipient's available payment handles and render the reusable `PaymentLinkActions` component.
4. `paymentLinkService.ts` validates the handle, amount, and currency, then builds a provider URL.
5. The browser opens the external provider. RoomMate does not process or verify the payment.
6. The payer returns to RoomMate and explicitly confirms the transfer. Only the existing settlement mutation updates the ledger.

### Main modules

| Module | Responsibility |
| --- | --- |
| Settings / preference utilities | Capture and persist browser-local payment handles |
| `PaymentLinkActions.tsx` | Reusable payment actions and user-facing safety notice |
| `paymentLinkService.ts` | Handle validation and UPI / PayPal.Me URL construction |
| `SettlementModal.tsx` / `QuickSettleModal.tsx` | Supply recipient, amount, and currency to the payment actions; retain explicit ledger confirmation |

## 3. Shared directory boundary — PR #213

The shared directory is a separate server-backed follow-up. Its intended trust boundary is recipient confirmation:

- A household member may submit or update their own payment handle.
- A newly submitted or changed handle remains unconfirmed and must not be used to initiate a payment.
- Only the intended recipient can confirm, replace, or clear their own entry.
- Other authorized household members can read confirmed entries; a member may also see their own pending entry.
- Mutations use version checks to reject stale concurrent updates.
- Household membership authorization is required for directory access.

PR #214 was closed because its frontend branch duplicated the schema and migration introduced by #213 and had a pre-confirmation replacement authorization gap. The shared-directory implementation should therefore be consolidated around #213 rather than maintaining two competing models or migrations.

## 4. Safety and product constraints

- Supported providers in PR #202: UPI (INR only) and PayPal.Me.
- No payment gateway, payment processing, bank credential collection, or UPI PIN collection.
- Opening a provider link is not evidence that a payment succeeded.
- No automatic payment verification or automatic ledger update. The payer must explicitly confirm in RoomMate.
- Browser-local handles in PR #202 are device/browser-specific. Cross-household sharing belongs to the separately reviewed directory flow in PR #213.
- Never use an unconfirmed directory entry to populate a payment action.

## 5. Currency and localization

PR #202 uses the application's currently selected currency. When i18n/localization is implemented in version 2, the default currency should be derived from the browser's regional settings (with an explicit user preference taking precedence where applicable). UPI link generation must remain restricted to INR regardless of the display-currency default.

## 6. Validation

The implementation should be validated with the repository's app lint, formatting, TypeScript checks, server checks/tests, and security workflows. CI status is reported by the pull request checks; this document does not treat a historical workflow snapshot as proof that the current head has passed.
