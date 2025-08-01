import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

// Importar funções de seed individuais
import { createPlayers } from './players';
import { createLocations } from './locations';
import { createWeapons } from './weapons';
import { createHardwares } from './hardware';
import { createPlatforms } from './platforms';
import { createRegions } from './regions';
import { createSoftwareVersions } from './softwareVersions';
import { createOperators } from './operators';
import { createPerks } from './perks';
import { createPerkPackages } from './perkPackages';
import { createLoadouts } from './loadouts';
import { createMaps } from './maps';
import { createGameModes } from './gameModes';
import { createVehicles } from './vehicles';
import { createContracts } from './contracts';
import { createBuyStations } from './buyStations';
import { createLootBoxTypes } from './lootBoxTypes';
import { createMatches } from './matches';
import { createReports } from './reports';
import { createBans } from './bans';
import { createSessions } from './sessions';
import { createPurchases } from './purchases';
import { createInventory } from './inventory';
import { createMatchEvents } from './matchEvents';
import { createRelationships } from './relationships';

const NEO4J_CONFIG = {
    // Volume principal - AUMENTADO para ficar próximo do PostgreSQL
    totalPlayers: 2000,
    totalMatches: 500,
    timeSpanDays: 30,

    // Distribuição de players (similar ao PostgreSQL)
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

// Função para gerar horários realistas (similar ao PostgreSQL)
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
    const totalDays = NEO4J_CONFIG.timeSpanDays;

    for (let day = 0; day < totalDays; day++) {
        const matchesToday = faker.number.int(
            NEO4J_CONFIG.matches.matchesPerDay
        );

        for (let i = 0; i < matchesToday; i++) {
            const matchTime = generateRealisticMatchTime(day);
            const durationMinutes = faker.number.int(
                NEO4J_CONFIG.matches.durationMinutes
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

// Função para gerar stats baseados em behaviorPattern
const generatePlayerStats = (behaviorPattern: string | null) => {
    const baseStats = {
        kills: 0,
        deaths: 0,
        headshots: 0,
        accuracy: 0,
        scorePerMinute: 0,
        suspiciousLevel: 0
    };

    switch (behaviorPattern) {
        case 'highPerformers':
            return {
                ...baseStats,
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
                ...baseStats,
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
                ...baseStats,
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
                ...baseStats,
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
                ...baseStats,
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
};

// Função para gerar relacionamentos temporais realistas
const createTemporalRelationships = async (
    players: any[],
    matches: any[],
    matchSchedules: any[]
) => {
    const session = driver.session();
    const txc = session.beginTransaction();

    try {
        console.log('🕒 Criando relacionamentos temporais realistas...');

        // Criar relacionamentos PLAYED_IN com dados temporais e de performance
        for (const match of matches) {
            const matchSchedule = matchSchedules.find(
                m =>
                    new Date(m.startTime).getTime() ===
                    new Date(match.startTime).getTime()
            );

            if (!matchSchedule) continue;

            const playerCount = faker.number.int({ min: 50, max: 150 });
            const matchPlayers = faker.helpers.arrayElements(
                players,
                playerCount
            );

            for (const player of matchPlayers) {
                const stats = generatePlayerStats(player.behaviorPattern);

                await txc.run(
                    `
                    MATCH (p:Player {id: $playerId})
                    MATCH (m:Match {id: $matchId})
                    CREATE (p)-[r:PLAYED_IN {
                        kills: $kills,
                        deaths: $deaths,
                        headshots: $headshots,
                        accuracy: $accuracy,
                        scorePerMinute: $scorePerMinute,
                        suspiciousLevel: $suspiciousLevel,
                        startTime: datetime($startTime),
                        endTime: datetime($endTime),
                        durationMinutes: $durationMinutes,
                        position: $position,
                        teamId: $teamId,
                        loadoutUsed: $loadoutUsed,
                        operatorUsed: $operatorUsed
                    }]->(m)
                `,
                    {
                        playerId: player.id,
                        matchId: match.id,
                        ...stats,
                        startTime: matchSchedule.startTime.toISOString(),
                        endTime: matchSchedule.endTime.toISOString(),
                        durationMinutes: matchSchedule.durationMinutes,
                        position: faker.number.int({ min: 1, max: 150 }),
                        teamId: faker.string.uuid(),
                        loadoutUsed: faker.number
                            .int({ min: 1, max: 15 })
                            .toString(),
                        operatorUsed: faker.number
                            .int({ min: 1, max: 15 })
                            .toString()
                    }
                );
            }
        }

        // Criar relacionamentos temporais de sessions
        for (const player of players) {
            const sessionCount = faker.number.int(
                NEO4J_CONFIG.relationships.sessionsPerPlayer
            );

            for (let i = 0; i < sessionCount; i++) {
                const loginTime = faker.date.between({
                    from: new Date(
                        Date.now() -
                            NEO4J_CONFIG.timeSpanDays * 24 * 60 * 60 * 1000
                    ),
                    to: new Date()
                });
                const logoutTime = new Date(
                    loginTime.getTime() +
                        faker.number.int({ min: 1800000, max: 7200000 })
                );

                await txc.run(
                    `
                    MATCH (p:Player {id: $playerId})
                    MATCH (l:Location {id: $locationId})
                    CREATE (p)-[r:IN_SESSION {
                        loginTime: datetime($loginTime),
                        logoutTime: datetime($logoutTime),
                        durationMinutes: $durationMinutes,
                        ipAddress: $ipAddress,
                        userAgent: $userAgent,
                        headsetConnected: $headsetConnected,
                        inputDeviceConfig: $inputDeviceConfig
                    }]->(l)
                `,
                    {
                        playerId: player.id,
                        locationId: faker.number
                            .int({ min: 1, max: 50 })
                            .toString(),
                        loginTime: loginTime.toISOString(),
                        logoutTime: logoutTime.toISOString(),
                        durationMinutes: Math.floor(
                            (logoutTime.getTime() - loginTime.getTime()) / 60000
                        ),
                        ipAddress: faker.internet.ip(),
                        userAgent: faker.internet.userAgent(),
                        headsetConnected: faker.datatype.boolean(0.7),
                        inputDeviceConfig: JSON.stringify({
                            sensitivity: faker.number.int({ min: 1, max: 20 }),
                            dpi: faker.number.int({ min: 400, max: 3200 }),
                            pollingRate: faker.number.int({
                                min: 125,
                                max: 1000
                            })
                        })
                    }
                );
            }
        }

        // Criar relacionamentos de reports com dados temporais
        for (const match of matches) {
            const reportCount = faker.number.int(
                NEO4J_CONFIG.relationships.reportsPerMatch
            );

            for (let i = 0; i < reportCount; i++) {
                const reporter = faker.helpers.arrayElement(players);
                const reported = faker.helpers.arrayElement(
                    players.filter(p => p.id !== reporter.id)
                );

                await txc.run(
                    `
                    MATCH (reporter:Player {id: $reporterId})
                    MATCH (reported:Player {id: $reportedId})
                    MATCH (m:Match {id: $matchId})
                    CREATE (reporter)-[r:REPORTED {
                        reason: $reason,
                        timestamp: datetime($timestamp),
                        matchTime: $matchTime,
                        evidence: $evidence,
                        severity: $severity,
                        reviewed: $reviewed,
                        actionTaken: $actionTaken
                    }]->(reported)
                    CREATE (reporter)-[:REPORTED_IN_MATCH]->(m)
                `,
                    {
                        reporterId: reporter.id,
                        reportedId: reported.id,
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
                        timestamp: faker.date
                            .between({
                                from: new Date(match.startTime),
                                to: new Date(match.endTime)
                            })
                            .toISOString(),
                        matchTime: faker.number.int({ min: 0, max: 1800 }),
                        evidence: faker.lorem.sentence(),
                        severity: faker.helpers.arrayElement([
                            'low',
                            'medium',
                            'high'
                        ]),
                        reviewed: faker.datatype.boolean(0.3),
                        actionTaken: faker.helpers.arrayElement([
                            'none',
                            'warning',
                            'temp_ban',
                            'perm_ban'
                        ])
                    }
                );
            }
        }

        await txc.commit();
        console.log('✅ Relacionamentos temporais criados com sucesso!');
    } catch (error) {
        await txc.rollback();
        console.error('❌ Erro ao criar relacionamentos temporais:', error);
        throw error;
    } finally {
        await session.close();
    }
};

async function main() {
    try {
        console.log(
            '🚀 Iniciando seed completo do Neo4j com dados realistas...'
        );
        console.log(
            `📊 Configuração: ${NEO4J_CONFIG.totalPlayers} players, ${NEO4J_CONFIG.totalMatches} matches, ${NEO4J_CONFIG.timeSpanDays} dias`
        );

        // Limpar base primeiro
        console.log('🧹 Limpando base Neo4j...');
        const session = driver.session();
        await session.run('MATCH (n) DETACH DELETE n');
        await session.close();

        console.log('📦 Criando entidades básicas...');

        // Criar entidades básicas
        const players = await createPlayers(NEO4J_CONFIG.totalPlayers);
        const locations = await createLocations(100);
        const weapons = await createWeapons(30);
        const hardwares = await createHardwares(20);
        const platforms = await createPlatforms();
        const regions = await createRegions();
        const softwareVersions = await createSoftwareVersions(15);
        const operators = await createOperators(25);
        const perks = await createPerks(30);
        const perkPackages = await createPerkPackages(10);
        const loadouts = await createLoadouts(weapons, perkPackages, 30);
        const maps = await createMaps(8);
        const gameModes = await createGameModes(6);
        const vehicles = await createVehicles(15);
        const contracts = await createContracts(12);
        const buyStations = await createBuyStations(8);
        const lootBoxTypes = await createLootBoxTypes(6);

        console.log('🎮 Criando entidades de gameplay...');

        // Distribuir matches ao longo do tempo
        const matchSchedules = distributeMatchesOverTime();
        const matches = await createMatches(NEO4J_CONFIG.totalMatches);

        console.log('🔗 Criando entidades de relacionamento...');

        // Criar entidades de relacionamento
        const reports = await createReports(players, matches, 2000);
        const bans = await createBans(players, 100);
        const sessions = await createSessions(players, locations, 24000);
        const purchases = await createPurchases(players, 10000);
        const inventory = await createInventory(players, 24000);

        // Criar MatchEvents - CRUCIAL para detecção de hackers
        const matchEvents = await createMatchEvents(
            matches,
            players,
            vehicles,
            100 // Reduzido para 100 eventos por match para acelerar
        );

        console.log('🌐 Criando relacionamentos complexos...');

        // Criar relacionamentos básicos
        await createRelationships();

        // Criar relacionamentos temporais realistas
        await createTemporalRelationships(players, matches, matchSchedules);

        console.log('🎉 Seed completo do Neo4j finalizado com sucesso!');
        console.log('📊 Resumo:');
        console.log(
            `  - Players: ${players.length} (com padrões comportamentais)`
        );
        console.log(
            `  - Matches: ${matches.length} (distribuídas temporalmente)`
        );
        console.log(`  - Sessions: 24000 (com dados temporais)`);
        console.log(`  - Reports: 2000 (com evidências)`);
        console.log(
            `  - MatchEvents: ${matchEvents} (comportamentos detalhados)`
        );
        console.log(`  - Relacionamentos temporais e de performance criados`);
        console.log(
            `  - Dados coerentes e realistas para detecção de hackers!`
        );
    } catch (error) {
        console.error('❌ Erro durante o seed do Neo4j:', error);
        throw error;
    } finally {
        await driver.close();
    }
}

if (require.main === module) {
    main().catch(console.error);
}

export { main as seedNeo4j };
