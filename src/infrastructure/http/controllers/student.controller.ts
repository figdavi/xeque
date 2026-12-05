import { Request, Response } from 'express';
import { ListStudentsUseCase } from '@application/use-cases/list-students';
import { GetStudentUseCase } from '@application/use-cases/get-student';
import { UpdateStudentUseCase } from '@application/use-cases/update-student';
import { DeleteStudentUseCase } from '@application/use-cases/delete-student';
import { ChangeStudentRoleUseCase } from '@application/use-cases/change-student-role';
import { toStudentResponse } from '@infrastructure/http/dtos/student.dto';
import { getAuth } from '@infrastructure/http/middlewares/authenticate';
import { ChangeRoleBody } from '@infrastructure/http/validation/schemas';

// O cadastro agora é POST /auth/register (ver AuthController)
export class StudentController {
    constructor(
        private listStudentsUseCase: ListStudentsUseCase,
        private getStudentUseCase: GetStudentUseCase,
        private updateStudentUseCase: UpdateStudentUseCase,
        private deleteStudentUseCase: DeleteStudentUseCase,
        private changeStudentRoleUseCase: ChangeStudentRoleUseCase,
    ) {}

    async list(req: Request, res: Response): Promise<Response> {
        const students = await this.listStudentsUseCase.execute();

        return res.status(200).json({ data: students.map(toStudentResponse) });
    }

    async getById(req: Request, res: Response): Promise<Response> {
        const id = String(req.params.id);
        const { student, ratings } = await this.getStudentUseCase.execute(id);

        return res
            .status(200)
            .json({ data: { ...toStudentResponse(student), ratings } });
    }

    // GET /me: o próprio estudante, identificado pelo token
    async me(req: Request, res: Response): Promise<Response> {
        const { studentId } = getAuth(res);
        const { student, ratings } =
            await this.getStudentUseCase.execute(studentId);

        return res
            .status(200)
            .json({ data: { ...toStudentResponse(student), ratings } });
    }

    async update(req: Request, res: Response): Promise<Response> {
        const id = String(req.params.id);
        const { name, email, lichessUser } = req.body;

        const updatedStudent = await this.updateStudentUseCase.execute({
            id,
            name,
            email,
            lichessUser,
        });

        return res.status(200).json({
            message: 'Estudante atualizado com sucesso!',
            data: toStudentResponse(updatedStudent),
        });
    }

    async changeRole(req: Request, res: Response): Promise<Response> {
        const { studentId: actorId } = getAuth(res);
        const { role } = req.body as ChangeRoleBody;

        const student = await this.changeStudentRoleUseCase.execute({
            actorId,
            studentId: String(req.params.id),
            role,
        });

        return res.status(200).json({
            message: 'Perfil atualizado com sucesso!',
            data: toStudentResponse(student),
        });
    }

    async delete(req: Request, res: Response): Promise<Response> {
        const id = String(req.params.id);
        await this.deleteStudentUseCase.execute(id);
        return res.status(204).send();
    }
}
