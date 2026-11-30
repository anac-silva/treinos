import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../shared/database/prisma.service';
import { CreateExerciseDto, ListExercisesDto, UpdateExerciseDto } from './exercises.dto';

@Injectable()
export class ExercisesService {
  constructor(private readonly database: PrismaService) {}

  private nameKey(name: string) { return name.normalize('NFKC').toLocaleLowerCase('pt-BR'); }

  async create(dto: CreateExerciseDto) {
    try {
      return await this.database.exercise.create({ data: { name: dto.name, nameKey: this.nameKey(dto.name), muscleGroup: dto.muscleGroup || null } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Já existe um exercício com esse nome.');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateExerciseDto) {
    const data = {
      ...(dto.name !== undefined && { name: dto.name, nameKey: this.nameKey(dto.name) }),
      ...(dto.muscleGroup !== undefined && { muscleGroup: dto.muscleGroup || null }),
      ...(dto.demoKey !== undefined && { demoKey: dto.demoKey || null }),
      ...(dto.demoUrl !== undefined && { demoUrl: dto.demoUrl || null }),
    };
    try {
      return await this.database.exercise.update({ where: { id }, data });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Já existe um exercício com esse nome.');
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Exercício não encontrado.');
      throw error;
    }
  }

  async list(query: ListExercisesDto) {
    const where: Prisma.ExerciseWhereInput = {
      name: query.q ? { contains: query.q, mode: 'insensitive' } : undefined,
    };
    const [items, total] = await this.database.$transaction([
      this.database.exercise.findMany({
        where, orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize, take: query.pageSize,
      }),
      this.database.exercise.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }
}
