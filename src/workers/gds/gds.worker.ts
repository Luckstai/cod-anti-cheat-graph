import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class GDSWorkerService {
    private readonly logger = new Logger(GDSWorkerService.name);

    @Cron(CronExpression.EVERY_MINUTE, {
        name: 'gds-tick',
        timeZone: 'America/Sao_Paulo'
    })
    handleCron() {
        this.logger.log('GDSWorker tick — só testando o cron ✅');
    }
}
