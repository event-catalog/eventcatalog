---
name: debug-failed-payments
description: How to find out why a payment failed in the Payment Processing System. Use when a customer's payment failed, PaymentFailed events spike, or a payment is stuck in REQUESTED.
---

# Debugging failed payments

A payment moves through `REQUESTED`, then `SUCCEEDED` or `FAILED`. The Payment API records the request, and the Payment Worker talks to Stripe and records the outcome.

1. Find the payment in the payment database by its id, and check its status.
2. Stuck in `REQUESTED`: the Payment Worker never handled `PaymentRequested`. Check the worker is running and its queue isn't backed up.
3. `FAILED`: read the failure reason on the `PaymentFailed` event. A card decline is the customer's to fix. A Stripe error or timeout is ours, and the payment can be retried with the same idempotency key.
4. Never retry a payment with a new idempotency key: the customer could be charged twice.

Use the catalog's `getConsumersOfMessage` tool on `PaymentFailed` to see who else reacts to a failure (e.g. Ordering cancels the order).
