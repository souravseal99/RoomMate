# Payment Links — Implementation Flow

This diagram documents the current implementation for the design discussion on PR #202.

```mermaid
flowchart TD
    A[Settings: enter UPI ID or PayPal.Me username] --> B[Save to browser localStorage]
    B --> C[Settlement modal opens]
    C --> D[Resolve recipient payment handles]
    D --> E[PaymentLinkActions component]
    E --> F[paymentLinkService]
    F --> G{Valid handle and supported currency?}
    G -- No --> H[No payment link shown]
    G -- Yes --> I[Build provider URL]
    I --> J[Open UPI app or PayPal.Me]
    J --> K[User completes payment externally]
    K --> L[Return to RoomMate]
    L --> M[User explicitly confirms transfer]
    M --> N[Settlement mutation]
    N --> O[RoomMate ledger updated]
```

## Design considerations

- Provider scope is intentionally limited to UPI (INR only) and PayPal.Me.
- Payment links are generated in the dedicated `paymentLinkService.ts` module and rendered by the reusable `PaymentLinkActions` component.
- Opening an external payment provider does not record a settlement. The user must explicitly confirm the transfer in RoomMate.
- Payment handles are currently saved in browser local storage. They are therefore device/browser-local and are not automatically shared with other household members. The recipient-handle data flow needs a design decision before cross-user payment links can be considered complete.

## Validation snapshot

At commit `40328274ce3b94b8dffe03b0d651751b9b761758`, the PR quality workflow and CodeQL completed successfully. App lint, formatting, type checks, server lint, formatting, type checks, server tests, and security/dependency review passed.
