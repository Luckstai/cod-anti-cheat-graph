import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";
import { entities } from "@/data/mockData";

const EntityMonitor = () => {
  const [selectedPlayer, setSelectedPlayer] = useState(entities.players[0]);

  const getSuspicionColor = (level: string) => {
    switch (level) {
      case "critical":
        return "destructive";
      case "high":
        return "secondary";
      case "medium":
        return "default";
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Monitor de Entidades</h1>
        <p className="text-muted-foreground mt-1">Visualize e gerencie entidades do grafo</p>
      </div>

      <Tabs defaultValue="players" className="w-full">
        <TabsList>
          <TabsTrigger value="players">Jogadores</TabsTrigger>
          <TabsTrigger value="teams">Times</TabsTrigger>
          <TabsTrigger value="platforms">Plataformas</TabsTrigger>
          <TabsTrigger value="regions">Regiões</TabsTrigger>
        </TabsList>

        <TabsContent value="players" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Players Table */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Buscar jogadores..."
                        className="pl-10"
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {entities.players.map((player) => (
                      <div
                        key={player.id}
                        onClick={() => setSelectedPlayer(player)}
                        className={`cursor-pointer rounded-lg border p-4 transition-all hover:border-primary/50 ${
                          selectedPlayer.id === player.id ? "border-primary bg-primary/5" : "border-border"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-foreground">{player.name}</p>
                            <p className="text-sm text-muted-foreground">{player.id}</p>
                          </div>
                          <div className="flex gap-2">
                            <Badge variant={getSuspicionColor(player.suspicion)}>
                              {player.suspicion}
                            </Badge>
                            <Badge variant={player.status === "banned" ? "destructive" : "secondary"}>
                              {player.status}
                            </Badge>
                          </div>
                        </div>
                        <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
                          <span>Plataforma: {player.platform}</span>
                          <span>Região: {player.region}</span>
                          <span>Bans: {player.bans}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Player Details */}
            <Card>
              <CardHeader>
                <CardTitle>Detalhes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Jogador</p>
                  <p className="text-lg font-semibold text-foreground">{selectedPlayer.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">ID</p>
                  <p className="font-mono text-sm text-foreground">{selectedPlayer.id}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant={selectedPlayer.status === "banned" ? "destructive" : "secondary"}>
                    {selectedPlayer.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Nível de Suspeita</p>
                  <Badge variant={getSuspicionColor(selectedPlayer.suspicion)}>
                    {selectedPlayer.suspicion}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Plataforma</p>
                  <p className="text-sm text-foreground">{selectedPlayer.platform}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Região</p>
                  <p className="text-sm text-foreground">{selectedPlayer.region}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Bans Anteriores</p>
                  <p className="text-sm text-foreground">{selectedPlayer.bans}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Última Atividade</p>
                  <p className="text-sm text-foreground">{selectedPlayer.lastSeen}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="teams">
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-3">
                {entities.teams.map((team) => (
                  <div key={team.id} className="rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-foreground">{team.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {team.members} membros • {team.wins} vitórias
                        </p>
                      </div>
                      <Badge variant={getSuspicionColor(team.suspicion)}>
                        {team.suspicion}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="platforms">
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground">Dados de plataformas em desenvolvimento...</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="regions">
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground">Dados de regiões em desenvolvimento...</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EntityMonitor;
