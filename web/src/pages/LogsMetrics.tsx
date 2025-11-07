import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { logEntries } from "@/data/mockData";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const LogsMetrics = () => {
  const eventsByType = [
    { type: "Normal", count: 12450 },
    { type: "Suspeitos", count: 4320 },
    { type: "Bans", count: 389 },
    { type: "Falsos Positivos", count: 156 },
  ];

  const performanceMetrics = [
    { label: "Tempo Médio de Seed", value: "2.5 min" },
    { label: "Volume Total do Grafo", value: "50k nós, 125k rels" },
    { label: "Latência de Query", value: "125ms avg" },
    { label: "Taxa de Processamento", value: "1500 eventos/s" },
  ];

  const getLevelColor = (level: string) => {
    switch (level) {
      case "error":
        return "destructive";
      case "warning":
        return "secondary";
      default:
        return "default";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Logs & Métricas</h1>
        <p className="text-muted-foreground mt-1">Monitoramento de operações e performance</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Console Logs */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Console de Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 rounded-lg bg-muted/50 p-4 font-mono text-xs max-h-[300px] overflow-y-auto">
              {logEntries.map((log, index) => (
                <div key={index} className="flex items-start gap-3">
                  <span className="text-muted-foreground whitespace-nowrap">{log.timestamp}</span>
                  <Badge variant={getLevelColor(log.level)} className="text-xs">
                    {log.level.toUpperCase()}
                  </Badge>
                  <span className="text-foreground">{log.message}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Event Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Eventos por Tipo</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={eventsByType}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="type" stroke="hsl(var(--muted-foreground))" style={{ fontSize: '12px' }} />
                <YAxis stroke="hsl(var(--muted-foreground))" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Performance Stats */}
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas de Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {performanceMetrics.map((metric) => (
                <div key={metric.label} className="rounded-lg bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                  <p className="text-2xl font-bold text-foreground mt-1">{metric.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LogsMetrics;
