// Drop if exists
CALL gds.graph.exists('player-weapon-graph') YIELD exists
WITH exists
CALL apoc.do.when(
  exists,
  'CALL gds.graph.drop("player-weapon-graph") YIELD graphName RETURN graphName',
  'RETURN "Graph does not exist" AS graphName',
  {}
) YIELD value
RETURN value.graphName;

// Project graph
CALL gds.graph.project(
  'player-weapon-graph',
  ['Player', 'Weapon'],
  {
    USED: {
      type: 'USED',
      orientation: 'UNDIRECTED'
    }
  }
);

// Run similarity
CALL gds.nodeSimilarity.write('player-weapon-graph', {
  writeRelationshipType: 'SIMILAR',
  writeProperty: 'score',
  similarityCutoff: 0.7
})
YIELD nodesCompared, relationshipsWritten

// Set clone suspects
MATCH (p1:Player)-[s:SIMILAR]-(p2:Player)
WHERE s.score = 1.0 AND p1 <> p2
SET p1:CloneSuspect, p2:CloneSuspect

// Get clone suspects (clusters)
MATCH (p:Player:CloneSuspect)-[:SIMILAR]-(p2:Player:CloneSuspect)
RETURN p, p2
