import { Module } from '@nestjs/common';
import { StudentAccessController, StudentAccessListController, StudentController, StudentGuard } from './student.controller';
import { StudentService } from './student.service';

@Module({ controllers: [StudentController, StudentAccessController, StudentAccessListController], providers: [StudentService, StudentGuard] })
export class StudentModule {}
