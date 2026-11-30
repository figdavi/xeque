import { ValidationError } from '@domain/errors/app.error';

// Perfis de acesso (RBAC). Todo cadastro começa como STUDENT;
// só um ADMIN pode mudar o perfil de alguém.
export const ROLES = ['STUDENT', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

interface StudentProps {
    name: string;
    email: string;
    lichessUser: string; // Acoplamento?
    passwordHash: string; // hash bcrypt, nunca a senha em texto
    role: Role;
}

export class Student {
    private props: StudentProps;
    private _id: string;

    // id só é passado ao reconstruir um estudante que já existe (ex.: lido do banco)
    constructor(props: StudentProps, id?: string) {
        this.validate(props);
        this._id = id ?? crypto.randomUUID();
        this.props = props;
    }

    // senha e perfil não mudam por aqui: o perfil tem o seu próprio método
    update(
        changes: Partial<Pick<StudentProps, 'name' | 'email' | 'lichessUser'>>,
    ): void {
        const next: StudentProps = {
            name: changes.name ?? this.props.name,
            email: changes.email ?? this.props.email,
            lichessUser: changes.lichessUser ?? this.props.lichessUser,
            passwordHash: this.props.passwordHash,
            role: this.props.role,
        };
        this.validate(next);
        this.props = next;
    }

    changeRole(role: Role): void {
        this.props = { ...this.props, role };
    }

    private validate(props: StudentProps): void {
        if (!props.name) {
            throw new ValidationError('Nome do estudante é obrigatório.');
        }
        if (!props.email) {
            throw new ValidationError('E-mail do estudante é obrigatório.');
        }
        if (!props.lichessUser) {
            throw new ValidationError('Usuário do Lichess é obrigatório.');
        }
        if (!props.passwordHash) {
            throw new ValidationError('Senha do estudante é obrigatória.');
        }
        if (!ROLES.includes(props.role)) {
            throw new ValidationError(`Perfil inválido: ${props.role}.`);
        }
    }

    get id() {
        return this._id;
    }

    get name() {
        return this.props.name;
    }

    get email() {
        return this.props.email;
    }

    get lichessUser() {
        return this.props.lichessUser;
    }

    get passwordHash() {
        return this.props.passwordHash;
    }

    get role() {
        return this.props.role;
    }
}
