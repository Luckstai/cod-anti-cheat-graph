import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { HelpCircle, Eye, Play } from "lucide-react";
import { toast } from "sonner";

const HistoricalConfig = () => {
  const [config, setConfig] = useState({
    totalPlayers: 50000,
    suspectPercentage: 15,
    dailyBanRate: 5,
    regions: "all",
    platformDistribution: "balanced",
  });

  const handleGeneratePreview = () => {
    toast.info("Prévia gerada", { description: "Visualize o JSON no painel lateral" });
  };

  const handleApplySeed = () => {
    toast.success("Seed aplicado", { description: "Gerando dados históricos no Neo4j..." });
  };

  const configJson = JSON.stringify(config, null, 2);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Configuração Histórica</h1>
        <p className="text-muted-foreground mt-1">Defina parâmetros para geração de dados sintéticos</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Parâmetros de Geração</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="volume" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="volume">Volume</TabsTrigger>
                  <TabsTrigger value="distribution">Distribuição</TabsTrigger>
                  <TabsTrigger value="rules">Regras de Suspeita</TabsTrigger>
                </TabsList>

                <TabsContent value="volume" className="space-y-6 pt-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="flex items-center gap-2">
                        Total de Jogadores
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <HelpCircle className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Número total de jogadores no dataset histórico</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </Label>
                      <span className="text-sm font-medium text-primary">{config.totalPlayers.toLocaleString()}</span>
                    </div>
                    <Slider
                      value={[config.totalPlayers]}
                      onValueChange={([value]) => setConfig({ ...config, totalPlayers: value })}
                      min={10000}
                      max={100000}
                      step={5000}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="flex items-center gap-2">
                        % de Jogadores Suspeitos
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <HelpCircle className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Percentual de jogadores com comportamento suspeito</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </Label>
                      <span className="text-sm font-medium text-secondary">{config.suspectPercentage}%</span>
                    </div>
                    <Slider
                      value={[config.suspectPercentage]}
                      onValueChange={([value]) => setConfig({ ...config, suspectPercentage: value })}
                      min={0}
                      max={50}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="ban-rate">Taxa de Ban por Dia (%)</Label>
                    <Input
                      id="ban-rate"
                      type="number"
                      value={config.dailyBanRate}
                      onChange={(e) => setConfig({ ...config, dailyBanRate: Number(e.target.value) })}
                      min={0}
                      max={100}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="distribution" className="space-y-6 pt-6">
                  <div className="space-y-3">
                    <Label htmlFor="regions">Regiões Geográficas</Label>
                    <Select
                      value={config.regions}
                      onValueChange={(value) => setConfig({ ...config, regions: value })}
                    >
                      <SelectTrigger id="regions">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as Regiões</SelectItem>
                        <SelectItem value="na">América do Norte</SelectItem>
                        <SelectItem value="eu">Europa</SelectItem>
                        <SelectItem value="asia">Ásia-Pacífico</SelectItem>
                        <SelectItem value="sa">América do Sul</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="platform">Distribuição de Plataformas</Label>
                    <Select
                      value={config.platformDistribution}
                      onValueChange={(value) => setConfig({ ...config, platformDistribution: value })}
                    >
                      <SelectTrigger id="platform">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="balanced">Balanceado</SelectItem>
                        <SelectItem value="pc-heavy">PC Dominante</SelectItem>
                        <SelectItem value="console-heavy">Console Dominante</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </TabsContent>

                <TabsContent value="rules" className="space-y-6 pt-6">
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Configure regras avançadas de detecção de comportamento suspeito
                    </p>
                    <div className="space-y-3">
                      <Label>Threshold de Headshot (%)</Label>
                      <Slider defaultValue={[85]} min={50} max={100} step={1} />
                    </div>
                    <div className="space-y-3">
                      <Label>Velocidade Máxima de Movimento (m/s)</Label>
                      <Slider defaultValue={[12]} min={5} max={20} step={0.5} />
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="mt-6 flex gap-3">
                <Button variant="outline" className="gap-2" onClick={handleGeneratePreview}>
                  <Eye className="h-4 w-4" />
                  Gerar Prévia
                </Button>
                <Button className="gap-2" onClick={handleApplySeed}>
                  <Play className="h-4 w-4" />
                  Aplicar Seed
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* JSON Preview */}
        <div>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-lg">Preview JSON</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="rounded-lg bg-muted p-4 text-xs text-foreground overflow-x-auto">
                {configJson}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default HistoricalConfig;
