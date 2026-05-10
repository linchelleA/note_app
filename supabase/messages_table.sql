create table if not exists public.messages (
  id uuid primary key,
  content text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

create policy "Allow anon read messages"
on public.messages
for select
to anon
using (true);

create policy "Allow anon insert messages"
on public.messages
for insert
to anon
with check (true);
