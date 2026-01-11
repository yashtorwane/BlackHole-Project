import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { FileRecord } from "@/pages/Dashboard";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  FileText,
  Image,
  Video,
  Music,
  Archive,
  File,
  Lock,
  Cloud,
  MoreVertical,
  Eye,
  Download,
  Trash2,
  Loader2,
  Folder,
  Code,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface FileListProps {
  files: FileRecord[];
  onDeleteFile: (fileId: string) => void;
}

interface ExtendedFileRecord extends FileRecord {
  shard_paths?: string[];
}

const getFileIcon = (fileType: string) => {
  const type = fileType.toLowerCase();
  if (type.includes("pdf")) return { icon: FileText, color: "text-red-400", bg: "bg-red-500/10" };
  if (type.includes("doc") || type.includes("txt") || type.includes("text")) return { icon: FileText, color: "text-blue-400", bg: "bg-blue-500/10" };
  if (type.includes("image") || type.includes("png") || type.includes("jpg") || type.includes("jpeg") || type.includes("gif")) return { icon: Image, color: "text-purple-400", bg: "bg-purple-500/10" };
  if (type.includes("video") || type.includes("mp4") || type.includes("mov") || type.includes("avi")) return { icon: Video, color: "text-pink-400", bg: "bg-pink-500/10" };
  if (type.includes("audio") || type.includes("mp3") || type.includes("wav")) return { icon: Music, color: "text-green-400", bg: "bg-green-500/10" };
  if (type.includes("zip") || type.includes("rar") || type.includes("tar") || type.includes("gz")) return { icon: Archive, color: "text-yellow-400", bg: "bg-yellow-500/10" };
  if (type.includes("javascript") || type.includes("json") || type.includes("html") || type.includes("css") || type.includes("code")) return { icon: Code, color: "text-yellow-400", bg: "bg-yellow-500/10" };
  return { icon: File, color: "text-muted-foreground", bg: "bg-muted" };
};

const formatBytes = (bytes: number) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const getFileExtension = (fileName: string): string => {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : 'FILE';
};

export const FileList = ({ files, onDeleteFile }: FileListProps) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const { toast } = useToast();

  const reconstructAndDownload = async (file: ExtendedFileRecord) => {
    if (!file.shard_paths || file.shard_paths.length === 0) {
      toast({
        title: "Download error",
        description: "No shards found for this file.",
        variant: "destructive",
      });
      return;
    }

    setDownloadingId(file.id);

    try {
      const sortedPaths = [...file.shard_paths].sort((a, b) => {
        const numA = parseInt(a.match(/shard_(\d+)/)?.[1] || "0");
        const numB = parseInt(b.match(/shard_(\d+)/)?.[1] || "0");
        return numA - numB;
      });

      const shardPromises = sortedPaths.map(async (path) => {
        const { data, error } = await supabase.storage
          .from("file-shards")
          .download(path);

        if (error) {
          throw new Error(`Failed to download shard: ${path}`);
        }
        return data;
      });

      const shards = await Promise.all(shardPromises);
      const combinedBlob = new Blob(shards, { type: file.file_type });

      const url = URL.createObjectURL(combinedBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.file_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Download complete",
        description: `${file.file_name} has been downloaded.`,
      });
    } catch (error: any) {
      console.error("Download error:", error);
      toast({
        title: "Download failed",
        description: error.message || "Failed to reconstruct file from shards.",
        variant: "destructive",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  if (files.length === 0) {
    return (
      <div className="border-2 border-dashed border-border rounded-2xl h-32 flex flex-col items-center justify-center text-center gap-2 group hover:border-primary/50 transition-colors">
        <Folder className="w-8 h-8 text-muted-foreground group-hover:text-primary group-hover:scale-110 transition-all" />
        <p className="text-muted-foreground text-sm">No files in your vault yet</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
      {files.map((file, index) => {
        const { icon: Icon, color, bg } = getFileIcon(file.file_type);
        const isDownloading = downloadingId === file.id;
        const extension = getFileExtension(file.file_name);
        const isImage = file.file_type.toLowerCase().includes("image");
        const isVideo = file.file_type.toLowerCase().includes("video");

        if (isImage || isVideo) {
          // Image/Video card with preview area
          return (
            <div
              key={file.id}
              className="group relative bg-card hover:bg-surface-hover rounded-xl overflow-hidden border border-border hover:border-primary/50 transition-all cursor-pointer flex flex-col animate-fade-in"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              {/* Preview area */}
              <div className="relative h-40 bg-surface w-full overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10" />
                <div className="absolute inset-0 flex items-center justify-center bg-background/20">
                  <Eye className="w-10 h-10 text-foreground/50 drop-shadow-lg" />
                </div>
                <div className="absolute top-3 right-3 bg-background/60 backdrop-blur px-2 py-1 rounded text-[10px] text-foreground font-mono">
                  {extension}
                </div>
              </div>
              
              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-foreground font-medium text-base truncate flex-1">{file.file_name}</h3>
                  <DropdownMenu>
                    <DropdownMenuTrigger className="text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                      <MoreVertical className="w-4 h-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => reconstructAndDownload(file as ExtendedFileRecord)} disabled={isDownloading}>
                        {isDownloading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                        Download
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onDeleteFile(file.id)} className="text-destructive">
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                
                <div className="flex justify-between items-end mt-auto pt-4">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground text-xs">{formatBytes(file.file_size)}</span>
                    <span className="text-muted-foreground/50 text-[10px] mt-0.5">
                      {formatDistanceToNow(new Date(file.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <Cloud className="w-4 h-4 text-primary" />
                </div>
              </div>
            </div>
          );
        }

        // Standard file card
        return (
          <div
            key={file.id}
            className="group relative bg-card hover:bg-surface-hover rounded-xl p-4 border border-border hover:border-primary/50 transition-all cursor-pointer animate-fade-in"
            style={{ animationDelay: `${index * 0.05}s` }}
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 ${bg} rounded-lg ${color}`}>
                <Icon className="w-7 h-7" />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger className="text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                  <MoreVertical className="w-4 h-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => reconstructAndDownload(file as ExtendedFileRecord)} disabled={isDownloading}>
                    {isDownloading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                    Download
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDeleteFile(file.id)} className="text-destructive">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            
            <h3 className="text-foreground font-medium text-lg truncate">{file.file_name}</h3>
            <p className="text-muted-foreground text-sm mt-1">{formatBytes(file.file_size)}</p>
            
            {file.ai_tags && file.ai_tags.length > 0 && (
              <div className="flex items-center gap-1 mt-3 flex-wrap">
                {file.ai_tags.slice(0, 3).map((tag, i) => (
                  <Badge key={i} variant="outline" className="text-[10px] px-1.5 py-0">
                    {tag}
                  </Badge>
                ))}
                {file.ai_tags.length > 3 && (
                  <span className="text-[10px] text-muted-foreground">+{file.ai_tags.length - 3}</span>
                )}
              </div>
            )}
            
            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-green-500" />
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
                  {file.is_linked ? "Linked" : "Encrypted"}
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground/50">
                {formatDistanceToNow(new Date(file.created_at), { addSuffix: true })}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};