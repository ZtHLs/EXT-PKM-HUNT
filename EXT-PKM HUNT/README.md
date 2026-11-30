# 🔴 EXT-PKM HUNT

**Captura semanal para Pokeidle.io · Extensão do Chrome · v0.2.0**

A extensão organiza as hunts que seu nível de treinador libera e acompanha as espécies que ainda faltam no Top Catch da semana. O **Lançar até Capturar** do VIP executa os arremessos. Quando o jogo registra a espécie no ranking semanal, a extensão passa para a próxima hunt.

> **Estado da integração.** A fila foi testada em simulação. O catálogo do guia público foi conferido. A configuração dos controles da conta ainda precisa ser validada em uma sessão real do Pokeidle.io.

| Guia | Conteúdo |
| --- | --- |
| [Instalação e uso](docs/USO.md) | Instalar, importar o catálogo, iniciar, pausar e resolver erros. |
| [Integração com o jogo](docs/INTEGRACAO.md) | Mapear os controles, entender a confirmação de captura e verificar uma atualização. |
| [Histórico de mudanças](CHANGELOG.md) | Arquivos modificados, alteração e comportamento antes e depois. |

## Fluxo da hunt

```mermaid
flowchart TD
    A["Ler Top Catch e nível"] --> B{"Tem alvo pendente?"}
    B -->|Sim| C["Entrar na hunt"]
    C --> D["Ativar Lançar até Capturar"]
    D --> E{"Espécie confirmada no ranking?"}
    E -->|Sim| B
    E -->|Ainda sem confirmação| F["Pausar a fila"]
    B -->|Não| G["Encerrar a sessão"]
```

### Exemplo com um treinador nível 2000

| Hunt | Nível de entrada | Estado semanal | Decisão |
| --- | --- | --- | --- |
| A | 1 | Já registrada | Pular |
| B | 20 | Pendente | Colocar na fila |
| C | 2000 | Pendente | Colocar na fila |
| D | 2001 | Pendente | Aguardar desbloqueio |

Por padrão, a fila termina quando acabam as espécies pendentes do catálogo que a conta pode acessar. O campo de milestone é opcional e permite encerrar ao alcançar uma quantidade específica de espécies no ranking. Cada sessão usa uma aba aberta do jogo.

Catálogo de referência. [PokéIdle Hub](https://pokeidleguide.io/#hunt)
