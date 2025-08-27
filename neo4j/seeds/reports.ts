import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

export async function createReports(
    players: any[],
    matches: any[],
    count = 100
) {
    const session = driver.session();
    const txc = session.beginTransaction();
    for (let i = 0; i < count; i++) {
        const reporter = faker.helpers.arrayElement(players);
        let reported;
        do {
            reported = faker.helpers.arrayElement(players);
        } while (reported.id === reporter.id);
        const match = faker.helpers.arrayElement(matches);
        await txc.run(
            `MATCH (a:Player {id: $reporterId}), (b:Player {id: $reportedId}), (m:Match {id: $matchId})
       CREATE (a)-[:REPORTED {reason: $reason, timestamp: datetime($timestamp), strength: $strength}]->(b)
       CREATE (r:Report {id: $id, reason: $reason, timestamp: datetime($timestamp)})
       CREATE (b)-[:RECEIVED_REPORT]->(r)
       CREATE (m)-[:HAS_REPORT]->(r)`,
            {
                id: faker.string.uuid(),
                reporterId: reporter.id,
                reportedId: reported.id,
                matchId: match.id,
                reason: faker.helpers.arrayElement([
                    'Aimbot',
                    'Wallhack',
                    'Toxic',
                    'Griefing'
                ]),
                timestamp: faker.date.recent({ days: 30 }).toISOString(),
                strength: faker.number.float({ min: 0.1, max: 0.4 })
            }
        );
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${count} reports criados no Neo4j`);
}
