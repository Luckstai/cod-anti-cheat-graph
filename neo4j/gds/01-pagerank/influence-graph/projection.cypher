CALL gds.graph.exists('influenceGraph') YIELD exists
WITH exists
CALL
  apoc.do.when(
    exists,
    'CALL gds.graph.drop("influenceGraph") YIELD graphName RETURN graphName',
    'RETURN "Graph does not exist" AS graphName',
    {}
  )
  YIELD value
RETURN value.graphName;

CALL
  gds.graph.project(
    'influenceGraph',
    ['Player'],
    {
      PLAYER_RELATIONSHIP: {
        orientation: 'UNDIRECTED',
        properties: ['strength']
      },
      REPORTED: {orientation: 'NATURAL', properties: ['strength']}
    }
  );