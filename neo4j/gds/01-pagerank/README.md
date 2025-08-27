# PageRank - Projeções de Grafos

Este diretório contém scripts para executar projeções de grafos no Neo4j usando GDS (Graph Data Science) para análise de PageRank.

## Scripts Disponíveis

### Execução via TypeScript

```bash
# Scripts individuais para cada arquivo Cypher
npm run gds:influence-projection    # Executa influence-graph/projection.cypher
npm run gds:player-projection       # Executa player-graph/projection.cypher
npm run gds:influence-algorithm     # Executa influence-graph/algorithm.cypher
npm run gds:player-algorithm        # Executa player-graph/algorithm.cypher

# Execução direta dos scripts nas pastas
cd neo4j/gds/01-pagerank/influence-graph && npm run gds:influence-projection
cd neo4j/gds/01-pagerank/player-graph && npm run gds:player-projection

# Scripts antigos (ainda funcionam)
npm run gds:projections             # Executa todas as projeções
npm run gds:projections:influence   # Executa apenas projeção do influence-graph
npm run gds:projections:player      # Executa apenas projeção do player-graph

# Executar arquivo específico
npx ts-node -r tsconfig-paths/register -r dotenv/config neo4j/gds/01-pagerank/run-projections.ts <caminho-do-arquivo>
```

### Execução via Cypher Shell (alternativa)

```bash
# Executar projeção do influence-graph
cypher-shell -f neo4j/gds/01-pagerank/influence-graph/projection.cypher

# Executar projeção do player-graph
cypher-shell -f neo4j/gds/01-pagerank/player-graph/projection.cypher
```

## Estrutura dos Arquivos

```
01-pagerank/
├── run-projections.ts          # Script principal para executar projeções
├── test-projection.ts          # Script de teste das projeções
├── run-pagerank.ts            # Script para executar algoritmo PageRank
├── influence-graph/
│   ├── run-projection.ts      # Script para executar projeção
│   ├── run-algorithm.ts       # Script para executar algoritmo
│   ├── projection.cypher      # Projeção do grafo de influência
│   ├── algorithm.cypher       # Algoritmo PageRank para influência
│   ├── queries.cypher         # Queries de análise
│   └── test.cypher           # Testes do grafo de influência
└── player-graph/
    ├── run-projection.ts      # Script para executar projeção
    ├── run-algorithm.ts       # Script para executar algoritmo
    ├── projection.cypher      # Projeção do grafo de players
    ├── algorithm.cypher       # Algoritmo PageRank para players
    ├── queries.cypher         # Queries de análise
    └── test.cypher           # Testes do grafo de players
```

## Funcionalidades do Script

O script `run-projections.ts` oferece:

- **Execução automática**: Lê e executa arquivos `.cypher`
- **Tratamento de erros**: Exibe erros de forma clara
- **Logs detalhados**: Mostra progresso e resultados
- **Flexibilidade**: Pode executar arquivos específicos ou todos
- **Verificação**: Lista projeções criadas ao final

## Variáveis de Ambiente

Certifique-se de ter as seguintes variáveis configuradas no `.env`:

```env
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=sua-senha
```

## Exemplo de Uso

```bash
# Executar todas as projeções
npm run gds:projections

# Saída esperada:
# 🚀 Executando Projeções do PageRank...
# 📁 Executando arquivo: /path/to/influence-graph/projection.cypher
# 🔍 Projeção Influence Graph - Query 1/2
# ✅ Query executada com sucesso
# ...
# 🎉 Todas as projeções foram executadas com sucesso!
```
