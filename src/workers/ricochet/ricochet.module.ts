import { RicochetWorkerService } from './ricochet.worker';
import { Module } from '@nestjs/common';

@Module({
    providers: [RicochetWorkerService]
})
export class RicochetModule {}
