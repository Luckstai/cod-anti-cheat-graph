import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Play, Pause, SkipForward } from "lucide-react";
import { toast } from "sonner";
import { simulationEvents } from "@/data/mockData";
import { Badge } from "@/components/ui/badge";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from "recharts";

const RealtimeSimulation = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [intensity, setIntensity] = useState([50]);
  const [currentPhase, setCurrentPhase] = useState(0);

  const phases = ["Pré-Partida", "In-Match", "Pós-Partida"];

  const eventDistribution = [
    { name: "Normal", value: 65, color: "hsl(var(--primary))" },
    { name: "Suspeitos", value: 35, color: "hsl(var(--secondary))" },
  ];

  const handleToggleSimulation = () => {
    setIsRunning(!isRunning);
    toast.success(isRunning ? "Simulação pausada" : "Simulação iniciada");
  };

  const handleNextPhase = () => {
    const next = (currentPhase + 1) % phases.length;
    setCurrentPhase(next);
    toast.info(`Avançando para: ${phases[next]}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Simulação Tempo Real</h1>
        <p className="text-muted-foreground mt-1">Orquestre cenários de jogo e detecção em tempo real</p>
      </div>

      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Controles de Simulação</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Phase Stepper */}
          <div>
            <Label className="mb-3 block">Fase Atual</Label>
            <div className="flex items-center gap-2">
              {phases.map((phase, index) => (
                <div key={phase} className="flex items-center gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                      index === currentPhase
                        ? "bg-primary text-primary-foreground neon-border"
                        : index < currentPhase
                        ? "bg-primary/50 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {index + 1}
                  </div>
                  <span className={`text-sm ${index === currentPhase ? "font-bold text-primary" : "text-muted-foreground"}`}>
                    {phase}
                  </span>
                  {index < phases.length - 1 && (
                    <div className={`h-px w-12 ${index < currentPhase ? "bg-primary" : "bg-border"}`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Intensity Control */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Intensidade de Cheat</Label>
              <span className="text-sm font-medium text-secondary">{intensity[0]}%</span>
            </div>
            <Slider
              value={intensity}
              onValueChange={setIntensity}
              min={0}
              max={100}
              step={5}
              className="w-full"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleToggleSimulation}
              className="gap-2"
              variant={isRunning ? "destructive" : "default"}
            >
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isRunning ? "Pausar" : "Iniciar"}
            </Button>
            <Button variant="outline" className="gap-2" onClick={handleNextPhase}>
              <SkipForward className="h-4 w-4" />
              Próxima Fase
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Event Feed */}
        <Card>
          <CardHeader>
            <CardTitle>Feed de Eventos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {simulationEvents.map((event, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 rounded-lg bg-muted/50 p-3 transition-all hover:bg-muted"
                >
                  <Badge variant={event.type === "suspicious" ? "destructive" : "secondary"} className="mt-0.5">
                    {event.type === "suspicious" ? "SUSPEITO" : "NORMAL"}
                  </Badge>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{event.player}</p>
                    <p className="text-xs text-muted-foreground">{event.action}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{event.timestamp}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Event Distribution Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição de Eventos</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={eventDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}%`}
                >
                  {eventDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RealtimeSimulation;
