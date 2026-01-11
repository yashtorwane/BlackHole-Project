import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { useToast } from "@/hooks/use-toast";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { FileUploader } from "@/components/dashboard/FileUploader";
import { FileList } from "@/components/dashboard/FileList";
import { AISearchBar } from "@/components/dashboard/AISearchBar";
import { Loader2, FileText, Image, Video, Filter } from "lucide-react";

export interface FileRecord {
  id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  created_at: string;
  is_linked: boolean;
  ai_tags?: string[];
  shard_paths?: string[];
}

const Dashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [filteredFiles, setFilteredFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session) {
        navigate("/auth");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        setUser(session.user);
        fetchFiles();
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const fetchFiles = async () => {
    try {
      const { data, error } = await supabase
        .from("files")
        .select("id, file_name, file_type, file_size, created_at, is_linked, ai_tags, shard_paths")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setFiles(data || []);
      setFilteredFiles(data || []);
    } catch (error: any) {
      toast({
        title: "Error fetching files",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileUploaded = () => {
    fetchFiles();
  };

  const handleSearchResults = useCallback((results: FileRecord[]) => {
    setFilteredFiles(results);
  }, []);

  const handleClearSearch = useCallback(() => {
    setFilteredFiles(files);
  }, [files]);

  const handleDeleteFile = async (fileId: string) => {
    try {
      const { error } = await supabase.from("files").delete().eq("id", fileId);
      if (error) throw error;
      toast({
        title: "File deleted",
        description: "The file has been removed from your storage.",
      });
      fetchFiles();
    } catch (error: any) {
      toast({
        title: "Error deleting file",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const filterChips = [
    { id: "all", label: "All Files", icon: null },
    { id: "documents", label: "Documents", icon: FileText },
    { id: "images", label: "Images", icon: Image },
    { id: "videos", label: "Videos", icon: Video },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-background">
      <DashboardSidebar files={files} />
      
      <main className="flex-1 flex flex-col relative h-full overflow-hidden">
        <DashboardHeader user={user} />
        
        {/* Search and Filters */}
        <div className="flex-none px-8 py-6 flex flex-col gap-6 bg-background/80 backdrop-blur-xl border-b border-border">
          <AISearchBar
            files={files}
            onSearchResults={handleSearchResults}
            onClearSearch={handleClearSearch}
          />
          
          {/* Filter Chips */}
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
            {filterChips.map((chip) => (
              <button
                key={chip.id}
                onClick={() => setActiveFilter(chip.id)}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                  activeFilter === chip.id
                    ? "bg-foreground text-background"
                    : "bg-card border border-border hover:border-primary/30 text-muted-foreground hover:text-foreground"
                }`}
              >
                {chip.icon && <chip.icon className="w-4 h-4" />}
                {chip.label}
              </button>
            ))}
            <button className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-card border border-border hover:border-primary/30 text-muted-foreground hover:text-foreground text-sm font-medium transition-all ml-auto">
              <Filter className="w-4 h-4" />
              Filter
            </button>
          </div>
        </div>

        {/* Main Grid Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <FileList files={filteredFiles} onDeleteFile={handleDeleteFile} />
          
          {/* Dropzone */}
          <div className="mt-12 mb-20">
            <FileUploader onFileUploaded={handleFileUploaded} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;