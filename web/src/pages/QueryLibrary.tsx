import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Copy, Eye } from "lucide-react";
import { savedQueries } from "@/data/mockData";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const QueryLibrary = () => {
  const [selectedQuery, setSelectedQuery] = useState<typeof savedQueries[0] | null>(null);

  const handleExecuteQuery = (queryName: string) => {
    toast.success(`Executando: ${queryName}`, { description: "Processando consulta no Neo4j..." });
  };

  const handleCopyQuery = (cypher: string) => {
    navigator.clipboard.writeText(cypher);
    toast.success("Query copiada para clipboard");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Biblioteca de Consultas</h1>
        <p className="text-muted-foreground mt-1">Queries Cypher salvas e frequentes</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Consultas Salvas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {savedQueries.map((query) => (
              <div
                key={query.id}
                className="rounded-lg border border-border bg-card p-4 transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">{query.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{query.description}</p>
                    <div className="mt-3 flex items-center gap-2">
                      {query.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      <span className="text-xs text-muted-foreground ml-auto">
                        Última execução: {query.lastRun}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedQuery(query)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-3xl">
                        <DialogHeader>
                          <DialogTitle>{query.name}</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">{query.description}</p>
                            <div className="flex gap-2">
                              {query.tags.map((tag) => (
                                <Badge key={tag} variant="secondary">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div>
                            <Label className="text-sm font-medium mb-2 block">Consulta Cypher</Label>
                            <pre className="rounded-lg bg-muted p-4 text-xs text-foreground overflow-x-auto">
                              {query.cypher}
                            </pre>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCopyQuery(query.cypher)}
                            >
                              <Copy className="h-4 w-4 mr-2" />
                              Copiar
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleExecuteQuery(query.name)}
                            >
                              <Play className="h-4 w-4 mr-2" />
                              Executar
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button
                      size="sm"
                      onClick={() => handleExecuteQuery(query.name)}
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <label className={className}>{children}</label>
);

export default QueryLibrary;
