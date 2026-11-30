# Instalação e uso

## 1. Instale no Chrome

1. Obtenha a pasta `EXT-PKM HUNT` com o arquivo `manifest.json`. Se ela veio em ZIP, extraia primeiro.
2. Abra `chrome://extensions`.
3. Ative **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e selecione a pasta.
5. Recarregue as abas do jogo e do guia caso já estivessem abertas.

## 2. Importe o catálogo

1. Abra a [Pokédex do PokéIdle Hub](https://pokeidleguide.io/#pokedex).
2. Selecione **Captura e Shiny** e limpe os filtros de pesquisa, nível e região. A importação usa as linhas presentes na tabela.
3. Abra o ícone **Captura semanal** no Chrome e clique em **Importar catálogo**.
4. Confira o total de entradas importadas. Repita a importação quando quiser atualizar o catálogo.

A extensão usa os IDs, nomes, regiões e níveis de entrada da tabela. O nível atual do treinador vem da sessão do jogo.

## 3. Configure a conta e inicie a fila

1. Na extensão, abra **Opções**. Configure os controles com o [guia de integração](INTEGRACAO.md).
2. Deixe o milestone em branco para cobrir toda a fila liberada ou preencha uma meta, como `600`.
3. Abra o jogo na conta VIP, deixe um Pokémon ativo e selecione no jogo a Pokébola que o VIP vai usar.
4. Deixe os modos **Lançar até Capturar** e **Lançar sem Parar** desligados antes de clicar em **Iniciar**. Durante a sessão, a extensão ativa **Lançar até Capturar** para cada alvo. O próprio jogo executa os arremessos.
5. Mantenha a aba aberta. O painel mostra o total confirmado na semana, quantas espécies estão pendentes e o alvo atual.

Clique em **Pausar** antes de fechar a aba. Se recarregar ou fechar durante uma hunt, confira no jogo se o modo de captura ficou ligado antes de reiniciar. Ao iniciar uma nova sessão, a extensão consulta novamente o progresso da semana que o jogo apresenta.

## Quando a fila parar

| Mensagem ou situação | O que conferir |
| --- | --- |
| Nenhuma hunt importada | Abra **Captura e Shiny**, limpe os filtros e importe de novo. |
| Controle com zero ou vários resultados | Confira se o seletor aponta para um único elemento visível da tela correta. |
| Lista semanal incompleta | Verifique se a extensão consegue ler todos os nomes do jogador e se eles somam o total indicado no painel semanal. |
| Auto-Catch indisponível ou parou | Confira seu VIP, o estoque de bolas e se a espécie apareceu na lista semanal. |
| A semana mudou | Inicie novamente com o painel da nova semana. |
| A hunt ativa mudou | Confira se o jogo voltou ao Centro ou se o alvo foi alterado manualmente. |
| Sem mais alvos | As espécies elegíveis do catálogo já aparecem na lista semanal ou o catálogo precisa ser atualizado. |
