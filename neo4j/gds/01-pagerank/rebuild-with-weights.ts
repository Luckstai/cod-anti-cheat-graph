import neo4j, { Driver } from 'neo4j-driver';
import * as dotenv from 'dotenv';
import { CONFIG } from '../../../shared/config';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

async function clearAndRebuild() {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🧹 Limpando dados existentes...');
        console.log(
            `📊 Configuração: ${CONFIG.totalPlayers} players, ${CONFIG.totalMatches} matches`
        );

        // Limpar projeções
        await driver.session().run('CALL gds.graph.drop("influenceGraph")');
        await driver.session().run('CALL gds.graph.drop("playerGraph")');

        // Limpar relacionamentos
        await driver.session().run('MATCH ()-[r:PLAYED_IN]-() DELETE r');
        await driver
            .session()
            .run('MATCH ()-[r:PLAYER_RELATIONSHIP]-() DELETE r');
        await driver.session().run('MATCH ()-[r:REPORTED]-() DELETE r');

        console.log('✅ Dados limpos');

        console.log('🔄 Recriando dados com pesos...');

        // Executar seed com novos pesos
        const { exec } = require('child_process');
        exec('npm run seed:neo4j', (error: any, stdout: any, stderr: any) => {
            if (error) {
                console.error('❌ Erro ao executar seed:', error);
                return;
            }
            console.log('✅ Seed executado com sucesso');
            console.log('🚀 Agora execute: npm run gds:influence-projection');
            console.log('🎯 Depois execute: npm run gds:influence-algorithm');
        });
    } catch (error) {
        console.error('💥 Erro:', error);
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    clearAndRebuild();
}

export { clearAndRebuild };
