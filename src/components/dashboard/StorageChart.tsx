import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { FileRecord } from "@/pages/Dashboard";
import { HardDrive, FileText, Image, Video, Music, Archive } from "lucide-react";

interface StorageChartProps {
  files: FileRecord[];
}

const COLORS = [
  "hsl(205, 90%, 50%)",
  "hsl(195, 85%, 45%)",
  "hsl(152, 70%, 45%)",
  "hsl(45, 90%, 50%)",
  "hsl(280, 70%, 55%)",
  "hsl(0, 70%, 55%)",
];

const getCategoryIcon = (category: string) => {
  switch (category) {
    case "Documents":
      return FileText;
    case "Images":
      return Image;
    case "Videos":
      return Video;
    case "Audio":
      return Music;
    case "Archives":
      return Archive;
    default:
      return HardDrive;
  }
};

const categorizeFile = (fileType: string): string => {
  const type = fileType.toLowerCase();
  if (type.includes("pdf") || type.includes("doc") || type.includes("txt") || type.includes("text")) {
    return "Documents";
  }
  if (type.includes("image") || type.includes("png") || type.includes("jpg") || type.includes("jpeg") || type.includes("gif")) {
    return "Images";
  }
  if (type.includes("video") || type.includes("mp4") || type.includes("mov") || type.includes("avi")) {
    return "Videos";
  }
  if (type.includes("audio") || type.includes("mp3") || type.includes("wav")) {
    return "Audio";
  }
  if (type.includes("zip") || type.includes("rar") || type.includes("tar") || type.includes("gz")) {
    return "Archives";
  }
  return "Other";
};

const formatBytes = (bytes: number) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

export const StorageChart = ({ files }: StorageChartProps) => {
  const categoryData = files.reduce((acc, file) => {
    const category = categorizeFile(file.file_type);
    acc[category] = (acc[category] || 0) + file.file_size;
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.entries(categoryData)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const totalSize = files.reduce((acc, file) => acc + file.file_size, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium">{payload[0].name}</p>
          <p className="text-muted-foreground text-sm">{formatBytes(payload[0].value)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className="glass-card h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-primary" />
          Storage Usage
        </CardTitle>
      </CardHeader>
      <CardContent>
        {files.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
            No files uploaded yet
          </div>
        ) : (
          <>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 space-y-2">
              {chartData.map((item, index) => {
                const Icon = getCategoryIcon(item.name);
                return (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <Icon className="w-4 h-4 text-muted-foreground" />
                      <span>{item.name}</span>
                    </div>
                    <span className="text-muted-foreground">{formatBytes(item.value)}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-border">
              <div className="flex justify-between items-center">
                <span className="font-medium">Total</span>
                <span className="text-primary font-semibold">{formatBytes(totalSize)}</span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
