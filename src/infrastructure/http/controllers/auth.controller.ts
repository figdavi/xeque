import { Request, Response } from 'express';
import { RegisterStudentUseCase } from '@application/use-cases/register-student';
import { LoginUseCase } from '@application/use-cases/login';
import { RefreshTokenUseCase } from '@application/use-cases/refresh-token';
import { LogoutUseCase } from '@application/use-cases/logout';
import { toStudentResponse } from '@infrastructure/http/dtos/student.dto';
import {
    LoginBody,
    RefreshTokenBody,
    RegisterBody,
} from '@infrastructure/http/validation/schemas';

export class AuthController {
    constructor(
        private registerStudentUseCase: RegisterStudentUseCase,
        private loginUseCase: LoginUseCase,
        private refreshTokenUseCase: RefreshTokenUseCase,
        private logoutUseCase: LogoutUseCase,
    ) {}

    async register(req: Request, res: Response): Promise<Response> {
        const { name, email, lichessUser, password } = req.body as RegisterBody;

        const student = await this.registerStudentUseCase.execute({
            name,
            email,
            lichessUser,
            password,
        });

        return res.status(201).json({
            message: 'Cadastro realizado com sucesso!',
            data: toStudentResponse(student),
        });
    }

    async login(req: Request, res: Response): Promise<Response> {
        const { email, password } = req.body as LoginBody;

        const { student, tokens } = await this.loginUseCase.execute({
            email,
            password,
        });

        return res.status(200).json({
            message: 'Login realizado com sucesso!',
            data: {
                tokenType: 'Bearer',
                ...tokens,
                student: toStudentResponse(student),
            },
        });
    }

    async refresh(req: Request, res: Response): Promise<Response> {
        const { refreshToken } = req.body as RefreshTokenBody;
        const tokens = await this.refreshTokenUseCase.execute(refreshToken);

        return res.status(200).json({
            data: { tokenType: 'Bearer', ...tokens },
        });
    }

    async logout(req: Request, res: Response): Promise<Response> {
        const { refreshToken } = req.body as RefreshTokenBody;
        await this.logoutUseCase.execute(refreshToken);
        return res.status(204).send();
    }
}
