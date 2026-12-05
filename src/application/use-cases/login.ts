import { AuthTokens, issueTokens } from '@application/helpers/auth-tokens';
import { IPasswordHasher } from '@application/ports/password-hasher';
import { ITokenService } from '@application/ports/token-service';
import { Student } from '@domain/entities/student';
import { UnauthorizedError } from '@domain/errors/app.error';
import { IRefreshTokenRepository } from '@domain/repositories/refresh-token.repository';
import { IStudentRepository } from '@domain/repositories/student.repository';

interface LoginDTO {
    email: string;
    password: string;
}

// Hash bcrypt de um valor aleatório. Quando o e-mail não existe, comparamos
// a senha com ele mesmo assim, para a resposta levar o mesmo tempo nos dois
// casos e não revelar quais e-mails estão cadastrados.
const DUMMY_HASH =
    '$2b$10$Jt22IV/NtB9HCM6/Uwp48OWk/FOU0lQqs.7y1faMZ4uODSSDSWOda';

export class LoginUseCase {
    constructor(
        private studentRepository: IStudentRepository,
        private passwordHasher: IPasswordHasher,
        private tokenService: ITokenService,
        private refreshTokenRepository: IRefreshTokenRepository,
        private refreshTokenTtlDays: number,
    ) {}

    async execute(
        data: LoginDTO,
    ): Promise<{ student: Student; tokens: AuthTokens }> {
        const student = await this.studentRepository.findByEmail(data.email);

        const passwordMatches = await this.passwordHasher.compare(
            data.password,
            student ? student.passwordHash : DUMMY_HASH,
        );

        // mesma mensagem para e-mail inexistente e senha errada
        if (!student || !passwordMatches) {
            throw new UnauthorizedError('E-mail ou senha inválidos.');
        }

        const tokens = await issueTokens(
            student,
            this.tokenService,
            this.refreshTokenRepository,
            this.refreshTokenTtlDays,
        );
        return { student, tokens };
    }
}
