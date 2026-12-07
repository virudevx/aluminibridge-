-- AlumniBridge Supabase PostgreSQL Schema & Row-Level Security
-- Aligns with Blueprint Section 15 (Data Model) and Section 20 (Security & Privacy)

create extension if not exists "pgcrypto";

create type user_role as enum ('student', 'alumni', 'admin');
create type alumni_visibility as enum ('visible', 'hidden');
create type saved_match_status as enum (
  'saved',
  'draft_prepared',
  'contacted',
  'replied',
  'follow_up_needed',
  'closed'
);
create type outreach_channel as enum ('email', 'network_note', 'whatsapp');
create type outreach_tone as enum ('concise', 'friendly', 'formal');
create type outreach_generation_method as enum ('template', 'ai');

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  role user_role not null default 'student',
  full_name text not null check (char_length(full_name) between 2 and 80),
  email text,
  campus_name text not null default 'Sahyadri Institute of Technology (Demo Campus)',
  department text not null,
  graduation_year integer not null check (graduation_year between 1980 and 2035),
  city text,
  bio text check (bio is null or char_length(bio) <= 500),
  portfolio_url text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_preferences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  target_companies text[] not null default '{}',
  target_roles text[] not null default '{}',
  skills text[] not null default '{}',
  preferred_cities text[] not null default '{}',
  objective text not null,
  introduction text check (introduction is null or char_length(introduction) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint at_least_one_target check (
    coalesce(array_length(target_companies, 1), 0) > 0
    or coalesce(array_length(target_roles, 1), 0) > 0
  )
);

create table if not exists public.alumni_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  company text not null,
  job_title text not null,
  role_family text not null,
  skills text[] not null default '{}',
  help_topics text[] not null default '{}',
  industries text[] not null default '{}',
  is_opted_in boolean not null default false,
  is_available boolean not null default true,
  is_remote_open boolean not null default false,
  monthly_capacity integer not null default 3 check (monthly_capacity between 0 and 50),
  current_requests integer not null default 0 check (current_requests >= 0),
  is_verified boolean not null default false,
  visibility alumni_visibility not null default 'visible',
  preferred_contact_method text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_matches (
  id uuid primary key default gen_random_uuid(),
  student_profile_id uuid not null references public.profiles(id) on delete cascade,
  alumni_profile_id uuid not null references public.alumni_profiles(id) on delete cascade,
  score integer not null check (score between 0 and 100),
  score_breakdown jsonb not null,
  reasons jsonb not null,
  status saved_match_status not null default 'saved',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_profile_id, alumni_profile_id)
);

create table if not exists public.outreach_drafts (
  id uuid primary key default gen_random_uuid(),
  saved_match_id uuid not null references public.saved_matches(id) on delete cascade,
  channel outreach_channel not null,
  tone outreach_tone not null,
  content text not null check (char_length(content) <= 2000),
  generation_method outreach_generation_method not null default 'template',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.match_feedback (
  id uuid primary key default gen_random_uuid(),
  student_profile_id uuid not null references public.profiles(id) on delete cascade,
  alumni_profile_id uuid not null references public.alumni_profiles(id) on delete cascade,
  is_relevant boolean not null,
  reason text,
  created_at timestamptz not null default now()
);

-- Public-safe view omitting private email & preferred_contact_method
create or replace view public.public_alumni_directory as
select
  a.id,
  a.profile_id,
  p.full_name,
  p.campus_name,
  p.department,
  p.graduation_year,
  p.city,
  p.bio,
  p.portfolio_url,
  p.is_demo,
  a.company,
  a.job_title,
  a.role_family,
  a.skills,
  a.help_topics,
  a.industries,
  a.is_opted_in,
  a.is_available,
  a.is_remote_open,
  a.monthly_capacity,
  a.current_requests,
  a.is_verified,
  a.visibility
from public.alumni_profiles a
join public.profiles p on p.id = a.profile_id
where a.is_opted_in = true
  and a.is_verified = true
  and a.visibility = 'visible';

-- Row-Level Security
alter table public.profiles enable row level security;
alter table public.student_preferences enable row level security;
alter table public.alumni_profiles enable row level security;
alter table public.saved_matches enable row level security;
alter table public.outreach_drafts enable row level security;
alter table public.match_feedback enable row level security;

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = auth_user_id);

create policy "Students manage own preferences"
  on public.student_preferences for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = student_preferences.profile_id
        and p.auth_user_id = auth.uid()
    )
  );

create policy "Alumni read visible opted-in records without private fields via view"
  on public.alumni_profiles for select
  using (
    is_opted_in = true
    and is_verified = true
    and visibility = 'visible'
  );

create policy "Alumni update own alumni record"
  on public.alumni_profiles for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = alumni_profiles.profile_id
        and p.auth_user_id = auth.uid()
    )
  );

create policy "Students manage own saved matches"
  on public.saved_matches for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = saved_matches.student_profile_id
        and p.auth_user_id = auth.uid()
    )
  );

create policy "Students manage own outreach drafts"
  on public.outreach_drafts for all
  using (
    exists (
      select 1
      from public.saved_matches sm
      join public.profiles p on p.id = sm.student_profile_id
      where sm.id = outreach_drafts.saved_match_id
        and p.auth_user_id = auth.uid()
    )
  );

create policy "Students manage own match feedback"
  on public.match_feedback for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = match_feedback.student_profile_id
        and p.auth_user_id = auth.uid()
    )
  );
