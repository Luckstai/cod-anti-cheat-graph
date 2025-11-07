import { AlertCircle, Ban, MapPin, Monitor } from "lucide-react";
import MetricCard from "@/components/Dashboard/MetricCard";
import TrendChart from "@/components/Dashboard/TrendChart";
import HeatmapCard from "@/components/Dashboard/HeatmapCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dashboardMetrics, suspectsTimeline, regionHeatmap, topQueries } from "@/data/mockData";

const Dashboard = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Visão geral do sistema anti-cheat</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Suspeitos Ativos"
          value={dashboardMetrics.activeSuspects}
          icon={AlertCircle}
          trend={12.5}
        />
        <MetricCard
          title="Total de Bans"
          value={dashboardMetrics.totalBans}
          icon={Ban}
          trend={8.2}
        />
        <MetricCard
          title="Variação de Localização"
          value={`${dashboardMetrics.locationVariation}%`}
          icon={MapPin}
          trend={-3.1}
        />
        <MetricCard
          title="Plataforma Mais Usada"
          value={dashboardMetrics.topPlatform}
          icon={Monitor}
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <TrendChart
          data={suspectsTimeline}
          title="Suspeitos por Dia (Últimas 2 Semanas)"
        />
        <HeatmapCard
          data={regionHeatmap}
          title="Concentração por Região"
        />
      </div>

      {/* Top Queries */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Top 5 Queries Executadas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {topQueries.map((query, index) => (
              <div
                key={query.id}
                className="flex items-center justify-between rounded-lg bg-muted/50 p-4 transition-all hover:bg-muted"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-sm font-bold text-primary">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-medium text-foreground">{query.name}</p>
                    <p className="text-sm text-muted-foreground">{query.executions} execuções</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-foreground">{query.avgTime}</p>
                  <p className="text-xs text-muted-foreground">tempo médio</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
