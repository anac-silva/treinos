import { BadRequestException, Body, Controller, Get, Patch } from '@nestjs/common';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUrl, Length, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { PrismaService } from '../../shared/database/prisma.service';
import { Trim } from '../../shared/dto';

const DEFAULTS = { id: 1, assessmentIntervalDays: 90, themeColor: '#580b1e', themeMode: 'light', hiddenDemoKeys: [] as string[], customDemos: [] as object[] };

/** Vídeo próprio do personal na biblioteca: um link (YouTube, Instagram, Google Drive ou outro https). */
export class CustomDemoDto {
  @Matches(/^[a-z0-9-]{8,40}$/, { message: 'Identificador de vídeo inválido.' })
  declare id: string;
  @Trim() @IsString() @Length(1, 100, { message: 'Dê um nome de até 100 caracteres ao vídeo.' })
  declare name: string;
  @IsOptional() @Trim() @IsString() @MaxLength(40)
  declare group?: string | null;
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'O link precisa começar com https://' }) @MaxLength(500)
  declare url: string;
}

export class UpdateSettingsDto {
  @IsOptional() @IsInt() @Min(1) @Max(3650)
  declare assessmentIntervalDays?: number;
  @IsOptional() @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Cor inválida. Use o formato #rrggbb.' })
  declare themeColor?: string;
  @IsOptional() @IsIn(['light', 'dark'])
  declare themeMode?: 'light' | 'dark';
  @IsOptional() @IsArray() @ArrayMaxSize(500) @Matches(/^[a-z0-9-]{1,80}$/, { each: true })
  declare hiddenDemoKeys?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(300) @ValidateNested({ each: true }) @Type(() => CustomDemoDto)
  declare customDemos?: CustomDemoDto[];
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
      ...(dto.hiddenDemoKeys !== undefined && { hiddenDemoKeys: [...new Set(dto.hiddenDemoKeys)] }),
      ...(dto.customDemos !== undefined && { customDemos: dto.customDemos.map(({ id, name, group, url }) => ({ id, name, group: group || null, url })) }),
    };
    if (!Object.keys(data).length) throw new BadRequestException('Nenhuma configuração informada.');
    return this.database.appSettings.upsert({ where: { id: 1 }, create: { ...DEFAULTS, ...data }, update: data });
  }
}
