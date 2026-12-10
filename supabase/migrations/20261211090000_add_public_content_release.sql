-- Candidate migration. Apply only after approval of the public content rollout.
-- Drafts stay in Content Lab. This singleton represents the current publication.
create table public.lingoflow_public_content (
  id integer primary key check (id = 1),
  revision bigint not null check (revision between 1 and 9007199254740991),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object'
    and payload @> '{"schemaVersion":1}'::jsonb
    and jsonb_typeof(payload -> 'articles') is not distinct from 'array'
    and octet_length(payload::text) <= 2621440
  )
);

alter table public.lingoflow_public_content enable row level security;

revoke all on table public.lingoflow_public_content from public, anon, authenticated, service_role;
grant select on table public.lingoflow_public_content to anon, authenticated;
grant select, insert, update on table public.lingoflow_public_content to service_role;

create policy "Read the published public content"
on public.lingoflow_public_content
for select
to anon, authenticated
using (true);
