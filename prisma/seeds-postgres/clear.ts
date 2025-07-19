// prisma/seeds-postgres/clear.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clearDatabase() {
    console.log('🗑️  Limpando todas as tabelas do PostgreSQL...');

    try {
        // Desabilitar verificação de chaves estrangeiras temporariamente
        await prisma.$executeRaw`SET session_replication_role = replica;`;

        // Lista de todas as tabelas do schema public (baseado no schema.prisma)
        const tables = [
            'Player',
            'PlayerGlobalStats',
            'PlayerGameModeStats',
            'Session',
            'Hardware',
            'SoftwareVersion',
            'Platform',
            'Region',
            'Location',
            'Operator',
            'Weapon',
            'Perk',
            'PerkPackage',
            'Loadout',
            'Vehicle',
            'MapVehicle',
            'Purchase',
            'Inventory',
            'Map',
            'GameMode',
            'TeamSizeOption',
            'GameModeTeamSize',
            'Match',
            'MatchStats',
            'MatchEvent',
            'PlayerMatchStats',
            'Matchmaking',
            'MatchmakingPlayer',
            'Contract',
            'MapContract',
            'BuyStation',
            'MapBuyStation',
            'LootBoxType',
            'LootBoxContent',
            'MapLootBox',
            'LootBoxEvent',
            'Report',
            'Ban'
        ];

        // Limpar cada tabela
        for (const table of tables) {
            try {
                await prisma.$executeRawUnsafe(
                    `TRUNCATE TABLE "${table}" CASCADE;`
                );
                console.log(`✅ Tabela ${table} limpa`);
            } catch (error) {
                console.log(`⚠️  Erro ao limpar tabela ${table}:`, error);
            }
        }

        // Reabilitar verificação de chaves estrangeiras
        await prisma.$executeRaw`SET session_replication_role = DEFAULT;`;

        console.log('✅ Todas as tabelas foram limpas com sucesso!');
    } catch (error) {
        console.error('❌ Erro ao limpar o banco de dados:', error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    clearDatabase()
        .then(() => {
            console.log('🎉 Limpeza concluída!');
            process.exit(0);
        })
        .catch(error => {
            console.error('💥 Erro na limpeza:', error);
            process.exit(1);
        });
}

export { clearDatabase };
