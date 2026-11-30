create table public.ccl_confirmations (
order_id uuid primary key references public.ccl_orders(id),
payload jsonb not null,
attempted_at timestamptz not null default now(),
sent_id text,
sent_at timestamptz
);
alter table public.ccl_confirmations enable row level security;
revoke all on public.ccl_confirmations from public,anon,authenticated;
grant select,insert,update on public.ccl_confirmations to service_role;
