// Um refresh token emitido no login. Guardamos só o hash do token:
// o valor original fica apenas com o cliente.
export interface RefreshToken {
    id: string;
    studentId: string;
    tokenHash: string;
    expiresAt: Date;
}
