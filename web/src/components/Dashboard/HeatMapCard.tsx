import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface HeatmapData {
  region: string;
  intensity: number;
}

interface HeatmapCardProps {
  data: HeatmapData[];
  title: string;
}

const HeatmapCard = ({ data, title }: HeatmapCardProps) => {
  const getIntensityColor = (intensity: number) => {
    if (intensity >= 80) return "bg-destructive/80";
    if (intensity >= 60) return "bg-secondary/60";
    if (intensity >= 40) return "bg-primary/40";
    return "bg-muted";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {data.map((item) => (
            <div
              key={item.region}
              className={cn(
                "rounded-lg p-4 transition-all hover:scale-105",
                getIntensityColor(item.intensity)
              )}
            >
              <p className="text-sm font-medium text-foreground">{item.region}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{item.intensity}%</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default HeatmapCard;
