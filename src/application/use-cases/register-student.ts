import { IPasswordHasher } from '@application/ports/password-hasher';
import { Student } from '@domain/entities/student';
import { BusinessRuleError, ConflictError } from '@domain/errors/app.error';
import { ILichessGateway } from '@domain/gateways/lichess.gateway';
import { IStudentRepository } from '@domain/repositories/student.repository';

interface RegisterStudentDTO {
    name: string;
    email: string;
    lichessUser: string;
    password: string;
}

// Cadastro público. Todo estudante novo começa com o perfil STUDENT.
export class RegisterStudentUseCase {
    constructor(
        private studentRepository: IStudentRepository,
        private lichessGateway: ILichessGateway,
        private passwordHasher: IPasswordHasher,
    ) {}

    async execute(data: RegisterStudentDTO): Promise<Student> {
        const studentAlreadyExists = await this.studentRepository.findByEmail(
            data.email,
        );

        if (studentAlreadyExists) {
            throw new ConflictError(
                'Estudante com este e-mail já está cadastrado.',
            );
        }

        const lichessUser = await this.lichessGateway.getUser(data.lichessUser);
        if (!lichessUser) {
            throw new BusinessRuleError(
                `Usuário "${data.lichessUser}" não existe no Lichess.`,
            );
        }

        const student = new Student({
            name: data.name,
            email: data.email,
            lichessUser: data.lichessUser,
            passwordHash: await this.passwordHasher.hash(data.password),
            role: 'STUDENT',
        });
        await this.studentRepository.create(student);
        return student;
    }
}
