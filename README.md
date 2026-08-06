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
- **Armazenamento local em disco** (`UPLOAD_DIR`, padrão `./uploads`). Ótimo
  para rodar em um servidor Node persistente. **Não funciona em deploy
  serverless (ex: Vercel)** porque o filesystem não é persistente entre
  invocações — nesse caso é necessário trocar por um storage externo (S3 ou
  equivalente) antes de ir para produção.
- O pipeline (transcrição + análise) roda de forma síncrona dentro da
  server action de upload — para reuniões longas isso pode levar alguns
  minutos e prende a requisição. Não há fila de processamento em background
  nesta versão.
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

## Próximos passos (fora do escopo deste MVP)

Conforme o plano de validação: Versão 1 (copiloto manual ao vivo, sem
extensão), depois Versão 2 (extensão do Google Meet). Comercialização,
multi-tenant, planos, marketplace e integrações de CRM só entram depois que
o mecanismo estiver validado com dados reais (ver critérios de validação no
plano).
