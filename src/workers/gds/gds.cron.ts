import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable, Logger } from '@nestjs/common';
import { driver } from '../../../neo4j/neo4jClient';

type RunResult = { title: string; rows?: any[]; summary?: any };

// ---- Log level (igual ao heuristic) ----
const DEBUG = (process.env.LOG_LEVEL ?? '').toLowerCase() === 'debug';
// ---- Flags de reset por ENV ----
const CFG = {
    // Flag de pausa
    PAUSED: (process.env.GDS_PAUSED ?? 'true').toLowerCase() === 'true',

    RESET_PROJECTIONS_BEFORE:
        (process.env.GDS_RESET_PROJECTIONS_BEFORE ?? 'false').toLowerCase() ===
        'true',
    RESET_GDS_MARKS_BEFORE:
        (process.env.GDS_RESET_GDS_MARKS_BEFORE ?? 'false').toLowerCase() ===
        'true'
};

// ---- Runner com logging compacto/verbose (igual ao heuristic) ----
async function runQuery(
    title: string,
    cypher: string,
    params: Record<string, any> = {}
): Promise<RunResult> {
    const session = driver.session();
    const t0 = Date.now();

    if (DEBUG) {
        console.log(`\n▶️  ${title}`);
        console.debug('• Cypher:\n' + cypher.trim());
        if (Object.keys(params).length) console.debug('• Params:', params);
    }

    try {
        const res = await session.run(cypher, params);
        const rows = res.records.map(r => r.toObject());
        const ms = Date.now() - t0;

        if (DEBUG) {
            const counters = res.summary.counters.updates?.() ?? {};
            console.log(`   ✓ ok (${ms} ms). Updates:`, counters);
            if (rows.length) {
                console.table(rows.slice(0, Math.min(rows.length, 20)));
                if (rows.length > 20)
                    console.log(`   ... ${rows.length - 20} more rows`);
            }
        } else {
            console.log(`[OK] ${title}`);
        }

        return { title, rows, summary: res.summary };
    } catch (err: any) {
        const ms = Date.now() - t0;

        if (DEBUG) {
            console.error(`   ✗ ERROR (${ms} ms): ${err?.message || err}`);
            if (err?.stack) console.error(err.stack);
        } else {
            console.error(`[FAIL] ${title}: ${err?.message || err}`);
        }
        throw err;
    } finally {
        await session.close();
    }
}

// ---------- Helpers de reset ----------
async function dropGraphIfExists(name: string) {
    const cy = `
  CALL {
    WITH $name AS name
    CALL gds.graph.list() YIELD graphName
    WITH name, collect(graphName) AS gs
    WHERE name IN gs
    CALL gds.graph.drop(name) YIELD graphName
    RETURN graphName
  }
  RETURN coalesce(graphName, 'no-op') AS dropped;
  `;
    await runQuery(`GDS: drop graph if exists '${name}'`, cy, { name });
}

async function dropAllGdsProjections() {
    const list = await runQuery(
        'GDS: list projections',
        `CALL gds.graph.list() YIELD graphName
     RETURN collect(graphName) AS names;`
    );
    const names: string[] = (list.rows?.[0]?.names as any[]) ?? [];
    if (!names.length) {
        if (DEBUG) console.log('   ℹ️  no projections to drop.');
        else console.log('[OK] GDS: list projections (none)');
        return;
    }
    for (const name of names) {
        await dropGraphIfExists(name);
    }
}

async function resetGdsMarks() {
    await runQuery(
        'GDS reset: delete FLAGGED_BY_RULE to RULE_GDS_*',
        `MATCH (p:Player)-[rel:FLAGGED_BY_RULE]->(r:Rule)
     WHERE r.id STARTS WITH 'RULE_GDS_'
     DELETE rel
     RETURN count(rel) AS deleted;`
    );

    await runQuery(
        'GDS reset: recompute suspectRules/signals from remaining rules',
        `MATCH (p:Player)
     OPTIONAL MATCH (p)-[:FLAGGED_BY_RULE]->(r:Rule)
     WITH p, [x IN collect(DISTINCT r.id) WHERE x IS NOT NULL] AS rules
     SET p.suspectRules    = rules,
         p.suspectSignals  = size(rules),
         p.suspectUpdatedAt= datetime()
     RETURN count(p) AS updated;`
    );

    await runQuery(
        'GDS reset: remove :Suspect when empty',
        `MATCH (p:Player)
     WHERE size(coalesce(p.suspectRules, [])) = 0 AND p:Suspect
     REMOVE p:Suspect
     RETURN count(p) AS removed;`
    );

    await runQuery(
        'GDS reset: ensure :Suspect when has rules',
        `MATCH (p:Player)
     WHERE size(coalesce(p.suspectRules, [])) > 0 AND NOT p:Suspect
     SET p:Suspect
     RETURN count(p) AS labeled;`
    );
}

// ---------- Common projections ----------
async function projectCoSquadGraph() {
    const graph = 'coSquadGraph';
    await dropGraphIfExists(graph);
    await runQuery(
        'project coSquadGraph (players who shared teamId in a match)',
        `CALL gds.graph.project.cypher(
      '${graph}',
      'MATCH (p:Player) RETURN id(p) AS id',
      '
      MATCH (p1:Player)-[r1:PLAYED_IN]->(m:Match)<-[r2:PLAYED_IN]-(p2:Player)
      WHERE r1.teamId = r2.teamId AND id(p1) < id(p2)
      RETURN id(p1) AS source, id(p2) AS target, count(*) AS weight
      '
    )
    YIELD graphName, nodeCount, relationshipCount
    RETURN graphName, nodeCount, relationshipCount;`
    );
    return graph;
}

// ---------- GDS-01 ----------
async function gds01_reportedPageRank_mark() {
    const graph = 'reportGraph_7d';

    await dropGraphIfExists(graph);

    await runQuery(
        'GDS-01: project reportGraph_7d (REPORTED last 7d, weight=severity)',
        `CALL gds.graph.project.cypher(
      '${graph}',
      'MATCH (p:Player) RETURN id(p) AS id',
      '
      WITH datetime() - duration("P7D") AS since
      MATCH (a:Player)-[rep:REPORTED]->(b:Player)
      WHERE rep.timestamp >= since
      RETURN id(a) AS source, id(b) AS target,
             CASE rep.severity
               WHEN "high"   THEN 3.0
               WHEN "medium" THEN 2.0
               ELSE 1.0
             END AS weight
      '
    )
    YIELD graphName, nodeCount, relationshipCount
    RETURN graphName, nodeCount, relationshipCount;`
    );

    await runQuery(
        'GDS-01: PageRank write prReports_v1',
        `CALL gds.pageRank.write($graph, {
       relationshipWeightProperty: 'weight',
       maxIterations: 30,
       dampingFactor: 0.85,
       writeProperty: 'prReports_v1'
     })
     YIELD nodePropertiesWritten, ranIterations
     RETURN nodePropertiesWritten, ranIterations;`,
        { graph }
    );

    await runQuery(
        'GDS-01: sanity — count & avg(pr)',
        `MATCH (p:Player) WHERE p.prReports_v1 IS NOT NULL
     RETURN count(*) AS playersScored, round(avg(p.prReports_v1),6) AS avgPR;`
    );

    await runQuery(
        'GDS-01: mark suspects ≥ p98 (RULE_GDS_PAGERANK_P98)',
        `MATCH (p:Player) 
     WHERE p.prReports_v1 IS NOT NULL
     WITH round(percentileCont(p.prReports_v1, 0.98), 6) AS CUT
     MERGE (rule:Rule {id:'RULE_GDS_PAGERANK_P98'})
       ON CREATE SET rule.title = 'PageRank ≥ p98 (REPORTED 7d)', rule.type='gds', rule.createdAt=datetime()
     SET  rule.window = 'P7D', rule.lastCutoff = CUT, rule.lastComputedAt = datetime(), rule.lastUsedAt = datetime()
     WITH CUT, rule
     MATCH (p:Player)
     WHERE p.prReports_v1 IS NOT NULL AND p.prReports_v1 >= CUT
     WITH p, rule, CUT, coalesce(p.suspectRules, []) AS rules
     SET p:Suspect,
         p.suspectRules      = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals    = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt  = datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     RETURN count(p) AS marked, CUT AS cutoff;`
    );

    await runQuery(
        'GDS-01: preview — top PageRank & reports7d',
        `WITH datetime() - duration('P7D') AS since
     MATCH (p:Player) WHERE p.prReports_v1 IS NOT NULL
     OPTIONAL MATCH (:Player)-[rep:REPORTED]->(p) WHERE rep.timestamp >= since
     RETURN p.username AS player, round(p.prReports_v1,6) AS pageRank, count(rep) AS reports7d
     ORDER BY pageRank DESC
     LIMIT 20;`
    );
}

// ---------- GDS-02 ----------
async function gds02_louvain_markCommunities() {
    const graph = await projectCoSquadGraph();

    await runQuery(
        'GDS-02: Louvain write (commCoSquad_v1)',
        `CALL gds.louvain.write($graph, {
       relationshipWeightProperty: 'weight',
       writeProperty: 'commCoSquad_v1'
     })
     YIELD communityCount, modularity
     RETURN communityCount, round(modularity,5) AS modularity;`,
        { graph }
    );

    await runQuery(
        'GDS-02: mark hot communities (≥50% suspects & ≥4 members)',
        `CALL {
       MATCH (p:Player) WHERE p.commCoSquad_v1 IS NOT NULL
       WITH p.commCoSquad_v1 AS c, count(*) AS n, sum(CASE WHEN p:Suspect THEN 1 ELSE 0 END) AS s
       WITH c, n, s, CASE WHEN n=0 THEN 0.0 ELSE toFloat(s)/n END AS share
       WHERE n >= 4 AND s >= 3 AND share >= 0.5
       RETURN collect({c:c, n:n, s:s, share:share}) AS hot
     }
     WITH hot, size(hot) AS hotCount
     MERGE (rule:Rule {id:'RULE_GDS_COMMUNITY_HOT'})
       ON CREATE SET rule.title='Comunidade co-squad quente (Louvain)', rule.type='gds', rule.createdAt=datetime()
     SET rule.lastUsedAt = datetime(), rule.window='all'
     WITH hot, hotCount, rule
     UNWIND hot AS h
     MATCH (p:Player) WHERE p.commCoSquad_v1 = h.c
     WITH p, rule, h, hotCount, coalesce(p.suspectRules,[]) AS rules
     SET p:Suspect,
         p.commHotSize     = h.n,
         p.commHotSuspects = h.s,
         p.commHotShare    = h.share,
         p.suspectRules    = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals  = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt= datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     WITH count(DISTINCT p) AS markedPlayers, hotCount
     RETURN markedPlayers, hotCount AS hotCommunities;`
    );

    await runQuery(
        'GDS-02: preview — top communities by size',
        `MATCH (p:Player) WHERE p.commCoSquad_v1 IS NOT NULL
     WITH p.commCoSquad_v1 AS community, count(*) AS n
     RETURN community, n
     ORDER BY n DESC
     LIMIT 10;`
    );
}

// ---------- GDS-03 ----------
async function gds03_fastRP_kNN_mark() {
    const graph = 'coSquadGraph';

    await runQuery(
        'GDS-03: FastRP mutate (embeddingCoSquad_v1)',
        `CALL gds.fastRP.mutate($graph, {
       embeddingDimension: 64,
       relationshipWeightProperty: 'weight',
       mutateProperty: 'embeddingCoSquad_v1'
     })
     YIELD nodePropertiesWritten
     RETURN nodePropertiesWritten;`,
        { graph }
    );

    await runQuery(
        'GDS-03: kNN write (SIMILAR_TO, similarity)',
        `CALL gds.knn.write($graph, {
       nodeProperties: ['embeddingCoSquad_v1'],
       topK: 10,
       similarityCutoff: 0.88,
       sampleRate: 1.0,
       concurrency: 4,
       writeRelationshipType: 'SIMILAR_TO',
       writeProperty: 'similarity'
     })
     YIELD nodesCompared, relationshipsWritten
     RETURN nodesCompared, relationshipsWritten;`,
        { graph }
    );

    await runQuery(
        'GDS-03: mark players similar to suspects (sim ≥ 0.9)',
        `MERGE (rule:Rule {id:'RULE_GDS_SIM_TO_SUSPECT'})
       ON CREATE SET rule.title='Similar ao suspeito (FastRP+kNN, sim≥0.9)', rule.type='gds', rule.createdAt=datetime()
     SET rule.lastUsedAt=datetime()
     WITH rule
     MATCH (s:Suspect:Player)-[e:SIMILAR_TO]->(p:Player)
     WHERE e.similarity >= 0.9 AND NOT p:Suspect
     WITH p, rule, coalesce(p.suspectRules,[]) AS rules
     SET p:Suspect,
         p.suspectRules = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt = datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     RETURN count(DISTINCT p) AS marked;`
    );

    await runQuery(
        'GDS-03: preview — top SIMILAR_TO',
        `MATCH (a:Player)-[s:SIMILAR_TO]->(b:Player)
     RETURN a.username AS a, b.username AS b, round(s.similarity,3) AS sim
     ORDER BY sim DESC
     LIMIT 20;`
    );
}

// ---------- GDS-04 ----------
async function gds04_betweenness_mark() {
    const graph = 'coSquadGraph';

    await runQuery(
        'GDS-04: Betweenness write (bcCoSquad_v1)',
        `CALL gds.betweenness.write($graph, {
       writeProperty: 'bcCoSquad_v1'
     })
     YIELD nodePropertiesWritten
     RETURN nodePropertiesWritten AS ok;`,
        { graph }
    );

    await runQuery(
        'GDS-04: mark betweenness ≥ p99',
        `MATCH (p:Player) WHERE p.bcCoSquad_v1 IS NOT NULL
     WITH round(percentileCont(p.bcCoSquad_v1, 0.99),6) AS CUT
     MERGE (rule:Rule {id:'RULE_GDS_BETWEENNESS_P99'})
       ON CREATE SET rule.title='Betweenness ≥ p99 (co-squad)', rule.type='gds', rule.createdAt=datetime()
     SET rule.lastUsedAt=datetime(), rule.lastCutoff=CUT, rule.window='all'
     WITH CUT, rule
     MATCH (p:Player) WHERE p.bcCoSquad_v1 IS NOT NULL AND p.bcCoSquad_v1 >= CUT
     WITH p, rule, CUT, coalesce(p.suspectRules,[]) AS rules
     SET p:Suspect,
         p.suspectRules = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt = datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     RETURN count(p) AS marked, CUT AS cutoff;`
    );
}

// ---------- GDS-05 ----------
async function gds05_degree_player_location_24h_mark() {
    const graph = 'playerLoc_24h';

    await dropGraphIfExists(graph);

    await runQuery(
        'GDS-05: project Player↔Location (IN_SESSION last 24h)',
        `CALL gds.graph.project.cypher(
      '${graph}',
      'MATCH (n) WHERE n:Player OR n:Location RETURN id(n) AS id',
      '
      WITH datetime() - duration("P1D") AS since
      MATCH (p:Player)-[s:IN_SESSION]->(l:Location)
      WHERE s.loginTime >= since
      RETURN id(p) AS source, id(l) AS target, 1.0 AS weight
      '
    )
    YIELD graphName, nodeCount, relationshipCount
    RETURN graphName, nodeCount, relationshipCount;`
    );

    await runQuery(
        'GDS-05: Degree write (degPlayerLoc_24h)',
        `CALL gds.degree.write($graph, {
       writeProperty: 'degPlayerLoc_24h'
     })
     YIELD nodePropertiesWritten
     RETURN nodePropertiesWritten;`,
        { graph }
    );

    await runQuery(
        'GDS-05: mark degree ≥ p98 (players only)',
        `MATCH (p:Player) WHERE p.degPlayerLoc_24h IS NOT NULL
     WITH percentileCont(p.degPlayerLoc_24h, 0.98) AS CUT
     MERGE (rule:Rule {id:'RULE_GDS_LOC_DEG_24H_P98'})
       ON CREATE SET rule.title='Localizações distintas (24h) ≥ p98', rule.type='gds', rule.createdAt=datetime()
     SET rule.lastUsedAt=datetime(), rule.lastCutoff = CUT, rule.window='P1D'
     WITH CUT, rule
     MATCH (p:Player) WHERE p.degPlayerLoc_24h IS NOT NULL AND p.degPlayerLoc_24h >= CUT AND p.degPlayerLoc_24h >= 3
     WITH p, rule, CUT, coalesce(p.suspectRules,[]) AS rules
     SET p:Suspect,
         p.suspectRules = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt = datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     RETURN count(p) AS marked, CUT AS cutoff;`
    );
}

// ---------- GDS-06 ----------
async function gds06_degree_deviceSig_7d_mark() {
    await runQuery(
        'GDS-06: materialize DeviceSig from sessions (7d)',
        `WITH datetime() - duration('P7D') AS since
     MATCH (p:Player)-[s:IN_SESSION]->(:Location)
     WHERE s.loginTime >= since AND s.inputDeviceConfig IS NOT NULL
     WITH DISTINCT p, s.inputDeviceConfig AS sig
     MERGE (d:DeviceSig {sig: sig})
     MERGE (p)-[:USED_DEVICE {window:'P7D'}]->(d)
     RETURN count(*) AS links;`
    );

    const graph = 'deviceSig_7d';
    await dropGraphIfExists(graph);

    await runQuery(
        'GDS-06: project Player↔DeviceSig (7d)',
        `CALL gds.graph.project.cypher(
      '${graph}',
      'MATCH (n) WHERE n:Player OR n:DeviceSig RETURN id(n) AS id',
      '
      MATCH (p:Player)-[:USED_DEVICE {window:"P7D"}]->(d:DeviceSig)
      RETURN id(p) AS source, id(d) AS target, 1.0 AS weight
      '
    )
    YIELD graphName, nodeCount, relationshipCount
    RETURN graphName, nodeCount, relationshipCount;`
    );

    await runQuery(
        'GDS-06: Degree write (degDeviceSig_7d)',
        `CALL gds.degree.write($graph, {
       writeProperty: 'degDeviceSig_7d'
     })
     YIELD nodePropertiesWritten
     RETURN nodePropertiesWritten;`,
        { graph }
    );

    await runQuery(
        'GDS-06: mark degree ≥ p98 (players only)',
        `MATCH (p:Player) WHERE p.degDeviceSig_7d IS NOT NULL
     WITH percentileCont(p.degDeviceSig_7d, 0.98) AS CUT
     MERGE (rule:Rule {id:'RULE_GDS_DEVICE_DEG_7D_P98'})
       ON CREATE SET rule.title='Assinaturas de dispositivo (7d) ≥ p98', rule.type='gds', rule.createdAt=datetime()
     SET rule.lastUsedAt=datetime(), rule.lastCutoff = CUT, rule.window='P7D'
     WITH CUT, rule
     MATCH (p:Player) WHERE p.degDeviceSig_7d IS NOT NULL AND p.degDeviceSig_7d >= CUT AND p.degDeviceSig_7d >= 3
     WITH p, rule, CUT, coalesce(p.suspectRules,[]) AS rules
     SET p:Suspect,
         p.suspectRules = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt = datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     RETURN count(p) AS marked, CUT AS cutoff;`
    );
}

// ---------- GDS-07 ----------
async function gds07_ppr_from_suspects_mark() {
    const graph = 'coSquadGraph';

    const idsRes = await runQuery(
        'GDS-07: collect suspect node ids',
        `MATCH (s:Suspect:Player) RETURN collect(id(s)) AS ids;`
    );
    const ids = (idsRes.rows?.[0]?.ids as any[]) || [];
    if (!ids.length) {
        if (DEBUG) console.log('   ℹ️  no suspects found yet — skipping PPR.');
        else
            console.log(
                '[OK] GDS-07: collect suspect node ids (no suspects — skipped)'
            );
        return;
    }

    await runQuery(
        'GDS-07: PPR write from suspects (pprFromSuspects_v1)',
        `CALL gds.pageRank.write($graph, {
       sourceNodes: $ids,
       relationshipWeightProperty: 'weight',
       dampingFactor: 0.85,
       maxIterations: 30,
       writeProperty: 'pprFromSuspects_v1'
     })
     YIELD nodePropertiesWritten, ranIterations
     RETURN nodePropertiesWritten, ranIterations;`,
        { graph, ids }
    );

    await runQuery(
        'GDS-07: mark PPR≥p98 from suspects',
        `MATCH (p:Player) WHERE p.pprFromSuspects_v1 IS NOT NULL
     WITH round(percentileCont(p.pprFromSuspects_v1, 0.98),6) AS CUT
     MERGE (rule:Rule {id:'RULE_GDS_PPR_FROM_SUSPECTS_P98'})
       ON CREATE SET rule.title='Personalized PageRank from Suspects ≥ p98', rule.type='gds', rule.createdAt=datetime()
     SET rule.lastUsedAt=datetime(), rule.lastCutoff=CUT, rule.window='coSquadGraph'
     WITH CUT, rule
     MATCH (p:Player) WHERE p.pprFromSuspects_v1 IS NOT NULL AND p.pprFromSuspects_v1 >= CUT
     WITH p, rule, CUT, coalesce(p.suspectRules,[]) AS rules
     SET p:Suspect,
         p.suspectRules = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt = datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     RETURN count(p) AS marked, CUT AS cutoff;`
    );
}

// ---------- GDS-08 ----------
async function gds08_triangles_lcc_mark() {
    await runQuery(
        'GDS-08: delete existing :CO_SQUAD',
        `MATCH ()-[c:CO_SQUAD]-() DELETE c`
    );

    await runQuery(
        'GDS-08: rebuild :CO_SQUAD from PLAYED_IN',
        `MATCH (p1:Player)-[r1:PLAYED_IN]->(m:Match)<-[r2:PLAYED_IN]-(p2:Player)
     WHERE r1.teamId = r2.teamId AND id(p1) < id(p2)
     WITH p1, p2, count(*) AS w
     MERGE (p1)-[c:CO_SQUAD]->(p2)
     SET c.weight = w
     RETURN count(*) AS pairs`
    );

    const graph = 'coSquadUnd';
    await dropGraphIfExists(graph);

    await runQuery(
        'GDS-08: project coSquadUnd (UNDIRECTED from :CO_SQUAD)',
        `CALL gds.graph.project(
       $graph,
       'Player',
       { CO_SQUAD: { type: 'CO_SQUAD', orientation: 'UNDIRECTED', properties: 'weight' } }
     )
     YIELD graphName, nodeCount, relationshipCount
     RETURN graphName, nodeCount, relationshipCount;`,
        { graph }
    );

    await runQuery(
        'GDS-08: Triangle Count write (trianglesCoSquad_v1)',
        `CALL gds.triangleCount.write($graph, {
       writeProperty: 'trianglesCoSquad_v1'
     })
     YIELD nodePropertiesWritten
     RETURN nodePropertiesWritten;`,
        { graph }
    );

    await runQuery(
        'GDS-08: Local Clustering Coefficient write (lccCoSquad_v1)',
        `CALL gds.localClusteringCoefficient.write($graph, {
       writeProperty: 'lccCoSquad_v1'
     })
     YIELD nodePropertiesWritten
     RETURN nodePropertiesWritten AS wrote;`,
        { graph }
    );

    await runQuery(
        'GDS-08: sanity — avg(LCC)',
        `MATCH (p:Player) WHERE p.lccCoSquad_v1 IS NOT NULL
     RETURN round(avg(p.lccCoSquad_v1),4) AS avgLCC;`
    );

    await runQuery(
        'GDS-08: mark LCC ≥ p99',
        `MATCH (p:Player) WHERE p.lccCoSquad_v1 IS NOT NULL
     WITH round(percentileCont(p.lccCoSquad_v1, 0.99),6) AS CUT
     MERGE (rule:Rule {id:'RULE_GDS_LCC_P99'})
       ON CREATE SET rule.title='Local Clustering Coef. ≥ p99 (co-squad)', rule.type='gds', rule.createdAt=datetime()
     SET rule.lastUsedAt=datetime(), rule.lastCutoff=CUT, rule.window='all'
     WITH CUT, rule
     MATCH (p:Player) WHERE p.lccCoSquad_v1 IS NOT NULL AND p.lccCoSquad_v1 >= CUT
     WITH p, rule, CUT, coalesce(p.suspectRules,[]) AS rules
     SET p:Suspect,
         p.suspectRules = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt = datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     RETURN count(p) AS marked, CUT AS cutoff;`
    );

    await dropGraphIfExists(graph);
}

// ---------- GDS-09 ----------
async function gds09_knn_outlier_mark() {
    await runQuery(
        'GDS-09: mark outliers by low avg similarity (≤ p05)',
        `MATCH (p:Player)-[s:SIMILAR_TO]->(:Player)
     WITH p, avg(s.similarity) AS avgSim, count(s) AS k
     WHERE k >= 3
     WITH percentileCont(avgSim, 0.05) AS CUT
     MERGE (rule:Rule {id:'RULE_GDS_KNN_OUTLIER_P05'})
       ON CREATE SET rule.title='kNN Outlier: avg(sim) ≤ p05', rule.type='gds', rule.createdAt=datetime()
     SET rule.lastUsedAt=datetime(), rule.lastCutoff=CUT
     WITH CUT, rule
     MATCH (p:Player)-[s:SIMILAR_TO]->(:Player)
     WITH p, avg(s.similarity) AS avgSim, count(s) AS k, CUT, rule
     WHERE k >= 3 AND avgSim <= CUT
     WITH p, rule, CUT, avgSim, coalesce(p.suspectRules,[]) AS rules
     SET p:Suspect,
         p.outlierSimAvg = avgSim,
         p.suspectRules = CASE WHEN rule.id IN rules THEN rules ELSE rules + rule.id END,
         p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN rule.id IN rules THEN 0 ELSE 1 END,
         p.suspectUpdatedAt = datetime()
     MERGE (p)-[rel:FLAGGED_BY_RULE]->(rule)
     ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
     ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
     RETURN count(DISTINCT p) AS marked, CUT AS cutoff;`
    );
}

@Injectable()
export class GDSCron {
    private readonly logger = new Logger(GDSCron.name);

    @Cron(CronExpression.EVERY_5_MINUTES, {
        name: 'gds-tick',
        timeZone: 'America/Sao_Paulo'
    })
    async handleCron() {
        if (CFG.PAUSED) {
            this.logger.debug('GDSCron pausado via GDS_PAUSED=true');
            return;
        }
        await this.execute();
    }

    async execute() {
        if (DEBUG) this.logger.log('🧠 GDS pipeline iniciado…');
        else this.logger.log('GDS pipeline rodando…');

        try {
            // resets opcionais (controlados por ENV)
            if (CFG.RESET_PROJECTIONS_BEFORE) {
                await dropAllGdsProjections();
            }
            if (CFG.RESET_GDS_MARKS_BEFORE) {
                await resetGdsMarks();
            }

            await gds01_reportedPageRank_mark();
            await gds02_louvain_markCommunities();
            await gds03_fastRP_kNN_mark();
            await gds04_betweenness_mark();
            await gds05_degree_player_location_24h_mark();
            await gds06_degree_deviceSig_7d_mark();
            await gds07_ppr_from_suspects_mark();
            await gds08_triangles_lcc_mark();
            await gds09_knn_outlier_mark();

            this.logger.log('✅ GDS pipeline concluído.');
        } catch (e) {
            this.logger.error('❌ Erro no pipeline GDS', e as any);
        }
        // ⚠️ não feche o driver aqui
    }
}
