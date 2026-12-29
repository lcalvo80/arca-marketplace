-- Índices para las claves foráneas que no tenían (aviso «unindexed_foreign_keys»
-- de Supabase). Sin ellos, borrar o cambiar la fila referida (por ejemplo, al
-- cerrar una cuenta) recorre la tabla entera, y los cruces se vuelven lentos
-- cuando hay muchos datos. Hoy las tablas son pequeñas y se crean al momento.

create index artifact_version_events_actor_id_idx on public.artifact_version_events (actor_id);
create index audit_log_actor_id_idx on public.audit_log (actor_id);
create index checkout_quotes_artifact_id_idx on public.checkout_quotes (artifact_id);
create index checkout_quotes_order_id_idx on public.checkout_quotes (order_id);
create index checkout_quotes_seller_id_idx on public.checkout_quotes (seller_id);
create index checkout_quotes_version_id_idx on public.checkout_quotes (version_id);
create index compatibility_tests_target_id_idx on public.compatibility_tests (target_id);
create index compatibility_tests_tester_id_idx on public.compatibility_tests (tester_id);
create index dispute_cases_submitted_by_idx on public.dispute_cases (submitted_by);
create index downloads_artifact_version_id_idx on public.downloads (artifact_version_id);
create index entitlements_order_id_idx on public.entitlements (order_id);
create index favorites_artifact_id_idx on public.favorites (artifact_id);
create index install_reports_version_id_idx on public.install_reports (version_id);
create index ledger_adjustments_creator_id_idx on public.ledger_adjustments (creator_id);
create index ledger_adjustments_decided_by_idx on public.ledger_adjustments (decided_by);
create index ledger_adjustments_order_id_idx on public.ledger_adjustments (order_id);
create index ledger_adjustments_requested_by_idx on public.ledger_adjustments (requested_by);
create index ledger_entries_created_by_idx on public.ledger_entries (created_by);
create index ledger_periods_closed_by_idx on public.ledger_periods (closed_by);
create index orders_version_id_idx on public.orders (version_id);
create index reconciliation_exceptions_assigned_to_idx on public.reconciliation_exceptions (assigned_to);
create index reconciliation_exceptions_closed_by_idx on public.reconciliation_exceptions (closed_by);
create index reconciliation_exceptions_last_run_id_idx on public.reconciliation_exceptions (last_run_id);
create index reconciliation_exceptions_order_id_idx on public.reconciliation_exceptions (order_id);
create index refund_requests_buyer_id_idx on public.refund_requests (buyer_id);
create index refund_requests_decided_by_idx on public.refund_requests (decided_by);
create index refund_requests_ticket_id_idx on public.refund_requests (ticket_id);
create index report_appeals_appellant_id_idx on public.report_appeals (appellant_id);
create index report_appeals_decided_by_idx on public.report_appeals (decided_by);
create index reports_reporter_id_idx on public.reports (reporter_id);
create index reports_resolved_by_idx on public.reports (resolved_by);
create index reports_version_id_idx on public.reports (version_id);
create index reviews_buyer_id_idx on public.reviews (buyer_id);
create index staff_roles_granted_by_idx on public.staff_roles (granted_by);
create index ticket_messages_author_id_idx on public.ticket_messages (author_id);
create index tickets_artifact_id_idx on public.tickets (artifact_id);
create index tickets_assignee_id_idx on public.tickets (assignee_id);
create index tickets_order_id_idx on public.tickets (order_id);
create index tickets_version_id_idx on public.tickets (version_id);
