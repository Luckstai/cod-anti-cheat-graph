import { Module } from '@nestjs/common';
import { GDSCron } from './gds.cron';

@Module({
    providers: [GDSCron]
})
export class GDSModule {}
