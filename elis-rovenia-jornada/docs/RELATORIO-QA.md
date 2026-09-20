# Relatório de QA — V5

## Método

O ambiente onde este trabalho foi feito não tem acesso de rede a `apostolaelisrovenia.com.br` (proxy de saída bloqueia o domínio), então não foi possível navegar na interface de produção ao vivo como o briefing pede no item introdutório. A auditoria foi feita lendo o código-fonte completo entregue (V4) linha a linha contra os 38 pontos do briefing, e a validação foi feita com um servidor estático local (`python3 -m http.server`) + Chromium via Playwright, automatizando o que puder ser automatizado e revisando visualmente por screenshot o que precisa de olho humano.

Os 21 áudios reais não estavam disponíveis (fora do pacote por tamanho, e sem acesso à produção para baixá-los). Os testes de player usam eventos sintéticos disparados no próprio elemento `<audio>` (via `dispatchEvent`) para validar a lógica de reprodução/seek/velocidade/retomada sem depender de um arquivo de áudio real — nenhum áudio placeholder foi criado ou enviado ao pacote final. Recomenda-se um teste manual de escuta real em produção antes do anúncio oficial da V5 às alunas.

## Suíte automatizada

119 verificações automatizadas, todas passando na última execução:

| Bloco | Cobertura |
|---|---|
| Layout/overflow horizontal | 10 larguras (320/360/375/390/414/430/768/1024/1440/1920) × 7 telas (Home, Jornada, Dia 01, Dia 07, Dia 21, Diário, Minha conta) — nenhuma teve `scrollWidth > innerWidth` |
| Toque mínimo | `back15`/`forward15`/`playPause`/`Concluir dia`/nav inferior ≥ 44–48px em 320px |
| Integridade dos áudios | `<source src>` bate exatamente com `assets/audio/dia-NN.mp3` para os dias 1, 2, 7, 13, 21 |
| Player | formatação de tempo, posição do range em 55%, preenchimento visual (`--p`) da barra, troca de ícone play/pause, ±15s, troca de velocidade (`playbackRate`), estado de conclusão ao terminar, persistência em `localStorage` |
| Workbook | os 4 campos (Percebi/Aprofundamento/Guardar/Ação) salvam e sobrevivem a reload |
| Carta + Dia 21 | selo da carta após salvar, revelação da carta do Dia 01 dentro do bloco de chegada do Dia 21 (antes do áudio/reflexão padrão), persistência de "O que mudou?" |
| Diário | ícone de favorito é SVG (não emoji), seção "Percepções que quero guardar" aparece com o texto certo, busca filtra corretamente |
| Livro da Jornada | não aparece antes da conclusão do Dia 21; aparece com os dois botões distintos; "Visualizar" não aciona impressão automática mas oferece botão manual; "Salvar como PDF" aciona impressão automática; conteúdo inclui a resposta de "O que mudou" do Dia 21 |
| Arquivos estáticos | `index.html`, `app-v5-*.css/js`, `config-v5-*.js`, `sw-v5-*.js`, `manifest.webmanifest` respondem 200 com os nomes versionados corretos |
| Login | visitante novo cai na tela de login; envio vazio não passa (validação HTML5 `required`) |

Script em `docs/qa-test.js` (referência — não faz parte do pacote de produção) caso quiserem reexecutar após mudanças futuras.

## Checklist dos 28 itens do briefing (seção 33)

| # | Item | Status |
|---|---|---|
| 1 | Carregamento | OK — sem erros no console nas navegações testadas |
| 2 | Login | OK — visual refeito, validação de campos obrigatórios |
| 3 | Home | OK — reduzida a herói + progresso único, conforme mock literal |
| 4 | Abrir Dia 01 | OK |
| 5 | Tocar áudio | OK (validado via evento sintético — recomenda-se reconfirmar com arquivo real em produção) |
| 6 | Pausar | OK — posição persiste no `pause` |
| 7 | Seek | OK — arraste do range atualiza `currentTime` e o preenchimento visual |
| 8 | Velocidade | OK — 1x/1.25x/1.5x/2x aplicam `playbackRate` |
| 9 | Salvar resposta | OK — debounce de 300ms, confirmado por reload |
| 10 | Recarregar página | OK |
| 11 | Verificar persistência | OK — `localStorage`, chave/versão inalteradas desde V2 |
| 12 | Concluir dia | OK — atualiza progresso na Home e na Jornada |
| 13 | Jornada | OK — 4 capítulos, timeline, sem 21 cards repetidos |
| 14 | Diário | OK — busca, favoritos, seção de guardados |
| 15 | Favoritos | OK — ícone SVG, seção dedicada |
| 16 | Pesquisa | OK |
| 17 | Carta | OK — selo após salvar; revelação no Dia 21 |
| 18 | Dia 07 | OK — vídeo (se houver) antes do áudio; rótulo "MARCO 02" |
| 19 | Dia 21 | OK — reestruturado como chegada (carta + "o que mudou" antes do restante) |
| 20 | Livro | OK — dois botões, conteúdo completo, só após conclusão do Dia 21 |
| 21 | Mobile 320px | OK — sem overflow, alvo de toque ok |
| 22 | Mobile 390px | OK |
| 23 | Mobile 430px | OK |
| 24 | Tablet (768/1024) | OK |
| 25 | Desktop (1440/1920) | OK |
| 26 | PWA | OK — manifest válido, ícones presentes |
| 27 | Offline shell | Parcial — ver limitações abaixo |
| 28 | Cache update | OK — nome de cache e arquivos avançados para v5; SW antigo é removido na ativação |

**Item 27 (offline shell)**: a lógica do Service Worker está correta por leitura de código (fallback de navegação para `./` em cache, sem interceptar `assets/audio/`, sem fallback de `index.html` para CSS/JS/imagem) e foi mantida sem alterações estruturais — só os nomes/versões avançaram. Não foi possível simular "modo avião" de ponta a ponta neste ambiente (o Chromium headless usado aqui não persiste o cache do Service Worker entre processos da forma como um navegador real faz); recomenda-se um teste manual rápido em modo avião após a publicação.

## Auditoria de contraste (WCAG AA)

Todas as combinações abaixo foram recalculadas (fórmula de luminância relativa WCAG) após os ajustes de paleta:

| Combinação | Antes | Depois |
|---|---|---|
| Texto secundário (`--muted`) sobre fundo | 4.45:1 (reprovado) | 4.95:1 (aprovado) |
| Dourado em rótulos pequenos (eyebrow/section-label/status) sobre fundo claro | 2.63:1 (reprovado) | 4.94:1 (aprovado, novo token `--gold-text`) |
| Número do passo do Dia sobre o círculo | 4.21:1 (reprovado p/ texto normal) | 4.98:1 (aprovado) |
| `--gold-2` sobre fundo escuro (Dia/player) | — | 12.4:1 |
| Texto principal (`--ink`) sobre fundo | 14.1:1 | inalterado |
| Botão primário (texto escuro sobre gradiente dourado) | 6.2–10.3:1 | inalterado |

`--gold` (tom original) foi mantido como está para ícones, bordas, botões e elementos decorativos — não é usado para texto pequeno em nenhum lugar da V5.

## Limitações conhecidas / decisão consciente de não inventar conteúdo

1. **Títulos dos 21 dias e pergunta específica de "Aprofunde"**: o briefing pede para ouvir cada áudio e extrair o tema real, e proíbe explicitamente inventar conteúdo. Os áudios reais não estavam disponíveis neste ambiente. Os Dias 01/07/21 mantiveram seus títulos de marco já existentes; os demais continuam identificados por fase + duração, sem título fabricado. Estrutura pronta em `config.js` (`dayTopics`) para preenchimento posterior sem mexer em código — ver `README-INSTALACAO.md`.
2. **Reprodução real do áudio em produção**: validada por engenharia (eventos sintéticos + inspeção de código), não por audição real dos 21 arquivos, que não fazem parte deste pacote.
3. **Modo avião/offline de ponta a ponta**: validado por leitura de código, não por teste manual em dispositivo real (ver item 27 acima).

Nenhuma dessas três pendências bloqueia a publicação da V5 — nenhuma delas envolve um bug; são, respectivamente, um dado de conteúdo que só a equipe da Elis pode fornecer com fidelidade, e dois testes que dependem de artefatos (áudio real, dispositivo físico) fora deste ambiente.
