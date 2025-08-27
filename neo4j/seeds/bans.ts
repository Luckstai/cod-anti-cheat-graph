import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

export async function createBans(players: any[], count = 20) {
    const session = driver.session();
    const txc = session.beginTransaction();
    for (let i = 0; i < count; i++) {
        const player = faker.helpers.arrayElement(players);
        await txc.run(
            `MATCH (p:Player {id: $playerId})
       CREATE (b:Ban {id: $id, reason: $reason, timestamp: datetime($timestamp), durationHours: $durationHours, appealStatus: $appealStatus})
       CREATE (p)-[:BANNED]->(b)`,
            {
                id: faker.string.uuid(),
                playerId: player.id,
                reason: faker.helpers.arrayElement([
                    'Toxic Behavior',
                    'Team Killing',
                    'Exploiting',
                    'Inappropriate Language',
                    'Griefing'
                ]),
                timestamp: faker.date.recent({ days: 30 }).toISOString(),
                durationHours: faker.number.int({ min: 24, max: 168 }),
                appealStatus: faker.helpers.arrayElement([
                    'Pending',
                    'Approved',
                    'Rejected',
                    'Expired'
                ])
            }
        );
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${count} bans criados no Neo4j`);
}
