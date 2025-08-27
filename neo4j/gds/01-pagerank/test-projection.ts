import neo4j, { Driver, Session, Record } from 'neo4j-driver';
import * as dotenv from 'dotenv';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

interface QueryResult {
    records: Record[];
    summary: any;
}

async function runQuery(
    driver: Driver,
    query: string,
    description: string
): Promise<QueryResult> {
    const session: Session = driver.session();
    try {
        console.log(`\n🔍 ${description}`);
        const result: QueryResult = await session.run(query);

        if (result.records.length > 0) {
            console.log('✅ Resultado:');
            result.records.forEach((record: Record, index: number) => {
                const keys: PropertyKey[] = record.keys;
                const values: any[] = keys.map(key => {
                    const value = record.get(key);
                    return typeof value === 'object'
                        ? JSON.stringify(value)
                        : value;
                });
                console.log(
                    `  ${index + 1}. ${keys.join(' | ')}: ${values.join(' | ')}`
                );
            });
        } else {
            console.log('✅ Query executada com sucesso');
        }

        return result;
    } catch (error) {
        console.error(
            `❌ Erro: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
        );
        throw error;
    } finally {
        await session.close();
    }
}

async function testProjections(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🧪 Testando Projeções do PageRank...');

        // Testar projeção player-graph
        console.log('\n📊 Testando player-graph...');

        const playerGraphQuery = `
    CALL gds.graph.project(
      'playerGraph',
      ['Player', 'Match'],
      {
        PLAYED_IN: {
          orientation: 'UNDIRECTED',
          properties: ['kills', 'deaths', 'scorePerMinute']
        },
        REPORTED: {
          orientation: 'NATURAL',
          properties: ['timestamp', 'reason']
        }
      }
    )
    `;

        await runQuery(
            driver,
            playerGraphQuery,
            'Criando projeção playerGraph'
        );

        // Testar projeção influence-graph
        console.log('\n📊 Testando influence-graph...');

        const influenceGraphQuery = `
    CALL gds.graph.project(
      'influenceGraph',
      ['Player'],
      {
        PLAYED_IN: {
          orientation: 'UNDIRECTED',
          properties: ['kills', 'deaths', 'scorePerMinute']
        },
        REPORTED: {
          orientation: 'NATURAL',
          properties: ['timestamp']
        },
        PLAYER_RELATIONSHIP: {
          orientation: 'UNDIRECTED',
          properties: ['type', 'strength']
        }
      }
    )
    `;

        await runQuery(
            driver,
            influenceGraphQuery,
            'Criando projeção influenceGraph'
        );

        // Verificar projeções criadas
        await runQuery(
            driver,
            `CALL gds.graph.list() YIELD graphName, nodeCount, relationshipCount RETURN graphName, nodeCount, relationshipCount`,
            'Verificando projeções criadas'
        );

        console.log('\n🎉 Teste de projeções concluído com sucesso!');
    } catch (error) {
        console.error(
            '💥 Erro durante teste:',
            error instanceof Error ? error.message : 'Erro desconhecido'
        );
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    testProjections();
}

export { testProjections };
