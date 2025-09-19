import { Global, Module, OnModuleDestroy } from '@nestjs/common';
import neo4j, { Driver } from 'neo4j-driver';
import { Neo4jService } from './neo4j.service';

export const NEO4J_DRIVER = 'NEO4J_DRIVER';

@Global()
@Module({
    providers: [
        {
            provide: NEO4J_DRIVER,
            useFactory: (): Driver => {
                const uri = process.env.NEO4J_URI ?? 'bolt://localhost:7687';
                const user =
                    process.env.NEO4J_USER ??
                    process.env.NEO4J_USERNAME ??
                    'neo4j';
                const pass = process.env.NEO4J_PASSWORD ?? 'password';
                const driver = neo4j.driver(uri, neo4j.auth.basic(user, pass));
                return driver;
            }
        },
        Neo4jService
    ],
    exports: [Neo4jService, NEO4J_DRIVER]
})
export class Neo4jModule implements OnModuleDestroy {
    constructor(private readonly neo4j: Neo4jService) {}
    async onModuleDestroy() {
        await this.neo4j.close();
    }
}
