# Histórico de mudanças

## Ajuste de documentação · 30/11/2026

| Arquivo | Modificação | Antes | Depois |
| --- | --- | --- | --- |
| `README.md` | Seção Propósito e aviso de riscos. | A introdução descrevia o fluxo e o estado da integração. | O README também explica por que a extensão existe e registra que o uso e o risco de penalidades na conta são de responsabilidade do usuário. |
| `CHANGELOG.md` | Registro do ajuste documental. | O histórico terminava na entrega da versão 0.2.0. | O histórico identifica a mudança no README. |

**Validação.** Propósito e aviso conferidos no README. A extensão continua na versão 0.2.0.

## 0.2.0 · 30/11/2026

| Arquivo | Modificação | Antes | Depois |
| --- | --- | --- | --- |
| `manifest.json` | Atualização da versão. | Manifesto identificava a versão 0.1.0. | Manifesto identifica a versão 0.2.0. |
| `popup.html` | Cabeçalho com identidade visual. | Título simples. | Título e marca circular de captura. |
| `options.html` | Cabeçalho com identidade visual. | Título simples. | Título e marca circular de captura. |
| `ui.css` | Paleta, marca e foco de teclado. | Paleta azul e verde. | Painéis escuros, destaque âmbar, marca vermelha e foco visível. |
| `README.md` | Reorganização da documentação. | Instruções em um único arquivo de instalação. | Página inicial com fluxo, exemplo e links para guias. |
| `docs/USO.md` | Guia de instalação, uso e solução de problemas. | Instruções resumidas no README anterior. | Passos por etapa e tabela de mensagens. |
| `docs/INTEGRACAO.md` | Referência técnica e critérios de validação. | Mapeamento resumido no README anterior. | Tabela de seletores, fluxo de confirmação e roteiro de testes. |
| `AGENTS.md` | Processo para atualizações. | Histórico por arquivo ainda indefinido. | Cada entrega inclui antes, depois e validação no mesmo diretório. |
| `CHANGELOG.md` | Histórico versionado. | A versão inicial não tinha histórico por arquivo. | As mudanças são registradas por versão. |

**Validação.** Sintaxe de JavaScript e do manifesto, integridade do ZIP, links internos e simulação de fila. A sessão autenticada do jogo segue pendente.

## 0.1.0 · 30/11/2026

| Arquivo | Modificação | Antes | Depois |
| --- | --- | --- | --- |
| `manifest.json` | Manifest V3 com escopo do jogo e do guia. | Ainda não havia extensão. | Chrome carrega o painel e injeta o código nas páginas previstas. |
| `core.js` | Importador e regras de elegibilidade. | Seleção manual das espécies. | Fila crescente por nível com deduplicação e exclusão dos registros semanais. |
| `guide.js` | Leitura da tabela pública. | Catálogo consultado em outra aba. | Espécie, região e nível são importados para as opções locais da extensão. |
| `game.js` | Controle da navegação e confirmação. | Troca manual de hunt. | A fila avança após o registro da espécie no Top Catch. |
| `popup.html` e `popup.js` | Ações e status. | Ainda não havia painel. | Importar catálogo, iniciar, acompanhar e pausar pela barra do Chrome. |
| `options.html` e `options.js` | Preferências e seletores da interface. | Ainda não havia configuração. | Milestone opcional e controles do jogo configuráveis. |
| `ui.css` | Estilos compartilhados. | Ainda não havia tema. | Painel e opções com estilo integrado. |
| `README.md` | Instruções iniciais. | Ainda não havia manual. | Instalação, mapeamento e responsabilidades do VIP documentados. |
