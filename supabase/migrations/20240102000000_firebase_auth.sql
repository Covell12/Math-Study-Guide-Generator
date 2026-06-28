-- Migrate from Supabase Auth to Firebase Auth.
-- Run this AFTER 20240101000000_initial.sql.

-- Remove Supabase Auth trigger and profiles table (no longer needed)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Disable RLS — access control is now enforced by:
--   1. Firebase JWT verification in the edge function
--   2. user_id = firebase_uid filter on every query
ALTER TABLE public.jobs DISABLE ROW LEVEL SECURITY;

-- Remove Supabase-Auth-based RLS policies
DROP POLICY IF EXISTS "Users can view own jobs"   ON public.jobs;
DROP POLICY IF EXISTS "Users can create own jobs" ON public.jobs;
DROP POLICY IF EXISTS "Users can update own jobs" ON public.jobs;

-- Change user_id from UUID → TEXT to support Firebase UIDs (e.g. "w8Hk2mNXqYcK...")
ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_user_id_fkey;
ALTER TABLE public.jobs ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

-- Update Supabase Storage policies for homework-uploads to allow anon uploads
-- (Firebase handles auth; the edge function reads files with the service role key)
DROP POLICY IF EXISTS "Users can upload homework"    ON storage.objects;
DROP POLICY IF EXISTS "Users can read own homework"  ON storage.objects;

CREATE POLICY "Allow uploads to homework-uploads"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'homework-uploads');
