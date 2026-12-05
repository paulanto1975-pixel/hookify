create table if not exists audits (
  id text primary key,
  owner_sub text not null,
  brand_url text not null,
  competitor_urls jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table if not exists audit_runs (
  id text primary key,
  audit_id text not null references audits (id),
  owner_sub text not null,
  status text not null check (status in ('reading', 'researching', 'synthesizing', 'ready', 'failed')),
  error text,
  baseline jsonb,
  angles jsonb,
  evidence jsonb,
  sample boolean not null default false,
  resume_status text check (resume_status is null or resume_status in ('reading', 'researching', 'synthesizing')),
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists audits_owner_created on audits (owner_sub, created_at desc);
create index if not exists audit_runs_audit_created on audit_runs (audit_id, created_at desc);
create index if not exists audit_runs_owner_created on audit_runs (owner_sub, created_at desc);
