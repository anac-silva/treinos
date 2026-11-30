import { IsOptional, IsString, IsUrl, Length, Matches, MaxLength } from 'class-validator';
import { SearchDto, Trim } from '../../shared/dto';

export class CreateExerciseDto {
  @Trim() @IsString() @Length(1, 100)
  name!: string;
  // Grupo muscular mostrado no PDF (ex.: PERNA, GLÚTEO, COSTAS / TRÍCEPS).
  @IsOptional() @Trim() @IsString() @MaxLength(40)
  muscleGroup?: string | null;
}

export class UpdateExerciseDto {
  @IsOptional() @Trim() @IsString() @Length(1, 100)
  name?: string;
  @IsOptional() @Trim() @IsString() @MaxLength(40)
  muscleGroup?: string | null;
  // Chave de um vídeo da biblioteca de demonstrações do site (ex.: "leg-press", "ym-leg-extension").
  @IsOptional() @IsString() @Matches(/^[a-z0-9-]{1,80}$/, { message: 'Demonstração inválida.' })
  demoKey?: string | null;
  @IsOptional() @Trim() @IsString() @MaxLength(500) @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'Use um link https:// válido.' })
  demoUrl?: string | null;
}

export class ListExercisesDto extends SearchDto {
  @IsOptional() @Trim() @IsString() @Length(1, 100)
  declare q?: string;
}
