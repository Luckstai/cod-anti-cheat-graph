import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

interface MatchEventSeed {
    id: string;
    matchId: string;
    timestamp: Date;
    elapsedSeconds: number;
    eventType: string;
    actorPlayerId?: string;
    targetPlayerId?: string;
    details: any;
    playersAlive: number;
    playersDead: number;
    playersSpectating: number;
    teamsAlive: number;
    teamsEliminated: number;
    teamsSpectating: number;
    vehicleId?: string;
}

interface BatchEvent {
    id: string;
    matchId: string;
    timestamp: string;
    elapsedSeconds: number;
    eventType: string;
    details: string;
    playersAlive: number;
    playersDead: number;
    playersSpectating: number;
    teamsAlive: number;
    teamsEliminated: number;
    teamsSpectating: number;
}

interface BatchRelationship {
    type: 'ACTED_IN' | 'TARGETED_IN' | 'OCCURRED_IN' | 'INVOLVED_VEHICLE';
    eventId: string;
    playerId?: string;
    matchId?: string;
    vehicleId?: string;
}

// Tipos de eventos baseados no PostgreSQL
const EVENT_TYPES = [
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
    'self_revive_used',
    'headshot',
    'long_range_kill',
    'vehicle_kill',
    'team_kill',
    'suspicious_movement',
    'impossible_shot',
    'wall_bang',
    'no_scope_kill',
    'quick_scope',
    'flick_shot'
];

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
                    'Grau 5.56',
                    'HDR',
                    'Kar98k'
                ]),
                distance: faker.number.float({ min: 5, max: 500 }),
                headshot: faker.datatype.boolean(0.3),
                finalBlow: true,
                killStreak: faker.number.int({ min: 1, max: 10 }),
                damage: faker.number.int({ min: 100, max: 150 }),
                accuracy: faker.number.float({
                    min: 0.1,
                    max: 1.0,
                    fractionDigits: 2
                })
            };
        case 'headshot':
            return {
                ...baseDetails,
                weapon: faker.helpers.arrayElement([
                    'M4A1',
                    'AK-47',
                    'MP5',
                    'AX-50',
                    'Grau 5.56',
                    'HDR',
                    'Kar98k'
                ]),
                distance: faker.number.float({ min: 5, max: 800 }),
                damage: faker.number.int({ min: 150, max: 200 }),
                accuracy: faker.number.float({
                    min: 0.8,
                    max: 1.0,
                    fractionDigits: 2
                }),
                suspicious: faker.datatype.boolean(0.1) // 10% chance de ser suspeito
            };
        case 'impossible_shot':
            return {
                ...baseDetails,
                weapon: faker.helpers.arrayElement([
                    'M4A1',
                    'AK-47',
                    'MP5',
                    'AX-50',
                    'Grau 5.56',
                    'HDR',
                    'Kar98k'
                ]),
                distance: faker.number.float({ min: 800, max: 1500 }),
                damage: faker.number.int({ min: 100, max: 150 }),
                accuracy: 1.0, // Sempre 100% para tiros impossíveis
                suspicious: true,
                reason: faker.helpers.arrayElement([
                    'through_wall',
                    'no_line_of_sight',
                    'instant_180_degree_turn'
                ])
            };
        case 'suspicious_movement':
            return {
                ...baseDetails,
                movementType: faker.helpers.arrayElement([
                    'teleport',
                    'speed_hack',
                    'wall_clip',
                    'impossible_jump'
                ]),
                speed: faker.number.float({ min: 50, max: 200 }),
                suspicious: true,
                evidence: faker.lorem.sentence()
            };
        case 'vehicle_kill':
            return {
                ...baseDetails,
                vehicleType: faker.helpers.arrayElement([
                    'UAZ',
                    'ATV',
                    'Helicopter',
                    'Boat'
                ]),
                distance: faker.number.float({ min: 10, max: 300 }),
                headshot: faker.datatype.boolean(0.2),
                suspicious: faker.datatype.boolean(0.3)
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
                }),
                suspicious: faker.datatype.boolean(0.05) // 5% chance de ser suspeito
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

// Função para gerar tipo de evento baseado no tempo da partida e comportamento
const generateEventType = (
    elapsedSeconds: number,
    matchDuration: number,
    playersAlive: number,
    behaviorPattern?: string
): string => {
    const matchProgress = elapsedSeconds / matchDuration;

    // Ajustar probabilidades baseado no comportamento do player
    if (behaviorPattern === 'highPerformers') {
        // Players com alto desempenho têm mais headshots e kills
        return faker.helpers.arrayElement([
            'headshot',
            'player_eliminated',
            'weapon_shot',
            'killstreak_used'
        ]);
    } else if (behaviorPattern === 'inconsistent') {
        // Players inconsistentes têm eventos suspeitos
        return faker.helpers.arrayElement([
            'suspicious_movement',
            'impossible_shot',
            'wall_bang',
            'no_scope_kill'
        ]);
    } else if (behaviorPattern === 'subtle') {
        // Players sutis têm eventos normais mas com padrões suspeitos
        return faker.helpers.arrayElement([
            'weapon_shot',
            'player_damaged',
            'grenade_thrown',
            'vehicle_entered'
        ]);
    }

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
            'player_damaged',
            'headshot'
        ]);
    } else {
        // Meio da partida: mistura equilibrada
        return faker.helpers.arrayElement(EVENT_TYPES);
    }
};

export async function createMatchEvents(
    matches: any[],
    players: any[],
    vehicles: any[],
    countPerMatch = 200
) {
    console.log(`🎯 Criando ${countPerMatch} eventos por match (OTIMIZADO)...`);

    const session = driver.session();
    let totalEvents = 0;
    const BATCH_SIZE = 1000; // Processar em lotes de 1000 eventos

    try {
        for (let matchIndex = 0; matchIndex < matches.length; matchIndex++) {
            const match = matches[matchIndex];
            const matchDuration = match.durationSeconds || 1800;
            const eventsPerMatch = faker.number.int({
                min: Math.floor(countPerMatch * 0.8),
                max: Math.floor(countPerMatch * 1.2)
            });

            // Buscar players que participaram desta partida
            const matchPlayers = players.slice(
                0,
                Math.min(players.length, 150)
            );
            const playerIds = matchPlayers.map(p => p.id);

            let playersAlive = match.totalPlayersReal || 100;
            let playersDead = 0;
            let teamsAlive = Math.ceil((match.totalPlayersReal || 100) / 4);
            let teamsEliminated = 0;

            // Processar eventos em lotes
            for (
                let batchStart = 0;
                batchStart < eventsPerMatch;
                batchStart += BATCH_SIZE
            ) {
                const batchEnd = Math.min(
                    batchStart + BATCH_SIZE,
                    eventsPerMatch
                );
                const txc = session.beginTransaction();

                try {
                    // Criar todos os eventos do lote de uma vez
                    const batchEvents: BatchEvent[] = [];
                    const batchRelationships: BatchRelationship[] = [];

                    for (let i = batchStart; i < batchEnd; i++) {
                        const elapsedSeconds = faker.number.int({
                            min: 0,
                            max: matchDuration
                        });

                        const timestamp = new Date(
                            match.startTime.getTime() + elapsedSeconds * 1000
                        );

                        const eventType = generateEventType(
                            elapsedSeconds,
                            matchDuration,
                            playersAlive,
                            matchPlayers[i % matchPlayers.length]
                                ?.behaviorPattern
                        );

                        const eventDetails = generateEventDetails(
                            eventType,
                            match,
                            playersAlive
                        );

                        const actorPlayerId =
                            eventType.includes('kill') ||
                            eventType.includes('damage') ||
                            eventType.includes('shot') ||
                            eventType.includes('revive') ||
                            eventType.includes('movement')
                                ? faker.helpers.arrayElement(playerIds)
                                : null;

                        const targetPlayerId =
                            eventType.includes('kill') ||
                            eventType.includes('damage') ||
                            eventType.includes('revive')
                                ? faker.helpers.arrayElement(
                                      playerIds.filter(
                                          id => id !== actorPlayerId
                                      )
                                  )
                                : null;

                        // Atualizar contadores
                        if (eventType === 'player_eliminated') {
                            playersAlive = Math.max(0, playersAlive - 1);
                            playersDead++;
                            if (playersAlive % 4 === 0) {
                                teamsEliminated++;
                                teamsAlive = Math.max(0, teamsAlive - 1);
                            }
                        } else if (eventType === 'player_revived') {
                            playersAlive = Math.min(
                                match.totalPlayersReal || 100,
                                playersAlive + 1
                            );
                            playersDead = Math.max(0, playersDead - 1);
                        }

                        const eventId = faker.string.uuid();
                        const matchEvent = {
                            id: eventId,
                            matchId: match.id,
                            timestamp: timestamp.toISOString(),
                            elapsedSeconds,
                            eventType,
                            details: JSON.stringify(eventDetails),
                            playersAlive,
                            playersDead,
                            playersSpectating: Math.floor(playersDead * 0.3),
                            teamsAlive,
                            teamsEliminated,
                            teamsSpectating: Math.floor(teamsEliminated * 0.2)
                        };

                        batchEvents.push(matchEvent);

                        // Preparar relacionamentos
                        if (actorPlayerId) {
                            batchRelationships.push({
                                type: 'ACTED_IN',
                                eventId,
                                playerId: actorPlayerId
                            });
                        }

                        if (targetPlayerId) {
                            batchRelationships.push({
                                type: 'TARGETED_IN',
                                eventId,
                                playerId: targetPlayerId
                            });
                        }

                        batchRelationships.push({
                            type: 'OCCURRED_IN',
                            eventId,
                            matchId: match.id
                        });

                        if (
                            eventType.includes('vehicle') &&
                            vehicles.length > 0
                        ) {
                            batchRelationships.push({
                                type: 'INVOLVED_VEHICLE',
                                eventId,
                                vehicleId:
                                    faker.helpers.arrayElement(vehicles).id
                            });
                        }
                    }

                    // Criar todos os eventos do lote com UNWIND
                    if (batchEvents.length > 0) {
                        await txc.run(
                            `UNWIND $events as event
                             CREATE (e:MatchEvent {
                                 id: event.id,
                                 matchId: event.matchId,
                                 timestamp: datetime(event.timestamp),
                                 elapsedSeconds: event.elapsedSeconds,
                                 eventType: event.eventType,
                                 details: event.details,
                                 playersAlive: event.playersAlive,
                                 playersDead: event.playersDead,
                                 playersSpectating: event.playersSpectating,
                                 teamsAlive: event.teamsAlive,
                                 teamsEliminated: event.teamsEliminated,
                                 teamsSpectating: event.teamsSpectating
                             })`,
                            { events: batchEvents }
                        );
                    }

                    // Criar todos os relacionamentos do lote
                    if (batchRelationships.length > 0) {
                        await txc.run(
                            `UNWIND $relationships as rel
                             MATCH (e:MatchEvent {id: rel.eventId})
                             MATCH (p:Player {id: rel.playerId})
                             CREATE (p)-[:ACTED_IN]->(e)`,
                            {
                                relationships: batchRelationships.filter(
                                    r => r.type === 'ACTED_IN'
                                )
                            }
                        );

                        await txc.run(
                            `UNWIND $relationships as rel
                             MATCH (e:MatchEvent {id: rel.eventId})
                             MATCH (p:Player {id: rel.playerId})
                             CREATE (p)-[:TARGETED_IN]->(e)`,
                            {
                                relationships: batchRelationships.filter(
                                    r => r.type === 'TARGETED_IN'
                                )
                            }
                        );

                        await txc.run(
                            `UNWIND $relationships as rel
                             MATCH (e:MatchEvent {id: rel.eventId})
                             MATCH (m:Match {id: rel.matchId})
                             CREATE (e)-[:OCCURRED_IN]->(m)`,
                            {
                                relationships: batchRelationships.filter(
                                    r => r.type === 'OCCURRED_IN'
                                )
                            }
                        );

                        const vehicleRels = batchRelationships.filter(
                            r => r.type === 'INVOLVED_VEHICLE'
                        );
                        if (vehicleRels.length > 0) {
                            await txc.run(
                                `UNWIND $relationships as rel
                                 MATCH (e:MatchEvent {id: rel.eventId})
                                 MATCH (v:Vehicle {id: rel.vehicleId})
                                 CREATE (e)-[:INVOLVED_VEHICLE]->(v)`,
                                { relationships: vehicleRels }
                            );
                        }
                    }

                    await txc.commit();
                    totalEvents += batchEvents.length;

                    // Log de progresso a cada 10 matches
                    if (matchIndex % 10 === 0) {
                        console.log(
                            `📊 Progresso: ${matchIndex + 1}/${matches.length} matches processadas`
                        );
                    }
                } catch (error) {
                    await txc.rollback();
                    throw error;
                }
            }
        }

        console.log(
            `✅ ${totalEvents} match events criados no Neo4j (OTIMIZADO)`
        );
        return totalEvents;
    } catch (error) {
        console.error('❌ Erro ao criar match events:', error);
        throw error;
    } finally {
        await session.close();
    }
}
