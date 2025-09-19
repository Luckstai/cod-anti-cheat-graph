import { Injectable, Logger } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { randomUUID } from 'crypto';

@Injectable()
export class BackofficeService {
    private readonly logger = new Logger(BackofficeService.name);

    constructor(private readonly neo4jService: Neo4jService) {}

    async shadowbanPlayer(
        username: string,
        reason: string = 'Manual shadowban via backoffice',
        durationDays: number = 7
    ) {
        this.logger.log(`Aplicando shadowban no player: ${username}`);

        // Primeiro, buscar o player pelo username
        const playerQuery = `
      MATCH (p:Player {username: $username})
      RETURN p.id AS playerId, p.username AS username
    `;

        const playerResult = await this.neo4jService.read(playerQuery, {
            username
        });

        if (playerResult.records.length === 0) {
            throw new Error(`Player com username '${username}' não encontrado`);
        }

        const playerId = playerResult.records[0].get('playerId');
        const playerUsername = playerResult.records[0].get('username');

        // Verificar se já existe shadowban ativo
        const existingShadowbanQuery = `
      MATCH (p:Player {id: $playerId})-[b:BANNED {type: 'temp'}]->(:Ban)
      WHERE b.timestamp IS NOT NULL
        AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
      RETURN b
    `;

        const existingShadowban = await this.neo4jService.read(
            existingShadowbanQuery,
            { playerId }
        );

        if (existingShadowban.records.length > 0) {
            // Atualizar shadowban existente
            const updateShadowbanQuery = `
        MATCH (p:Player {id: $playerId})-[b:BANNED {type: 'temp'}]->(:Ban)
        WHERE b.timestamp IS NOT NULL
          AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
        SET b.timestamp = datetime(),
            b.durationDays = $durationDays,
            b.reason = $reason,
            b.refreshCount = coalesce(b.refreshCount,0) + 1
        RETURN b
      `;

            const result = await this.neo4jService.write(updateShadowbanQuery, {
                playerId,
                durationDays,
                reason
            });

            this.logger.log(
                `Shadowban atualizado para player: ${playerUsername}`
            );
            return {
                playerId,
                username: playerUsername,
                action: 'updated',
                type: 'shadowban',
                durationDays,
                reason
            };
        } else {
            // Criar novo shadowban
            const createShadowbanQuery = `
        MATCH (p:Player {id: $playerId})
        CREATE (p)-[b:BANNED {
          type: 'temp',
          reason: $reason,
          policy: 'backoffice',
          policyVersion: 'v1',
          timestamp: datetime(),
          durationDays: $durationDays
        }]->(:Ban {id: $banId})
        RETURN b
      `;

            const banId = randomUUID();
            const result = await this.neo4jService.write(createShadowbanQuery, {
                playerId,
                banId,
                reason,
                durationDays
            });

            this.logger.log(
                `Novo shadowban criado para player: ${playerUsername}`
            );
            return {
                playerId,
                username: playerUsername,
                action: 'created',
                type: 'shadowban',
                durationDays,
                reason,
                banId
            };
        }
    }

    async banPlayer(
        username: string,
        reason: string = 'Manual ban via backoffice',
        durationDays: number = 3650 // ~10 anos
    ) {
        this.logger.log(`Aplicando ban no player: ${username}`);

        // Primeiro, buscar o player pelo username
        const playerQuery = `
      MATCH (p:Player {username: $username})
      RETURN p.id AS playerId, p.username AS username
    `;

        const playerResult = await this.neo4jService.read(playerQuery, {
            username
        });

        if (playerResult.records.length === 0) {
            throw new Error(`Player com username '${username}' não encontrado`);
        }

        const playerId = playerResult.records[0].get('playerId');
        const playerUsername = playerResult.records[0].get('username');

        // Verificar se já existe ban permanente ativo
        const existingBanQuery = `
      MATCH (p:Player {id: $playerId})-[b:BANNED {type: 'perm'}]->(:Ban)
      WHERE b.timestamp IS NOT NULL
        AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
      RETURN b
    `;

        const existingBan = await this.neo4jService.read(existingBanQuery, {
            playerId
        });

        if (existingBan.records.length > 0) {
            throw new Error(
                `Player '${playerUsername}' já possui um ban permanente ativo`
            );
        }

        // Se existe shadowban ativo, escalar para ban permanente
        const existingShadowbanQuery = `
      MATCH (p:Player {id: $playerId})-[b:BANNED {type: 'temp'}]->(:Ban)
      WHERE b.timestamp IS NOT NULL
        AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
      RETURN b
    `;

        const existingShadowban = await this.neo4jService.read(
            existingShadowbanQuery,
            { playerId }
        );

        if (existingShadowban.records.length > 0) {
            // Escalar shadowban para ban permanente
            const escalateQuery = `
        MATCH (p:Player {id: $playerId})-[b:BANNED {type: 'temp'}]->(:Ban)
        WHERE b.timestamp IS NOT NULL
          AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
        SET b.type = 'perm',
            b.escalated = true,
            b.escalatedAt = datetime(),
            b.durationDays = $durationDays,
            b.reason = $reason
        RETURN b
      `;

            const result = await this.neo4jService.write(escalateQuery, {
                playerId,
                durationDays,
                reason
            });

            this.logger.log(
                `Shadowban escalado para ban permanente para player: ${playerUsername}`
            );
            return {
                playerId,
                username: playerUsername,
                action: 'escalated',
                type: 'ban',
                durationDays,
                reason
            };
        } else {
            // Criar novo ban permanente
            const createBanQuery = `
        MATCH (p:Player {id: $playerId})
        CREATE (p)-[b:BANNED {
          type: 'perm',
          reason: $reason,
          policy: 'backoffice',
          policyVersion: 'v1',
          timestamp: datetime(),
          durationDays: $durationDays
        }]->(:Ban {id: $banId})
        RETURN b
      `;

            const banId = randomUUID();
            const result = await this.neo4jService.write(createBanQuery, {
                playerId,
                banId,
                reason,
                durationDays
            });

            this.logger.log(
                `Novo ban permanente criado para player: ${playerUsername}`
            );
            return {
                playerId,
                username: playerUsername,
                action: 'created',
                type: 'ban',
                durationDays,
                reason,
                banId
            };
        }
    }

    async checkPlayerBanStatus(username: string) {
        this.logger.log(`Checking ban status for player: ${username}`);

        // Primeiro, buscar o player pelo username
        const playerQuery = `
      MATCH (p:Player {username: $username})
      RETURN p.id AS playerId, p.username AS username
    `;

        const playerResult = await this.neo4jService.read(playerQuery, {
            username
        });

        if (playerResult.records.length === 0) {
            throw new Error(`Player com username '${username}' não encontrado`);
        }

        const playerId = playerResult.records[0].get('playerId');
        const playerUsername = playerResult.records[0].get('username');

        // Verificar shadowbans ativos
        const shadowbanQuery = `
      MATCH (p:Player {id: $playerId})-[b:BANNED {type: 'temp'}]->(ban:Ban)
      WHERE b.timestamp IS NOT NULL
        AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
      RETURN b, ban
    `;
        const shadowbanResult = await this.neo4jService.read(shadowbanQuery, {
            playerId
        });

        // Verificar bans permanentes ativos
        const permBanQuery = `
      MATCH (p:Player {id: $playerId})-[b:BANNED {type: 'perm'}]->(ban:Ban)
      WHERE b.timestamp IS NOT NULL
        AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
      RETURN b, ban
    `;
        const permBanResult = await this.neo4jService.read(permBanQuery, {
            playerId
        });

        // Verificar todos os bans (incluindo expirados)
        const allBansQuery = `
      MATCH (p:Player {id: $playerId})-[b:BANNED]->(ban:Ban)
      RETURN b, ban
      ORDER BY b.timestamp DESC
    `;
        const allBansResult = await this.neo4jService.read(allBansQuery, {
            playerId
        });

        return {
            player: {
                id: playerId,
                username: playerUsername
            },
            activeShadowbans: shadowbanResult.records.map(record => ({
                type: record.get('b').properties.type,
                reason: record.get('b').properties.reason,
                timestamp: record.get('b').properties.timestamp,
                durationDays: record.get('b').properties.durationDays,
                policy: record.get('b').properties.policy,
                policyVersion: record.get('b').properties.policyVersion,
                banId: record.get('ban').properties.id
            })),
            activePermBans: permBanResult.records.map(record => ({
                type: record.get('b').properties.type,
                reason: record.get('b').properties.reason,
                timestamp: record.get('b').properties.timestamp,
                durationDays: record.get('b').properties.durationDays,
                policy: record.get('b').properties.policy,
                policyVersion: record.get('b').properties.policyVersion,
                banId: record.get('ban').properties.id
            })),
            allBans: allBansResult.records.map(record => ({
                type: record.get('b').properties.type,
                reason: record.get('b').properties.reason,
                timestamp: record.get('b').properties.timestamp,
                durationDays: record.get('b').properties.durationDays,
                policy: record.get('b').properties.policy,
                policyVersion: record.get('b').properties.policyVersion,
                banId: record.get('ban').properties.id,
                isActive:
                    record.get('b').properties.timestamp &&
                    new Date(record.get('b').properties.timestamp).getTime() +
                        (record.get('b').properties.durationDays || 0) *
                            24 *
                            60 *
                            60 *
                            1000 >
                        Date.now()
            }))
        };
    }

    async debugPlayer(username: string) {
        this.logger.log(`Debug completo para player: ${username}`);

        // 1. Buscar o player
        const playerQuery = `
      MATCH (p:Player {username: $username})
      RETURN p
    `;
        const playerResult = await this.neo4jService.read(playerQuery, {
            username
        });

        if (playerResult.records.length === 0) {
            return {
                player: null,
                message: `Player '${username}' não encontrado`
            };
        }

        const player = playerResult.records[0].get('p').properties;

        // 2. Buscar TODOS os relacionamentos do player
        const allRelationshipsQuery = `
      MATCH (p:Player {username: $username})-[r]->(n)
      RETURN type(r) as relationshipType, labels(n) as targetLabels, n, r
      ORDER BY type(r), labels(n)
    `;
        const allRelationshipsResult = await this.neo4jService.read(
            allRelationshipsQuery,
            { username }
        );

        // 3. Buscar especificamente relacionamentos BANNED
        const bannedRelationshipsQuery = `
      MATCH (p:Player {username: $username})-[b:BANNED]->(ban:Ban)
      RETURN b, ban
      ORDER BY b.timestamp DESC
    `;
        const bannedRelationshipsResult = await this.neo4jService.read(
            bannedRelationshipsQuery,
            { username }
        );

        // 4. Buscar todos os nós Ban no banco
        const allBansQuery = `
      MATCH (ban:Ban)
      RETURN ban
      ORDER BY ban.id
      LIMIT 10
    `;
        const allBansResult = await this.neo4jService.read(allBansQuery, {});

        // 5. Buscar relacionamentos BANNED de qualquer player
        const anyBannedQuery = `
      MATCH (p:Player)-[b:BANNED]->(ban:Ban)
      RETURN p.username, b, ban
      ORDER BY b.timestamp DESC
      LIMIT 5
    `;
        const anyBannedResult = await this.neo4jService.read(
            anyBannedQuery,
            {}
        );

        return {
            player: {
                id: player.id,
                username: player.username,
                properties: player
            },
            allRelationships: allRelationshipsResult.records.map(record => ({
                type: record.get('relationshipType'),
                targetLabels: record.get('targetLabels'),
                targetNode: record.get('n').properties,
                relationship: record.get('r').properties
            })),
            bannedRelationships: bannedRelationshipsResult.records.map(
                record => ({
                    banRelationship: record.get('b').properties,
                    banNode: record.get('ban').properties
                })
            ),
            allBansInDatabase: allBansResult.records.map(record => ({
                banNode: record.get('ban').properties
            })),
            anyBannedPlayers: anyBannedResult.records.map(record => ({
                playerUsername: record.get('p.username'),
                banRelationship: record.get('b').properties,
                banNode: record.get('ban').properties
            })),
            summary: {
                playerFound: playerResult.records.length > 0,
                totalRelationships: allRelationshipsResult.records.length,
                bannedRelationships: bannedRelationshipsResult.records.length,
                totalBansInDatabase: allBansResult.records.length,
                otherBannedPlayers: anyBannedResult.records.length
            }
        };
    }
}
