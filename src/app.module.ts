import { HeuristicModule } from './workers/heuristic/heuristic.module';
import { RicochetModule } from './workers/ricochet/ricochet.module';
import { GDSModule } from './workers/gds/gds.module';
import { BackofficeModule } from './backoffice/backoffice.module';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { Module } from '@nestjs/common';

@Module({
    imports: [
        ScheduleModule.forRoot(),
        HeuristicModule,
        GDSModule,
        RicochetModule,
        BackofficeModule
    ],
    controllers: [AppController],
    providers: [AppService]
})
export class AppModule {}
