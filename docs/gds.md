# 🧠 Anti-Cheat Detection - GDS Analysis

Este documento descreve a metodologia de aplicação dos algoritmos do Neo4j Graph Data Science (GDS) no projeto de detecção de hackers (COD Anti Cheat Graph).

## Objetivo

Aplicar todos os principais algoritmos do Neo4j GDS para enriquecer a análise dos jogadores e gerar novos insights:

- Similaridade
- Embeddings
- Community Detection
- Centrality (PageRank, Betweenness)
- Rings / Motifs
- Anomalias
- Pattern Recognition

---

## 🔨 Setup

Os scripts estão localizados na pasta:

# GDS Step 1 — Graph Projection

## Goal:

Create a base projection of the graph to be used in similarity algorithms and future analyses.

## Projection Details:

| Element      | Value               |
| ------------ | ------------------- |
| Graph Name   | player-weapon-graph |
| Nodes        | Player, Weapon      |
| Relationship | USED                |
| Orientation  | UNDIRECTED          |

## Why?

We want to analyze the similarity between players based on the weapons they used.

## Execution:

```bash
pnpm run gds:project-graph
```
