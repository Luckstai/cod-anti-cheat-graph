// Criar dados de teste para Influence Graph
// 1. Criar Players
CREATE (p1:Player {username: 'Player1', level: 50, playerType: 'regular'})
CREATE (p2:Player {username: 'Player2', level: 45, playerType: 'regular'})
CREATE (p3:Player {username: 'Player3', level: 60, playerType: 'pro'})
CREATE (p4:Player {username: 'Player4', level: 30, playerType: 'casual'})
CREATE (p5:Player {username: 'Player5', level: 55, playerType: 'pro'})
CREATE (p6:Player {username: 'Player6', level: 40, playerType: 'regular'})
CREATE (p7:Player {username: 'Player7', level: 65, playerType: 'pro'})
CREATE (p8:Player {username: 'Player8', level: 35, playerType: 'casual'});

// 2. Criar relacionamentos entre players
CREATE (p1)-[:PLAYER_RELATIONSHIP {type: 'friend', strength: 0.8}]->(p2)
CREATE (p1)-[:PLAYER_RELATIONSHIP {type: 'rival', strength: 0.6}]->(p3)
CREATE (p2)-[:PLAYER_RELATIONSHIP {type: 'friend', strength: 0.9}]->(p3)
CREATE (p3)-[:PLAYER_RELATIONSHIP {type: 'mentor', strength: 0.7}]->(p4)
CREATE (p4)-[:PLAYER_RELATIONSHIP {type: 'friend', strength: 0.5}]->(p5)
CREATE (p5)-[:PLAYER_RELATIONSHIP {type: 'rival', strength: 0.8}]->(p6)
CREATE (p6)-[:PLAYER_RELATIONSHIP {type: 'friend', strength: 0.6}]->(p7)
CREATE (p7)-[:PLAYER_RELATIONSHIP {type: 'mentor', strength: 0.9}]->(p8)
CREATE (p1)-[:PLAYER_RELATIONSHIP {type: 'friend', strength: 0.7}]->(p5)
CREATE (p2)-[:PLAYER_RELATIONSHIP {type: 'rival', strength: 0.5}]->(p6);

// 3. Criar reports
CREATE (p1)-[:REPORTED {timestamp: datetime(), reason: 'hacking'}]->(p3)
CREATE (p2)-[:REPORTED {timestamp: datetime(), reason: 'hacking'}]->(p3)
CREATE (p4)-[:REPORTED {timestamp: datetime(), reason: 'toxic'}]->(p6)
CREATE (p5)-[:REPORTED {timestamp: datetime(), reason: 'hacking'}]->(p7)
CREATE (p6)-[:REPORTED {timestamp: datetime(), reason: 'toxic'}]->(p8);

// 4. Criar matches e kills/deaths
CREATE (m1:Match {id: 'match1', map: 'Nuketown'})
CREATE (m2:Match {id: 'match2', map: 'Shipment'})

CREATE (p1)-[:PLAYED_IN {kills: 15, deaths: 8, scorePerMinute: 450}]->(m1)
CREATE (p2)-[:PLAYED_IN {kills: 12, deaths: 10, scorePerMinute: 380}]->(m1)
CREATE (p3)-[:PLAYED_IN {kills: 25, deaths: 5, scorePerMinute: 650}]->(m1)
CREATE (p4)-[:PLAYED_IN {kills: 8, deaths: 15, scorePerMinute: 250}]->(m1)
CREATE (p5)-[:PLAYED_IN {kills: 18, deaths: 9, scorePerMinute: 520}]->(m2)
CREATE (p6)-[:PLAYED_IN {kills: 10, deaths: 12, scorePerMinute: 320}]->(m2)
CREATE (p7)-[:PLAYED_IN {kills: 30, deaths: 3, scorePerMinute: 750}]->(m2)
CREATE (p8)-[:PLAYED_IN {kills: 6, deaths: 18, scorePerMinute: 180}]->(m2);

RETURN 'Dados de teste criados com sucesso!' AS status;