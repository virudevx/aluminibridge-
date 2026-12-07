-- Phase 6B.1: One-Tap Outreach Handoff Schema Additions
-- Adds per-channel alumni consent/private columns, saved_matches tracking columns,
-- outreach_events audit table, and alumni_public view with strict RLS.

do $$ begin
  create type preferred_handoff_channel as enum ('whatsapp', 'email', 'linkedin');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type handoff_channel as enum ('whatsapp', 'gmail', 'mailto', 'linkedin');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type outreach_event_outcome as enum (
    'link_generated',
    'opened',
    'confirmed_sent',
    'refused_capacity',
    'refused_rate_limit',
    'refused_no_consent'
  );
exception
  when duplicate_object then null;
end $$;

alter type saved_match_status add value if not exists 'opened_in_channel' after 'draft_prepared';

alter table public.alumni_profiles
  add column if not exists whatsapp_number text,
  add column if not exists whatsapp_consent boolean not null default false,
  add column if not exists email_consent boolean not null default false,
  add column if not exists linkedin_url text,
  add column if not exists linkedin_consent boolean not null default false,
  add column if not exists preferred_channel preferred_handoff_channel;

alter table public.saved_matches
  add column if not exists last_channel handoff_channel,
  add column if not exists contacted_at timestamptz;

create table if not exists public.outreach_events (
  id uuid primary key default gen_random_uuid(),
  student_profile_id uuid not null references public.profiles(id) on delete cascade,
  alumni_profile_id uuid not null references public.alumni_profiles(id) on delete cascade,
  saved_match_id uuid references public.saved_matches(id) on delete set null,
  channel handoff_channel not null,
  outcome outreach_event_outcome not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_outreach_events_student_created
  on public.outreach_events (student_profile_id, created_at desc);

-- Public-safe view excluding private email, whatsapp_number, and linkedin_url
create or replace view public.alumni_public as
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
  a.visibility,
  a.whatsapp_consent,
  a.email_consent,
  a.linkedin_consent,
  a.preferred_channel
from public.alumni_profiles a
join public.profiles p on p.id = a.profile_id
where a.is_opted_in = true
  and a.is_verified = true
  and a.visibility = 'visible';

alter table public.outreach_events enable row level security;

-- Restrict direct table selection of private columns on alumni_profiles to service role;
-- student-facing queries read exclusively from public.alumni_public.
drop policy if exists "Alumni read visible opted-in records without private fields via view"
  on public.alumni_profiles;

create policy "Alumni read own alumni record"
  on public.alumni_profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = alumni_profiles.profile_id
        and p.auth_user_id = auth.uid()
    )
  );

create policy "Students read own outreach events"
  on public.outreach_events for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = outreach_events.student_profile_id
        and p.auth_user_id = auth.uid()
    )
  );
