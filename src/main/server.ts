import { env } from '@main/config/env';
import { app } from '@main/app';

app.listen(env.PORT, () => {
    console.log(
        `🚀 [server]: Servidor rodando em http://localhost:${env.PORT}`,
    );
});
