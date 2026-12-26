# Household payment directory

All endpoints are relative to the API root and require a bearer token and membership in the path household.

- GET /payment-directory/:householdId — confirmed entries plus caller's own pending entry.
- PUT /payment-directory/:householdId/me — body {upiId, version}; null version creates, existing version replaces and clears confirmation.
- POST /payment-directory/:householdId/me/confirm — body {version}; confirms caller's own entry.
- DELETE /payment-directory/:householdId/me — body {version}; removes caller's entry.

Version tokens are opaque UUIDs and change on every successful mutation. Stale writes return 409. Only recipients may edit or confirm their own entries. Confirmation is self-attestation, not bank verification. Membership deletion cascades to the directory. No payment processing or PIN collection.
