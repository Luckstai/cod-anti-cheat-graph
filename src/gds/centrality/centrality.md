# 🔍 Etapa GDS — Análise de Centralidade com PageRank

## Objetivo

Aplicar o algoritmo PageRank do Neo4j Graph Data Science (GDS) para identificar os jogadores mais influentes dentro do grafo.

Esses jogadores podem ser:

- Players muito conectados a outros
- Players que utilizam armas populares
- Players centrais dentro de uma comunidade

---

## Projeção Utilizada

```
player-weapon-graph
```

Essa projeção possui:

| Tipo de Nó | Relacionamento | Detalhes                            |
| ---------- | -------------- | ----------------------------------- |
| Player     | USED           | Relacionamento com armas utilizadas |
| Weapon     | -              | Armas utilizadas por players        |

---

## Execução do PageRank

```cypher
CALL gds.pageRank.write('player-weapon-graph', {
  maxIterations: 20,
  dampingFactor: 0.85,
  writeProperty: 'pagerank'
})
YIELD nodePropertiesWritten, ranIterations
```

Isso vai criar uma propriedade chamada `pagerank` em cada nó `Player` e `Weapon` da projeção.

---

## Consulta dos Players mais Influentes

```cypher
MATCH (p:Player)
RETURN p.name, p.pagerank
ORDER BY p.pagerank DESC
LIMIT 10
```

---

## Visualização em Graphos

Exibir os Players com maior PageRank e suas armas:

```cypher
MATCH (p:Player)-[:USED]->(w:Weapon)
WHERE p.pagerank IS NOT NULL
RETURN p, w
ORDER BY p.pagerank DESC
LIMIT 20
```

---

## Próximos Passos

Próximo algoritmo a ser aplicado:

- Degree Centrality (Centralidade por Grau de Conexão)

Isso nos ajudará a saber quem tem mais conexões diretas.

Você quer que eu siga para essa próxima etapa?
