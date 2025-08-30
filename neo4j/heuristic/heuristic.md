# Heurísticas Anti‑Cheat — Regras & Queries (Neo4j)

> **Convenções**
>
> - **Player** tem agregados persistidos: `kdAgg`, `matchesAgg`, `killsAgg`, `deathsAgg`, `hsRateAgg`, `accAvg`, `spmAvg`.
> - **Partida** por jogador (relação `[:PLAYED_IN]`) tem `kd`, `kills`, `deaths`, `headshots`, `accuracy`, `scorePerMinute`, `startTime` etc.
> - O **catálogo de regras** já existe no seed como nós `:Rule` com `r.id` e `r.type ∈ {'heuristic','gds'}`. Heurísticas usam prefixo **`RULE_HEUR_*`**.
> - Ao “marcar suspeitos”, adicionamos **label `:Suspect`** no `Player` e atualizamos:
>
>     - `p.suspectRules` (lista de ids de regras acionadas, sem duplicar)
>     - `p.suspectSignals` (contador de regras acionadas)
>     - `p.suspectUpdatedAt` (timestamp)
>
> **Padrão para marcar suspeitos (linka ao catálogo existente):**
>
> ```cypher
> // Ex.: WITH 'RULE_HEUR_KD_GE_6' AS RULE MATCH (p:Player) WHERE ...
> MATCH (r:Rule {id: RULE})
> WITH p, r, coalesce(p.suspectRules, []) AS rules, RULE
> SET p:Suspect,
>     p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
>     p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
>     p.suspectUpdatedAt = datetime()
> MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
> ON CREATE SET rel.firstSeenAt = datetime()
> SET rel.lastSeenAt = datetime();
> ```
>
> **(Opcional) Limpar marcações antes de reavaliar** (não remove o catálogo `:Rule`):
>
> ```cypher
> MATCH (p:Suspect)
> REMOVE p:Suspect
> SET p.suspectRules = [], p.suspectSignals = 0, p.suspectUpdatedAt = datetime()
> RETURN count(p) AS resetados;
> ```
>
> **(Checagem) Ver catálogo de regras carregado:**
>
> ```cypher
> MATCH (r:Rule)
> RETURN r.id AS id, r.title AS title, r.type AS type
> ORDER BY id;
> ```

---

## 1) KD Global ≥ 6 (mín. 8 partidas)

**Descrição**
Jogadores com desempenho extremamente acima da média medido por **KD global**. Usa agregados persistidos do `Player`.

**Perguntas respondidas**

- Quem são os _outliers_ por KD no período total?
- Com quantas partidas e qual o volume de kills/deaths?

**Tabular**

```cypher
WITH 6.0 AS KD_MIN, 8 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.kdAgg >= KD_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player,
       p.matchesAgg AS matches,
       p.killsAgg AS kills,
       p.deathsAgg AS deaths,
       round(p.kdAgg,2) AS kd
ORDER BY kd DESC
LIMIT 100;
```

**Grafo**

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

**Marcar suspeitos (catálogo: `RULE_HEUR_KD_GE_6`)**

```cypher
WITH 6.0 AS KD_MIN, 8 AS MIN_MATCHES, 'RULE_HEUR_KD_GE_6' AS RULE
MATCH (p:Player)
WHERE p.kdAgg >= KD_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime()
SET rel.lastSeenAt = datetime();
```

---

## 2) Headshot Rate ≥ 0.6 (mín. 60 kills)

**Descrição**
Headshot por kill muito alto sugere auxílio de mira. Usa `hsRateAgg = sum(headshots)/sum(kills)`.

**Perguntas respondidas**

- Quem tem proporção de **headshots** anormalmente alta?
- Em que nível de volume de kills essa taxa acontece?

**Tabular**

```cypher
WITH 0.60 AS HSR_MIN, 60 AS MIN_KILLS
MATCH (p:Player)
WHERE p.hsRateAgg >= HSR_MIN AND p.killsAgg >= MIN_KILLS
RETURN p.username AS player, p.killsAgg AS kills, round(p.hsRateAgg,3) AS hsRate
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

**Marcar suspeitos (catálogo: `RULE_HEUR_HSR_GE_0_6`)**

```cypher
WITH 0.60 AS HSR_MIN, 60 AS MIN_KILLS, 'RULE_HEUR_HSR_GE_0_6' AS RULE
MATCH (p:Player)
WHERE p.hsRateAgg >= HSR_MIN AND p.killsAgg >= MIN_KILLS
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime()
SET rel.lastSeenAt = datetime();
```

---

## 3) Accuracy Média ≥ 0.8 (mín. 10 partidas)

**Descrição**
Média de **accuracy** muito alta e consistente pode indicar auxílio. Usa `accAvg`.

**Perguntas respondidas**

- Quem mantém **accuracy** extrema por muitas partidas?
- Há dominância por tipo de **inputDevice**?

**Tabular**

```cypher
WITH 0.80 AS ACC_MIN, 10 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.accAvg >= ACC_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player, p.matchesAgg AS matches, round(p.accAvg,3) AS accAvg, p.inputDevice AS device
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

**Marcar suspeitos (catálogo: `RULE_HEUR_ACC_AVG_GE_0_8`)**

```cypher
WITH 0.80 AS ACC_MIN, 10 AS MIN_MATCHES, 'RULE_HEUR_ACC_AVG_GE_0_8' AS RULE
MATCH (p:Player)
WHERE p.accAvg >= ACC_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime()
SET rel.lastSeenAt = datetime();
```

---

## 4) Score Per Minute (SPM) Médio ≥ 350 (mín. 10 partidas)

**Descrição**
Produção de pontos por minuto muito acima do normal.

**Perguntas respondidas**

- Quem farma pontos em ritmo anormal?
- Em quais modos/mapas esses jogadores aparecem?

**Tabular**

```cypher
WITH 350.0 AS SPM_MIN, 10 AS MIN_MATCHES
MATCH (p:Player)
WHERE p.spmAvg >= SPM_MIN AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player, p.matchesAgg AS matches, round(p.spmAvg,1) AS spmAvg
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

**Marcar suspeitos (catálogo: `RULE_HEUR_SPM_AVG_GE_350`)**

```cypher
WITH 350.0 AS SPM_MIN, 10 AS MIN_MATCHES, 'RULE_HEUR_SPM_AVG_GE_350' AS RULE
MATCH (p:Player)
WHERE p.spmAvg >= SPM_MIN AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime()
SET rel.lastSeenAt = datetime();
```

---

## 5) Pico Temporal (48h) — KD Recente ≥ 2× Baseline

**Descrição**
Jogador que, nas **últimas 48h**, subiu de nível de performance (**KD**) para **≥ 2×** o KD global, com volume mínimo recente. Detecta picos possivelmente relacionados a ativação de cheat.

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

**Grafo (foca nas últimas 48h)**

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

**Marcar suspeitos (catálogo: `RULE_HEUR_KD_SPIKE_48H_GE_2X`)**

```cypher
WITH datetime() - duration('P2D') AS since,
     2.0 AS RATIO_MIN,
     10  AS MIN_MATCHES_ALL,
     3   AS MIN_MATCHES_NEW,
     'RULE_HEUR_KD_SPIKE_48H_GE_2X' AS RULE
MATCH (p:Player)-[r:PLAYED_IN]->(:Match)
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, RULE,
     sum(CASE WHEN r.startTime >= since THEN r.kills  ELSE 0 END) AS K_new,
     sum(CASE WHEN r.startTime >= since THEN r.deaths ELSE 0 END) AS D_new,
     sum(r.kills)  AS K_all,
     sum(r.deaths) AS D_all,
     sum(CASE WHEN r.startTime >= since THEN 1 ELSE 0 END) AS matches_new,
     count(r) AS matches_all
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, RULE, matches_all, matches_new,
     CASE WHEN D_all=0 THEN toFloat(K_all) ELSE toFloat(K_all)/toFloat(D_all) END AS KD_all,
     CASE WHEN matches_new=0 OR (K_new=0 AND D_new=0)
          THEN 0
          ELSE CASE WHEN D_new=0 THEN toFloat(K_new) ELSE toFloat(K_new)/toFloat(D_new) END END AS KD_new
WITH p, since, RATIO_MIN, MIN_MATCHES_ALL, MIN_MATCHES_NEW, RULE, matches_all, matches_new, KD_all, KD_new,
     CASE WHEN KD_all=0 THEN 0 ELSE KD_new/KD_all END AS spike
WHERE matches_all >= MIN_MATCHES_ALL
  AND matches_new  >= MIN_MATCHES_NEW
  AND spike       >= RATIO_MIN
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, KD_new AS kd48h, spike, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.kd48h = kd48h,
    p.kdSpike48h = spike,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime()
SET rel.lastSeenAt = datetime();
```

---

## 6) Altamente Reportado (sinal social)

**Descrição**
Jogadores com muitos **reports** totais.

**Perguntas respondidas**

- Quem é repetidamente reportado pelos demais?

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
     CASE WHEN reports7d = 0
          THEN 0.0
          ELSE toFloat(highReports7d) / reports7d
     END AS highRate7d
RETURN p.username AS player,
       reports7d,
       uniqueReporters7d,
       highReports7d,
       round(highRate7d, 2) AS highRate7d,
       lastReportAt
ORDER BY reports7d DESC, uniqueReporters7d DESC, highReports7d DESC, lastReportAt DESC
LIMIT 100;
```

**Grafo (players e seus reportes mais recentes)**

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

**Marcar suspeitos (catálogo: `RULE_HEUR_REPORTS`)**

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
ON CREATE SET rel.firstSeenAt = datetime()
SET rel.lastSeenAt = datetime()
RETURN count(p) AS marked;
```

---

## 7) Conta Nova com Performance Alta

**Descrição**
Jogador **recente** (criado há ≤ 7 dias) **ou** com **poucas horas jogadas** (≤ 5h) exibindo **KD ≥ 3**. Indica possível _smurf_ ou boost suspeito.

**Perguntas respondidas**

- Quem começou agora e já tem performance anormal?
- Em quais modos/mapas eles apareceram?

**Tabular**

```cypher
WITH datetime() - duration('P7D') AS since, 5.0 AS HOURS_MAX, 3.0 AS KD_MIN, 5 AS MIN_MATCHES
MATCH (p:Player)
WHERE (p.createdAt >= since OR p.timePlayed <= HOURS_MAX)
  AND p.kdAgg >= KD_MIN
  AND p.matchesAgg >= MIN_MATCHES
RETURN p.username AS player, p.timePlayed AS hours, p.matchesAgg AS matches, round(p.kdAgg,2) AS kd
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

**Marcar suspeitos (catálogo: `RULE_HEUR_NEW_ACCOUNT_STRONG`)**

```cypher
WITH datetime() - duration('P7D') AS since, 5.0 AS HOURS_MAX, 3.0 AS KD_MIN, 5 AS MIN_MATCHES, 'RULE_HEUR_NEW_ACCOUNT_STRONG' AS RULE
MATCH (p:Player)
WHERE (p.createdAt >= since OR p.timePlayed <= HOURS_MAX)
  AND p.kdAgg >= KD_MIN
  AND p.matchesAgg >= MIN_MATCHES
MATCH (r:Rule {id: RULE})
WITH p, r, RULE, coalesce(p.suspectRules, []) AS rules
SET p:Suspect,
    p.suspectRules   = CASE WHEN RULE IN rules THEN rules ELSE rules + RULE END,
    p.suspectSignals = coalesce(p.suspectSignals,0) + CASE WHEN RULE IN rules THEN 0 ELSE 1 END,
    p.suspectUpdatedAt = datetime()
MERGE (p)-[rel:FLAGGED_BY_RULE]->(r)
ON CREATE SET rel.firstSeenAt = datetime()
SET rel.lastSeenAt = datetime();
```

---

## Observações finais

- Os _thresholds_ (ex.: `KD_MIN`, `HSR_MIN`, `SPM_MIN`) são **ajustáveis** por modo de jogo, mapa ou janela temporal.
- Para evitar _overfitting_, priorize **mínimos de volume** (`MIN_MATCHES`, `MIN_KILLS`).
- Estas regras podem alimentar um **score composto** (e.g., `p.suspectSignals`) e servir de _seeds_ para GDS (similaridade, comunidades, anomalias).
- Como o **catálogo `:Rule`** já vem do seed, as queries de marcação usam `MATCH (r:Rule {id: ...})` e relacionam com `[:FLAGGED_BY_RULE]` — evitando criar regras fora do catálogo.
