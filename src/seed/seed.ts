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

    for (let i = 0; i < 1000; i++) {
        const playerId = `player-${i}-${Date.now()}`;
        const playerName = playerNames[i];
        const platform = getRandom(platforms);
        const kills = faker.number.int({ min: 0, max: 149 });
        const deaths = faker.number.int({ min: 0, max: 20 });
        const kdRatio =
            deaths === 0 ? kills : parseFloat((kills / deaths).toFixed(2));
        const headshots = faker.number.int({ min: 0, max: kills });
        const shots = faker.number.int({ min: kills, max: kills + 1000 });
        const scorePerMinute = faker.number.int({ min: 0, max: 800 });
        const timePlayed = faker.number.int({ min: 0, max: 10000 });

        const queries: string[] = [];

        // Player node with performance metrics
        queries.push(`
            MERGE (p:Player {id: "${playerId}", name: "${playerName}"})
            SET p.kills = ${kills},
                p.deaths = ${deaths},
                p.kdRatio = ${kdRatio},
                p.headshots = ${headshots},
                p.shots = ${shots},
                p.scorePerMinute = ${scorePerMinute},
                p.timePlayed = ${timePlayed}
        `);

        // Weapons used by player (1 to 4 weapons)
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

        // Primary location
        const primaryLocation = getRandom(locations).name;
        queries.push(`
            MERGE (l1:Location {country: "${primaryLocation}"})
            MERGE (p)-[:CONNECTED_FROM]->(l1)
        `);

        // Randomly add multiple additional locations (10% chance)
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

        // Platform node
        queries.push(`
            MERGE (pl:Platform {name: "${platform}"})
            MERGE (p)-[:PLAYS_ON]->(pl)
        `);

        // Primary input device
        const input = getRandom(inputDevices);
        queries.push(`
            MERGE (id1:InputDevice {type: "${input}"})
            MERGE (p)-[:USES_INPUT]->(id1)
        `);

        // Randomly add multiple additional input devices (10% chance)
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

        // Hardware node
        if (Math.random() < 0.8) {
            queries.push(`
                MERGE (h:Hardware {spec: "Intel i7 + RTX 3070"})
                MERGE (p)-[:USED_HARDWARE]->(h)
            `);
        }

        // Report node
        if (Math.random() < 0.15) {
            queries.push(`
                CREATE (r:Report {timestamp: datetime()})
                MERGE (p)-[:HAS_REPORT]->(r)
            `);
        }

        // Ban node
        if (Math.random() < 0.165) {
            queries.push(`
                CREATE (b:Ban {timestamp: datetime()})
                MERGE (p)-[:BANNED_IN]->(b)
            `);
        }

        await session.executeWrite(tx => tx.run(queries.join('\n')));
    }

    const end = Date.now();
    const duration = ((end - start) / 1000).toFixed(2);
    console.log(`✅ Seed completed successfully in ${duration}s`);

    await session.close();
    await driver.close();
}

runSeed().catch(console.error);
