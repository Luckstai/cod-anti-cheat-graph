import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Database, Play } from "lucide-react";
import { toast } from "sonner";

const Topbar = () => {
  const location = useLocation();

  const breadcrumbs: Record<string, string> = {
    "/": "Dashboard",
    "/config": "Configuração Histórica",
    "/simulation": "Simulação Tempo Real",
    "/queries": "Biblioteca de Consultas",
    "/entities": "Monitor de Entidades",
    "/logs": "Logs & Métricas",
  };

  const currentPage = breadcrumbs[location.pathname] || "Dashboard";

  const handleSeedExecution = () => {
    toast.success("Seed execution iniciado", {
      description: "Gerando 50.000 nós e 125.000 relacionamentos...",
    });
  };

  const handleSimulationStart = () => {
    toast.success("Simulação iniciada", {
      description: "Orquestrando eventos em tempo real...",
    });
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Painel /</span>
        <span className="text-sm font-medium text-foreground">{currentPage}</span>
      </div>

      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          className="gap-2 hover:border-primary hover:text-primary"
          onClick={handleSeedExecution}
        >
          <Database className="h-4 w-4" />
          Executar Seed
        </Button>
        
        <Button
          size="sm"
          className="gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90"
          onClick={handleSimulationStart}
        >
          <Play className="h-4 w-4" />
          Iniciar Simulação
        </Button>

        <Avatar className="h-8 w-8 cursor-pointer ring-2 ring-primary/20 hover:ring-primary/50 transition-all">
          <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
            AD
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
};

export default Topbar;
