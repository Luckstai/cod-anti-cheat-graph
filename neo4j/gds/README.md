# 🧠 Graph Data Science (GDS) - Anti-Cheat Detection

## 📋 Visão Geral

Esta pasta contém todos os algoritmos GDS aplicados para detecção de hackers em Call of Duty. Os algoritmos são organizados em ordem de execução e complexidade.

## 🎯 Objetivo

Aplicar algoritmos GDS para identificar padrões suspeitos e detectar hackers através de análise de grafos:

- **Centralidade**: Identificar players influentes
- **Comunidades**: Detectar grupos suspeitos
- **Similaridade**: Encontrar players com comportamentos similares
- **Anomalias**: Identificar padrões anômalos

## 📁 Estrutura dos Algoritmos

### 1. PageRank (Centralidade)

- **Pasta**: `01-pagerank/`
- **Objetivo**: Identificar players mais influentes
- **Arquivos**: projection.cypher, algorithm.cypher, queries.cypher, README.md

### 2. Louvain (Detecção de Comunidades)

- **Pasta**: `02-louvain/`
- **Objetivo**: Detectar comunidades de players
- **Status**: Pendente

### 3. Betweenness Centrality

- **Pasta**: `03-betweenness/`
- **Objetivo**: Identificar "pontes" entre grupos
- **Status**: Pendente

### 4. Node2Vec (Similaridade)

- **Pasta**: `04-node2vec/`
- **Objetivo**: Análise de similaridade entre players
- **Status**: Pendente

### 5. Triangle Count (Coesão)

- **Pasta**: `05-triangle-count/`
- **Objetivo**: Medir coesão de grupos
- **Status**: Pendente

## 🚀 Ordem de Execução Recomendada

1. **PageRank** → Identificar influência
2. **Louvain** → Detectar comunidades
3. **Betweenness** → Identificar "pontes"
4. **Node2Vec** → Análise de similaridade
5. **Triangle Count** → Medir coesão

## 📊 Projeções de Grafo

### playerGraph

- **Nós**: Player, Match, Weapon, Location
- **Relacionamentos**: PLAYED_IN, REPORTED, USED_WEAPON, PLAYED_FROM, ACTED_IN
- **Uso**: Análise geral de centralidade

### influenceGraph

- **Nós**: Player
- **Relacionamentos**: PLAYED_IN, REPORTED, PLAYER_RELATIONSHIP
- **Uso**: Análise específica de influência

### communityGraph

- **Nós**: Player
- **Relacionamentos**: PLAYED_IN, PLAYER_RELATIONSHIP
- **Uso**: Detecção de comunidades

## 🔍 Casos de Uso para Anti-Cheat

### 1. Detecção de Hackers Influentes

- **Algoritmo**: PageRank + Betweenness
- **Indicadores**: Alto PageRank + muitos reports + eventos suspeitos

### 2. Identificação de Comunidades Suspeitas

- **Algoritmo**: Louvain + Triangle Count
- **Indicadores**: Comunidades coesas com muitos eventos suspeitos

### 3. Análise de Similaridade

- **Algoritmo**: Node2Vec
- **Indicadores**: Players com comportamentos muito similares

### 4. Detecção de Anomalias

- **Algoritmo**: Combinação de todos
- **Indicadores**: Padrões que se destacam da norma

## 📈 Interpretação dos Resultados

### PageRank Alto (> 0.8)

- **Possível Hacker**: Muito conectado + comportamento suspeito
- **Player Popular**: Participa de muitas partidas
- **Target de Hackers**: Recebe muitos reports

### Comunidades Suspeitas

- **Grupos Coesos**: Muitos triângulos + eventos suspeitos
- **Isolamento**: Comunidades isoladas com comportamento anômalo
- **Conectividade**: Muitas conexões internas, poucas externas

### Similaridade Alta (> 0.9)

- **Hackers Coordenados**: Players com comportamentos idênticos
- **Clones**: Possíveis contas duplicadas
- **Grupos Organizados**: Times que jogam sempre juntos

## ⚠️ Limitações

1. **Viés de Popularidade**: Players populares podem ter scores altos
2. **Dependência de Dados**: Qualidade dos relacionamentos afeta resultados
3. **Falsos Positivos**: Players legítimos podem ser marcados como suspeitos
4. **Complexidade**: Interpretação requer contexto adicional

## 🔄 Workflow Completo

```bash
# 1. Preparar dados
pnpm run seed:neo4j

# 2. Executar PageRank
cypher-shell -f neo4j/gds/01-pagerank/projection.cypher
cypher-shell -f neo4j/gds/01-pagerank/algorithm.cypher
cypher-shell -f neo4j/gds/01-pagerank/queries.cypher

# 3. Executar Louvain (próximo)
# 4. Executar Betweenness (próximo)
# 5. Executar Node2Vec (próximo)
# 6. Executar Triangle Count (próximo)
```

## 📊 Exemplo de Resultado Esperado

```
┌─────────────────┬──────────┬─────────────┬─────────────┬─────────────┐
│ username        │ pagerank │ communityId │ betweenness │ suspicious  │
├─────────────────┼──────────┼─────────────┼─────────────┼─────────────┤
│ ShadowKiller    │ 0.95     │ 1           │ 0.87        │ HIGH        │
│ GhostHunter     │ 0.89     │ 1           │ 0.65        │ MEDIUM      │
│ EliteWarrior    │ 0.87     │ 2           │ 0.72        │ HIGH        │
│ TacticalOps     │ 0.82     │ 3           │ 0.45        │ LOW         │
│ StealthMaster   │ 0.79     │ 1           │ 0.91        │ HIGH        │
└─────────────────┴──────────┴─────────────┴─────────────┴─────────────┘
```

## 🎯 Próximos Passos

1. **Implementar Louvain** - Detecção de comunidades
2. **Implementar Betweenness** - Identificação de "pontes"
3. **Implementar Node2Vec** - Análise de similaridade
4. **Implementar Triangle Count** - Medição de coesão
5. **Criar Dashboard** - Visualização dos resultados
6. **Automatizar Detecção** - Sistema de alertas

## 📚 Referências

- [Neo4j GDS Documentation](https://neo4j.com/docs/graph-data-science/)
- [PageRank Algorithm](https://en.wikipedia.org/wiki/PageRank)
- [Community Detection](https://en.wikipedia.org/wiki/Community_structure)
- [Graph Similarity](https://en.wikipedia.org/wiki/Graph_similarity)
