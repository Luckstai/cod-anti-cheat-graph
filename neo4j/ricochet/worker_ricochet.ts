// neo4j/ricochet/worker_ricochet.ts
// RICOCHET — Enforcement worker (ban / shadowban) — versão agressiva
// Baseado em contagem de regras e "hard rules" que disparam BAN direto.

// Execução: pnpm run worker:ricochet

import { driver } from '../seeds/neo4jClient';
import { randomUUID } from 'crypto';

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

// Converte qualquer Integer do Neo4j (ou similar) para number JS
function num(v: any): number {
    if (v == null) return 0;
    if (typeof v.toNumber === 'function') return v.toNumber();
    if (typeof v === 'object' && v.low !== undefined) return v.low as number;
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
}

function logStep(msg: string) {
    console.log(`\n▶️  ${msg}`);
}

function logInfo(msg: string) {
    console.log(`ℹ️  ${msg}`);
}

/* =============================== Config =============================== */

const DEFAULT_HARD_RULES = [
    // heuristics mais fortes
    'RULE_HEUR_KD_GE_6',
    'RULE_HEUR_HSR_GE_0_6',
    'RULE_HEUR_ACC_AVG_GE_0_8',
    // gds “top percentis”
    'RULE_GDS_PAGERANK_P98',
    'RULE_GDS_PAGERANK_P99',
    'RULE_GDS_BETWEENNESS_P99',
    'RULE_GDS_LCC_P99'
];

const CFG = {
    policy: process.env.RICOCHET_POLICY ?? 'ricochet',
    policyVersion: process.env.RICOCHET_POLICY_VERSION ?? 'v1',
    // 🔥 Versão agressiva: defaults mais baixos
    SHADOWBAN_RULES_MIN: envNum('RICOCHET_SHADOWBAN_RULES_MIN', 1),
    BAN_RULES_MIN: envNum('RICOCHET_BAN_RULES_MIN', 3),
    SHADOWBAN_DAYS: envNum('RICOCHET_SHADOWBAN_DAYS', 7),
    BAN_DAYS: envNum('RICOCHET_BAN_DAYS', 3650), // ~10 anos
    HONOR_ANY_ACTIVE_BAN: envBool('RICOCHET_HONOR_ANY_ACTIVE_BAN', true),
    // hard rules: qualquer uma presente → BAN direto
    BAN_HARD_RULES: new Set(
        envCsv('RICOCHET_BAN_HARD_RULES', DEFAULT_HARD_RULES)
    ),
    // 0 = sem limite
    MAX_DECISIONS: envNum('RICOCHET_MAX_DECISIONS', 0),
    DRY_RUN: envBool('RICOCHET_DRY_RUN', false)
};

console.log('🛡️  RICOCHET — Enforcement worker (ban/shadowban) [AGGRESSIVE]');
console.log(
    '⚙️  CFG:',
    JSON.stringify({ ...CFG, BAN_HARD_RULES: Array.from(CFG.BAN_HARD_RULES) })
);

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

/* =============================== Execução =============================== */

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

async function main() {
    const session = driver.session();
    try {
        logStep('Coletar candidatos com FLAGGED_BY_RULE + status de ban');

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

        console.table(
            rows.slice(0, 10).map(r => ({
                username: r.username,
                ruleCount: r.ruleCount,
                anyActiveBan: r.anyActiveBan,
                ricochetShadowban: r.hasActiveShadowban,
                ricochetBan: r.hasActivePermBan
            }))
        );

        // Decisão (versão agressiva)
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
                if (r.hasActiveShadowban) {
                    toEscalateBan.push(r);
                } else {
                    toCreateBan.push(r);
                }
                continue;
            }

            // Elegível para ESCALATE (shadow ativo + atingiu limiar de ban)
            if (r.hasActiveShadowban && ruleCnt >= CFG.BAN_RULES_MIN) {
                toEscalateBan.push(r);
                continue;
            }

            // Respeitar ban ativo? (ex.: shadow do seed) → só refresh se shadow e atingiu limiar de shadow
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
            if (ruleCnt >= CFG.BAN_RULES_MIN) {
                toCreateBan.push(r);
            } else if (ruleCnt >= CFG.SHADOWBAN_RULES_MIN) {
                toCreateShadow.push(r);
            }
        }

        // Resumo (preview)
        logStep('Resumo das decisões (preview)');
        const summary = [
            ['ESCALATE → BAN', toEscalateBan.length],
            ['CREATE BAN', toCreateBan.length],
            ['CREATE SHADOWBAN', toCreateShadow.length],
            ['REFRESH SHADOWBAN', toRefreshShadow.length]
        ];
        console.table(summary.map(([action, count]) => ({ action, count })));
        if (toCreateBan.length) {
            console.log(
                'Exemplos CREATE BAN:',
                toCreateBan.slice(0, 5).map(x => x.username)
            );
        }
        if (toCreateShadow.length) {
            console.log(
                'Exemplos CREATE SHADOWBAN:',
                toCreateShadow.slice(0, 5).map(x => x.username)
            );
        }

        // Respeitar limite de decisões (global) se configurado
        function limit<T>(arr: T[]): T[] {
            if (!CFG.MAX_DECISIONS || CFG.MAX_DECISIONS <= 0) return arr;
            return arr.slice(0, CFG.MAX_DECISIONS);
        }

        let updated = 0;

        if (CFG.DRY_RUN) {
            logInfo('DRY_RUN=true → nenhuma escrita será aplicada.');
            return;
        }

        // ESCALATE → BAN
        if (toEscalateBan.length) {
            logStep(`Escalar shadowban → ban (${toEscalateBan.length})`);
            const r = await session.run(WRITE_ESCALATE_TO_BAN, {
                rows: limit(toEscalateBan.map(c => ({ pid: c.pid }))),
                policy: CFG.policy,
                policyVersion: CFG.policyVersion,
                banDays: CFG.BAN_DAYS
            });
            updated += countFromResult(r, 'updated');
        }

        // CREATE BAN
        if (toCreateBan.length) {
            logStep(`Criar ban (${toCreateBan.length})`);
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
            updated += countFromResult(r, 'created');
        }

        // CREATE SHADOWBAN
        if (toCreateShadow.length) {
            logStep(`Criar shadowban (${toCreateShadow.length})`);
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
            updated += countFromResult(r, 'created');
        }

        // REFRESH SHADOWBAN
        if (toRefreshShadow.length) {
            logStep(`Renovar/estender shadowban (${toRefreshShadow.length})`);
            const r = await session.run(WRITE_REFRESH_SHADOWBAN, {
                rows: limit(toRefreshShadow.map(c => ({ pid: c.pid }))),
                policy: CFG.policy,
                policyVersion: CFG.policyVersion,
                shadowDays: CFG.SHADOWBAN_DAYS
            });
            updated += countFromResult(r, 'updated');
        }

        logStep('Concluído');
        logInfo(`Rel. criadas/atualizadas: ${updated}`);
    } catch (err) {
        console.error('❌ Erro no Ricochet:', err);
        throw err;
    } finally {
        await driver.close();
    }
}

if (require.main === module) {
    main().catch(() => process.exit(1));
}

export {};
