# GPS do Vendedor — MVP interno (Versão 0)

Ferramenta interna da NEE Marketing para validar se a IA consegue analisar
reuniões comerciais reais e gerar orientações úteis para os vendedores. Este é
o **primeiro escopo** descrito no plano de validação: plataforma web +
análise pós-reunião ("Replay da Venda"). Não inclui pagamentos, app mobile,
extensão do Meet, CRM ou qualquer coisa voltada a comercialização — isso vem
depois de validar a inteligência do produto.

## Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind CSS
- **Prisma 6** + PostgreSQL
- **NextAuth (Auth.js v5)** — login por e-mail/senha, uso interno
- **OpenAI Whisper** — transcrição de áudio/vídeo
- **Anthropic Claude** — diarização assistida (heurística) e análise
  estruturada da reunião (Replay da Venda)

## O que o MVP faz

1. Cadastro da **Skill Comercial**: empresa, produto(s), cliente ideal (ICP),
   roteiro comercial e banco de objeções — é o contexto que a IA usa para
   analisar qualquer reunião.
2. Upload de uma reunião: áudio, vídeo, **ou** transcrição já pronta.
3. Pipeline automático:
   - Transcrição via Whisper (quando é áudio/vídeo);
   - Separação em turnos Vendedor/Cliente (diarização assistida por IA —
     ver limitação abaixo);
   - Análise estruturada via Claude, usando o contexto da Skill Comercial.
4. **Replay da Venda**: nota geral, pontuação por etapa (10 etapas fixas),
   acertos e erros com timestamp, objeções detectadas, termômetro de
   fechamento (10 critérios com peso, conforme o plano de validação),
   indicação se é o momento da oferta, o que falta descobrir, próximo
   movimento, plano de evolução e resumo para follow-up.
5. Histórico de reuniões com marcação de resultado (Ganha / Perdida / Em
   negociação) — base para medir evolução dos vendedores e conversão nos
   ciclos de teste descritos no plano (retrospectivo, pós-reunião, ao vivo,
   impacto comercial).

## Limitações conhecidas desta versão

- **Diarização não é acústica.** O Whisper não identifica quem fala; o
  sistema pede para o Claude inferir os turnos Vendedor/Cliente a partir do
  conteúdo da conversa (heurística). Funciona bem na maioria dos casos, mas
  pode errar em reuniões com muitas interrupções. Para diarização acústica
  real, trocar por um provedor com diarização nativa (AssemblyAI, Deepgram)
  é o próximo passo natural.
- **Armazenamento de uploads**: em disco local por padrão (`UPLOAD_DIR`).
  Quando `BLOB_READ_WRITE_TOKEN` está configurado (Vercel Blob), o app usa
  Blob storage automaticamente em vez do disco — necessário em deploys
  serverless como a Vercel, onde o filesystem não é persistente entre
  invocações.
- O pipeline (transcrição + análise) roda de forma síncrona dentro da
  server action de upload — para reuniões longas isso pode levar alguns
  minutos e prende a requisição. Não há fila de processamento em background
  nesta versão. Na Vercel isso também esbarra no limite de duração da
  function: configuramos `maxDuration = 300` (5 min) nas rotas do pipeline,
  mas o **plano Hobby ignora esse valor e trava em 60s** — reuniões de áudio
  longas só são confiáveis no plano Pro. Transcrição já pronta (texto colado)
  não tem esse risco.
- Sem multi-tenant/permissões por papel — qualquer usuário logado vê todas
  as skills e reuniões (adequado para o uso interno da agência no MVP).

## Setup local

```bash
npm install
cp .env.example .env   # preencha DATABASE_URL, AUTH_SECRET, OPENAI_API_KEY, ANTHROPIC_API_KEY
npm run db:migrate      # cria as tabelas
npm run db:seed         # cria o primeiro usuário (ver SEED_USER_* no .env)
npm run dev
```

Gerar um `AUTH_SECRET`: `openssl rand -base64 32`.

### Scripts

- `npm run dev` — ambiente de desenvolvimento
- `npm run build` / `npm run start` — build e execução em produção
- `npm run db:migrate` — aplica migrations do Prisma
- `npm run db:push` — sincroniza o schema sem criar migration (prototipagem)
- `npm run db:seed` — cria o usuário inicial definido em `.env`
- `npm run lint` — ESLint

## Fluxo de uso

1. Login com o usuário criado pelo seed.
2. **Skill Comercial** → cadastrar a empresa, pelo menos um produto, o ICP,
   o roteiro comercial e o banco de objeções.
3. **Nova Análise** → selecionar a skill/produto, enviar áudio, vídeo ou
   colar a transcrição da reunião.
4. Aguardar o processamento (status "Transcrevendo" → "Analisando") e ver o
   **Replay da Venda**.
5. Marcar o resultado da reunião (Ganha / Perdida / Em negociação) para
   alimentar as métricas do Dashboard e os ciclos de teste do plano de
   validação.

## Deploy (Vercel + Neon)

Passo a passo para colocar no ar num link acessível, sem rodar na máquina de
ninguém. Leva uns 10 minutos e não precisa mexer em código.

**1. Banco de dados — [Neon](https://neon.tech)**
1. Crie uma conta grátis e um novo projeto (região `us-east` ou mais perto
   dos usuários).
2. Na tela do projeto, copie a **connection string "Pooled connection"** →
   isso vira `DATABASE_URL`.
3. Copie também a **"Direct connection"** (sem o `-pooler` no host) → isso
   vira `DIRECT_URL`. O Prisma usa a pooled para o app e a direta só para
   rodar migrations.

**2. Deploy — [Vercel](https://vercel.com)**
1. Crie uma conta (dá para logar com a conta do GitHub da organização
   `neemarketing`) e clique em **Add New → Project**.
2. Importe o repositório `neemarketing/gps-do-vendedor`. Como o branch
   `claude/gps-vendedor-mvp-ydmx6i` é o branch padrão do repositório, a
   Vercel já vai propor ele — mantenha.
3. Em **Environment Variables**, adicione:
   - `DATABASE_URL` e `DIRECT_URL` → os dois valores do Neon (passo 1)
   - `AUTH_SECRET` → gere com `openssl rand -base64 32`
   - `OPENAI_API_KEY` → chave da OpenAI
   - `ANTHROPIC_API_KEY` → chave da Anthropic
   - `SEED_USER_EMAIL`, `SEED_USER_PASSWORD`, `SEED_USER_NAME` → login do
     primeiro usuário
4. Clique em **Deploy**. A primeira build cria o client do Prisma
   automaticamente (`postinstall`), mas **as tabelas ainda não existem** —
   isso é o próximo passo.

**3. Habilitar upload de áudio/vídeo — Vercel Blob**
1. No projeto já criado, vá em **Storage → Create Database → Blob**.
2. Conecte o Blob Store ao projeto — a Vercel preenche
   `BLOB_READ_WRITE_TOKEN` sozinha e já reimplanta.
3. Sem isso, upload de transcrição em texto ainda funciona; áudio/vídeo não.

**4. Criar as tabelas e o primeiro usuário**
Rode isto uma vez, da sua máquina, apontando para o banco do Neon (troque
pelos valores reais copiados no passo 1):
```bash
DATABASE_URL="postgresql://...neon-pooled..." \
DIRECT_URL="postgresql://...neon-direct..." \
npx prisma migrate deploy

DATABASE_URL="postgresql://...neon-pooled..." \
SEED_USER_EMAIL="admin@nee.com.br" SEED_USER_PASSWORD="escolha-uma-senha" \
npx tsx prisma/seed.ts
```

Pronto — o link do projeto na Vercel (`https://SEU-PROJETO.vercel.app`) já
está no ar com login funcionando.

**Depois de qualquer mudança no código**: só dar push no branch — a Vercel
reimplanta sozinha. Se mudar o `schema.prisma`, rodar `prisma migrate dev`
localmente para gerar a migration e commitar a pasta `prisma/migrations/`;
o `npx prisma migrate deploy` do passo 4 aplica migrations novas contra o
banco de produção quando necessário.

## Próximos passos (fora do escopo deste MVP)

Conforme o plano de validação: Versão 1 (copiloto manual ao vivo, sem
extensão), depois Versão 2 (extensão do Google Meet). Comercialização,
multi-tenant, planos, marketplace e integrações de CRM só entram depois que
o mecanismo estiver validado com dados reais (ver critérios de validação no
plano).
