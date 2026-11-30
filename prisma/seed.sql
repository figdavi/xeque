-- Dados de exemplo para desenvolvimento e demonstração (todos fictícios).
--
-- Rode depois das migrações (npm run db:migrate) e, de preferência, depois
-- de importar o catálogo (npm run openings:sync):
--
--   docker exec -i xeque-postgres psql -U xeque -d xeque -v ON_ERROR_STOP=1 < prisma/seed.sql
--
-- Pode rodar várias vezes (idempotente): ids fixos + ON CONFLICT DO NOTHING.
--
-- Contas (senhas só para desenvolvimento local):
--   ana@example.com   / xeque-demo-123   -> STUDENT
--   admin@example.com / xeque-admin-123  -> ADMIN
--
-- As contas usam bots públicos do Lichess (maia9 e maia1, contas de pesquisa,
-- não de pessoas), então ratings e placares mostram números reais.
-- password_hash é o hash bcrypt (custo 10) das senhas acima: a senha em
-- texto nunca é guardada.

BEGIN;

-- Estudantes
INSERT INTO students (id, name, email, lichess_user, password_hash, role, created_at, updated_at) VALUES
    ('11111111-1111-4111-8111-111111111111', 'Ana Teste', 'ana@example.com', 'maia9',
        '$2b$10$Wnab9QeOAIPkh6ZggFotMuJsVxVIbJfHBmHln8y2cuKnjBmJQCCWC', 'STUDENT', now(), now()),
    ('22222222-2222-4222-8222-222222222222', 'Admin Demo', 'admin@example.com', 'maia1',
        '$2b$10$AUiFi65Z7tkDYl9QYzhDUu98FtmOLGcAyjjl.WpdFV1RaARt3aiLK', 'ADMIN', now(), now())
ON CONFLICT DO NOTHING;

-- Repertórios da Ana
INSERT INTO repertoires (id, student_id, name, color, created_at, updated_at) VALUES
    ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Pretas – principal',  'black', now(), now()),
    ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'Brancas – principal', 'white', now(), now())
ON CONFLICT DO NOTHING;

-- Linhas (respeitam a regra "uma resposta por posição" em cada repertório).
-- moves é SAN; uci são os mesmos lances em UCI, separados por espaço.
INSERT INTO repertoire_lines (id, repertoire_id, moves, uci, notes, created_at, updated_at) VALUES
    -- Pretas – principal
    ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001',
        ARRAY['e4', 'e5'], 'e2e4 e7e5',
        'Aberta clássica', now(), now()),
    ('bbbbbbbb-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001',
        ARRAY['d4', 'd5'], 'd2d4 d7d5',
        '', now(), now()),

    -- Brancas – principal
    ('bbbbbbbb-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000002',
        ARRAY['e4', 'e5', 'Nf3'], 'e2e4 e7e5 g1f3',
        '', now(), now()),
    ('bbbbbbbb-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000002',
        ARRAY['e4', 'c5', 'Nf3'], 'e2e4 c7c5 g1f3',
        'Siciliana aberta', now(), now())
ON CONFLICT DO NOTHING;

-- Liga cada linha de exemplo à abertura mais específica do catálogo
-- (mesma regra da API). Se o catálogo ainda não foi importado com
-- `npm run openings:sync`, não faz nada; rodar o seed de novo depois preenche.
UPDATE repertoire_lines AS line
SET opening_id = (
    SELECT opening.id
    FROM openings AS opening
    WHERE line.uci = opening.uci
       OR line.uci LIKE opening.uci || ' %'
    ORDER BY length(opening.uci) DESC
    LIMIT 1
)
WHERE line.opening_id IS NULL
  AND line.id::text LIKE 'bbbbbbbb-%';

COMMIT;
