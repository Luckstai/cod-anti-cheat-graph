-- ==========================================
-- TESTE DO ALGORITMO PAGERANK
-- ==========================================

-- 1. Verificar se existem dados suficientes
MATCH (p:Player) 
RETURN count(p) as totalPlayers;

-- 2. Verificar relacionamentos
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
RETURN count(r) as playedInRelationships;

-- 3. Verificar se as projeções foram criadas
CALL gds.graph.list() 
YIELD graphName, nodeCount, relationshipCount, schema
RETURN graphName, nodeCount, relationshipCount;

-- 4. Verificar se o PageRank foi executado
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL
RETURN count(p) as playersWithPageRank, 
       min(p.pagerank) as minPageRank,
       max(p.pagerank) as maxPageRank,
       avg(p.pagerank) as avgPageRank;

-- 5. Top 10 players com PageRank
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL
RETURN p.username, p.pagerank, p.level, p.playerType
ORDER BY p.pagerank DESC
LIMIT 10;

-- 6. Verificar players suspeitos
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL 
  AND p.pagerank > 0.5
  AND size([(p)<-[:REPORTED]-()]) > 2
RETURN p.username, p.pagerank, size([(p)<-[:REPORTED]-()]) as reports
ORDER BY p.pagerank DESC
LIMIT 10; 