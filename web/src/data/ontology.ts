export type OntologyProperty = {
  name: string;
  type: string;
  description: string;
  required?: boolean;
  temporal?: boolean;
};

export type OntologyEntity = {
  id: string;
  label: string;
  category: "core" | "event" | "infrastructure";
  description: string;
  properties: OntologyProperty[];
};

export type OntologyRelationship = {
  id: string;
  label: string;
  source: string;
  target: string;
  direction: "out" | "in";
  cardinality: string;
  temporal?: boolean;
  description: string;
};

export type OntologyTemplate = {
  id: string;
  name: string;
  description: string;
  nodes: string[];
  relationships: string[];
  cypherExample: string;
};

export const ontologyEntities: OntologyEntity[] = [
  {
    id: "player",
    label: "Player",
    category: "core",
    description: "Represents each user/account monitored by the anti-cheat.",
    properties: [
      { name: "playerId", type: "string", description: "Unique identifier", required: true },
      { name: "gamertag", type: "string", description: "Player-facing display name", required: true },
      { name: "skillRating", type: "float", description: "ELO-like skill indicator" },
      { name: "suspectScore", type: "float", description: "Risk score produced by agents" },
      { name: "status", type: "enum", description: "active, banned, shadowbanned" },
      { name: "lastSeenAt", type: "datetime", description: "Last time the player was seen", temporal: true },
    ],
  },
  {
    id: "match",
    label: "Match",
    category: "event",
    description: "Historic and simulated matches with full temporal context.",
    properties: [
      { name: "matchId", type: "string", description: "Unique identifier", required: true },
      { name: "map", type: "enum", description: "Verdansk, Rebirth, Vondel...", required: true },
      { name: "mode", type: "enum", description: "BR, Resurgence, Ranked" },
      { name: "duration", type: "integer", description: "Total duration in seconds" },
      { name: "serverRegionKey", type: "enum", description: "Americas, Asia, Europe cluster key" },
      { name: "startedAt", type: "datetime", description: "Match start", temporal: true },
      { name: "endedAt", type: "datetime", description: "Match end", temporal: true },
    ],
  },
  {
    id: "session",
    label: "Session",
    category: "event",
    description: "Device/login sessions used to correlate players.",
    properties: [
      { name: "sessionId", type: "string", description: "Unique identifier", required: true },
      { name: "deviceFingerprint", type: "string", description: "Device hash or fingerprint" },
      { name: "ipAddress", type: "string", description: "Last observed IP", temporal: true },
      { name: "citySnapshotId", type: "string", description: "Reference to the City node snapshot", temporal: true },
      { name: "confidence", type: "float", description: "Geo-IP confidence score" },
      { name: "startedAt", type: "datetime", description: "Session start", temporal: true },
      { name: "endedAt", type: "datetime", description: "Session end", temporal: true },
    ],
  },
  {
    id: "platform",
    label: "Platform",
    category: "infrastructure",
    description: "Catalog of distribution platforms/marketplaces (Steam, Battle.net, Xbox, PlayStation).",
    properties: [
      { name: "platformId", type: "string", description: "Identifier", required: true },
      { name: "name", type: "string", description: "Human readable name", required: true },
      { name: "manufacturer", type: "string", description: "Microsoft, Sony...", required: true },
      { name: "ecosystem", type: "enum", description: "pc, console, cloud" },
    ],
  },
  {
    id: "platformAccount",
    label: "PlatformAccount",
    category: "core",
    description: "Player account inside a specific marketplace (SteamID, PSN, Battle.net).",
    properties: [
      { name: "accountId", type: "string", description: "Platform issued ID", required: true },
      { name: "username", type: "string", description: "Display name within the platform" },
      { name: "linkedAt", type: "datetime", description: "When the account was linked to the anti-cheat", temporal: true },
      { name: "lastLoginAt", type: "datetime", description: "Last login seen", temporal: true },
    ],
  },
  {
    id: "operator",
    label: "Operator",
    category: "core",
    description: "In-game operator skins the players can choose.",
    properties: [
      { name: "operatorId", type: "string", description: "Unique identifier", required: true },
      { name: "faction", type: "string", description: "Official faction/group" },
      { name: "rarity", type: "enum", description: "common, rare, legendary" },
    ],
  },
  {
    id: "playerMatchSession",
    label: "PlayerMatchSession",
    category: "event",
    description: "Granular instance describing how a player participated in a specific match.",
    properties: [
      { name: "participationId", type: "string", description: "Unique identifier", required: true },
      { name: "joinedAt", type: "datetime", description: "Timestamp when the player joined", temporal: true },
      { name: "leftAt", type: "datetime", description: "Timestamp when the player left/disconnected", temporal: true },
      { name: "latencyMs", type: "integer", description: "Average latency during the match" },
    ],
  },
  {
    id: "actionEvent",
    label: "ActionEvent",
    category: "event",
    description: "Gameplay events (kills, movement, reports) with temporal granularity.",
    properties: [
      { name: "eventId", type: "string", description: "Unique identifier", required: true },
      { name: "type", type: "enum", description: "kill, movement, report", required: true },
      { name: "timestamp", type: "datetime", description: "When the event happened", temporal: true },
      { name: "metadata", type: "map", description: "Event-specific payload" },
    ],
  },
  {
    id: "suspectSignal",
    label: "SuspectSignal",
    category: "event",
    description: "Evidence generated by agents (heuristics, GDS, Ricochet) pointing to suspect behavior.",
    properties: [
      { name: "signalId", type: "string", description: "Unique identifier", required: true },
      { name: "sourceAgent", type: "enum", description: "heuristics, gds, ricochet, analyst", required: true },
      { name: "score", type: "float", description: "Score emitted by the agent", required: true },
      { name: "severity", type: "enum", description: "low, medium, high, critical", required: true },
      { name: "reason", type: "string", description: "Summary of the detected pattern" },
      { name: "evidenceRef", type: "string", description: "Associated event/match reference" },
      { name: "createdAt", type: "datetime", description: "When the signal was created", temporal: true },
      { name: "expiresAt", type: "datetime", description: "When the signal stops being valid", temporal: true },
      { name: "status", type: "enum", description: "pending, confirmed, dismissed" },
    ],
  },
  {
    id: "report",
    label: "Report",
    category: "event",
    description: "Player or system generated reports.",
    properties: [
      { name: "reportId", type: "string", description: "Identifier", required: true },
      { name: "reason", type: "string", description: "Reason provided" },
      { name: "createdAt", type: "datetime", description: "When the report was created", temporal: true },
    ],
  },
  {
    id: "ban",
    label: "Ban",
    category: "event",
    description: "Ban/shadowban actions emitted by Ricochet or moderators.",
    properties: [
      { name: "banId", type: "string", description: "Identifier", required: true },
      { name: "type", type: "enum", description: "ban, shadowban, escalated", required: true },
      { name: "status", type: "enum", description: "pending, active, revoked" },
      { name: "issuedAt", type: "datetime", description: "When the ban was issued", temporal: true },
      { name: "expiresAt", type: "datetime", description: "Expiry limit if applicable", temporal: true },
    ],
  },
  {
    id: "gameServerRegion",
    label: "GameServerRegion",
    category: "infrastructure",
    description: "Official matchmaking clusters (Americas, Asia, Europe).",
    properties: [
      { name: "regionKey", type: "enum", description: "americas, asia, europe", required: true },
      { name: "name", type: "string", description: "Human readable name", required: true },
      { name: "latencyTargetMs", type: "integer", description: "Average latency SLA" },
      { name: "supportedMaps", type: "string[]", description: "Maps available in the cluster" },
    ],
  },
  {
    id: "country",
    label: "Country",
    category: "infrastructure",
    description: "Countries where players connect from.",
    properties: [
      { name: "countryCode", type: "string", description: "ISO-2 code", required: true },
      { name: "name", type: "string", description: "Country name", required: true },
      { name: "defaultServerRegion", type: "enum", description: "Preferred server region" },
      { name: "riskTier", type: "enum", description: "low, medium, high" },
    ],
  },
  {
    id: "city",
    label: "City",
    category: "infrastructure",
    description: "Real-world cities used for hotspot analysis.",
    properties: [
      { name: "cityId", type: "string", description: "Internal identifier", required: true },
      { name: "name", type: "string", description: "City name", required: true },
      { name: "timeZone", type: "string", description: "Local timezone" },
      { name: "populationBucket", type: "enum", description: "small, medium, large" },
      { name: "latLng", type: "point", description: "Coordinates for heatmaps" },
    ],
  },
  {
    id: "deviceProfile",
    label: "DeviceProfile",
    category: "infrastructure",
    description: "Represents the physical hardware (PC, console tiers).",
    properties: [
      { name: "deviceId", type: "string", description: "Identifier", required: true },
      { name: "type", type: "enum", description: "pc, console", required: true },
      { name: "model", type: "string", description: "Declared or detected model" },
    ],
  },
  {
    id: "inputDevice",
    label: "InputDevice",
    category: "infrastructure",
    description: "Input method used (keyboard/mouse, controller, hybrid).",
    properties: [
      { name: "inputId", type: "string", description: "Identifier", required: true },
      { name: "type", type: "enum", description: "kbm, controller, hybrid", required: true },
      { name: "sensitivityProfile", type: "string", description: "Applied sensitivity preset" },
    ],
  },
  {
    id: "displayDevice",
    label: "DisplayDevice",
    category: "infrastructure",
    description: "Output display device (monitor, TV) and characteristics.",
    properties: [
      { name: "displayId", type: "string", description: "Identifier", required: true },
      { name: "type", type: "enum", description: "monitor, tv, projector", required: true },
      { name: "refreshRateHz", type: "integer", description: "Reported refresh rate" },
      { name: "resolution", type: "string", description: "Resolution in use" },
    ],
  },
  {
    id: "detectionRule",
    label: "DetectionRule",
    category: "infrastructure",
    description: "Rule definitions executed by heuristic, GDS, or Ricochet agents.",
    properties: [
      { name: "ruleId", type: "string", description: "Unique identifier", required: true },
      { name: "name", type: "string", description: "Display name for the rule", required: true },
      { name: "engine", type: "enum", description: "heuristic, gds, ricochet", required: true },
      { name: "version", type: "string", description: "Semantic version" },
      { name: "severity", type: "enum", description: "info, low, medium, high, critical" },
      { name: "tags", type: "string[]", description: "Domain tags such as movement, weapon, vpn" },
      { name: "description", type: "string", description: "Narrative of what the rule checks" },
    ],
  },
  {
    id: "ruleEvaluation",
    label: "RuleEvaluation",
    category: "event",
    description: "Execution records when a detection rule evaluates players or squads.",
    properties: [
      { name: "evaluationId", type: "string", description: "Unique identifier", required: true },
      { name: "engineRunId", type: "string", description: "Batch/run identifier provided by the agent" },
      { name: "executedAt", type: "datetime", description: "Timestamp of the evaluation", temporal: true },
      { name: "timeWindow", type: "duration", description: "Time window that was analyzed" },
      { name: "confidence", type: "float", description: "Confidence reported by the rule" },
      { name: "parameters", type: "map", description: "Dynamic parameters used in the evaluation" },
      { name: "outcome", type: "enum", description: "pass, flagged, ignored" },
    ],
  },
];

export const ontologyRelationships: OntologyRelationship[] = [
  {
    id: "player_platform",
    label: "PLAYS_ON",
    source: "player",
    target: "platform",
    direction: "out",
    cardinality: "N:1",
    description: "Primary platform preference for the player.",
  },
  {
    id: "player_platformAccount",
    label: "CONNECTS_VIA",
    source: "player",
    target: "platformAccount",
    direction: "out",
    cardinality: "1:N",
    description: "Links multiple marketplace accounts to the player.",
  },
  {
    id: "platformAccount_platform",
    label: "REGISTERED_ON",
    source: "platformAccount",
    target: "platform",
    direction: "out",
    cardinality: "N:1",
    description: "Associates the account with the platform ecosystem (Steam, PSN...).",
  },
  {
    id: "player_session",
    label: "STARTED_SESSION",
    source: "player",
    target: "session",
    direction: "out",
    cardinality: "1:N",
    temporal: true,
    description: "Active sessions to track devices and IPs.",
  },
  {
    id: "session_city",
    label: "PLAYED_FROM",
    source: "session",
    target: "city",
    direction: "out",
    cardinality: "N:1",
    temporal: true,
    description: "City-level snapshot of where the session originated.",
  },
  {
    id: "city_country",
    label: "IN_COUNTRY",
    source: "city",
    target: "country",
    direction: "out",
    cardinality: "N:1",
    description: "City to country administrative hierarchy.",
  },
  {
    id: "country_serverRegion",
    label: "ROUTED_TO",
    source: "country",
    target: "gameServerRegion",
    direction: "out",
    cardinality: "N:1",
    description: "Links countries to their default server cluster.",
  },
  {
    id: "match_serverRegion",
    label: "HOSTED_IN",
    source: "match",
    target: "gameServerRegion",
    direction: "out",
    cardinality: "N:1",
    temporal: true,
    description: "Indicates which server cluster hosted the match.",
  },
  {
    id: "player_participation",
    label: "PLAYED_AS",
    source: "player",
    target: "playerMatchSession",
    direction: "out",
    cardinality: "1:N",
    temporal: true,
    description: "Per-match instances capturing hardware and platform context.",
  },
  {
    id: "participation_match",
    label: "IN_MATCH_INSTANCE",
    source: "playerMatchSession",
    target: "match",
    direction: "out",
    cardinality: "N:1",
    temporal: true,
    description: "References which match the participation belongs to.",
  },
  {
    id: "participation_platformAccount",
    label: "USING_ACCOUNT",
    source: "playerMatchSession",
    target: "platformAccount",
    direction: "out",
    cardinality: "N:1",
    description: "Account used in that specific match.",
  },
  {
    id: "participation_device",
    label: "USED_DEVICE",
    source: "playerMatchSession",
    target: "deviceProfile",
    direction: "out",
    cardinality: "N:1",
    description: "Physical hardware chosen (PC or console).",
  },
  {
    id: "participation_input",
    label: "INPUT_METHOD",
    source: "playerMatchSession",
    target: "inputDevice",
    direction: "out",
    cardinality: "N:1",
    description: "Input method used during the match.",
  },
  {
    id: "participation_display",
    label: "DISPLAY_TYPE",
    source: "playerMatchSession",
    target: "displayDevice",
    direction: "out",
    cardinality: "N:1",
    description: "Display device type used during the match.",
  },
  {
    id: "participation_operator",
    label: "USED_OPERATOR",
    source: "playerMatchSession",
    target: "operator",
    direction: "out",
    cardinality: "N:1",
    description: "Operator/skin selected for that specific match.",
  },
  {
    id: "player_match",
    label: "PARTICIPATED_IN",
    source: "player",
    target: "match",
    direction: "out",
    cardinality: "N:N",
    temporal: true,
    description: "Player participation in a match.",
  },
  {
    id: "match_actionEvent",
    label: "HAS_EVENT",
    source: "match",
    target: "actionEvent",
    direction: "out",
    cardinality: "1:N",
    temporal: true,
    description: "Events that happened inside the match.",
  },
  {
    id: "player_actionEvent",
    label: "PERFORMED",
    source: "player",
    target: "actionEvent",
    direction: "out",
    cardinality: "1:N",
    temporal: true,
    description: "Events executed by a player.",
  },
  {
    id: "player_suspectSignal",
    label: "HAS_SUSPECT_SIGNAL",
    source: "player",
    target: "suspectSignal",
    direction: "out",
    cardinality: "1:N",
    temporal: true,
    description: "History of suspect signals emitted about the player.",
  },
  {
    id: "suspectSignal_match",
    label: "TRIGGERED_IN",
    source: "suspectSignal",
    target: "match",
    direction: "out",
    cardinality: "N:1",
    description: "Match tied to the signal when applicable.",
  },
  {
    id: "suspectSignal_event",
    label: "EVIDENCE_EVENT",
    source: "suspectSignal",
    target: "actionEvent",
    direction: "out",
    cardinality: "N:1",
    description: "Specific event that generated the alert.",
  },
  {
    id: "suspectSignal_rule",
    label: "TRIGGERED_BY",
    source: "suspectSignal",
    target: "detectionRule",
    direction: "out",
    cardinality: "N:1",
    description: "Detection rule responsible for emitting the suspect signal.",
  },
  {
    id: "rule_evaluation",
    label: "EXECUTED_AS",
    source: "detectionRule",
    target: "ruleEvaluation",
    direction: "out",
    cardinality: "1:N",
    temporal: true,
    description: "Execution records for the rule.",
  },
  {
    id: "evaluation_player",
    label: "EVALUATED_PLAYER",
    source: "ruleEvaluation",
    target: "player",
    direction: "out",
    cardinality: "N:1",
    description: "Player evaluated in that run (cohort runs can repeat across players).",
  },
  {
    id: "evaluation_signal",
    label: "EMITTED_SIGNAL",
    source: "ruleEvaluation",
    target: "suspectSignal",
    direction: "out",
    cardinality: "1:1",
    description: "Signal produced as a result of the evaluation.",
  },
  {
    id: "player_report",
    label: "REPORTED",
    source: "player",
    target: "report",
    direction: "out",
    cardinality: "1:N",
    temporal: true,
    description: "Reports created by the player.",
  },
  {
    id: "report_player",
    label: "TARGETED",
    source: "report",
    target: "player",
    direction: "out",
    cardinality: "1:1",
    description: "Player targeted in the report.",
  },
  {
    id: "player_ban",
    label: "HAS_BAN",
    source: "player",
    target: "ban",
    direction: "out",
    cardinality: "1:N",
    temporal: true,
    description: "History of bans/shadowbans applied.",
  },
  {
    id: "player_operator",
    label: "USES_OPERATOR",
    source: "player",
    target: "operator",
    direction: "out",
    cardinality: "N:N",
    description: "Operators chosen by the player.",
  },
];

export const ontologyTemplates: OntologyTemplate[] = [
  {
    id: "temporal_location",
    name: "Temporal location tracking",
    description: "Uses Session -> City -> Country to prove where a player played over time.",
    nodes: ["Player", "Session", "City", "Country"],
    relationships: ["STARTED_SESSION", "PLAYED_FROM", "IN_COUNTRY"],
    cypherExample: `MATCH (p:Player {playerId: $playerId})-[:STARTED_SESSION]->(s:Session)-[:PLAYED_FROM]->(city:City)-[:IN_COUNTRY]->(country:Country)
WHERE s.startedAt >= datetime() - duration({days: 30})
RETURN city.name AS city, country.name AS country, s.startedAt
ORDER BY s.startedAt DESC`,
  },
  {
    id: "city_hotspot",
    name: "Suspect hotspots per city",
    description: "Finds cities with the highest concentration of suspect players.",
    nodes: ["Player", "Session", "City"],
    relationships: ["STARTED_SESSION", "PLAYED_FROM"],
    cypherExample: `MATCH (city:City)<-[:PLAYED_FROM]-(s:Session)<-[:STARTED_SESSION]-(p:Player)
WHERE p.suspectScore >= $threshold
RETURN city.name AS city, count(DISTINCT p) AS suspects
ORDER BY suspects DESC LIMIT 10`,
  },
  {
    id: "city_hotspot_recent",
    name: "7-day suspect hotspots",
    description: "Filters cities with more suspect players over the last 7 days.",
    nodes: ["Player", "Session", "City"],
    relationships: ["STARTED_SESSION", "PLAYED_FROM"],
    cypherExample: `MATCH (city:City)<-[:PLAYED_FROM]-(s:Session)<-[:STARTED_SESSION]-(p:Player)
WHERE s.startedAt >= datetime() - duration({days: 7}) AND p.suspectScore >= $threshold
RETURN city.name AS city, count(DISTINCT p) AS suspects7d
ORDER BY suspects7d DESC LIMIT 10`,
  },
  {
    id: "country_cheaters",
    name: "Countries with most bans",
    description: "Connects sessions to cities/countries and intersects with bans to surface hotspots.",
    nodes: ["Player", "Session", "City", "Country", "Ban"],
    relationships: ["STARTED_SESSION", "PLAYED_FROM", "IN_COUNTRY", "HAS_BAN"],
    cypherExample: `MATCH (country:Country)<-[:IN_COUNTRY]-(city:City)<-[:PLAYED_FROM]-(s:Session)<-[:STARTED_SESSION]-(p:Player)-[:HAS_BAN]->(b:Ban)
WHERE b.status = "active"
RETURN country.name AS country, count(DISTINCT p) AS bannedPlayers, collect(DISTINCT b.type) AS banTypes
ORDER BY bannedPlayers DESC`,
  },
  {
    id: "player_platform_trend",
    name: "Player platform usage (7 days)",
    description: "Identifies which platforms a given player used in recent matches.",
    nodes: ["Player", "PlayerMatchSession", "PlatformAccount", "Platform"],
    relationships: ["PLAYED_AS", "USING_ACCOUNT", "REGISTERED_ON"],
    cypherExample: `MATCH (p:Player {playerId: $playerId})-[:PLAYED_AS]->(participation:PlayerMatchSession)-[:USING_ACCOUNT]->(acc:PlatformAccount)-[:REGISTERED_ON]->(plat:Platform)
WHERE participation.joinedAt >= datetime() - duration({days: 7})
RETURN plat.name AS platform, count(DISTINCT participation) AS matches
ORDER BY matches DESC`,
  },
  {
    id: "cheater_platform",
    name: "Platforms used by cheaters",
    description: "Crosses bans with platforms leveraged in matches.",
    nodes: ["Player", "Ban", "PlayerMatchSession", "PlatformAccount", "Platform"],
    relationships: ["HAS_BAN", "PLAYED_AS", "USING_ACCOUNT", "REGISTERED_ON"],
    cypherExample: `MATCH (plat:Platform)<-[:REGISTERED_ON]-(acc:PlatformAccount)<-[:USING_ACCOUNT]-(participation:PlayerMatchSession)<-[:PLAYED_AS]-(p:Player)-[:HAS_BAN]->(b:Ban)
WHERE b.status = "active"
RETURN plat.name AS platform, count(DISTINCT p) AS bannedPlayers
ORDER BY bannedPlayers DESC`,
  },
  {
    id: "legit_platform",
    name: "Legit player platforms",
    description: "Highlights platforms where players without flags are active.",
    nodes: ["Player", "PlayerMatchSession", "PlatformAccount", "Platform"],
    relationships: ["PLAYED_AS", "USING_ACCOUNT", "REGISTERED_ON"],
    cypherExample: `MATCH (plat:Platform)<-[:REGISTERED_ON]-(acc:PlatformAccount)<-[:USING_ACCOUNT]-(participation:PlayerMatchSession)<-[:PLAYED_AS]-(p:Player)
WHERE p.status = "active" AND p.suspectScore < $threshold
RETURN plat.name AS platform, count(DISTINCT participation) AS matches
ORDER BY matches DESC`,
  },
  {
    id: "input_variation",
    name: "Input device variation",
    description: "Shows input devices used in the last 7 matches to detect changes.",
    nodes: ["Player", "PlayerMatchSession", "InputDevice"],
    relationships: ["PLAYED_AS", "INPUT_METHOD"],
    cypherExample: `MATCH (p:Player {playerId: $playerId})-[:PLAYED_AS]->(participation:PlayerMatchSession)-[:INPUT_METHOD]->(input:InputDevice)
WHERE participation.joinedAt >= datetime() - duration({days: 7})
RETURN input.type AS inputType, count(*) AS usageCount
ORDER BY usageCount DESC`,
  },
  {
    id: "display_usage",
    name: "Monitor vs TV usage",
    description: "Detects whether the player switched display device in match X.",
    nodes: ["Player", "PlayerMatchSession", "DisplayDevice", "Match"],
    relationships: ["PLAYED_AS", "DISPLAY_TYPE", "IN_MATCH_INSTANCE"],
    cypherExample: `MATCH (p:Player {playerId: $playerId})-[:PLAYED_AS]->(participation:PlayerMatchSession)-[:IN_MATCH_INSTANCE]->(m:Match),
(participation)-[:DISPLAY_TYPE]->(display:DisplayDevice)
WHERE m.matchId = $matchId
RETURN m.matchId, display.type AS displayType, display.refreshRateHz`,
  },
  {
    id: "suspect_players",
    name: "Suspect players ranking",
    description: "Lists players with the highest amount of active suspect signals.",
    nodes: ["Player", "SuspectSignal"],
    relationships: ["HAS_SUSPECT_SIGNAL"],
    cypherExample: `MATCH (p:Player)-[:HAS_SUSPECT_SIGNAL]->(s:SuspectSignal)
WHERE s.status <> "dismissed" AND s.expiresAt >= datetime()
RETURN p.gamertag, p.suspectScore, count(s) AS signals, collect(s.sourceAgent)[0..3] AS sources
ORDER BY signals DESC, p.suspectScore DESC`,
  },
  {
    id: "recent_suspect_players",
    name: "Suspect signals in the last 7 days",
    description: "Shows players that received suspect alerts recently.",
    nodes: ["Player", "SuspectSignal"],
    relationships: ["HAS_SUSPECT_SIGNAL"],
    cypherExample: `MATCH (p:Player)-[:HAS_SUSPECT_SIGNAL]->(s:SuspectSignal)
WHERE s.createdAt >= datetime() - duration({days: 7}) AND s.status = "confirmed"
RETURN p.gamertag, count(s) AS recentSignals, max(s.severity) AS maxSeverity
ORDER BY recentSignals DESC`,
  },
  {
    id: "suspect_context",
    name: "Suspect context explorer",
    description: "Exposes match, event, and agent behind each suspect alert for explainability.",
    nodes: ["Player", "SuspectSignal", "Match", "ActionEvent", "DetectionRule", "RuleEvaluation"],
    relationships: ["HAS_SUSPECT_SIGNAL", "TRIGGERED_IN", "EVIDENCE_EVENT", "TRIGGERED_BY", "EXECUTED_AS", "EMITTED_SIGNAL"],
    cypherExample: `MATCH (p:Player {playerId: $playerId})-[:HAS_SUSPECT_SIGNAL]->(s:SuspectSignal)-[:TRIGGERED_BY]->(rule:DetectionRule)
OPTIONAL MATCH (s)-[:TRIGGERED_IN]->(m:Match)
OPTIONAL MATCH (s)-[:EVIDENCE_EVENT]->(e:ActionEvent)
OPTIONAL MATCH (rule)-[:EXECUTED_AS]->(eval:RuleEvaluation)-[:EMITTED_SIGNAL]->(s)
RETURN s.signalId, rule.name AS ruleName, rule.engine, eval.engineRunId, s.severity, s.reason, m.matchId, e.type, e.metadata
ORDER BY s.createdAt DESC`,
  },
  {
    id: "rule_lineage",
    name: "Rule lineage trace",
    description: "Connects heuristic/GDS rules to evaluations and suspect signals for attribution.",
    nodes: ["Player", "DetectionRule", "RuleEvaluation", "SuspectSignal"],
    relationships: ["HAS_SUSPECT_SIGNAL", "TRIGGERED_BY", "EXECUTED_AS", "EMITTED_SIGNAL"],
    cypherExample: `MATCH (p:Player {playerId: $playerId})-[:HAS_SUSPECT_SIGNAL]->(signal:SuspectSignal)<-[:EMITTED_SIGNAL]-(eval:RuleEvaluation)<-[:EXECUTED_AS]-(rule:DetectionRule)
RETURN rule.name, rule.engine, rule.version, eval.engineRunId, eval.executedAt, signal.signalId, signal.severity
ORDER BY eval.executedAt DESC`,
  },
  {
    id: "suspect_behavior",
    name: "Suspect behavior per match",
    description: "Reports suspect events for specific matches to feed heuristic agents.",
    nodes: ["Player", "Match", "ActionEvent"],
    relationships: ["PARTICIPATED_IN", "HAS_EVENT", "PERFORMED"],
    cypherExample: `MATCH (p:Player)-[:PARTICIPATED_IN]->(m:Match)-[:HAS_EVENT]->(e:ActionEvent)
WHERE m.map = $map AND e.type = "kill" AND e.metadata.accuracy > 0.95
RETURN p.gamertag, m.matchId, e.timestamp, e.metadata
ORDER BY e.timestamp DESC`,
  },
  {
    id: "operator_usage",
    name: "Operator usage per player",
    description: "Shows which operators a player used in the last N matches.",
    nodes: ["Player", "PlayerMatchSession", "Operator", "Match"],
    relationships: ["PLAYED_AS", "USED_OPERATOR", "IN_MATCH_INSTANCE"],
    cypherExample: `MATCH (p:Player {playerId: $playerId})-[:PLAYED_AS]->(ps:PlayerMatchSession)-[:USED_OPERATOR]->(op:Operator)
OPTIONAL MATCH (ps)-[:IN_MATCH_INSTANCE]->(m:Match)
WHERE ps.joinedAt >= datetime() - duration({days: $days})
RETURN op.operatorId AS operatorId, op.faction AS faction, count(ps) AS matches, collect(m.matchId)[0..5] AS sampleMatches
ORDER BY matches DESC`,
  },
  {
    id: "report_ban",
    name: "Report-to-ban pipeline",
    description: "Connects reports and bans to validate Ricochet escalations.",
    nodes: ["Player", "Report", "Ban"],
    relationships: ["REPORTED", "TARGETED", "HAS_BAN"],
    cypherExample: `MATCH (reporter:Player)-[:REPORTED]->(r:Report)-[:TARGETED]->(suspect:Player)-[:HAS_BAN]->(b:Ban)
WHERE b.type <> "shadowban" OR b.status = "active"
RETURN reporter.gamertag, suspect.gamertag, r.reason, b.type, b.issuedAt`,
  },
];
export type GraphPreviewNode = {
  id: string;
  label: string;
  group: "core" | "event" | "infrastructure";
  layer: number;
  order: number;
};

export type GraphPreviewEdge = {
  id: string;
  source: string;
  target: string;
  label: string;
};

export const graphPreviewNodes: GraphPreviewNode[] = [
  { id: "platform", label: "Platform", group: "infrastructure", layer: 0, order: 0 },
  { id: "platformAccount", label: "Account", group: "core", layer: 1, order: 0 },
  { id: "player", label: "Player", group: "core", layer: 2, order: 0 },
  { id: "gameServerRegion", label: "Server", group: "infrastructure", layer: 4, order: 0 },
  { id: "session", label: "Session", group: "event", layer: 1, order: 1 },
  { id: "playerMatchSession", label: "MatchSession", group: "event", layer: 2, order: 1 },
  { id: "match", label: "Match", group: "event", layer: 3, order: 1 },
  { id: "actionEvent", label: "Event", group: "event", layer: 4, order: 1 },
  { id: "city", label: "City", group: "infrastructure", layer: 1, order: 2 },
  { id: "country", label: "Country", group: "infrastructure", layer: 1, order: 3 },
  { id: "deviceProfile", label: "Device", group: "infrastructure", layer: 3, order: 2 },
  { id: "inputDevice", label: "Input", group: "infrastructure", layer: 2, order: 3 },
  { id: "displayDevice", label: "Display", group: "infrastructure", layer: 3, order: 3 },
  { id: "operator", label: "Operator", group: "core", layer: 3, order: 0 },
  { id: "ban", label: "Ban", group: "event", layer: 2, order: 2 },
  { id: "ruleEvaluation", label: "RuleEval", group: "event", layer: 3, order: 3 },
  { id: "detectionRule", label: "Rule", group: "infrastructure", layer: 4, order: 2 },
  { id: "suspectSignal", label: "Suspect", group: "event", layer: 3, order: 4 },
  { id: "report", label: "Report", group: "event", layer: 0, order: 4 },
];

export const graphPreviewEdges: GraphPreviewEdge[] = [
  { id: "player-account", source: "player", target: "platformAccount", label: "CONNECTS_VIA" },
  { id: "account-platform", source: "platformAccount", target: "platform", label: "REGISTERED_ON" },
  { id: "player-platform", source: "player", target: "platform", label: "PLAYS_ON" },
  { id: "player-session", source: "player", target: "session", label: "STARTED_SESSION" },
  { id: "session-city", source: "session", target: "city", label: "PLAYED_FROM" },
  { id: "city-country", source: "city", target: "country", label: "IN_COUNTRY" },
  { id: "country-server", source: "country", target: "gameServerRegion", label: "ROUTED_TO" },
  { id: "player-participation", source: "player", target: "playerMatchSession", label: "PLAYED_AS" },
  { id: "participation-match", source: "playerMatchSession", target: "match", label: "IN_MATCH" },
  { id: "participation-account", source: "playerMatchSession", target: "platformAccount", label: "USING_ACCOUNT" },
  { id: "participation-device", source: "playerMatchSession", target: "deviceProfile", label: "USED_DEVICE" },
  { id: "participation-input", source: "playerMatchSession", target: "inputDevice", label: "INPUT" },
  { id: "participation-display", source: "playerMatchSession", target: "displayDevice", label: "DISPLAY" },
  { id: "participation-operator", source: "playerMatchSession", target: "operator", label: "USED_OPERATOR" },
  { id: "match-server", source: "match", target: "gameServerRegion", label: "HOSTED_IN" },
  { id: "player-match", source: "player", target: "match", label: "PARTICIPATED_IN" },
  { id: "match-event", source: "match", target: "actionEvent", label: "HAS_EVENT" },
  { id: "player-event", source: "player", target: "actionEvent", label: "PERFORMED" },
  { id: "player-ban", source: "player", target: "ban", label: "HAS_BAN" },
  { id: "player-suspectSignal", source: "player", target: "suspectSignal", label: "HAS_SUSPECT_SIGNAL" },
  { id: "suspectSignal-match", source: "suspectSignal", target: "match", label: "TRIGGERED_IN" },
  { id: "report-player", source: "report", target: "player", label: "TARGETED" },
  { id: "rule-signal", source: "suspectSignal", target: "detectionRule", label: "TRIGGERED_BY" },
  { id: "rule-eval", source: "detectionRule", target: "ruleEvaluation", label: "EXECUTED_AS" },
  { id: "eval-signal", source: "ruleEvaluation", target: "suspectSignal", label: "EMITTED_SIGNAL" },
  { id: "eval-player", source: "ruleEvaluation", target: "player", label: "EVALUATED_PLAYER" },
];

export const ontologyDocument = {
  entities: ontologyEntities,
  relationships: ontologyRelationships,
  templates: ontologyTemplates,
};
