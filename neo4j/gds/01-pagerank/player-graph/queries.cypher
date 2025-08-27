-- ==========================================
-- QUERIES DE ANÁLISE PAGERANK
-- ==========================================

-- 1. TOP 20 PLAYERS MAIS INFLUENTES
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL
RETURN 
  p.username,
  p.pagerank,
  p.level,
  p.prestige,
  p.playerType,
  size([(p)-[:PLAYED_IN]->()]) as matchesPlayed,
  size([(p)-[:REPORTED]->()]) as reportsMade,
  size([(p)<-[:REPORTED]-()]) as reportsReceived
ORDER BY p.pagerank DESC
LIMIT 20;

-- 2. PLAYERS SUSPEITOS COM ALTO PAGERANK
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL 
  AND p.pagerank > 0.8
  AND size([(p)<-[:REPORTED]-()]) > 3
RETURN 
  p.username,
  p.pagerank,
  size([(p)<-[:REPORTED]-()]) as reportsReceived,
  size([(p)-[:ACTED_IN]->(e:MatchEvent {eventType: 'suspicious_movement'})]) as suspiciousEvents
ORDER BY p.pagerank DESC;

-- 3. ANÁLISE DE COMUNIDADES POR PAGERANK
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL
WITH p.playerType as playerType, 
     avg(p.pagerank) as avgPagerank,
     max(p.pagerank) as maxPagerank,
     min(p.pagerank) as minPagerank,
     count(p) as playerCount
RETURN 
  playerType,
  avgPagerank,
  maxPagerank,
  minPagerank,
  playerCount
ORDER BY avgPagerank DESC;

-- 4. CORRELAÇÃO ENTRE PAGERANK E COMPORTAMENTO SUSPEITO
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL
WITH p,
     p.pagerank as pagerank,
     size([(p)-[:ACTED_IN]->(e:MatchEvent {eventType: 'impossible_shot'})]) as impossibleShots,
     size([(p)-[:ACTED_IN]->(e:MatchEvent {eventType: 'suspicious_movement'})]) as suspiciousMovements,
     size([(p)<-[:REPORTED]-()]) as reportsReceived
WHERE impossibleShots > 0 OR suspiciousMovements > 0 OR reportsReceived > 2
RETURN 
  p.username,
  pagerank,
  impossibleShots,
  suspiciousMovements,
  reportsReceived,
  (impossibleShots + suspiciousMovements + reportsReceived) as totalSuspicious
ORDER BY totalSuspicious DESC, pagerank DESC;

-- 5. VISUALIZAÇÃO DE PLAYERS INFLUENTES E SUAS CONEXÕES
MATCH (p:Player)-[:PLAYED_IN]->(m:Match)
WHERE p.pagerank IS NOT NULL AND p.pagerank > 0.5
WITH p, m, p.pagerank as pagerank
ORDER BY pagerank DESC
LIMIT 50
RETURN p, m;

-- 6. ANÁLISE TEMPORAL DE PAGERANK
MATCH (p:Player)-[:ACTED_IN]->(e:MatchEvent)
WHERE p.pagerank IS NOT NULL AND e.timestamp IS NOT NULL
WITH p, e, p.pagerank as pagerank, e.timestamp as timestamp
ORDER BY timestamp
RETURN 
  p.username,
  pagerank,
  timestamp,
  e.eventType
LIMIT 100;

-- 7. COMPARAÇÃO ENTRE PAGERANK E INFLUENCE PAGERANK
MATCH (p:Player)
WHERE p.pagerank IS NOT NULL AND p.influencePagerank IS NOT NULL
RETURN 
  p.username,
  p.pagerank,
  p.influencePagerank,
  abs(p.pagerank - p.influencePagerank) as difference
ORDER BY difference DESC
LIMIT 20;

-- 8. PLAYERS COM ALTO PAGERANK E MUITOS EVENTOS SUSPEITOS
MATCH (p:Player)-[:ACTED_IN]->(e:MatchEvent)
WHERE p.pagerank IS NOT NULL 
  AND p.pagerank > 0.7
  AND e.eventType IN ['suspicious_movement', 'impossible_shot', 'wall_bang']
WITH p, count(e) as suspiciousEventCount
WHERE suspiciousEventCount > 5
RETURN 
  p.username,
  p.pagerank,
  suspiciousEventCount,
  p.playerType
ORDER BY suspiciousEventCount DESC, p.pagerank DESC; 