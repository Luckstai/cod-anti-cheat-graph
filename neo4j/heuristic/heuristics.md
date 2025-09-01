# Heurísticas Anti-Cheat — Regras & Queries (Neo4j)

> ## Convenções
>
> - **Player** possui agregados persistidos: `kdAgg`, `matchesAgg`, `killsAgg`, `deathsAgg`, `hsRateAgg`, `accAvg`, `spmAvg`.
> - **Partida por jogador** (relação `[:PLAYED_IN]`) tem: `kd`, `kills`, `deaths`, `headshots`, `accuracy`, `scorePerMinute`, `startTime`, etc.
> - O **catálogo de regras** existe (seed) como nós `:Rule` com `r.id` e `r.type ∈ {'heuristic','gds'}`. Heurísticas usam prefixo **`RULE_HEUR_*`**.
> - Ao “marcar suspeitos”, adicionamos **label `:Suspect`** no `Player` e atualizamos:
>   - `p.suspectRules` (lista de *ids* acionadas, sem duplicar)
>   - `p.suspectSignals` (contador de regras acionadas)
>   - `p.suspectUpdatedAt` (timestamp)
>   - E relacionamos `(:Player)-[:FLAGGED_BY_RULE]->(:Rule)`
>
> **Padrão para marcar suspeitos (linka ao catálogo existente):**
>
> ```cypher
> // Use dentro das seções de "Marcar suspeitos"
> MATCH (r:Rule {id: RULE})
> WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
> SET p:Suspect,
>     p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
>     p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
>     p.suspectUpdatedAt = datetime()
> MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
> ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
> ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1;
> ```
>
> **(Opcional) Limpar marcações antes de reavaliar** *(não remove o catálogo `:Rule`)*:
>
> ```cypher
> MATCH (p:Suspect)
> REMOVE p:Suspect
> SET p.suspectRules = [], p.suspectSignals = 0, p.suspectUpdatedAt = datetime()
> RETURN count(p) AS resetados;
> ```
>
> **Checar catálogo de regras carregado:**
>
> ```cypher
> MATCH (r:Rule)
> RETURN r.id AS id, r.title AS title, r.type AS type
> ORDER BY id;
> ```
>
> **Checar suspeitos e suas regras:**
>
> ```cypher
> MATCH (p:Suspect)-[f:FLAGGED_BY_RULE]->(r:Rule)
> RETURN p.username AS player, r.id AS ruleId, r.title AS ruleTitle, f.firstSeenAt, f.lastSeenAt, f.count
> ORDER BY f.lastSeenAt DESC, player
> LIMIT 200;
> ```

---

## 1) KD Global ≥ 6 (mín. 8 partidas)

**Descrição**  
Outliers por **KD global** alto e com volume mínimo.

**Perguntas respondidas**
- Quem são os outliers por KD no período total?
- Com quantas partidas e qual o volume de kills/deaths?

**Tabular**

```cypher
WITH 6.0 AS KD_MIN, 8 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.kdAgg >= KD_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player,
       p.matchesAgg AS matches,
       p.killsAgg   AS kills,
       p.deathsAgg  AS deaths,
       round(p.kdAgg,2) AS kd
ORDER BY kd DESC
LIMIT 100;
```

**Grafo (subgrafo de partidas dos suspeitos)**

```cypher
WITH 6.0 AS KD_MIN, 8 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.kdAgg >= KD_MIN AND p.matchesAgg >= MIN_MATCHES
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 1000;
```

**Marcar suspeitos** *(catálogo: `RULE_HEUR_KD_GE_6`)*

```cypher
WITH 6.0 AS KD_MIN, 8 AS MIN_MATCHES, 'RULE_HEUR_KD_GE_6' AS RULE
MATCH (p:Player)
WHERE p.kdAgg IS NOT NULL AND p.kdAgg >= KD_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1;
```

---

## 2) Headshot Rate ≥ 0.6 (mín. 60 kills)

**Descrição**  
Proporção de **headshots** muito alta por volume de kills.

**Perguntas respondidas**
- Quem tem proporção de headshots anormalmente alta?
- Em que nível de volume de kills isso acontece?

**Tabular**

```cypher
WITH 0.60 AS HSR_MIN, 60 AS MIN_KILLS
MATCH (p:Player)
WHERE p.hsRateAgg >= HSR_MIN AND p.killsAgg >= MIN_KILLS
RETURN p.username AS player,
       p.killsAgg AS kills,
       round(p.hsRateAgg,3) AS hsRate
ORDER BY hsRate DESC, kills DESC
LIMIT 100;
```

**Grafo**

```cypher
WITH 0.60 AS HSR_MIN, 60 AS MIN_KILLS
MATCH (p:Player)
WHERE p.hsRateAgg >= HSR_MIN AND p.killsAgg >= MIN_KILLS
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 1000;
```

**Marcar suspeitos** *(catálogo: `RULE_HEUR_HSR_GE_0_6`)*

```cypher
WITH 0.60 AS HSR_MIN, 60 AS MIN_KILLS, 'RULE_HEUR_HSR_GE_0_6' AS RULE
MATCH (p:Player)
WHERE p.hsRateAgg IS NOT NULL AND p.hsRateAgg >= HSR_MIN AND p.killsAgg >= MIN_KILLS
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1;
```

---

## 3) Accuracy média ≥ 0.8 (mín. 10 partidas)

**Descrição**  
**Accuracy** média muito alta e consistente.

**Perguntas respondidas**
- Quem mantém accuracy extrema por muitas partidas?
- Há dominância por tipo de `inputDevice`?

**Tabular**

```cypher
WITH 0.80 AS ACC_MIN, 10 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.accAvg >= ACC_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player,
       p.matchesAgg AS matches,
       round(p.accAvg,3) AS accAvg,
       p.inputDevice AS device
ORDER BY accAvg DESC, matches DESC
LIMIT 100;
```

**Grafo**

```cypher
WITH 0.80 AS ACC_MIN, 10 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.accAvg >= ACC_MIN AND p.matchesAgg >= MIN_MATCHES
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 1000;
```

**Marcar suspeitos** *(catálogo: `RULE_HEUR_ACC_AVG_GE_0_8`)*

```cypher
WITH 0.80 AS ACC_MIN, 10 AS MIN_MATCHES, 'RULE_HEUR_ACC_AVG_GE_0_8' AS RULE
MATCH (p:Player)
WHERE p.accAvg IS NOT NULL AND p.accAvg >= ACC_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1;
```

---

## 4) SPM médio ≥ 350 (mín. 10 partidas)

**Descrição**  
Produção de **pontos por minuto** muito acima do normal.

**Perguntas respondidas**
- Quem farma pontos em ritmo anormal?
- Em quais modos/mapas esses jogadores aparecem?

**Tabular**

```cypher
WITH 350.0 AS SPM_MIN, 10 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.spmAvg >= SPM_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player,
       p.matchesAgg AS matches,
       round(p.spmAvg,1) AS spmAvg
ORDER BY spmAvg DESC
LIMIT 100;
```

**Grafo**

```cypher
WITH 350.0 AS SPM_MIN, 10 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.spmAvg >= SPM_MIN AND p.matchesAgg >= MIN_MATCHES
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 1000;
```

**Marcar suspeitos** *(catálogo: `RULE_HEUR_SPM_AVG_GE_350`)*

```cypher
WITH 350.0 AS SPM_MIN, 10 AS MIN_MATCHES, 'RULE_HEUR_SPM_AVG_GE_350' AS RULE
MATCH (p:Player)
WHERE p.spmAvg IS NOT NULL AND p.spmAvg >= SPM_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1;
```

---

## 5) Pico temporal (48h) — KD recente ≥ 2× baseline

**Descrição**  
Nas **últimas 48h**, KD recente **≥ 2×** o KD global, com volumes mínimos. Detecta picos (ex.: ativação de cheat).

**Perguntas respondidas**
- Quem explodiu de performance recentemente?
- Em quais partidas (últimas 48h) isso aconteceu?

**Tabular**

```cypher
WITH datetime() - duration('P2D') AS since,
     2.0 AS RATIO_MIN,
     10  AS MIN_MATCHES_ALL,
     3   AS MIN_MATCHES_NEW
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
```

**Grafo (foco nas 48h)**

```cypher
WITH datetime() - duration('P2D') AS since,
     2.0 AS RATIO_MIN,
     10  AS MIN_MATCHES_ALL,
     3   AS MIN_MATCHES_NEW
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
LIMIT 1000;
```

**Marcar suspeitos** *(catálogo: `RULE_HEUR_KD_SPIKE_48H_GE_2X`)*

```cypher
WITH datetime() - duration('P2D') AS since,
     2.0 AS RATIO_MIN,
     10  AS MIN_MATCHES_ALL,
     3   AS MIN_MATCHES_NEW,
     'RULE_HEUR_KD_SPIKE_48H_GE_2X' AS RULE
MATCH (p:Player)-[r:PLAYED_IN]->(:Match)
WITH p, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW,
     sum(CASE WHEN r.startTime >= since THEN r.kills  ELSE 0 END) AS K_new,
     sum(CASE WHEN r.startTime >= since THEN r.deaths ELSE 0 END) AS D_new,
     sum(r.kills)  AS K_all,
     sum(r.deaths) AS D_all,
     sum(CASE WHEN r.startTime >= since THEN 1 ELSE 0 END) AS matches_new,
     count(r) AS matches_all
WITH p, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, matches_all, matches_new,
     CASE WHEN D_all=0 THEN toFloat(K_all) ELSE toFloat(K_all)/toFloat(D_all) END AS KD_all,
     CASE WHEN matches_new=0 OR (K_new=0 AND D_new=0)
          THEN 0
          ELSE CASE WHEN D_new=0 THEN toFloat(K_new) ELSE toFloat(K_new)/toFloat(D_new) END END AS KD_new
WITH p, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, matches_all, matches_new, KD_all, KD_new,
     CASE WHEN KD_all=0 THEN 0 ELSE KD_new/KD_all END AS spike, RULE
WHERE matches_all >= MIN_MATCHES_ALL AND matches_new >= MIN_MATCHES_NEW AND spike >= RATIO_MIN
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, KD_new AS kd48h, spike, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.kd48h = kd48h,
    p.kdSpike48h = spike,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1;
```

---

## 6) Altamente reportado (janela de 7 dias)

**Descrição**  
Jogadores com muitos **reports** recentes (independente da severidade).

**Perguntas respondidas**
- Quem é repetidamente reportado pelos demais na janela recente?
- Quantos **repórteres únicos** e quando foi o último report?

**Tabular**

```cypher
WITH 'P7D' AS WIN, 5 AS MIN_REPORTS
WITH datetime() - duration(WIN) AS since, MIN_REPORTS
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
```

**Grafo (amostra de reports recentes para top suspeitos)**

```cypher
WITH 'P7D' AS WIN, 5 AS MIN_REPORTS
WITH datetime() - duration(WIN) AS since, MIN_REPORTS
MATCH (:Player)-[rep:REPORTED]->(p:Player)
WHERE rep.timestamp >= since
WITH p, since, MIN_REPORTS, count(rep) AS reports
WHERE reports >= MIN_REPORTS
WITH collect(p)[0..25] AS suspects, since
MATCH (reporter:Player)-[rep:REPORTED]->(p:Player)
WHERE p IN suspects AND rep.timestamp >= since
RETURN reporter, rep, p
ORDER BY rep.timestamp DESC
LIMIT 1000;
```

**Marcar suspeitos** *(catálogo: `RULE_HEUR_REPORTS`)*

```cypher
WITH 'P7D' AS WIN, 5 AS MIN_REPORTS, 'RULE_HEUR_REPORTS' AS RULE
WITH datetime() - duration(WIN) AS since, MIN_REPORTS, RULE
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
ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1
RETURN count(p) AS marked;
```

---

## 7) Conta nova com performance alta

**Descrição**  
Jogador **recente** (criado ≤ 7 dias) **ou** com **poucas horas jogadas** (≤ 5h) exibindo **KD ≥ 3** e volume mínimo.

**Perguntas respondidas**
- Quem começou agora e já tem performance anormal?
- Em quais mapas/modos eles apareceram?

**Tabular**

```cypher
WITH datetime() - duration('P7D') AS since, 5.0 AS HOURS_MAX, 3.0 AS KD_MIN, 5 AS MIN_MATCHES
MATCH (p:Player)
WHERE (p.createdAt >= since OR p.timePlayed <= HOURS_MAX)
  AND p.kdAgg >= KD_MIN
  AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player,
       p.timePlayed AS hours,
       p.matchesAgg AS matches,
       round(p.kdAgg,2) AS kd
ORDER BY kd DESC, matches DESC
LIMIT 100;
```

**Grafo**

```cypher
WITH datetime() - duration('P7D') AS since, 5.0 AS HOURS_MAX, 3.0 AS KD_MIN, 5 AS MIN_MATCHES
MATCH (p:Player)
WHERE (p.createdAt >= since OR p.timePlayed <= HOURS_MAX)
  AND p.kdAgg >= KD_MIN
  AND p.matchesAgg >= MIN_MATCHES
WITH collect(p)[0..25] AS suspects
MATCH (p:Player)-[r:PLAYED_IN]->(m:Match)
WHERE p IN suspects
RETURN p, r, m
LIMIT 1000;
```

**Marcar suspeitos** *(catálogo: `RULE_HEUR_NEW_ACCOUNT_STRONG`)*

```cypher
WITH datetime() - duration('P7D') AS since,
     5.0 AS HOURS_MAX, 3.0 AS KD_MIN, 5 AS MIN_MATCHES,
     'RULE_HEUR_NEW_ACCOUNT_STRONG' AS RULE
MATCH (p:Player)
WHERE (p.createdAt >= since OR p.timePlayed <= HOURS_MAX)
  AND p.kdAgg IS NOT NULL AND p.kdAgg >= KD_MIN
  AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime(), rel.count = 1
ON MATCH  SET rel.lastSeenAt  = datetime(),  rel.count = coalesce(rel.count,0) + 1;
```

---

## Observações finais

- **Thresholds** (ex.: `KD_MIN`, `HSR_MIN`, `SPM_MIN`) são **ajustáveis** por modo de jogo, mapa ou janela temporal.
- Para evitar *overfitting*, priorize **mínimos de volume** (`MIN_MATCHES`, `MIN_KILLS`).
- Estas heurísticas alimentam um **score composto** (`p.suspectSignals`) e servem de *seeds* para GDS (similaridade, comunidades, anomalias).
