export const dashboardMetrics = {
    activeSuspects: 1247,
    totalBans: 389,
    locationVariation: 23.5,
    topPlatform: 'PC'
};

export const suspectsTimeline = [
    { date: '2025-01-01', count: 980 },
    { date: '2025-01-02', count: 1020 },
    { date: '2025-01-03', count: 1100 },
    { date: '2025-01-04', count: 1050 },
    { date: '2025-01-05', count: 1150 },
    { date: '2025-01-06', count: 1200 },
    { date: '2025-01-07', count: 1180 },
    { date: '2025-01-08', count: 1220 },
    { date: '2025-01-09', count: 1190 },
    { date: '2025-01-10', count: 1240 },
    { date: '2025-01-11', count: 1210 },
    { date: '2025-01-12', count: 1260 },
    { date: '2025-01-13', count: 1230 },
    { date: '2025-01-14', count: 1247 }
];

export const regionHeatmap = [
    { region: 'NA-East', intensity: 85 },
    { region: 'NA-West', intensity: 72 },
    { region: 'EU-Central', intensity: 93 },
    { region: 'EU-North', intensity: 65 },
    { region: 'Asia-Pacific', intensity: 78 },
    { region: 'SA-Brazil', intensity: 58 }
];

export const topQueries = [
    {
        id: 1,
        name: 'Detect Wallhack Pattern',
        executions: 1247,
        avgTime: '125ms'
    },
    { id: 2, name: 'Find Aimbotters', executions: 982, avgTime: '98ms' },
    {
        id: 3,
        name: 'Team Coordination Analysis',
        executions: 756,
        avgTime: '210ms'
    },
    {
        id: 4,
        name: 'Multi-Account Detection',
        executions: 634,
        avgTime: '156ms'
    },
    { id: 5, name: 'Location Hopping', executions: 521, avgTime: '89ms' }
];

export const savedQueries = [
    {
        id: 1,
        name: 'Detect Wallhack Pattern',
        description: 'Identifica jogadores com visão através de paredes',
        tags: ['detection', 'wallhack'],
        lastRun: '2025-01-14 10:30',
        cypher: `MATCH (p:Player)-[k:KILLED]->(v:Player)
  WHERE k.throughWall = true AND k.distance > 50
  RETURN p.name, count(k) as wallhackKills
  ORDER BY wallhackKills DESC LIMIT 10`
    },
    {
        id: 2,
        name: 'Find Aimbotters',
        description: 'Detecta padrões de aimbot baseado em precisão',
        tags: ['detection', 'aimbot'],
        lastRun: '2025-01-14 09:15',
        cypher: `MATCH (p:Player)-[k:KILLED]->(v:Player)
  WHERE k.headshot = true
  WITH p, count(k) as hsCount, count(*) as totalKills
  WHERE toFloat(hsCount) / totalKills > 0.85
  RETURN p.name, hsCount, totalKills`
    },
    {
        id: 3,
        name: 'Multi-Account Detection',
        description: 'Identifica jogadores com múltiplas contas',
        tags: ['investigation', 'multi-account'],
        lastRun: '2025-01-13 16:45',
        cypher: `MATCH (p1:Player)-[:SAME_DEVICE]->(d:Device)<-[:SAME_DEVICE]-(p2:Player)
  WHERE p1.id <> p2.id
  RETURN p1.name, p2.name, d.fingerprint`
    }
];

export const entities = {
    players: [
        {
            id: 'P001',
            name: 'ShadowSniper',
            status: 'active',
            suspicion: 'high',
            bans: 0,
            platform: 'PC',
            region: 'NA-East',
            lastSeen: '2025-01-14 11:23'
        },
        {
            id: 'P002',
            name: 'QuickShot99',
            status: 'banned',
            suspicion: 'critical',
            bans: 2,
            platform: 'PlayStation',
            region: 'EU-Central',
            lastSeen: '2025-01-13 20:15'
        },
        {
            id: 'P003',
            name: 'ProGamer',
            status: 'active',
            suspicion: 'medium',
            bans: 0,
            platform: 'Xbox',
            region: 'NA-West',
            lastSeen: '2025-01-14 10:50'
        }
    ],
    teams: [
        {
            id: 'T001',
            name: 'Elite Squad',
            members: 5,
            suspicion: 'low',
            wins: 234
        },
        {
            id: 'T002',
            name: 'Ghost Ops',
            members: 6,
            suspicion: 'high',
            wins: 456
        }
    ]
};

export const simulationEvents = [
    {
        timestamp: '11:23:45',
        player: 'ShadowSniper',
        action: 'Headshot through wall',
        type: 'suspicious'
    },
    {
        timestamp: '11:23:42',
        player: 'QuickShot99',
        action: 'Aim snap detected',
        type: 'suspicious'
    },
    {
        timestamp: '11:23:40',
        player: 'ProGamer',
        action: 'Normal elimination',
        type: 'normal'
    },
    {
        timestamp: '11:23:38',
        player: 'NoobKiller',
        action: 'Multiple rapid kills',
        type: 'suspicious'
    },
    {
        timestamp: '11:23:35',
        player: 'CasualPlayer',
        action: 'Movement pattern normal',
        type: 'normal'
    }
];

export const agentProfiles = [
    {
        id: 'heuristic',
        name: 'Heuristic Sentinel',
        description: 'Applies deterministic rules (movement, accuracy, VPN) to flag suspects.',
        type: 'rule-based',
        status: 'idle',
        coverage: 'Real-time + Historical',
        lastRun: '2025-01-14 10:45',
        nextRun: '2025-01-14 12:00',
        avgDuration: '2m 18s'
    },
    {
        id: 'gds',
        name: 'GDS Threat Mapper',
        description: 'Runs Neo4j GDS pipelines (GraphSAGE + anomaly) to rank risk clusters.',
        type: 'graph-data-science',
        status: 'running',
        coverage: 'Historical snapshots',
        lastRun: '2025-01-14 09:30',
        nextRun: 'running now',
        avgDuration: '6m 05s'
    },
    {
        id: 'ricochet',
        name: 'Ricochet Enforcer',
        description: 'Applies ban/shadowban policies and escalates shadowbans when needed.',
        type: 'ricochet',
        status: 'scheduled',
        coverage: 'Real-time',
        lastRun: '2025-01-14 08:10',
        nextRun: '2025-01-14 11:30',
        avgDuration: '45s'
    }
];

export const agentRuns = [
    {
        id: 'run-201',
        agentId: 'heuristic',
        agentName: 'Heuristic Sentinel',
        startedAt: '2025-01-14 10:45',
        duration: '00:02:21',
        findings: '24 players flagged',
        mode: 'manual'
    },
    {
        id: 'run-198',
        agentId: 'gds',
        agentName: 'GDS Threat Mapper',
        startedAt: '2025-01-14 09:30',
        duration: '00:06:12',
        findings: '3 clusters escalated',
        mode: 'scheduled'
    },
    {
        id: 'run-190',
        agentId: 'ricochet',
        agentName: 'Ricochet Enforcer',
        startedAt: '2025-01-14 08:10',
        duration: '00:00:52',
        findings: '5 bans + 12 shadowbans',
        mode: 'scheduled'
    }
];

export const agentCronJobs = [
    {
        id: 'cron-1',
        agentId: 'heuristic',
        cadence: 'Every 30 min',
        timezone: 'UTC-3',
        window: 'last 45 min',
        status: 'active'
    },
    {
        id: 'cron-2',
        agentId: 'gds',
        cadence: 'Daily 03:00 UTC',
        timezone: 'UTC',
        window: 'last 24h',
        status: 'active'
    },
    {
        id: 'cron-3',
        agentId: 'ricochet',
        cadence: 'Every 15 min',
        timezone: 'UTC',
        window: 'real-time',
        status: 'paused'
    }
];

export const agentChatHistory = [
    {
        id: 'msg-1',
        agentId: 'heuristic',
        sender: 'agent',
        content: 'Latest run flagged 24 players. 70% for abnormal accuracy, 30% for VPN hopping.',
        timestamp: '2025-01-14 10:47'
    },
    {
        id: 'msg-2',
        agentId: 'user',
        sender: 'user',
        content: 'Do we have overlap between heuristic flags and Ricochet bans?',
        timestamp: '2025-01-14 10:48'
    },
    {
        id: 'msg-3',
        agentId: 'gds',
        sender: 'agent',
        content: 'Cluster #44 has 12 heuristic overlaps and should be reviewed for escalation.',
        timestamp: '2025-01-14 10:50'
    }
];

export const logEntries = [
    {
        timestamp: '2025-01-14 11:20:15',
        level: 'info',
        message: 'Seed generation completed: 50000 nodes, 125000 relationships'
    },
    {
        timestamp: '2025-01-14 11:15:30',
        level: 'warning',
        message: 'High memory usage detected: 8.2GB / 16GB'
    },
    {
        timestamp: '2025-01-14 11:10:45',
        level: 'info',
        message: 'Real-time simulation started: intensity=high'
    },
    {
        timestamp: '2025-01-14 11:05:20',
        level: 'error',
        message: 'Neo4j connection timeout - retrying...'
    },
    {
        timestamp: '2025-01-14 11:00:00',
        level: 'info',
        message: 'System initialized successfully'
    }
];
