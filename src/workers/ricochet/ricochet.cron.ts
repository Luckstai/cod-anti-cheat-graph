// src/modules/ricochet/cron/ricochet.cron.ts
import { Cron, SchedulerRegistry } from '@nestjs/schedule';
import { Injectable, Logger } from '@nestjs/common';
import { driver } from '../../../neo4j/neo4jClient';
import type { Session } from 'neo4j-driver';
import { randomUUID } from 'crypto';

/* ========================= Log controls (OK/FAIL vs debug) ========================= */

// LOG_LEVEL=debug → logs verbosos; caso contrário, apenas OK/FAIL
const LOG_LEVEL = (process.env.LOG_LEVEL ?? 'info').toLowerCase();
const isDebug = () => LOG_LEVEL === 'debug';

/* Helpers de log unificados */
function ok(logger: Logger, title: string, extra?: string) {
    logger.log(`[OK] ${title}${extra ? ` — ${extra}` : ''}`);
}
function fail(logger: Logger, title: string, err: any) {
    logger.error(`[FAIL] ${title}: ${err?.message ?? err}`);
}
function dbg(...args: any[]) {
    if (isDebug()) console.debug(...args);
}

/* =============================== Helpers =============================== */

function envNum(name: string, def: number): number {
    const v = process.env[name];
    if (!v) return def;
    const n = Number(v);
    return Number.isFinite(n) ? n : def;
}
function envBool(name: string, def: boolean): boolean {
    const v = process.env[name];
    if (!v) return def;
    return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
}
function envCsv(name: string, def: string[]): string[] {
    const v = process.env[name];
    if (!v) return def;
    return v
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
}
// Converte Integer do Neo4j (ou similar) para number JS
function num(v: any): number {
    if (v == null) return 0;
    if (typeof v.toNumber === 'function') return v.toNumber();
    if (typeof v === 'object' && (v as any).low !== undefined)
        return (v as any).low as number;
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
}

/* =============================== Config =============================== */

// ⚙️ CRON via ENV (default: a cada 6 min com offset +3 → 03, 09, 15, 21, …)
const RICOCHET_CRON = process.env.RICOCHET_CRON ?? '0 3-59/6 * * * *';
// Rodar apenas uma vez? (default: false)
const RICOCHET_RUN_ONCE =
    (process.env.RICOCHET_RUN_ONCE ?? 'false').toLowerCase() === 'true';

const DEFAULT_HARD_RULES = [
    // heurísticas fortes
    'RULE_HEUR_KD_GE_6',
    'RULE_HEUR_HSR_GE_0_6',
    'RULE_HEUR_ACC_AVG_GE_0_8',
    // GDS “top percentis”
    'RULE_GDS_PAGERANK_P98',
    'RULE_GDS_PAGERANK_P99',
    'RULE_GDS_BETWEENNESS_P99',
    'RULE_GDS_LCC_P99'
];

const CFG = {
    // Flag de pausa
    PAUSED: envBool('RICOCHET_PAUSED', true),

    // Política (id e versão)
    policy: process.env.RICOCHET_POLICY ?? 'ricochet',
    policyVersion: process.env.RICOCHET_POLICY_VERSION ?? 'v1',

    // Limiar de decisão
    SHADOWBAN_RULES_MIN: envNum('RICOCHET_SHADOWBAN_RULES_MIN', 1),
    BAN_RULES_MIN: envNum('RICOCHET_BAN_RULES_MIN', 3),

    // Durações (dias)
    SHADOWBAN_DAYS: envNum('RICOCHET_SHADOWBAN_DAYS', 7),
    BAN_DAYS: envNum('RICOCHET_BAN_DAYS', 3650), // ~10 anos

    // Respeitar bans ativos?
    HONOR_ANY_ACTIVE_BAN: envBool('RICOCHET_HONOR_ANY_ACTIVE_BAN', true),

    // Hard rules (qualquer uma → BAN direto)
    BAN_HARD_RULES: new Set(
        envCsv('RICOCHET_BAN_HARD_RULES', DEFAULT_HARD_RULES)
    ),

    // Limita número de decisões por execução (0 = sem limite)
    MAX_DECISIONS: envNum('RICOCHET_MAX_DECISIONS', 0),

    // Modo simulação (não escreve no banco)
    DRY_RUN: envBool('RICOCHET_DRY_RUN', false)
};

if (isDebug()) {
    // eslint-disable-next-line no-console
    console.log('🛡️  RICOCHET (debug) CFG =', {
        ...CFG,
        BAN_HARD_RULES: Array.from(CFG.BAN_HARD_RULES),
        RICOCHET_CRON,
        RICOCHET_RUN_ONCE,
        LOG_LEVEL
    });
}

/* =============================== Cypher =============================== */

// Candidatos com regras marcadas + status de ban atual
const CANDIDATES_QUERY = `
MATCH (p:Player)
OPTIONAL MATCH (p)-[:FLAGGED_BY_RULE]->(r:Rule)
WITH p, [rid IN collect(distinct r.id) WHERE rid IS NOT NULL] AS rules, count(r) AS ruleCount
OPTIONAL MATCH (p)-[b:BANNED]->(:Ban)
WITH p, rules, ruleCount, collect(b) AS bans
WITH
  p, rules, ruleCount,
  any(b IN bans WHERE b.timestamp IS NOT NULL
                  AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()) AS anyActiveBan,
  any(b IN bans WHERE b.type = 'temp'
                  AND b.timestamp IS NOT NULL
                  AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()) AS hasActiveShadowban,
  any(b IN bans WHERE b.type = 'perm'
                  AND b.timestamp IS NOT NULL
                  AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()) AS hasActivePermBan
WHERE ruleCount > 0
RETURN
  p.id AS pid,
  p.username AS username,
  rules,
  ruleCount,
  anyActiveBan,
  hasActiveShadowban,
  hasActivePermBan
ORDER BY ruleCount DESC, username
`;

// Criação de SHADOWBAN (temp)
const WRITE_CREATE_SHADOWBAN = `
UNWIND $rows AS row
MATCH (p:Player {id: row.pid})
CREATE (p)-[b:BANNED {
  type: 'temp',
  reason: row.reason,
  policy: $policy,
  policyVersion: $policyVersion,
  timestamp: datetime(),
  durationDays: $shadowDays,
  evidenceRuleIds: row.rules
}]->(:Ban {id: row.bid})
RETURN count(b) AS created
`;

// Renovação / refresh de SHADOWBAN (extende janela)
const WRITE_REFRESH_SHADOWBAN = `
UNWIND $rows AS row
MATCH (p:Player {id: row.pid})-[b:BANNED {type:'temp'}]->(:Ban)
WHERE b.timestamp IS NOT NULL
  AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
SET b.timestamp = datetime(),
    b.durationDays = $shadowDays,
    b.policy = coalesce(b.policy, $policy),
    b.policyVersion = $policyVersion,
    b.refreshCount = coalesce(b.refreshCount,0) + 1
RETURN count(b) AS updated
`;

// Escalonar SHADOWBAN → BAN (perm)
const WRITE_ESCALATE_TO_BAN = `
UNWIND $rows AS row
MATCH (p:Player {id: row.pid})-[b:BANNED {type:'temp'}]->(:Ban)
WHERE b.timestamp IS NOT NULL
  AND (datetime(b.timestamp) + duration({days: coalesce(b.durationDays,0)})) > datetime()
SET b.type = 'perm',
    b.escalated = true,
    b.escalatedAt = datetime(),
    b.durationDays = $banDays,
    b.policy = coalesce(b.policy, $policy),
    b.policyVersion = $policyVersion
RETURN count(b) AS updated
`;

// Criação de BAN (perm)
const WRITE_CREATE_BAN = `
UNWIND $rows AS row
MATCH (p:Player {id: row.pid})
CREATE (p)-[b:BANNED {
  type: 'perm',
  reason: row.reason,
  policy: $policy,
  policyVersion: $policyVersion,
  timestamp: datetime(),
  durationDays: $banDays,
  evidenceRuleIds: row.rules
}]->(:Ban {id: row.bid})
RETURN count(b) AS created
`;

/* =============================== Tipos =============================== */

type Candidate = {
    pid: string;
    username: string;
    rules: string[];
    ruleCount: number;
    anyActiveBan: boolean;
    hasActiveShadowban: boolean;
    hasActivePermBan: boolean;
};

function countFromResult(result: any, key: 'created' | 'updated'): number {
    if (!result || !Array.isArray(result.records)) return 0;
    return result.records.reduce(
        (acc: number, rec: any) => acc + num(rec.get(key)),
        0
    );
}

/* =============================== Execução =============================== */

async function runRicochet(session: Session, logger: Logger) {
    // 1) Coleta de candidatos
    const titleCollect = 'Coletar candidatos (FLAGGED_BY_RULE + status ban)';
    try {
        const res = await session.run(CANDIDATES_QUERY, {});
        const rows: Candidate[] = res.records.map(rec => ({
            pid: rec.get('pid') as string,
            username: rec.get('username') as string,
            rules: (rec.get('rules') ?? []).filter((x: any) => !!x) as string[],
            ruleCount: num(rec.get('ruleCount')),
            anyActiveBan: !!rec.get('anyActiveBan'),
            hasActiveShadowban: !!rec.get('hasActiveShadowban'),
            hasActivePermBan: !!rec.get('hasActivePermBan')
        }));

        if (isDebug()) {
            console.table(
                rows.slice(0, 10).map(r => ({
                    username: r.username,
                    ruleCount: r.ruleCount,
                    anyActiveBan: r.anyActiveBan,
                    ricochetShadowban: r.hasActiveShadowban,
                    ricochetBan: r.hasActivePermBan
                }))
            );
        }
        ok(logger, titleCollect, `${rows.length} candidato(s)`);

        // 2) Decisão
        const toCreateShadow: Candidate[] = [];
        const toRefreshShadow: Candidate[] = [];
        const toEscalateBan: Candidate[] = [];
        const toCreateBan: Candidate[] = [];

        for (const r of rows) {
            const ruleCnt = r.ruleCount;
            const hasHardRule = r.rules.some(ruleId =>
                CFG.BAN_HARD_RULES.has(ruleId)
            );

            // Já tem ban perm ativo → não faz nada
            if (r.hasActivePermBan) continue;

            // Hard rule → BAN direto (ou escalar se já tiver shadow ativo)
            if (hasHardRule) {
                if (r.hasActiveShadowban) toEscalateBan.push(r);
                else toCreateBan.push(r);
                continue;
            }

            // Elegível para ESCALATE (shadow ativo + atingiu limiar de ban)
            if (r.hasActiveShadowban && ruleCnt >= CFG.BAN_RULES_MIN) {
                toEscalateBan.push(r);
                continue;
            }

            // Respeitar ban ativo? → só refresh se shadow e atingiu limiar de shadow
            if (CFG.HONOR_ANY_ACTIVE_BAN && r.anyActiveBan) {
                if (
                    r.hasActiveShadowban &&
                    ruleCnt >= CFG.SHADOWBAN_RULES_MIN
                ) {
                    toRefreshShadow.push(r);
                }
                continue;
            }

            // Sem ban ativo: decide BAN vs SHADOWBAN
            if (ruleCnt >= CFG.BAN_RULES_MIN) toCreateBan.push(r);
            else if (ruleCnt >= CFG.SHADOWBAN_RULES_MIN) toCreateShadow.push(r);
        }

        const summary = [
            ['ESCALATE → BAN', toEscalateBan.length],
            ['CREATE BAN', toCreateBan.length],
            ['CREATE SHADOWBAN', toCreateShadow.length],
            ['REFRESH SHADOWBAN', toRefreshShadow.length]
        ] as const;

        if (isDebug()) {
            console.table(
                summary.map(([action, count]) => ({ action, count }))
            );
            if (toCreateBan.length)
                dbg(
                    'Exemplos CREATE BAN:',
                    toCreateBan.slice(0, 5).map(x => x.username)
                );
            if (toCreateShadow.length)
                dbg(
                    'Exemplos CREATE SHADOWBAN:',
                    toCreateShadow.slice(0, 5).map(x => x.username)
                );
        } else {
            ok(
                logger,
                'Resumo decisões',
                summary.map(([a, c]) => `${a}: ${c}`).join(' | ')
            );
        }

        // Limite global (se configurado)
        const limit = <T>(arr: T[]) =>
            !CFG.MAX_DECISIONS || CFG.MAX_DECISIONS <= 0
                ? arr
                : arr.slice(0, CFG.MAX_DECISIONS);

        if (CFG.DRY_RUN) {
            ok(logger, 'DRY_RUN=true — nenhuma escrita aplicada');
            return;
        }

        let updated = 0;

        // 3) Escritas
        // ESCALATE → BAN
        if (toEscalateBan.length) {
            const title = `Escalar shadowban → ban (${toEscalateBan.length})`;
            try {
                const r = await session.run(WRITE_ESCALATE_TO_BAN, {
                    rows: limit(toEscalateBan.map(c => ({ pid: c.pid }))),
                    policy: CFG.policy,
                    policyVersion: CFG.policyVersion,
                    banDays: CFG.BAN_DAYS
                });
                const n = countFromResult(r, 'updated');
                updated += n;
                ok(logger, title, `updated=${n}`);
            } catch (e) {
                fail(logger, title, e);
            }
        }

        // CREATE BAN
        if (toCreateBan.length) {
            const title = `Criar ban (${toCreateBan.length})`;
            try {
                const r = await session.run(WRITE_CREATE_BAN, {
                    rows: limit(
                        toCreateBan.map(c => ({
                            pid: c.pid,
                            bid: randomUUID(),
                            reason: c.rules.some(ruleId =>
                                CFG.BAN_HARD_RULES.has(ruleId)
                            )
                                ? 'hard-rule'
                                : `rules>=${CFG.BAN_RULES_MIN}`,
                            rules: c.rules
                        }))
                    ),
                    policy: CFG.policy,
                    policyVersion: CFG.policyVersion,
                    banDays: CFG.BAN_DAYS
                });
                const n = countFromResult(r, 'created');
                updated += n;
                ok(logger, title, `created=${n}`);
            } catch (e) {
                fail(logger, title, e);
            }
        }

        // CREATE SHADOWBAN
        if (toCreateShadow.length) {
            const title = `Criar shadowban (${toCreateShadow.length})`;
            try {
                const r = await session.run(WRITE_CREATE_SHADOWBAN, {
                    rows: limit(
                        toCreateShadow.map(c => ({
                            pid: c.pid,
                            bid: randomUUID(),
                            reason: `rules>=${CFG.SHADOWBAN_RULES_MIN}`,
                            rules: c.rules
                        }))
                    ),
                    policy: CFG.policy,
                    policyVersion: CFG.policyVersion,
                    shadowDays: CFG.SHADOWBAN_DAYS
                });
                const n = countFromResult(r, 'created');
                updated += n;
                ok(logger, title, `created=${n}`);
            } catch (e) {
                fail(logger, title, e);
            }
        }

        // REFRESH SHADOWBAN
        if (toRefreshShadow.length) {
            const title = `Renovar/estender shadowban (${toRefreshShadow.length})`;
            try {
                const r = await session.run(WRITE_REFRESH_SHADOWBAN, {
                    rows: limit(toRefreshShadow.map(c => ({ pid: c.pid }))),
                    policy: CFG.policy,
                    policyVersion: CFG.policyVersion,
                    shadowDays: CFG.SHADOWBAN_DAYS
                });
                const n = countFromResult(r, 'updated');
                updated += n;
                ok(logger, title, `updated=${n}`);
            } catch (e) {
                fail(logger, title, e);
            }
        }

        ok(
            logger,
            'Ricochet concluído',
            `relacionamentos alterados=${updated}`
        );
    } catch (err) {
        fail(logger, 'Ricochet (pipeline)', err);
        throw err;
    }
}

/* =============================== Cron Nest =============================== */

@Injectable()
export class RicochetCron {
    private readonly logger = new Logger(RicochetCron.name);
    constructor(private readonly schedulerRegistry: SchedulerRegistry) {}

    // Agenda pelo valor de RICOCHET_CRON (ou default)
    @Cron(RICOCHET_CRON, {
        name: 'ricochet-tick',
        timeZone: 'America/Sao_Paulo'
    })
    async handleCron() {
        if (CFG.PAUSED) {
            this.logger.debug('RicochetCron pausado via RICOCHET_PAUSED=true');
            return;
        }
        await this.execute();

        // Rodar apenas 1x se RICOCHET_RUN_ONCE=true
        if (RICOCHET_RUN_ONCE) {
            try {
                const job = this.schedulerRegistry.getCronJob('ricochet-tick');
                job.stop();
                this.schedulerRegistry.deleteCronJob('ricochet-tick');
                this.logger.log(
                    'Ricochet rodou uma vez e o cron foi desativado.'
                );
            } catch (e) {
                this.logger.error(
                    'Falha ao desativar o cron ricochet-tick',
                    e as any
                );
            }
        }
    }

    // permite chamar manualmente em controller/teste
    async execute() {
        const session = driver.session();
        this.logger.log('🛡️  RICOCHET — Enforcement tick iniciado...');
        try {
            await runRicochet(session, this.logger);
        } catch (_) {
            // erro já logado
        } finally {
            await session.close(); // ⚠️ não fechar o driver do app
            this.logger.log('🛡️  RICOCHET — Enforcement tick finalizado.');
        }
    }
}
