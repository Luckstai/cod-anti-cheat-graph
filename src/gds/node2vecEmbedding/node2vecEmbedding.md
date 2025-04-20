# 🔍 Etapa GDS — Node2Vec Embedding (Análise de Similaridade Contextual)

## Descrição

O objetivo dessa etapa é gerar Embeddings (vetores numéricos) que representam o contexto dos jogadores dentro de todo o grafo (players, armas, localização, hardware, etc).

Com esses embeddings é possível realizar:

- Busca Vetorial
- Recomendacão de Players
- Detecção de Hackers baseada em comportamento
- Respostas em Linguagem Natural (LLM) sobre o perfil do player

---

## Por que utilizar Node2Vec?

O Node2Vec é um algoritmo de aprendizado de representação para grafos que transforma nós (Players) em vetores numéricos (embeddings), preservando suas relações/contexto no grafo.

Isso é essencial para buscas semânticas e análises mais avançadas.

---

## Projeção do Grafo

### Passo 1 — Verifica se a Projeção já existe e dropa

```cypher
CALL gds.graph.exists('player-context-graph') YIELD exists
WITH exists
CALL apoc.do.when(
  exists,
  'CALL gds.graph.drop("player-context-graph") YIELD graphName RETURN graphName',
  'RETURN "Graph does not exist" AS graphName',
  {}
) YIELD value
RETURN value.graphName;
```

---

### Passo 2 — Cria Projeção Completa do Contexto dos Players

```cypher
CALL gds.graph.project(
  'player-context-graph',
  ['Player', 'Weapon', 'Location', 'InputDevice', 'Platform', 'Hardware'],
  {
    USED: {type: 'USED', orientation: 'UNDIRECTED'},
    CONNECTED_FROM: {type: 'CONNECTED_FROM', orientation: 'UNDIRECTED'},
    PLAYS_ON: {type: 'PLAYS_ON', orientation: 'UNDIRECTED'},
    USES_INPUT: {type: 'USES_INPUT', orientation: 'UNDIRECTED'},
    USED_HARDWARE: {type: 'USED_HARDWARE', orientation: 'UNDIRECTED'}
  }
);
```

---

## Execução do Node2Vec Embedding

```cypher
CALL gds.node2vec.write('player-context-graph', {
  embeddingProperty: 'embedding',
  embeddingDimension: 128,
  walkLength: 20,
  iterations: 30,
  returnFactor: 1.5,
  inOutFactor: 1.0,
  randomSeed: 42
})
YIELD nodes, embeddingDimensions, computeMillis;
```

---

## Resultado

Cada Player ficou com um vetor de embedding representando seu comportamento no grafo:

```text
p.embedding = [0.0123, 0.9821, 0.1234, ...]
```

Esses vetores são essenciais para:

- Similaridade entre Players
- Análises Avançadas
- Criação de Vector Index
- Consulta via LLM

---

## Exemplos de Consultas

### Buscar Players Similares ao Lucas

```cypher
MATCH (p:Player {name: 'Lucas'})
WITH p.embedding AS sourceEmbedding
CALL gds.similarity.cosine.stream([
  ['Player', 'embedding']
], sourceEmbedding) YIELD node1, node2, similarity
WHERE gds.util.asNode(node2).name <> 'Lucas'
RETURN gds.util.asNode(node2).name AS similarPlayer, similarity
ORDER BY similarity DESC
LIMIT 10;
```

---

## Próximos Passos

- Criar um Vector Index no Neo4j para acelerar buscas por embeddings
- Expor API ou Chatbot para consulta via linguagem natural sobre o perfil dos players
- Estender as análises usando LLM para gerar relatórios explicativos com base no comportamento do grafo e dos embeddings
