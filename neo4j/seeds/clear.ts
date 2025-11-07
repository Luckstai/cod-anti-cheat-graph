// import { driver } from './neo4jClient';

// async function dropAllGdsGraphs() {
//     const session = driver.session();
//     try {
//         console.log('🧹 GDS: verificando named graphs para drop...');
//         // Lista todos os graphs nomeados do GDS na base atual
//         const list = await session.run(`
//       CALL gds.graph.list()
//       YIELD graphName
//       RETURN graphName
//     `);

//         const names = list.records.map(r => r.get('graphName')) as string[];

//         if (!names.length) {
//             console.log('   - Nenhuma projeção GDS encontrada.');
//             return;
//         }

//         console.log(
//             `   - Encontrados ${names.length} graphs: ${names.join(', ')}`
//         );

//         // Drop um a um (mais simples/robusto do que UNWIND com sub-queries)
//         for (const name of names) {
//             try {
//                 const res = await session.run(
//                     `CALL gds.graph.drop($name) YIELD graphName RETURN graphName`,
//                     { name }
//                 );
//                 const dropped = res.records[0]?.get('graphName');
//                 console.log(`   - Dropped: ${dropped}`);
//             } catch (e: any) {
//                 console.warn(
//                     `   ! Falha ao dropar '${name}': ${e?.message || e}`
//                 );
//             }
//         }
//     } catch (e: any) {
//         // Se GDS não estiver instalado: ProcedureNotFound
//         if (
//             e?.code === 'Neo.ClientError.Procedure.ProcedureNotFound' ||
//             /Unknown procedure|There is no procedure/.test(String(e?.message))
//         ) {
//             console.log(
//                 '   - GDS não disponível; ignorando drop de projeções.'
//             );
//         } else {
//             throw e;
//         }
//     } finally {
//         await session.close();
//     }
// }

// async function clearNeo4jDatabase() {
//     const session = driver.session();

//     try {
//         console.log('🧹 Iniciando limpeza da base Neo4j...');

//         // 1) Drop de todas as projeções GDS (na memória do plugin)
//         await dropAllGdsGraphs();

//         // 2) Contagens antes de limpar
//         const countResult = await session.run(`
//       MATCH (n) RETURN count(n) as nodeCount
//     `);
//         const nodeCount = countResult.records[0].get('nodeCount').toNumber();

//         const relCountResult = await session.run(`
//       MATCH ()-[r]->() RETURN count(r) as relCount
//     `);
//         const relCount = relCountResult.records[0].get('relCount').toNumber();

//         console.log('📊 Antes da limpeza:');
//         console.log(`   - Nós: ${nodeCount}`);
//         console.log(`   - Relacionamentos: ${relCount}`);

//         // 3) Remover relacionamentos em lotes
//         console.log('🗑️ Removendo relacionamentos...');
//         let deletedRels = 0;
//         const batchSize = 10000;

//         while (deletedRels < relCount) {
//             const deleteResult = await session.run(`
//         MATCH ()-[r]->()
//         WITH r LIMIT ${batchSize}
//         DELETE r
//         RETURN count(r) as deleted
//       `);

//             const deleted = deleteResult.records[0].get('deleted').toNumber();
//             deletedRels += deleted;
//             console.log(
//                 `   - Removidos ${deletedRels}/${relCount} relacionamentos`
//             );

//             if (deleted === 0) break;
//         }

//         // 4) Remover nós em lotes
//         console.log('🗑️ Removendo nós...');
//         let deletedNodes = 0;

//         while (deletedNodes < nodeCount) {
//             const deleteResult = await session.run(`
//         MATCH (n)
//         WITH n LIMIT ${batchSize}
//         DELETE n
//         RETURN count(n) as deleted
//       `);

//             const deleted = deleteResult.records[0].get('deleted').toNumber();
//             deletedNodes += deleted;
//             console.log(`   - Removidos ${deletedNodes}/${nodeCount} nós`);

//             if (deleted === 0) break;
//         }

//         // 5) Verificação final
//         const finalCountResult = await session.run(`
//       MATCH (n) RETURN count(n) as nodeCount
//     `);
//         const finalNodeCount = finalCountResult.records[0]
//             .get('nodeCount')
//             .toNumber();

//         const finalRelCountResult = await session.run(`
//       MATCH ()-[r]->() RETURN count(r) as relCount
//     `);
//         const finalRelCount = finalRelCountResult.records[0]
//             .get('relCount')
//             .toNumber();

//         console.log('✅ Limpeza concluída!');
//         console.log('📊 Após a limpeza:');
//         console.log(`   - Nós: ${finalNodeCount}`);
//         console.log(`   - Relacionamentos: ${finalRelCount}`);
//     } catch (error) {
//         console.error('❌ Erro ao limpar base Neo4j:', error);
//         throw error;
//     } finally {
//         await session.close();
//     }
// }

// async function main() {
//     try {
//         await clearNeo4jDatabase();
//         console.log('✅ Limpeza da base Neo4j concluída com sucesso!');
//         process.exit(0);
//     } catch (error) {
//         console.error('❌ Erro na limpeza:', error);
//         process.exit(1);
//     } finally {
//         await driver.close();
//     }
// }

// if (require.main === module) {
//     main();
// }

import { driver } from './neo4jClient';
import { Session } from 'neo4j-driver';

/**
 * Configura credenciais GDS no Neo4j Aura, se aplicável.
 * Compatível com Serverless e Plugin.
 */
async function setAuraCredentials(session: Session) {
    const isAura = process.env.NEO4J_URI?.includes('databases.neo4j.io');
    if (!isAura) return;

    console.log('🔐 Tentando setar credenciais do GDS para Aura...');
    console.log(
        process.env.NEO4J_CLIENT_ID,
        process.env.NEO4J_CLIENT_SECRET?.slice(0, 8) + '...',
        process.env.NEO4J_CLIENT_NAME
    );

    try {
        const result = await session.run(
            `
            CALL gds.aura.api.credentials($clientId, $clientSecret, $clientName)
            YIELD clientName
            RETURN clientName
            `,
            {
                clientId: process.env.NEO4J_CLIENT_ID,
                clientSecret: process.env.NEO4J_CLIENT_SECRET,
                clientName: process.env.NEO4J_CLIENT_NAME
            }
        );

        const clientName = result.records[0]?.get('clientName');
        console.log(
            `✅ Credenciais GDS aplicadas com sucesso para '${clientName}'.`
        );
    } catch (e: any) {
        const message = String(e.message || '');
        if (
            /no procedure/i.test(message) ||
            /Unknown procedure/i.test(message)
        ) {
            console.log(
                '⚠️ Instância sem suporte a AuraAPI (modo Plugin detectado).'
            );
        } else if (
            /Authentication without AuraAPI credentials/i.test(message)
        ) {
            console.error(
                '❌ Erro: a instância requer AuraAPI credentials, mas não foram aceitas.'
            );
            console.error(
                '   ➤ Verifique se o modo "Graph Analytics" está realmente em Serverless.'
            );
            throw e;
        } else {
            console.error('❌ Falha ao setar credenciais GDS:', message);
            throw e;
        }
    }
}

/**
 * Dropa todos os graphs existentes do GDS.
 */
async function dropAllGdsGraphs() {
    const session = driver.session();

    try {
        await setAuraCredentials(session);

        console.log('🧹 Verificando e dropando graphs do GDS...');
        const result = await session.run(`
            CALL gds.graph.list()
            YIELD graphName
            RETURN graphName
        `);

        const names = result.records.map(r => r.get('graphName')) as string[];

        if (!names.length) {
            console.log('✅ Nenhum graph encontrado.');
            return;
        }

        console.log(
            `🔎 Encontrados ${names.length} graphs: ${names.join(', ')}`
        );

        for (const name of names) {
            try {
                const res = await session.run(
                    `CALL gds.graph.drop($name) YIELD graphName RETURN graphName`,
                    { name }
                );
                const dropped = res.records[0]?.get('graphName');
                console.log(`   - Dropped: ${dropped}`);
            } catch (e: any) {
                console.warn(`   ⚠️ Falha ao dropar '${name}': ${e.message}`);
            }
        }

        console.log('✅ Todos os graphs GDS foram processados.');
    } catch (e: any) {
        console.error('❌ Erro ao dropar graphs GDS:', e.message);
    } finally {
        await session.close();
    }
}

/**
 * Executa o processo principal.
 */
dropAllGdsGraphs()
    .then(() => {
        console.log('✅ Fim do clear.');
    })
    .catch(err => {
        console.error('❌ Erro inesperado:', err.message);
    })
    .finally(() => {
        driver.close();
    });
