import neo4j from 'neo4j-driver';
import * as dotenv from 'dotenv';

dotenv.config();

const driver = neo4j.driver(
    process.env.URI!,
    neo4j.auth.basic(process.env.NEO4J_USER!, process.env.NEO4J_PASSWORD!)
);

const session = driver.session();

const RULES = [
    {
        id: 'R001',
        condition: 'p.kdRatio > 5'
    },
    {
        id: 'R002',
        condition:
            'p.headshots IS NOT NULL AND p.shots IS NOT NULL AND toFloat(p.headshots)/p.shots > 0.6'
    },
    {
        id: 'R003',
        condition: 'p.scorePerMinute > 700'
    },
    {
        id: 'R004',
        condition: 'p.kills > p.shots'
    },
    {
        id: 'R005',
        condition: 'p.timePlayed < 600 AND p.kills > 500'
    },
    {
        id: 'R006',
        rawQuery: `
      MATCH (p:Player)-[:CONNECTED_FROM]->(l:Location)
      WITH p, COUNT(DISTINCT l) AS locs
      WHERE locs > 1
      MATCH (r:DetectionRule {id: "R006"})
      MERGE (p)-[:MATCHED_RULE]->(r)
      SET p:Suspect
    `
    },
    {
        id: 'R007',
        rawQuery: `
      MATCH (p:Player)-[:USES_INPUT]->(d:InputDevice)
      WITH p, COUNT(DISTINCT d) AS devices
      WHERE devices > 1
      MATCH (r:DetectionRule {id: "R007"})
      MERGE (p)-[:MATCHED_RULE]->(r)
      SET p:Suspect
    `
    },
    {
        id: 'R008',
        rawQuery: `
      MATCH (p:Player)-[:USES_INPUT]->(d:InputDevice {type: "Controller"})
      WHERE p.headshots IS NOT NULL AND p.shots IS NOT NULL AND toFloat(p.headshots)/p.shots > 0.5
      MATCH (r:DetectionRule {id: "R008"})
      MERGE (p)-[:MATCHED_RULE]->(r)
      SET p:Suspect
    `
    },
    {
        id: 'R009',
        rawQuery: `
      MATCH (p:Player)-[:USED_HARDWARE]->(h:Hardware)<-[:USED_HARDWARE]-(b:Player)-[:BANNED_IN]->(:Ban)
      WHERE p <> b
      WITH p, COUNT(DISTINCT b) AS bannedCount
      WHERE bannedCount >= 5
      MATCH (r:DetectionRule {id: "R009"})
      MERGE (p)-[:MATCHED_RULE]->(r)
      SET p:Suspect
    `
    },
    {
        id: 'R010',
        rawQuery: `
      MATCH (p:Player)-[:HAS_REPORT]->(r:Report)
      WHERE r.timestamp >= datetime() - duration('P7D')
      WITH p, COUNT(r) AS reports
      WHERE reports > 15
      MATCH (rul:DetectionRule {id: "R010"})
      MERGE (p)-[:MATCHED_RULE]->(rul)
      SET p:Suspect
    `
    },
    {
        id: 'R011',
        condition: '(p.kdRatio > 3 OR p.edRatio > 4) AND p.scorePerMinute < 200'
    },
    {
        id: 'R012',
        condition: 'p.timePlayed < 3000 AND p.wins > 50'
    },
    {
        id: 'R013',
        condition: 'p.createdAt >= datetime() - duration("P3D") AND p.wins > 50'
    }
];

async function applyRules() {
    console.log('🧠 Applying detection rules...');
    const start = Date.now();

    for (const rule of RULES) {
        const query =
            rule.rawQuery ||
            `
      MATCH (p:Player)
      WHERE ${rule.condition}
      WITH p
      MATCH (r:DetectionRule {id: "${rule.id}"})
      MERGE (p)-[:MATCHED_RULE]->(r)
      SET p:Suspect
    `;

        try {
            await session.run(query);
            console.log(`✅ Rule ${rule.id} applied.`);
        } catch (err) {
            console.error(`❌ Failed to apply rule ${rule.id}:`, err);
        }
    }

    const end = Date.now();
    console.log(
        `🏁 All rules applied in ${((end - start) / 1000).toFixed(2)}s`
    );

    await session.close();
    await driver.close();
}

applyRules().catch(console.error);
