-- Add RLS policies for file-shards bucket to allow authenticated users to read
CREATE POLICY "Authenticated users can read their own shards"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'file-shards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Authenticated users can upload their own shards"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'file-shards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Authenticated users can delete their own shards"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'file-shards' AND auth.uid()::text = (storage.foldername(name))[1]);