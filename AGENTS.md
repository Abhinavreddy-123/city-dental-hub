<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep WhatsApp appointment selection in `findUpcomingAppointments`; cancellation and rescheduling must share identical active-future lookup rules.
- Derive WhatsApp daily digests from database-triggered patient-source appointment event snapshots, because staff actions are already known and change times must remain accurate.
- Claim one-hour reminders through the service-role-only database RPC with UPDATE RETURNING and row locks; concurrent polls must not claim the same appointment. Reset reminder timestamps in the reschedule write.
- Test reminder claiming against the actual SQL migrations in an isolated in-memory database, so regression checks never claim live patient appointments.
- WhatsApp duplicate-booking checks reuse the shared upcoming selector with a pending/confirmed allow-list; both phone lookup APIs share latest-patient retrieval to preserve bot compatibility.
- Claim no-show follow-ups only through the service-role `claim_due_followups` RPC (shares conditions with `followup_candidates`), so the read-only preview and the claiming query can never drift.
- Appointment status history is written only by the `trg_log_appointment_status_change` DB trigger into service-role-only `appointment_status_log`; `via` derives from `change_source` (staff→admin, patient→whatsapp_bot), so every writer must keep setting `change_source`.
- Website and admin-portal bookings go only through `createBooking` in `src/lib/booking.server.ts` (service role); it alone sets `status`, `source` and `change_source`, so browsers can never choose them and no public INSERT policy is needed.
- Public website responses pass through `toPublicBookingResult`; every phone-related block must collapse to the one generic message so the form never reveals which numbers have appointments.
- Contact messages are saved only through `createContact` (service role, honeypot, `resolved` set server-side).
- Admin-created bookings send no staff alert and no patient message; the alert payload is labelled `website` and would mislabel them.
- CSV exports use `toCsv` from `src/lib/csv.ts`, which neutralises formula-leading cells.

- Admin "Delete" on an appointment sets `archived_at` (never a row delete); every appointment read that drives slots, lookups, reminders, follow-ups or the digest must filter `archived_at IS NULL`.
- Doctor time off lives in `doctor_unavailability` (service-role only); every booking path checks it through `src/lib/doctor-availability.server.ts` (`windowBlocksSlot`: any overlap blocks the slot), and `internal_note` is never returned to patients or the bot.
- "Needs attention" is computed, never stored: `findAffectedUpcoming` (JS) and `appointment_doctor_is_out` (SQL, used by `claim_due_1h_reminders`) must keep the same overlap rule as `windowBlocksSlot`; doctor changes are logged by the status-log trigger (`old_doctor`/`new_doctor`).
- Patient-facing text lives in `src/lib/i18n/dict.{en,te,hi}.ts` and is read with `useLanguage()`; the language is a cookie read in the root loader so SSR matches. Form values sent to the server (service, doctor) stay English and server messages are translated on the client via `MSG`, so server rules and staff views never depend on language.
- Public page head tags come from `pageHead`/`shareHead` in `src/lib/seo.ts`, and `SITE_URL` there is the only production origin (canonicals, og:url, share image, sitemap), so the address is never typed twice or taken from the request.
