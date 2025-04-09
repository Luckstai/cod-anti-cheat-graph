import { createReadStream } from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import neo4j from 'neo4j-driver';
import { generateCypherSetFromWeapon } from '../utils/cypher.utils';
import { faker } from '@faker-js/faker';
import * as dotenv from 'dotenv';

dotenv.config();

const NEO4J_URI = process.env.URI!;
const NEO4J_USER = process.env.NEO4J_USER!;
const NEO4J_PASSWORD = process.env.NEO4J_PASSWORD!;

const driver = neo4j.driver(
    NEO4J_URI,
    neo4j.auth.basic(NEO4J_USER, NEO4J_PASSWORD)
);
const session = driver.session();

const getRandom = <T>(arr: T[]): T =>
    arr[Math.floor(Math.random() * arr.length)];

const getRandomSubset = <T>(arr: T[], min: number, max: number): T[] => {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    const count = faker.number.int({ min, max });
    return shuffled.slice(0, count);
};

const readCSV = async (filePath: string): Promise<any[]> => {
    const fullPath = path.join(__dirname, '..', filePath);
    const stream = createReadStream(fullPath);
    const rl = readline.createInterface({ input: stream });
    const result: any[] = [];

    let headers: string[] = [];
    for await (const line of rl) {
        const row = line.split(',');
        if (!headers.length) {
            headers = row;
        } else {
            const entry: any = {};
            row.forEach((val, idx) => {
                entry[headers[idx]] = val;
            });
            result.push(entry);
        }
    }
    return result;
};

const generateUniqueNames = (count: number): string[] => {
    const names = new Set<string>();
    while (names.size < count) {
        names.add(faker.person.fullName());
    }
    return [...names];
};

async function runSeed() {
    console.log('🚀 Starting Neo4j seed...');

    const start = Date.now();

    const weapons = await readCSV('seed/data/weapons.csv');
    const locations = await readCSV('seed/data/locations.csv');
    const platforms = ['PC', 'PS5', 'Xbox'];
    const inputDevices = ['Keyboard', 'Mouse', 'Controller'];
    const playerNames = generateUniqueNames(1000);
    const PRO_PLAYER_COUNT = 25;
    let proPlayerGenerated = 0;

    for (let i = 0; i < 1000; i++) {
        const playerId = `player-${i}-${Date.now()}`;
        const playerName = playerNames[i];
        const platform = getRandom(platforms);
        const isProPlayer = proPlayerGenerated < PRO_PLAYER_COUNT;
        if (isProPlayer) proPlayerGenerated++;

        const kills = isProPlayer
            ? faker.number.int({ min: 30, max: 60 })
            : faker.number.int({ min: 0, max: 149 });
        const deaths = isProPlayer
            ? faker.number.int({ min: 10, max: 20 })
            : faker.number.int({ min: 0, max: 20 });
        const assists = isProPlayer
            ? faker.number.int({ min: 10, max: 50 })
            : faker.number.int({ min: 0, max: 100 });
        const kdRatio =
            deaths === 0 ? kills : parseFloat((kills / deaths).toFixed(2));
        const edRatio =
            deaths === 0
                ? kills + assists
                : parseFloat(((kills + assists) / deaths).toFixed(2));
        const headshots = faker.number.int({ min: 0, max: kills });
        const shots = faker.number.int({ min: kills, max: kills + 1000 });
        const scorePerMinute = isProPlayer
            ? faker.number.int({ min: 500, max: 700 })
            : faker.number.int({ min: 0, max: 800 });
        const timePlayed = isProPlayer
            ? faker.number.int({ min: 3000, max: 10000 })
            : faker.number.int({ min: 0, max: 10000 });

        const queries: string[] = [];

        queries.push(`
      MERGE (p:Player {id: "${playerId}", name: "${playerName}"})
      SET p.kills = ${kills},
          p.assists = ${assists},
          p.deaths = ${deaths},
          p.kdRatio = ${kdRatio},
          p.edRatio = ${edRatio},
          p.headshots = ${headshots},
          p.shots = ${shots},
          p.scorePerMinute = ${scorePerMinute},
          p.timePlayed = ${timePlayed}
          ${isProPlayer ? ', p:ProPlayer' : ''}
    `);

        const weaponsUsed = getRandomSubset(weapons, 1, 4);
        weaponsUsed.forEach((weapon, index) => {
            const setWeaponProps = generateCypherSetFromWeapon(weapon);
            const varName = `w${index}`;
            queries.push(`
        MERGE (${varName}:Weapon {name: "${weapon.name}"})
        SET ${setWeaponProps.replace(/w/g, varName)}
        MERGE (p)-[:USED]->(${varName})
      `);
        });

        const primaryLocation = getRandom(locations).name;
        queries.push(`
      MERGE (l1:Location {country: "${primaryLocation}"})
      MERGE (p)-[:CONNECTED_FROM]->(l1)
    `);

        if (Math.random() < 0.1) {
            const extraLocations = getRandomSubset(
                locations.filter(loc => loc.name !== primaryLocation),
                1,
                9
            );
            extraLocations.forEach((loc, i) => {
                queries.push(`
          MERGE (lx${i}:Location {country: "${loc.name}"})
          MERGE (p)-[:CONNECTED_FROM]->(lx${i})
        `);
            });
        }

        queries.push(`
      MERGE (pl:Platform {name: "${platform}"})
      MERGE (p)-[:PLAYS_ON]->(pl)
    `);

        const input = getRandom(inputDevices);
        queries.push(`
      MERGE (id1:InputDevice {type: "${input}"})
      MERGE (p)-[:USES_INPUT]->(id1)
    `);

        if (Math.random() < 0.1) {
            const extraInputs = getRandomSubset(
                inputDevices.filter(dev => dev !== input),
                1,
                2
            );
            extraInputs.forEach((dev, i) => {
                queries.push(`
          MERGE (idx${i}:InputDevice {type: "${dev}"})
          MERGE (p)-[:USES_INPUT]->(idx${i})
        `);
            });
        }

        if (Math.random() < 0.8) {
            queries.push(`
        MERGE (h:Hardware {spec: "Intel i7 + RTX 3070"})
        MERGE (p)-[:USED_HARDWARE]->(h)
      `);
        }

        if (Math.random() < 0.15) {
            queries.push(`
        CREATE (r:Report {timestamp: datetime()})
        MERGE (p)-[:HAS_REPORT]->(r)
      `);
        }

        if (Math.random() < 0.165) {
            queries.push(`
        CREATE (b:Ban {timestamp: datetime()})
        MERGE (p)-[:BANNED_IN]->(b)
      `);
        }

        await session.executeWrite(tx => tx.run(queries.join('\n')));
    }

    // Detection Rules
    const detectionRules = [
        {
            id: 'R001',
            description: 'KD ratio greater than 5',
            type: 'performance',
            severity: 3,
            active: true
        },
        {
            id: 'R002',
            description: 'Headshots over 60% of total shots',
            type: 'aimbot',
            severity: 3,
            active: true
        },
        {
            id: 'R003',
            description: 'Score per minute above 700',
            type: 'performance',
            severity: 2,
            active: true
        },
        {
            id: 'R004',
            description: 'Kills greater than total shots',
            type: 'inconsistency',
            severity: 3,
            active: true
        },
        {
            id: 'R005',
            description: 'Kills above 500 with time played under 10 minutes',
            type: 'suspicious_activity',
            severity: 3,
            active: true
        },
        {
            id: 'R006',
            description: 'Connected from more than 1 location',
            type: 'vpn',
            severity: 2,
            active: true
        },
        {
            id: 'R007',
            description: 'Uses more than 1 input device',
            type: 'input_swap',
            severity: 1,
            active: true
        }
    ];

    for (const rule of detectionRules) {
        await session.executeWrite(tx =>
            tx.run(
                `MERGE (r:DetectionRule {id: $id})
                 SET r.description = $description,
                     r.type = $type,
                     r.severity = $severity,
                     r.active = $active`,
                rule
            )
        );
    }

    const end = Date.now();
    const duration = ((end - start) / 1000).toFixed(2);
    console.log(`✅ Seed completed successfully in ${duration}s`);

    await session.close();
    await driver.close();
}

runSeed().catch(console.error);
