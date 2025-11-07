import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Download, Info } from "lucide-react";
import { toast } from "sonner";
import MiniGraph from "@/components/Modeling/MiniGraph";
import {
  graphPreviewEdges,
  graphPreviewNodes,
  ontologyDocument,
  ontologyEntities,
  ontologyRelationships,
  ontologyTemplates,
  type OntologyEntity,
} from "@/data/ontology";

const Modeling = () => {
  const [selectedEntity, setSelectedEntity] = useState<OntologyEntity>(ontologyEntities[0]);

  const ontologyJson = useMemo(() => JSON.stringify(ontologyDocument, null, 2), []);

  const handleExport = () => {
    const blob = new Blob([ontologyJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "anti-cheat-ontology.json";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Ontology exported", { description: "File generated successfully." });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Modeling & Ontology</h1>
        <p className="text-muted-foreground mt-1">
          Inspect entities, relationships, and templates that drive the graph generation.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div>
                <CardTitle className="text-lg">Entity Catalog</CardTitle>
                <p className="text-sm text-muted-foreground">Select an entity to inspect attributes and temporality.</p>
              </div>
              <Badge variant="secondary">{ontologyEntities.length} types</Badge>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 lg:grid-cols-[220px,1fr]">
                <ScrollArea className="h-[320px] rounded-lg border border-border">
                  <div className="flex flex-col">
                    {ontologyEntities.map((entity) => (
                      <button
                        key={entity.id}
                        type="button"
                        onClick={() => setSelectedEntity(entity)}
                        className={`flex items-start gap-3 border-b border-border/60 px-4 py-3 text-left transition hover:bg-muted/60 ${
                          selectedEntity.id === entity.id ? "bg-muted" : ""
                        }`}
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold uppercase text-primary">
                          {entity.label.slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-medium leading-tight">{entity.label}</p>
                          <p className="text-xs capitalize text-muted-foreground">{entity.category}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>

                <div className="rounded-xl border border-border bg-muted/30 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm uppercase text-muted-foreground">{selectedEntity.category}</p>
                      <h3 className="text-xl font-semibold">{selectedEntity.label}</h3>
                    </div>
                    <Badge variant="outline">{selectedEntity.properties.length} attributes</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{selectedEntity.description}</p>

                  <div className="mt-4 space-y-3">
                    {selectedEntity.properties.map((property) => (
                      <div key={property.name} className="rounded-lg border border-border/60 bg-background/80 p-3">
                        <div className="flex items-center justify-between text-sm font-medium">
                          <span>{property.name}</span>
                          <span className="text-xs uppercase text-primary">{property.type}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{property.description}</p>
                        <div className="mt-2 flex gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
                          {property.required && <Badge variant="secondary">Required</Badge>}
                          {property.temporal && <Badge variant="outline">Temporal</Badge>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Relationships & Templates</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="relationships">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="relationships">Relationships</TabsTrigger>
                  <TabsTrigger value="templates">Templates</TabsTrigger>
                </TabsList>

                <TabsContent value="relationships" className="mt-4">
                  <ScrollArea className="h-[260px]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Source → Target</TableHead>
                          <TableHead>Cardinality</TableHead>
                          <TableHead>Temporal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {ontologyRelationships.map((rel) => (
                          <TableRow key={rel.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{rel.label}</span>
                                <Badge variant="outline">{rel.direction === "out" ? "→" : "←"}</Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">{rel.description}</p>
                            </TableCell>
                            <TableCell className="text-sm">
                              {rel.source} → {rel.target}
                            </TableCell>
                            <TableCell className="text-sm">{rel.cardinality}</TableCell>
                            <TableCell>
                              {rel.temporal ? (
                                <Badge variant="secondary" className="text-xs">
                                  Temporal
                                </Badge>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="templates" className="mt-4 space-y-3">
                  {ontologyTemplates.map((template) => (
                    <div key={template.id} className="rounded-xl border border-border/70 bg-muted/30 p-4">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">{template.name}</h4>
                        <Badge variant="outline">{template.nodes.length} nodes</Badge>
                        <Badge variant="outline">{template.relationships.length} relationships</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{template.description}</p>
                      <pre className="mt-3 overflow-x-auto rounded-md bg-background/80 p-3 text-xs text-muted-foreground">
                        {template.cypherExample}
                      </pre>
                    </div>
                  ))}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div>
                <CardTitle className="text-lg">Simplified Graph</CardTitle>
                <p className="text-sm text-muted-foreground">Mini graph to validate the main connections.</p>
              </div>
              <Info className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <MiniGraph nodes={graphPreviewNodes} edges={graphPreviewEdges} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-lg">Ontology JSON</CardTitle>
              <Button size="sm" variant="outline" className="gap-2" onClick={handleExport}>
                <Download className="h-4 w-4" />
                Export
              </Button>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-64 rounded-lg border border-border bg-muted/30">
                <pre className="p-4 text-xs text-muted-foreground">{ontologyJson}</pre>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Modeling;
