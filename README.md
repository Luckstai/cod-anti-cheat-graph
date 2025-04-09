## 🧠 Regras para Identificação de Hackers ou Comportamentos Suspeitos

Este projeto utiliza regras heurísticas e análise de grafos com Neo4j e GDS para detectar possíveis hackers em jogos online. Abaixo estão listadas as principais regras utilizadas:

### 🔍 Regras Heurísticas (baseadas nos atributos dos jogadores)

| **Comportamento**                          | **Regra Sugerida**                                            |
| ------------------------------------------ | ------------------------------------------------------------- |
| **KD muito alto**                          | `kdRatio > 5`                                                 |
| **Headshot % muito alto**                  | `headshots / shots > 0.6`                                     |
| **Score por minuto surreal**               | `scorePerMinute > 700`                                        |
| **Killstreaks anormais**                   | `killstreak > 15`                                             |
| **Hits muito maiores que tiros dados**     | `hits > shots`                                                |
| **Tempo jogado baixo x muita performance** | `timePlayed < 600 segundos && kills > 500`                    |
| **Padrões similares a jogadores banidos**  | Similaridade via _Cosine Similarity_ com jogadores já banidos |

### 🕵️ Exemplos de Detecção via Análise de Grafos (GDS)

| **Comportamento**                            | **Como detectar via grafo**                                                |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| **VPN**                                      | Conexões frequentes de localizações diferentes em curto tempo              |
| **Troca de input device frequente**          | Alternância rápida entre mouse e controle na mesma sessão                  |
| **Headshots com controle**                   | HeadshotRate alto com `InputDevice = Controller`                           |
| **Relacionamento com jogadores banidos**     | Relações frequentes com nós `Ban` via relacionamento `PLAYED_WITH`         |
| **Hardware comum entre banidos**             | Mesmo nó `Hardware` associado a vários jogadores banidos (`USED_HARDWARE`) |
| **Mesma máquina/IP entre contas diferentes** | Relações cruzadas entre `Player` e `Hardware` ou `Network`                 |
| **Evita atualizações de software**           | Jogador com versões antigas do cliente ou do anti-cheat                    |
| **Disparos humanos impossíveis**             | Reação < 100ms e killstreaks irregulares                                   |
| **Score surreal em contas novas**            | Jogador com pouco tempo de jogo e performance altíssima                    |

query para aplicar label suspect ao players

MATCH (p:Player)
WHERE p.kdRatio > 5
OR (p.headshots IS NOT NULL AND p.shots IS NOT NULL AND toFloat(p.headshots) / p.shots > 0.6)
OR p.scorePerMinute > 700
OR (p.kills IS NOT NULL AND p.shots IS NOT NULL AND p.kills > p.shots)
OR (p.timePlayed IS NOT NULL AND p.kills IS NOT NULL AND p.timePlayed < 600 AND p.kills > 500)
SET p:Suspect
RETURN p.name, p.kdRatio, p.headshots, p.shots, p.scorePerMinute, p.kills, p.timePlayed
ORDER BY p.kdRatio DESC

prepara o terreno

CALL gds.graph.exists('player-similarity-graph') YIELD exists
WITH exists
WHERE exists
CALL gds.graph.drop('player-similarity-graph') YIELD graphName
RETURN graphName;

projeção similaridade

CALL gds.graph.project(
'player-similarity-graph',
['Player', 'Weapon'],
{
USED: {
type: 'USED',
orientation: 'UNDIRECTED'
}
}
);

aplicando nodeSimilarity

CALL gds.nodeSimilarity.write('player-similarity-graph', {
writeRelationshipType: 'SIMILAR_TO',
writeProperty: 'score',
similarityCutoff: 0.7
})
YIELD nodesCompared, relationshipsWritten, similarityDistribution;

✅ Regra GDS #1 – VPN (localizações muito diferentes em pouco tempo)
🎯 Objetivo:
Detectar jogadores que foram associados a múltiplas localizações diferentes, o que pode indicar uso de VPN ou spoofing de IP.

📦 Pré-requisito:
Você precisa ter a relação (p:Player)-[:CONNECTED_FROM]->(l:Location) criada no seu grafo (você já tem isso no seu seed).

🛠️ Passo 1: Projeção do grafo
Criar uma projeção com Player e Location com relação CONNECTED_FROM.

```
CALL gds.graph.project(
  'player-location-graph',
  ['Player', 'Location'],
  {
    CONNECTED_FROM: {
      type: 'CONNECTED_FROM',
      orientation: 'UNDIRECTED'
    }
  }
)

```

🔍 Passo 2: Detectar jogadores conectados a múltiplas localizações
Essa análise pode ser feita direto com Cypher também, mas vamos usar GDS se quiser escalar mais tarde com algoritmos.

Para agora, use Cypher para checar possíveis suspeitos:

```
MATCH (p:Player)-[:CONNECTED_FROM]->(l:Location)
WITH p, COUNT(DISTINCT l) AS locationCount
WHERE locationCount > 1
RETURN p.name AS player, locationCount
ORDER BY locationCount DESC
LIMIT 10

```

Interpretação: Jogadores conectados a 2 ou mais localizações são potenciais usuários de VPN.

💡 Se quiser adicionar uma label Suspect diretamente:

```
MATCH (p:Player)-[:CONNECTED_FROM]->(l:Location)
WITH p, COUNT(DISTINCT l) AS locationCount
WHERE locationCount > 1
SET p:Suspect
RETURN p.name, locationCount


```

🎯 Objetivo
Detectar jogadores que usaram mais de um tipo de InputDevice.
✅ Etapa 1 – Verificar jogadores com múltiplos dispositivos de entrada

```
MATCH (p:Player)-[:USES_INPUT]->(d:InputDevice)
WITH p, COLLECT(DISTINCT d.type) AS devices
WHERE SIZE(devices) > 1
RETURN p.name AS player, devices, SIZE(devices) AS deviceCount
ORDER BY deviceCount DESC

```

✅ Etapa 2 – Marcar como Suspect os que usaram mais de 1 dispositivo

```
MATCH (p:Player)-[:USES_INPUT]->(d:InputDevice)
WITH p, COUNT(DISTINCT d) AS deviceCount
WHERE deviceCount > 1
SET p:Suspect
RETURN p.name, deviceCount


```
