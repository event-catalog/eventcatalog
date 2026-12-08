# Refund change checklist

- [ ] The change is backwards compatible, or the consumers of `RefundRequested` have agreed to the new version.
- [ ] Amounts stay integers in minor units.
- [ ] The idempotency key is kept.
- [ ] Refunds over 500 USD (or equivalent) still need a second approval from the payments-platform team.
- [ ] The finance reporting system still receives every refund outcome.
