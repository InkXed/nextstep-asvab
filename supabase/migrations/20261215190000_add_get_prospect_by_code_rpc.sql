-- Fix: anonymous test-takers could not validate a tracking code.
--
-- public.prospects RLS only allows recruiters/admins to SELECT, so the logged-out
-- test-intro "Link" validation and the My Progress self-view both queried
-- prospects as `anon`, always got zero rows, and showed "Code not found". Because
-- the tracking code was only stored on a successful lookup, results were never
-- attributed to a recruiter (link_attempt_to_prospect was never called).
--
-- This SECURITY DEFINER function exposes only id + name for an exact tracking-code
-- match (no broad RLS opening, no PII beyond the first name the code holder already
-- knows). Both TestIntro.linkCode and MyProgress.lookup call it via rpc().
CREATE OR REPLACE FUNCTION public.get_prospect_by_code(p_code text)
RETURNS TABLE (id uuid, name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, name
  FROM prospects
  WHERE tracking_code = upper(p_code)
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_prospect_by_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_prospect_by_code(text) TO anon, authenticated;

-- Ensure the existing attribution RPC is callable by anonymous test-takers too.
GRANT EXECUTE ON FUNCTION public.link_attempt_to_prospect(uuid, text) TO anon, authenticated;
