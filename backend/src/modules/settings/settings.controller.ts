import { BadRequestException, Body, Controller, Get, Patch } from '@nestjs/common';
import { IsIn, IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { PrismaService } from '../../shared/database/prisma.service';

const DEFAULTS = { id: 1, assessmentIntervalDays: 90, themeColor: '#580b1e', themeMode: 'light' };

export class UpdateSettingsDto {
  @IsOptional() @IsInt() @Min(1) @Max(3650)
  declare assessmentIntervalDays?: number;
  @IsOptional() @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Cor inválida. Use o formato #rrggbb.' })
  declare themeColor?: string;
  @IsOptional() @IsIn(['light', 'dark'])
  declare themeMode?: 'light' | 'dark';
}

@Controller('settings')
export class SettingsController {
  constructor(private readonly database: PrismaService) {}
  @Get()
  async get() {
    return await this.database.appSettings.findUnique({ where: { id: 1 } }) || DEFAULTS;
  }
  @Patch()
  update(@Body() dto: UpdateSettingsDto) {
    const data = {
      ...(dto.assessmentIntervalDays !== undefined && { assessmentIntervalDays: dto.assessmentIntervalDays }),
      ...(dto.themeColor !== undefined && { themeColor: dto.themeColor.toLowerCase() }),
      ...(dto.themeMode !== undefined && { themeMode: dto.themeMode }),
    };
    if (!Object.keys(data).length) throw new BadRequestException('Nenhuma configuração informada.');
    return this.database.appSettings.upsert({ where: { id: 1 }, create: { ...DEFAULTS, ...data }, update: data });
  }
}
