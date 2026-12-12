import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { Response } from 'express';
import sharp from 'sharp';
import { PrismaService } from '../../shared/database/prisma.service';
import { Trim } from '../../shared/dto';
import { PHOTO_MAX_BYTES, validateImage } from '../photos/image-validation';

export const PDF_MASCOTS = ['none', 'gatinho', 'coelhinho', 'ursinho', 'cachorrinho', 'patinho'] as const;
const MAX_IMAGES = 6;

export class UpdatePdfThemeDto {
  @IsOptional() @Trim() @IsString() @MaxLength(40)
  title?: string | null;
  @IsOptional() @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Cor inválida. Use o formato #rrggbb.' })
  color?: string | null;
  @IsOptional() @IsIn(PDF_MASCOTS)
  mascot?: string | null;
  @IsOptional() @IsInt() @Min(5, { message: 'A visibilidade mínima é 5%.' }) @Max(100)
  imageOpacity?: number;
  @IsOptional() @IsBoolean()
  imageColor?: boolean;
  @IsOptional() @IsBoolean()
  imageCorner?: boolean;
}

@Injectable()
export class PdfThemeService {
  constructor(private readonly database: PrismaService) {}

  async get(clientId: string) {
    const client = await this.database.client.findUnique({ where: { id: clientId }, select: { pdfTitle: true, pdfColor: true, pdfMascot: true, pdfImageOpacity: true, pdfImageColor: true, pdfImageCorner: true,
      pdfImages: { orderBy: { position: 'asc' }, select: { id: true, position: true } } } });
    if (!client) throw new NotFoundException('Aluno não encontrado.');
    return { title: client.pdfTitle, color: client.pdfColor, mascot: client.pdfMascot, imageOpacity: client.pdfImageOpacity, imageColor: client.pdfImageColor, imageCorner: client.pdfImageCorner, images: client.pdfImages };
  }

  async update(clientId: string, dto: UpdatePdfThemeDto) {
    await this.database.client.update({ where: { id: clientId }, data: {
      ...(dto.title !== undefined && { pdfTitle: dto.title || null }),
      ...(dto.color !== undefined && { pdfColor: dto.color ? dto.color.toLowerCase() : null }),
      ...(dto.mascot !== undefined && { pdfMascot: dto.mascot && dto.mascot !== 'none' ? dto.mascot : null }),
      ...(dto.imageOpacity !== undefined && { pdfImageOpacity: dto.imageOpacity }),
      ...(dto.imageColor !== undefined && { pdfImageColor: dto.imageColor }),
      ...(dto.imageCorner !== undefined && { pdfImageCorner: dto.imageCorner }),
    } }).catch(() => { throw new NotFoundException('Aluno não encontrado.'); });
    return this.get(clientId);
  }

  async addImage(clientId: string, buffer: Buffer, mimeType: string) {
    const { data } = await validateImage(buffer, mimeType);
    // Reduz para no máximo 900 px e PNG (mantém fundo transparente), bem leve para guardar no banco.
    const reduced = await sharp(data).resize(900, 900, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 9, palette: true }).toBuffer();
    if (reduced.length > 1_048_576) throw new BadRequestException('Imagem muito detalhada. Use uma imagem menor.');
    return this.database.$transaction(async (tx) => {
      await tx.client.update({ where: { id: clientId }, data: { updatedAt: new Date() } }).catch(() => { throw new NotFoundException('Aluno não encontrado.'); });
      const used = (await tx.clientThemeImage.findMany({ where: { clientId }, select: { position: true } })).map((row) => row.position);
      const position = Array.from({ length: MAX_IMAGES }, (_, index) => index).find((index) => !used.includes(index));
      if (position === undefined) throw new BadRequestException(`Use no máximo ${MAX_IMAGES} imagens. Remova uma para enviar outra.`);
      return tx.clientThemeImage.create({ data: { clientId, position, mimeType: 'image/png', data: new Uint8Array(reduced) }, select: { id: true, position: true } });
    });
  }

  async image(clientId: string, imageId: string) {
    const image = await this.database.clientThemeImage.findFirst({ where: { id: imageId, clientId }, select: { mimeType: true, data: true } });
    if (!image) throw new NotFoundException('Imagem não encontrada.');
    return image;
  }

  async removeImage(clientId: string, imageId: string) {
    await this.database.clientThemeImage.deleteMany({ where: { id: imageId, clientId } });
  }
}

@Controller('clients/:clientId/pdf-theme')
export class PdfThemeController {
  constructor(private readonly service: PdfThemeService) {}
  @Get() get(@Param('clientId', ParseUUIDPipe) clientId: string) { return this.service.get(clientId); }
  @Patch() update(@Param('clientId', ParseUUIDPipe) clientId: string, @Body() dto: UpdatePdfThemeDto) { return this.service.update(clientId, dto); }

  @Post('images')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: PHOTO_MAX_BYTES, files: 1, fields: 0, parts: 1 } }))
  add(@Param('clientId', ParseUUIDPipe) clientId: string, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Envie a imagem no campo file.');
    return this.service.addImage(clientId, file.buffer, file.mimetype);
  }

  @Get('images/:imageId')
  async content(@Param('clientId', ParseUUIDPipe) clientId: string, @Param('imageId', ParseUUIDPipe) imageId: string, @Res() response: Response) {
    const image = await this.service.image(clientId, imageId);
    response.setHeader('Cache-Control', 'private, max-age=3600');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.type(image.mimeType).send(Buffer.from(image.data));
  }

  @Delete('images/:imageId') @HttpCode(204)
  async remove(@Param('clientId', ParseUUIDPipe) clientId: string, @Param('imageId', ParseUUIDPipe) imageId: string) { await this.service.removeImage(clientId, imageId); }
}

@Module({ controllers: [PdfThemeController], providers: [PdfThemeService] })
export class PdfThemeModule {}
