import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CreateExerciseDto, ListExercisesDto, UpdateExerciseDto } from './exercises.dto';
import { ExercisesService } from './exercises.service';

@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  @Post()
  create(@Body() dto: CreateExerciseDto) { return this.exercises.create(dto); }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateExerciseDto) { return this.exercises.update(id, dto); }

  @Get()
  list(@Query() query: ListExercisesDto) { return this.exercises.list(query); }
}
