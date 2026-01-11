import { Lock, MessageCircle, Search, Skull, Settings, Zap, Infinity } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { FileRecord } from "@/pages/Dashboard";

interface DashboardSidebarProps {
  files: FileRecord[];
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

export const DashboardSidebar = ({ files }: DashboardSidebarProps) => {
  const totalSize = files.reduce((acc, file) => acc + file.file_size, 0);
  const maxStorage = 100 * 1024 * 1024 * 1024; // 100GB
  const usagePercent = Math.min((totalSize / maxStorage) * 100, 100);

  const navItems = [
    { icon: Lock, label: "Vault", active: true },
    { icon: MessageCircle, label: "Chat with Vault", active: false },
    { icon: Search, label: "Semantic Search", active: false },
    { icon: Skull, label: "Dead Man's Switch", active: false },
    { icon: Settings, label: "Settings", active: false },
  ];

  return (
    <aside className="w-72 bg-surface border-r border-border flex flex-col justify-between shrink-0 z-20">
      <div className="flex flex-col h-full p-6">
        {/* Header/Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-primary/20 aspect-square rounded-full size-10 flex items-center justify-center border border-primary/30">
            <Infinity className="w-6 h-6 text-primary" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-foreground text-xl font-bold leading-none tracking-tight">BlackHole</h1>
            <p className="text-muted-foreground text-xs font-normal mt-1 tracking-wider uppercase"></p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-2 flex-1">
          {navItems.map((item) => (
            <a
              key={item.label}
              href="#"
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all group ${
                item.active
                  ? "bg-primary/10 border-l-4 border-primary text-foreground"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground border-l-4 border-transparent"
              }`}
            >
              <item.icon className={`w-5 h-5 ${item.active ? "text-primary" : "group-hover:text-foreground"}`} />
              <p className="text-sm font-medium">{item.label}</p>
            </a>
          ))}
        </nav>

        {/* Storage Widget */}
        <div className="mt-auto pt-6 border-t border-border">
          <div className="flex flex-col gap-3">
            <div className="flex gap-6 justify-between items-end">
              <p className="text-foreground text-sm font-medium">Storage Used</p>
              <p className="text-primary text-xs font-bold">{usagePercent.toFixed(0)}%</p>
            </div>
            <div className="relative w-full h-2 rounded-full bg-secondary">
              <div 
                className="absolute top-0 left-0 h-full rounded-full primary-gradient"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
            <p className="text-muted-foreground text-xs">
              {formatBytes(totalSize)} / 100GB Encrypted
            </p>
            <Button 
              variant="secondary" 
              className="mt-2 w-full flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider"
            >
              <Zap className="w-4 h-4" />
              Upgrade Plan
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
};