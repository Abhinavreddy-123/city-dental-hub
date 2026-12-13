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
# Security lock-down
- [x] Website booking, contact form and staff "New appointment" form saved by the server (service role) with shared rules; CSV export neutralised; tests added.
- [x] Interim (safe before publish): public review inserts must be unapproved; public appointment inserts must be pending.
- [ ] Owner publishes the new code (waiting on the owner).
- [ ] Database lock-down after publish: reviews insert requires approved = false; drop public insert policies on appointments and contact_submissions; immediately run one live website booking and restore the policies if it fails.
- [ ] Backfill source = unknown, then NOT NULL (no default) + allowed-values check.
- [ ] Run and report the requested flow tests. Staff-alert test uses a mock until the owner says staff are warned.
