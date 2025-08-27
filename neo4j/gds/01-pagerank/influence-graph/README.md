# Influence Graph - PageRank

Este diretório contém scripts para executar o algoritmo PageRank no grafo de influência do Call of Duty, focado na detecção de hackers.

## 🎯 Objetivo

O Influence Graph analisa a influência dos players baseado em:

- **Relacionamentos entre players** (amizades, rivalidades, mentoria)
- **Reports recebidos** (suspeitas de hacking, toxicidade)
- **Performance em matches** (kills, deaths, score por minuto)

## 📁 Arquivos

- `projection.cypher` - Cria a projeção do grafo
- `algorithm.cypher` - Executa o algoritmo PageRank
- `queries.cypher` - Queries de análise dos resultados
- `create-test-data.cypher` - Dados de teste para desenvolvimento
- `run-projection.ts` - Script para executar apenas a projeção
- `run-algorithm.ts` - Script para executar apenas o algoritmo
- `run-complete.ts` - Script que executa todo o processo
- `run-algorithm-debug.ts` - Script de debug detalhado

## 🚀 Execução

### Opção 1: Processo Completo (Recomendado)

```bash
npm run gds:influence-complete
```

### Opção 2: Passo a Passo

```bash
# 1. Criar dados de teste (se necessário)
npm run seed:neo4j:test

# 2. Criar projeção
npm run gds:influence-projection

# 3. Executar algoritmo
npm run gds:influence-algorithm

# 4. Debug (opcional)
npm run gds:algorithm-debug
```

### Opção 3: Execução Direta

```bash
# Executar arquivo específico
npx ts-node -r tsconfig-paths/register -r dotenv/config neo4j/gds/01-pagerank/influence-graph/run-complete.ts
```

## 🔍 Debug

Se algo não estiver funcionando, execute o debug:

```bash
npm run gds:algorithm-debug
```

O debug irá verificar:

- ✅ Dados existentes no banco
- ✅ Projeção criada corretamente
- ✅ Propriedades dos relacionamentos
- ✅ Execução do PageRank
- ✅ Valores escritos nos nodes

## 📊 Estrutura do Grafo

### Nodes

- **Player**: Representa um jogador
    - Propriedades: `username`, `level`, `playerType`
    - PageRank: `influencePagerank`

### Relacionamentos

- **PLAYER_RELATIONSHIP**: Conexões entre players

    - Propriedades: `strength`, `type`
    - Orientação: `UNDIRECTED`

- **REPORTED**: Reports de um player para outro

    - Propriedades: `timestamp`, `reason`
    - Orientação: `NATURAL`

- **PLAYED_IN**: Participação em matches
    - Propriedades: `kills`, `deaths`, `scorePerMinute`
    - Orientação: `UNDIRECTED`

## 🎮 Algoritmo PageRank

### Configuração

- **Max Iterações**: 20
- **Fator de Amortecimento**: 0.85
- **Propriedade de Peso**: `strength`
- **Propriedade de Saída**: `influencePagerank`

### Lógica

1. **Influência por Relacionamentos**: Players conectados influenciam uns aos outros
2. **Peso por Força**: Relacionamentos mais fortes têm maior influência
3. **Reports como Indicadores**: Players reportados podem ter menor influência
4. **Performance como Contexto**: Kills/deaths fornecem contexto adicional

## 📈 Queries de Análise

### 1. Top Players por Influência

```cypher
MATCH (p:Player)
WHERE p.influencePagerank IS NOT NULL
RETURN p.username, p.influencePagerank, p.level
ORDER BY p.influencePagerank DESC
LIMIT 10;
```

### 2. Análise de Força de Relacionamentos

```cypher
MATCH (p:Player)-[r:PLAYER_RELATIONSHIP]-(p2:Player)
WHERE p.influencePagerank IS NOT NULL AND p2.influencePagerank IS NOT NULL
RETURN p.username, p2.username, r.strength, p.influencePagerank + p2.influencePagerank AS combinedInfluence
ORDER BY combinedInfluence DESC;
```

### 3. Players Suspeitos

```cypher
MATCH (p:Player)
WHERE p.influencePagerank > 0.7 AND [(p)<-[:REPORTED]-() | 1] > 5
RETURN p.username, p.influencePagerank, [(p)<-[:REPORTED]-() | 1] AS reports
ORDER BY p.influencePagerank DESC;
```

## 🐛 Solução de Problemas

### Problema: "Nenhum retorno no grafo"

**Possíveis causas:**

1. **Sem dados**: Execute `npm run seed:neo4j:test`
2. **Projeção não criada**: Execute `npm run gds:influence-projection`
3. **Algoritmo falhou**: Execute `npm run gds:algorithm-debug`

**Solução:**

```bash
# Execute o processo completo
npm run gds:influence-complete
```

### Problema: "Projeção não encontrada"

**Solução:**

```bash
# Verificar se GDS está instalado
CALL gds.list() YIELD name, version;

# Recriar projeção
npm run gds:influence-projection
```

### Problema: "PageRank não executou"

**Solução:**

```bash
# Debug detalhado
npm run gds:algorithm-debug

# Verificar propriedades dos relacionamentos
MATCH ()-[r:PLAYER_RELATIONSHIP]-()
RETURN count(r) AS total, count(CASE WHEN r.strength IS NOT NULL THEN 1 END) AS withStrength;
```

## 🔧 Configuração

### Variáveis de Ambiente

```env
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=sua-senha
```

### Dependências

- Neo4j 4.4+ com GDS Library
- Node.js 16+
- TypeScript

## 📝 Próximos Passos

1. **Validar resultados** com dados reais
2. **Ajustar parâmetros** do algoritmo
3. **Implementar outros algoritmos** (Betweenness, Community Detection)
4. **Criar dashboard** de visualização
5. **Integrar com sistema** de detecção automática

## 🤝 Contribuição

Para contribuir:

1. Teste com diferentes datasets
2. Ajuste parâmetros do algoritmo
3. Adicione novas queries de análise
4. Documente melhorias encontradas
