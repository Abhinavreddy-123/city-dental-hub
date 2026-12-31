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
- [x] Published; live site confirmed on the new version (spam-trap and server validation proofs on the live contact form).
- [x] Database lock-down: public insert policies on appointments and contact_submissions removed; live website booking passed.
- [x] Source backfilled to unknown, NOT NULL, allowed-values check.
- [x] Tested live: website booking (real alert), duplicate block, bot booking, direct outside inserts refused, approved review refused. Test rows removed.
- [ ] Not yet tested in a browser: staff "New appointment" form and review approval (needs a staff sign-in).

# Archive and doctor availability
- [x] Admin Delete archives appointments; archived rows are hidden everywhere and free their slot; Show archived + Restore.
- [x] Doctor availability over WhatsApp: tables, four endpoints, enforcement on every booking path, staff view and WhatsApp-number form; tested with fake data, test rows removed.
- [ ] Not yet tested in a browser (needs a staff sign-in): Show archived / Restore, the Doctor availability tab, the WhatsApp-number form and the staff "Book anyway" warning.
- [ ] Owner: publish, then enter each doctor's WhatsApp number in Admin > Doctor availability.

# Needs attention (doctor time off)
- [x] Computed "affected" rule, staff badge + filter, "Move to other doctor", reminder skip, affected-appointments endpoint; tested with fake data, test rows removed.
- [ ] Not yet tested in a browser (needs a staff sign-in): the Needs attention badge, filter and "Move to other doctor" button.
- [ ] Not tested live: setting time off for today's date (today is a Sunday, which is refused by design).

# Copy: remove 5000+ patient claims
- [x] Home hero paragraph reworded; "5000+ Happy patients" stat card removed.
- [x] Same claim removed from About, Services and Reviews (page copy, headings, stat cards and search-result descriptions).
- [x] Verified in the browser: home, About, Services and Reviews show no 5000+ claim.

# Friendly local practice redesign
- [x] Replace the generic blue-green gradient theme with a warm peach, brown and coral design.
- [x] Rework shared typography, header, footer, buttons and home-page patterns; verify desktop and mobile pages.

# Telugu and Hindi language switch
- [x] Language switch in the top bar (English, Telugu, Hindi), remembered between visits.
- [x] Translated home, About, Services, Reviews, Gallery, FAQ, Contact and booking pages plus the top bar and footer; Privacy and Terms stay English (owner's choice).
- [x] Checked every page in each language on desktop and mobile.
- [ ] Owner: have a Telugu and a Hindi speaker read the wording before publishing.

# Apply public wording audit (do not publish)
- [x] Replace promotional wording in English, Telugu and Hindi; preserve protected areas.
- [x] Remove public testimonials and review links; redirect Reviews and disable submission without deleting data.
- [x] Delete the four unreferenced gallery files and reduce the sitemap to nine URLs.
- [x] Verified 42 page/language/device combinations, Reviews 301, submission 404, nine sitemap URLs and simulated booking success in all languages; 74 isolated tests passed. No real booking or alert.
- [x] Provide a before/after file report and complete Telugu/Hindi string list.
- [x] Owner chose preview-only changes: shared direct review-insert access intentionally unchanged.

# Close remaining public review writes
- [x] Inspect live policies and remove the public INSERT policy; keep staff policies and stored rows.
- [x] Confirm no callers remain and retire getApprovedReviews with 404.
- [x] Verified four remaining policies and both unchanged stored reviews; 83 automated tests pass, including isolated write-denial/admin-moderation checks. Both retired endpoints return 404 through HTTP and browser RPC; code review clean.
- [x] Additional legacy Python checks: six passed; the reminder integration test failed creating its fixture (HTTP 400), before any reminder claim. Left unrelated reminder code unchanged.
