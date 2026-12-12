import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../shared/database/prisma.service';
import { acceptableDay, streakSummary } from './streak';
import { APP_CONFIG, AppConfig } from '../../shared/config';
import { hashPassword, verifyPassword } from '../auth/password';
import { csrfForSession, tokenHash } from '../auth/auth.service';
import { phoneKey, temporaryPassword } from './student-access';

type Access = { clientId: string; mustChangePassword: boolean; passwordHash: string; client: { id: string; name: string; status: string } };
const publicStudent = (access: Access) => ({ id: access.client.id, name: access.client.name, mustChangePassword: access.mustChangePassword });

@Injectable()
export class StudentService implements OnModuleInit {
  private dummyHash!: string;
  constructor(private readonly database: PrismaService, @Inject(APP_CONFIG) private readonly config: AppConfig) {}
  async onModuleInit() { this.dummyHash = await hashPassword(randomBytes(32).toString('hex')); }

  private newSession(clientId: string) {
    const token = randomBytes(32).toString('hex');
    const csrfToken = csrfForSession(token);
    return { token, csrfToken, data: { clientId, tokenHash: tokenHash(token), csrfTokenHash: tokenHash(csrfToken),
      expiresAt: new Date(Date.now() + this.config.studentSessionTtlDays * 86_400_000) } };
  }

  // ---- Lado do personal ----
  async accessStatus(clientId: string) {
    const client = await this.database.client.findUnique({ where: { id: clientId }, select: { phone: true, studentAccess: { select: { phoneKey: true, mustChangePassword: true, lastLoginAt: true, updatedAt: true } } } });
    if (!client) throw new NotFoundException('Aluno não encontrado.');
    const access = client.studentAccess;
    return { enabled: Boolean(access), phone: access?.phoneKey ?? phoneKey(client.phone), phoneMatchesProfile: !access || access.phoneKey === phoneKey(client.phone),
      mustChangePassword: access?.mustChangePassword ?? null, lastLoginAt: access?.lastLoginAt ?? null, updatedAt: access?.updatedAt ?? null };
  }

  /** Libera (ou reinicia) o acesso: gera senha provisória, que só é mostrada nesta resposta. */
  async grantAccess(clientId: string) {
    const client = await this.database.client.findUnique({ where: { id: clientId }, select: { id: true, phone: true, status: true } });
    if (!client) throw new NotFoundException('Aluno não encontrado.');
    if (client.status === 'INACTIVE') throw new BadRequestException('Reative o aluno antes de liberar o acesso ao app.');
    const key = phoneKey(client.phone);
    if (!key) throw new BadRequestException('Cadastre um telefone com DDD no aluno antes de liberar o acesso ao app.');
    const owner = await this.database.studentAccess.findUnique({ where: { phoneKey: key }, select: { clientId: true } });
    if (owner && owner.clientId !== clientId) throw new ConflictException('Este telefone já é usado no acesso de outro aluno.');
    const password = temporaryPassword();
    const passwordHash = await hashPassword(password);
    await this.database.$transaction(async (tx) => {
      await tx.studentAccess.upsert({ where: { clientId }, create: { clientId, phoneKey: key, passwordHash, mustChangePassword: true },
        update: { phoneKey: key, passwordHash, mustChangePassword: true } });
      await tx.studentSession.updateMany({ where: { clientId, revokedAt: null }, data: { revokedAt: new Date() } });
    });
    return { phone: key, temporaryPassword: password };
  }

  /** Todos os alunos ativos com acesso liberado ao app (tela "Aplicativos"). */
  async listAccess() {
    const rows = await this.database.studentAccess.findMany({
      where: { client: { status: 'ACTIVE' } },
      orderBy: { client: { name: 'asc' } },
      select: { clientId: true, phoneKey: true, mustChangePassword: true, lastLoginAt: true, createdAt: true,
        client: { select: { name: true, phone: true, workoutSheets: { where: { isActive: true }, select: { id: true }, take: 1 } } } },
    });
    const items = rows.map((row) => ({ clientId: row.clientId, name: row.client.name, phone: row.phoneKey,
      phoneMatchesProfile: row.phoneKey === phoneKey(row.client.phone), mustChangePassword: row.mustChangePassword,
      lastLoginAt: row.lastLoginAt, createdAt: row.createdAt, hasActiveSheet: row.client.workoutSheets.length > 0 }));
    const activeClients = await this.database.client.count({ where: { status: 'ACTIVE' } });
    return { items, activeClients };
  }

  async revokeAccess(clientId: string) {
    await this.database.studentAccess.deleteMany({ where: { clientId } });
  }

  // ---- Lado do aluno ----
  async theme() {
    const settings = await this.database.appSettings.findUnique({ where: { id: 1 }, select: { themeColor: true } });
    return { themeColor: settings?.themeColor ?? '#580b1e' };
  }

  async login(phone: string, password: string) {
    const key = phoneKey(phone);
    const access = key ? await this.database.studentAccess.findUnique({ where: { phoneKey: key }, include: { client: { select: { id: true, name: true, status: true } } } }) : null;
    // Normaliza a senha provisória (maiúsculas, com ou sem hífen) só enquanto ela estiver valendo.
    const candidate = access?.mustChangePassword ? normalizeTemporary(password) : password;
    const valid = await verifyPassword(candidate, access?.passwordHash || this.dummyHash);
    if (!access || !valid || access.client.status === 'INACTIVE') throw new UnauthorizedException('Telefone ou senha inválidos.');
    const next = this.newSession(access.clientId);
    await this.database.$transaction(async (tx) => {
      const changed = await tx.studentAccess.updateMany({ where: { clientId: access.clientId, passwordHash: access.passwordHash }, data: { lastLoginAt: new Date() } });
      if (changed.count !== 1) throw new UnauthorizedException('Telefone ou senha inválidos.');
      await tx.studentSession.create({ data: next.data });
    });
    return { student: publicStudent(access), token: next.token, csrfToken: next.csrfToken, expiresAt: next.data.expiresAt };
  }

  async authenticate(token: unknown) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new UnauthorizedException('Entre novamente para ver seu treino.');
    const session = await this.database.studentSession.findUnique({ where: { tokenHash: tokenHash(token) },
      include: { access: { include: { client: { select: { id: true, name: true, status: true } } } } } });
    if (!session || session.revokedAt || session.expiresAt <= new Date() || session.access.client.status === 'INACTIVE') throw new UnauthorizedException('Entre novamente para ver seu treino.');
    return { session, access: session.access, student: publicStudent(session.access) };
  }

  async logout(sessionId: string) {
    await this.database.studentSession.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async changePassword(access: Access, sessionId: string, currentPassword: string, newPassword: string) {
    const current = access.mustChangePassword ? normalizeTemporary(currentPassword) : currentPassword;
    if (!await verifyPassword(current, access.passwordHash)) throw new UnauthorizedException('Senha atual inválida.');
    if (current === newPassword) throw new BadRequestException('A nova senha deve ser diferente da atual.');
    const passwordHash = await hashPassword(newPassword);
    const next = this.newSession(access.clientId);
    const updated = await this.database.$transaction(async (tx) => {
      const changed = await tx.studentAccess.updateMany({ where: { clientId: access.clientId, passwordHash: access.passwordHash,
        sessions: { some: { id: sessionId, revokedAt: null, expiresAt: { gt: new Date() } } } }, data: { passwordHash, mustChangePassword: false } });
      if (changed.count !== 1) throw new UnauthorizedException('Sessão inválida. Entre novamente.');
      await tx.studentSession.updateMany({ where: { clientId: access.clientId, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.studentSession.create({ data: next.data });
      return tx.studentAccess.findUniqueOrThrow({ where: { clientId: access.clientId }, include: { client: { select: { id: true, name: true, status: true } } } });
    });
    return { student: publicStudent(updated), token: next.token, csrfToken: next.csrfToken, expiresAt: next.data.expiresAt };
  }

  /** Contador do app: dias treinados e semanas seguidas. */
  async streak(clientId: string) {
    const rows = await this.database.trainingDay.findMany({ where: { clientId }, select: { day: true }, orderBy: { day: 'asc' } });
    return streakSummary(rows.map((row) => row.day.toISOString().slice(0, 10)));
  }

  /** Marca o dia como treinado (repetir no mesmo dia não conta duas vezes). */
  async markTrainingDay(clientId: string, day: string) {
    if (!acceptableDay(day)) throw new BadRequestException('Dia de treino inválido.');
    await this.database.trainingDay.createMany({ data: [{ clientId, day: new Date(`${day}T00:00:00Z`) }], skipDuplicates: true });
    return this.streak(clientId);
  }

  async currentSheet(clientId: string) {
    const sheet = await this.database.workoutSheet.findFirst({
      where: { clientId, isActive: true }, orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, notes: true, createdAt: true,
        client: { select: { name: true, goal: true, assessments: { orderBy: [{ assessedOn: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }], take: 1, select: { nextAssessmentOn: true } } } },
        blocks: { orderBy: { position: 'asc' }, select: { id: true, position: true, title: true, focus: true, level: true, notes: true,
          exercises: { orderBy: { position: 'asc' }, select: { id: true, sets: true, repetitions: true, restSeconds: true, load: true, notes: true, exercise: { select: { name: true, muscleGroup: true, demoKey: true, demoUrl: true } } } } } } },
    });
    if (!sheet) return { sheet: null };
    const { client, ...rest } = sheet;
    return { sheet: { ...rest, studentName: client?.name ?? '', goal: client?.goal ?? null, validUntil: client?.assessments[0]?.nextAssessmentOn ?? null } };
  }
}

function normalizeTemporary(value: string) {
  const compact = value.trim().toUpperCase().replace(/[\s-]/g, '');
  return /^[A-Z0-9]{8}$/.test(compact) ? `${compact.slice(0, 4)}-${compact.slice(4)}` : value;
}

