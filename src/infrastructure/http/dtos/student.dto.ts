import { Role, Student } from '@domain/entities/student';

// DTO de saída: a ÚNICA forma de um estudante virar JSON na API.
// Lista os campos permitidos um a um (whitelist). Campos novos da entidade,
// como passwordHash, ficam de fora até alguém incluí-los aqui de propósito.
export interface StudentResponseDTO {
    id: string;
    name: string;
    email: string;
    lichessUser: string;
    role: Role;
}

export function toStudentResponse(student: Student): StudentResponseDTO {
    return {
        id: student.id,
        name: student.name,
        email: student.email,
        lichessUser: student.lichessUser,
        role: student.role,
    };
}
