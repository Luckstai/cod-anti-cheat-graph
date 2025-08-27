// Teste do Influence-Graph
// 1. Verificar se a projeção foi criada
CALL
  gds.graph.list(
  )
  YIELD graphName, nodeCount, relationshipCount, schema
  WHERE graphName = 'influenceGraph'
RETURN graphName, nodeCount, relationshipCount;

// 2. Verificar se o PageRank foi executado
MATCH (p:Player)
WHERE p.influencePagerank IS NOT NULL
RETURN
  count(p) AS playersWithInfluencePageRank,
  min(p.influencePagerank) AS minInfluencePageRank,
  max(p.influencePagerank) AS maxInfluencePageRank,
  avg(p.influencePagerank) AS avgInfluencePageRank;

// 3. Top 10 players por influência
MATCH (p:Player)
WHERE p.influencePagerank IS NOT NULL
RETURN p.username, p.influencePagerank, p.level, p.playerType
ORDER BY p.influencePagerank DESC
LIMIT 10;

// 4. Verificar relacionamentos entre players
MATCH (p:Player)-[r:PLAYER_RELATIONSHIP]-(p2:Player)
WHERE p.influencePagerank IS NOT NULL AND p2.influencePagerank IS NOT NULL
RETURN
  count(r) AS totalRelationships,
  avg(r.strength) AS avgStrength,
  count(DISTINCT p) AS uniquePlayers
LIMIT 1;