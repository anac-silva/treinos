import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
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
}

export class ListExercisesDto extends SearchDto {
  @IsOptional() @Trim() @IsString() @Length(1, 100)
  declare q?: string;
}
