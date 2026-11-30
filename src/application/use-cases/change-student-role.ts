import { Role, Student } from '@domain/entities/student';
import { BusinessRuleError, NotFoundError } from '@domain/errors/app.error';
import { IRefreshTokenRepository } from '@domain/repositories/refresh-token.repository';
import { IStudentRepository } from '@domain/repositories/student.repository';

interface ChangeStudentRoleDTO {
    actorId: string; // ADMIN que está fazendo a alteração (vem do token)
    studentId: string;
    role: Role;
}

// Só é chamado por ADMIN (o middleware authorize garante isso na rota)
export class ChangeStudentRoleUseCase {
    constructor(
        private studentRepository: IStudentRepository,
        private refreshTokenRepository: IRefreshTokenRepository,
    ) {}

    async execute(data: ChangeStudentRoleDTO): Promise<Student> {
        // evita que o sistema fique sem nenhum ADMIN por engano
        if (data.actorId === data.studentId) {
            throw new BusinessRuleError(
                'Você não pode alterar o seu próprio perfil.',
            );
        }

        const student = await this.studentRepository.findById(data.studentId);
        if (!student) {
            throw new NotFoundError('Estudante não encontrado.');
        }

        student.changeRole(data.role);
        const updated = await this.studentRepository.update(student);

        // O perfil viaja dentro do access token. Revogando os refresh tokens,
        // o estudante precisa logar de novo e recebe um token com o perfil novo.
        await this.refreshTokenRepository.deleteByStudent(student.id);

        return updated;
    }
}
