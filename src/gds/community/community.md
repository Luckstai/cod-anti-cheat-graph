# 📊 Etapa GDS — Community Detection (Louvain)

## Descrição

Nesta etapa aplicamos o algoritmo `Louvain` do Neo4j Graph Data Science (GDS) para identificar comunidades de jogadores com comportamentos similares.

Este é um passo essencial após encontrar relações de similaridade (Node Similarity), pois queremos agrupar esses jogadores em comunidades que representam times, panelinhas ou grupos organizados.

---

## Passos Realizados

### 1. Verifica se a projeção já existe

```cypher
CALL gds.graph.exists('player-community-graph') YIELD exists
WITH exists
CALL apoc.do.when(
  exists,
  'CALL gds.graph.drop("player-community-graph") YIELD graphName RETURN graphName',
  'RETURN "Graph does not exist" AS graphName',
  {}
) YIELD value
RETURN value.graphName;
```

---

### 2. Cria a Projeção

```cypher
CALL gds.graph.project(
  'player-community-graph',
  'Player',
  {
    SIMILAR: {
      type: 'SIMILAR',
      orientation: 'UNDIRECTED'
    }
  }
);
```

Projeção baseada somente em jogadores (`Player`) conectados via o relacionamento `:SIMILAR`.

---

### 3. Executa o Algoritmo Louvain

```cypher
CALL gds.louvain.write('player-community-graph', {
  writeProperty: 'community'
})
YIELD communityCount, modularity, modularities;
```

Este comando cria uma propriedade `community` em cada nó `Player`.

---

## Resultados Esperados

Verifica as 5 maiores comunidades:

```cypher
MATCH (p:Player)
RETURN p.community, count(*) AS total
ORDER BY total DESC
LIMIT 5;
```

Explora os jogadores de uma comunidade específica:

```cypher
MATCH (p:Player)
WHERE p.community = 1
RETURN p.name, p.kdRatio, p.edRatio;
```

Visualisar comunidades em graphos:

```cypher
MATCH (p:Player)-[r:SIMILAR]->(p2:Player)
WHERE p.community IS NOT NULL AND p2.community IS NOT NULL
RETURN p, r, p2
ORDER BY p.community
LIMIT 500
```
