import { HeuristicCron } from './heuristic.cron';
import { Module } from '@nestjs/common';

@Module({
    providers: [HeuristicCron]
})
export class HeuristicModule {}
