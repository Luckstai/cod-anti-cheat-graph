# 📊 Etapa GDS — Similaridade entre Jogadores (Node Similarity)

## Descrição

Nesta etapa aplicamos o algoritmo `Node Similarity` do Neo4j Graph Data Science (GDS) para identificar jogadores com comportamentos semelhantes, baseando-se nas armas utilizadas.

A análise considera que jogadores que utilizam as mesmas armas ou um conjunto muito similar de armas podem ter padrões de comportamento próximos — o que pode indicar um estilo de jogo parecido, times ou até comportamento suspeito em massa (grupos organizados).

---

## Configuração da Projeção

Antes de executar o algoritmo é importante garantir que a projeção do grafo está criada:

### Verifica e remove a projeção existente (se houver):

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

### Cria a Projeção:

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

Essa execução pode ser feita manualmente ou criada em um script dentro do projeto para execução automática via package.json.

---

## Execução do Algoritmo

A execução foi feita com o seguinte Cypher:

```cypher
CALL gds.nodeSimilarity.write('player-weapon-graph', {
  writeRelationshipType: 'SIMILAR',
  writeProperty: 'score',
  similarityCutoff: 0.7
})
YIELD nodesCompared, relationshipsWritten
```

---

## Resultado

Após a execução:

| Resultado               | Valor Obtido                 |
| ----------------------- | ---------------------------- |
| Nós Comparados          | ~1000 Players                |
| Relacionamentos Criados | ~800 Relacionamentos SIMILAR |

Esses relacionamentos ficaram disponíveis diretamente no grafo:

```text
(Player)-[:SIMILAR { score: 0.75 }]->(Player)
```

Onde `score` representa a similaridade calculada (entre 0.7 e 1.0).

---

## Possíveis Próximos Passos

- Explorar os relacionamentos SIMILAR no grafo:

```cypher
MATCH (p1:Player)-[r:SIMILAR]->(p2:Player)
RETURN p1.name, p2.name, r.score
ORDER BY r.score DESC
LIMIT 20
```

- Agrupar os jogadores similares em comunidades utilizando outro algoritmo GDS (Community Detection).

- Utilizar os resultados para detecção de times ou grupos de jogadores com padrões incomuns.
