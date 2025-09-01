import { GDSWorkerService } from './gds.worker';
import { Module } from '@nestjs/common';

@Module({
    providers: [GDSWorkerService]
})
export class GDSModule {}
