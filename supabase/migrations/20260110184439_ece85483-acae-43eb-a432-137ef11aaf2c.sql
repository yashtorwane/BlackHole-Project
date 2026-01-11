-- Create files table for storing file metadata with deduplication support
CREATE TABLE public.files (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  sha256_hash TEXT NOT NULL,
  shard_paths TEXT[] NOT NULL DEFAULT '{}',
  is_linked BOOLEAN NOT NULL DEFAULT false,
  original_file_id UUID REFERENCES public.files(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index on hash for deduplication lookups
CREATE INDEX idx_files_sha256_hash ON public.files(sha256_hash);
CREATE INDEX idx_files_user_id ON public.files(user_id);

-- Enable Row Level Security
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

-- Users can view their own files
CREATE POLICY "Users can view their own files"
ON public.files
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own files
CREATE POLICY "Users can create their own files"
ON public.files
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own files
CREATE POLICY "Users can update their own files"
ON public.files
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own files
CREATE POLICY "Users can delete their own files"
ON public.files
FOR DELETE
USING (auth.uid() = user_id);

-- Create storage bucket for file shards
INSERT INTO storage.buckets (id, name, public)
VALUES ('file-shards', 'file-shards', false);

-- Storage policies for file shards
CREATE POLICY "Users can upload their own shards"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'file-shards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own shards"
ON storage.objects
FOR SELECT
USING (bucket_id = 'file-shards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own shards"
ON storage.objects
FOR DELETE
USING (bucket_id = 'file-shards' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for automatic timestamp updates
CREATE TRIGGER update_files_updated_at
BEFORE UPDATE ON public.files
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();