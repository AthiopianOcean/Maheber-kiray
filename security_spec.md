# Security Specification - ማህበር ኪራይ

## Data Invariants
1. A booking must have a valid `machineryId`, `farmerId`, and `ownerId`.
2. A machine listing can only be edited by its owner.
3. Bookings follow a strict state machine: requested -> awaiting_payment -> payment_submitted -> confirmed -> in_progress -> completed.
4. Only Admin can confirm payments.
5. Service completion requires both farmer and owner confirmation (or Admin override).

## Dirty Dozen Payloads (Rejection Targets)
1. **Identity Spoofing**: User A attempts to delete User B's machine listing.
2. **Price Poisoning**: Farmer attempts to set a machine's price to 0 during booking.
3. **State Skip**: Farmer moves a booking directly to "Confirmed" without Admin verifying payment.
4. **Shadow Field**: User adds `isVerified: true` to their own profile.
5. **Orphaned Write**: Farmer books a machine that doesn't exist.
6. **Time Spoofing**: User sets `createdAt` to a date in the past.
7. **Resource Poisoning**: User uses a 1MB string for a machine's location.
8. **ID Poisoning**: User attempts to use a special character string as a document ID.
9. **Admin Spoofing**: User A attempts to access the admin dashboard or mark a payment as confirmed.
10. **Receipt Hijack**: User A attempts to view User B's payment receipt.
11. **Double Booking**: User attempts to book a machine on a date that is already taken (vetted in app logic + status checks).
12. **Self-Rating**: User attempts to rate their own machine (vetted in app logic).

## Rules Logic
- `users`: Anyone can create their initial profile. Only the owner can read/write their own profile. Admin can read all.
- `machinery`: Anyone can read. Only owners can create/update their own. Admin can read/update all.
- `bookings`: Farmers can create. Owners can read their machines' bookings. Admin can read/update all.
- `job_applications`: Anyone can create. Only Admin can read.
