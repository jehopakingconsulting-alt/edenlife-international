# DC-07D — Preview candidate only
Base Git: `ce18cffa43fb507f2bb3e9fe9f5b7e57163b6a55`, `v2/global-platform-preview`. Supabase project: `edenlife-global-v2-data` / `qudimkxtwsckbggugvrn`.

## Rules (proposed implementation)
- Ambassador: own assigned draft submission, and atomic corrected-title/body resubmission only from correction_requested. Corrected text must actually change.
- Coordinator: assigned submitted report by a different author; review or motivated correction.
- Executive: assigned reviewed report by different author and independent latest reviewer; approve, motivated correction, or motivated terminal rejection.
- Every transition compares expected status and version and locks the scoped report. A new review is mandatory after each resubmission. Legacy 3-argument RPC works for unrevised forward-only reports; refuses every correction cycle. Current decision reason is stored on the report and all reasons and prior text snapshots are retained in the RLS-protected historical transitions.
- Existing role, scope, AAL2 and direct-table mutation restrictions are retained. No production migration, no data import or account creation.
- Prior unversioned history is retained; an already-reviewed legacy report without independent review evidence fails closed.

## Release gate
1. Verify exact independent database and original Git head, Vercel Preview-only Git connection and current included credit; no production project, main, DNS or paid resource.
2. Run migration `20261229020000_dc07d_report_corrections.sql` under a single transaction in the independent project, first as BEGIN/ROLLBACK validation. Never rerun blindly. DC-07 installation history was not recorded automatically; inspect catalog rather than blindly run all migrations.
3. Reconcile and verify migration history. Apply atomically only after the gate and with rollback/recovery reviewed. Legacy client remains forward compatible for reports without correction history.
4. Publish patch only to the authorized Preview branch with verified expected SHA; deploy only if no extra cost.
5. Test actual mobile/tablet, UI permissions and real MFA with synthetic identities (never reactivate the previous 11); neutralize again. Do not promote production.
