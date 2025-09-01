// seedNeo4j.ts — com KD por partida, agregados globais e catálogo de Regras
// Execução sugerida: pnpm run seed:neo4j  (ou)  ts-node neo4j/seeds/seed.ts

import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

// -----------------------------------------------------------------------------
// Configurações
// -----------------------------------------------------------------------------
const CONFIG = {
    totalPlayers: 500,
    totalMatches: 120,
    timeSpanDays: 30,
    matches: {
        matchesPerDay: { min: 2, max: 6 },
        durationMinutes: { min: 15, max: 40 }
    }
};

// -----------------------------------------------------------------------------
// Tipos
// -----------------------------------------------------------------------------
export type Behavior =
    | 'highPerformers'
    | 'inconsistent'
    | 'subtle'
    | 'temporal'
    | 'normal';

export interface PlayerSeed {
    id: string;
    username: string;
    name: string;
    level: number;
    prestige: number;
    xp: number;
    playerType: 'common' | 'pro' | 'bot';
    inputDevice: 'Keyboard+Mouse' | 'Controller';
    platform: 'Xbox' | 'Playstation' | 'Steam' | 'Battle.net' | 'Game Pass';
    region: 'Americas' | 'Europe' | 'Asia';
    behaviorPattern: Behavior;
    timePlayed: number; // horas totais
    createdAt: string; // ISO
}

export interface MatchSeed {
    id: string;
    startTime: Date;
    endTime: Date;
    durationMinutes: number;
    matchType: 'Battle Royale' | 'Resurgence' | 'Plunder' | 'Clash';
    teamMode: 'solos' | 'duos' | 'trios' | 'quads';
    map: string;
}

export type MatchSchedule = {
    startTime: Date;
    endTime: Date;
    durationMinutes: number;
};

// -----------------------------------------------------------------------------
// 1) Constraints / índices
// -----------------------------------------------------------------------------
async function ensureConstraints() {
    const session = driver.session();
    try {
        await session.run(
            `CREATE CONSTRAINT IF NOT EXISTS FOR (p:Player) REQUIRE p.id IS UNIQUE`
        );
        await session.run(
            `CREATE CONSTRAINT IF NOT EXISTS FOR (m:Match)  REQUIRE m.id IS UNIQUE`
        );
        await session.run(
            `CREATE CONSTRAINT IF NOT EXISTS FOR (r:Rule)   REQUIRE r.id IS UNIQUE`
        );
        await session.run(
            `CREATE INDEX IF NOT EXISTS FOR (p:Player) ON (p.username)`
        );
        await session.run(
            `CREATE INDEX IF NOT EXISTS FOR ()-[r:PLAYED_IN]-() ON (r.startTime)`
        );
        // 🔹 índice para acelerar co-squad por teamId
        await session.run(
            `CREATE INDEX IF NOT EXISTS FOR ()-[r:PLAYED_IN]-() ON (r.teamId)`
        );
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 2) Helpers de tempo / schedule
// -----------------------------------------------------------------------------
function generateRealisticMatchTime(dayOffset: number) {
    const base = new Date();
    base.setDate(base.getDate() - dayOffset);

    const hourRanges = [
        { start: 18, end: 22, weight: 0.4 },
        { start: 14, end: 18, weight: 0.3 },
        { start: 22, end: 2, weight: 0.2 }, // overnight
        { start: 2, end: 14, weight: 0.1 }
    ];

    const r = Math.random();
    let cum = 0;
    let chosen = hourRanges[0];
    for (const h of hourRanges) {
        cum += h.weight;
        if (r <= cum) {
            chosen = h;
            break;
        }
    }

    let hour: number;
    if (chosen.start <= chosen.end) {
        hour = faker.number.int({ min: chosen.start, max: chosen.end - 1 });
    } else {
        const overnight = [
            ...Array.from(
                { length: 24 - chosen.start },
                (_, i) => chosen.start + i
            ),
            ...Array.from({ length: chosen.end }, (_, i) => i)
        ];
        hour = faker.helpers.arrayElement(overnight);
    }

    base.setHours(hour, faker.number.int({ min: 0, max: 59 }), 0, 0);
    return base;
}

function distributeMatchesOverTime(): MatchSchedule[] {
    const schedules: MatchSchedule[] = [];
    const totalDays = CONFIG.timeSpanDays;

    for (let day = 0; day < totalDays; day++) {
        const matchesToday = faker.number.int(CONFIG.matches.matchesPerDay);
        for (let i = 0; i < matchesToday; i++) {
            const startTime = generateRealisticMatchTime(day);
            const durationMinutes = faker.number.int(
                CONFIG.matches.durationMinutes
            );
            const endTime = new Date(
                startTime.getTime() + durationMinutes * 60_000
            );
            schedules.push({ startTime, endTime, durationMinutes });
        }
    }

    while (schedules.length < CONFIG.totalMatches) {
        const startTime = generateRealisticMatchTime(
            faker.number.int({ min: 0, max: totalDays })
        );
        const durationMinutes = faker.number.int(
            CONFIG.matches.durationMinutes
        );
        const endTime = new Date(
            startTime.getTime() + durationMinutes * 60_000
        );
        schedules.push({ startTime, endTime, durationMinutes });
    }

    return schedules
        .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
        .slice(0, CONFIG.totalMatches);
}

// -----------------------------------------------------------------------------
// 3) Players
// -----------------------------------------------------------------------------
export async function createPlayers(
    total = CONFIG.totalPlayers
): Promise<PlayerSeed[]> {
    const session = driver.session();

    const platforms: PlayerSeed['platform'][] = [
        'Xbox',
        'Playstation',
        'Steam',
        'Battle.net',
        'Game Pass'
    ];
    const regions: PlayerSeed['region'][] = ['Americas', 'Europe', 'Asia'];
    const behaviors: Behavior[] = [
        'highPerformers',
        'inconsistent',
        'subtle',
        'temporal',
        'normal'
    ];

    const usernames = new Set<string>();
    const rows: PlayerSeed[] = [];

    for (let i = 0; i < total; i++) {
        let username: string;
        let tries = 0;
        do {
            username = faker.internet.username();
            tries++;
            if (tries > 100) username += `_${Date.now()}`;
        } while (usernames.has(username));
        usernames.add(username);

        rows.push({
            id: faker.string.uuid(),
            username,
            name: username,
            level: faker.number.int({ min: 1, max: 1000 }),
            prestige: faker.number.int({ min: 0, max: 20 }),
            xp: faker.number.int({ min: 0, max: 10_000_000 }),
            playerType: faker.helpers.arrayElement(['common', 'pro', 'bot']),
            inputDevice: faker.helpers.arrayElement([
                'Keyboard+Mouse',
                'Controller'
            ]),
            platform: faker.helpers.arrayElement(platforms),
            region: faker.helpers.arrayElement(regions),
            behaviorPattern: faker.helpers.arrayElement(behaviors),
            timePlayed: faker.number.float({
                min: 1,
                max: 400,
                fractionDigits: 2
            }),
            createdAt: faker.date
                .recent({ days: CONFIG.timeSpanDays + 90 })
                .toISOString()
        });
    }

    const cypher = `
    UNWIND $rows AS row
    CREATE (:Player {
      id: row.id,
      username: row.username,
      name: row.name,
      level: row.level,
      prestige: row.prestige,
      xp: row.xp,
      playerType: row.playerType,
      inputDevice: row.inputDevice,
      platform: row.platform,
      region: row.region,
      behaviorPattern: row.behaviorPattern,
      timePlayed: row.timePlayed,
      createdAt: datetime(row.createdAt)
    })`;

    try {
        await session.run(cypher, { rows });
        console.log(`✅ Players criados: ${rows.length}`);
        return rows;
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 4) Matches
// -----------------------------------------------------------------------------
async function createMatchesFromSchedule(
    schedules: MatchSchedule[]
): Promise<MatchSeed[]> {
    const session = driver.session();

    // (usei poucos mapas pra facilitar demos, ajuste se quiser)
    const maps = ['Verdansk', 'Rebirth Island'];
    const matchTypes: MatchSeed['matchType'][] = [
        'Battle Royale',
        'Resurgence',
        'Plunder'
    ];
    const teamModes: MatchSeed['teamMode'][] = [
        'solos',
        'duos',
        'trios',
        'quads'
    ];

    const rows: MatchSeed[] = schedules.map(s => ({
        id: faker.string.uuid(),
        startTime: s.startTime,
        endTime: s.endTime,
        durationMinutes: s.durationMinutes,
        matchType: faker.helpers.arrayElement(matchTypes),
        teamMode: faker.helpers.arrayElement(teamModes),
        map: faker.helpers.arrayElement(maps)
    }));

    const cypher = `
    UNWIND $rows AS row
    CREATE (:Match {
      id: row.id,
      startTime: datetime(row.startTime),
      endTime: datetime(row.endTime),
      durationMinutes: row.durationMinutes,
      matchType: row.matchType,
      teamMode: row.teamMode,
      map: row.map
    })`;

    try {
        await session.run(cypher, {
            rows: rows.map(r => ({
                ...r,
                startTime: r.startTime.toISOString(),
                endTime: r.endTime.toISOString()
            }))
        });
        console.log(`✅ Matches criadas: ${rows.length}`);
        return rows;
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 5) Stats por padrão comportamental
// -----------------------------------------------------------------------------
function generatePlayerStats(behaviorPattern: Behavior) {
    const base = {
        kills: 0,
        deaths: 0,
        headshots: 0,
        accuracy: 0,
        scorePerMinute: 0,
        suspiciousLevel: 0
    } as const;

    switch (behaviorPattern) {
        case 'highPerformers':
            return {
                ...base,
                kills: faker.number.int({ min: 8, max: 20 }),
                deaths: faker.number.int({ min: 1, max: 5 }),
                headshots: faker.number.int({ min: 3, max: 8 }),
                accuracy: faker.number.float({
                    min: 0.6,
                    max: 0.9,
                    fractionDigits: 2
                }),
                scorePerMinute: faker.number.float({
                    min: 200,
                    max: 500,
                    fractionDigits: 2
                }),
                suspiciousLevel: faker.number.float({
                    min: 0.3,
                    max: 0.7,
                    fractionDigits: 2
                })
            };
        case 'inconsistent':
            return {
                ...base,
                kills: faker.number.int({ min: 0, max: 15 }),
                deaths: faker.number.int({ min: 2, max: 12 }),
                headshots: faker.number.int({ min: 0, max: 6 }),
                accuracy: faker.number.float({
                    min: 0.2,
                    max: 0.8,
                    fractionDigits: 2
                }),
                scorePerMinute: faker.number.float({
                    min: 50,
                    max: 300,
                    fractionDigits: 2
                }),
                suspiciousLevel: faker.number.float({
                    min: 0.4,
                    max: 0.8,
                    fractionDigits: 2
                })
            };
        case 'subtle':
            return {
                ...base,
                kills: faker.number.int({ min: 3, max: 12 }),
                deaths: faker.number.int({ min: 2, max: 8 }),
                headshots: faker.number.int({ min: 1, max: 5 }),
                accuracy: faker.number.float({
                    min: 0.4,
                    max: 0.7,
                    fractionDigits: 2
                }),
                scorePerMinute: faker.number.float({
                    min: 100,
                    max: 250,
                    fractionDigits: 2
                }),
                suspiciousLevel: faker.number.float({
                    min: 0.2,
                    max: 0.6,
                    fractionDigits: 2
                })
            };
        case 'temporal':
            return {
                ...base,
                kills: faker.number.int({ min: 5, max: 18 }),
                deaths: faker.number.int({ min: 1, max: 6 }),
                headshots: faker.number.int({ min: 2, max: 7 }),
                accuracy: faker.number.float({
                    min: 0.5,
                    max: 0.8,
                    fractionDigits: 2
                }),
                scorePerMinute: faker.number.float({
                    min: 150,
                    max: 400,
                    fractionDigits: 2
                }),
                suspiciousLevel: faker.number.float({
                    min: 0.3,
                    max: 0.7,
                    fractionDigits: 2
                })
            };
        default:
            return {
                ...base,
                kills: faker.number.int({ min: 0, max: 10 }),
                deaths: faker.number.int({ min: 1, max: 8 }),
                headshots: faker.number.int({ min: 0, max: 4 }),
                accuracy: faker.number.float({
                    min: 0.3,
                    max: 0.6,
                    fractionDigits: 2
                }),
                scorePerMinute: faker.number.float({
                    min: 80,
                    max: 200,
                    fractionDigits: 2
                }),
                suspiciousLevel: faker.number.float({
                    min: 0.1,
                    max: 0.5,
                    fractionDigits: 2
                })
            };
    }
}

// -----------------------------------------------------------------------------
// 6) Helpers para times por match (teamId consistente)
// -----------------------------------------------------------------------------
const TEAM_SIZE: Record<MatchSeed['teamMode'], number> = {
    solos: 1,
    duos: 2,
    trios: 3,
    quads: 4
};

function shuffleInPlace<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function chunk<T>(arr: T[], n: number): T[][] {
    const out: T[][] = [];
    for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
    return out;
}

// -----------------------------------------------------------------------------
// 7) PLAYED_IN — agora com teamId consistente por partida
// -----------------------------------------------------------------------------
async function createPlayedIn(players: PlayerSeed[], matches: MatchSeed[]) {
    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        console.log(
            '🕒 Criando relacionamentos PLAYED_IN (com times consistentes)...'
        );

        for (const m of matches) {
            const playerCount = faker.number.int({ min: 50, max: 150 });
            const participants = faker.helpers.arrayElements(
                players,
                playerCount
            );

            // squads por modo
            const squadSize = TEAM_SIZE[m.teamMode] ?? 1;
            shuffleInPlace(participants);
            const squads = chunk(participants, squadSize);

            // batch mantendo o mesmo teamId por squad
            const batch: any[] = [];
            let teamIndex = 0;
            for (const squad of squads) {
                const teamId = `${m.id}:${teamIndex++}`;
                for (const p of squad) {
                    const s = generatePlayerStats(p.behaviorPattern);
                    batch.push({
                        pid: p.id,
                        mid: m.id,
                        kills: s.kills,
                        deaths: s.deaths,
                        headshots: s.headshots,
                        accuracy: s.accuracy,
                        spm: s.scorePerMinute,
                        sus: s.suspiciousLevel,
                        start: m.startTime.toISOString(),
                        end: m.endTime.toISOString(),
                        dur: m.durationMinutes,
                        pos: faker.number.int({ min: 1, max: 150 }),
                        team: teamId, // 🔸 consistente!
                        teamIndex: teamIndex - 1, // opcional
                        squadSize: squad.length, // opcional
                        loadout: faker.number
                            .int({ min: 1, max: 15 })
                            .toString(),
                        oper: faker.number.int({ min: 1, max: 15 }).toString()
                    });
                }
            }

            await tx.run(
                `
        UNWIND $batch AS row
        MATCH (pl:Player {id: row.pid})
        MATCH (mt:Match  {id: row.mid})
        CREATE (pl)-[:PLAYED_IN {
          kills: row.kills,
          deaths: row.deaths,
          headshots: row.headshots,
          accuracy: row.accuracy,
          scorePerMinute: row.spm,
          suspiciousLevel: row.sus,
          startTime: datetime(row.start),
          endTime: datetime(row.end),
          durationMinutes: row.dur,
          position: row.pos,
          teamId: row.team,
          teamIndex: row.teamIndex,
          squadSize: row.squadSize,
          loadoutUsed: row.loadout,
          operatorUsed: row.oper,
          kd: CASE WHEN row.deaths = 0 THEN toFloat(row.kills)
                   ELSE toFloat(row.kills)/toFloat(row.deaths) END
        }]->(mt)
        `,
                { batch }
            );
        }

        await tx.commit();
        console.log('✅ PLAYED_IN prontos (com times por partida).');
    } catch (e) {
        await tx.rollback();
        throw e;
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 8) Reports / Bans
// -----------------------------------------------------------------------------
async function createReports(
    players: PlayerSeed[],
    matches: MatchSeed[],
    total = 2000
) {
    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        for (let i = 0; i < total; i++) {
            const reporter = faker.helpers.arrayElement(players);
            const reported = faker.helpers.arrayElement(
                players.filter(x => x.id !== reporter.id)
            );
            const match = faker.helpers.arrayElement(matches);
            await tx.run(
                `
        MATCH (a:Player {id:$rep})
        MATCH (b:Player {id:$sus})
        MATCH (m:Match  {id:$mid})
        CREATE (a)-[:REPORTED {
          reason:$reason, timestamp: datetime($ts), matchTime:$matchTime,
          evidence:$evidence, severity:$severity, reviewed:$reviewed, actionTaken:$action
        }]->(b)
        CREATE (a)-[:REPORTED_IN_MATCH]->(m)
        `,
                {
                    rep: reporter.id,
                    sus: reported.id,
                    mid: match.id,
                    reason: faker.helpers.arrayElement([
                        'Aimbot',
                        'Wallhack',
                        'Speedhack',
                        'Toxic Behavior',
                        'Team Killing',
                        'Griefing',
                        'Exploiting'
                    ]),
                    ts: faker.date
                        .between({ from: match.startTime, to: match.endTime })
                        .toISOString(),
                    matchTime: faker.number.int({
                        min: 0,
                        max: match.durationMinutes * 60
                    }),
                    evidence: faker.lorem.sentence(),
                    severity: faker.helpers.arrayElement([
                        'low',
                        'medium',
                        'high'
                    ]),
                    reviewed: faker.datatype.boolean(0.3),
                    action: faker.helpers.arrayElement([
                        'none',
                        'warning',
                        'temp_ban',
                        'perm_ban'
                    ])
                }
            );
        }
        await tx.commit();
        return total;
    } catch (e) {
        await tx.rollback();
        throw e;
    } finally {
        await session.close();
    }
}

async function createBans(players: PlayerSeed[], total = 100) {
    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        for (let i = 0; i < total; i++) {
            const p = faker.helpers.arrayElement(players);
            await tx.run(
                `
        MATCH (pl:Player {id:$pid})
        MERGE (pl)-[:BANNED { type:$type, reason:$reason, timestamp: datetime($ts), durationDays:$days }]->(:Ban {id:$bid})
        `,
                {
                    pid: p.id,
                    bid: faker.string.uuid(),
                    type: faker.helpers.arrayElement(['temp', 'perm']),
                    reason: faker.helpers.arrayElement([
                        'cheat',
                        'toxicity',
                        'exploit'
                    ]),
                    ts: faker.date
                        .recent({ days: CONFIG.timeSpanDays })
                        .toISOString(),
                    days: faker.number.int({ min: 1, max: 90 })
                }
            );
        }
        await tx.commit();
        return total;
    } catch (e) {
        await tx.rollback();
        throw e;
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 9) Sessions / Purchases / Inventory / Events
// -----------------------------------------------------------------------------
async function createSessions(players: PlayerSeed[], total = 24000) {
    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        for (let i = 0; i < total; i++) {
            const p = faker.helpers.arrayElement(players);
            const login = faker.date.recent({ days: CONFIG.timeSpanDays });
            const logout = new Date(
                login.getTime() +
                    faker.number.int({ min: 30, max: 180 }) * 60_000
            );
            await tx.run(
                `
        MATCH (pl:Player {id:$pid})
        MERGE (l:Location {id:$locId}) ON CREATE SET l.city=$city, l.country=$country, l.region=$region
        CREATE (pl)-[:IN_SESSION {
          loginTime:datetime($login), logoutTime:datetime($logout), durationMinutes:$dur,
          ipAddress:$ip, userAgent:$ua, headsetConnected:$headset, inputDeviceConfig:$inputCfg
        }]->(l)
        `,
                {
                    pid: p.id,
                    locId: faker.number.int({ min: 1, max: 200 }).toString(),
                    city: faker.location.city(),
                    country: faker.location.country(),
                    region: p.region,
                    login: login.toISOString(),
                    logout: logout.toISOString(),
                    dur: Math.floor(
                        (logout.getTime() - login.getTime()) / 60_000
                    ),
                    ip: faker.internet.ip(),
                    ua: faker.internet.userAgent(),
                    headset: faker.datatype.boolean(0.7),
                    inputCfg: JSON.stringify({
                        sensitivity: faker.number.int({ min: 1, max: 20 }),
                        dpi: faker.number.int({ min: 400, max: 3200 }),
                        pollingRate: faker.number.int({ min: 125, max: 1000 })
                    })
                }
            );
        }
        await tx.commit();
        return total;
    } catch (e) {
        await tx.rollback();
        throw e;
    } finally {
        await session.close();
    }
}

async function createPurchases(players: PlayerSeed[], total = 10000) {
    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        for (let i = 0; i < total; i++) {
            const p = faker.helpers.arrayElement(players);
            await tx.run(
                `
        MATCH (pl:Player {id:$pid})
        CREATE (pl)-[:PURCHASED { item:$item, amount:$amount, currency:$currency, at: datetime($at) }]->(:Store {id:$storeId})
        `,
                {
                    pid: p.id,
                    item: faker.commerce.productName(),
                    amount: faker.number.float({
                        min: 1,
                        max: 100,
                        fractionDigits: 2
                    }),
                    currency: 'USD',
                    at: faker.date
                        .recent({ days: CONFIG.timeSpanDays })
                        .toISOString(),
                    storeId: faker.number.int({ min: 1, max: 50 }).toString()
                }
            );
        }
        await tx.commit();
        return total;
    } catch (e) {
        await tx.rollback();
        throw e;
    } finally {
        await session.close();
    }
}

async function createInventory(players: PlayerSeed[], total = 24000) {
    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        for (let i = 0; i < total; i++) {
            const p = faker.helpers.arrayElement(players);
            await tx.run(
                `
        MATCH (pl:Player {id:$pid})
        CREATE (pl)-[:HAS_ITEM {qty:$qty}]->(:Item { id:$itemId, name:$name, rarity:$rar })
        `,
                {
                    pid: p.id,
                    qty: faker.number.int({ min: 1, max: 3 }),
                    itemId: faker.string.uuid(),
                    name: faker.commerce.product(),
                    rar: faker.helpers.arrayElement([
                        'common',
                        'rare',
                        'epic',
                        'legendary'
                    ])
                }
            );
        }
        await tx.commit();
        return total;
    } catch (e) {
        await tx.rollback();
        throw e;
    } finally {
        await session.close();
    }
}

async function createMatchEvents(
    matches: MatchSeed[],
    players: PlayerSeed[],
    perMatch = 100
) {
    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        let created = 0;
        for (const m of matches) {
            for (let i = 0; i < perMatch; i++) {
                const p = faker.helpers.arrayElement(players);
                const t = faker.date.between({
                    from: m.startTime,
                    to: m.endTime
                });
                await tx.run(
                    `
          MATCH (pl:Player {id:$pid})
          MATCH (mt:Match  {id:$mid})
          CREATE (pl)-[:PERFORMED { type:$type, ts: datetime($ts), value:$value }]->(mt)
          `,
                    {
                        pid: p.id,
                        mid: m.id,
                        type: faker.helpers.arrayElement([
                            'kill',
                            'death',
                            'headshot',
                            'longshot',
                            'airstrike',
                            'selfrevive',
                            'dubious_move'
                        ]),
                        ts: t.toISOString(),
                        value: faker.number.float({
                            min: 0,
                            max: 1,
                            fractionDigits: 3
                        })
                    }
                );
                created++;
            }
        }
        await tx.commit();
        return created;
    } catch (e) {
        await tx.rollback();
        throw e;
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 10) Agregados globais (Player)
// -----------------------------------------------------------------------------
async function persistPlayerAggregates() {
    const session = driver.session();
    try {
        await session.run(`
      MATCH (p:Player)-[r:PLAYED_IN]->(:Match)
      WITH p,
           count(r)              AS matches,
           sum(r.kills)          AS K,
           sum(r.deaths)         AS D,
           sum(r.headshots)      AS HS,
           avg(r.accuracy)       AS ACC,
           avg(r.scorePerMinute) AS SPM
      SET p.matchesAgg   = matches,
          p.killsAgg     = K,
          p.deathsAgg    = D,
          p.kdAgg        = CASE WHEN D = 0 THEN toFloat(K) ELSE toFloat(K)/toFloat(D) END,
          p.headshotsAgg = HS,
          p.hsRateAgg    = CASE WHEN K = 0 THEN 0.0 ELSE toFloat(HS)/toFloat(K) END,
          p.accAvg       = ACC,
          p.spmAvg       = SPM
      RETURN count(p) AS playersUpdated
    `);
        console.log('✅ Aggregates persistidos nos Players');
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 11) Catálogo de Regras (:Rule) — apenas tipos 'heuristic' e 'gds'
// -----------------------------------------------------------------------------
async function createRulesCatalog() {
    const session = driver.session();
    try {
        await session.run(`
      CREATE CONSTRAINT rule_id_unique IF NOT EXISTS
      FOR (r:Rule) REQUIRE r.id IS UNIQUE
    `);

        const rows = [
            // Heuristics
            {
                id: 'RULE_HEUR_KD_GE_6',
                title: 'KD Global ≥ 6 (min 8 partidas)',
                type: 'heuristic',
                description: 'Outlier de KD global persistido em Player.kdAgg',
                metric: 'kdAgg',
                window: 'all',
                version: 'v1',
                params: { minKD: 6.0, minMatches: 8 },
                tags: ['player-agg', 'performance']
            },
            {
                id: 'RULE_HEUR_HSR_GE_0_6',
                title: 'Headshot Rate ≥ 0.6 (min 60 kills)',
                type: 'heuristic',
                description: 'Proporção headshots/kills anormal',
                metric: 'hsRateAgg',
                window: 'all',
                version: 'v1',
                params: { minHSRate: 0.6, minKills: 60 },
                tags: ['player-agg', 'aim']
            },
            {
                id: 'RULE_HEUR_ACC_AVG_GE_0_8',
                title: 'Accuracy Média ≥ 0.8 (min 10 partidas)',
                type: 'heuristic',
                description: 'Acurácia média alta e consistente',
                metric: 'accAvg',
                window: 'all',
                version: 'v1',
                params: { minAcc: 0.8, minMatches: 10 },
                tags: ['player-agg', 'aim']
            },
            {
                id: 'RULE_HEUR_SPM_AVG_GE_350',
                title: 'SPM Médio ≥ 350 (min 10 partidas)',
                type: 'heuristic',
                description: 'Ritmo de pontuação anormal',
                metric: 'spmAvg',
                window: 'all',
                version: 'v1',
                params: { minSPM: 350.0, minMatches: 10 },
                tags: ['player-agg', 'scoring']
            },
            {
                id: 'RULE_HEUR_KD_SPIKE_48H_GE_2X',
                title: 'Spike KD 48h ≥ 2× baseline',
                type: 'heuristic',
                description: 'KD das últimas 48h pelo menos 2× o KD global',
                metric: 'kd48h/kdSpike48h',
                window: '48h',
                version: 'v1',
                params: { minRatio: 2.0, minMatchesAll: 10, minMatchesNew: 3 },
                tags: ['temporal', 'spike', 'performance']
            },
            {
                id: 'RULE_HEUR_REPORTS_WINDOW_GE_5',
                title: '≥ 5 reports em 7 dias',
                type: 'heuristic',
                description: 'Sinal social de múltiplas denúncias recentes',
                metric: 'reports(7d)',
                window: '7d',
                version: 'v1',
                params: { minReports: 5 },
                tags: ['social', 'reports']
            },
            {
                id: 'RULE_HEUR_NEW_ACCOUNT_STRONG',
                title: 'Conta nova com performance alta',
                type: 'heuristic',
                description: 'Conta recente ou poucas horas com KD elevado',
                metric: 'kdAgg',
                window: '7d',
                version: 'v1',
                params: {
                    hoursMax: 5.0,
                    minKD: 3.0,
                    minMatches: 5,
                    newerThanDays: 7
                },
                tags: ['smurf', 'onboarding']
            },

            // GDS
            {
                id: 'RULE_GDS_PAGERANK_P98',
                title: 'PageRank ≥ p98 (REPORTED, 7d)',
                type: 'gds',
                description:
                    'Top 2% por PageRank na rede de REPORTED (peso=severidade) em janela de 7 dias',
                metric: 'prReports_v1',
                window: '7d',
                version: 'v1',
                params: { percentile: 0.98 },
                tags: ['gds', 'centrality', 'reports']
            },
            {
                id: 'RULE_GDS_PAGERANK_P99',
                title: 'PageRank ≥ p99 (REPORTED, 7d)',
                type: 'gds',
                description:
                    'Top 1% por PageRank na rede de REPORTED (peso=severidade) em 7 dias',
                metric: 'prReports_v1',
                window: '7d',
                version: 'v1',
                params: { percentile: 0.99 },
                tags: ['gds', 'centrality', 'reports']
            },
            {
                id: 'RULE_GDS_COMMUNITY_HOT',
                title: 'Comunidade co-squad quente (Louvain)',
                type: 'gds',
                description:
                    'Comunidades com concentração de suspeitos em co-squad',
                metric: 'comCoSquad_v1',
                window: 'all',
                version: 'v1',
                params: { minSuspectsInCommunity: 5 },
                tags: ['gds', 'community', 'co-squad']
            },
            {
                id: 'RULE_GDS_SIM_TO_SUSPECT',
                title: 'Similar a suspeitos (FastRP+kNN)',
                type: 'gds',
                description:
                    'Jogadores com alta similaridade para suspeitos (co-squad)',
                metric: 'SIMILAR_TO.sim',
                window: 'all',
                version: 'v1',
                params: { similarityCutoff: 0.9, topK: 10 },
                tags: ['gds', 'knn', 'similarity']
            },
            {
                id: 'RULE_GDS_LOC_HOP_24H_GE_3',
                title: 'Location hopping 24h ≥ 3',
                type: 'gds',
                description:
                    'Grau alto em Player–Location nas últimas 24h (trocas de país/cidade)',
                metric: 'degLoc24h_v1',
                window: '24h',
                version: 'v1',
                params: { minDegree: 3 },
                tags: ['gds', 'mobility', 'vpn']
            }
        ];

        // armazena params como string JSON (propriedade de nó não aceita Map)
        const rowsWithJson = rows.map(r => ({
            ...r,
            paramsJson: r.params ? JSON.stringify(r.params) : null
        }));

        await session.run(
            `
      UNWIND $rows AS row
      MERGE (r:Rule {id: row.id})
      ON CREATE SET r.createdAt = datetime()
      SET r.title       = row.title,
          r.type        = row.type,
          r.description = row.description,
          r.metric      = row.metric,
          r.window      = row.window,
          r.version     = row.version,
          r.paramsJson  = row.paramsJson,
          r.tags        = row.tags,
          r.active      = coalesce(row.active, true),
          r.lastUsedAt  = datetime()
      `,
            { rows: rowsWithJson }
        );

        console.log('✅ Catálogo de Regras criado/atualizado');
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 12) Seed principal
// -----------------------------------------------------------------------------
async function main() {
    try {
        console.log('🚀 Iniciando seed completo do Neo4j (com regras)...');
        console.log(
            `📊 Config: players=${CONFIG.totalPlayers}, matches=${CONFIG.totalMatches}, days=${CONFIG.timeSpanDays}`
        );

        // Limpa base
        let session = driver.session();
        await session.run('MATCH (n) DETACH DELETE n');
        await session.close();

        // Constraints
        await ensureConstraints();

        // Players
        const players = await createPlayers(CONFIG.totalPlayers);

        // Schedule + Matches
        const schedule = distributeMatchesOverTime();
        const matches = await createMatchesFromSchedule(schedule);

        // Sanity: remover PLAYED_IN sem startTime (se houvesse)
        session = driver.session();
        await session.run(
            'MATCH ()-[r:PLAYED_IN]->() WHERE r.startTime IS NULL DELETE r'
        );
        await session.close();

        // PLAYED_IN (com teamId consistente)
        await createPlayedIn(players, matches);

        // Dados sintéticos extra
        const reportsCount = await createReports(players, matches, 2000);
        const bansCount = await createBans(players, 100);
        const sessionsCount = await createSessions(players, 24000);
        const purchasesCount = await createPurchases(players, 10000);
        const inventoryCount = await createInventory(players, 24000);
        const eventsCount = await createMatchEvents(matches, players, 100);

        // Agregados globais
        await persistPlayerAggregates();

        // Catálogo de Regras
        await createRulesCatalog();

        // Resumo
        console.log('🎉 Seed finalizado com sucesso!');
        console.log('📊 Resumo:');
        console.log(`  - Players: ${players.length}`);
        console.log(`  - Matches: ${matches.length}`);
        console.log(`  - PLAYED_IN: (confira no Browser)`);
        console.log(`  - Sessions: ${sessionsCount}`);
        console.log(`  - Purchases: ${purchasesCount}`);
        console.log(`  - Inventory: ${inventoryCount}`);
        console.log(`  - Reports: ${reportsCount}`);
        console.log(`  - Bans: ${bansCount}`);
        console.log(`  - MatchEvents: ${eventsCount}`);
    } catch (e) {
        console.error('❌ Erro durante o seed:', e);
        throw e;
    } finally {
        await driver.close();
    }
}

if (require.main === module) {
    main().catch(console.error);
}

export { main as seedNeo4j };
