# CAIN Studio R19 — Ateliê de criatividade aplicada

Projeto de Douglas Corrêa Cavasso. Continuação independente da linha R5–R19, não substitui a família CAIN Autotelic Alpha ou os seus perfis. Infraestrutura e validadores elaborados em conjunto por Codex e o projeto; autoria de cada método e limites constam nas provas.

## Estado e abertura
- No Windows, o instalador R19 usa diretório por usuário, menu Iniciar e atalho de desktop; não migra dados nem altera R17/Alpha. Execute `CAIN Studio R19`.
- Portátil: extraia o pacote inteiro, abra `CAIN-Studio-R19.exe` junto de `_internal`.
- HTML independente: abra `CAIN-R19.html` (ou R18/R17) no navegador. O executável fornece a interface local WebView2, sem depender de Python instalado.
- Não há assinatura digital própria. WebView2 Runtime é obrigatório no Windows. Fonte oficial: https://developer.microsoft.com/microsoft-edge/webview2/.
- O instalador local é candidato R19 19.0.0. A promoção ao canal remoto de releases depende de homologação; os links anteriores do repositório continuam apontando para suas versões históricas, não para R19.

## O que mudou
- R18 adiciona objetivos V2: síntese de AST NAND com até 3 entradas, consenso/abstenção e perguntas informativas; analogia por papéis permutados/invertidos e efeitos originais não musicais de chirp/envelope.
- R19 adiciona composição de fragmentos com recibos de validação, cache semântico, roteamento pelo tipo de evidência/orçamento, fallback e memória reaberta. O contrato V1 continua encaminhado para R17.
- Nenhuma rede neural foi criada/treinada neste salto; o motor é simbólico e o feedback persistido é memória de métodos, não pesos. O CAIN não tem inteligência criativa universal.
- R20: conectores experimentais MRC/MOTRIZ em avaliação separada; nada integrado ou promovido por esta versão. Não afirmar resultados desses pilotos antes de provas.

## Guia prático
1. Em Representações, use os dados/pistas do simulador, compare as hipóteses e perguntas. Uma busca interrompida não constitui prova.
2. Em Jogo e lógica, varie regras, obstáculos e operações. Compare soluções pelo custo real.
3. Na bancada de pesquisa criativa R18/R19, escolha objetivo e orçamento; leia alternativa, recibo, evidência, origem e estado ambíguo. Valide externamente antes de feedback. Experimente a diferença entre contexto estrutural e alvo isolado.
4. Para preservar a memória, mantenha o perfil local CAIN-R19-Atelie; não é biblioteca de pesos nem deve ser misturado a dados dos receptores.

## Testes e reconstrução
Os relatórios históricos originais `LEIA-ME-R17.md` e `LEIA-ME-R18-R19.md` descrevem seus estados de entrega anteriores; não substituem este estado R19. Dados agregados em `proofs` e recibos de QA local. Consulte [histórico e evidências](HISTORICO-R5-R19.md).
- Em cópia isolada, Node.js moderno: `node tests/receiver-r18-r19.cjs 891307`, `node tests/few-shot-holdout.cjs 730941`, `node tests/router-holdout.cjs 891307`. Os testes podem escrever provas na pasta local.
- A reconstrução HTML precisa que R18/R19 HTML não existam; execute `python build-standalone.py` em cópia descartável com apenas o baseline R17 e os fontes.
- O launcher nativo está em `native/R19/desktop`, o spec em `native/CAIN-R19-folder.spec`. O build original usou Python 3.14 e PyInstaller 6.22.3. Instale dependências conforme imports, PyInstaller e pywebview, preservando o runtime WebView2. A versão entregue usa binários da compilação candidata verificada.
- Inno Setup: `installer/CAIN-Studio-R19.iss`, parâmetros Payload e OutDir devem apontar para uma distribuição completa e diretório de saída. Instalador x64 por usuário, sem reiniciar, não fecha programas alheios.

## Atualização e reversão
O atalho Verificar atualizações consulta apenas releases `studio-rN.N.N` do repositório CAIN-Studio, sem baixar/executar nada automaticamente. Valide o SHA-256 publicado antes de instalar uma atualização; versões Alpha/vN não pertencem ao canal. Se ainda não houver release compatível, a verificação informa isso. Para voltar, feche R19 e use R17/Alpha preservados; a desinstalação de R19 remove o executável/atalhos do canal, não apaga o perfil nem toca outros CAIN. Nenhum downgrade do canal é permitido pelo instalador normal.

## Homologação local do instalador
Inno Setup x64 compilado, 46.838.295 bytes, SHA-256 be649eb1df2dd16479cf2e8bf0cc07177235a7cdd71a54d9f78c0b725e702ec2. 324/324 arquivos conferidos; instalação, reinstalação da mesma versão e desinstalação em pasta exclusiva QA mantiveram perfil sentinela e R17. 14 ativos e extração DOCX passaram; WebView2 oculto passou com controles presentes. Verificador de canal passou fixture offline. Instalação normal no computador solicitante confirmada (324/324). Moldura física ainda não medida. Sem publicação de instalador em release remoto nesta rodada; este PR publica fontes e docs.
