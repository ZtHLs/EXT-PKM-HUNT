# Integração com o Pokeidle.io

Na página **Opções**, preencha seletores CSS da versão atual da sessão em português. Para encontrá-los, use **Inspecionar** no Chrome e prefira um ID ou atributo estável. Nos campos com sequência de cliques, escreva um seletor por linha. Botões, links e rótulos também aceitam `texto:Nome exato`.

| Campo | Elemento esperado |
| --- | --- |
| Nome da conta | Um elemento visível com o nome do treinador. |
| Nível do treinador | O nível da conta. Exemplos aceitos incluem `Nv 2000` e `Nv 2.000`. |
| Abrir ranking semanal | Sequência que abre a lista pessoal do Top Catch atual, como clicar em Ranks e depois no controle do ranking semanal. |
| Painel semanal | Contêiner visível que agrupa período, contador e espécies da conta. |
| Identificador da semana | Uma data ou outro texto fixo por semana. Um contador regressivo varia ao longo da sessão. |
| Contador de espécies únicas | Elemento do painel que exibe só o total do usuário. |
| Nomes já capturados | Seletor de cada nome de espécie dentro do painel. A extensão valida que a lista inteira corresponde ao total. |
| Fechar ranking | Controle que fecha o painel e devolve o foco à caçada. |
| Abrir mapa e selecionar região | Sequência de navegação. Use `{região}` ou `{espécie}` para inserir os dados do alvo. |
| Nomes selecionáveis das hunts | Elementos clicáveis com o nome exato exibido no guia. Use um seletor regional quando duas áreas tiverem o mesmo nome. |
| Confirmar entrada | Sequência opcional de cliques para confirmar a viagem. |
| Espécie da hunt atual | Elemento visível que contém o nome exato da espécie-alvo durante a caçada. |
| Lançar até Capturar | Checkbox do VIP ou rótulo associado a ele. |
| Lançar sem Parar | Checkbox de captura contínua ou rótulo associado a ele. A extensão verifica se está desligado. |

Os seletores do período, contador e nomes são executados dentro do painel semanal. Uma lista paginada ou um ranking que só mostre o total requer outra integração para obter a lista completa de espécies.

## Confirmação

1. A extensão lê e valida o progresso da semana antes de ativar a captura.
2. Seleciona a espécie pendente com a hunt de menor nível de acesso. O ID da espécie desempata níveis iguais.
3. Confirma o destino pela espécie que aparece na caçada e ativa o modo VIP.
4. Aguarda o modo VIP parar e verifica a lista semanal. Se a espécie demorar a aparecer, faz uma nova consulta.
5. Passa para o próximo alvo após a confirmação. Se o alvo continuar ausente, pausa a sessão para você conferir o estado do jogo.

O navegador guarda as opções e o catálogo. A sessão roda na aba do jogo, com um bloqueio que impede duas filas da extensão de operar ao mesmo tempo. O progresso confirmado vem do Top Catch exibido no jogo.

## Arquivos

| Arquivo | Função |
| --- | --- |
| `manifest.json` | Manifest V3, domínios e pontos de entrada. |
| `core.js` | Leitura do catálogo, normalização, filtro por nível e consistência do ranking. |
| `guide.js` | Importação da tabela do guia. |
| `game.js` | Navegação, controle da fila e confirmação de captura. |
| `popup.html` e `popup.js` | Painel de importação, início, pausa e status. |
| `options.html` e `options.js` | Edição e armazenamento dos controles e do milestone. |
| `ui.css` | Tema visual e estados de interação. |

## Validação de uma atualização

- Rode `node --check` nos arquivos JavaScript e verifique o JSON do manifesto.
- Confira um catálogo com uma hunt abaixo do nível, outra no limite e uma acima dele.
- Confirme que IDs repetidos produzem um alvo e que a lista semanal exclui espécies já registradas.
- Teste captura do alvo, captura de outra espécie, mudança de semana e lista incompleta.
- Em sessão autenticada, teste uma hunt com a meta limitada ao próximo registro. Verifique o movimento, o estado do VIP e a confirmação do nome no Top Catch.
- Registre os arquivos, o comportamento anterior, o comportamento novo e o resultado da validação no [histórico](../CHANGELOG.md).
