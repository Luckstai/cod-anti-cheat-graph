// Projeção do Grafo para PageRank
// Verificar se a projeção já existe e removê-la
CALL gds.graph.exists('playerGraph') YIELD exists
WITH exists
CALL
  apoc.do.when(
    exists,
    'CALL gds.graph.drop("playerGraph") YIELD graphName RETURN graphName',
    'RETURN "Graph does not exist" AS graphName',
    {}
  )
  YIELD value
RETURN value.graphName;

// Criar projeção principal do grafo de players
CALL
  gds.graph.project(
    'playerGraph',
    ['Player', 'Match', 'Weapon', 'Location'],
    {
      PLAYED_IN: {
        orientation: 'UNDIRECTED',
        properties: [
          'kills',
          'deaths',
          'headshots',
          'scorePerMinute',
          'timePlayed'
        ]
      },
      REPORTED: {orientation: 'NATURAL'},
      USED_WEAPON: {
        orientation: 'UNDIRECTED',
        properties: ['accuracy', 'kills', 'timeUsed']
      },
      PLAYED_FROM: {orientation: 'UNDIRECTED', properties: ['ping']},
      ACTED_IN: {orientation: 'NATURAL'}
    }
  );

// Criar projeção específica para análise de influência
CALL
  gds.graph.project(
    'influenceGraph',
    ['Player'],
    {
      PLAYED_IN: {
        orientation: 'UNDIRECTED',
        properties: ['kills', 'deaths', 'scorePerMinute']
      },
      REPORTED: {orientation: 'NATURAL'},
      PLAYER_RELATIONSHIP: {orientation: 'UNDIRECTED', properties: ['strength']}
    }
  );