-- Harden objective-artifacts: private bucket + owner/manager read via RLS.
-- Files are opened through short-lived signed URLs in the app, not public links.

UPDATE storage.buckets
SET
  public = false,
  file_size_limit = 10485760
WHERE id = 'objective-artifacts';

DROP POLICY IF EXISTS "Objective artifacts are publicly readable" ON storage.objects;

DROP POLICY IF EXISTS "Users can read own or managed objective artifacts" ON storage.objects;
CREATE POLICY "Users can read own or managed objective artifacts"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'objective-artifacts'
  AND (
    (storage.foldername(name))[1] = (auth.uid())::text
    OR (
      (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.can_manage_engineer(((storage.foldername(name))[1])::uuid)
    )
  )
);

CREATE OR REPLACE FUNCTION public.ensure_objective_artifacts_bucket()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, storage
AS $$
BEGIN
  INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES (
    'objective-artifacts',
    'objective-artifacts',
    false,
    10485760,
    NULL
  )
  ON CONFLICT (id) DO UPDATE
  SET
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_objective_artifacts_bucket() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_objective_artifacts_bucket() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_objective_artifacts_bucket() TO service_role;
