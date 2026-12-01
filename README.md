# PokeCatch [SEMANAL]

**Fila de hunts para o Top Catch semanal do PokeIdle.io**

Extensão do Chrome · Manifest V3 · Versão 0.5.14

A extensão lê o **Mapa** e o **Top Catch** da Pokédex. Ela encontra as espécies que faltam na semana e percorre as hunts liberadas para a conta, do menor nível exigido ao maior, mesmo quando isso significa mudar de região.

## Usar no jogo

1. Abra o PokeIdle.io com sua conta e clique no ícone **PokeCatch [SEMANAL]**. O painel consulta o jogo automaticamente.
2. Clique em **Começar progresso**. A extensão entra na primeira hunt pendente e só avança quando o Top Catch confirma uma espécie que faltava naquela hunt. Em contas VIP, o **Lançar sem Parar** do jogo pode ficar ligado durante todo o processo.
3. O cartão de status mostra a hunt, o mapa atual e o nível do Pokémon selvagem assim que o jogo informa esse dado. Em um único cartão de sessão, acompanhe o treinador e seu nível, as novas capturas confirmadas no Top Catch e o tempo decorrido. **Parar progresso** interrompe as trocas de hunt e congela a contagem e o cronômetro. Os arremessos continuam conforme a opção ativa no jogo.

Use **Recarregar sessão** para recalcular a fila ao mudar de conta, subir de nível ou iniciar uma nova semana. Se houver progresso em andamento, a extensão interrompe as trocas de hunt e recalcula a fila. Se a semana virar durante o progresso, ela consulta o novo período automaticamente.

Ao concluir todas as espécies disponíveis nas hunts liberadas, a fila para automaticamente. Na mesma semana, use **Recarregar sessão** para consultar de novo se o seu nível liberou mais hunts.

Você pode fechar o painel da extensão ou usar outra aba enquanto a aba do PokeIdle.io continuar carregada. A fila também funciona em **Ultra Economia** e mantém o modo ativo.

A leitura usa o mapa em modo lista e limpa filtros que esconderiam hunts. Em Outland, considera a faixa ativa no mapa. Entre duas hunts, a extensão aguarda os três segundos exigidos após o combate e respeita o tempo indicado pelo jogo antes de tentar de novo. Quando o indicador da cena demora a atualizar, a extensão verifica qual hunt está marcada como ativa no mapa. [Termos do PokeIdle.io](https://pokeidle.io/termos)

## Instalar no Chrome

1. No GitHub, abra **Code → Download ZIP** e extraia a pasta `EXT-PKM-HUNT-main`.
2. Digite `chrome://extensions` na barra de endereços e ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta extraída que contém o `manifest.json` na raiz.
4. No menu de extensões do Chrome, fixe **PokeCatch [SEMANAL]**, identificada pela Pokébola azul, à barra de ferramentas. Abra ou atualize a aba do jogo.

Para atualizar uma cópia já instalada, pare o progresso, substitua os arquivos e clique em **Recarregar** no cartão da extensão em `chrome://extensions`. Depois atualize a aba do jogo. [Guia oficial do Chrome](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)

## Resolver problemas

| O que apareceu | O que conferir |
| --- | --- |
| **Começar progresso** está desativado | Aguarde a leitura do jogo. O painel indica se há espécies pendentes em hunts liberadas. |
| **Aguardando uma nova espécie no Top Catch** | A fila avança quando o jogo confirma uma espécie pendente da hunt. Capturas repetidas podem aparecer no jogo sem alterar o progresso semanal. |
| **Aguardando o painel do jogo ficar livre** | A extensão retoma a consulta quando o painel que você está usando fecha. |
| O painel mostra uma contagem para trocar de hunt | A extensão aguarda automaticamente. Se o combate voltar, os três segundos são contados de novo. |
| **Nova tentativa** | Se a troca estiver temporariamente bloqueada ou demorar a confirmar, a extensão tenta novamente com pausas progressivas e respeita o prazo informado pelo jogo. A fila e o cronômetro continuam ativos durante a espera. |
| A semana ou a conta mudou | Clique em **Recarregar sessão** na aba da conta correta. |

[Histórico de mudanças](CHANGELOG.md)
