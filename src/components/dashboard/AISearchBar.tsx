import { useState, useEffect, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Brain, X } from "lucide-react";
import { FileRecord } from "@/pages/Dashboard";

interface AISearchBarProps {
  files: FileRecord[];
  onSearchResults: (results: FileRecord[]) => void;
  onClearSearch: () => void;
}

// Simple fuzzy match function
const fuzzyMatch = (target: string, query: string): boolean => {
  if (!query.trim()) return true;
  
  const targetLower = target.toLowerCase();
  const queryLower = query.toLowerCase();
  const queryTerms = queryLower.split(/\s+/).filter(t => t.length > 0);
  
  return queryTerms.every(term => {
    if (targetLower.includes(term)) return true;
    
    const words = targetLower.split(/[\s_\-\.]+/);
    return words.some(word => {
      if (word.includes(term) || term.includes(word)) return true;
      const maxDistance = term.length <= 3 ? 1 : term.length <= 6 ? 2 : 3;
      return levenshteinDistance(word, term) <= maxDistance;
    });
  });
};

const levenshteinDistance = (a: string, b: string): number => {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
};

const parseDateFilter = (query: string): { startDate?: Date; endDate?: Date } => {
  const now = new Date();
  const queryLower = query.toLowerCase();
  
  if (queryLower.includes("today")) {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { startDate: start, endDate: now };
  }
  
  if (queryLower.includes("yesterday")) {
    const start = new Date(now);
    start.setDate(start.getDate() - 1);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);
    return { startDate: start, endDate: end };
  }
  
  if (queryLower.includes("last week") || queryLower.includes("past week")) {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    return { startDate: start, endDate: now };
  }
  
  if (queryLower.includes("this week")) {
    const start = new Date(now);
    start.setDate(start.getDate() - start.getDay());
    start.setHours(0, 0, 0, 0);
    return { startDate: start, endDate: now };
  }
  
  if (queryLower.includes("last month") || queryLower.includes("past month")) {
    const start = new Date(now);
    start.setMonth(start.getMonth() - 1);
    return { startDate: start, endDate: now };
  }
  
  if (queryLower.includes("this month")) {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate: start, endDate: now };
  }
  
  return {};
};

const parseTypeFilter = (query: string): string[] => {
  const queryLower = query.toLowerCase();
  const types: string[] = [];
  
  const typeMap: Record<string, string[]> = {
    pdf: ["application/pdf"],
    document: ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"],
    image: ["image/"],
    photo: ["image/"],
    picture: ["image/"],
    video: ["video/"],
    audio: ["audio/"],
    music: ["audio/"],
    song: ["audio/"],
    spreadsheet: ["application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    excel: ["application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    archive: ["application/zip", "application/x-rar", "application/x-7z-compressed"],
    zip: ["application/zip"],
    code: ["text/javascript", "application/json", "text/html", "text/css", "text/typescript"],
  };
  
  Object.entries(typeMap).forEach(([keyword, mimeTypes]) => {
    if (queryLower.includes(keyword)) {
      types.push(...mimeTypes);
    }
  });
  
  return types;
};

export const AISearchBar = ({ files, onSearchResults, onClearSearch }: AISearchBarProps) => {
  const [query, setQuery] = useState("");
  const [matchCount, setMatchCount] = useState<number | null>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const filterFiles = useCallback((searchQuery: string) => {
    if (!searchQuery.trim()) {
      setMatchCount(null);
      onClearSearch();
      return;
    }

    const dateFilter = parseDateFilter(searchQuery);
    const typeFilters = parseTypeFilter(searchQuery);
    
    let textQuery = searchQuery
      .replace(/\b(today|yesterday|last week|past week|this week|last month|past month|this month)\b/gi, "")
      .replace(/\b(pdf|document|image|photo|picture|video|audio|music|song|spreadsheet|excel|archive|zip|code)\b/gi, "")
      .replace(/\b(from|the|my|find|show|get)\b/gi, "")
      .trim();

    const results = files.filter(file => {
      if (dateFilter.startDate || dateFilter.endDate) {
        const fileDate = new Date(file.created_at);
        if (dateFilter.startDate && fileDate < dateFilter.startDate) return false;
        if (dateFilter.endDate && fileDate > dateFilter.endDate) return false;
      }

      if (typeFilters.length > 0) {
        const matchesType = typeFilters.some(type => 
          file.file_type.toLowerCase().includes(type.toLowerCase()) ||
          type.toLowerCase().includes(file.file_type.split('/')[0].toLowerCase())
        );
        if (!matchesType) return false;
      }

      if (textQuery) {
        const fileName = file.file_name;
        const tags = (file.ai_tags || []).join(" ");
        const searchableText = `${fileName} ${tags}`;
        
        if (!fuzzyMatch(searchableText, textQuery)) {
          return false;
        }
      }

      return true;
    });

    setMatchCount(results.length);
    onSearchResults(results);
  }, [files, onSearchResults, onClearSearch]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      filterFiles(query);
    }, 200);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, files]);

  const handleClear = () => {
    setQuery("");
    setMatchCount(null);
    onClearSearch();
  };

  return (
    <div className="w-full max-w-4xl mx-auto relative group/search">
      {/* Glow effect */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 to-accent/50 rounded-xl blur opacity-20 group-focus-within/search:opacity-75 transition duration-500" />
      
      {/* Search bar container */}
      <div className="relative flex items-center bg-card rounded-xl border border-border shadow-2xl overflow-hidden h-14">
        <div className="pl-5 pr-3 text-primary flex items-center justify-center">
          <Brain className="w-6 h-6 animate-pulse-slow" />
        </div>
        
        <Input
          placeholder='Semantic Search: e.g., "Wedding photos on the beach"'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-foreground placeholder:text-muted-foreground text-lg font-light h-full"
        />
        
        <div className="pr-5 flex items-center gap-3">
          {query && (
            <button
              onClick={handleClear}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
          
          {matchCount !== null && (
            <Badge variant="secondary" className="px-2 py-1">
              {matchCount} {matchCount === 1 ? "file" : "files"}
            </Badge>
          )}
          
          <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded bg-secondary border border-border">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Local AI Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};