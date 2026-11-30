# Pokedex-HUNT Semanal

**Fila de hunts para o Top Catch semanal do PokeIdle.io**

Extensão do Chrome · Manifest V3 · Versão 0.5.0

A extensão lê o **Mapa** e o **Top Catch** da Pokédex. Ela encontra as espécies que faltam na semana e percorre as hunts liberadas para a conta, do menor nível exigido ao maior, mesmo quando isso significa mudar de região.

## Usar no jogo

1. Abra o PokeIdle.io com sua conta e clique no ícone **Pokedex-HUNT Semanal**. O painel consulta o jogo automaticamente.
2. Clique em **Começar progresso**. A extensão entra na primeira hunt pendente e só avança quando o Top Catch confirma uma espécie que faltava naquela hunt. Em contas VIP, o **Lançar sem Parar** do jogo pode ficar ligado durante todo o processo.
3. Acompanhe a hunt atual, o total da semana e a barra de espécies registradas na região da fila. **Parar progresso** interrompe as trocas de hunt. Os arremessos continuam conforme a opção ativa no jogo.

Use **Recarregar sessão** para recalcular a fila ao mudar de conta, subir de nível ou iniciar uma nova semana. Se houver progresso em andamento, a extensão interrompe as trocas de hunt e recalcula a fila. Se a semana virar durante o progresso, ela consulta o novo período automaticamente.

A leitura usa o mapa em modo lista e limpa filtros que esconderiam hunts. Em Outland, considera a faixa ativa no mapa. Quando uma hunt está bloqueada por nível ou o jogo ainda não permite sair de um combate, a extensão respeita a restrição.

## Instalar no Chrome

1. No GitHub, abra **Code → Download ZIP** e extraia a pasta `EXT-PKM-HUNT-main`.
2. Digite `chrome://extensions` na barra de endereços e ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta extraída que contém o `manifest.json` na raiz.
4. No menu de extensões do Chrome, fixe **Pokedex-HUNT Semanal** à barra de ferramentas. Abra ou atualize a aba do jogo.

Para atualizar uma cópia já instalada, pare o progresso, substitua os arquivos e clique em **Recarregar** no cartão da extensão em `chrome://extensions`. Depois atualize a aba do jogo. [Guia oficial do Chrome](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)

## Resolver problemas

| O que apareceu | O que conferir |
| --- | --- |
| **Começar progresso** está desativado | Aguarde a leitura do jogo. O painel indica se há espécies pendentes em hunts liberadas. |
| **Aguardando confirmação da captura** | Confira os arremessos e o estoque de Pokébolas no jogo. O painel aguarda o registro no Top Catch antes de seguir. |
| A troca de hunt está bloqueada | Aguarde o fim do combate ou do intervalo exigido pelo jogo. Use **Recarregar sessão** se a extensão pedir. |
| A semana ou a conta mudou | Clique em **Recarregar sessão** na aba da conta correta. |

A ordem, a consulta do Top Catch e a virada de semana foram verificadas em simulação. O fluxo em uma sessão VIP autenticada ainda precisa ser confirmado. [Termos do PokeIdle.io](https://pokeidle.io/termos)
