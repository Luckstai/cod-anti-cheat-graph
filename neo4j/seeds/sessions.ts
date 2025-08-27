import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

interface SessionSeed {
    id: string;
    playerId: string;
    loginTime: string;
    logoutTime: string;
    ipAddress: string;
    locationId: string;
    userAgent: string;
    inputDevice: string;
    headsetConnected: boolean;
    inputDeviceConfig: string;
    peripheralSnapshot: string;
}

export async function createSessions(
    players: any[],
    locations: any[],
    count = 2000
) {
    const session = driver.session();
    const sessions: SessionSeed[] = [];

    for (let i = 0; i < count; i++) {
        const player = faker.helpers.arrayElement(players);
        const location = faker.helpers.arrayElement(locations);
        const loginTime = faker.date.recent({ days: 30 });
        const logoutTime = new Date(
            loginTime.getTime() +
                faker.number.int({ min: 1800000, max: 7200000 })
        );

        sessions.push({
            id: faker.string.uuid(),
            playerId: player.id,
            loginTime: loginTime.toISOString(),
            logoutTime: logoutTime.toISOString(),
            ipAddress: faker.internet.ip(),
            locationId: location.id,
            userAgent: faker.internet.userAgent(),
            inputDevice: faker.helpers.arrayElement([
                'Keyboard+Mouse',
                'Controller'
            ]),
            headsetConnected: faker.datatype.boolean(0.7),
            inputDeviceConfig: JSON.stringify({
                sensitivity: faker.number.int({ min: 1, max: 20 }),
                dpi: faker.number.int({ min: 400, max: 3200 }),
                pollingRate: faker.number.int({ min: 125, max: 1000 })
            }),
            peripheralSnapshot: JSON.stringify({
                mouse: faker.commerce.productName(),
                keyboard: faker.commerce.productName(),
                headset: faker.commerce.productName()
            })
        });
    }
    const txc = session.beginTransaction();
    for (const sess of sessions) {
        await txc.run(
            `MATCH (p:Player {id: $playerId}), (l:Location {id: $locationId})
       CREATE (s:Session {
         id: $id,
         loginTime: datetime($loginTime),
         logoutTime: datetime($logoutTime),
         ipAddress: $ipAddress,
         userAgent: $userAgent,
         inputDevice: $inputDevice,
         headsetConnected: $headsetConnected,
         inputDeviceConfig: $inputDeviceConfig,
         peripheralSnapshot: $peripheralSnapshot
       })
       CREATE (p)-[:IN_SESSION]->(s)
       CREATE (s)-[:CONNECTED_FROM]->(l)`,
            sess
        );
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${sessions.length} sessions criadas no Neo4j`);
    return sessions;
}
