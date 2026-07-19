INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'objective-artifacts',
  'objective-artifacts',
  false,
  10485760,
  ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/markdown',
    'application/json'
  ]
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
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "Users can update their own objective artifacts" ON storage.objects;
CREATE POLICY "Users can update their own objective artifacts"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'objective-artifacts'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
)
WITH CHECK (
  bucket_id = 'objective-artifacts'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "Users can delete their own objective artifacts" ON storage.objects;
CREATE POLICY "Users can delete their own objective artifacts"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'objective-artifacts'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);
