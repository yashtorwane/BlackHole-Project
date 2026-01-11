-- Add AI-generated tags column to files table
ALTER TABLE public.files ADD COLUMN ai_tags text[] DEFAULT '{}';

-- Add index for faster tag searches
CREATE INDEX idx_files_ai_tags ON public.files USING GIN(ai_tags);