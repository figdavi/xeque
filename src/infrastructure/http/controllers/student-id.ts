import { Request, Response } from 'express';
import { getAuth } from '@infrastructure/http/middlewares/authenticate';

// De quem são os repertórios desta requisição?
//   /students/:studentId/...  (rotas de ADMIN) -> o estudante da URL
//   /me/...                   (rotas do dono)  -> quem está logado (token)
// Nas rotas /me não existe :studentId, então ninguém consegue mexer nos
// repertórios de outra pessoa trocando o id na URL.
export function getStudentId(req: Request, res: Response): string {
    if (req.params.studentId) {
        return String(req.params.studentId);
    }
    return getAuth(res).studentId;
}
