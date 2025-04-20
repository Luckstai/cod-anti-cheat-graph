# 📊 Etapa GDS — Betweenness Centrality (Jogadores em posição estratégica)

## Descrição

Nesta etapa aplicamos o algoritmo `Betweenness Centrality` do Neo4j Graph Data Science (GDS) para identificar jogadores que ocupam posições estratégicas dentro do grafo — funcionando como pontes ou intermediários entre diferentes comunidades ou grupos de jogadores.

Estes jogadores podem ser:

- Intermediários entre hackers e jogadores comuns;
- "Distribuidores" de hacks em diferentes comunidades;
- Participantes recorrentes em partidas entre grupos distintos;
- Jogadores influentes ou populares.

---

## Configuração da Projeção

### Verificação da projeção

```cypher
CALL gds.graph.exists('player-weapon-graph') YIELD exists
WITH exists
CALL apoc.do.when(
  exists,
  'CALL gds.graph.drop("player-weapon-graph") YIELD graphName RETURN graphName',
  'RETURN "Graph does not exist" AS graphName',
  {}
) YIELD value
RETURN value.graphName;
```

### Criação da Projeção

```cypher
CALL gds.graph.project(
  'player-weapon-graph',
  ['Player', 'Weapon'],
  {
    USED: {
      type: 'USED',
      orientation: 'UNDIRECTED'
    }
  }
);
```

---

## Execução do Algoritmo

```cypher
CALL gds.betweenness.write('player-weapon-graph', {
  writeProperty: 'betweenness'
})
YIELD centralityDistribution;
```

---

## Resultado

| Resultado     | Descrição                                                  |
| ------------- | ---------------------------------------------------------- |
| `betweenness` | Propriedade gravada no nó Player com valor de Centralidade |

---

## Queries para Exploração

### Top 20 jogadores com maior Betweenness

```cypher
MATCH (p:Player)
WHERE p.betweenness IS NOT NULL
RETURN p.name, p.betweenness, p.kdRatio, p.scorePerMinute
ORDER BY p.betweenness DESC
LIMIT 20;
```

### Visualização dos jogadores com maior Betweenness e suas armas

```cypher
MATCH (p:Player)-[:USED]->(w:Weapon)
WHERE p.betweenness IS NOT NULL
RETURN p, w
ORDER BY p.betweenness DESC
LIMIT 50;
```

---
