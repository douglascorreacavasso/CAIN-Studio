> Registro histórico da entrega anterior. Estado atual e instalação: [README.md](README.md).

# CAIN R18/R19 — candidato local, não instalado
- R17 está preservado. O contrato V1 é encaminhado ao motor existente, sem reconstrução. O V2 acrescenta operador, analogia e expressivo; R19 acrescenta metacriar.
- Operador Booleano: até 3 entradas, AST NAND de custo limitado, observações de linhas, hipóteses e pergunta ativa. Com poucas observações, a resposta apenas descreve consenso no conjunto explorado. Receptor precisa provar casos externos.
- Analogia: transferência por correspondência permutada/invertida de papéis e exemplos, não por similaridade de nomes. Fonte e destino precisam estar no domínio definido.
- Expressivo: efeitos sonoros procedurais singulares, 16 kHz, chirp e envelope em dois estágios. Não compõe melodias, não copia gravações, não afirma emoção/a estética subjetiva.
- Metacriar: rebind de fragmentos verificados, composição NAND (com pais identificados por recibo) e fallback de enumeração semântica. Nenhuma invenção universal presumida. Memória só recebe AST de alternativa externamente aprovada com recibo; resultados negativos registrados.
- Os objetivos não registrados são recusados; orçamento conta operações de busca e inferência no contrato. Histórico R17 não apagado; novas telas são adicionais.
- Testes: node tests/receiver-r18-r19.cjs <seed>; prova JSON com custos, passos, êxitos, negativos. Receptor Node testado em três sementes (42/42 checks); navegador e build HTML passaram em QA Chromium. Não há atualização de executável, instalação ou Git nesta etapa.
- python build-standalone.py gera R18 e R19 HTML a partir de R17. Depois executar QA browser independente. Nenhum dado sensível usado.

## Resultado medido e limites
- Seeds 839201 e 730941 (R19 pré-roteador): 28/28 checks. Analogias com fonte estrutural: 16/16, 56 consultas somadas versus 112 no alvo isolado; a diferença de informação é explícita. Efeitos originais 8/8 em descritores mensuráveis. Reutilização de mapa verificado: 768→16 unidades, com todas as linhas do alvo fornecidas.
- R19 anterior: 12/12 estruturas verificadas em tabelas completas, quatro composições sem fallback, custo menor em quatro casos e maior em oito; dicionário semântico aquecido é mais eficiente nessas instâncias pequenas.
- Poucas pistas (seed 730941, famílias inéditas MUX/maioria/exatamente-dois): 7/12 analogias com fonte estrutural resolvidas, cinco abstenções, nenhuma proposta errada. Alvo isolado: 0/12 resolvidos sob duas pistas mais duas consultas; todas abstenções corretas no orçamento. Não exigir adivinhação sem evidência.
- R19 roteador final (seed novo 891307): prior estrutural 2/6 resolvidos e 4/6 abstenções, igual ao baseline com a mesma informação. Alvo isolado 6/6 abstenções, 42.477 unidades com cache (25.005 construção +17.472 consulta) versus 517.404 no R19 pré-roteador; 91,79% menos trabalho, igual ao baseline aquecido com custo de construção. Não é ganho de acerto.
- Regressão final seed 891307: 14/14 checks adicionais, inclusive rota antiga, persistência de feedback, efeitos e síntese. Recibos individuais e hashes em proofs/PROOF-RUNTIME-FINAL.json.
- O receptor externo fornece uma prova estruturada completa e digest de evidência; o CAIN verifica consistência e guarda o registro. O digest não autentica a identidade do receptor. Cache semântico é construção algorítmica, não rede treinada. Experiências não são pesos de IA.
- Sem integração em programa instalado ou publicação. Validação do HTML real concluída em Chromium headless nas duas versões; sem validar WebView2 nativo; executável R17 original intacto.

## Entrega candidata
- Abra CAIN-R18.html ou CAIN-R19.html localmente no navegador. O teste da entrada real simulou jogo, conta antiga, aba nova, hipótese ambígua, receptor escalar, recibo inválido e feedback válido persistido, efeito original e retorno à bancada nas duas versões. Zero erros JS observados. Consulte proofs/PROOF-CHROMIUM.json e capturas UI-R18.png/UI-R19.png. A audição humana, WebView2, EXE e instalação não foram testadas.
- MANIFEST-CANDIDATE.json contém SHA256 individual dos arquivos. O R17 é somente uma cópia baseline verificada.
