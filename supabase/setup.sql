-- Smart CNC Capture: database setup.
-- Paste this whole file into Supabase > SQL Editor and click Run.
-- Safe to run again: it never deletes data, and sample data is only added
-- when there are no locations, employees or machines yet.

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> ''),
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> ''),
  email text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.machines (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> ''),
  type text not null,
  location_id uuid references public.locations (id) on delete set null,
  operator_id uuid references public.employees (id) on delete set null,
  status text not null default 'idle' check (status in ('active', 'idle', 'maintenance')),
  last_update timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists machines_operator_id_idx on public.machines (operator_id);
create index if not exists machines_location_id_idx on public.machines (location_id);

create table if not exists public.production_entries (
  id uuid primary key default gen_random_uuid(),
  -- No foreign key: history must survive when a machine is deleted
  machine_id uuid not null,
  machine_name text not null,
  operator_name text not null,
  captured_at timestamptz not null default now(),
  parts_count double precision,
  part_goal double precision,
  cycle_time_seconds double precision,
  cycle_time text,
  run_time text,
  program_time text,
  program_remainder text,
  program_progress_percent double precision,
  program_number text,
  tool_number text,
  machine_mode text,
  axis_positions jsonb not null default '[]',
  machine_coordinates jsonb not null default '[]',
  dist_to_go jsonb not null default '[]',
  spindle_speed text,
  spindle_speed_set text,
  feed_rate text,
  warnings text,
  display_readable boolean not null default false,
  ocr_data text,
  photo_path text, -- file in the "captures" bucket; null once the photo is cleaned up
  created_at timestamptz not null default now()
);
create index if not exists production_entries_captured_at_idx on public.production_entries (captured_at desc);
create index if not exists production_entries_photo_idx on public.production_entries (created_at) where photo_path is not null;

create table if not exists public.settings (
  id integer primary key default 1 check (id = 1), -- only ever one row
  capture_interval_minutes integer not null default 60 check (capture_interval_minutes >= 1),
  capture_window_minutes integer not null default 15 check (capture_window_minutes >= 1),
  company_name text not null default 'Smart CNC Capture'
);
insert into public.settings (id) values (1) on conflict do nothing;

-- Lock everything down: no policies means the public key can read nothing.
-- The website's server uses the secret key, which bypasses these rules.
alter table public.locations enable row level security;
alter table public.employees enable row level security;
alter table public.machines enable row level security;
alter table public.production_entries enable row level security;
alter table public.settings enable row level security;
grant select, insert, update, delete on
  public.locations, public.employees, public.machines, public.production_entries, public.settings
  to service_role;

-- Private storage for capture photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('captures', 'captures', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do nothing;

-- Sample data: edit or delete it in the app
do $$
declare
  ground uuid; first_floor uuid; cutting uuid; polishing uuid;
  john uuid; maria uuid; ahmed uuid;
begin
  if exists (select 1 from public.locations)
    or exists (select 1 from public.employees)
    or exists (select 1 from public.machines) then
    return;
  end if;

  insert into public.locations (name, description) values ('Ground Floor', 'Main production area') returning id into ground;
  insert into public.locations (name, description) values ('First Floor', 'Secondary production area') returning id into first_floor;
  insert into public.locations (name, description) values ('Cutting Section', 'Cutting and trimming') returning id into cutting;
  insert into public.locations (name, description) values ('Polishing Section', 'Finishing area') returning id into polishing;

  insert into public.employees (name, email) values ('John Smith', 'john@example.com') returning id into john;
  insert into public.employees (name, email) values ('Maria Garcia', 'maria@example.com') returning id into maria;
  insert into public.employees (name, email) values ('Ahmed Khan', 'ahmed@example.com') returning id into ahmed;

  insert into public.machines (name, type, location_id, operator_id, status) values
    ('CNC-01', 'CNC Milling', ground, john, 'active'),
    ('CNC-02', 'CNC Lathe', ground, john, 'idle'),
    ('CNC-03', 'CNC Milling', first_floor, maria, 'active'),
    ('CNC-04', 'CNC Router', cutting, ahmed, 'maintenance'),
    ('CNC-05', 'CNC Grinding', polishing, ahmed, 'active');
end $$;
