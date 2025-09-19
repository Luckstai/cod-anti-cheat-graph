import neo4j, { Node, Relationship } from 'neo4j-driver';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable, Logger } from '@nestjs/common';
import { driver } from '../../../neo4j/neo4jClient';

type NeoNum = number;

// ---- Controle de log
const IS_DEBUG =
    (process.env.LOG_LEVEL ?? '').toLowerCase() === 'debug' ||
    (process.env.NEST_LOG_LEVEL ?? '').toLowerCase() === 'debug' ||
    process.env.HEUR_DEBUG === '1';

const L = new Logger('HeuristicCron');

// ---------- Config (pode sobrescrever por env) ----------
const CFG = {
    // Flag de pausa
    PAUSED: (process.env.HEUR_PAUSED ?? 'true').toLowerCase() === 'true',

    RESET_BEFORE:
        (process.env.HEUR_RESET_BEFORE ?? 'false').toLowerCase() === 'true',

    // 1) KD Global
    KD_MIN: parseFloat(process.env.HEUR_KD_MIN ?? '6.0'),
    MIN_MATCHES_FOR_KD: parseInt(process.env.HEUR_KD_MIN_MATCHES ?? '8', 10),

    // 2) Headshot Rate
    HSR_MIN: parseFloat(process.env.HEUR_HSR_MIN ?? '0.60'),
    MIN_KILLS_FOR_HSR: parseInt(process.env.HEUR_HSR_MIN_KILLS ?? '60', 10),

    // 3) Accuracy
    ACC_MIN: parseFloat(process.env.HEUR_ACC_MIN ?? '0.80'),
    MIN_MATCHES_FOR_ACC: parseInt(process.env.HEUR_ACC_MIN_MATCHES ?? '10', 10),

    // 4) SPM
    SPM_MIN: parseFloat(process.env.HEUR_SPM_MIN ?? '350.0'),
    MIN_MATCHES_FOR_SPM: parseInt(process.env.HEUR_SPM_MIN_MATCHES ?? '10', 10),

    // 5) KD spike 48h
    KD_SPIKE_RATIO: parseFloat(process.env.HEUR_KD_SPIKE_RATIO ?? '2.0'),
    KD_SPIKE_MIN_MATCHES_ALL: parseInt(
        process.env.HEUR_KD_SPIKE_MIN_MATCHES_ALL ?? '10',
        10
    ),
    KD_SPIKE_MIN_MATCHES_NEW: parseInt(
        process.env.HEUR_KD_SPIKE_MIN_MATCHES_NEW ?? '3',
        10
    ),

    // 6) Reports (janela ISO-8601)
    REPORTS_WINDOW: process.env.HEUR_REPORTS_WINDOW ?? 'P7D',
    REPORTS_MIN: parseInt(process.env.HEUR_REPORTS_MIN ?? '5', 10),

    // 7) Conta nova forte
    NEW_SINCE: process.env.HEUR_NEW_SINCE ?? 'P7D',
    NEW_HOURS_MAX: parseFloat(process.env.HEUR_NEW_HOURS_MAX ?? '5.0'),
    NEW_KD_MIN: parseFloat(process.env.HEUR_NEW_KD_MIN ?? '3.0'),
    NEW_MIN_MATCHES: parseInt(process.env.HEUR_NEW_MIN_MATCHES ?? '5', 10),

    // Saída
    TABULAR_LIMIT: parseInt(process.env.HEUR_TABULAR_LIMIT ?? '10', 10),
    VISUAL_SAMPLE_EDGES: parseInt(
        process.env.HEUR_VISUAL_SAMPLE_EDGES ?? '8',
        10
    )
};

// ---------- Util: runner + impressões ----------
async function runCypher<T = any>(
    query: string,
    params: Record<string, any>,
    label?: string
): Promise<T[]> {
    const session = driver.session();
    try {
        if (label && IS_DEBUG) L.debug(`→ ${label}`);
        const res = await session.run(query, params);
        const rows: T[] = res.records.map(rec => {
            const obj: any = {};
            rec.keys.forEach(k => (obj[k] = rec.get(k)));
            return obj;
        });

        if (label) {
            if (IS_DEBUG) {
                L.debug(
                    `✔ OK (${rows.length} row${rows.length === 1 ? '' : 's'}) — ${label}`
                );
            } else {
                L.log(`[OK] ${label} (rows=${rows.length})`);
            }
        }
        return rows;
    } catch (err: any) {
        if (label) {
            if (IS_DEBUG) {
                L.error(
                    `✖ ERRO em "${label}": ${err?.message ?? err}`,
                    err?.stack
                );
            } else {
                L.error(`[FAIL] ${label}: ${err?.message ?? err}`);
            }
        } else {
            L.error(
                IS_DEBUG
                    ? `✖ ERRO: ${err?.message ?? err}`
                    : `[FAIL] query: ${err?.message ?? err}`
            );
        }
        return [];
    } finally {
        await session.close();
    }
}

function pick<T extends object>(obj: any, cols: string[]): Record<string, any> {
    const out: Record<string, any> = {};
    cols.forEach(c => (out[c] = toJs(obj[c])));
    return out;
}

function toJs(v: any): any {
    if (v == null) return v;
    if (neo4j.isInt(v)) return (v as any).toNumber();
    if (Array.isArray(v)) return v.map(toJs);
    if (typeof v === 'object') {
        if ('low' in (v as any) && 'high' in (v as any))
            return neo4j.int(v as any).toNumber();
        if ((v as any).toString && typeof (v as any).toString === 'function')
            return (v as any).toString();
    }
    return v;
}

function printTable(rows: any[], cols: string[], title?: string) {
    if (!IS_DEBUG) return;
    if (title) L.debug(title);
    const view = rows.slice(0, CFG.TABULAR_LIMIT).map(r => pick(r, cols));
    // eslint-disable-next-line no-console
    console.table(view);
}

function printGraphSample(rows: any[], mode: 'played' | 'reports') {
    if (!IS_DEBUG) return;
    const max = Math.min(rows.length, CFG.VISUAL_SAMPLE_EDGES);
    L.debug(`   • Amostra de ${max} aresta(s):`);
    for (let i = 0; i < max; i++) {
        const row = rows[i];
        if (mode === 'played') {
            const p = row['p'] as Node;
            const r = row['r'] as Relationship;
            const m = row['m'] as Node;
            const pu = (p?.properties as any)?.username;
            const mid = (m?.properties as any)?.id;
            const kills = (r?.properties as any)?.kills;
            const deaths = (r?.properties as any)?.deaths;
            const kd = (r?.properties as any)?.kd;
            L.debug(
                `     - ${pu} → Match(${mid})  [kills=${kills}, deaths=${deaths}, kd=${kd}]`
            );
        } else {
            const reporter = row['reporter'] as Node;
            const rep = row['rep'] as Relationship;
            const p = row['p'] as Node;
            const a = (reporter?.properties as any)?.username;
            const b = (p?.properties as any)?.username;
            const sev = (rep?.properties as any)?.severity;
            const ts = (rep?.properties as any)?.timestamp;
            L.debug(`     - ${a} ⟶ ${b}  [severity=${sev}, ts=${ts}]`);
        }
    }
}

// ---------- (Opcional) Reset ----------
const Q_RESET_SUSPECTS = `
MATCH (p:Suspect)
REMOVE p:Suspect
SET p.suspectRules = [], p.suspectSignals = 0, p.suspectUpdatedAt = datetime()
RETURN count(p) AS resetados;
`;

// ---------- Sumários ----------
const Q_SUMMARY_SUSPECTS = `MATCH (p:Player:Suspect) RETURN count(p) AS suspects;`;
const Q_RULE_BREAKDOWN = `
MATCH (p:Player:Suspect)-[:FLAGGED_BY_RULE]->(r:Rule)
RETURN r.id AS ruleId, count(DISTINCT p) AS playersFlagged
ORDER BY playersFlagged DESC, ruleId ASC
LIMIT 50;
`;
const Q_TOP_SUSPECTS = `
MATCH (p:Player:Suspect)
RETURN p.username AS player, p.suspectSignals AS signals, p.suspectRules AS rules
ORDER BY signals DESC, player ASC
LIMIT 20;
`;

// ---------- HEURÍSTICA 1: KD Global ----------
const Q1_TABULAR = `
WITH $kdMin AS KD_MIN, $minMatches AS MIN_MATCHES
MATCH (p:Player)
WHERE p.kdAgg >= KD_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player,
       p.matchesAgg AS matches,
       p.killsAgg   AS kills,
       p.deathsAgg  AS deaths,
       round(p.kdAgg,2) AS kd
ORDER BY kd DESC
LIMIT 100;
`;
const Q1_VISUAL = `
WITH $kdMin AS KD_MIN, $minMatches AS MIN_MATCHES
MATCH (p:Player)
WHERE p.kdAgg >= KD_MIN AND p.matchesAgg >= MIN_MATCHES
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 200;
`;
const Q1_MARK = `
WITH $kdMin AS KD_MIN, $minMatches AS MIN_MATCHES, 'RULE_HEUR_KD_GE_6' AS RULE
MATCH (p:Player)
WHERE p.kdAgg IS NOT NULL AND p.kdAgg >= KD_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules      = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals    = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt  = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(), rel.count = coalesce(rel.count,0) + 1
RETURN count(p) AS marked;
`;

// ---------- HEURÍSTICA 2: HSR ----------
const Q2_TABULAR = `
WITH $hsrMin AS HSR_MIN, $minKills AS MIN_KILLS
MATCH (p:Player)
WHERE p.hsRateAgg >= HSR_MIN AND p.killsAgg >= MIN_KILLS
RETURN p.username AS player, p.killsAgg AS kills, round(p.hsRateAgg,3) AS hsRate
ORDER BY hsRate DESC, kills DESC
LIMIT 100;
`;
const Q2_VISUAL = `
WITH $hsrMin AS HSR_MIN, $minKills AS MIN_KILLS
MATCH (p:Player)
WHERE p.hsRateAgg >= HSR_MIN AND p.killsAgg >= MIN_KILLS
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 200;
`;
const Q2_MARK = `
WITH $hsrMin AS HSR_MIN, $minKills AS MIN_KILLS, 'RULE_HEUR_HSR_GE_0_6' AS RULE
MATCH (p:Player)
WHERE p.hsRateAgg IS NOT NULL AND p.hsRateAgg >= HSR_MIN AND p.killsAgg >= MIN_KILLS
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules      = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals    = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt  = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(), rel.count = coalesce(rel.count,0) + 1
RETURN count(p) AS marked;
`;

// ---------- HEURÍSTICA 3: Accuracy ----------
const Q3_TABULAR = `
WITH $accMin AS ACC_MIN, $minMatches AS MIN_MATCHES
MATCH (p:Player)
WHERE p.accAvg >= ACC_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player, p.matchesAgg AS matches, round(p.accAvg,3) AS accAvg, p.inputDevice AS device
ORDER BY accAvg DESC, matches DESC
LIMIT 100;
`;
const Q3_VISUAL = `
WITH $accMin AS ACC_MIN, $minMatches AS MIN_MATCHES
MATCH (p:Player)
WHERE p.accAvg >= ACC_MIN AND p.matchesAgg >= MIN_MATCHES
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 200;
`;
const Q3_MARK = `
WITH $accMin AS ACC_MIN, $minMatches AS MIN_MATCHES, 'RULE_HEUR_ACC_AVG_GE_0_8' AS RULE
MATCH (p:Player)
WHERE p.accAvg IS NOT NULL AND p.accAvg >= ACC_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules      = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals    = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt  = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(), rel.count = coalesce(rel.count,0) + 1
RETURN count(p) AS marked;
`;

// ---------- HEURÍSTICA 4: SPM ----------
const Q4_TABULAR = `
WITH $spmMin AS SPM_MIN, $minMatches AS MIN_MATCHES
MATCH (p:Player)
WHERE p.spmAvg >= SPM_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player, p.matchesAgg AS matches, round(p.spmAvg,1) AS spmAvg
ORDER BY spmAvg DESC
LIMIT 100;
`;
const Q4_VISUAL = `
WITH $spmMin AS SPM_MIN, $minMatches AS MIN_MATCHES
MATCH (p:Player)
WHERE p.spmAvg >= SPM_MIN AND p.matchesAgg >= MIN_MATCHES
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 200;
`;
const Q4_MARK = `
WITH $spmMin AS SPM_MIN, $minMatches AS MIN_MATCHES, 'RULE_HEUR_SPM_AVG_GE_350' AS RULE
MATCH (p:Player)
WHERE p.spmAvg IS NOT NULL AND p.spmAvg >= SPM_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules      = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals    = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt  = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(), rel.count = coalesce(rel.count,0) + 1
RETURN count(p) AS marked;
`;

// ---------- HEURÍSTICA 5: KD Spike 48h ----------
const Q5_TABULAR = `
WITH datetime() - duration('P2D') AS since,
     $ratioMin AS RATIO_MIN,
     $minMatchesAll AS MIN_MATCHES_ALL,
     $minMatchesNew AS MIN_MATCHES_NEW
MATCH (p:Player)-[r:PLAYED_IN]->(:Match)
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW,
     sum(CASE WHEN r.startTime >= since THEN r.kills  ELSE 0 END) AS K_new,
     sum(CASE WHEN r.startTime >= since THEN r.deaths ELSE 0 END) AS D_new,
     sum(r.kills)  AS K_all,
     sum(r.deaths) AS D_all,
     sum(CASE WHEN r.startTime >= since THEN 1 ELSE 0 END) AS matches_new,
     count(r) AS matches_all
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, matches_all, matches_new,
     CASE WHEN D_all=0 THEN toFloat(K_all) ELSE toFloat(K_all)/toFloat(D_all) END AS KD_all,
     CASE WHEN matches_new=0 OR (K_new=0 AND D_new=0)
          THEN 0
          ELSE CASE WHEN D_new=0 THEN toFloat(K_new) ELSE toFloat(K_new)/toFloat(D_new) END END AS KD_new
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, matches_all, matches_new, KD_all, KD_new,
     CASE WHEN KD_all=0 THEN 0 ELSE KD_new/KD_all END AS spike
WHERE matches_all >= MIN_MATCHES_ALL
  AND matches_new  >= MIN_MATCHES_NEW
  AND spike       >= RATIO_MIN
RETURN p.username AS player,
       matches_all, matches_new,
       round(KD_all,2) AS kd_all,
       round(KD_new,2) AS kd_48h,
       round(spike,2)  AS ratio
ORDER BY ratio DESC, kd_48h DESC
LIMIT 100;
`;
const Q5_VISUAL = `
WITH datetime() - duration('P2D') AS since,
     $ratioMin AS RATIO_MIN,
     $minMatchesAll AS MIN_MATCHES_ALL,
     $minMatchesNew AS MIN_MATCHES_NEW
MATCH (p:Player)-[r:PLAYED_IN]->(:Match)
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW,
     sum(CASE WHEN r.startTime >= since THEN r.kills  ELSE 0 END) AS K_new,
     sum(CASE WHEN r.startTime >= since THEN r.deaths ELSE 0 END) AS D_new,
     sum(r.kills)  AS K_all,
     sum(r.deaths) AS D_all,
     sum(CASE WHEN r.startTime >= since THEN 1 ELSE 0 END) AS matches_new,
     count(r) AS matches_all
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, matches_all, matches_new,
     CASE WHEN D_all=0 THEN toFloat(K_all) ELSE toFloat(K_all)/toFloat(D_all) END AS KD_all,
     CASE WHEN matches_new=0 OR (K_new=0 AND D_new=0)
          THEN 0
          ELSE CASE WHEN D_new=0 THEN toFloat(K_new) ELSE toFloat(K_new)/toFloat(D_new) END END AS KD_new
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, matches_all, matches_new, KD_all, KD_new,
     CASE WHEN KD_all=0 THEN 0 ELSE KD_new/KD_all END AS spike
WHERE matches_all >= MIN_MATCHES_ALL
  AND matches_new  >= MIN_MATCHES_NEW
  AND spike       >= RATIO_MIN
WITH collect(p)[0..25] AS suspects, since
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects AND r.startTime >= since
RETURN p, r, m
LIMIT 200;
`;

const Q5_MARK = `
WITH datetime() - duration('P2D') AS since,
     $ratioMin AS RATIO_MIN,
     $minMatchesAll AS MIN_MATCHES_ALL,
     $minMatchesNew AS MIN_MATCHES_NEW,
     'RULE_HEUR_KD_SPIKE_48H_GE_2X' AS RULE
MATCH (p:Player)-[r:PLAYED_IN]->(:Match)
WITH p, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, since, RULE,
     sum(CASE WHEN r.startTime >= since THEN r.kills  ELSE 0 END) AS K_new,
     sum(CASE WHEN r.startTime >= since THEN r.deaths ELSE 0 END) AS D_new,
     sum(r.kills)  AS K_all,
     sum(r.deaths) AS D_all,
     sum(CASE WHEN r.startTime >= since THEN 1 ELSE 0 END) AS matches_new,
     count(r) AS matches_all
WITH p, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, since, RULE, matches_all, matches_new,
     CASE WHEN D_all=0 THEN toFloat(K_all) ELSE toFloat(K_all)/toFloat(D_all) END AS KD_all,
     CASE WHEN matches_new=0 OR (K_new=0 AND D_new=0)
          THEN 0
          ELSE CASE WHEN D_new=0 THEN toFloat(K_new) ELSE toFloat(K_new)/toFloat(D_new) END END AS KD_new
WITH p, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, RULE, matches_all, matches_new, KD_all, KD_new,
     CASE WHEN KD_all=0 THEN 0 ELSE KD_new/KD_all END AS spike
WHERE matches_all >= MIN_MATCHES_ALL AND matches_new >= MIN_MATCHES_NEW AND spike >= RATIO_MIN
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, KD_new AS kd48h, spike, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.kd48h = kd48h,
    p.kdSpike48h = spike,
    p.suspectRules      = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals    = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt  = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(), rel.count = coalesce(rel.count,0) + 1
RETURN count(p) AS marked;
`;

// ---------- HEURÍSTICA 6: Reports janela ----------
const Q6_TABULAR = `
WITH datetime() - duration($window) AS since, $minReports AS MIN_REPORTS
MATCH (reporter:Player)-[rep:REPORTED]->(p:Player)
WHERE rep.timestamp >= since
WITH p, MIN_REPORTS,
     count(rep) AS reports7d,
     count(DISTINCT reporter) AS uniqueReporters7d,
     sum(CASE WHEN rep.severity = 'high' THEN 1 ELSE 0 END) AS highReports7d,
     max(rep.timestamp) AS lastReportAt
WHERE reports7d >= MIN_REPORTS
WITH p, reports7d, uniqueReporters7d, highReports7d, lastReportAt,
     CASE WHEN reports7d = 0 THEN 0.0 ELSE toFloat(highReports7d)/reports7d END AS highRate7d
RETURN p.username AS player,
       reports7d, uniqueReporters7d, highReports7d,
       round(highRate7d,2) AS highRate7d,
       lastReportAt
ORDER BY reports7d DESC, uniqueReporters7d DESC, highReports7d DESC, lastReportAt DESC
LIMIT 100;
`;
const Q6_VISUAL = `
WITH datetime() - duration($window) AS since, $minReports AS MIN_REPORTS
MATCH (:Player)-[rep:REPORTED]->(p:Player)
WHERE rep.timestamp >= since
WITH p, since, MIN_REPORTS, count(rep) AS reports
WHERE reports >= MIN_REPORTS
WITH collect(p)[0..25] AS suspects, since
MATCH (reporter:Player)-[rep:REPORTED]->(p:Player)
WHERE p IN suspects AND rep.timestamp >= since
RETURN reporter, rep, p
ORDER BY rep.timestamp DESC
LIMIT 200;
`;
const Q6_MARK = `
WITH datetime() - duration($window) AS since, $minReports AS MIN_REPORTS, 'RULE_HEUR_REPORTS' AS RULE
MATCH (:Player)-[rep:REPORTED]->(p:Player)
WHERE rep.timestamp >= since
WITH p, RULE, MIN_REPORTS, count(rep) AS reports
WHERE reports >= MIN_REPORTS
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, reports, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.reportsLast7d    = reports,
    p.suspectRules     = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals   = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(), rel.count = coalesce(rel.count,0) + 1
RETURN count(p) AS marked;
`;

// ---------- HEURÍSTICA 7: Conta nova forte ----------
const Q7_TABULAR = `
WITH datetime() - duration($sinceWin) AS since,
     $hoursMax AS HOURS_MAX, $kdMin AS KD_MIN, $minMatches AS MIN_MATCHES
MATCH (p:Player)
WHERE (p.createdAt >= since OR p.timePlayed <= HOURS_MAX)
  AND p.kdAgg >= KD_MIN
  AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player, p.timePlayed AS hours, p.matchesAgg AS matches, round(p.kdAgg,2) AS kd
ORDER BY kd DESC, matches DESC
LIMIT 100;
`;
const Q7_VISUAL = `
WITH datetime() - duration($sinceWin) AS since,
     $hoursMax AS HOURS_MAX, $kdMin AS KD_MIN, $minMatches AS MIN_MATCHES
MATCH (p:Player)
WHERE (p.createdAt >= since OR p.timePlayed <= HOURS_MAX)
  AND p.kdAgg >= KD_MIN
  AND p.matchesAgg >= MIN_MATCHES
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 200;
`;
const Q7_MARK = `
WITH datetime() - duration($sinceWin) AS since,
     $hoursMax AS HOURS_MAX, $kdMin AS KD_MIN, $minMatches AS MIN_MATCHES,
     'RULE_HEUR_NEW_ACCOUNT_STRONG' AS RULE
MATCH (p:Player)
WHERE (p.createdAt >= since OR p.timePlayed <= HOURS_MAX)
  AND p.kdAgg IS NOT NULL AND p.kdAgg >= KD_MIN
  AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules      = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals    = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt  = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(), rel.count = coalesce(rel.count,0) + 1
RETURN count(p) AS marked;
`;

// ---------- Orquestração ----------
async function runHeuristicBlock(
    name: string,
    tabular: string,
    tabParams: Record<string, any>,
    tabCols: string[],
    visual: string,
    visParams: Record<string, any>,
    visualMode: 'played' | 'reports',
    mark: string,
    markParams: Record<string, any>
) {
    if (IS_DEBUG)
        L.debug(`\n==================== ${name} ====================`);

    const trows = await runCypher(tabular, tabParams, `${name} — TABULAR`);
    printTable(trows, tabCols, `Top ${CFG.TABULAR_LIMIT} (tabular)`);

    const vrows = await runCypher(
        visual,
        visParams,
        `${name} — VISUAL (subgrafo)`
    );
    if (IS_DEBUG) L.debug(`   • Registros retornados: ${vrows.length}`);
    printGraphSample(vrows, visualMode);

    const mrows = await runCypher<{ marked: NeoNum }>(
        mark,
        markParams,
        `${name} — MARCAR SUSPEITOS`
    );

    // Linha-resumo por regra (enxuta) quando não estiver em debug
    if (!IS_DEBUG) {
        const marked = mrows[0]?.marked ?? 0;
        L.log(`[${name}] concluído — marked=${marked}`);
    }
}

@Injectable()
export class HeuristicCron {
    private readonly logger = new Logger(HeuristicCron.name);

    @Cron(CronExpression.EVERY_MINUTE)
    async handleCron() {
        if (CFG.PAUSED) {
            this.logger.debug('HeuristicCron pausado via HEUR_PAUSED=true');
            return;
        }
        await this.execute();
    }

    async execute() {
        this.logger.log('Iniciando execução de heurísticas…');

        try {
            if (CFG.RESET_BEFORE) {
                await runCypher<{ resetados: NeoNum }>(
                    Q_RESET_SUSPECTS,
                    {},
                    'Reset de marcações anteriores'
                );
            }

            // 1) KD Global
            await runHeuristicBlock(
                'RULE_HEUR_KD_GE_6',
                Q1_TABULAR,
                { kdMin: CFG.KD_MIN, minMatches: CFG.MIN_MATCHES_FOR_KD },
                ['player', 'matches', 'kills', 'deaths', 'kd'],
                Q1_VISUAL,
                { kdMin: CFG.KD_MIN, minMatches: CFG.MIN_MATCHES_FOR_KD },
                'played',
                Q1_MARK,
                { kdMin: CFG.KD_MIN, minMatches: CFG.MIN_MATCHES_FOR_KD }
            );

            // 2) Headshot Rate
            await runHeuristicBlock(
                'RULE_HEUR_HSR_GE_0_6',
                Q2_TABULAR,
                { hsrMin: CFG.HSR_MIN, minKills: CFG.MIN_KILLS_FOR_HSR },
                ['player', 'kills', 'hsRate'],
                Q2_VISUAL,
                { hsrMin: CFG.HSR_MIN, minKills: CFG.MIN_KILLS_FOR_HSR },
                'played',
                Q2_MARK,
                { hsrMin: CFG.HSR_MIN, minKills: CFG.MIN_KILLS_FOR_HSR }
            );

            // 3) Accuracy
            await runHeuristicBlock(
                'RULE_HEUR_ACC_AVG_GE_0_8',
                Q3_TABULAR,
                { accMin: CFG.ACC_MIN, minMatches: CFG.MIN_MATCHES_FOR_ACC },
                ['player', 'matches', 'accAvg', 'device'],
                Q3_VISUAL,
                { accMin: CFG.ACC_MIN, minMatches: CFG.MIN_MATCHES_FOR_ACC },
                'played',
                Q3_MARK,
                { accMin: CFG.ACC_MIN, minMatches: CFG.MIN_MATCHES_FOR_ACC }
            );

            // 4) SPM
            await runHeuristicBlock(
                'RULE_HEUR_SPM_AVG_GE_350',
                Q4_TABULAR,
                { spmMin: CFG.SPM_MIN, minMatches: CFG.MIN_MATCHES_FOR_SPM },
                ['player', 'matches', 'spmAvg'],
                Q4_VISUAL,
                { spmMin: CFG.SPM_MIN, minMatches: CFG.MIN_MATCHES_FOR_SPM },
                'played',
                Q4_MARK,
                { spmMin: CFG.SPM_MIN, minMatches: CFG.MIN_MATCHES_FOR_SPM }
            );

            // 5) KD Spike 48h
            await runHeuristicBlock(
                'RULE_HEUR_KD_SPIKE_48H_GE_2X',
                Q5_TABULAR,
                {
                    ratioMin: CFG.KD_SPIKE_RATIO,
                    minMatchesAll: CFG.KD_SPIKE_MIN_MATCHES_ALL,
                    minMatchesNew: CFG.KD_SPIKE_MIN_MATCHES_NEW
                },
                [
                    'player',
                    'matches_all',
                    'matches_new',
                    'kd_all',
                    'kd_48h',
                    'ratio'
                ],
                Q5_VISUAL,
                {
                    ratioMin: CFG.KD_SPIKE_RATIO,
                    minMatchesAll: CFG.KD_SPIKE_MIN_MATCHES_ALL,
                    minMatchesNew: CFG.KD_SPIKE_MIN_MATCHES_NEW
                },
                'played',
                Q5_MARK,
                {
                    ratioMin: CFG.KD_SPIKE_RATIO,
                    minMatchesAll: CFG.KD_SPIKE_MIN_MATCHES_ALL,
                    minMatchesNew: CFG.KD_SPIKE_MIN_MATCHES_NEW
                }
            );

            // 6) Reports janela
            await runHeuristicBlock(
                'RULE_HEUR_REPORTS',
                Q6_TABULAR,
                { window: CFG.REPORTS_WINDOW, minReports: CFG.REPORTS_MIN },
                [
                    'player',
                    'reports7d',
                    'uniqueReporters7d',
                    'highReports7d',
                    'highRate7d',
                    'lastReportAt'
                ],
                Q6_VISUAL,
                { window: CFG.REPORTS_WINDOW, minReports: CFG.REPORTS_MIN },
                'reports',
                Q6_MARK,
                { window: CFG.REPORTS_WINDOW, minReports: CFG.REPORTS_MIN }
            );

            // 7) Conta nova forte
            await runHeuristicBlock(
                'RULE_HEUR_NEW_ACCOUNT_STRONG',
                Q7_TABULAR,
                {
                    sinceWin: CFG.NEW_SINCE,
                    hoursMax: CFG.NEW_HOURS_MAX,
                    kdMin: CFG.NEW_KD_MIN,
                    minMatches: CFG.NEW_MIN_MATCHES
                },
                ['player', 'hours', 'matches', 'kd'],
                Q7_VISUAL,
                {
                    sinceWin: CFG.NEW_SINCE,
                    hoursMax: CFG.NEW_HOURS_MAX,
                    kdMin: CFG.NEW_KD_MIN,
                    minMatches: CFG.NEW_MIN_MATCHES
                },
                'played',
                Q7_MARK,
                {
                    sinceWin: CFG.NEW_SINCE,
                    hoursMax: CFG.NEW_HOURS_MAX,
                    kdMin: CFG.NEW_KD_MIN,
                    minMatches: CFG.NEW_MIN_MATCHES
                }
            );

            // --------- Sumário final ----------
            const s1 = await runCypher<{ suspects: NeoNum }>(
                Q_SUMMARY_SUSPECTS,
                {},
                'Total de suspeitos (label :Suspect)'
            );
            this.logger.log(
                `✅ Heurísticas finalizadas — suspeitos=${s1[0]?.suspects ?? 0}`
            );

            if (IS_DEBUG) {
                const s2 = await runCypher<{
                    ruleId: string;
                    playersFlagged: NeoNum;
                }>(Q_RULE_BREAKDOWN, {}, 'Players distintos por regra');
                s2.forEach(row =>
                    L.debug(`     - ${row.ruleId}: ${row.playersFlagged}`)
                );

                const s3 = await runCypher<{
                    player: string;
                    signals: NeoNum;
                    rules: string[];
                }>(Q_TOP_SUSPECTS, {}, 'Top suspeitos (signals)');
                s3.forEach(row =>
                    L.debug(
                        `     - ${row.player} | signals=${row.signals} | rules=${JSON.stringify(row.rules)}`
                    )
                );
            }
        } catch (err) {
            this.logger.error('❌ Falha geral:', err as any);
        }
    }
}
