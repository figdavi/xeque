import { Router } from 'express';
import { makeStudentController } from '@main/factories/make-student-controller.factory';
import { validate } from '@infrastructure/http/middlewares/validate';
import {
    changeRoleBody,
    idParams,
    updateStudentBody,
} from '@infrastructure/http/validation/schemas';

// Gestão de estudantes: só ADMIN (authenticate + authorize em server.ts).
// O cadastro de novos estudantes é público, em POST /auth/register.
export const studentRoutes = Router();
const studentController = makeStudentController();

studentRoutes.get('/', (req, res) => {
    return studentController.list(req, res);
});

studentRoutes.get('/:id', validate({ params: idParams }), (req, res) => {
    return studentController.getById(req, res);
});

studentRoutes.put(
    '/:id',
    validate({ params: idParams, body: updateStudentBody }),
    (req, res) => {
        return studentController.update(req, res);
    },
);

studentRoutes.patch(
    '/:id/role',
    validate({ params: idParams, body: changeRoleBody }),
    (req, res) => {
        return studentController.changeRole(req, res);
    },
);

studentRoutes.delete('/:id', validate({ params: idParams }), (req, res) => {
    return studentController.delete(req, res);
});
