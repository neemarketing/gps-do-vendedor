# Minha Jornada — Acessando o Invisível — V5

Interface de alunas da jornada "Acessando o Invisível" (Elis Rovenia). PWA estático (HTML/CSS/JS puro, sem build step), pensado para hospedagem na Hostinger, fora do app Next.js deste repositório.

## Por que este projeto está dentro do repositório `gps-do-vendedor`

Este repositório é do produto interno "GPS do Vendedor" (Next.js/Prisma), sem relação com a jornada da Elis. Não existe, no momento, um repositório GitHub próprio para `apostolaelisrovenia.com.br` nas contas conectadas a este ambiente. Para não perder o versionamento do trabalho, o projeto foi colocado isolado em `elis-rovenia-jornada/`, na raiz, sem tocar em nada de `src/`, `prisma/` ou no restante do app Next.js. Recomenda-se criar um repositório dedicado para este produto assim que possível.

## Instalação na Hostinger

1. Faça backup da pasta `public_html/alunos` atual.
2. Apague os arquivos antigos da **raiz** de `public_html/alunos` (`index.html`, `app-v3*`/`app-v4*`, `sw-v3*`/`sw-v4*`, CSS antigo, `manifest.webmanifest`, `.htaccess`) — arquivos de build antigos soltos na mesma pasta confundem o cache do navegador. **NÃO apague a pasta `assets/audio/`** — é lá que estão os 21 áudios reais já publicados, e este pacote não os inclui. Apagar essa pasta por engano exige reenviar os 21 arquivos manualmente.
3. Copie o conteúdo desta pasta (`elis-rovenia-jornada/`, exceto `docs/`) diretamente para dentro de `public_html/alunos`. O ZIP de entrega não inclui `assets/audio/` — copiar por cima não afeta os áudios já publicados.
4. Confirme que os 21 áudios reais (`dia-01.mp3` … `dia-21.mp3`) continuam em `public_html/alunos/assets/audio/`.
5. Confirme que a raiz de `public_html/alunos` contém: `index.html`, `app-v5-20260920.css`, `app-v5-20260920.js`, `config-v5-20260920.js`, `sw-v5-20260920.js`, `manifest.webmanifest`, `.htaccess` e a pasta `assets/`.
6. Acesse `https://apostolaelisrovenia.com.br/alunos/?build=20260920v5` para o primeiro teste.
7. No primeiro acesso à V5, o app limpa apenas caches e service workers antigos no navegador — os registros da aluna já salvos (progresso, respostas, Diário, carta) são preservados automaticamente.
8. Teste no celular: Login → Hoje → Dia 01 → tocar áudio → pausar → escrever reflexão → sair e voltar → confirmar que salvou → concluir o dia → Jornada → Diário.

## Arquivos versionados (v5) — por quê

Os arquivos usam sufixo `app-v5-20260920` em vez de nomes fixos (`app.css`/`app.js`). Isso é proposital: o histórico deste produto registra cache antigo como problema recorrente em hospedagem compartilhada. Trocar o nome do arquivo a cada versão garante que o navegador busque o arquivo novo mesmo que a Hostinger sirva cache agressivo por conta própria. O Service Worker também usa um nome de cache versionado (`elis-v5-20260920`) e apaga versões antigas automaticamente na ativação.

Ao publicar uma próxima versão, gere um novo sufixo de data/versão e atualize as referências em `index.html`, `sw-*.js` (lista `CORE` e `CACHE`) e `.htaccess` (blocos `FilesMatch`) — como foi feito na migração V4 → V5.

## Preencher os títulos reais dos 21 dias (pendência intencional)

Os áudios reais não estavam disponíveis neste ambiente (nem no pacote, nem por acesso à internet ao site de produção), e o briefing pede explicitamente para **não inventar** tema de áudio que não foi ouvido. Por isso:

- Os Dias 01, 07 e 21 mantêm os títulos de marco já existentes no projeto (Abertura, Ponto de Discernimento, Encerramento).
- Os demais dias (02–06, 08–20) continuam mostrando fase + duração como identificação, sem título fabricado.
- Foi criado o campo `dayTopics` em `config-v5-20260920.js`, hoje vazio. Basta preencher, por exemplo:

  ```js
  dayTopics: {
    3: 'Direção, emoção ou pressa?',
    4: 'O que o silêncio revela'
  }
  ```

  Assim que alguém ouvir o áudio real de cada dia e definir o título fiel ao conteúdo, o app passa a exibir esse título automaticamente na Jornada e no topo do Dia — sem precisar tocar em nenhum código. O mesmo vale para a pergunta de "Aprofunde": hoje ela é genérica por fase (4 variações), e pode receber uma pergunta específica por dia futuramente no mesmo arquivo de configuração, se desejado (exigiria uma pequena extensão do `config.js` e da função `reflectionFields` em `app-v5-20260920.js`).

## Vídeos especiais (Dia 01 / 07 / 21)

Preencha `specialVideos` em `config-v5-20260920.js` com o link do YouTube/Vimeo (ou arquivo `.mp4`) quando houver aula em vídeo daquele dia. Deixe em branco (`''`) para não exibir nada — o app já trata isso automaticamente.

## `preview.html` não vai para produção

`preview.html` cria uma sessão de teste falsa (aluna "Nicolas") instantaneamente, sem passar pelo login — é só uma ferramenta de desenvolvimento. O ZIP de entrega (`entrega/`) não o inclui de propósito: publicá-lo em `public_html/alunos/preview.html` deixaria qualquer visitante criar uma sessão de teste em produção. Ele continua disponível aqui no código-fonte (`elis-rovenia-jornada/preview.html`) para revisões locais da equipe.

## Prévia local (sem precisar subir para a Hostinger)

Abra `preview.html` num navegador servido via `http://` (não `file://`, pois Service Worker e `fetch` exigem um servidor). Por exemplo:

```
python3 -m http.server 8000
```

e acesse `http://localhost:8000/preview.html` — ele cria uma aluna de teste e entra direto na Home. Use para revisões rápidas antes de publicar.

## Login ainda é local

Como já documentado nas versões anteriores, o login apenas identifica a aluna neste dispositivo (nome + e-mail), sem validar a compra na Kiwify. Autenticação real e sincronização entre aparelhos exigem uma etapa futura de backend (ex.: Supabase Auth + webhook Kiwify + banco com RLS) — fora do escopo deste pacote, que é 100% front-end estático.
