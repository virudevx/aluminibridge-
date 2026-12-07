-- Fictional Demo Seed Script for Supabase (matching lib/demo-data/alumni.ts)
-- Note: All records are fictional (`is_demo = true`) and contain zero real contact details.

insert into public.profiles (
  id, role, full_name, email, department, graduation_year, city, bio, is_demo
) values
  ('11111111-1111-4111-8111-000000000000', 'student', 'Aarav Kulkarni', null, 'Computer Engineering', 2027, 'Pune', 'Final-year Computer Engineering student preparing for frontend engineering interviews.', true),
  ('22222222-2222-4222-8222-000000000001', 'alumni', 'Riya Deshmukh', 'riya.deshmukh.demo@example.com', 'Computer Engineering', 2023, 'Pune', 'Frontend engineer working on web developer tools and accessible design systems.', true),
  ('22222222-2222-4222-8222-000000000002', 'alumni', 'Siddharth Kulkarni', 'siddharth.kulkarni.demo@example.com', 'Computer Engineering', 2022, 'Bengaluru', 'Building collaborative cloud editors and frontend performance pipelines.', true),
  ('22222222-2222-4222-8222-000000000003', 'alumni', 'Neha Joshi', 'neha.joshi.demo@example.com', 'Information Technology', 2024, 'Pune', 'Full-stack engineer working across Next.js dashboards and SQL data pipelines.', true)
on conflict (id) do nothing;

insert into public.alumni_profiles (
  profile_id, company, job_title, role_family, skills, help_topics, is_opted_in, is_available, is_remote_open, monthly_capacity, current_requests, is_verified, visibility, whatsapp_number, whatsapp_consent, email_consent, linkedin_url, linkedin_consent, preferred_channel
) values
  ('22222222-2222-4222-8222-000000000001', 'Microsoft India', 'Frontend Engineer', 'frontend', array['React','TypeScript','JavaScript','SQL','Git','Tailwind CSS','System Design'], array['interview_preparation','understand_role','resume_feedback','company_culture'], true, true, true, 3, 1, true, 'visible', null, true, true, null, true, 'email'),
  ('22222222-2222-4222-8222-000000000002', 'Atlassian', 'UI Engineer', 'frontend', array['React','TypeScript','JavaScript','GraphQL','HTML/CSS','Git'], array['interview_preparation','resume_feedback','understand_role'], true, true, true, 4, 2, true, 'visible', null, true, true, null, true, 'whatsapp'),
  ('22222222-2222-4222-8222-000000000003', 'Microsoft', 'Software Engineer', 'fullstack', array['React','TypeScript','Next.js','SQL','Node.js','Git'], array['interview_preparation','resume_feedback','internship_guidance'], true, true, false, 3, 0, true, 'visible', null, true, true, null, true, 'linkedin')
on conflict (profile_id) do nothing;
