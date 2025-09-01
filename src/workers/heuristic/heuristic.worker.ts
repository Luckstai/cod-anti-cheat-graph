import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class HeuristicWorkerService {
    private readonly logger = new Logger(HeuristicWorkerService.name);

    @Cron(CronExpression.EVERY_MINUTE, {
        name: 'heuristic-tick',
        timeZone: 'America/Sao_Paulo'
    })
    handleCron() {
        this.logger.log('HeuristicWorker tick — só testando o cron ✅');
    }
}
