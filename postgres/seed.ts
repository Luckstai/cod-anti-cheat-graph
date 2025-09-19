import { PrismaClient, Prisma } from '@prisma/client';
import { faker } from '@faker-js/faker';
import { randomUUID } from 'node:crypto';
import { execSync } from 'node:child_process';

// ------------------------------
// Config (ajustável por ENV)
// ------------------------------
const DEMO_CONFIG = {
    totalPlayers: parseInt(process.env.DEMO_TOTAL_PLAYERS ?? '5', 10),
    totalMatches: parseInt(process.env.DEMO_TOTAL_MATCHES ?? '2', 10),
    timeSpanDays: parseInt(process.env.DEMO_TIME_SPAN_DAYS ?? '5', 10),

    // batches pequenos => memória constante
    BATCH_PLAYERS: parseInt(process.env.SEED_BATCH_PLAYERS ?? '100', 10),
    BATCH_PMS: parseInt(process.env.SEED_BATCH_PMS ?? '800', 10), // PlayerMatchStats
    BATCH_EVENTS: parseInt(process.env.SEED_BATCH_EVENTS ?? '800', 10), // MatchEvent
    BATCH_MISC: parseInt(process.env.SEED_BATCH_MISC ?? '600', 10), // sessions, purchases, inventory, reports, etc.
    MATCHMAKINGS: parseInt(process.env.SEED_MATCHMAKINGS ?? '50', 10)
};

const DIST = {
    playersPerMatchMin: 50,
    playersPerMatchMax: 150,
    matchDurationMin: 15,
    matchDurationMax: 40,
    matchesPerDayMin: 2,
    matchesPerDayMax: 6,
    sessionsPerPlayerMin: 5,
    sessionsPerPlayerMax: 20,
    reportsPerMatchMin: 0,
    reportsPerMatchMax: 8
};

const prisma = new PrismaClient();

// ------------------------------
// Utils
// ------------------------------
const int = (min: number, max: number) => faker.number.int({ min, max });
const float = (min: number, max: number, fractionDigits = 2) =>
    faker.number.float({ min, max, fractionDigits });
const prob = (p: number) => Math.random() < p;
const pick = <T>(a: readonly T[]) => a[(Math.random() * a.length) | 0];
const pickN = <T>(a: readonly T[], n: number) => {
    const res: T[] = [];
    const seen = new Set<number>();
    while (res.length < n && res.length < a.length) {
        const i = (Math.random() * a.length) | 0;
        if (!seen.has(i)) {
            seen.add(i);
            res.push(a[i]);
        }
    }
    return res;
};
const nowMinusDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
};

// ------------------------------
// Spinner simples (sem flood)
// ------------------------------
class Spinner {
    private t?: NodeJS.Timeout;
    private i = 0;
    private frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    private text = '';
    start(msg: string) {
        this.text = msg;
        if (!process.stdout.isTTY) {
            console.log(msg);
            return;
        }
        this.t = setInterval(() => {
            const f = this.frames[this.i++ % this.frames.length];
            process.stdout.write(`\r${f} ${this.text}   `);
        }, 80);
    }
    update(msg: string) {
        this.text = msg;
    }
    succeed(msg?: string) {
        if (this.t) clearInterval(this.t);
        if (process.stdout.isTTY)
            process.stdout.write(`\r✔ ${msg ?? this.text}\n`);
        else console.log(msg ?? this.text);
    }
}
const spin = new Spinner();

// ------------------------------
// Mesmas funções de horário/agenda
// ------------------------------
const generateRealisticMatchTime = (dayOffset: number) => {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() - dayOffset);
    const hourRanges = [
        { start: 18, end: 22, weight: 0.4 },
        { start: 14, end: 18, weight: 0.3 },
        { start: 22, end: 2, weight: 0.2 },
        { start: 2, end: 14, weight: 0.1 }
    ];
    const r = Math.random();
    let acc = 0;
    let sel = hourRanges[0];
    for (const rg of hourRanges) {
        acc += rg.weight;
        if (r <= acc) {
            sel = rg;
            break;
        }
    }
    let hour: number;
    if (sel.start <= sel.end) {
        hour = int(sel.start, sel.end - 1);
    } else {
        const overnight = [
            ...Array.from({ length: 24 - sel.start }, (_, i) => sel.start + i),
            ...Array.from({ length: sel.end }, (_, i) => i)
        ];
        hour = pick(overnight);
    }
    baseDate.setHours(hour, int(0, 59), 0, 0);
    return baseDate;
};

const distributeMatchesOverTime = (totalDays: number) => {
    const matches: Array<{
        startTime: Date;
        endTime: Date;
        durationMinutes: number;
        dayOffset: number;
    }> = [];
    for (let day = 0; day < totalDays; day++) {
        const matchesToday = int(DIST.matchesPerDayMin, DIST.matchesPerDayMax);
        for (let i = 0; i < matchesToday; i++) {
            const matchTime = generateRealisticMatchTime(day);
            const durationMinutes = int(
                DIST.matchDurationMin,
                DIST.matchDurationMax
            );
            const endTime = new Date(
                matchTime.getTime() + durationMinutes * 60000
            );
            matches.push({
                startTime: matchTime,
                endTime,
                durationMinutes,
                dayOffset: day
            });
        }
    }
    return matches.sort(
        (a, b) => a.startTime.getTime() - b.startTime.getTime()
    );
};

// ------------------------------
// Username (igual ao seu, sem alocar muito)
// ------------------------------
const usedUsernames = new Set<string>();
const generateRealisticUsername = (): string => {
    for (let attempts = 0; attempts < 100; attempts++) {
        const patterns: Array<() => string> = [
            () => `${faker.person.firstName()}${int(1, 999)}`,
            () => `${faker.person.lastName()}${int(1, 999)}`,
            () => `${faker.person.firstName()}_${faker.person.lastName()}`,
            () =>
                `${faker.person.firstName()}${faker.person.lastName()}${int(10, 99)}`,
            () => `${faker.word.adjective()}${faker.word.noun()}${int(1, 999)}`,
            () => `${faker.word.adjective()}_${faker.word.noun()}`,
            () => `${faker.word.noun()}${int(1, 999)}`,
            () =>
                `${faker.person.firstName()}${pick(['X', 'Z', 'Q', 'V'])}${int(1, 999)}`,
            () =>
                `${pick(['Ghost', 'Shadow', 'Wolf', 'Eagle', 'Tiger', 'Lion', 'Bear', 'Hawk'])}${int(1, 999)}`,
            () =>
                `${pick(['Pro', 'Elite', 'Tactical', 'Stealth', 'Combat'])}${faker.person.firstName()}${int(1, 99)}`
        ];
        const u = pick(patterns)();
        if (!usedUsernames.has(u)) {
            usedUsernames.add(u);
            return u;
        }
    }
    const fallback = `${faker.person.firstName()}${Date.now()}${int(1, 999)}`;
    usedUsernames.add(fallback);
    return fallback;
};

// ------------------------------
// Eventos/match stats (iguais aos seus)
// ------------------------------
const generateMatchStats = () => ({
    kills: int(0, 15),
    deaths: int(0, 15),
    headshots: int(0, 10),
    assists: int(0, 8),
    shots: int(10, 50),
    misses: int(5, 30),
    scorePerMinute: float(50, 400, 2),
    timePlayed: float(5, 25, 1),
    win: prob(0.1),
    position: int(1, 50)
});

const generateEventType = (
    elapsedSeconds: number,
    matchDuration: number,
    _playersAlive: number
): string => {
    const matchProgress = elapsedSeconds / matchDuration;
    const eventTypes = [
        'player_eliminated',
        'player_damaged',
        'player_revived',
        'weapon_shot',
        'weapon_reload',
        'grenade_thrown',
        'vehicle_entered',
        'vehicle_exited',
        'vehicle_destroyed',
        'loadout_dropped',
        'contract_started',
        'contract_completed',
        'buy_station_used',
        'loot_box_opened',
        'circle_shrinking',
        'gulag_started',
        'gulag_completed',
        'killstreak_used',
        'armor_plate_used',
        'self_revive_used'
    ];
    if (matchProgress < 0.2) {
        return pick([
            'vehicle_entered',
            'vehicle_exited',
            'contract_started',
            'loot_box_opened',
            'buy_station_used',
            'loadout_dropped',
            'weapon_shot',
            'player_damaged'
        ]);
    } else if (matchProgress > 0.8) {
        return pick([
            'player_eliminated',
            'gulag_started',
            'gulag_completed',
            'circle_shrinking',
            'killstreak_used',
            'self_revive_used',
            'player_damaged'
        ]);
    }
    return pick(eventTypes);
};

const generateEventDetails = (eventType: string): any => {
    const base = {
        location: { x: float(0, 1000), y: float(0, 1000), z: float(0, 100) },
        timestamp: new Date().toISOString()
    };
    switch (eventType) {
        case 'player_eliminated':
            return {
                ...base,
                weapon: pick(['M4A1', 'AK-47', 'MP5', 'AX-50', 'Grau 5.56']),
                distance: float(5, 500),
                headshot: prob(0.3),
                finalBlow: true,
                killStreak: int(1, 10)
            };
        case 'player_damaged':
            return {
                ...base,
                weapon: pick(['M4A1', 'AK-47', 'MP5', 'AX-50', 'Grau 5.56']),
                damage: int(10, 150),
                distance: float(5, 500),
                headshot: prob(0.2),
                armorBroken: prob(0.4)
            };
        case 'weapon_shot':
            return {
                ...base,
                weapon: pick(['M4A1', 'AK-47', 'MP5', 'AX-50', 'Grau 5.56']),
                ammoRemaining: int(0, 30),
                recoilPattern: pick(['controlled', 'spray', 'burst', 'single']),
                accuracy: float(0.1, 1.0, 2)
            };
        case 'vehicle_entered':
            return {
                ...base,
                vehicleType: pick(['UAZ', 'ATV', 'Helicopter', 'Boat']),
                seat: pick(['driver', 'passenger', 'gunner']),
                fuelLevel: float(0.1, 1.0, 2)
            };
        case 'grenade_thrown':
            return {
                ...base,
                grenadeType: pick(['Frag', 'Stun', 'Smoke', 'Flash', 'Semtex']),
                trajectory: {
                    start: { x: float(0, 1000), y: float(0, 1000) },
                    end: { x: float(0, 1000), y: float(0, 1000) }
                },
                cookTime: float(0, 3, 1)
            };
        case 'contract_started':
            return {
                ...base,
                contractType: pick([
                    'Scavenger',
                    'Bounty',
                    'Recon',
                    'Supply Run'
                ]),
                targetLocation: { x: float(0, 1000), y: float(0, 1000) },
                timeLimit: int(60, 300)
            };
        case 'circle_shrinking':
            return {
                ...base,
                newRadius: float(100, 2000),
                damagePerSecond: float(1, 10, 1),
                phase: int(1, 8)
            };
        case 'gulag_started':
            return {
                ...base,
                gulagType: pick(['1v1', '2v2']),
                weapon: pick(['Pistol', 'Shotgun', 'SMG']),
                opponent: randomUUID()
            };
        default:
            return {
                ...base,
                description: faker.lorem.sentence(),
                intensity: int(1, 10)
            };
    }
};

// ------------------------------
// Seed principal (batches + spinner)
// ------------------------------
async function generateDemoData() {
    // 0) Seed estático com saída silenciosa (mostramos só o spinner)
    spin.start('🌱 Executando seed estático…');
    try {
        execSync('npx tsx prisma/seeds-postgres/seed.ts', { stdio: 'ignore' });
        spin.succeed('Seed estático concluído');
    } catch {
        spin.succeed('Seed estático concluído (ou já aplicado)');
    }

    // 1) Referências (leves)
    spin.start('Carregando tabelas de referência…');
    const [
        platforms,
        locations,
        hardware,
        softwareVersions,
        weapons,
        operators,
        perkPackages,
        maps,
        gameModes,
        regions,
        mapLootBoxes,
        vehicles,
        loadouts
    ] = await Promise.all([
        prisma.platform.findMany({ select: { id: true } }),
        prisma.location.findMany({ select: { id: true } }),
        prisma.hardware.findMany({ select: { id: true } }),
        prisma.softwareVersion.findMany({ select: { id: true } }),
        prisma.weapon.findMany({ select: { id: true } }),
        prisma.operator.findMany({ select: { id: true } }),
        prisma.perkPackage.findMany({ select: { id: true } }),
        prisma.map.findMany({
            select: { id: true, hasGulag: true, name: true }
        }),
        prisma.gameMode.findMany({ select: { id: true, maxPlayers: true } }),
        prisma.region.findMany({ select: { id: true } }),
        prisma.mapLootBox.findMany({
            select: { id: true, lootBoxTypeId: true }
        }),
        prisma.vehicle.findMany({ select: { id: true } }),
        prisma.loadout.findMany({ select: { id: true } })
    ]);
    if (!loadouts.length)
        throw new Error(
            'Nenhum loadout encontrado. Execute o seed estático primeiro.'
        );
    spin.succeed('Referências carregadas');

    // 2) Players: createMany em lotes, guarda só IDs (500 IDs cabe fácil em RAM)
    spin.start('Gerando players…');
    const playerIds: string[] = [];
    const pgStatsRows: Prisma.PlayerGlobalStatsCreateManyInput[] = [];
    const pgmStatsRows: Prisma.PlayerGameModeStatsCreateManyInput[] = [];
    const sessionsRows: Prisma.SessionCreateManyInput[] = [];
    const purchaseRows: Prisma.PurchaseCreateManyInput[] = [];
    const inventoryRows: Prisma.InventoryCreateManyInput[] = [];
    const lootEventsRows: Prisma.LootBoxEventCreateManyInput[] = [];
    const bansRows: Prisma.BanCreateManyInput[] = [];

    const flushMisc = async () => {
        await prisma.$transaction(async tx => {
            await tx.$executeRawUnsafe("SET LOCAL synchronous_commit = 'off'");
            if (pgStatsRows.length) {
                await tx.playerGlobalStats.createMany({
                    data: pgStatsRows.splice(0)
                });
            }
            if (pgmStatsRows.length) {
                await tx.playerGameModeStats.createMany({
                    data: pgmStatsRows.splice(0),
                    skipDuplicates: true
                });
            }
            if (sessionsRows.length) {
                await tx.session.createMany({ data: sessionsRows.splice(0) });
            }
            if (purchaseRows.length) {
                await tx.purchase.createMany({ data: purchaseRows.splice(0) });
            }
            if (inventoryRows.length) {
                await tx.inventory.createMany({
                    data: inventoryRows.splice(0)
                });
            }
            if (lootEventsRows.length) {
                await tx.lootBoxEvent.createMany({
                    data: lootEventsRows.splice(0)
                });
            }
            if (bansRows.length) {
                await tx.ban.createMany({ data: bansRows.splice(0) });
            }
        });
    };

    for (
        let i = 0;
        i < DEMO_CONFIG.totalPlayers;
        i += DEMO_CONFIG.BATCH_PLAYERS
    ) {
        const batchSize = Math.min(
            DEMO_CONFIG.BATCH_PLAYERS,
            DEMO_CONFIG.totalPlayers - i
        );
        const playerBatch: Prisma.PlayerCreateManyInput[] = [];

        for (let k = 0; k < batchSize; k++) {
            const id = randomUUID();
            playerIds.push(id);

            const hardwareId =
                prob(0.8) && hardware.length ? pick(hardware).id : null;
            const softwareVersionId =
                prob(0.9) && softwareVersions.length
                    ? pick(softwareVersions).id
                    : null;

            playerBatch.push({
                id,
                username: generateRealisticUsername(),
                level: int(1, 1000),
                prestige: int(0, 20),
                xp: BigInt(int(0, 1_000_000_000)),
                platformId: pick(platforms).id,
                locationId: pick(locations).id,
                hardwareId,
                softwareVersionId,
                inputDevice: pick([
                    'Keyboard + Mouse',
                    'Controller',
                    'Keyboard + Mouse + Controller'
                ]),
                playerType: pick(['common', 'pro', 'bot'])
            });

            // PlayerGlobalStats
            const totalGames = int(10, 500);
            const totalWins = int(0, Math.floor(totalGames * 0.3));
            const totalKills = int(0, totalGames * 15);
            const totalDeaths = int(0, totalGames * 15);
            const totalAssists = int(0, totalGames * 8);
            const totalHeadshots = int(0, Math.floor(totalKills * 0.4));
            const totalTimePlayed = float(10, 1000, 1);
            const totalShots = int(
                totalKills,
                Math.max(totalKills, totalKills * 10)
            );
            const totalHits = int(totalKills, totalShots);
            const kdRatio =
                totalDeaths > 0 ? totalKills / totalDeaths : totalKills;
            const headshotRatio =
                totalKills > 0 ? totalHeadshots / totalKills : 0;
            const scorePerMinute =
                totalTimePlayed > 0
                    ? (totalKills * 100 + totalAssists * 50) / totalTimePlayed
                    : 0;

            pgStatsRows.push({
                playerId: id,
                gamesPlayed: totalGames,
                totalWins,
                totalLosses: totalGames - totalWins,
                totalKills,
                totalDeaths,
                totalAssists,
                totalHeadshots,
                totalScore: BigInt(
                    totalKills * 100 + totalAssists * 50 + totalWins * 1000
                ),
                totalXp: BigInt(totalGames * 1000 + totalKills * 100),
                totalTimePlayedHours: totalTimePlayed,
                totalShots,
                totalHits,
                totalMisses: totalShots - totalHits,
                killStreakMax: int(1, 20),
                scorePerMinute,
                kdRatio,
                headshotRatio
            });

            // PlayerGameModeStats
            const gmCount = int(1, Math.min(4, gameModes.length || 1));
            for (const gm of pickN(gameModes, gmCount)) {
                const gamesPlayed = int(5, 100);
                const wins = int(0, Math.floor(gamesPlayed * 0.3));
                const kills = int(0, gamesPlayed * 15);
                const deaths = int(0, gamesPlayed * 15);
                const timePlayed = float(2, 100, 1);
                pgmStatsRows.push({
                    playerId: id,
                    gameModeId: gm.id,
                    wins,
                    gamesPlayed,
                    kills,
                    deaths,
                    score: BigInt(kills * 100 + wins * 1000),
                    timePlayedHours: timePlayed
                });
            }

            // Sessions
            const sessN = int(
                DIST.sessionsPerPlayerMin,
                DIST.sessionsPerPlayerMax
            );
            for (let s = 0; s < sessN; s++) {
                const loginTime = faker.date.between({
                    from: nowMinusDays(DEMO_CONFIG.timeSpanDays),
                    to: new Date()
                });
                const logoutTime = new Date(
                    loginTime.getTime() + int(1_800_000, 7_200_000)
                );
                sessionsRows.push({
                    id: randomUUID(),
                    playerId: id,
                    loginTime,
                    logoutTime,
                    ipAddress: faker.internet.ip(),
                    locationId: pick(locations).id,
                    userAgent: faker.internet.userAgent(),
                    inputDevice: pick([
                        'Keyboard + Mouse',
                        'Controller',
                        'Keyboard + Mouse + Controller'
                    ]),
                    headsetConnected: prob(0.7),
                    inputDeviceConfig: JSON.stringify({
                        sensitivity: int(1, 20),
                        dpi: int(400, 3200),
                        pollingRate: int(125, 1000)
                    }),
                    peripheralSnapshot: JSON.stringify({
                        mouse: faker.commerce.productName(),
                        keyboard: faker.commerce.productName(),
                        headset: faker.commerce.productName()
                    })
                });
            }

            // Purchases
            const purchaseN = int(0, 10);
            for (let p = 0; p < purchaseN; p++) {
                const itemTypes = [
                    'Skin',
                    'Bundle',
                    'Battle Pass',
                    'COD Points',
                    'Operator'
                ] as const;
                const itemType = pick(itemTypes);
                const itemNames = {
                    Skin: [
                        'Golden Dragon',
                        'Shadow Ops',
                        'Tactical Elite',
                        'Urban Camo'
                    ],
                    Bundle: [
                        'Warrior Pack',
                        'Elite Collection',
                        'Tactical Bundle'
                    ],
                    'Battle Pass': ['Season 1', 'Season 2', 'Season 3'],
                    'COD Points': ['1000 CP', '2000 CP', '5000 CP'],
                    Operator: ['Ghost', 'Price', 'Soap', 'Gaz']
                } as const;
                purchaseRows.push({
                    playerId: id,
                    item: pick(itemNames[itemType]),
                    itemType,
                    priceUsd: float(5, 100, 2),
                    purchaseTime: faker.date.between({
                        from: nowMinusDays(DEMO_CONFIG.timeSpanDays),
                        to: new Date()
                    }),
                    paymentMethod: pick([
                        'Credit Card',
                        'PayPal',
                        'Gift Card',
                        'Crypto'
                    ])
                });
            }

            // Inventory
            const invN = int(5, 20);
            for (let iv = 0; iv < invN; iv++) {
                const types = [
                    'Weapon Skin',
                    'Operator Skin',
                    'Emblem',
                    'Calling Card',
                    'Charm'
                ] as const;
                const t = pick(types);
                const names = {
                    'Weapon Skin': [
                        'Golden Dragon M4A1',
                        'Shadow Ops AK-47',
                        'Tactical Elite MP5'
                    ],
                    'Operator Skin': [
                        'Ghost Classic',
                        'Price Modern',
                        'Soap Elite'
                    ],
                    Emblem: ['Warrior', 'Elite', 'Tactical', 'Shadow'],
                    'Calling Card': ['Victory', 'Elite', 'Warrior', 'Tactical'],
                    Charm: ['Golden Dragon', 'Shadow Ops', 'Tactical Elite']
                } as const;
                inventoryRows.push({
                    playerId: id,
                    itemName: pick(names[t]),
                    itemType: t,
                    equipped: prob(0.3),
                    acquiredAt: faker.date.between({
                        from: nowMinusDays(DEMO_CONFIG.timeSpanDays),
                        to: new Date()
                    })
                });
            }

            // LootBox (fora de partida)
            const lbN = int(0, 5);
            for (let lb = 0; lb < lbN; lb++) {
                const mlb = pick(mapLootBoxes);
                lootEventsRows.push({
                    playerId: id,
                    matchId: null,
                    mapLootBoxId: mlb.id,
                    timestamp: faker.date.between({
                        from: nowMinusDays(DEMO_CONFIG.timeSpanDays),
                        to: new Date()
                    }),
                    lootBoxTypeId: mlb.lootBoxTypeId,
                    contentType: pick(['weapon', 'ammo', 'cash', 'equipment']),
                    loadoutId: null,
                    details: JSON.stringify({
                        location: `${faker.location.latitude()}, ${faker.location.longitude()}`,
                        rarity: pick(['common', 'rare', 'epic', 'legendary'])
                    })
                });
            }

            // Bans ocasionais
            if (prob(0.03)) {
                bansRows.push({
                    playerId: id,
                    reason: pick([
                        'Toxic Behavior',
                        'Team Killing',
                        'Exploiting',
                        'Inappropriate Language',
                        'Griefing'
                    ]),
                    timestamp: faker.date.between({
                        from: nowMinusDays(DEMO_CONFIG.timeSpanDays),
                        to: new Date()
                    }),
                    durationHours: int(24, 168),
                    appealStatus: pick([
                        'Pending',
                        'Approved',
                        'Rejected',
                        'Expired'
                    ])
                });
            }
        }

        // grava o lote de players
        await prisma.$transaction(async tx => {
            await tx.$executeRawUnsafe("SET LOCAL synchronous_commit = 'off'");
            await tx.player.createMany({ data: playerBatch });
        });

        // flush parcial dos dependentes
        if (
            pgStatsRows.length >= DEMO_CONFIG.BATCH_MISC ||
            pgmStatsRows.length >= DEMO_CONFIG.BATCH_MISC ||
            sessionsRows.length >= DEMO_CONFIG.BATCH_MISC ||
            purchaseRows.length >= DEMO_CONFIG.BATCH_MISC ||
            inventoryRows.length >= DEMO_CONFIG.BATCH_MISC ||
            lootEventsRows.length >= DEMO_CONFIG.BATCH_MISC ||
            bansRows.length >= DEMO_CONFIG.BATCH_MISC
        ) {
            await flushMisc();
        }

        spin.update(
            `Gerando players… ${Math.min(i + batchSize, DEMO_CONFIG.totalPlayers)}/${DEMO_CONFIG.totalPlayers}`
        );
    }
    await flushMisc();
    spin.succeed(`Players prontos: ${playerIds.length}`);

    // 3) Matchmakings (corrigido: coleta IDs no loop de geração)
    spin.start('Gerando matchmakings…');
    const matchmakingIds: string[] = [];
    const mmRows: Prisma.MatchmakingCreateManyInput[] = [];
    for (let i = 0; i < DEMO_CONFIG.MATCHMAKINGS; i++) {
        const id = randomUUID(); // <-- ID definido aqui
        matchmakingIds.push(id); // <-- guarda como string (sem undefined)
        mmRows.push({
            id, // <-- CreateMany recebe id
            createdAt: faker.date.past({ years: 1 }),
            averageKdRatio: float(0.5, 3, 2),
            averageLevel: float(10, 1000, 1),
            matchmakingType: pick(['ranked', 'casual']),
            regionId: pick(regions).id
        });
    }
    await prisma.matchmaking.createMany({ data: mmRows });
    spin.succeed(`Matchmakings: ${matchmakingIds.length}`);

    // 4) Matches + relacionamentos (stream, sem acumular)
    spin.start('Distribuindo matches…');
    const matchSchedules = distributeMatchesOverTime(DEMO_CONFIG.timeSpanDays);
    spin.succeed(`Agenda criada (${matchSchedules.length} entradas)`);

    spin.start('Gerando matches, stats, events e reports…');
    let matchesDone = 0;
    let reportsCount = 0;

    // buffers dos relacionamentos
    const pmsRows: Prisma.PlayerMatchStatsCreateManyInput[] = [];
    const eventRows: Prisma.MatchEventCreateManyInput[] = [];
    const reportRows: Prisma.ReportCreateManyInput[] = [];

    for (
        let i = 0;
        i < Math.min(DEMO_CONFIG.totalMatches, matchSchedules.length);
        i++
    ) {
        const schedule = matchSchedules[i];
        const gameMode = pick(gameModes);
        const map = pick(maps);
        const region = pick(regions);

        let outerMaxPlayers = gameMode.maxPlayers;
        if (map.name === 'Verdansk')
            outerMaxPlayers = Math.min(outerMaxPlayers, 150);
        if (map.name === 'Rebirth Island')
            outerMaxPlayers = Math.min(outerMaxPlayers, 44);

        const minPlayers = Math.min(DIST.playersPerMatchMin, outerMaxPlayers);
        const maxPlayers = Math.min(DIST.playersPerMatchMax, outerMaxPlayers);
        const playerCount = Math.max(
            minPlayers,
            Math.min(maxPlayers, int(minPlayers, maxPlayers))
        );

        const matchmakingId = pick(matchmakingIds);
        const matchId = randomUUID();

        await prisma.match.create({
            data: {
                id: matchId,
                gameModeId: gameMode.id,
                mapId: map.id,
                regionId: region.id,
                matchmakingId,
                startTime: schedule.startTime,
                endTime: schedule.endTime,
                durationSeconds: schedule.durationMinutes * 60,
                totalPlayersExpected: maxPlayers,
                totalPlayersReal: playerCount,
                totalTeamsReal: Math.ceil(playerCount / 4),
                botsEnabled: prob(0.3),
                botsCount: int(0, Math.floor(playerCount * 0.2)),
                loadoutDropEnabled: prob(0.8),
                gulagEnabled: map.hasGulag && prob(0.9),
                publicEventsEnabled: prob(0.7),
                circleInitialRadius: float(2000, 5000),
                circleFinalRadius: float(50, 200),
                circleShrinkPhases: int(5, 8)
            }
        });

        // players desta partida
        const matchPlayers = pickN(playerIds, playerCount);

        // PlayerMatchStats
        for (const pid of matchPlayers) {
            const ms = generateMatchStats();
            pmsRows.push({
                playerId: pid,
                matchId,
                kills: ms.kills,
                deaths: ms.deaths,
                headshots: ms.headshots,
                assists: ms.assists,
                shots: ms.shots,
                misses: ms.misses,
                scorePerMinute: ms.scorePerMinute,
                timePlayed: ms.timePlayed,
                win: ms.win,
                position: ms.position,
                loadoutId: pick(loadouts).id,
                operatorId: pick(operators).id
            });
            if (pmsRows.length >= DEMO_CONFIG.BATCH_PMS) {
                await prisma.playerMatchStats.createMany({
                    data: pmsRows.splice(0)
                });
            }
        }

        // MatchStats
        await prisma.matchStats.create({
            data: {
                matchId,
                totalKills: int(100, 500),
                totalHeadshots: int(50, 200),
                durationMinutes: schedule.durationMinutes,
                playersAliveEnd: int(1, 10),
                teamWinnerId: randomUUID(),
                vehiclesUsed: int(0, 20),
                reportsCount: 0,
                bansDuringMatch: 0,
                averageLatencyMs: float(20, 150, 1)
            }
        });

        // Eventos
        let playersAlive = playerCount;
        let playersDead = 0;
        let teamsAlive = Math.ceil(playerCount / 4);
        let teamsEliminated = 0;
        const eventsPerMatch = int(50, 200);

        for (let e = 0; e < eventsPerMatch; e++) {
            const elapsedSeconds = int(0, schedule.durationMinutes * 60);
            const timestamp = new Date(
                schedule.startTime.getTime() + elapsedSeconds * 1000
            );
            const eventType = generateEventType(
                elapsedSeconds,
                schedule.durationMinutes * 60,
                playersAlive
            );

            if (eventType === 'player_eliminated') {
                playersAlive = Math.max(0, playersAlive - 1);
                playersDead++;
                if (playersAlive % 4 === 0) {
                    teamsEliminated++;
                    teamsAlive = Math.max(0, teamsAlive - 1);
                }
            } else if (eventType === 'player_revived') {
                playersAlive = Math.min(playerCount, playersAlive + 1);
                playersDead = Math.max(0, playersDead - 1);
            }

            const actor = /kill|damage|revive/.test(eventType)
                ? pick(matchPlayers)
                : null;
            let target: string | null = null;
            if (actor && /kill|damage|revive/.test(eventType)) {
                do {
                    target = pick(matchPlayers);
                } while (target === actor);
            }

            eventRows.push({
                matchId,
                timestamp,
                elapsedSeconds,
                eventType,
                actorPlayerId: actor,
                targetPlayerId: target,
                details: JSON.stringify(generateEventDetails(eventType)),
                playersAlive,
                playersDead,
                playersSpectating: Math.floor(playersDead * 0.3),
                teamsAlive,
                teamsEliminated,
                teamsSpectating: Math.floor(teamsEliminated * 0.2),
                vehicleId:
                    /vehicle/.test(eventType) && vehicles.length
                        ? pick(vehicles).id
                        : null
            });

            if (eventRows.length >= DEMO_CONFIG.BATCH_EVENTS) {
                await prisma.matchEvent.createMany({
                    data: eventRows.splice(0)
                });
            }
        }

        // Reports
        const reportCount = int(
            DIST.reportsPerMatchMin,
            DIST.reportsPerMatchMax
        );
        for (let r = 0; r < reportCount; r++) {
            if (matchPlayers.length < 2) break;
            const reporter = pick(matchPlayers);
            let reported: string;
            do {
                reported = pick(matchPlayers);
            } while (reported === reporter);

            reportRows.push({
                reporterId: reporter,
                reportedId: reported,
                matchId,
                reason: pick([
                    'Aimbot',
                    'Wallhack',
                    'Speedhack',
                    'Toxic Behavior',
                    'Team Killing',
                    'Griefing',
                    'Exploiting'
                ]),
                timestamp: faker.date.between({
                    from: schedule.startTime,
                    to: schedule.endTime
                }),
                details: JSON.stringify({
                    evidence: faker.lorem.sentence(),
                    matchTime: int(0, schedule.durationMinutes * 60),
                    location: `${faker.location.latitude()}, ${faker.location.longitude()}`
                })
            });
            if (reportRows.length >= DEMO_CONFIG.BATCH_MISC) {
                await prisma.report.createMany({ data: reportRows.splice(0) });
            }
        }
        reportsCount += reportCount;

        // Flush por iteração (mantém memória baixa)
        if (pmsRows.length)
            await prisma.playerMatchStats.createMany({
                data: pmsRows.splice(0)
            });
        if (eventRows.length)
            await prisma.matchEvent.createMany({ data: eventRows.splice(0) });
        if (reportRows.length)
            await prisma.report.createMany({ data: reportRows.splice(0) });

        matchesDone++;
        if (matchesDone % 5 === 0 || matchesDone === DEMO_CONFIG.totalMatches) {
            spin.update(
                `Gerando matches… ${matchesDone}/${DEMO_CONFIG.totalMatches}`
            );
        }
    }
    spin.succeed(`Matches prontas: ${matchesDone}`);

    // 5) MatchmakingPlayer (em lotes)
    spin.start('Gerando matchmaking players…');
    const mmPlayerRows: Prisma.MatchmakingPlayerCreateManyInput[] = [];
    for (const mmId of matchmakingIds) {
        const n = int(50, 150);
        const mmPlayers = pickN(playerIds, n);
        for (const pid of mmPlayers) {
            mmPlayerRows.push({
                matchmakingId: mmId,
                playerId: pid,
                skillRating: float(0.5, 5.0, 2),
                latencyMs: int(20, 200),
                isHacker: false
            });
            if (mmPlayerRows.length >= DEMO_CONFIG.BATCH_MISC) {
                await prisma.matchmakingPlayer.createMany({
                    data: mmPlayerRows.splice(0),
                    skipDuplicates: true
                });
            }
        }
    }
    if (mmPlayerRows.length) {
        await prisma.matchmakingPlayer.createMany({
            data: mmPlayerRows,
            skipDuplicates: true
        });
    }
    spin.succeed('Matchmaking players prontos');

    // 6) Resumo
    console.log('\n📊 Resumo (estimado):');
    console.log(`   - Players: ${playerIds.length}`);
    console.log(`   - Matches: ${matchesDone}`);
    console.log(
        `   - Sessions: ~${(playerIds.length * ((DIST.sessionsPerPlayerMin + DIST.sessionsPerPlayerMax) / 2)) | 0}`
    );
    console.log(`   - Reports: ~${reportsCount}`);
    console.log(`   - MatchEvents: ~${(matchesDone * ((50 + 200) / 2)) | 0}`);
    console.log(`   - Período: ${DEMO_CONFIG.timeSpanDays} dias`);
}

// ------------------------------
// Entrypoint
// ------------------------------
async function main() {
    const started = Date.now();
    console.log('🚀 Seed de demonstração (otimizado p/ baixa memória)…');
    try {
        await generateDemoData();
        const secs = ((Date.now() - started) / 1000).toFixed(1);
        console.log(`\n✅ Seed concluído em ${secs}s`);
    } catch (error) {
        console.error('❌ Erro durante o seed:', error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

if (require.main === module) {
    main().catch(() => process.exit(1));
}
