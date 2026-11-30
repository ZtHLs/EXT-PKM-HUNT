# 🔴 EXT-PKM HUNT

**Fila de hunts para o Top Catch semanal do PokeIdle.io**

Extensão do Chrome · Manifest V3 · Versão 0.4.0

[Instalar no Chrome](#instalar-no-chrome) · [Usar o modo automático](#usar-o-modo-automático) · [Recarregar a semana](#recarregar-a-semana) · [Integração manual](#integração-manual) · [Resolver problemas](#resolver-problemas)

A extensão consulta o **Mapa** e a aba **Top Catch** da Pokédex na conta aberta. A fila reúne as espécies pendentes nas hunts liberadas e avança na ordem das regiões do jogo. A cada hunt, a extensão aciona **Lançar até Capturar**, o recurso VIP, e confere no Top Catch o que foi registrado.

> **Estado da integração.** A leitura foi implementada com a interface publicada do jogo e validada em simulação. O fluxo completo ainda precisa ser confirmado em uma sessão VIP autenticada. [Termos do PokeIdle.io](https://pokeidle.io/termos)

## Instalar no Chrome

1. Na página inicial do GitHub, abra **Code → Download ZIP** e extraia o arquivo. Se você já tiver uma cópia local, use a raiz dessa cópia.
2. Digite `chrome://extensions` na barra de endereços do Chrome.
3. Ative **Modo do desenvolvedor**, no canto superior direito.
4. Clique em **Carregar sem compactação** e selecione a pasta extraída `EXT-PKM-HUNT-main`, que já contém o `manifest.json` na raiz. A extensão aparece como **Captura Semanal para PokeIdle**.
5. No menu de extensões (ícone de quebra-cabeça), fixe **Captura Semanal para PokeIdle** na barra. Abra ou recarregue a aba do jogo depois de instalar.

Para atualizar uma instalação local, pare a fila, substitua os arquivos na pasta carregada, clique em **Recarregar** no cartão da extensão em `chrome://extensions` e atualize a aba do jogo. [Guia oficial do Chrome](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)

## Usar o modo automático

1. Entre no jogo com sua conta VIP, deixe um Pokémon ativo e selecione uma Pokébola em estoque nas automações.
2. Desligue **Lançar até Capturar** e **Lançar sem Parar**. Abra o painel da extensão na aba do jogo. Ele consulta o Top Catch semanal, abre o Mapa em modo lista e lê as regiões e hunts liberadas.
3. Confira a **hunt atual**, a região da fila e quantas espécies liberadas faltam nela. O cálculo é por espécie. Uma espécie que aparece em duas hunts da mesma região conta uma vez.
4. Clique em **Iniciar progresso semanal** quando o painel liberar o botão. A fila começa pela primeira região com pendências e, dentro dela, pela hunt pendente de menor nível. Quando a região acaba, o painel mostra a próxima.
5. Use **Parar progresso semanal** para interromper a fila. Aguarde o painel confirmar a parada antes de trocar de conta, recarregar ou fechar a aba.

O nível da conta e os bloqueios exibidos no mapa determinam o acesso. Por exemplo, desbloquear Paldea no nível 75.000 ainda deixa fora da fila as hunts da região que exigem um nível maior, até 180.000. Em Outland, a leitura usa a faixa exibida no mapa. A consulta alterna o mapa para lista e limpa filtros que esconderiam hunts.

Em **Opções**, a meta é opcional. Para testar uma captura, informe o total semanal atual mais um em **Parar ao atingir este milestone**. A fila encerra assim que o Top Catch confirma esse total.

## Recarregar a semana

Clique em **Recarregar sessão** para consultar novamente a Pokédex e o mapa e calcular a fila com o período atual. A ação também serve após subir de nível, trocar a faixa de Outland ou alterar a meta.

Se a semana virar durante a captura, a extensão encerra o modo VIP que ativou, aguarda o jogo apresentar o novo período e recalcula a fila. Quando a leitura termina, o painel mostra o novo período e volta a liberar **Iniciar progresso semanal** se houver alvos.

## Integração manual

Ative **Usar catálogo e seletores manuais** em **Opções** para usar o fluxo com configuração de seletores e importação de catálogo.

### 1. Importe as hunts

Abra o ícone da extensão e clique em **Opções**. Copie quatro colunas de uma planilha e cole no campo **Catálogo de hunts**. Cada linha representa uma hunt. Separe as colunas com tabulação e use os nomes exibidos no jogo.

| Coluna | Valor esperado | Exemplo de formato |
| --- | --- | --- |
| ID | Número inteiro positivo da espécie | `16` ou `#016` |
| Espécie | Nome exato como aparece no jogo | `Pidgey` |
| Região | Nome da região na interface do jogo | `Kanto` |
| Nível | Nível mínimo de entrada, inteiro positivo | `20` ou `Nv 20` |

O cabeçalho `ID → Espécie → Região → Nível` é opcional. Clique em **Importar catálogo** e confira a contagem. Uma importação válida substitui o catálogo salvo. Instalações que já têm um catálogo podem continuar usando-o. Para a primeira validação, use uma espécie acessível que ainda esteja pendente no seu Top Catch.

### 2. Prepare a conta VIP

1. Preencha e salve os [seletores](#configurar-os-seletores) em **Opções**.
2. Consulte o total atual de espécies no Top Catch semanal. Para testar uma captura, coloque esse total mais um em **Parar ao atingir este milestone**. Deixe o campo em branco para percorrer todas as hunts elegíveis do catálogo.
3. Abra a conta VIP na aba do jogo. Deixe um Pokémon ativo, selecione a Pokébola e confira o estoque.
4. Desligue **Lançar até Capturar** e **Lançar sem Parar**. Volte à tela da caçada antes de iniciar.

### 3. Controle o progresso pelo painel

Abra o painel na aba do jogo. Ele mostra as espécies confirmadas, os alvos pendentes e a hunt atual.

- **Iniciar progresso semanal** consulta o ranking e começa pelas hunts de menor nível de entrada. Na primeira captura, confira se a extensão chega à hunt certa, ativa o VIP e confirma a espécie no Top Catch. Ao atingir a meta, o painel exibe **Milestone confirmado no jogo**.
- **Parar progresso semanal** interrompe a fila e desliga **Lançar até Capturar** se a extensão tiver ativado o modo VIP. Aguarde a confirmação antes de trocar de conta, recarregar ou fechar o jogo. Ao iniciar de novo, a extensão consulta os registros preservados no Top Catch e monta a fila restante.

## Configurar os seletores

Na tela correspondente do jogo, clique com o botão direito no elemento e escolha **Inspecionar**. Prefira um ID ou atributo CSS estável. Para botões, links, abas ou rótulos, também é possível usar `texto:Nome exato`. Em sequências, use um seletor por linha, na ordem em que os controles são abertos.

| Campo em Opções | O que selecionar |
| --- | --- |
| Nome da conta e nível do treinador | O elemento que mostra somente o nome e o elemento que exibe o nível, como `Nv 2.000`. |
| Abrir ranking semanal e fechar ranking | A sequência que abre a lista pessoal do Top Catch e o controle que a fecha. |
| Painel semanal | O contêiner visível que reúne período, total e nomes. |
| Identificador da semana | Texto fixo durante o período, como uma data absoluta. |
| Contador de espécies únicas | O elemento dentro do painel que mostra somente o total do jogador. |
| Nomes já capturados | O seletor que encontra cada nome de espécie dentro do painel. A lista visível precisa corresponder ao total. |
| Abrir mapa e selecionar região | A sequência para chegar à lista de hunts. Use `{região}` ou `{espécie}` para inserir os dados do alvo. |
| Nomes selecionáveis das hunts | Os elementos clicáveis com o nome exato de cada espécie. Restrinja à região se aparecerem nomes repetidos. |
| Confirmar entrada | A sequência de confirmação, quando exigida pelo jogo. |
| Espécie da hunt atual | O elemento que mostra somente o nome da espécie na caçada ativa. |
| Lançar até Capturar e Lançar sem Parar | O checkbox de cada opção do VIP ou seu rótulo associado. |

## Resolver problemas

| O que apareceu | O que conferir |
| --- | --- |
| A extensão não aparece ou o painel pede para recarregar | Selecione a pasta que contém `manifest.json` e recarregue a aba do jogo. |
| O botão Iniciar está bloqueado | Aguarde a leitura do mapa e do Top Catch. O painel informa se a meta foi atingida, se faltam alvos ou se há um controle do jogo indisponível. |
| O jogo ainda mostra a semana anterior | Aguarde o novo período aparecer no Top Catch e clique em **Recarregar sessão**. |
| Linha inválida ao importar | Cole as quatro colunas diretamente da planilha. A mensagem identifica a primeira linha com problema. |
| Zero ou vários controles encontrados | Abra a tela correspondente do jogo e confira a quantidade de elementos visíveis que o seletor encontra. |
| Lista semanal incompleta | Confira se o painel expõe todos os nomes e se o contador mostra o total pessoal da mesma semana. |
| VIP indisponível ou parada sem confirmação | Confira VIP, Pokébola selecionada, estoque e o registro da espécie no Top Catch. |
| Semana ou hunt mudou | Confira a aba e a conta, volte à caçada e inicie uma nova sessão. |
| Sem mais alvos | Compare o catálogo com o nível da conta e com as espécies já registradas na semana. |

## Estrutura do projeto

| Caminho | Conteúdo |
| --- | --- |
| `manifest.json` | Ponto de entrada da extensão e permissões do Chrome. |
| `src/` | Planejamento das hunts, integração com o jogo e lógica do painel e das opções. |
| `ui/` | Páginas do painel e das opções, com os estilos compartilhados. |
| `README.md` | Instalação, uso, seletores e histórico. |

## Histórico

**0.4.0** · O modo padrão lê as regiões e hunts liberadas no Mapa e as capturas no Top Catch. O painel mostra a hunt atual, a progressão por região e a nova ação de recarregar a sessão.

**0.3.1** · O manifesto e o README ficam na raiz. Os scripts passaram para `src/` e as telas para `ui/`. O painel ganhou ações explícitas para iniciar e parar o progresso semanal e mostra quando está encerrando a fila.

<details>
<summary>Alterações da versão 0.3.0 por arquivo</summary>

| Arquivo | Antes | Depois |
| --- | --- | --- |
| `manifest.json` | A extensão também carregava código no domínio do guia. | A versão 0.3.0 injeta código apenas na interface do jogo. |
| `core.js` | O catálogo dependia da tabela HTML do guia. | A importação lê e valida quatro colunas tabuladas. |
| `guide.js` | Lia a Pokédex do site externo e salvava o catálogo. | Removido. A importação é feita em Opções. |
| `options.html` | Exibia um link para o guia. | Exibe o formulário de catálogo e suas instruções. |
| `options.js` | Salvava os seletores e a meta. | Também valida e salva o catálogo localmente. |
| `popup.html` | Incluía um botão de importação exclusivo da aba do guia. | Mantém os controles da fila e o acesso às Opções. |
| `popup.js` | Reconhecia a aba do guia e pedia a importação por mensagem. | Mostra o catálogo salvo e aponta a configuração para Opções. |
| `game.js` | A falta de catálogo orientava a abrir a Pokédex externa. | A mensagem orienta a importar em Opções. |
| `README.md` | Dependia de guias separados e apontava para a referência externa. | Reúne instalação, uso, seletores, diagnóstico e histórico. |
| `docs/USO.md` | Mantinha a instalação e o uso em um guia separado. | O conteúdo atualizado está no README. |
| `docs/INTEGRACAO.md` | Mantinha o mapeamento técnico em um guia separado. | A configuração de seletores está no README. |
| `CHANGELOG.md` | Registrava as alterações por versão em outro arquivo. | Este README traz as mudanças atuais. O histórico anterior está nos commits. |
| `AGENTS.md` | Mantinha instruções do Codex na pasta da extensão. | Removido da pasta da extensão. |

</details>
