import { beforeEach, describe, expect, it } from 'vitest';
import { RegisterStudentUseCase } from '@application/use-cases/register-student';
import { LoginUseCase } from '@application/use-cases/login';
import { RefreshTokenUseCase } from '@application/use-cases/refresh-token';
import { LogoutUseCase } from '@application/use-cases/logout';
import { ChangeStudentRoleUseCase } from '@application/use-cases/change-student-role';
import { hashRefreshToken } from '@application/helpers/auth-tokens';
import { Student } from '@domain/entities/student';
import {
    BusinessRuleError,
    ConflictError,
    NotFoundError,
    UnauthorizedError,
} from '@domain/errors/app.error';
import { InMemoryStudentRepository } from '@infrastructure/database/in-memory-student.repository';
import { JwtTokenService } from '@infrastructure/providers/jwt-token-service';
import { InMemoryRefreshTokenRepository } from '../fakes/in-memory-refresh-token.repository';
import {
    FakeLichessGateway,
    LICHESS_DOWN_USER,
    UNKNOWN_LICHESS_USER,
} from '../fakes/fake-lichess.gateway';
import { FakePasswordHasher } from '../fakes/fake-password-hasher';

const REFRESH_TTL_DAYS = 7;
const newStudent = {
    name: 'Ana Teste',
    email: 'ana@example.com',
    lichessUser: 'ana_teste',
    password: 'senha-forte-123',
};

let students: InMemoryStudentRepository;
let refreshTokens: InMemoryRefreshTokenRepository;
let hasher: FakePasswordHasher;
let tokenService: JwtTokenService;

beforeEach(() => {
    students = new InMemoryStudentRepository();
    refreshTokens = new InMemoryRefreshTokenRepository();
    hasher = new FakePasswordHasher();
    tokenService = new JwtTokenService('x'.repeat(32), 15);
});

function register() {
    return new RegisterStudentUseCase(
        students,
        new FakeLichessGateway(),
        hasher,
    ).execute(newStudent);
}

function login(email: string, password: string) {
    return new LoginUseCase(
        students,
        hasher,
        tokenService,
        refreshTokens,
        REFRESH_TTL_DAYS,
    ).execute({ email, password });
}

function refresh(token: string) {
    return new RefreshTokenUseCase(
        students,
        tokenService,
        refreshTokens,
        REFRESH_TTL_DAYS,
    ).execute(token);
}

describe('RegisterStudentUseCase', () => {
    it('cadastra como STUDENT e guarda só o hash da senha', async () => {
        const student = await register();

        expect(student.role).toBe('STUDENT');
        expect(student.passwordHash).toBe('hashed:senha-forte-123');
        expect(student.passwordHash).not.toBe(newStudent.password);
        expect(students.items).toHaveLength(1);
    });

    it('recusa e-mail já cadastrado (409)', async () => {
        await register();
        await expect(register()).rejects.toBeInstanceOf(ConflictError);
    });

    it('recusa usuário que não existe no Lichess (422)', async () => {
        const useCase = new RegisterStudentUseCase(
            students,
            new FakeLichessGateway(),
            hasher,
        );
        await expect(
            useCase.execute({
                ...newStudent,
                lichessUser: UNKNOWN_LICHESS_USER,
            }),
        ).rejects.toBeInstanceOf(BusinessRuleError);
        expect(students.items).toHaveLength(0);
    });
});

describe('RegisterStudentUseCase com o Lichess fora do ar', () => {
    it('cadastra mesmo assim: o cadastro não depende do Lichess', async () => {
        const useCase = new RegisterStudentUseCase(
            students,
            new FakeLichessGateway(),
            hasher,
        );
        const student = await useCase.execute({
            ...newStudent,
            lichessUser: LICHESS_DOWN_USER,
        });

        expect(student.lichessUser).toBe(LICHESS_DOWN_USER);
        expect(students.items).toHaveLength(1);
    });
});

describe('LoginUseCase', () => {
    it('devolve access token com id e perfil, e guarda o hash do refresh token', async () => {
        const student = await register();
        const { tokens } = await login(newStudent.email, newStudent.password);

        expect(tokenService.verifyAccessToken(tokens.accessToken)).toEqual({
            studentId: student.id,
            role: 'STUDENT',
        });
        expect(refreshTokens.items).toHaveLength(1);
        expect(refreshTokens.items[0].tokenHash).toBe(
            hashRefreshToken(tokens.refreshToken),
        );
    });

    it('dá a mesma mensagem para senha errada e e-mail inexistente', async () => {
        await register();

        const wrongPassword = login(newStudent.email, 'senha-errada');
        const unknownEmail = login('ninguem@example.com', 'qualquer-senha');

        await expect(wrongPassword).rejects.toThrow(UnauthorizedError);
        await expect(unknownEmail).rejects.toThrow(UnauthorizedError);
        await expect(wrongPassword).rejects.toThrow(
            'E-mail ou senha inválidos.',
        );
        await expect(unknownEmail).rejects.toThrow(
            'E-mail ou senha inválidos.',
        );
    });
});

describe('RefreshTokenUseCase', () => {
    it('troca o refresh token por um novo, e o antigo deixa de valer', async () => {
        await register();
        const { tokens } = await login(newStudent.email, newStudent.password);

        const renewed = await refresh(tokens.refreshToken);
        expect(renewed.refreshToken).not.toBe(tokens.refreshToken);

        await expect(refresh(tokens.refreshToken)).rejects.toBeInstanceOf(
            UnauthorizedError,
        );
        await expect(refresh(renewed.refreshToken)).resolves.toBeDefined();
    });

    it('recusa refresh token expirado', async () => {
        await register();
        const { tokens } = await login(newStudent.email, newStudent.password);
        refreshTokens.items[0].expiresAt = new Date(Date.now() - 1000);

        await expect(refresh(tokens.refreshToken)).rejects.toThrow(
            'Refresh token expirado. Faça login novamente.',
        );
    });

    it('não aceita o refresh token depois do logout', async () => {
        await register();
        const { tokens } = await login(newStudent.email, newStudent.password);

        await new LogoutUseCase(refreshTokens).execute(tokens.refreshToken);

        await expect(refresh(tokens.refreshToken)).rejects.toBeInstanceOf(
            UnauthorizedError,
        );
    });
});

describe('ChangeStudentRoleUseCase', () => {
    const changeRole = () =>
        new ChangeStudentRoleUseCase(students, refreshTokens);

    it('promove o estudante e revoga as sessões dele', async () => {
        const student = await register();
        await login(newStudent.email, newStudent.password);
        const admin = new Student({
            name: 'Admin',
            email: 'admin@example.com',
            lichessUser: 'admin_teste',
            passwordHash: 'hashed:x',
            role: 'ADMIN',
        });
        await students.create(admin);

        const updated = await changeRole().execute({
            actorId: admin.id,
            studentId: student.id,
            role: 'ADMIN',
        });

        expect(updated.role).toBe('ADMIN');
        expect(refreshTokens.items).toHaveLength(0);
    });

    it('impede o ADMIN de mudar o próprio perfil (422)', async () => {
        const student = await register();
        await expect(
            changeRole().execute({
                actorId: student.id,
                studentId: student.id,
                role: 'STUDENT',
            }),
        ).rejects.toBeInstanceOf(BusinessRuleError);
    });

    it('responde 404 para estudante inexistente', async () => {
        await expect(
            changeRole().execute({
                actorId: crypto.randomUUID(),
                studentId: crypto.randomUUID(),
                role: 'ADMIN',
            }),
        ).rejects.toBeInstanceOf(NotFoundError);
    });
});
