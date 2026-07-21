-- TRIVIAN meeting sessions (opt-in cloud persistence; confidential meetings are never uploaded)
create table if not exists public.meeting_sessions (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.meeting_sessions enable row level security;

-- MVP policy: authenticated users manage their sessions.
-- Tighten with per-user ownership (user_id column + auth.uid()) before production use.
create policy "authenticated can read" on public.meeting_sessions
  for select to authenticated using (true);
create policy "authenticated can write" on public.meeting_sessions
  for insert to authenticated with check (true);
create policy "authenticated can update" on public.meeting_sessions
  for update to authenticated using (true);
create policy "authenticated can delete" on public.meeting_sessions
  for delete to authenticated using (true);
