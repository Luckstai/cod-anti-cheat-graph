import neo4j, { Driver, Session, Record } from 'neo4j-driver';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Carregar variáveis de ambiente
dotenv.config();

// Configuração da conexão
const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

// Interface para resultados
interface QueryResult {
    records: Record[];
    summary: any;
}

// Função para executar queries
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

// Função para ler arquivo Cypher
function readCypherFile(filename: string): string {
    const filePath: string = path.join(__dirname, filename);
    return fs.readFileSync(filePath, 'utf8');
}

// Função principal
async function runPageRank(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🚀 Iniciando execução do PageRank...');
        console.log(`📡 Conectando ao Neo4j: ${uri}`);

        // Testar conexão
        await runQuery(
            driver,
            'RETURN "Conexão OK" as status',
            'Testando conexão'
        );

        // 1. Criar projeções
        const projectionQuery: string = readCypherFile('projection.cypher');
        await runQuery(driver, projectionQuery, 'Criando projeções do grafo');

        // 2. Executar PageRank
        const algorithmQuery: string = readCypherFile('algorithm.cypher');
        await runQuery(driver, algorithmQuery, 'Executando algoritmo PageRank');

        // 3. Executar queries de análise
        const queriesContent: string = readCypherFile('queries.cypher');
        const queries: string[] = queriesContent
            .split('--')
            .filter(q => q.trim());

        for (let i = 0; i < Math.min(queries.length, 3); i++) {
            // Executar apenas as 3 primeiras queries
            const query: string = queries[i].trim();
            if (query) {
                await runQuery(
                    driver,
                    query,
                    `Executando query de análise ${i + 1}`
                );
            }
        }

        console.log('\n🎉 PageRank executado com sucesso!');
        console.log(
            '💡 Para ver mais resultados, acesse o Neo4j Browser em: http://localhost:7474'
        );
    } catch (error) {
        console.error(
            '💥 Erro durante execução:',
            error instanceof Error ? error.message : 'Erro desconhecido'
        );
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    runPageRank();
}

export { runPageRank };
