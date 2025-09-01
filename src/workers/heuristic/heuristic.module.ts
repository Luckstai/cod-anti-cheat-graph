import { HeuristicWorkerService } from './heuristic.worker';
import { Module } from '@nestjs/common';

@Module({
    providers: [HeuristicWorkerService]
})
export class HeuristicModule {}
