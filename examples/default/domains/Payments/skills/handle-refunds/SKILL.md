---
name: handle-refunds
description: How the Payments team handles refunds. Use when building, changing or debugging anything that refunds a customer, or reacts to a refund.
---

# Handling refunds

Refunds in Acme Inc start in Fulfilment and finish at Stripe. The Payments domain owns everything in between.

1. Fulfilment publishes `ReturnReceived` when a returned order is checked in.
2. The Payment API turns it into a `RefundRequested` event. Never call Stripe directly from another domain: publish or react to `RefundRequested` instead.
3. The Payment Worker consumes `RefundRequested`, issues the refund at Stripe, and publishes the outcome.

## Rules

- A refund is always for an existing payment. Look the payment up by its id before you refund it, and refuse to refund a payment that is not `SUCCEEDED`.
- Refunds can be partial. Never refund more than the payment's amount minus what has already been refunded.
- Amounts are integers in the currency's minor unit (cents for USD). Never use floats.
- Every refund needs an idempotency key (the `ReturnReceived` id), so a redelivered event does not refund twice.

Before changing a refund event, read `references/refund-checklist.md`, and use the catalog's `analyzeChangeImpact` tool to find its consumers.
