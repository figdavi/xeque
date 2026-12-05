import { env } from '@main/config/env';
import { createPrismaClient } from '@infrastructure/database/prisma/client';

// Promove um estudante já cadastrado a ADMIN. Resolve o "ovo e a galinha":
// pela API, só um ADMIN pode mudar perfis, então o primeiro precisa ser
// criado por fora, por quem tem acesso ao servidor.
//
// Uso: npm run admin:promote -- email@exemplo.com

async function main() {
    const email = process.argv[2];
    if (!email) {
        console.error('Uso: npm run admin:promote -- <email>');
        process.exit(1);
    }

    const prisma = createPrismaClient(env.DATABASE_URL);
    try {
        const student = await prisma.student.findUnique({ where: { email } });
        if (!student) {
            console.error(`Nenhum estudante com o e-mail ${email}.`);
            process.exit(1);
        }

        await prisma.student.update({
            where: { email },
            data: { role: 'ADMIN' },
        });
        // força um novo login, para o token já sair com o perfil ADMIN
        await prisma.refreshToken.deleteMany({
            where: { studentId: student.id },
        });

        console.log(`${student.name} (${email}) agora é ADMIN.`);
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error) => {
    console.error('Erro ao promover estudante:', error);
    process.exit(1);
});
