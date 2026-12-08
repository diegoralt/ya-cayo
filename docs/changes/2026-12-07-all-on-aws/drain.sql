-- Drain gate (Supabase SQL editor, read-only). Switch DNS, and later pause Supabase, only with all three at 0.
-- Whole tables, no LIMIT: the cashier list shows just the last 20 orders.
SELECT
  (SELECT count(*) FROM public.orders WHERE expires_at + 1800 >= extract(epoch FROM now())) AS in_window,
  (SELECT count(*) FROM public.orders WHERE status = 'paid') AS paid_not_delivered,
  (SELECT count(*) FROM public.pending_reconciliation) AS pending_reconciliation;

-- Run the query above on its own to record the counts. When one is not 0, run this one to see what blocks:
-- with qr_id, POST /api/orders/<id>/deliver | /reconcile (cashier PIN; the list may not show them). Without qr_id,
-- never /reconcile (it leaves a row that does not clear): in_window just waits; a pending_reconciliation row is deleted by hand.
SELECT id, status, qr_id, expires_at, 'in_window' AS why FROM public.orders WHERE expires_at + 1800 >= extract(epoch FROM now())
UNION ALL SELECT id, status, qr_id, expires_at, 'paid_not_delivered' FROM public.orders WHERE status = 'paid'
UNION ALL SELECT o.id, o.status, o.qr_id, o.expires_at, 'pending_reconciliation' FROM public.pending_reconciliation p JOIN public.orders o ON o.id = p.order_id;
