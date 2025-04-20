// Check and Drop existing projection
CALL gds.graph.exists('player-weapon-graph') YIELD exists
WITH exists
CALL apoc.do.when(
  exists,
  'CALL gds.graph.drop("player-weapon-graph") YIELD graphName RETURN graphName',
  'RETURN "Graph does not exist" AS graphName',
  {}
) YIELD value
RETURN value.graphName;

// Create Projection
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

// Execute PageRank
CALL gds.pageRank.write('player-weapon-graph', {
  writeProperty: 'pageRank'
})
YIELD nodePropertiesWritten;
