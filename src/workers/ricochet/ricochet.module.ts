import { RicochetCron } from './ricochet.cron';
import { Module } from '@nestjs/common';

@Module({
    providers: [RicochetCron]
})
export class RicochetModule {}
