# Security Specification — SỢI ATELIER Firestore Rules

## 1. Core Data Invariants
1. Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) blocks any unspecified collection.
2. Only verified authenticated users (`request.auth.token.email_verified == true`) may create orders, consent logs, or support tickets.
3. Customer PII (`orders`, `consent_logs`, `support_tickets`) is strictly isolated: `get` and `list` require `isAdmin()` or `resource.data.customerUid == request.auth.uid` (or `userUid == request.auth.uid`).
4. Orders MUST have `personalDataConsent == true`, `termsAccepted == true`, and if `paymentMethod in ['visa', 'paypal']`, MUST have `crossBorderConsent == true`.
5. Support tickets MUST reference an existing order document owned by the same `request.auth.uid`.
6. Products with a discounted strikethrough price (`originalPriceVnd > priceVnd`) MUST specify non-empty `promoStartDate`, `promoEndDate`, and `promoTerms`.
7. All `createdAt` and `updatedAt` timestamps MUST equal `request.time`; `createdAt` and `customerUid` are immutable after creation.
8. Terminal order states (`completed`, `refunded`, `cancelled`) cannot be modified by non-admins.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/orders/{orderId}` (PII leak attempt).
2. Authenticated non-owner `get` or `list` of another customer's `/orders/{orderId}`.
3. Identity spoofing: creating `/orders/{orderId}` with `customerUid` set to another user's UID.
4. Shadow field injection: creating `/orders/{orderId}` with extra ghost field `isVerifiedAdmin: true`.
5. Consent bypass: creating `/orders/{orderId}` with `personalDataConsent: false` or `termsAccepted: false`.
6. Cross-border consent bypass: creating `/orders/{orderId}` with `paymentMethod: 'paypal'` and `crossBorderConsent: false`.
7. Timestamp spoofing: creating `/orders/{orderId}` with client-supplied `createdAt` not equal to `request.time`.
8. Non-admin modifying `/products/{productId}` or `/store_config/legal`.
9. Email spoofing: request claiming admin email with `email_verified == false`.
10. Orphaned support ticket: creating `/support_tickets/{ticketId}` referencing a non-existent or someone else's `orderId`.
11. Terminal state mutation: customer attempting to modify an order after `orderStatus == 'completed'` or `'refunded'`.
12. Resource poisoning: creating a document with a >128-char ID or oversized >20-item array or >500-char reason string.
