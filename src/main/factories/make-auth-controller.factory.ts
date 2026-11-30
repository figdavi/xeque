import { env } from '@main/config/env';
import { RegisterStudentUseCase } from '@application/use-cases/register-student';
import { LoginUseCase } from '@application/use-cases/login';
import { RefreshTokenUseCase } from '@application/use-cases/refresh-token';
import { LogoutUseCase } from '@application/use-cases/logout';
import { AuthController } from '@infrastructure/http/controllers/auth.controller';
import {
    lichessGateway,
    passwordHasher,
    refreshTokenRepository,
    studentRepository,
    tokenService,
} from '@main/factories/repositories';

export function makeAuthController(): AuthController {
    const registerStudentUseCase = new RegisterStudentUseCase(
        studentRepository,
        lichessGateway,
        passwordHasher,
    );
    const loginUseCase = new LoginUseCase(
        studentRepository,
        passwordHasher,
        tokenService,
        refreshTokenRepository,
        env.REFRESH_TOKEN_TTL_DAYS,
    );
    const refreshTokenUseCase = new RefreshTokenUseCase(
        studentRepository,
        tokenService,
        refreshTokenRepository,
        env.REFRESH_TOKEN_TTL_DAYS,
    );
    const logoutUseCase = new LogoutUseCase(refreshTokenRepository);

    return new AuthController(
        registerStudentUseCase,
        loginUseCase,
        refreshTokenUseCase,
        logoutUseCase,
    );
}
