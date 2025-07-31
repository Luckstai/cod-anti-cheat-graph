import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

interface MatchSeed {
    id: string;
    startTime: Date;
    endTime: Date;
    durationSeconds: number;
}

export async function createMatches(count = 100) {
    const session = driver.session();
    const matches: MatchSeed[] = [];
    for (let i = 0; i < count; i++) {
        const duration = faker.number.int({ min: 900, max: 2400 });
        const start = faker.date.recent({ days: 30 });
        matches.push({
            id: faker.string.uuid(),
            startTime: start,
            endTime: new Date(start.getTime() + duration * 1000),
            durationSeconds: duration
        });
    }
    const txc = session.beginTransaction();
    for (const match of matches) {
        await txc.run(
            `CREATE (m:Match {
        id: $id,
        startTime: datetime($startTime),
        endTime: datetime($endTime),
        durationSeconds: $durationSeconds
      })`,
            {
                ...match,
                startTime: match.startTime.toISOString(),
                endTime: match.endTime.toISOString()
            }
        );
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${matches.length} matches criadas no Neo4j`);
    return matches;
}
