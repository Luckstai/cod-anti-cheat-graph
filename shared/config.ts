import * as dotenv from 'dotenv';

dotenv.config();

// Configurações para desenvolvimento (quantidades menores)
const DEV_CONFIG = {
    // Volume reduzido para desenvolvimento rápido
    totalPlayers: 100,
    totalMatches: 50,
    timeSpanDays: 7,

    // Distribuição de players
    playerDistribution: {
        common: 85, // 85 players
        pro: 10, // 10 players
        bot: 5 // 5 players
    },

    // Padrões de comportamento
    behaviorPatterns: {
        highPerformers: { percentage: 2, count: 2 },
        inconsistent: { percentage: 3, count: 3 },
        subtle: { percentage: 5, count: 5 },
        temporal: { percentage: 2, count: 2 }
    },

    // Configurações de matches
    matches: {
        playersPerMatch: { min: 20, max: 50 },
        durationMinutes: { min: 15, max: 25 },
        matchesPerDay: { min: 5, max: 10 }
    },

    // Configurações de relacionamentos
    relationships: {
        sessionsPerPlayer: { min: 2, max: 8 },
        matchesPerPlayer: { min: 5, max: 20 },
        reportsPerMatch: { min: 0, max: 3 }
    }
};

// Configurações para produção (quantidades maiores)
const PROD_CONFIG = {
    // Volume completo para produção
    totalPlayers: 2000,
    totalMatches: 500,
    timeSpanDays: 30,

    // Distribuição de players
    playerDistribution: {
        common: 85, // 1700 players
        pro: 10, // 200 players
        bot: 5 // 100 players
    },

    // Padrões de comportamento
    behaviorPatterns: {
        highPerformers: { percentage: 2, count: 40 },
        inconsistent: { percentage: 3, count: 60 },
        subtle: { percentage: 5, count: 100 },
        temporal: { percentage: 2, count: 40 }
    },

    // Configurações de matches
    matches: {
        playersPerMatch: { min: 50, max: 150 },
        durationMinutes: { min: 15, max: 30 },
        matchesPerDay: { min: 10, max: 25 }
    },

    // Configurações de relacionamentos
    relationships: {
        sessionsPerPlayer: { min: 5, max: 20 },
        matchesPerPlayer: { min: 10, max: 50 },
        reportsPerMatch: { min: 0, max: 8 }
    }
};

// Determinar qual configuração usar
const isProduction = process.env.NODE_ENV === 'production';

export const CONFIG = isProduction ? PROD_CONFIG : DEV_CONFIG;

// Configurações específicas para GDS
export const GDS_CONFIG = {
    // Configurações de projeção
    projection: {
        maxMemory: process.env.GDS_MAX_MEMORY || '2G',
        estimationRestricted:
            process.env.GDS_ESTIMATION_RESTRICTED === 'true' || true
    },

    // Configurações de algoritmo PageRank
    pagerank: {
        maxIterations: parseInt(process.env.PAGERANK_MAX_ITERATIONS || '20'),
        dampingFactor: parseFloat(
            process.env.PAGERANK_DAMPING_FACTOR || '0.85'
        ),
        writeProperty:
            process.env.PAGERANK_WRITE_PROPERTY || 'influencePagerank',
        relationshipWeightProperty:
            process.env.PAGERANK_WEIGHT_PROPERTY || 'strength'
    }
};

// Log da configuração atual
console.log(
    `🔧 Usando configuração: ${isProduction ? 'PRODUÇÃO' : 'DESENVOLVIMENTO'}`
);
console.log(
    `📊 Players: ${CONFIG.totalPlayers}, Matches: ${CONFIG.totalMatches}`
);
