> Registro histórico da entrega anterior. Estado atual e instalação: [README.md](README.md).

# CAIN Studio R17 | Representações e criatividade aplicada

Projeto de Douglas Corrêa Cavasso. Infraestrutura, estratégias, verificadores e documentação por Codex. A busca local combina operações programadas, sem modelo externo nesta rodada. O motor não escreveu os próprios verificadores.

## Abrir

Extraia o pacote completo para uma pasta nova e abra CAIN-Studio-R17.exe junto com _internal. Há também uma versão independente CAIN-R17.html para navegador moderno. Na primeira abertura aguarde a busca inicial. A versão portátil tem perfil separado. Para reverter, feche e volte à anterior. Nenhum instalador, atualização automática, alteração do NERAEL, BIM, disco E ou publicação GitHub nesta entrega. Autoteste do EXE e simulação do DOM passaram. Não houve homologação visual do WebView2.

1. Em Representações, veja as 799 casas recuperadas. Clique em Começar com 8 pistas e solicite uma pista por vez. Cada resposta vem do simulador. Em uma grade própria informe manualmente a resposta no campo e repita. O motor aceita grades binárias com 2 a 64 linhas e colunas.
2. Em Jogo e lógica, use os quatro botões de direção. S é o início e F a saída. A, B e C invertem os bits indicados. É possível ver a rota, ouvir seus efeitos, bloquear uma passagem, reiniciar ou abrir outra fase. Bloquear reinicia na origem. O histórico da mesa fica na sessão.
3. Experimente os números 7 5 8 4 e o alvo 24 no final dessa mesa. Compare os cinco grupos de operações.
4. Abra CAIN-Caderno-R5-R17.html no navegador. Os registros ficam em seções expansíveis. O áudio é opcional. O caderno não depende da internet.

## Limites

As 16 dimensões foram examinadas em ensaios restritos. Não estão homologadas universalmente. O espaço de fórmulas, as ações dos interruptores, as arquiteturas e o custo de aprendizagem foram definidos por humanos e por Codex. O jogo combina efeitos de inversão, sem prova de três mecânicas inéditas mundialmente. A transferência é de separação binária espacial para duas filas de tarefas. Os efeitos sonoros procedurais não testam composição musical. Não houve avaliação estética por terceiros nem validação física de construção.

## API local para receptor experimental

Na pasta codigo use Node.js moderno. No navegador o objeto é window.CainLab17. Consulte receptor17.cjs. O transporte é JSON em processo local. Não há serviço de rede nem integração instalada nos receptores reais.

- create(memoriaOpcional) cria uma instância. request recebe version 1, id textual, goal, context e constraints. A resposta inclui alternatives, used e, quando registrado, ticket. Verifique lista vazia e trate exceções de entrada.
- jogo ou rota usam context.board com n entre 3 e 12, start, exit, walls e pads como índices de casas começando em zero, effects com três máscaras de 1 a 7 e target entre 1 e 7. constraints.fuel limita movimentos. constraints.budget limita expansões acumuladas. Estado = 8 × posição + sinal. O método fila é busca em largura. onda é busca em camadas a partir do destino. Um nome como 1/1/1 informa peso da distância, do sinal e preferência por profundidade. Uma busca interrompida não prova impossibilidade.
- soma usa context.values com quatro inteiros positivos até 99, context.target inteiro e reserva de 10000 tentativas. particionar usa context.grid e context.jobs como trios de identificador e coordenadas x, y. Reserve 476 pares. A tabela de consenso não extrapola fora da grade. O operador de sinal é C.operator(board) e valida sua tabela antes da reutilização. A busca de sinais é limitada a oito estados.
- feedback(ticket, [{method,ok}]) recebe os IDs das alternativas testadas uma única vez. memory() retorna o histórico de perdas e tentativas. Salve o JSON no receptor e forneça a create ao reabrir. Os 64 tickets mais recentes podem ficar pendentes. A ordenação baseada no histórico está implementada para jogo e rota. Soma e partição registram feedback, mas a ordem não é aprendida. Os limites são unidades de busca, não milissegundos. O código-fonte exportado serve para inspeção. Receptores externos devem validar os dados, sem executar código recebido.
- O receptor de teste apenas simula a troca. Ele não importa memória ou regras nos aplicativos reais.

## Reproduzir

Com Node.js moderno e Python 3 em uma cópia do pacote, abra codigo. Não há dependências externas para os ensaios numéricos. Os testes regeneram saídas locais.

    node receptor17.cjs
    node bench17.cjs
    node controle17.cjs
    python conferir17.py
    node validar17.cjs 52662729
    python auditar17.py
    node tempo17.cjs
    node ui17.cjs

O último teste requer o HTML na mesma pasta, incluído nos dois pacotes. A duração varia. As funções exportadas nos testes provêm apenas do gerador local. Os arquivos de evidência originais permanecem na pasta evidencias. A comparação de tempo é indicativa. A execução inicial com semente 56363364 recusou uma representação ambígua. A falha foi corrigida e retestada antes da escolha da nova semente. Os logs registram as duas execuções.

Para repetir as versões anteriores, dentro de codigo execute python reproduzirHistorico.py. Ele prepara uma pasta nova a cada execução e não altera as provas arquivadas. As fontes de R8 a R11 usam os nomes loom8.js, forge9.js, grove10.js e cam11.js. A pasta Historico17 guarda as saídas e as sementes. Exemplos adicionais de cada rodada estão em galeria. O caderno e os dados brutos prevalecem sobre generalizações de versões antigas. A R5 inclui testes do núcleo e do laboratório herdados. Não há pacotes separados R1 a R4 disponíveis.
