import { Body, CanActivate, Controller, Delete, ExecutionContext, ForbiddenException, Get, HttpCode, Inject, Injectable, Param, ParseUUIDPipe, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Transform } from 'class-transformer';
import { IsString, Length, Matches } from 'class-validator';
import { Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { APP_CONFIG, AppConfig } from '../../shared/config';
import { AuthRequest } from '../auth/auth-request';
import { Public } from '../auth/auth.metadata';
import { csrfForSession, tokenHash } from '../auth/auth.service';
import { StudentService } from './student.service';

type StudentAuth = Awaited<ReturnType<StudentService['authenticate']>>;
interface StudentRequest extends AuthRequest { student?: StudentAuth }

export class StudentLoginDto {
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @Length(8, 30)
  phone!: string;
  @IsString() @Length(1, 128)
  password!: string;
}

export class TrainingDayDto {
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Dia inválido.' })
  day!: string;
}

export class StudentChangePasswordDto {
  @IsString() @Length(1, 128)
  currentPassword!: string;
  @IsString() @Length(8, 128, { message: 'A nova senha deve ter pelo menos 8 caracteres.' })
  @Matches(/\S/, { message: 'A nova senha não pode conter apenas espaços.' })
  newPassword!: string;
}

/** Sessão do aluno: cookie próprio, separado do login do personal, com o mesmo padrão de CSRF. */
@Injectable()
export class StudentGuard implements CanActivate {
  constructor(private readonly students: StudentService, @Inject(APP_CONFIG) private readonly config: AppConfig) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<StudentRequest>();
    const cookies = request.cookies as Record<string, unknown> | undefined;
    request.student = await this.students.authenticate(cookies?.[this.config.studentCookieName]);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const csrf = request.get('x-csrf-token');
      if (!csrf || !/^[a-f0-9]{64}$/.test(csrf) || !timingSafeEqual(Buffer.from(tokenHash(csrf), 'hex'), Buffer.from(request.student.session.csrfTokenHash, 'hex'))) {
        throw new ForbiddenException({ code: 'CSRF_INVALID', message: 'Token CSRF inválido.' });
      }
    }
    const path = (request.route as { path?: string } | undefined)?.path || '';
    if (request.student.student.mustChangePassword && !/\/(me|logout|change-password)$/.test(path)) {
      throw new ForbiddenException({ code: 'PASSWORD_CHANGE_REQUIRED', message: 'Crie sua senha antes de continuar.' });
    }
    return true;
  }
}

@Public()
@Controller('student')
export class StudentController {
  constructor(private readonly students: StudentService, @Inject(APP_CONFIG) private readonly config: AppConfig) {}
  private cookieOptions() { return { httpOnly: true, secure: this.config.production, sameSite: 'lax' as const, path: '/' }; }
  private respond(response: Response, result: { student: unknown; token: string; csrfToken: string; expiresAt: Date }) {
    response.cookie(this.config.studentCookieName, result.token, { ...this.cookieOptions(), expires: result.expiresAt });
    return { student: result.student, csrfToken: result.csrfToken };
  }

  @Get('theme')
  theme() { return this.students.theme(); }

  @Post('login') @HttpCode(200)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  async login(@Body() body: StudentLoginDto, @Res({ passthrough: true }) response: Response) {
    return this.respond(response, await this.students.login(body.phone, body.password));
  }

  @UseGuards(StudentGuard) @Get('me')
  me(@Req() request: StudentRequest) {
    const cookies = request.cookies as Record<string, string>;
    return { student: request.student!.student, csrfToken: csrfForSession(cookies[this.config.studentCookieName]) };
  }

  @UseGuards(StudentGuard) @Post('logout') @HttpCode(204)
  async logout(@Req() request: StudentRequest, @Res({ passthrough: true }) response: Response) {
    await this.students.logout(request.student!.session.id);
    response.clearCookie(this.config.studentCookieName, this.cookieOptions());
  }

  @UseGuards(StudentGuard) @Post('change-password') @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async changePassword(@Req() request: StudentRequest, @Body() body: StudentChangePasswordDto, @Res({ passthrough: true }) response: Response) {
    const { access, session } = request.student!;
    return this.respond(response, await this.students.changePassword(access, session.id, body.currentPassword, body.newPassword));
  }

  @UseGuards(StudentGuard) @Get('streak')
  streak(@Req() request: StudentRequest) {
    return this.students.streak(request.student!.access.clientId);
  }

  @UseGuards(StudentGuard) @Post('training-days') @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  markDay(@Req() request: StudentRequest, @Body() body: TrainingDayDto) {
    return this.students.markTrainingDay(request.student!.access.clientId, body.day);
  }

  @UseGuards(StudentGuard) @Get('sheet')
  sheet(@Req() request: StudentRequest) {
    return this.students.currentSheet(request.student!.access.clientId);
  }
}

/** Lista para a tela "Aplicativos" do personal. */
@Controller('student-access')
export class StudentAccessListController {
  constructor(private readonly students: StudentService) {}
  @Get() list() { return this.students.listAccess(); }
}

/** Rotas do personal (protegidas pelo login dele) para liberar ou remover o acesso do aluno. */
@Controller('clients/:id/student-access')
export class StudentAccessController {
  constructor(private readonly students: StudentService) {}
  @Get() status(@Param('id', ParseUUIDPipe) id: string) { return this.students.accessStatus(id); }
  @Post() @HttpCode(200) grant(@Param('id', ParseUUIDPipe) id: string) { return this.students.grantAccess(id); }
  @Delete() @HttpCode(204) async revoke(@Param('id', ParseUUIDPipe) id: string) { await this.students.revokeAccess(id); }
}
