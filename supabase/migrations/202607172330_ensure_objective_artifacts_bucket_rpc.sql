-- Ensure objective-artifacts bucket exists and can be created by authenticated users via RPC.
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
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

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

DROP POLICY IF EXISTS "Users can upload their own objective artifacts" ON storage.objects;
CREATE POLICY "Users can upload their own objective artifacts"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'objective-artifacts'
  AND (storage.foldername(name))[1] = (auth.uid())::text
);

DROP POLICY IF EXISTS "Users can update their own objective artifacts" ON storage.objects;
CREATE POLICY "Users can update their own objective artifacts"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'objective-artifacts'
  AND (storage.foldername(name))[1] = (auth.uid())::text
)
WITH CHECK (
  bucket_id = 'objective-artifacts'
  AND (storage.foldername(name))[1] = (auth.uid())::text
);

DROP POLICY IF EXISTS "Users can delete their own objective artifacts" ON storage.objects;
CREATE POLICY "Users can delete their own objective artifacts"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'objective-artifacts'
  AND (storage.foldername(name))[1] = (auth.uid())::text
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
