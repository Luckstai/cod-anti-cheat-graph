import { Module } from '@nestjs/common';
import { Neo4jModule } from '../neo4j/neo4j.module';
import { BackofficeController } from './backoffice.controller';
import { BackofficeService } from './backoffice.service';

@Module({
    imports: [Neo4jModule],
    controllers: [BackofficeController],
    providers: [BackofficeService],
    exports: [BackofficeService]
})
export class BackofficeModule {}
