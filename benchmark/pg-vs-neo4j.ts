/* benchmark/pg-vs-neo4j.ts */
/* eslint-disable no-console */

import { Client as PgClient, QueryResultRow } from 'pg';
import neo4j, { QueryResult } from 'neo4j-driver';
import { driver as neoDriver } from '../neo4j/neo4jClient';

// -------------------------------
// Helpers de tempo e formatação
// -------------------------------
const ms = (n: number) => `${n.toFixed(2)} ms`;
const hr = () => console.log('\n' + '#'.repeat(60) + '\n');

function printSample(title: string, rows: any[], howMany = 5) {
    const sample = rows.slice(0, howMany);
    if (sample.length) {
        console.log(`  Amostra ${title}:`);
        console.table(sample);
    }
}

function toPlain(result: QueryResult): any[] {
    return result.records.map(rec => {
        const row: Record<string, any> = {};
        rec.keys.forEach((k: string) => {
            row[k] = rec.get(k);
        });
        return row;
    });
}

// -------------------------------
// Conexões
// -------------------------------
const PG_URL =
    process.env.POSTGRES_URI ??
    'postgres://postgres:postgres@localhost:5432/warzone_db';

const pg = new PgClient({ connectionString: PG_URL });

// -------------------------------
// Runners medidos
// -------------------------------
async function runPg<T extends QueryResultRow = any>(
    text: string,
    values: any[] = []
) {
    const t0 = performance.now();
    const r = await pg.query<T>(text, values);
    const t1 = performance.now();
    return { ms: t1 - t0, rows: r.rows as any[] };
}

async function runNeo<T = any>(cypher: string, params: any = {}) {
    const session = neoDriver.session();
    try {
        const t0 = performance.now();
        const res = await session.run(cypher, params);
        const t1 = performance.now();
        const rows = toPlain(res);
        return { ms: t1 - t0, rows };
    } finally {
        await session.close();
    }
}

// -------------------------------
// Q1: “≥3 Verdansk & ≥3 Rebirth + >1 país em 10d”
// -------------------------------

// PG (corrigido: subselect para permitir ORDER BY em aliases)
const PG_Q1 = `
SELECT *
FROM (
  SELECT
    p.username,
    SUM(CASE WHEN mp.name = 'Verdansk' THEN 1 ELSE 0 END) AS verdansk_cnt,
    SUM(CASE WHEN mp.name = 'Rebirth Island' THEN 1 ELSE 0 END) AS rebirth_cnt,
    (
      SELECT COUNT(DISTINCT l.country)
      FROM "Session" s
      JOIN "Location" l ON l.id = s."locationId"
      WHERE s."playerId" = p.id
        AND s."loginTime" >= now() - INTERVAL '10 days'
    ) AS countries_10d
  FROM "Player" p
  JOIN "PlayerMatchStats" pms ON pms."playerId" = p.id
  JOIN "Match" m ON m.id = pms."matchId"
  JOIN "Map" mp ON mp.id = m."mapId"
  WHERE mp.name IN ('Verdansk', 'Rebirth Island')
  GROUP BY p.id
  HAVING
    SUM(CASE WHEN mp.name = 'Verdansk' THEN 1 ELSE 0 END) >= 3
    AND SUM(CASE WHEN mp.name = 'Rebirth Island' THEN 1 ELSE 0 END) >= 3
    AND (
      SELECT COUNT(DISTINCT l2.country)
      FROM "Session" s2
      JOIN "Location" l2 ON l2.id = s2."locationId"
      WHERE s2."playerId" = p.id
        AND s2."loginTime" >= now() - INTERVAL '10 days'
    ) > 1
) t
ORDER BY (t.verdansk_cnt + t.rebirth_cnt) DESC
LIMIT 20;
`;

// Neo4j
const NEO_Q1 = `
MATCH (p:Player)-[:PLAYED_IN]->(m:Match)
WHERE m.map IN ['Verdansk','Rebirth Island']
WITH p,
     sum(CASE WHEN m.map = 'Verdansk' THEN 1 ELSE 0 END) AS verdansk_cnt,
     sum(CASE WHEN m.map = 'Rebirth Island' THEN 1 ELSE 0 END) AS rebirth_cnt
WHERE verdansk_cnt >= 3 AND rebirth_cnt >= 3
MATCH (p)-[s:IN_SESSION]->(loc:Location)
WHERE s.loginTime >= datetime() - duration('P10D')
WITH p, verdansk_cnt, rebirth_cnt, count(DISTINCT loc.country) AS countries_10d
WHERE countries_10d > 1
RETURN p.username AS username, verdansk_cnt, rebirth_cnt, countries_10d
ORDER BY (verdansk_cnt + rebirth_cnt) DESC
LIMIT 20;
`;

// -------------------------------
// Q2: Top KD em 48h (mín. 5 partidas)
// -------------------------------

// PG
const PG_Q2 = `
WITH recent AS (
  SELECT p.id, p.username, pms.kills, pms.deaths
  FROM "Player" p
  JOIN "PlayerMatchStats" pms ON pms."playerId" = p.id
  JOIN "Match' m ON m.id = pms."matchId"
  WHERE m."startTime" >= now() - INTERVAL '48 hours'
)
SELECT
  username,
  CASE WHEN SUM(deaths) = 0 THEN SUM(kills)::float
       ELSE SUM(kills)::float / NULLIF(SUM(deaths),0) END AS kd,
  COUNT(*) AS matches
FROM recent
GROUP BY id, username
HAVING COUNT(*) >= 5
ORDER BY kd DESC
LIMIT 10;
`.replace(`"Match'`, `"Match"`); // apenas pra evitar erro de quote acidental

// Neo4j (usa r.startTime do relacionamento PLAYED_IN)
const NEO_Q2 = `
MATCH (p:Player)-[r:PLAYED_IN]->(:Match)
WHERE r.startTime >= datetime() - duration('PT48H')
WITH p, sum(r.kills) AS K, sum(r.deaths) AS D, count(r) AS matches
WHERE matches >= 5
RETURN p.username AS username,
       CASE WHEN D = 0 THEN toFloat(K) ELSE toFloat(K)/toFloat(D) END AS kd,
       matches
ORDER BY kd DESC
LIMIT 10;
`;

// -------------------------------
// Q3: Swappers (7d) + Hoppers (>=2 países em 24h)
// -------------------------------

// PG
const PG_Q3 = `
WITH cfgs AS (
  SELECT s."playerId", COUNT(DISTINCT s."inputDeviceConfig") AS cfgs_7d
  FROM "Session" s
  WHERE s."loginTime" >= now() - INTERVAL '7 days'
  GROUP BY s."playerId"
),
countries AS (
  SELECT s."playerId", COUNT(DISTINCT l.country) AS countries_24h
  FROM "Session" s
  JOIN "Location" l ON l.id = s."locationId"
  WHERE s."loginTime" >= now() - INTERVAL '24 hours'
  GROUP BY s."playerId"
)
SELECT p.username, cfgs.cfgs_7d, countries.countries_24h
FROM cfgs
JOIN countries ON countries."playerId" = cfgs."playerId"
JOIN "Player" p ON p.id = cfgs."playerId"
WHERE cfgs.cfgs_7d >= 2 AND countries.countries_24h >= 2
ORDER BY cfgs.cfgs_7d DESC, countries.countries_24h DESC
LIMIT 20;
`;

// Neo4j (ajustado para >=2 países em 24h)
const NEO_Q3 = `
MATCH (p:Player)-[s:IN_SESSION]->(:Location)
WHERE s.loginTime >= datetime() - duration('P7D')
WITH p, count(DISTINCT s.inputDeviceConfig) AS cfgs_7d
MATCH (p)-[s2:IN_SESSION]->(loc2:Location)
WHERE s2.loginTime >= datetime() - duration('P1D')
WITH p, cfgs_7d, count(DISTINCT loc2.country) AS countries_24h
WHERE cfgs_7d >= 2 AND countries_24h >= 2
RETURN p.username AS username, cfgs_7d, countries_24h
ORDER BY cfgs_7d DESC, countries_24h DESC
LIMIT 20;
`;

// -------------------------------
// Q4: Pares que mais jogaram juntos (14d)
// -------------------------------

// PG
const PG_Q4 = `
WITH pairs AS (
  SELECT
    LEAST(p1."playerId", p2."playerId") AS a,
    GREATEST(p1."playerId", p2."playerId") AS b
  FROM "PlayerMatchStats" p1
  JOIN "PlayerMatchStats" p2
    ON p1."matchId" = p2."matchId" AND p1."playerId" <> p2."playerId"
  JOIN "Match" m ON m.id = p1."matchId"
  WHERE m."startTime" >= now() - INTERVAL '14 days'
  GROUP BY a, b, p1."matchId"
)
SELECT pa.username AS player1,
       pb.username AS player2,
       COUNT(*) AS together_matches
FROM pairs
JOIN "Player" pa ON pa.id = pairs.a
JOIN "Player" pb ON pb.id = pairs.b
GROUP BY pa.username, pb.username
ORDER BY together_matches DESC
LIMIT 10;
`;

// Neo4j (com p1.id < p2.id)
const NEO_Q4 = `
MATCH (p1:Player)-[:PLAYED_IN]->(m:Match)<-[:PLAYED_IN]-(p2:Player)
WHERE m.startTime >= datetime() - duration('P14D') AND p1.id < p2.id
RETURN p1.username AS player1, p2.username AS player2, count(*) AS together_matches
ORDER BY together_matches DESC
LIMIT 10;
`;

// -------------------------------
async function main() {
    console.log('🚀 Rodando benchmarks (PG vs Neo4j)…\n');

    await pg.connect();

    // Q1
    hr();
    console.log('# Q1: ≥3 Verdansk & ≥3 Rebirth + >1 país em 10d');
    let pg1, n1;
    try {
        pg1 = await runPg(PG_Q1);
    } catch (e: any) {
        console.log('  PG Error:', e);
        pg1 = { ms: 0, rows: [] as any[] };
    }
    try {
        n1 = await runNeo(NEO_Q1);
    } catch (e: any) {
        console.log('  Neo4j Error:', e);
        n1 = { ms: 0, rows: [] as any[] };
    }
    console.log(
        `  Postgres: ${ms(pg1.ms)} — ${pg1.rows.length} linha(s) | Neo4j: ${ms(n1.ms)} — ${n1.rows.length} linha(s)`
    );
    if (pg1.rows.length) printSample('Postgres', pg1.rows);
    if (n1.rows.length) printSample('Neo4j', n1.rows);
    console.log(
        `  🎯 Mais rápido: ${
            pg1.ms && n1.ms ? (pg1.ms < n1.ms ? 'Postgres' : 'Neo4j') : '—'
        }${
            pg1.ms && n1.ms
                ? ` (${(pg1.ms < n1.ms ? n1.ms / pg1.ms : pg1.ms / n1.ms).toFixed(2)}× mais rápido)`
                : ''
        }`
    );

    // Q2
    hr();
    console.log('# Q2: Top KD em 48h (mín. 5 partidas)');
    const pg2 = await runPg(PG_Q2);
    const n2 = await runNeo(NEO_Q2);
    console.log(
        `  Postgres: ${ms(pg2.ms)} — ${pg2.rows.length} linha(s) | Neo4j: ${ms(n2.ms)} — ${n2.rows.length} linha(s)`
    );
    if (pg2.rows.length) printSample('Postgres', pg2.rows);
    if (n2.rows.length) printSample('Neo4j', n2.rows);
    console.log(
        `  🎯 Mais rápido: ${pg2.ms < n2.ms ? 'Postgres' : 'Neo4j'} (${(pg2.ms <
        n2.ms
            ? n2.ms / pg2.ms
            : pg2.ms / n2.ms
        ).toFixed(2)}× mais rápido)`
    );

    // Q3
    hr();
    console.log('# Q3: Swappers de config (7d) + Hoppers (>=2 países em 24h)');
    const pg3 = await runPg(PG_Q3);
    const n3 = await runNeo(NEO_Q3);
    console.log(
        `  Postgres: ${ms(pg3.ms)} — ${pg3.rows.length} linha(s) | Neo4j: ${ms(n3.ms)} — ${n3.rows.length} linha(s)`
    );
    if (pg3.rows.length) printSample('Postgres', pg3.rows);
    if (n3.rows.length) printSample('Neo4j', n3.rows);
    console.log(
        `  🎯 Mais rápido: ${pg3.ms < n3.ms ? 'Postgres' : 'Neo4j'} (${(pg3.ms <
        n3.ms
            ? n3.ms / pg3.ms
            : pg3.ms / n3.ms
        ).toFixed(2)}× mais rápido)`
    );

    // Q4
    hr();
    console.log('# Q4: Pares que mais jogaram juntos (14d)');
    const pg4 = await runPg(PG_Q4);
    const n4 = await runNeo(NEO_Q4);
    console.log(
        `  Postgres: ${ms(pg4.ms)} — ${pg4.rows.length} linha(s) | Neo4j: ${ms(n4.ms)} — ${n4.rows.length} linha(s)`
    );
    if (pg4.rows.length) printSample('Postgres', pg4.rows);
    if (n4.rows.length) printSample('Neo4j', n4.rows);
    console.log(
        `  🎯 Mais rápido: ${pg4.ms < n4.ms ? 'Postgres' : 'Neo4j'} (${(pg4.ms <
        n4.ms
            ? n4.ms / pg4.ms
            : pg4.ms / n4.ms
        ).toFixed(2)}× mais rápido)`
    );

    console.log('\n✅ Benchmarks concluídos.');

    await pg.end();
    await neoDriver.close();
}

main().catch(async e => {
    console.error(e);
    try {
        await pg.end();
        await neoDriver.close();
    } catch {}
    process.exit(1);
});
