// prisma/seeds-postgres/demoSeed.ts
import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';
import { clearDatabase } from './clear';

const prisma = new PrismaClient();

const DEMO_CONFIG = {
    // Volume principal
    totalPlayers: 2000,
    totalMatches: 500,
    timeSpanDays: 30,

    // Distribuição de players
    playerDistribution: {
        common: 85, // 1700 players
        pro: 10, // 200 players
        bot: 5 // 100 players
    },

    // Padrões de comportamento (sem mencionar hackers)
    behaviorPatterns: {
        highPerformers: { percentage: 2, count: 40 }, // 40 players
        inconsistent: { percentage: 3, count: 60 }, // 60 players
        subtle: { percentage: 5, count: 100 }, // 100 players
        temporal: { percentage: 2, count: 40 } // 40 players
    },

    // Configurações de matches
    matches: {
        playersPerMatch: { min: 50, max: 150 },
        durationMinutes: { min: 15, max: 30 },
        matchesPerDay: { min: 10, max: 25 }
    },

    // Configurações de relacionamentos
    relationships: {
        sessionsPerPlayer: { min: 5, max: 20 },
        matchesPerPlayer: { min: 10, max: 50 },
        reportsPerMatch: { min: 0, max: 8 }
    }
};

// Função para gerar horários realistas
const generateRealisticMatchTime = (dayOffset: number) => {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() - dayOffset);

    // Distribuição por hora
    const hourRanges = [
        { start: 18, end: 22, weight: 0.4 },
        { start: 14, end: 18, weight: 0.3 },
        { start: 22, end: 2, weight: 0.2 }, // overnight
        { start: 2, end: 14, weight: 0.1 }
    ];

    const rand = Math.random();
    let cumulativeWeight = 0;
    let selectedRange;

    for (const range of hourRanges) {
        cumulativeWeight += range.weight;
        if (rand <= cumulativeWeight) {
            selectedRange = range;
            break;
        }
    }

    let hour: number;
    if (selectedRange.start <= selectedRange.end) {
        // Normal case
        hour = faker.number.int({
            min: selectedRange.start,
            max: selectedRange.end - 1
        });
    } else {
        // Overnight case (e.g., 22–2)
        const overnightHours = [
            ...Array.from(
                { length: 24 - selectedRange.start },
                (_, i) => selectedRange.start + i
            ),
            ...Array.from({ length: selectedRange.end }, (_, i) => i)
        ];
        hour = faker.helpers.arrayElement(overnightHours);
    }

    baseDate.setHours(hour, faker.number.int({ min: 0, max: 59 }), 0, 0);

    return baseDate;
};

// Função para distribuir matches ao longo do tempo
const distributeMatchesOverTime = () => {
    const matches: Array<{
        startTime: Date;
        endTime: Date;
        durationMinutes: number;
        dayOffset: number;
    }> = [];
    const totalDays = DEMO_CONFIG.timeSpanDays;

    for (let day = 0; day < totalDays; day++) {
        const matchesToday = faker.number.int(
            DEMO_CONFIG.matches.matchesPerDay
        );

        for (let i = 0; i < matchesToday; i++) {
            const matchTime = generateRealisticMatchTime(day);
            const durationMinutes = faker.number.int(
                DEMO_CONFIG.matches.durationMinutes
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

    // Ordenar por data
    return matches.sort(
        (a, b) => a.startTime.getTime() - b.startTime.getTime()
    );
};

async function generateDemoData() {
    console.log('🎮 Iniciando geração de dados para demonstração...');
    console.log(
        `📊 Configuração: ${DEMO_CONFIG.totalPlayers} players, ${DEMO_CONFIG.totalMatches} matches, ${DEMO_CONFIG.timeSpanDays} dias`
    );

    // Buscar dados de referência
    const platforms = await prisma.platform.findMany();
    const locations = await prisma.location.findMany();
    const hardware = await prisma.hardware.findMany();
    const softwareVersions = await prisma.softwareVersion.findMany();
    const weapons = await prisma.weapon.findMany();
    const operators = await prisma.operator.findMany();
    const perkPackages = await prisma.perkPackage.findMany();
    const maps = await prisma.map.findMany();
    const gameModes = await prisma.gameMode.findMany();
    const regions = await prisma.region.findMany();

    console.log('📊 Dados de referência carregados');

    // 1. Gerar Players
    console.log(' Gerando players...');
    const players: Array<any & { behaviorPattern: string | null }> = [];

    const playerTypes: ('common' | 'pro' | 'bot')[] = ['common', 'pro', 'bot'];

    for (const playerType of playerTypes) {
        const count = Math.floor(
            DEMO_CONFIG.totalPlayers *
                (DEMO_CONFIG.playerDistribution[playerType] / 100)
        );

        for (let i = 0; i < count; i++) {
            // Determinar padrão de comportamento
            let behaviorPattern: string | null = null;
            const playerIndex = players.length;

            if (
                playerIndex < DEMO_CONFIG.behaviorPatterns.highPerformers.count
            ) {
                behaviorPattern = 'highPerformers';
            } else if (
                playerIndex <
                DEMO_CONFIG.behaviorPatterns.highPerformers.count +
                    DEMO_CONFIG.behaviorPatterns.inconsistent.count
            ) {
                behaviorPattern = 'inconsistent';
            } else if (
                playerIndex <
                DEMO_CONFIG.behaviorPatterns.highPerformers.count +
                    DEMO_CONFIG.behaviorPatterns.inconsistent.count +
                    DEMO_CONFIG.behaviorPatterns.subtle.count
            ) {
                behaviorPattern = 'subtle';
            } else if (
                playerIndex <
                DEMO_CONFIG.behaviorPatterns.highPerformers.count +
                    DEMO_CONFIG.behaviorPatterns.inconsistent.count +
                    DEMO_CONFIG.behaviorPatterns.subtle.count +
                    DEMO_CONFIG.behaviorPatterns.temporal.count
            ) {
                behaviorPattern = 'temporal';
            }

            const player = await prisma.player.create({
                data: {
                    username: generateRealisticUsername(),
                    level: faker.number.int({ min: 1, max: 1000 }),
                    prestige: faker.number.int({ min: 0, max: 20 }),
                    xp: BigInt(faker.number.int({ min: 0, max: 1000000000 })),
                    platformId: getRandom(platforms).id,
                    locationId: getRandom(locations).id,
                    hardwareId: faker.datatype.boolean(0.8)
                        ? getRandom(hardware).id
                        : null,
                    softwareVersionId: faker.datatype.boolean(0.9)
                        ? getRandom(softwareVersions).id
                        : null,
                    inputDevice: faker.helpers.arrayElement([
                        'Keyboard + Mouse',
                        'Controller',
                        'Keyboard + Mouse + Controller'
                    ]),
                    playerType
                }
            });

            players.push({ ...player, behaviorPattern });
        }
    }

    console.log(`✅ ${players.length} players gerados`);

    // 2. Distribuir matches ao longo do tempo
    console.log('📅 Distribuindo matches ao longo do tempo...');
    const matchSchedules = distributeMatchesOverTime();
    const matches: any[] = [];

    // Crie alguns matchmakings para usar nas partidas
    const matchmakings: any[] = [];
    for (let i = 0; i < 50; i++) {
        const region = getRandom(regions);
        matchmakings.push(
            await prisma.matchmaking.create({
                data: {
                    createdAt: faker.date.past({ years: 1 }),
                    averageKdRatio: faker.number.float({
                        min: 0.5,
                        max: 3,
                        fractionDigits: 2
                    }),
                    averageLevel: faker.number.float({
                        min: 10,
                        max: 1000,
                        fractionDigits: 1
                    }),
                    matchmakingType: faker.helpers.arrayElement([
                        'ranked',
                        'casual'
                    ]),
                    regionId: region.id
                }
            })
        );
    }

    for (
        let i = 0;
        i < Math.min(DEMO_CONFIG.totalMatches, matchSchedules.length);
        i++
    ) {
        const schedule = matchSchedules[i];
        const gameMode = getRandom(gameModes);
        const map = getRandom(maps);
        const region = getRandom(regions);

        let outerMaxPlayers = gameMode.maxPlayers;
        if (map.name === 'Verdansk')
            outerMaxPlayers = Math.min(outerMaxPlayers, 150);
        if (map.name === 'Rebirth Island')
            outerMaxPlayers = Math.min(outerMaxPlayers, 44);

        const minPlayers = Math.min(
            DEMO_CONFIG.matches.playersPerMatch.min,
            outerMaxPlayers
        );
        const maxPlayers = Math.min(
            DEMO_CONFIG.matches.playersPerMatch.max,
            outerMaxPlayers
        );
        const playerCount =
            minPlayers > maxPlayers
                ? maxPlayers
                : faker.number.int({ min: minPlayers, max: maxPlayers });

        const matchmaking = getRandom(matchmakings);

        const match = await prisma.match.create({
            data: {
                gameModeId: gameMode.id,
                mapId: map.id,
                regionId: region.id,
                matchmakingId: matchmaking.id, // <-- use um id válido aqui
                startTime: schedule.startTime,
                endTime: schedule.endTime,
                durationSeconds: schedule.durationMinutes * 60,
                totalPlayersExpected: maxPlayers,
                totalPlayersReal: playerCount,
                totalTeamsReal: Math.ceil(playerCount / 4),
                botsEnabled: faker.datatype.boolean(0.3),
                botsCount: faker.number.int({
                    min: 0,
                    max: Math.floor(playerCount * 0.2)
                }),
                loadoutDropEnabled: faker.datatype.boolean(0.8),
                gulagEnabled: map.hasGulag && faker.datatype.boolean(0.9),
                publicEventsEnabled: faker.datatype.boolean(0.7),
                circleInitialRadius: faker.number.float({
                    min: 2000,
                    max: 5000
                }),
                circleFinalRadius: faker.number.float({ min: 50, max: 200 }),
                circleShrinkPhases: faker.number.int({ min: 5, max: 8 })
            }
        });

        matches.push(match);
    }

    console.log(
        `✅ ${matches.length} matches distribuídas ao longo de ${DEMO_CONFIG.timeSpanDays} dias`
    );

    // 3. Gerar PlayerMatchStats
    console.log('📈 Gerando player match stats...');
    const loadouts = await prisma.loadout.findMany();

    if (loadouts.length === 0) {
        throw new Error(
            'Nenhum loadout encontrado. Execute o seed estático primeiro.'
        );
    }
    for (const match of matches) {
        const playerCount = faker.number.int({ min: 50, max: 150 });
        const matchPlayers = getRandomSubset(players, playerCount, playerCount);

        for (const player of matchPlayers) {
            const matchStats = generateMatchStats(player);

            await prisma.playerMatchStats.create({
                data: {
                    playerId: player.id,
                    matchId: match.id,
                    kills: matchStats.kills,
                    deaths: matchStats.deaths,
                    headshots: matchStats.headshots,
                    assists: matchStats.assists,
                    shots: matchStats.shots,
                    misses: matchStats.misses,
                    scorePerMinute: matchStats.scorePerMinute,
                    timePlayed: matchStats.timePlayed,
                    win: matchStats.win,
                    position: matchStats.position,
                    loadoutId: getRandom(loadouts).id,
                    operatorId: getRandom(operators).id
                }
            });
        }

        // Criar MatchStats
        await prisma.matchStats.create({
            data: {
                matchId: match.id,
                totalKills: faker.number.int({ min: 100, max: 500 }),
                totalHeadshots: faker.number.int({ min: 50, max: 200 }),
                durationMinutes: Math.floor(match.durationSeconds / 60),
                playersAliveEnd: faker.number.int({ min: 1, max: 10 }),
                teamWinnerId: faker.string.uuid(),
                vehiclesUsed: faker.number.int({ min: 0, max: 20 }),
                reportsCount: 0,
                bansDuringMatch: 0,
                averageLatencyMs: faker.number.float({
                    min: 20,
                    max: 150,
                    fractionDigits: 1
                })
            }
        });
    }

    console.log('✅ Player match stats gerados');

    // 4. Gerar MatchEvents (comportamentos dos players durante as partidas)
    console.log('🎯 Gerando match events...');
    const vehicles = await prisma.vehicle.findMany();

    for (const match of matches) {
        const matchDuration = match.durationSeconds;
        const eventsPerMatch = faker.number.int({ min: 50, max: 200 }); // 50-200 eventos por partida

        // Buscar players que participaram desta partida
        const matchPlayers = await prisma.playerMatchStats.findMany({
            where: { matchId: match.id },
            select: { playerId: true }
        });

        if (matchPlayers.length === 0) continue;

        const playerIds = matchPlayers.map(p => p.playerId);
        let playersAlive = match.totalPlayersReal;
        let playersDead = 0;
        let teamsAlive = Math.ceil(match.totalPlayersReal / 4);
        let teamsEliminated = 0;

        for (let i = 0; i < eventsPerMatch; i++) {
            const elapsedSeconds = faker.number.int({
                min: 0,
                max: matchDuration
            });
            const timestamp = new Date(
                match.startTime.getTime() + elapsedSeconds * 1000
            );

            // Determinar tipo de evento baseado no tempo da partida
            const eventType = generateEventType(
                elapsedSeconds,
                matchDuration,
                playersAlive
            );

            // Gerar detalhes específicos do evento
            const eventDetails = generateEventDetails(
                eventType,
                match,
                playersAlive
            );

            // Selecionar actor e target (se aplicável)
            const actorPlayerId =
                eventType.includes('kill') ||
                eventType.includes('damage') ||
                eventType.includes('revive')
                    ? getRandom(playerIds)
                    : null;
            const targetPlayerId =
                eventType.includes('kill') ||
                eventType.includes('damage') ||
                eventType.includes('revive')
                    ? getRandom(playerIds.filter(id => id !== actorPlayerId))
                    : null;

            // Atualizar contadores baseado no tipo de evento
            if (eventType === 'player_eliminated') {
                playersAlive = Math.max(0, playersAlive - 1);
                playersDead++;
                if (playersAlive % 4 === 0) {
                    teamsEliminated++;
                    teamsAlive = Math.max(0, teamsAlive - 1);
                }
            } else if (eventType === 'player_revived') {
                playersAlive = Math.min(
                    match.totalPlayersReal,
                    playersAlive + 1
                );
                playersDead = Math.max(0, playersDead - 1);
            }

            await prisma.matchEvent.create({
                data: {
                    matchId: match.id,
                    timestamp,
                    elapsedSeconds,
                    eventType,
                    actorPlayerId,
                    targetPlayerId,
                    details: JSON.stringify(eventDetails),
                    playersAlive,
                    playersDead,
                    playersSpectating: Math.floor(playersDead * 0.3), // 30% dos mortos estão spectando
                    teamsAlive,
                    teamsEliminated,
                    teamsSpectating: Math.floor(teamsEliminated * 0.2), // 20% das equipes eliminadas spectando
                    vehicleId: eventType.includes('vehicle')
                        ? getRandom(vehicles)?.id
                        : null
                }
            });
        }
    }

    console.log('✅ Match events gerados');

    // 6. Gerar Sessions distribuídas no tempo
    console.log('🖥️ Gerando sessions...');
    for (const player of players) {
        const sessionCount = faker.number.int(
            DEMO_CONFIG.relationships.sessionsPerPlayer
        );

        for (let i = 0; i < sessionCount; i++) {
            const loginTime = faker.date.between({
                from: new Date(
                    Date.now() - DEMO_CONFIG.timeSpanDays * 24 * 60 * 60 * 1000
                ),
                to: new Date()
            });
            const logoutTime = new Date(
                loginTime.getTime() +
                    faker.number.int({ min: 1800000, max: 7200000 })
            );

            await prisma.session.create({
                data: {
                    playerId: player.id,
                    loginTime,
                    logoutTime,
                    ipAddress: faker.internet.ip(),
                    locationId: getRandom(locations).id,
                    userAgent: faker.internet.userAgent(),
                    inputDevice: player.inputDevice,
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
                }
            });
        }
    }

    console.log('✅ Sessions geradas');

    // 7. Gerar Reports
    console.log(' Gerando reports...');
    const reports: any[] = [];

    for (const match of matches) {
        const reportCount = faker.number.int(
            DEMO_CONFIG.relationships.reportsPerMatch
        );

        for (let i = 0; i < reportCount; i++) {
            const matchPlayers = await prisma.playerMatchStats.findMany({
                where: { matchId: match.id },
                select: { playerId: true }
            });

            if (matchPlayers.length >= 2) {
                const reporter = getRandom(matchPlayers);
                const reported = getRandom(
                    matchPlayers.filter(p => p.playerId !== reporter.playerId)
                );

                const report = await prisma.report.create({
                    data: {
                        reporterId: reporter.playerId,
                        reportedId: reported.playerId,
                        matchId: match.id,
                        reason: faker.helpers.arrayElement([
                            'Aimbot',
                            'Wallhack',
                            'Speedhack',
                            'Toxic Behavior',
                            'Team Killing',
                            'Griefing',
                            'Exploiting'
                        ]),
                        timestamp: faker.date.between({
                            from: match.startTime,
                            to: match.endTime
                        }),
                        details: JSON.stringify({
                            evidence: faker.lorem.sentence(),
                            matchTime: faker.number.int({
                                min: 0,
                                max: match.durationSeconds
                            }),
                            location: `${faker.location.latitude()}, ${faker.location.longitude()}`
                        })
                    }
                });

                reports.push(report);
            }
        }
    }

    console.log(`✅ ${reports.length} reports gerados`);

    // 8. Gerar PlayerGlobalStats
    console.log('📊 Gerando player global stats...');
    for (const player of players) {
        const totalGames = faker.number.int({ min: 10, max: 500 });
        const totalWins = faker.number.int({
            min: 0,
            max: Math.floor(totalGames * 0.3)
        });
        const totalKills = faker.number.int({ min: 0, max: totalGames * 15 });
        const totalDeaths = faker.number.int({ min: 0, max: totalGames * 15 });
        const totalAssists = faker.number.int({ min: 0, max: totalGames * 8 });
        const totalHeadshots = faker.number.int({
            min: 0,
            max: Math.floor(totalKills * 0.4)
        });
        const totalTimePlayed = faker.number.float({
            min: 10,
            max: 1000,
            fractionDigits: 1
        });
        const totalShots = faker.number.int({
            min: totalKills,
            max: totalKills * 10
        });
        const totalHits = faker.number.int({
            min: totalKills,
            max: totalShots
        });
        const totalMisses = totalShots - totalHits;

        const kdRatio = totalDeaths > 0 ? totalKills / totalDeaths : totalKills;
        const headshotRatio = totalKills > 0 ? totalHeadshots / totalKills : 0;
        const scorePerMinute =
            totalTimePlayed > 0
                ? (totalKills * 100 + totalAssists * 50) / totalTimePlayed
                : 0;

        await prisma.playerGlobalStats.create({
            data: {
                playerId: player.id,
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
                totalMisses,
                killStreakMax: faker.number.int({ min: 1, max: 20 }),
                scorePerMinute,
                kdRatio,
                headshotRatio
            }
        });
    }
    console.log('✅ Player global stats gerados');

    // 9. Gerar PlayerGameModeStats
    console.log('🎮 Gerando player game mode stats...');
    for (const player of players) {
        const gameModesCount = faker.number.int({ min: 1, max: 4 });
        const selectedGameModes = getRandomSubset(
            gameModes,
            gameModesCount,
            gameModesCount
        );

        for (const gameMode of selectedGameModes) {
            const gamesPlayed = faker.number.int({ min: 5, max: 100 });
            const wins = faker.number.int({
                min: 0,
                max: Math.floor(gamesPlayed * 0.3)
            });
            const kills = faker.number.int({ min: 0, max: gamesPlayed * 15 });
            const deaths = faker.number.int({ min: 0, max: gamesPlayed * 15 });
            const timePlayed = faker.number.float({
                min: 2,
                max: 100,
                fractionDigits: 1
            });

            await prisma.playerGameModeStats.create({
                data: {
                    playerId: player.id,
                    gameModeId: gameMode.id,
                    wins,
                    gamesPlayed,
                    kills,
                    deaths,
                    score: BigInt(kills * 100 + wins * 1000),
                    timePlayedHours: timePlayed
                }
            });
        }
    }
    console.log('✅ Player game mode stats gerados');

    // 10. Gerar MatchmakingPlayer
    console.log('🎯 Gerando matchmaking players...');
    for (const matchmaking of matchmakings) {
        const playersInMatchmaking = faker.number.int({ min: 50, max: 150 });
        const selectedPlayers = getRandomSubset(
            players,
            playersInMatchmaking,
            playersInMatchmaking
        );

        for (const player of selectedPlayers) {
            await prisma.matchmakingPlayer.create({
                data: {
                    matchmakingId: matchmaking.id,
                    playerId: player.id,
                    skillRating: faker.number.float({
                        min: 0.5,
                        max: 5.0,
                        fractionDigits: 2
                    }),
                    latencyMs: faker.number.int({ min: 20, max: 200 }),
                    isHacker: false // Sempre false para manter a demonstração limpa
                }
            });
        }
    }
    console.log('✅ Matchmaking players gerados');

    // 11. Gerar Purchases
    console.log('🛒 Gerando purchases...');
    for (const player of players) {
        const purchaseCount = faker.number.int({ min: 0, max: 10 });

        for (let i = 0; i < purchaseCount; i++) {
            const itemTypes = [
                'Skin',
                'Bundle',
                'Battle Pass',
                'COD Points',
                'Operator'
            ];
            const itemType = faker.helpers.arrayElement(itemTypes);
            const itemNames = {
                Skin: [
                    'Golden Dragon',
                    'Shadow Ops',
                    'Tactical Elite',
                    'Urban Camo'
                ],
                Bundle: ['Warrior Pack', 'Elite Collection', 'Tactical Bundle'],
                'Battle Pass': ['Season 1', 'Season 2', 'Season 3'],
                'COD Points': ['1000 CP', '2000 CP', '5000 CP'],
                Operator: ['Ghost', 'Price', 'Soap', 'Gaz']
            };

            await prisma.purchase.create({
                data: {
                    playerId: player.id,
                    item: faker.helpers.arrayElement(itemNames[itemType]),
                    itemType,
                    priceUsd: faker.number.float({
                        min: 5,
                        max: 100,
                        fractionDigits: 2
                    }),
                    purchaseTime: faker.date.between({
                        from: new Date(
                            Date.now() -
                                DEMO_CONFIG.timeSpanDays * 24 * 60 * 60 * 1000
                        ),
                        to: new Date()
                    }),
                    paymentMethod: faker.helpers.arrayElement([
                        'Credit Card',
                        'PayPal',
                        'Gift Card',
                        'Crypto'
                    ])
                }
            });
        }
    }
    console.log('✅ Purchases gerados');

    // 12. Gerar Inventory
    console.log('🎒 Gerando inventory...');
    for (const player of players) {
        const inventoryCount = faker.number.int({ min: 5, max: 20 });

        for (let i = 0; i < inventoryCount; i++) {
            const itemTypes = [
                'Weapon Skin',
                'Operator Skin',
                'Emblem',
                'Calling Card',
                'Charm'
            ];
            const itemType = faker.helpers.arrayElement(itemTypes);
            const itemNames = {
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
            };

            await prisma.inventory.create({
                data: {
                    playerId: player.id,
                    itemName: faker.helpers.arrayElement(itemNames[itemType]),
                    itemType,
                    equipped: faker.datatype.boolean(0.3),
                    acquiredAt: faker.date.between({
                        from: new Date(
                            Date.now() -
                                DEMO_CONFIG.timeSpanDays * 24 * 60 * 60 * 1000
                        ),
                        to: new Date()
                    })
                }
            });
        }
    }
    console.log('✅ Inventory gerado');

    // 13. Gerar LootBoxEvents
    console.log('📦 Gerando loot box events...');
    const mapLootBoxes = await prisma.mapLootBox.findMany();

    for (const player of players) {
        const lootBoxCount = faker.number.int({ min: 0, max: 5 });

        for (let i = 0; i < lootBoxCount; i++) {
            const mapLootBox = getRandom(mapLootBoxes);
            const lootBoxType = await prisma.lootBoxType.findUnique({
                where: { id: mapLootBox.lootBoxTypeId }
            });

            if (lootBoxType) {
                await prisma.lootBoxEvent.create({
                    data: {
                        playerId: player.id,
                        matchId: null, // Pode ser null para eventos fora de partida
                        mapLootBoxId: mapLootBox.id,
                        timestamp: faker.date.between({
                            from: new Date(
                                Date.now() -
                                    DEMO_CONFIG.timeSpanDays *
                                        24 *
                                        60 *
                                        60 *
                                        1000
                            ),
                            to: new Date()
                        }),
                        lootBoxTypeId: lootBoxType.id,
                        contentType: faker.helpers.arrayElement([
                            'weapon',
                            'ammo',
                            'cash',
                            'equipment'
                        ]),
                        loadoutId: null,
                        details: JSON.stringify({
                            location: `${faker.location.latitude()}, ${faker.location.longitude()}`,
                            rarity: faker.helpers.arrayElement([
                                'common',
                                'rare',
                                'epic',
                                'legendary'
                            ])
                        })
                    }
                });
            }
        }
    }
    console.log('✅ Loot box events gerados');

    // 14. Gerar Bans (poucos para manter realismo)
    console.log('🚫 Gerando bans...');
    const banCount = faker.number.int({ min: 5, max: 20 }); // Poucos bans para realismo
    const playersToBan = getRandomSubset(players, banCount, banCount);

    for (const player of playersToBan) {
        await prisma.ban.create({
            data: {
                playerId: player.id,
                reason: faker.helpers.arrayElement([
                    'Toxic Behavior',
                    'Team Killing',
                    'Exploiting',
                    'Inappropriate Language',
                    'Griefing'
                ]),
                timestamp: faker.date.between({
                    from: new Date(
                        Date.now() -
                            DEMO_CONFIG.timeSpanDays * 24 * 60 * 60 * 1000
                    ),
                    to: new Date()
                }),
                durationHours: faker.number.int({ min: 24, max: 168 }), // 1-7 dias
                appealStatus: faker.helpers.arrayElement([
                    'Pending',
                    'Approved',
                    'Rejected',
                    'Expired'
                ])
            }
        });
    }
    console.log('✅ Bans gerados');

    console.log('🎉 Geração de dados para demonstração concluída!');
    console.log('📊 Resumo:');
    console.log(`   - Players: ${players.length}`);
    console.log(`   - Matches: ${matches.length}`);
    console.log(`   - Sessions: ${players.length * 12} (estimado)`);
    console.log(`   - Reports: ${reports.length}`);
    console.log(`   - MatchEvents: ${matches.length * 125} (estimado)`);
    console.log(`   - Purchases: ${players.length * 5} (estimado)`);
    console.log(`   - Inventory: ${players.length * 12} (estimado)`);
    console.log(`   - Bans: ${banCount}`);
    console.log(`   - Período: ${DEMO_CONFIG.timeSpanDays} dias`);

    return {
        players,
        matches,
        reports,
        timeSpan: DEMO_CONFIG.timeSpanDays
    };
}

// Funções auxiliares (implementar conforme necessário)
const getRandom = <T>(arr: T[]): T =>
    arr[Math.floor(Math.random() * arr.length)];
const getRandomSubset = <T>(arr: T[], min: number, max: number): T[] => {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    const count = faker.number.int({ min, max });
    return shuffled.slice(0, count);
};

// Set para garantir nomes únicos
const usedUsernames = new Set<string>();

const generateRealisticUsername = (): string => {
    let username: string;
    let attempts = 0;
    const maxAttempts = 100;

    do {
        // Gerar nome baseado em padrões de Call of Duty
        const patterns = [
            () =>
                `${faker.person.firstName()}${faker.number.int({ min: 1, max: 999 })}`,
            () =>
                `${faker.person.lastName()}${faker.number.int({ min: 1, max: 999 })}`,
            () => `${faker.person.firstName()}_${faker.person.lastName()}`,
            () =>
                `${faker.person.firstName()}${faker.person.lastName()}${faker.number.int({ min: 10, max: 99 })}`,
            () =>
                `${faker.word.adjective()}${faker.word.noun()}${faker.number.int({ min: 1, max: 999 })}`,
            () => `${faker.word.adjective()}_${faker.word.noun()}`,
            () =>
                `${faker.word.noun()}${faker.number.int({ min: 1, max: 999 })}`,
            () =>
                `${faker.person.firstName()}${faker.helpers.arrayElement(['X', 'Z', 'Q', 'V'])}${faker.number.int({ min: 1, max: 999 })}`,
            () =>
                `${faker.helpers.arrayElement(['Ghost', 'Shadow', 'Wolf', 'Eagle', 'Tiger', 'Lion', 'Bear', 'Hawk'])}${faker.number.int({ min: 1, max: 999 })}`,
            () =>
                `${faker.helpers.arrayElement(['Pro', 'Elite', 'Tactical', 'Stealth', 'Combat'])}${faker.person.firstName()}${faker.number.int({ min: 1, max: 99 })}`
        ];

        const pattern = faker.helpers.arrayElement(patterns);
        username = pattern();
        attempts++;

        // Se tentou muitas vezes, adicionar timestamp para garantir unicidade
        if (attempts >= maxAttempts) {
            username = `${faker.person.firstName()}${Date.now()}${faker.number.int({ min: 1, max: 999 })}`;
            break;
        }
    } while (usedUsernames.has(username));

    usedUsernames.add(username);
    return username;
};

const generateMatchStats = (player: any) => {
    // Implementar geração de stats baseada no behaviorPattern
    return {
        kills: faker.number.int({ min: 0, max: 15 }),
        deaths: faker.number.int({ min: 0, max: 15 }),
        headshots: faker.number.int({ min: 0, max: 10 }),
        assists: faker.number.int({ min: 0, max: 8 }),
        shots: faker.number.int({ min: 10, max: 50 }),
        misses: faker.number.int({ min: 5, max: 30 }),
        scorePerMinute: faker.number.float({
            min: 50,
            max: 400,
            fractionDigits: 2
        }),
        timePlayed: faker.number.float({ min: 5, max: 25, fractionDigits: 1 }),
        win: faker.datatype.boolean(0.1),
        position: faker.number.int({ min: 1, max: 50 })
    };
};

// Função para gerar tipo de evento baseado no tempo da partida
const generateEventType = (
    elapsedSeconds: number,
    matchDuration: number,
    playersAlive: number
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

    // Ajustar probabilidades baseado no progresso da partida
    if (matchProgress < 0.2) {
        // Início da partida: mais eventos de loot, veículos, contracts
        return faker.helpers.arrayElement([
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
        // Final da partida: mais eliminações, gulag, circle shrinking
        return faker.helpers.arrayElement([
            'player_eliminated',
            'gulag_started',
            'gulag_completed',
            'circle_shrinking',
            'killstreak_used',
            'self_revive_used',
            'player_damaged'
        ]);
    } else {
        // Meio da partida: mistura equilibrada
        return faker.helpers.arrayElement(eventTypes);
    }
};

// Função para gerar detalhes específicos do evento
const generateEventDetails = (
    eventType: string,
    match: any,
    playersAlive: number
): any => {
    const baseDetails = {
        location: {
            x: faker.number.float({ min: 0, max: 1000 }),
            y: faker.number.float({ min: 0, max: 1000 }),
            z: faker.number.float({ min: 0, max: 100 })
        },
        timestamp: new Date().toISOString()
    };

    switch (eventType) {
        case 'player_eliminated':
            return {
                ...baseDetails,
                weapon: faker.helpers.arrayElement([
                    'M4A1',
                    'AK-47',
                    'MP5',
                    'AX-50',
                    'Grau 5.56'
                ]),
                distance: faker.number.float({ min: 5, max: 500 }),
                headshot: faker.datatype.boolean(0.3),
                finalBlow: true,
                killStreak: faker.number.int({ min: 1, max: 10 })
            };
        case 'player_damaged':
            return {
                ...baseDetails,
                weapon: faker.helpers.arrayElement([
                    'M4A1',
                    'AK-47',
                    'MP5',
                    'AX-50',
                    'Grau 5.56'
                ]),
                damage: faker.number.int({ min: 10, max: 150 }),
                distance: faker.number.float({ min: 5, max: 500 }),
                headshot: faker.datatype.boolean(0.2),
                armorBroken: faker.datatype.boolean(0.4)
            };
        case 'weapon_shot':
            return {
                ...baseDetails,
                weapon: faker.helpers.arrayElement([
                    'M4A1',
                    'AK-47',
                    'MP5',
                    'AX-50',
                    'Grau 5.56'
                ]),
                ammoRemaining: faker.number.int({ min: 0, max: 30 }),
                recoilPattern: faker.helpers.arrayElement([
                    'controlled',
                    'spray',
                    'burst',
                    'single'
                ]),
                accuracy: faker.number.float({
                    min: 0.1,
                    max: 1.0,
                    fractionDigits: 2
                })
            };
        case 'vehicle_entered':
            return {
                ...baseDetails,
                vehicleType: faker.helpers.arrayElement([
                    'UAZ',
                    'ATV',
                    'Helicopter',
                    'Boat'
                ]),
                seat: faker.helpers.arrayElement([
                    'driver',
                    'passenger',
                    'gunner'
                ]),
                fuelLevel: faker.number.float({
                    min: 0.1,
                    max: 1.0,
                    fractionDigits: 2
                })
            };
        case 'grenade_thrown':
            return {
                ...baseDetails,
                grenadeType: faker.helpers.arrayElement([
                    'Frag',
                    'Stun',
                    'Smoke',
                    'Flash',
                    'Semtex'
                ]),
                trajectory: {
                    start: {
                        x: faker.number.float({ min: 0, max: 1000 }),
                        y: faker.number.float({ min: 0, max: 1000 })
                    },
                    end: {
                        x: faker.number.float({ min: 0, max: 1000 }),
                        y: faker.number.float({ min: 0, max: 1000 })
                    }
                },
                cookTime: faker.number.float({
                    min: 0,
                    max: 3,
                    fractionDigits: 1
                })
            };
        case 'contract_started':
            return {
                ...baseDetails,
                contractType: faker.helpers.arrayElement([
                    'Scavenger',
                    'Bounty',
                    'Recon',
                    'Supply Run'
                ]),
                targetLocation: {
                    x: faker.number.float({ min: 0, max: 1000 }),
                    y: faker.number.float({ min: 0, max: 1000 })
                },
                timeLimit: faker.number.int({ min: 60, max: 300 })
            };
        case 'circle_shrinking':
            return {
                ...baseDetails,
                newRadius: faker.number.float({ min: 100, max: 2000 }),
                damagePerSecond: faker.number.float({
                    min: 1,
                    max: 10,
                    fractionDigits: 1
                }),
                phase: faker.number.int({ min: 1, max: 8 })
            };
        case 'gulag_started':
            return {
                ...baseDetails,
                gulagType: faker.helpers.arrayElement(['1v1', '2v2']),
                weapon: faker.helpers.arrayElement([
                    'Pistol',
                    'Shotgun',
                    'SMG'
                ]),
                opponent: faker.string.uuid()
            };
        default:
            return {
                ...baseDetails,
                description: faker.lorem.sentence(),
                intensity: faker.number.int({ min: 1, max: 10 })
            };
    }
};

async function main() {
    try {
        console.log('🌱 Executando seed estático...');
        const { execSync } = require('child_process');
        execSync('npx tsx prisma/seeds-postgres/seed.ts', { stdio: 'inherit' });
        await generateDemoData();
        console.log('✅ Seed para demonstração finalizado com sucesso!');
    } catch (error) {
        console.error('❌ Erro durante o seed:', error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

if (require.main === module) {
    main().catch(console.error);
}

export { generateDemoData };
