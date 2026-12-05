import { ListStudentsUseCase } from '@application/use-cases/list-students';
import { GetStudentUseCase } from '@application/use-cases/get-student';
import { UpdateStudentUseCase } from '@application/use-cases/update-student';
import { DeleteStudentUseCase } from '@application/use-cases/delete-student';
import { ChangeStudentRoleUseCase } from '@application/use-cases/change-student-role';
import { StudentController } from '@infrastructure/http/controllers/student.controller';
import {
    lichessGateway,
    refreshTokenRepository,
    studentRepository,
} from '@main/factories/repositories';

export function makeStudentController(): StudentController {
    const listStudentsUseCase = new ListStudentsUseCase(studentRepository);
    const getStudentUseCase = new GetStudentUseCase(
        studentRepository,
        lichessGateway,
    );
    const updateStudentUseCase = new UpdateStudentUseCase(
        studentRepository,
        lichessGateway,
    );
    const deleteStudentUseCase = new DeleteStudentUseCase(studentRepository);
    const changeStudentRoleUseCase = new ChangeStudentRoleUseCase(
        studentRepository,
        refreshTokenRepository,
    );

    return new StudentController(
        listStudentsUseCase,
        getStudentUseCase,
        updateStudentUseCase,
        deleteStudentUseCase,
        changeStudentRoleUseCase,
    );
}
