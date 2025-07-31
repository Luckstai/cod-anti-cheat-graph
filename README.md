# COD Anti-Cheat Graph

Sistema de detecção de hackers em Call of Duty usando grafos Neo4j e análise de dados relacionais PostgreSQL.

## 🚀 Funcionalidades

- **Modelagem Relacional**: Banco PostgreSQL com dados realistas de Call of Duty
- **Modelagem em Grafos**: Neo4j com relacionamentos ricos para detecção de padrões
- **Datasets Compartilhados**: Dados consistentes entre PostgreSQL e Neo4j
- **Algoritmos GDS**: PageRank, Louvain, Node2Vec, Betweenness Centrality, Similarity
- **Detecção de Hackers**: Identificação de padrões suspeitos através de análise de grafos

## 📊 Estrutura do Projeto

```
cod-anti-cheat-graph/
├── prisma/                    # Modelagem PostgreSQL
│   ├── schema.prisma         # Schema do banco relacional
│   └── seeds-postgres/       # Seeds para PostgreSQL
├── neo4j/                    # Modelagem em Grafos
│   └── seeds/               # Seeds para Neo4j
├── shared/                   # Datasets Compartilhados
│   └── datasets/            # Dados usados por ambos os seeds
└── src/                     # Código da aplicação
    └── gds/                # Algoritmos Graph Data Science
```

## 🛠️ Instalação

```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas configurações de banco
```

## 🗄️ Bancos de Dados

### PostgreSQL

```bash
# Seed completo com dados realistas
npm run seed:postgres

# Seed para demonstração (2000 players, 500 matches)
npm run seed:postgres:demo

# Limpar todas as tabelas
npm run seed:postgres:clear
```

### Neo4j

```bash
# Seed completo do Neo4j (500 players, 100 matches, 40+ relacionamentos)
npm run seed:neo4j

# Testar conexão e estatísticas do Neo4j
npm run seed:neo4j:test

# Limpar toda a base do Neo4j
npm run seed:neo4j:clear
```

## 📈 Datasets Compartilhados

Ambos os seeds (PostgreSQL e Neo4j) utilizam os mesmos datasets centralizados em `shared/datasets/`:

- **platforms.ts**: Plataformas de jogo (PC, PlayStation, Xbox, etc.)
- **regions.ts**: Regiões de servidores
- **locations.ts**: Localizações geográficas
- **weapons.ts**: Armas do jogo com estatísticas
- **maps.ts**: Mapas disponíveis
- **gameModes.ts**: Modos de jogo
- **vehicles.ts**: Veículos do jogo
- **contracts.ts**: Contratos/missões
- **buyStations.ts**: Estações de compra
- **lootBoxTypes.ts**: Tipos de loot boxes
- **operators.ts**: Operadores/personagens
- **perks.ts**: Perks/habilidades
- **perkPackages.ts**: Pacotes de perks
- **loadouts.ts**: Loadouts pré-configurados
- **hardware.ts**: Configurações de hardware
- **softwaresVersions.ts**: Versões de software

## 🔍 Detecção de Hackers

### Algoritmos GDS Disponíveis

```cypher
// PageRank para identificar players influentes
CALL gds.pageRank.stream('playerGraph')
YIELD nodeId, score
RETURN gds.util.asNode(nodeId).username as player, score
ORDER BY score DESC
LIMIT 10;

// Louvain para detectar comunidades suspeitas
CALL gds.louvain.stream('playerGraph')
YIELD nodeId, communityId
RETURN communityId, count(*) as size
ORDER BY size DESC;

// Node2Vec para similaridade entre players
CALL gds.node2vec.stream('playerGraph')
YIELD nodeId, embedding
RETURN nodeId, embedding
LIMIT 10;

// Betweenness Centrality para identificar bridges
CALL gds.betweenness.stream('playerGraph')
YIELD nodeId, score
RETURN gds.util.asNode(nodeId).username as player, score
ORDER BY score DESC
LIMIT 10;
```

### Padrões de Detecção

1. **Alta Performance Inconsistente**: Players com K/D muito alto mas comportamento irregular
2. **Comportamento Temporal**: Atividade em horários suspeitos
3. **Relacionamentos Suspeitos**: Conexões com players banidos
4. **Padrões de Movimento**: Trajetórias impossíveis ou teleporte
5. **Uso de Recursos**: Hardware/software incompatível com performance

## 🎯 Próximos Passos

- [ ] Implementar algoritmos GDS específicos para detecção
- [ ] Criar agentes de IA usando MCP
- [ ] Desenvolver API NestJS para consultas em tempo real
- [ ] Interface de visualização de grafos
- [ ] Sistema de alertas automáticos

## 📝 Licença

MIT License
