import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class RicochetWorkerService {
    private readonly logger = new Logger(RicochetWorkerService.name);

    @Cron(CronExpression.EVERY_MINUTE, {
        name: 'ricochet-tick',
        timeZone: 'America/Sao_Paulo'
    })
    handleCron() {
        this.logger.log('RicochetWorker tick — só testando o cron ✅');
    }
}
