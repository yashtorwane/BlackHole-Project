import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { CloudUpload, CheckCircle2, Copy, Loader2, Sparkles, Plus } from "lucide-react";

interface FileUploaderProps {
  onFileUploaded: () => void;
}

export const FileUploader = ({ onFileUploaded }: FileUploaderProps) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const { toast } = useToast();

  const computeSHA256 = async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  const splitFileIntoShards = (file: File, numShards: number = 4): Blob[] => {
    const chunkSize = Math.ceil(file.size / numShards);
    const shards: Blob[] = [];
    for (let i = 0; i < numShards; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      shards.push(file.slice(start, end));
    }
    return shards;
  };

  const generateAITags = async (file: File): Promise<string[]> => {
    try {
      const { data, error } = await supabase.functions.invoke("generate-ai-tags", {
        body: {
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
        },
      });

      if (error) {
        console.error("AI tags error:", error);
        return ["file", "upload"];
      }

      return data?.tags || ["file", "upload"];
    } catch (err) {
      console.error("Failed to generate AI tags:", err);
      return ["file", "upload"];
    }
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    setProgress(0);
    setStatusMessage("Computing file hash...");

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const hash = await computeSHA256(file);
      setProgress(15);
      setStatusMessage("Checking for duplicates...");

      const { data: existingFile } = await supabase
        .from("files")
        .select("id, file_name, ai_tags")
        .eq("sha256_hash", hash)
        .maybeSingle();

      setStatusMessage("🤖 Generating AI metadata...");
      setProgress(25);
      const aiTags = await generateAITags(file);
      setProgress(35);

      if (existingFile) {
        setStatusMessage("Duplicate found! Linking to existing file...");
        
        const { error: linkError } = await supabase.from("files").insert({
          user_id: user.id,
          file_name: file.name,
          file_type: file.type || "application/octet-stream",
          file_size: file.size,
          sha256_hash: hash,
          shard_paths: [],
          is_linked: true,
          original_file_id: existingFile.id,
          ai_tags: aiTags,
        });

        if (linkError) throw linkError;

        setProgress(100);
        setStatusMessage("File linked successfully!");
        toast({
          title: "Duplicate detected!",
          description: `"${file.name}" is linked to existing file. No storage used.`,
        });
        
        setTimeout(() => {
          onFileUploaded();
          setUploading(false);
          setProgress(0);
          setStatusMessage("");
        }, 1500);
        return;
      }

      setStatusMessage("Splitting file into shards...");
      setProgress(40);
      const shards = splitFileIntoShards(file, 4);
      const shardPaths: string[] = [];

      for (let i = 0; i < shards.length; i++) {
        setStatusMessage(`Uploading shard ${i + 1} of ${shards.length}...`);
        const shardPath = `${user.id}/${hash}/shard_${i}`;
        
        const { error: uploadError } = await supabase.storage
          .from("file-shards")
          .upload(shardPath, shards[i], { upsert: true });

        if (uploadError) throw uploadError;
        shardPaths.push(shardPath);
        setProgress(40 + ((i + 1) / shards.length) * 40);
      }

      setStatusMessage("Saving file metadata...");
      setProgress(85);

      const { error: insertError } = await supabase.from("files").insert({
        user_id: user.id,
        file_name: file.name,
        file_type: file.type || "application/octet-stream",
        file_size: file.size,
        sha256_hash: hash,
        shard_paths: shardPaths,
        is_linked: false,
        ai_tags: aiTags,
      });

      if (insertError) throw insertError;

      setProgress(100);
      setStatusMessage("Upload complete!");
      toast({
        title: "File uploaded successfully",
        description: `"${file.name}" has been split into ${shards.length} shards and stored.`,
      });

      setTimeout(() => {
        onFileUploaded();
        setUploading(false);
        setProgress(0);
        setStatusMessage("");
      }, 1500);
    } catch (error: any) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
      setUploading(false);
      setProgress(0);
      setStatusMessage("");
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUpload(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleUpload(e.target.files[0]);
    }
  };

  if (uploading) {
    return (
      <div className="border-2 border-primary/30 rounded-2xl p-8 bg-card">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl primary-gradient flex items-center justify-center glow-primary">
            {progress === 100 ? (
              <CheckCircle2 className="w-8 h-8 text-primary-foreground animate-scale-in" />
            ) : statusMessage.includes("Duplicate") ? (
              <Copy className="w-8 h-8 text-primary-foreground" />
            ) : statusMessage.includes("AI") ? (
              <Sparkles className="w-8 h-8 text-primary-foreground animate-pulse" />
            ) : (
              <Loader2 className="w-8 h-8 text-primary-foreground animate-spin" />
            )}
          </div>
          <div className="w-full max-w-xs space-y-2">
            <Progress value={progress} className="h-2" />
            <p className="text-sm text-muted-foreground text-center">{statusMessage}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={`relative border-2 border-dashed rounded-2xl h-32 flex flex-col items-center justify-center text-center gap-2 group transition-all ${
        dragActive
          ? "border-primary bg-primary/5"
          : "border-border hover:border-primary/50"
      }`}
    >
      <input
        type="file"
        onChange={handleFileSelect}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <CloudUpload className="w-8 h-8 text-muted-foreground group-hover:text-primary group-hover:scale-110 transition-all" />
      <p className="text-muted-foreground text-sm">Drag and drop files here to encrypt and upload</p>
    </div>
  );
};

// Floating upload button component
export const FloatingUploadButton = ({ onFileSelect }: { onFileSelect: (file: File) => void }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <label className="fixed bottom-8 right-8 h-14 pl-6 pr-8 primary-gradient text-primary-foreground rounded-full glow-primary flex items-center gap-3 transition-all hover:-translate-y-1 active:translate-y-0 z-30 cursor-pointer group">
      <input type="file" onChange={handleChange} className="hidden" />
      <Plus className="w-6 h-6 group-hover:rotate-180 transition-transform duration-500" />
      <span className="font-bold text-base tracking-wide">Secure Upload</span>
    </label>
  );
};