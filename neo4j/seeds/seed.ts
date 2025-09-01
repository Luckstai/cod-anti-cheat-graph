// seedNeo4j.ts — com KD por partida, agregados globais, catálogo de Regras
// e dados "inteligentes" (sem alterar estruturas de nós/relacionamentos).
// Execução: pnpm run seed:neo4j  (ou)  ts-node neo4j/seeds/seed.ts

import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

// --- Random seed para reprodutibilidade ---
const FAKER_SEED = Number(process.env.FAKER_SEED ?? 1337);
faker.seed(FAKER_SEED);
console.log(`🎲 Faker seed: ${FAKER_SEED}`);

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
// Helpers gerais (pesos, amostragens, etc.)
// -----------------------------------------------------------------------------
function randInt(min: number, max: number) {
    return faker.number.int({ min, max });
}
function sample<T>(arr: T[]): T {
    return faker.helpers.arrayElement(arr);
}
function weightedPick<T>(items: T[], weights: number[]): T {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = faker.number.float({ min: 0, max: total, fractionDigits: 10 });
    for (let i = 0; i < items.length; i++) {
        if (r < weights[i]) return items[i];
        r -= weights[i];
    }
    return items[items.length - 1];
}
function chance(p: number) {
    // p ∈ [0,1]
    return faker.number.float({ min: 0, max: 1, fractionDigits: 6 }) < p;
}
function percent(n: number, p: number, min = 1) {
    return Math.max(min, Math.round(n * p));
}
function shuffleInPlace<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(faker.number.float({ min: 0, max: 1 }) * (i + 1));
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
// 2) Helpers de tempo / schedule
// -----------------------------------------------------------------------------
function generateRealisticMatchTime(dayOffset: number) {
    const base = new Date();
    base.setDate(base.getDate() - dayOffset);

    // Horários "quentes"
    const hourRanges = [
        { start: 18, end: 22, weight: 0.45 },
        { start: 14, end: 18, weight: 0.28 },
        { start: 22, end: 2, weight: 0.17 }, // overnight
        { start: 2, end: 14, weight: 0.1 }
    ];

    const r = faker.number.float({ min: 0, max: 1 });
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
        hour = randInt(chosen.start, chosen.end - 1);
    } else {
        const overnight = [
            ...Array.from(
                { length: 24 - chosen.start },
                (_, i) => chosen.start + i
            ),
            ...Array.from({ length: chosen.end }, (_, i) => i)
        ];
        hour = sample(overnight);
    }
    base.setHours(hour, randInt(0, 59), 0, 0);
    return base;
}

function distributeMatchesOverTime(): MatchSchedule[] {
    const schedules: MatchSchedule[] = [];
    const totalDays = CONFIG.timeSpanDays;

    for (let day = 0; day < totalDays; day++) {
        const matchesToday = randInt(
            CONFIG.matches.matchesPerDay.min,
            CONFIG.matches.matchesPerDay.max
        );
        for (let i = 0; i < matchesToday; i++) {
            const startTime = generateRealisticMatchTime(day);
            const durationMinutes = randInt(
                CONFIG.matches.durationMinutes.min,
                CONFIG.matches.durationMinutes.max
            );
            const endTime = new Date(
                startTime.getTime() + durationMinutes * 60_000
            );
            schedules.push({ startTime, endTime, durationMinutes });
        }
    }

    while (schedules.length < CONFIG.totalMatches) {
        const startTime = generateRealisticMatchTime(randInt(0, totalDays));
        const durationMinutes = randInt(
            CONFIG.matches.durationMinutes.min,
            CONFIG.matches.durationMinutes.max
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
// 3) Players (distribuições realistas por plataforma, região, device, behavior)
// -----------------------------------------------------------------------------
const PLATFORM_WEIGHTS: Array<PlayerSeed['platform']> = [
    'Steam',
    'Battle.net',
    'Playstation',
    'Xbox',
    'Game Pass'
];
const PLATFORM_W = [0.46, 0.14, 0.2, 0.18, 0.02]; // soma ~1

const REGION_CHOICES: Array<PlayerSeed['region']> = [
    'Americas',
    'Europe',
    'Asia'
];
const REGION_W = [0.45, 0.35, 0.2];

const BEHAV_CHOICES: Behavior[] = [
    'highPerformers',
    'inconsistent',
    'subtle',
    'temporal',
    'normal'
];
const BEHAV_W = [0.1, 0.25, 0.2, 0.15, 0.3];

function pickPlatform(): PlayerSeed['platform'] {
    return weightedPick(PLATFORM_WEIGHTS, PLATFORM_W);
}
function pickRegion(): PlayerSeed['region'] {
    return weightedPick(REGION_CHOICES, REGION_W);
}
function pickBehavior(): Behavior {
    return weightedPick(BEHAV_CHOICES, BEHAV_W);
}
function pickInputDevice(
    platform: PlayerSeed['platform']
): PlayerSeed['inputDevice'] {
    // Consoles tendem a Controller; PC tende a K+M mas mistura existe
    if (platform === 'Xbox' || platform === 'Playstation') {
        return chance(0.88) ? 'Controller' : 'Keyboard+Mouse';
    }
    // Steam/Battle.net/Game Pass (PC)
    return chance(0.72) ? 'Keyboard+Mouse' : 'Controller';
}

export async function createPlayers(
    total = CONFIG.totalPlayers
): Promise<PlayerSeed[]> {
    const session = driver.session();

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

        const platform = pickPlatform();
        const region = pickRegion();
        const behavior = pickBehavior();

        rows.push({
            id: faker.string.uuid(),
            username,
            name: username,
            level: randInt(1, 1000),
            prestige: randInt(0, 20),
            xp: randInt(0, 10_000_000),
            playerType: weightedPick(
                ['common', 'pro', 'bot'],
                [0.88, 0.08, 0.04]
            ),
            inputDevice: pickInputDevice(platform),
            platform,
            region,
            behaviorPattern: behavior,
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
    })
  `;

    try {
        await session.run(cypher, { rows });
        console.log(`✅ Players criados: ${rows.length}`);
        return rows;
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 4) Matches (distribuição de modos e mapas realista)
// -----------------------------------------------------------------------------
async function createMatchesFromSchedule(
    schedules: MatchSchedule[]
): Promise<MatchSeed[]> {
    const session = driver.session();

    const maps = ['Verdansk', 'Rebirth Island'];
    const matchTypes: MatchSeed['matchType'][] = [
        'Battle Royale',
        'Resurgence',
        'Plunder'
    ];
    const matchTypesW = [0.6, 0.3, 0.1];

    const teamModes: MatchSeed['teamMode'][] = [
        'solos',
        'duos',
        'trios',
        'quads'
    ];
    const teamModesW = [0.05, 0.18, 0.32, 0.45];

    const rows: MatchSeed[] = schedules.map(s => ({
        id: faker.string.uuid(),
        startTime: s.startTime,
        endTime: s.endTime,
        durationMinutes: s.durationMinutes,
        matchType: weightedPick(matchTypes, matchTypesW),
        teamMode: weightedPick(teamModes, teamModesW),
        map: sample(maps)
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
    })
  `;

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
// 5) Stats por comportamento (KD por partida, etc.)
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
                kills: randInt(8, 20),
                deaths: randInt(1, 5),
                headshots: randInt(3, 8),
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
                kills: randInt(0, 15),
                deaths: randInt(2, 12),
                headshots: randInt(0, 6),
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
                kills: randInt(3, 12),
                deaths: randInt(2, 8),
                headshots: randInt(1, 5),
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
                kills: randInt(5, 18),
                deaths: randInt(1, 6),
                headshots: randInt(2, 7),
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
                kills: randInt(0, 10),
                deaths: randInt(1, 8),
                headshots: randInt(0, 4),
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

// -----------------------------------------------------------------------------
// 7) Cohorts & cliques (apenas lógicas internas; nada novo no grafo)
// -----------------------------------------------------------------------------
type Cohorts = {
    magnets: Set<string>; // alvos preferenciais de reports
    bridges: Set<string>; // conectores entre grupos/regions
    vpnHoppers: Set<string>; // troca de Location em 24h
    deviceSwappers: Set<string>; // troca de inputDeviceConfig em 7d
    whistleblowers: Set<string>; // reportam muito
    duos: string[][];
    trios: string[][];
    quads: string[][];
    homeLocByPlayer: Map<string, string>; // Location base por player
    deviceProfiles: Map<string, any[]>; // perfis de device (para swappers)
};

let COHORTS: Cohorts;

function buildCohorts(players: PlayerSeed[]): Cohorts {
    const total = players.length;

    const magnetsN = percent(total, 0.02, 4);
    const bridgesN = percent(total, 0.02, 4);
    const vpnHoppersN = percent(total, 0.06, 8);
    const deviceSwappersN = percent(total, 0.06, 8);
    const whistleN = percent(total, 0.03, 6);

    const ps = [...players];
    shuffleInPlace(ps);

    // Preferir highPerformers para magnets (centróides de reports)
    const high = ps.filter(p => p.behaviorPattern === 'highPerformers');
    const others = ps.filter(p => p.behaviorPattern !== 'highPerformers');

    const magnets = new Set<string>([
        ...high.slice(0, Math.min(high.length, magnetsN)).map(p => p.id)
    ]);
    while (magnets.size < magnetsN) magnets.add(sample(others).id);

    // Bridges (misturar regiões diferentes)
    const bridges = new Set<string>();
    while (bridges.size < bridgesN) {
        const cand = sample(ps).id;
        if (!magnets.has(cand)) bridges.add(cand);
    }

    // VPN hoppers e Device swappers
    const vpnHoppers = new Set<string>();
    const deviceSwappers = new Set<string>();
    while (vpnHoppers.size < vpnHoppersN) vpnHoppers.add(sample(ps).id);
    while (deviceSwappers.size < deviceSwappersN) {
        const cand = sample(ps).id;
        if (!vpnHoppers.has(cand)) deviceSwappers.add(cand);
    }

    // Whistleblowers (reporters prolíficos)
    const whistleblowers = new Set<string>();
    while (whistleblowers.size < whistleN) {
        const cand = sample(ps).id;
        if (!magnets.has(cand)) whistleblowers.add(cand);
    }

    // Cliques (duos/trios/quads) por região para densidade/LCC alta
    const byRegion: Record<PlayerSeed['region'], PlayerSeed[]> = {
        Americas: [],
        Europe: [],
        Asia: []
    };
    for (const p of ps) byRegion[p.region].push(p);

    function makeCliques(pool: PlayerSeed[], size: number, fraction: number) {
        const n = percent(pool.length, fraction, 1);
        const out: string[][] = [];
        const shuffled = [...pool];
        shuffleInPlace(shuffled);
        const chunks = chunk(shuffled, size);
        for (const c of chunks) {
            if (c.length === size) out.push(c.map(x => x.id));
            if (out.length >= n) break;
        }
        return out;
    }

    // Frações de cliques por região (criamos muitos grupos pequenos recorrentes)
    const duos: string[][] = [];
    const trios: string[][] = [];
    const quads: string[][] = [];
    for (const r of REGION_CHOICES) {
        duos.push(...makeCliques(byRegion[r], 2, 0.07));
        trios.push(...makeCliques(byRegion[r], 3, 0.06));
        quads.push(...makeCliques(byRegion[r], 4, 0.05));
    }

    // Inserir alguns bridges dentro de cliques (substitui 1 membro) para modularity > 0 e betweenness alto
    const allCliques = [duos, trios, quads];
    for (const group of allCliques) {
        for (const c of group) {
            if (chance(0.12)) {
                const b = sample([...bridges]);
                c[randInt(0, c.length - 1)] = b; // cria edge inter-regional
            }
        }
    }

    // Home location por player (reutilizada em 80% das sessões dos não-hoppers)
    const homeLocByPlayer = new Map<string, string>();
    for (const p of players) {
        homeLocByPlayer.set(p.id, String(randInt(1, 200)));
    }

    // Perfis de device por player (baseline + variações) — só valores usados em IN_SESSION.inputDeviceConfig
    const deviceProfiles = new Map<string, any[]>();
    for (const p of players) {
        const base = {
            sensitivity: randInt(1, 20),
            dpi: randInt(400, 3200),
            pollingRate: [125, 250, 500, 1000][randInt(0, 3)]
        };
        const variants = [base];
        if (deviceSwappers.has(p.id)) {
            const k = randInt(2, 4);
            for (let i = 0; i < k; i++) {
                variants.push({
                    sensitivity: randInt(1, 20),
                    dpi: randInt(400, 3200),
                    pollingRate: [125, 250, 500, 1000][randInt(0, 3)]
                });
            }
        }
        deviceProfiles.set(p.id, variants);
    }

    return {
        magnets,
        bridges,
        vpnHoppers,
        deviceSwappers,
        whistleblowers,
        duos,
        trios,
        quads,
        homeLocByPlayer,
        deviceProfiles
    };
}

// -----------------------------------------------------------------------------
// 8) PLAYED_IN — com times consistentes + cliques recorrentes + bridges
// -----------------------------------------------------------------------------
async function createPlayedIn(players: PlayerSeed[], matches: MatchSeed[]) {
    if (!COHORTS) COHORTS = buildCohorts(players);

    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        console.log(
            '🕒 Criando relacionamentos PLAYED_IN (times consistentes + cliques)...'
        );

        // Índices auxiliares
        const playersByRegion: Record<PlayerSeed['region'], PlayerSeed[]> = {
            Americas: [],
            Europe: [],
            Asia: []
        };
        for (const p of players) playersByRegion[p.region].push(p);

        // Prob. de o match ser "majoritariamente" de uma região
        const matchRegionW = REGION_W;

        for (const m of matches) {
            const playerCount = randInt(50, 150);
            const squadSize = TEAM_SIZE[m.teamMode] ?? 1;
            const region = weightedPick(REGION_CHOICES, matchRegionW);

            const pool = [...playersByRegion[region]];
            // Sobreamostrar "magnets" para aparecerem em mais partidas
            for (const id of COHORTS.magnets) {
                const p = players.find(x => x.id === id);
                if (p && p.region === region) pool.push(p, p); // duplica presença
            }

            const participants: PlayerSeed[] = [];
            const used = new Set<string>();

            // Ajuda a formar squads com cliques compatíveis com o modo
            const cliqueSource =
                squadSize === 4
                    ? COHORTS.quads
                    : squadSize === 3
                      ? COHORTS.trios
                      : squadSize === 2
                        ? COHORTS.duos
                        : [];

            // Número de squads (aprox)
            const squadsNeeded = Math.ceil(playerCount / squadSize);

            for (let s = 0; s < squadsNeeded; s++) {
                const squad: PlayerSeed[] = [];

                // 60% de chance de usar um clique "do tamanho certo"
                if (cliqueSource.length && chance(0.6)) {
                    const clique = sample(cliqueSource);
                    for (const pid of clique) {
                        if (squad.length >= squadSize) break;
                        if (!used.has(pid)) {
                            const p = players.find(x => x.id === pid);
                            if (p) {
                                squad.push(p);
                                used.add(pid);
                            }
                        }
                    }
                }

                // complete com jogadores do pool (mesma região)
                while (squad.length < squadSize) {
                    const p = sample(pool);
                    if (!used.has(p.id)) {
                        squad.push(p);
                        used.add(p.id);
                    } else {
                        // fallback global
                        const g = sample(players);
                        if (!used.has(g.id)) {
                            squad.push(g);
                            used.add(g.id);
                        }
                    }
                }

                // aplicar bridges: 25% chance de substituir 1 membro por um bridge de outra região
                if (chance(0.25)) {
                    const bId = sample([...COHORTS.bridges]);
                    const b = players.find(x => x.id === bId);
                    if (b) {
                        const idx = randInt(0, squad.length - 1);
                        used.delete(squad[idx].id);
                        squad[idx] = b;
                        used.add(b.id);
                    }
                }

                participants.push(...squad);
            }

            // cortar/ajustar overshoot
            const finalParticipants = participants.slice(0, playerCount);

            // Lote para criar PLAYED_IN
            const batch: any[] = [];
            let teamIndex = 0;
            for (let i = 0; i < finalParticipants.length; i += squadSize) {
                const teamPlayers = finalParticipants.slice(i, i + squadSize);
                const teamId = `${m.id}:${teamIndex++}`;
                for (const p of teamPlayers) {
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
                        pos: randInt(1, 150),
                        team: teamId,
                        teamIndex: teamIndex - 1,
                        squadSize: teamPlayers.length,
                        loadout: String(randInt(1, 15)),
                        oper: String(randInt(1, 15))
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
        console.log('✅ PLAYED_IN prontos (cliques recorrentes & bridges).');
    } catch (e) {
        await tx.rollback();
        throw e;
    } finally {
        await session.close();
    }
}

// -----------------------------------------------------------------------------
// 9) Reports / Bans (heavy tail, magnets como alvos, severidade coerente)
// -----------------------------------------------------------------------------
async function createReports(
    players: PlayerSeed[],
    matches: MatchSeed[],
    total = 2000
) {
    if (!COHORTS) COHORTS = buildCohorts(players);

    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        const playersById = new Map(players.map(p => [p.id, p]));
        const magnetsArr = [...COHORTS.magnets];
        const whistleArr = [...COHORTS.whistleblowers];

        for (let i = 0; i < total; i++) {
            // Reporter com heavy-tail: whistleblowers têm peso maior
            const reporter = weightedPick(
                players,
                players.map(p => (COHORTS.whistleblowers.has(p.id) ? 8 : 1))
            );
            // Reportado: 35% chance de ser magnet, senão aleatório diferente do reporter
            const reported = chance(0.35)
                ? playersById.get(sample(magnetsArr))!
                : ((): PlayerSeed => {
                      let x: PlayerSeed;
                      do {
                          x = sample(players);
                      } while (x.id === reporter.id);
                      return x;
                  })();

            const match = sample(matches);

            // Severidade/ação coerentes: magnets puxam mais "high" e ações duras
            const isMagnet = COHORTS.magnets.has(reported.id);
            const severity = weightedPick(
                ['low', 'medium', 'high'],
                isMagnet ? [0.15, 0.35, 0.5] : [0.55, 0.35, 0.1]
            );
            const reviewed = chance(
                severity === 'high' ? 0.6 : severity === 'medium' ? 0.35 : 0.15
            );
            const action = reviewed
                ? severity === 'high'
                    ? weightedPick(
                          ['none', 'warning', 'temp_ban', 'perm_ban'],
                          [0.1, 0.2, 0.45, 0.25]
                      )
                    : severity === 'medium'
                      ? weightedPick(
                            ['none', 'warning', 'temp_ban', 'perm_ban'],
                            [0.35, 0.45, 0.18, 0.02]
                        )
                      : weightedPick(
                            ['none', 'warning', 'temp_ban', 'perm_ban'],
                            [0.7, 0.25, 0.05, 0.0]
                        )
                : 'none';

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
                    reason: sample([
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
                    matchTime: randInt(0, match.durationMinutes * 60),
                    evidence: faker.lorem.sentence(),
                    severity,
                    reviewed,
                    action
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
    if (!COHORTS) COHORTS = buildCohorts(players);

    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        const playersById = new Map(players.map(p => [p.id, p]));
        const magnetIds = [...COHORTS.magnets];

        for (let i = 0; i < total; i++) {
            // 50% de chance de banir um magnet (mais reportados)
            let target: PlayerSeed;

            if (magnetIds.length > 0 && chance(0.5)) {
                const pickedId = faker.helpers.arrayElement(magnetIds);
                // 🔒 fallback robusto caso não encontre o player
                target =
                    playersById.get(pickedId) ??
                    faker.helpers.arrayElement(players);
            } else {
                target = faker.helpers.arrayElement(players);
            }

            await tx.run(
                `
          MATCH (pl:Player {id:$pid})
          MERGE (pl)-[:BANNED { type:$type, reason:$reason, timestamp: datetime($ts), durationDays:$days }]->(:Ban {id:$bid})
          `,
                {
                    pid: target.id,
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
// 10) Sessions / Purchases / Inventory / Events
// -----------------------------------------------------------------------------
async function createSessions(players: PlayerSeed[], total = 24000) {
    if (!COHORTS) COHORTS = buildCohorts(players);

    const session = driver.session();
    const tx = session.beginTransaction();
    try {
        for (let i = 0; i < total; i++) {
            const p = sample(players);

            // Login/Logout
            const login = faker.date.recent({ days: CONFIG.timeSpanDays });
            const logout = new Date(
                login.getTime() + randInt(30, 180) * 60_000
            );

            // Location: hoppers trocam muito; demais reutilizam "home" (80%)
            let locId: string;
            if (COHORTS.vpnHoppers.has(p.id)) {
                // em bursts, 24h com múltiplos locais distintos
                locId = String(randInt(1, 200));
            } else {
                const home = COHORTS.homeLocByPlayer.get(p.id)!;
                locId = chance(0.8) ? home : String(randInt(1, 200));
            }

            // City/country aleatórios; region mantida como p.region
            const city = faker.location.city();
            const country = faker.location.country();

            // Device signature: swappers variam mais nos últimos 7 dias
            const profiles = COHORTS.deviceProfiles.get(p.id)!;
            const within7d =
                new Date().getTime() - login.getTime() <=
                7 * 24 * 60 * 60 * 1000;
            let inputCfg: any;
            if (COHORTS.deviceSwappers.has(p.id) && within7d && chance(0.7)) {
                inputCfg = sample(profiles.slice(1)); // variantes
            } else {
                inputCfg = profiles[0]; // baseline
            }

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
                    locId,
                    city,
                    country,
                    region: p.region,
                    login: login.toISOString(),
                    logout: logout.toISOString(),
                    dur: Math.floor(
                        (logout.getTime() - login.getTime()) / 60_000
                    ),
                    ip: faker.internet.ip(),
                    ua: faker.internet.userAgent(),
                    headset: chance(0.7),
                    inputCfg: JSON.stringify(inputCfg)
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
            const p = sample(players);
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
                    storeId: String(randInt(1, 50))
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
            const p = sample(players);
            await tx.run(
                `
        MATCH (pl:Player {id:$pid})
        CREATE (pl)-[:HAS_ITEM {qty:$qty}]->(:Item { id:$itemId, name:$name, rarity:$rar })
        `,
                {
                    pid: p.id,
                    qty: randInt(1, 3),
                    itemId: faker.string.uuid(),
                    name: faker.commerce.product(),
                    rar: sample(['common', 'rare', 'epic', 'legendary'])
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
                const p = sample(players);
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
                        type: sample([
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
// 11) Agregados globais (Player)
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
// 12) Catálogo de Regras (:Rule) — igual ao seu (sem mudanças de estrutura)
// -----------------------------------------------------------------------------
async function createRulesCatalog() {
    const session = driver.session();
    try {
        await session.run(
            `CREATE CONSTRAINT rule_id_unique IF NOT EXISTS FOR (r:Rule) REQUIRE r.id IS UNIQUE`
        );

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
// 13) Seed principal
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

        // Cohorts (interno)
        COHORTS = buildCohorts(players);

        // Schedule + Matches
        const schedule = distributeMatchesOverTime();
        const matches = await createMatchesFromSchedule(schedule);

        // Sanity: remover PLAYED_IN sem startTime (se houvesse)
        session = driver.session();
        await session.run(
            'MATCH ()-[r:PLAYED_IN]->() WHERE r.startTime IS NULL DELETE r'
        );
        await session.close();

        // PLAYED_IN (com times/cliques consistentes)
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
