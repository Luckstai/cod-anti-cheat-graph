## 🎯 Detection Rules

| ID   | Description                                                 | Type              | Severity | Active |
| ---- | ----------------------------------------------------------- | ----------------- | -------- | ------ |
| R001 | KD Ratio greater than 5                                     | performance       | 2        | true   |
| R002 | Headshots represent more than 60% of all shots              | aim_suspicion     | 3        | true   |
| R003 | Score per minute is higher than 700                         | performance       | 2        | true   |
| R004 | Player has more kills than total shots                      | data_anomaly      | 4        | true   |
| R005 | Less than 10 minutes played and more than 500 kills         | performance_spike | 5        | true   |
| R006 | Connected from more than one location                       | vpn_suspicion     | 3        | true   |
| R007 | Uses multiple input devices                                 | behavior_pattern  | 1        | true   |
| R008 | Headshot rate > 0.5 using controller                        | aim_assist_abuse  | 3        | true   |
| R009 | Shares hardware with at least 5 banned players              | shared_hardware   | 4        | true   |
| R010 | Has over 15 reports in the last 7 days                      | report_volume     | 4        | true   |
| R011 | High KD/ED but score per minute < 200 (possible boosting)   | stat_discrepancy  | 3        | true   |
| R012 | High number of wins with low playtime                       | suspicious_wins   | 4        | true   |
| R013 | Account created less than 3 days ago with more than 50 wins | account_age       | 3        | true   |

## 🕵️ Detection Rules with Cypher Queries

| ID   | Description                                                 | Type              | Severity | Active | Cypher Query                                                                                                                                                                                    |
| ---- | ----------------------------------------------------------- | ----------------- | -------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R001 | KD Ratio greater than 5                                     | performance       | 2        | true   | `MATCH (p:Player) WHERE p.kdRatio > 5 SET p:Suspect;`                                                                                                                                           |
| R002 | Headshots represent more than 60% of all shots              | aim_suspicion     | 3        | true   | `MATCH (p:Player) WHERE p.headshots IS NOT NULL AND p.shots IS NOT NULL AND toFloat(p.headshots)/p.shots > 0.6 SET p:Suspect;`                                                                  |
| R003 | Score per minute is higher than 700                         | performance       | 2        | true   | `MATCH (p:Player) WHERE p.scorePerMinute > 700 SET p:Suspect;`                                                                                                                                  |
| R004 | Player has more kills than total shots                      | data_anomaly      | 4        | true   | `MATCH (p:Player) WHERE p.kills > p.shots SET p:Suspect;`                                                                                                                                       |
| R005 | Less than 10 minutes played and more than 500 kills         | performance_spike | 5        | true   | `MATCH (p:Player) WHERE p.timePlayed < 600 AND p.kills > 500 SET p:Suspect;`                                                                                                                    |
| R006 | Connected from more than one location                       | vpn_suspicion     | 3        | true   | `MATCH (p:Player)-[:CONNECTED_FROM]->(l:Location) WITH p, COUNT(DISTINCT l) AS locs WHERE locs > 1 SET p:Suspect;`                                                                              |
| R007 | Uses multiple input devices                                 | behavior_pattern  | 1        | true   | `MATCH (p:Player)-[:USES_INPUT]->(d:InputDevice) WITH p, COUNT(DISTINCT d) AS devices WHERE devices > 1 SET p:Suspect;`                                                                         |
| R008 | Headshot rate > 0.5 using controller                        | aim_assist_abuse  | 3        | true   | `MATCH (p:Player)-[:USES_INPUT]->(d:InputDevice {type: "Controller"}) WHERE p.headshots IS NOT NULL AND p.shots IS NOT NULL AND toFloat(p.headshots)/p.shots > 0.5 SET p:Suspect;`              |
| R009 | Shares hardware with at least 5 banned players              | shared_hardware   | 4        | true   | `MATCH (p:Player)-[:USED_HARDWARE]->(h:Hardware)<-[:USED_HARDWARE]-(b:Player)-[:BANNED_IN]->(:Ban) WHERE p <> b WITH p, COUNT(DISTINCT b) AS bannedCount WHERE bannedCount >= 5 SET p:Suspect;` |
| R010 | Has over 15 reports in the last 7 days                      | report_volume     | 4        | true   | `MATCH (p:Player)-[:HAS_REPORT]->(r:Report) WHERE r.timestamp >= datetime() - duration('P7D') WITH p, COUNT(r) AS reports WHERE reports > 15 SET p:Suspect;`                                    |
| R011 | High KD/ED but score per minute < 200 (possible boosting)   | stat_discrepancy  | 3        | true   | `MATCH (p:Player) WHERE (p.kdRatio > 3 OR p.edRatio > 4) AND p.scorePerMinute < 200 SET p:Suspect;`                                                                                             |
| R012 | High number of wins with low playtime                       | suspicious_wins   | 4        | true   | `MATCH (p:Player) WHERE p.timePlayed < 3000 AND p.wins > 50 SET p:Suspect;`                                                                                                                     |
| R013 | Account created less than 3 days ago with more than 50 wins | account_age       | 3        | true   | `MATCH (p:Player) WHERE p.createdAt >= datetime() - duration('P3D') AND p.wins > 50 SET p:Suspect;`                                                                                             |
