# Neo4j Seeds - Sistema Anti-Cheat Call of Duty

Este diretório contém o sistema completo de seeds para o Neo4j, criando uma base de dados rica em relacionamentos para detecção de hackers usando algoritmos GDS.

## 🚀 Como Executar

### Pré-requisitos

- Neo4j rodando (local ou remoto)
- Variáveis de ambiente configuradas no `.env`:
    ```
    NEO4J_URI=bolt://localhost:7687
    NEO4J_USER=neo4j
    NEO4J_PASSWORD=sua_senha
    ```

### Executar Seed Completo

```bash
cd neo4j/seeds
npx ts-node seed.ts
```

### Testar Conexão

```bash
npx ts-node test.ts
```

## 📊 O que é Criado

### Entidades (Nós)

- **500 Players** - Jogadores com diferentes níveis e tipos
- **50 Locations** - Localizações geográficas
- **20 Weapons** - Armas do jogo
- **20 Hardwares** - Configurações de hardware
- **5 Platforms** - Plataformas (PC, PS5, Xbox)
- **6 Regions** - Regiões do mundo
- **10 SoftwareVersions** - Versões de software
- **15 Operators** - Operadores do jogo
- **20 Perks** - Perks/benefícios
- **10 PerkPackages** - Pacotes de perks
- **30 Loadouts** - Loadouts de armas
- **8 Maps** - Mapas do jogo
- **6 GameModes** - Modos de jogo
- **10 Vehicles** - Veículos
- **8 Contracts** - Contratos
- **5 BuyStations** - Estações de compra
- **6 LootBoxTypes** - Tipos de loot box
- **100 Matches** - Partidas
- **100 Reports** - Reportes de jogadores
- **20 Bans** - Banimentos
- **2000 Sessions** - Sessões de jogo
- **1000 Purchases** - Compras
- **2000 InventoryItems** - Itens de inventário

### Relacionamentos (Edges) - 40+ Tipos

#### Relacionamentos Básicos

- **PLAYED_IN** - Jogador participou de partida (kills, deaths, headshots, assists, scorePerMinute, timePlayed)
- **USED_WEAPON** - Jogador usou arma (accuracy, kills, timeUsed, effectiveness)
- **PLAYED_FROM** - Jogador jogou de localização (frequency, ping, latency)
- **USES_HARDWARE** - Jogador usa hardware (since, performance, compatibility)
- **PLAYS_ON** - Jogador joga em plataforma (preferred, timeSpent, performance)
- **PLAYS_IN_REGION** - Jogador joga em região (ping, latency, connectionQuality)
- **PLAYED_ON** - Partida foi em mapa (duration, performance, playerCount)
- **USED_GAMEMODE** - Partida usou modo de jogo (duration, playerCount, intensity)
- **USED_OPERATOR** - Jogador usou operador (timePlayed, effectiveness, kills, deaths)
- **USED_LOADOUT** - Jogador usou loadout (effectiveness, timeUsed, kills, deaths)

#### Relacionamentos de Composição

- **CONTAINS_WEAPON** - Loadout contém arma (slot, attachment, ammoType)
- **HAS_PERKS** - Loadout tem perks (effectiveness, synergy)
- **CONTAINS_PERK** - PerkPackage contém perk (slot, effectiveness, synergy)
- **USED_VEHICLE** - Partida usou veículo (duration, distance, passengers)
- **HAD_CONTRACT** - Partida teve contrato (completed, reward, difficulty)
- **HAD_BUYSTATION** - Partida teve buy station (usageCount, totalSpent, itemsBought)
- **HAD_LOOTBOX** - Partida teve loot box (count, rarity, value)
- **IN_REGION** - Localização está em região (distance, timezone)
- **SPAWNS_VEHICLE** - Mapa spawna veículo (spawnRate, maxCount, respawnTime)
- **HAS_CONTRACT** - Mapa tem contrato (spawnRate, difficulty, reward)
- **HAS_BUYSTATION** - Mapa tem buy station (spawnRate, inventory, priceMultiplier)
- **SPAWNS_LOOTBOX** - Mapa spawna loot box (spawnRate, rarity, respawnTime)

#### Relacionamentos de Sistema

- **USES_SOFTWARE** - Jogador usa software (updated, compatibility, performance)
- **USED_PERK** - Jogador usou perk (effectiveness, timeUsed, synergy)
- **IN_SESSION** - Jogador está em sessão
- **CONNECTED_FROM** - Sessão conectada de localização
- **PURCHASED** - Jogador fez compra
- **HAS_ITEM** - Jogador tem item
- **REPORTED** - Jogador reportou outro
- **BANNED** - Jogador foi banido

#### Relacionamentos Avançados

- **PLAYER_RELATIONSHIP** - Relacionamentos entre jogadores (TEAMMATE, OPPONENT, FRIEND)
- **REPORTED_BY** - Jogador foi reportado por outro (reason, confidence, timestamp)
- **WON_MATCH** - Jogador venceu partida (position, score)
- **LOST_MATCH** - Jogador perdeu partida (position, score)
- **MASTERED_WEAPON** - Jogador dominou arma (proficiency, kills, accuracy)
- **TEAMMATE_IN_MATCH** - Jogadores foram teammates em partida (matchId, synergy, communication)
- **OPPONENT_IN_MATCH** - Jogadores foram oponentes em partida (matchId, encounters, kills)
- **FREQUENT_PLAYER** - Jogador frequente em localização (totalSessions, averagePing, connectionQuality)
- **HIGH_PERFORMANCE** - Jogador com hardware de alta performance (fps, latency, stability)
- **UPDATED_SOFTWARE** - Jogador com software atualizado (version, security, compatibility)

## 🎯 Para Detecção de Hackers

Esta base de dados foi projetada especificamente para:

1. **Análise de Padrões Comportamentais**

    - Relacionamentos entre jogadores (TEAMMATE, OPPONENT, FRIEND)
    - Padrões de uso de armas (USED_WEAPON, MASTERED_WEAPON)
    - Comportamento em partidas (PLAYED_IN, WON_MATCH, LOST_MATCH)
    - Padrões de reportes (REPORTED, REPORTED_BY)

2. **Algoritmos GDS**

    - **PageRank** para identificar jogadores influentes
    - **Louvain** para detectar comunidades de hackers
    - **Node2Vec** para criar embeddings de jogadores
    - **Betweenness Centrality** para identificar bridges entre comunidades
    - **Similarity** para encontrar jogadores com comportamentos similares

3. **Análise de Rede**

    - Clusters de jogadores suspeitos
    - Padrões de reportes e banimentos
    - Correlações entre hardware/software e comportamento
    - Análise de relacionamentos temporais

4. **Indicadores de Hacker**
    - Alta precisão com armas específicas
    - Padrões de reportes consistentes
    - Relacionamentos com jogadores banidos
    - Comportamento anômalo em partidas
    - Hardware/software suspeitos

## 🔧 Estrutura dos Arquivos

```
neo4j/seeds/
├── neo4jClient.ts      # Cliente de conexão
├── seed.ts            # Script principal
├── test.ts            # Script de teste
├── relationships.ts   # Relacionamentos complexos (40+ tipos)
├── players.ts         # Seeds de jogadores
├── matches.ts         # Seeds de partidas
├── weapons.ts         # Seeds de armas
├── locations.ts       # Seeds de localizações
├── reports.ts         # Seeds de reportes
├── bans.ts           # Seeds de banimentos
├── hardware.ts       # Seeds de hardware
├── platforms.ts      # Seeds de plataformas
├── regions.ts        # Seeds de regiões
├── softwareVersions.ts # Seeds de software
├── operators.ts      # Seeds de operadores
├── perks.ts          # Seeds de perks
├── perkPackages.ts   # Seeds de pacotes de perks
├── loadouts.ts       # Seeds de loadouts
├── maps.ts           # Seeds de mapas
├── gameModes.ts      # Seeds de modos de jogo
├── vehicles.ts       # Seeds de veículos
├── contracts.ts      # Seeds de contratos
├── buyStations.ts    # Seeds de buy stations
├── lootBoxTypes.ts   # Seeds de loot boxes
├── sessions.ts       # Seeds de sessões
├── purchases.ts      # Seeds de compras
├── inventory.ts      # Seeds de inventário
└── README.md         # Este arquivo
```

## 🚨 Próximos Passos

1. **Executar GDS Algorithms**

    ```cypher
    // PageRank para identificar jogadores influentes
    CALL gds.pageRank.stream('playerGraph')
    YIELD nodeId, score
    RETURN gds.util.asNode(nodeId).username as player, score
    ORDER BY score DESC
    LIMIT 10;

    // Louvain para detectar comunidades
    CALL gds.louvain.stream('playerGraph')
    YIELD nodeId, communityId
    RETURN communityId, count(*) as size
    ORDER BY size DESC;

    // Node2Vec para embeddings
    CALL gds.node2vec.stream('playerGraph')
    YIELD nodeId, embedding
    RETURN gds.util.asNode(nodeId).username as player, embedding
    LIMIT 10;
    ```

2. **Criar AI Agents (MCP)**

    - Agentes especializados em detecção
    - Análise de padrões comportamentais
    - Alertas em tempo real

3. **API NestJS**
    - Endpoints para consulta de suspeitos
    - Integração com sistema de banimento
    - Dashboard de monitoramento

## 📈 Estatísticas Esperadas

Após execução completa, você terá:

- **~8,000+ nós** (entidades)
- **~100,000+ relacionamentos** (conexões)
- **40+ tipos de relacionamentos** diferentes
- **Propriedades ricas** em cada relacionamento
- Base completa para algoritmos GDS e detecção de hackers

## 🔍 Exemplos de Queries para Detecção

```cypher
// Jogadores com alta precisão suspeita
MATCH (p:Player)-[r:USED_WEAPON]->(w:Weapon)
WHERE r.accuracy > 90 AND r.kills > 50
RETURN p.username, w.name, r.accuracy, r.kills
ORDER BY r.accuracy DESC;

// Jogadores reportados múltiplas vezes
MATCH (p:Player)<-[:REPORTED]-(reporter:Player)
WITH p, count(reporter) as reportCount
WHERE reportCount > 5
RETURN p.username, reportCount
ORDER BY reportCount DESC;

// Comunidades de jogadores suspeitos
MATCH (p1:Player)-[:PLAYER_RELATIONSHIP]-(p2:Player)
WHERE p1.playerType = 'pro' AND p2.playerType = 'pro'
RETURN p1.username, p2.username, type(r) as relationship;
```
