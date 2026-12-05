import { Router } from 'express';
import { makeStudentController } from '@main/factories/make-student-controller.factory';
import { makeRepertoireController } from '@main/factories/make-repertoire-controller.factory';
import { makeRepertoireLineController } from '@main/factories/make-repertoire-line-controller.factory';
import { authenticate } from '@main/factories/authenticate.factory';
import { validate } from '@infrastructure/http/middlewares/validate';
import {
    addLineBody,
    createRepertoireBody,
    myLineParams,
    myRepertoireParams,
    updateLineBody,
    updateRepertoireBody,
} from '@infrastructure/http/validation/schemas';

// Rotas do próprio estudante. Todas exigem token, e o estudante é sempre
// quem está logado: os controllers leem o id do token (getStudentId), nunca
// da URL. Repertório ou linha de outra pessoa responde 404.
export const meRoutes = Router();
const studentController = makeStudentController();
const repertoireController = makeRepertoireController();
const repertoireLineController = makeRepertoireLineController();

meRoutes.use(authenticate);

meRoutes.get('/', (req, res) => {
    return studentController.me(req, res);
});

// --- meus repertórios ---
meRoutes.get('/repertoires', (req, res) => {
    return repertoireController.list(req, res);
});

meRoutes.post(
    '/repertoires',
    validate({ body: createRepertoireBody }),
    (req, res) => {
        return repertoireController.create(req, res);
    },
);

meRoutes.get(
    '/repertoires/:repertoireId',
    validate({ params: myRepertoireParams }),
    (req, res) => {
        return repertoireController.getById(req, res);
    },
);

meRoutes.put(
    '/repertoires/:repertoireId',
    validate({ params: myRepertoireParams, body: updateRepertoireBody }),
    (req, res) => {
        return repertoireController.update(req, res);
    },
);

meRoutes.delete(
    '/repertoires/:repertoireId',
    validate({ params: myRepertoireParams }),
    (req, res) => {
        return repertoireController.delete(req, res);
    },
);

// --- linhas dos meus repertórios ---
meRoutes.post(
    '/repertoires/:repertoireId/lines',
    validate({ params: myRepertoireParams, body: addLineBody }),
    (req, res) => {
        return repertoireLineController.add(req, res);
    },
);

meRoutes.put(
    '/repertoires/:repertoireId/lines/:lineId',
    validate({ params: myLineParams, body: updateLineBody }),
    (req, res) => {
        return repertoireLineController.update(req, res);
    },
);

meRoutes.delete(
    '/repertoires/:repertoireId/lines/:lineId',
    validate({ params: myLineParams }),
    (req, res) => {
        return repertoireLineController.delete(req, res);
    },
);

meRoutes.get(
    '/repertoires/:repertoireId/lines/:lineId/stats',
    validate({ params: myLineParams }),
    (req, res) => {
        return repertoireLineController.stats(req, res);
    },
);
