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
        query: `MATCH (p:Player) WHERE p.kdRatio > 5 SET p:Suspect`
    },
    {
        id: 'R002',
        query: `MATCH (p:Player) WHERE p.headshots IS NOT NULL AND p.shots IS NOT NULL AND toFloat(p.headshots)/p.shots > 0.6 SET p:Suspect`
    },
    {
        id: 'R003',
        query: `MATCH (p:Player) WHERE p.scorePerMinute > 700 SET p:Suspect`
    },
    {
        id: 'R004',
        query: `MATCH (p:Player) WHERE p.kills > p.shots SET p:Suspect`
    },
    {
        id: 'R005',
        query: `MATCH (p:Player) WHERE p.timePlayed < 600 AND p.kills > 500 SET p:Suspect`
    },
    {
        id: 'R006',
        query: `MATCH (p:Player)-[:CONNECTED_FROM]->(l:Location) WITH p, COUNT(DISTINCT l) AS locs WHERE locs > 1 SET p:Suspect`
    },
    {
        id: 'R007',
        query: `MATCH (p:Player)-[:USES_INPUT]->(d:InputDevice) WITH p, COUNT(DISTINCT d) AS devices WHERE devices > 1 SET p:Suspect`
    },
    {
        id: 'R008',
        query: `MATCH (p:Player)-[:USES_INPUT]->(d:InputDevice {type: "Controller"}) WHERE p.headshots IS NOT NULL AND p.shots IS NOT NULL AND toFloat(p.headshots)/p.shots > 0.5 SET p:Suspect`
    },
    {
        id: 'R009',
        query: `MATCH (p:Player)-[:USED_HARDWARE]->(h:Hardware)<-[:USED_HARDWARE]-(b:Player)-[:BANNED_IN]->(:Ban) WHERE p <> b WITH p, COUNT(DISTINCT b) AS bannedCount WHERE bannedCount >= 5 SET p:Suspect`
    },
    {
        id: 'R010',
        query: `MATCH (p:Player)-[:HAS_REPORT]->(r:Report) WHERE r.timestamp >= datetime() - duration('P7D') WITH p, COUNT(r) AS reports WHERE reports > 15 SET p:Suspect`
    },
    {
        id: 'R011',
        query: `MATCH (p:Player) WHERE (p.kdRatio > 3 OR p.edRatio > 4) AND p.scorePerMinute < 200 SET p:Suspect`
    },
    {
        id: 'R012',
        query: `MATCH (p:Player) WHERE p.timePlayed < 3000 AND p.wins > 50 SET p:Suspect`
    },
    {
        id: 'R013',
        query: `MATCH (p:Player) WHERE p.createdAt >= datetime() - duration('P3D') AND p.wins > 50 SET p:Suspect`
    }
];

async function applyRules() {
    console.log('🧠 Applying detection rules...');
    const start = Date.now();

    for (const rule of RULES) {
        try {
            await session.run(rule.query);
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
