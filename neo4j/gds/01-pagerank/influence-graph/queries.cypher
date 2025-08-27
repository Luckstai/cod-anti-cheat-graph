// ==========================================
// QUERIES DE ANÁLISE PARA INFLUENCE-GRAPH
// ==========================================
// 1. TOP PLAYERS POR INFLUÊNCIA
MATCH (p:Player)
WHERE p.influencePagerank IS NOT NULL
RETURN
  p.username,
  p.influencePagerank,
  p.level,
  [(p)-[:PLAYER_RELATIONSHIP]-() | 1 ] AS relationships,
  [(p)<-[:REPORTED]-() | 1 ] AS reportsReceived
ORDER BY p.influencePagerank DESC
LIMIT 10;

// 2. ANÁLISE DE FORÇA DE RELACIONAMENTOS
MATCH (p:Player)-[r:PLAYER_RELATIONSHIP]-(p2:Player)
WHERE p.influencePagerank IS NOT NULL AND p2.influencePagerank IS NOT NULL
RETURN
  p.username,
  p2.username,
  r.type,
  r.strength,
  p.influencePagerank + p2.influencePagerank AS combinedInfluence
ORDER BY combinedInfluence DESC
LIMIT 15;

// 3. COMPARAÇÃO ENTRE PAGERANK E INFLUENCE PAGERANK
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL AND p.influencePagerank IS NOT NULL
RETURN
  p.username,
  p.pagerank,
  p.influencePagerank,
  abs(p.pagerank - p.influencePagerank) AS difference
ORDER BY difference DESC
LIMIT 20;

// 4. PLAYERS COM ALTA INFLUÊNCIA E MUITOS REPORTS
MATCH (p:Player)
WHERE
  p.influencePagerank IS NOT NULL AND
  p.influencePagerank > 0.7 AND
  [(p)<-[:REPORTED]-() | 1 ] > 5
RETURN
  p.username,
  p.influencePagerank,
  [(p)<-[:REPORTED]-() | 1 ] AS reportsReceived,
  'HACKER SUSPEITO' AS status
ORDER BY p.influencePagerank DESC;