import {
    Controller,
    Post,
    Body,
    HttpException,
    HttpStatus
} from '@nestjs/common';
import { BackofficeService } from './backoffice.service';

export class ShadowbanPlayerDto {
    username: string;
    reason?: string;
    durationDays?: number;
}

export class BanPlayerDto {
    username: string;
    reason?: string;
    durationDays?: number;
}

@Controller('backoffice')
export class BackofficeController {
    constructor(private readonly backofficeService: BackofficeService) {}

    @Post('shadowban')
    async shadowbanPlayer(@Body() shadowbanDto: ShadowbanPlayerDto) {
        try {
            const result = await this.backofficeService.shadowbanPlayer(
                shadowbanDto.username,
                shadowbanDto.reason,
                shadowbanDto.durationDays
            );
            return {
                success: true,
                message: `Player ${shadowbanDto.username} foi shadowbanido com sucesso`,
                data: result
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: `Erro ao aplicar shadowban no player ${shadowbanDto.username}: ${error.message}`
                },
                HttpStatus.BAD_REQUEST
            );
        }
    }

    @Post('ban')
    async banPlayer(@Body() banDto: BanPlayerDto) {
        try {
            const result = await this.backofficeService.banPlayer(
                banDto.username,
                banDto.reason,
                banDto.durationDays
            );
            return {
                success: true,
                message: `Player ${banDto.username} foi banido com sucesso`,
                data: result
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: `Erro ao aplicar ban no player ${banDto.username}: ${error.message}`
                },
                HttpStatus.BAD_REQUEST
            );
        }
    }

    @Post('check-ban')
    async checkPlayerBanStatus(@Body() body: { username: string }) {
        try {
            const result = await this.backofficeService.checkPlayerBanStatus(
                body.username
            );
            return {
                success: true,
                message: `Status de ban verificado para ${body.username}`,
                data: result
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: `Erro ao verificar status de ban do player ${body.username}: ${error.message}`
                },
                HttpStatus.BAD_REQUEST
            );
        }
    }

    @Post('debug-player')
    async debugPlayer(@Body() body: { username: string }) {
        try {
            const result = await this.backofficeService.debugPlayer(
                body.username
            );
            return {
                success: true,
                message: `Debug completo para ${body.username}`,
                data: result
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: `Erro ao fazer debug do player ${body.username}: ${error.message}`
                },
                HttpStatus.BAD_REQUEST
            );
        }
    }
}
