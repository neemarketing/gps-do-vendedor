# CHANGELOG — V4 → V5

Build anterior: `20260920v4`. Build atual: `20260920v5`.

A V4 recebida já implementava a maior parte do briefing "Acessando o Invisível — Minha Jornada" (paleta editorial, shell mobile-first com bottom nav de 3 itens, player customizado, Jornada em capítulos, Diário editorial, PWA versionado). Este ciclo foi uma auditoria linha a linha contra os 38 pontos do briefing, corrigindo lacunas e reforçando o acabamento "estúdio de product design premium". Não houve reescrita — apenas correções e adições cirúrgicas sobre o código existente.

## Corrigido

- **Paleta fora do padrão especificado**: `--gold-2` estava em `#D7BE87`; o briefing pede `#E4D2A6` exatamente. Corrigido e propagado para os usos diretos em hexadecimal que deveriam ser esse mesmo tom (eyebrow do Dia, label do player, itálico do headline da Home).
- **Contraste abaixo de AA**: `--muted` (`#766E64` → `4.45:1` sobre o fundo, abaixo do mínimo de `4.5:1` para texto normal) e o dourado usado em textos pequenos (`section-label`, `section-number`, status na Jornada, "guardar" no Diário) mediam `2.6:1`, bem abaixo do exigido. Criado o token `--gold-text` (`#7F6434`) para texto pequeno sobre fundo claro, mantendo `--gold` intacto para ícones, bordas e botões. Números dos passos do Dia (`day-step`) também ajustados. Todas as combinações reauditadas (ver relatório de QA).
- **Ícone improvisado com risco de emoji**: o "favoritar" do Diário usava os caracteres `♥`/`♡` e a carta selada usava `✦` — o briefing proíbe emoji e glifos avulsos como ícone. Ambos substituídos por SVG inline no mesmo estilo outline já usado no resto do app.
- **Botão do player abaixo do mínimo de toque**: em telas ≤420px, `back15`/`forward15` encolhiam para 46px, abaixo dos 48px mínimos exigidos. Removida a regra que encolhia — o player mantém 48px (secundários) / 58px (play) em qualquer largura.
- **Imagem do herói cortando texto de forma acidental**: `banner.webp` era uma peça de divulgação larga (2000×590px) com textos ("ACESSANDO O INVISÍVEL", "SUA JORNADA COMEÇA AGORA"...) — ao aplicar `background-size:cover` num contêiner estreito de celular, o corte caía em cima do texto e aparecia como fragmentos ilegíveis ("NDO", "VEL", "ACORA") no Login e na Home. Reexportada a mesma imagem contendo somente a cena do portal/caminho dourado (sem nenhum texto), então nenhum corte em nenhuma largura pode voltar a expor texto cortado. Efeito colateral positivo: arquivo caiu de 177KB para 57KB.

## Adicionado (lacunas do briefing que a V4 ainda não cobria)

- **Workbook com o 4º campo que faltava**: o briefing pede Percebi / Aprofundamento / **O que quero guardar** / Ação. A V4 já reservava a chave `keep` no armazenamento e na migração de dados antigos, mas a pergunta nunca aparecia na tela. Campo adicionado no fluxo do Dia e no Livro da Jornada gerado.
- **Dia 21 reestruturado como chegada**: a carta do Dia 01 e a pergunta "O que mudou?" agora abrem o Dia 21 logo após o cabeçalho — antes de ouvir o áudio e responder o restante —, como pede o briefing ("Você chegou" → carta → o que mudou → só depois o resto). Antes, a carta reaparecia misturada no meio do bloco de reflexão padrão.
- **Diário com seção fixa de favoritos**: criada a seção "Percepções que quero guardar", com rolagem horizontal, mostrando os trechos favoritados acima da lista/busca — antes só existia um filtro que substituía a lista inteira, sem uma seção própria como pedido.
- **Barra do player redesenhada**: a régua de progresso era um `<input type=range>` nativo sem preenchimento visível. Agora tem trilho preenchido customizado (dourado sobre a base escura) via CSS + JS, mantendo o `<audio>` real por baixo como mecanismo confiável — nada mudou na lógica de seek/velocidade/retomada.
- **Livro da Jornada com dois botões distintos**: "Visualizar" (abre sem imprimir) e "Salvar como PDF" (abre e já aciona a caixa de impressão) — antes era um único botão que sempre acionava a impressão. A página do livro também ganhou um botão flutuante de apoio ("Salvar como PDF / Imprimir") disponível nos dois casos, e uma seção "Percepções / O que quis guardar" reunindo os trechos favoritados do Diário.
- **Carta do Dia 01 com selo**: depois de escrita, o campo deixa de ficar sempre aberto — vira um resumo "Sua carta está guardada" com um `<details>` "Ver ou editar minha carta", em vez do texto completo sempre visível ao lado da confirmação.
- **Tipografia editorial de verdade**: `--serif` trocou de `Georgia` (fonte de sistema) para `Cormorant Garamond` via Google Fonts (com `Georgia` como fallback), carregada com `preconnect` + `font-display:swap` para não pesar no carregamento.
- **Rótulo do Dia 07**: "MARCO" → "MARCO 02", conforme o mock literal do briefing.
- **`dayTopics` em `config.js`**: estrutura pronta (vazia) para receber o título real de cada dia assim que alguém ouvir os áudios — ver `README-INSTALACAO.md`.

## Removido

- **Bloco extra na Home** ("Para lembrar", com a última reflexão do Diário): o briefing é literal sobre a Home ter só herói + progresso, terminando em "FIM." — o bloco foi retirado para não competir com a leitura de "isto é tudo que você precisa fazer agora".
- **`assets/img/portal.png`** (1,8MB, não referenciado em nenhum lugar do código) fora do pacote final — peso morto.

## Versionamento

Todos os nomes de arquivo, o cache do Service Worker, a chave de reset de cache no `localStorage` e o parâmetro `?build=` avançaram de `20260920v4` para `20260920v5`. `STORAGE_KEY`/`STATE_VERSION` (dados da aluna) **não mudaram** — não havia necessidade de migração, e os registros de V2/V3/V4 continuam sendo lidos normalmente.
