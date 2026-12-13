# Duplicate booking and returning patients
- [x] Guard WhatsApp bookings unless allow_additional is true.
- [x] Add latest patient details to phone lookups without changing existing fields.
- [x] Test booking decisions and lookup compatibility; document responses.

# Appointment reminders
- [x] Add reminder timestamps and atomic database claiming.
- [x] Add authenticated due/result endpoints and reset timestamps on reschedule.
- [x] Test timing boundaries, concurrency, delivery results, and endpoint responses.

# Reminder safety audit
- [x] Audit live reminder filters, cancellation, and rescheduling.
- [x] Skip missing phones and test the reminder rules without touching live appointments.
- [x] Run both requested read-only simulations and list remaining test appointments.
# Security lock-down (waiting for the owner's plan approval)
- [ ] Reviews: public inserts only with approved = false.
- [ ] Website booking and contact form saved by the server with full validation; remove public insert policies after publishing.
- [ ] Website duplicate block: one generic message, no appointment details, same response for every phone-related block.
- [ ] Admin "New appointment" form: server-checked admin role, same slot and duplicate rules, explicit "Book anyway", source = admin, staff alert, no patient WhatsApp.
- [ ] Backfill source = unknown, then NOT NULL and allowed-values check.
- [ ] Run and report the requested flow tests.
