-- ==========================================
-- EXECUÇÃO DO ALGORITMO PAGERANK
-- ==========================================

-- PageRank na projeção principal
CALL gds.pageRank.write('playerGraph', {
  maxIterations: 20,
  dampingFactor: 0.85,
  writeProperty: 'pagerank',
  relationshipWeightProperty: 'scorePerMinute'
})
YIELD nodePropertiesWritten, ranIterations, didConverge, preProcessingMillis, computeMillis, writeMillis, centralityDistribution
RETURN 
  nodePropertiesWritten,
  ranIterations,
  didConverge,
  preProcessingMillis,
  computeMillis,
  writeMillis,
  centralityDistribution;

-- PageRank na projeção de influência
CALL gds.pageRank.write('influenceGraph', {
  maxIterations: 20,
  dampingFactor: 0.85,
  writeProperty: 'influencePagerank',
  relationshipWeightProperty: 'strength'
})
YIELD nodePropertiesWritten, ranIterations, didConverge, preProcessingMillis, computeMillis, writeMillis, centralityDistribution
RETURN 
  nodePropertiesWritten,
  ranIterations,
  didConverge,
  preProcessingMillis,
  computeMillis,
  writeMillis,
  centralityDistribution; 