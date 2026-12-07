# UX — Contratos de Aluguel

Fluxo, estrutura de tela, estados e microcopy. Cor, fonte e espaçamento ficam em `docs/DESIGN.md`. Exemplos usam dados fictícios. Interface fala "você" (dono do imóvel) e "inquilino"; "locador/locatário" só aparece no texto do contrato gerado.

## 1. Mapa de telas e navegação

```
Abertura
├─ Sem dados salvos → ANTES DE COMEÇAR
│   ├─ "Trazer cópia de configuração" → importar arquivo → HOME
│   └─ "Preencher agora" → MEUS DADOS (guiado) → IMÓVEIS (cadastrar 1º) → HOME
└─ Com dados salvos → HOME

HOME (tela inicial do dia a dia)
├─ "Novo contrato" → ASSISTENTE (6 passos)
├─ "Meus dados" → casal · recebimento · condições padrão
├─ "Meus imóveis" → lista · adicionar · editar · remover
├─ "Contratos feitos" (histórico) → ver · renovar · duplicar
└─ "Cópia de segurança" → guardar · trazer de volta

ASSISTENTE
1 Imóvel → 2 Inquilino → 3 Datas e valores → 4 Garantia (escolha → dados) →
5 Conferir → 6 Gerar → CONTRATO GERADO → (lembrete de backup, orientação gov.br)
  volta a qualquer passo anterior sem perder o digitado
```

Qualquer tela secundária (Meus dados, Imóveis, Histórico) tem botão "Voltar para o início" sempre visível no topo.

## 2. Meus dados

Três seções, acessadas como cards na tela "Meus dados" (nunca formulário único):

- **Dono(s) do imóvel** — pergunta "Tem um segundo dono do imóvel com você (por exemplo, seu cônjuge)?" (sim/não). Cada dono: nome, estado civil, profissão, RG, CPF (nacionalidade vem pré-preenchida "brasileiro(a)", recolhida, com link "não é brasileiro(a)?"). Depois: endereço e cidade onde o contrato é assinado (pré-preenchida com a cidade do endereço).
- **Como você recebe o aluguel** — seleção Pix ou conta bancária; revela só os campos daquela opção.
- **Condições padrão** — dividida em "Prazo e cobrança" (duração em meses, dia de vencimento, multa por atraso, índice de reajuste) e "Garantia e regras" (garantia habitual, regra sobre animais, regra sobre veículo de visitante, foro). As duas regras são opcionais e começam em "Não incluir": o contrato só fala de animais ou de veículo de visitante quando o casal escolhe "Proibir" ou "Permitir". Essas condições pré-preenchem o assistente; mudar aqui não afeta contratos já feitos.

Cada seção salva ao sair do campo (sem botão "Salvar" separado); mudança confirmada por um texto curto no topo da seção ("Salvo.") que desaparece em 2 segundos.

## 3. Meus imóveis

**Lista**: cards com endereço, tipo (casa/kitnet) e aluguel de referência, e embaixo os botões "Editar" e "Remover", cada um com ícone e a palavra (ícone sozinho pedia adivinhar). Botão "Adicionar imóvel" no topo; sem nenhum imóvel, só o do estado vazio.

**Adicionar/editar** em 2 telas (evita tela longa):

1. _Qual é o imóvel_: tipo (casa/kitnet, primeiro campo — define as cláusulas da variante), endereço completo, identificação da unidade (só aparece se kitnet, ex. "kitnet 03").
2. _Detalhes e aluguel_: quartos, banheiros, cozinha (seleção), "Tem vaga de garagem?" (sim/não), aluguel de referência, "Onde fica o imóvel?" (cartões "Na cidade" / "Na zona rural", começa em "Na cidade") e quem paga cada conta (luz, água, lixo e o imposto — individual, rateada, do dono ou "Não tem essa conta", uma escolha por conta). A linha do imposto se chama "IPTU" na cidade e "ITR" na zona rural, e muda na hora em que a escolha muda.

**Remover**: confirmação em frase simples, nunca "Tem certeza?" genérico: "Remover o imóvel 'Rua das Flores, 100'? Os contratos já feitos com ele continuam no histórico, só ele sai da lista para novos contratos." Botões "Remover" e "Cancelar".

## 4. O assistente de novo contrato

6 passos. O passo 4 (garantia) tem duas telas porque a escolha muda os campos seguintes; nenhum outro passo precisa dividir.

### Passo 1 — Imóvel

- **Pergunta da tela**: "Qual imóvel você vai alugar?"
- **Campo**: lista dos imóveis cadastrados, seleção única (cards clicáveis, não dropdown).
- **Pré-preenchido**: se existe só 1 imóvel, já vem selecionado com atalho "Trocar".
- **Avanço**: precisa de 1 imóvel escolhido. Sem imóvel cadastrado, a tela mostra o estado vazio com "Cadastrar primeiro imóvel", que volta aqui com o imóvel já escolhido.

### Passo 2 — Inquilino

- **Pergunta da tela**: "Quem vai morar no imóvel?"
- **Campos visíveis, em ordem**: como devemos tratar (Senhor/Senhora), nome completo, estado civil, profissão, RG, CPF.
- **Pré-preenchido**: nacionalidade "brasileiro(a)", recolhida junto ao nome com link "alterar".
- **Opcional**: data de nascimento e telefone, recolhidos em "Mostrar mais informações". Nenhum dos dois entra no texto do contrato; servem só de referência para o casal.
- **Avanço**: os campos visíveis preenchidos e válidos (CPF com dígito verificador). Data de nascimento, se preenchida, precisa existir no calendário.

### Passo 3 — Datas e valores

- **Pergunta da tela**: "Quando começa o contrato e quanto vai custar?"
- **Campos sempre visíveis**: data de início, data de término (só leitura, calculada ao digitar a data de início), valor do aluguel (pré-preenchido pelo aluguel de referência do imóvel), dia de vencimento (pré-preenchido do padrão).
- **Recolhido**: bloco "Outras condições deste contrato", mostrando um resumo de uma linha ("12 meses, multa de 10% por atraso, reajuste pelo IGP-M, sem animais, sem veículo de visitante · Alterar"); abre prazo, multa, índice de reajuste e as duas regras, todos pré-preenchidos do padrão e alteráveis só para este contrato.
- **Condicional (sim/não)**: "Vai cobrar taxa de pintura neste contrato?" → sim revela valor total e número de parcelas (parcela calculada e mostrada, nunca digitada).
- **Avanço**: data de início e valor do aluguel preenchidos; se taxa de pintura = sim, valor total maior que zero.

### Passo 4 — Garantia

Ver seção 5.

### Passo 5 — Conferir

Ver seção 6.

### Passo 6 — Gerar

Ver seção 7.

## 5. Garantia

**Tela 4a — escolha**, três cartões, exclusiva, pré-marcado o padrão do casal:

| Opção        | Frase de explicação                                                              |
| ------------ | -------------------------------------------------------------------------------- |
| Fiador       | "Uma pessoa de confiança assume o pagamento se o inquilino não pagar."           |
| Caução       | "O inquilino deixa um valor em dinheiro guardado, devolvido no fim do contrato." |
| Sem garantia | "O inquilino paga o primeiro mês de aluguel adiantado, sem fiador nem caução."   |

**Tela 4b — dados, conforme a escolha**:

- **Fiador**: nome, estado civil, RG, CPF, endereço (5 campos). Pergunta "O fiador é casado(a)?" (sim/não) → sim revela nome e CPF do cônjuge, com ajuda: "O cônjuge também assina o contrato, autorizando a fiança."
- **Caução**: um campo, valor da caução, com o extenso aparecendo abaixo ao digitar. Se o valor passar de 3 vezes o aluguel, a tela bloqueia o avanço: "O valor da caução não pode passar de 3 aluguéis (neste contrato, R$ 2.700,00). Diminua o valor ou escolha outra garantia." — sem botão de ignorar, é limite legal.
- **Sem garantia**: sem campo novo, só a confirmação: "O inquilino paga R$ 900,00 (valor de um mês de aluguel) antes de se mudar."

**Avanço**: campos obrigatórios da opção escolhida completos e válidos.

## 6. Conferência

Resumo em linguagem do dia a dia, nunca o contrato inteiro corrido. Um bloco por assunto, cada um com "Alterar" que leva direto ao passo e volta para a conferência ao salvar:

- **Imóvel**: "Rua das Flores, 100, kitnet 03 — aluguel de R$ 900,00."
- **Inquilino**: "João Lima, CPF 123.456.789-09."
- **Datas e valores**: "De 01/03/2026 a 28/02/2027, vencimento todo dia 5."
- **Garantia**: "Caução de R$ 2.000,00 (dois mil reais)."
- **Regras deste contrato**, recolhido: "Incluir regra sobre animais?" e "Incluir regra sobre veículo de visitante?" ("Não incluir" / "Proibir" / "Permitir", vindas do padrão), limite de moradores e foro. Regra em "Não incluir" não aparece no resumo de uma linha, como não aparece no contrato.
- **Testemunhas (opcional)**, recolhido, com "+ Adicionar testemunha" (até 2; nome e CPF cada).

Abaixo dos blocos, botão secundário "Ver como vai ficar o contrato" abre a prévia completa (rolável, com o texto final, fecha com Esc ou "Voltar à conferência"). Botão primário: "Gerar contrato".

## 7. Gerar e imprimir

**Tela "Preparar para imprimir"**, antes de abrir o diálogo do navegador:

- "Toque em **Abrir impressão**. Na janela que abrir, escolha uma impressora ou **Salvar como PDF**, se quiser só guardar o arquivo." (O casal usa o app no celular Android: nada de "computador" nem "clique" nesta tela.)
- "Imprima 2 vias: uma para você, uma para o inquilino. Com fiador, imprima mais 1 via."
- "Todos assinam na última folha e fazem uma rubrica (assinatura curta) em cada uma das outras."
- Botão "Abrir impressão" dispara o diálogo nativo; "Voltar" leva de volta à conferência.
- O topo é o mesmo dos outros passos: "Passo 6 de 6 — Gerar" e "Sair sem terminar" (com a confirmação), não o "Voltar para o início" das telas avulsas.

**Ao voltar do diálogo** (impresso ou cancelado), a tela não avança sozinha — pergunta "Deu tudo certo?" com "Sim, terminei" (vai para "Contrato gerado") e "Quero tentar de novo" (reabre o diálogo).

**Data de assinatura**: o contrato novo não traz data (decisão de 03/12/2026). O fecho, antes das assinaturas, sai com a cidade de assinatura e lacunas para escrever à mão: "Cidade Fictícia, \_\_\_\_\_ de \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ de \_\_\_\_\_\_\_\_." A data entra à caneta, na hora de assinar, ou pela assinatura eletrônica do gov.br, que registra data e hora. As lacunas nunca quebram no meio da linha. Nenhuma tela pede a data e nada bloqueia a geração por falta dela. Rascunho antigo ou importado que ainda tenha uma data não a leva para o papel. "Renovar" e "Duplicar" não copiam a data do contrato de origem.

**Tela "Contrato gerado"**:

- Confirmação: "Contrato de João Lima pronto e salvo neste aparelho." ("neste aparelho" vale no site e no app Android; "no navegador" não fazia sentido no app.)
- Lembrete de backup (seção 12).
- Orientação gov.br, curta, cabendo em uma rolagem, com a assinatura física em primeiro lugar para não parecer obrigatório:
  1. "Assinar com caneta, no papel, já vale. Isso é só para quem preferir assinar pela internet."
  2. "Entre em gov.br/assinatura-eletronica com sua conta gov.br (o mesmo login da Carteira de Trabalho digital ou do INSS)."
  3. "Envie o arquivo PDF deste contrato. A data fica registrada na assinatura eletrônica."
  4. "Peça para o inquilino — e o fiador, se houver — assinarem do mesmo jeito, com a cópia deles."
  5. "Guarde o arquivo assinado junto com sua cópia de segurança."
- Botões: "Ver no histórico" e "Voltar para o início".

## 8. Histórico

Lista de contratos (inquilino, imóvel, data, status "ativo"/"vencido"). Contrato gerado antes da regra das lacunas (§7) continua com a data impressa no fecho, em "Ver" e no PDF, como saiu da primeira vez. A tela "Ver" tem **"Abrir impressão"** (principal) e "Voltar à lista": o app Android não tem menu de navegador, então o botão é o único jeito de imprimir ou salvar o PDF de um contrato antigo; no site ele chama o mesmo diálogo do navegador. O PDF sugere o nome "Contrato - João Lima - 01-03-2026" (data da geração). Imprimir a tela "Ver" sai só o contrato: cabeçalho, título da tela, os dois botões e rodapé ficam fora do papel. Cada item: "Ver" (abre a prévia, só leitura), "Renovar" (abre o assistente no passo 3 já preenchido, pedindo só data de início e valores novos, conforme RF-07), "Duplicar" (copia tudo para edição livre, útil para outro inquilino no mesmo imóvel).

## 9. Cópia de segurança

Tela com duas ações claras, nunca ícones sozinhos:

- **"Guardar cópia de segurança"** — no site, baixa um arquivo com tudo; no app Android, abre o "Compartilhar" do celular com o arquivo. Texto de ajuda no site: "Depois de baixar, envie este arquivo para o seu e-mail ou copie para um pendrive. Ele fica só neste aparelho, e se o aparelho tiver algum problema, você perde essa cópia também. O arquivo tem os seus documentos e os dos inquilinos: guarde como guardaria o contrato em papel e não envie para outras pessoas."
  - Texto de ajuda no app Android: "Ao tocar, o celular pergunta para onde mandar o arquivo: escolha o seu e-mail, o Google Drive ou o WhatsApp, numa conversa com você mesmo. O arquivo tem os seus documentos e os dos inquilinos: guarde como guardaria o contrato em papel e não envie para outras pessoas."
  - Site: depois do download, "Cópia de segurança baixada." e a data da última cópia é gravada.
  - App: escolher um aplicativo no "Compartilhar" não prova que a cópia chegou (a pessoa pode abrir o e-mail e desistir). Por isso, ao voltar do "Compartilhar", a tela pergunta, em bloco inline: **"A cópia chegou onde você mandou?"** com **"Sim, chegou"** e **"Não, tentar de novo"** (os dois secundários; o principal da tela continua "Guardar cópia de segurança").
    - "Sim, chegou": grava a data da última cópia e mostra "Cópia de segurança enviada."
    - "Não, tentar de novo": abre o "Compartilhar" outra vez; nada é gravado.
    - Fechar o "Compartilhar" sem escolher nada: nenhuma pergunta, nenhuma mensagem, nada gravado.
  - Falha ao gravar o arquivo ou ao abrir o "Compartilhar": "Não foi possível guardar a cópia agora. Tente de novo." Se a falha vier de um "Não, tentar de novo", a pergunta some junto (não sobra "Sim, chegou" para uma tentativa que não saiu); vale também no lembrete do passo 6 (seção 12).
- **"Trazer cópia de volta"** — escolhe um arquivo salvo antes (no app, pelo seletor de arquivos do Android). Confirmação antes de substituir: "Trazer esta cópia vai substituir tudo o que está aqui agora (imóveis, contratos, configurações). Quer continuar?" — "Sim, substituir" / "Cancelar".

## 10. Estados

| Estado                          | Quando aparece                                                | O que a tela mostra                                                                                                                                                                                                                                                                                                                                          | Ação                                                                          |
| ------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Vazio                           | Sem imóveis, sem histórico, sem testemunhas                   | Texto curto + ilustração simples + CTA único                                                                                                                                                                                                                                                                                                                 | Cadastrar / adicionar                                                         |
| Carregando                      | Raro (sem servidor); só se gerar o PDF demorar mais que 300ms | "Preparando seu contrato…" com indicador visual                                                                                                                                                                                                                                                                                                              | nenhuma (bloqueia envio duplicado)                                            |
| Erro de validação               | Campo inválido ao tentar avançar                              | Mensagem junto ao campo: o que está errado + o que fazer                                                                                                                                                                                                                                                                                                     | Corrigir o campo apontado                                                     |
| Sucesso                         | Salvar seção, gerar contrato, importar arquivo                | Confirmação curta, visual + texto                                                                                                                                                                                                                                                                                                                            | Próximo passo sugerido                                                        |
| Rascunho recuperado             | Existe contrato salvo sem terminar (RF-12)                    | Faixa no topo da Home: "Você tem um contrato pela metade. Continuar?"                                                                                                                                                                                                                                                                                        | "Continuar de onde parei" / "Começar um novo" (pede confirmação ao descartar) |
| Dados apagados pelo navegador   | Armazenamento vazio, mas o casal já usou o site antes         | A própria tela "Antes de começar" inclui: "Já usou este site antes? Se o navegador apagou seus dados, traga sua cópia de segurança." Em seguida, o aviso de privacidade: "Tudo o que você preencher fica guardado só neste navegador. Use o site no seu próprio computador ou celular: em aparelho de outra pessoa, quem abrir o site depois vê seus dados." | Importar arquivo                                                              |
| Arquivo de cópia inválido       | Importação falha (configuração ou backup)                     | "Esse arquivo não parece ser uma cópia deste site. Confira se escolheu o arquivo certo (termina em .json) e tente de novo."                                                                                                                                                                                                                                  | Escolher outro arquivo; dados atuais não são tocados                          |
| Sem armazenamento (aba anônima) | Detectado ao carregar a página, antes de qualquer campo       | Tela de aviso cobrindo a tela toda: "Este navegador não vai guardar seus dados agora (aba anônima ou privada). Abra o site numa aba comum para continuar."                                                                                                                                                                                                   | Nenhuma ação dentro da aba; orienta a trocar de aba                           |

## 11. Microcopy por tela

### Antes de começar

| Elemento         | Texto                                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| Título           | "Bem-vindo ao Contratos de Aluguel"                                                                      |
| Ajuda            | "Se alguém já preparou seus dados em um arquivo, traga essa cópia. Senão, preenchemos agora, com calma." |
| Botão primário   | "Trazer cópia de configuração"                                                                           |
| Botão secundário | "Preencher agora"                                                                                        |

### Home

| Elemento        | Texto                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| Botão principal | "Novo contrato"                                                           |
| Atalhos         | "Meus dados" · "Meus imóveis" · "Contratos feitos" · "Cópia de segurança" |

### Assistente — geral

| Elemento                           | Texto                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------- |
| Indicador de progresso             | "Passo 3 de 6 — Datas e valores"                                                            |
| Botão avançar                      | "Continuar"                                                                                 |
| Botão voltar                       | "Voltar"                                                                                    |
| Botão cancelar (sai do assistente) | "Sair sem terminar" → confirmação: "O que você preencheu fica salvo. Quer sair mesmo?"      |
| Dica dos campos de data            | "Dia, mês e ano, como 01/03/2026." — sempre visível abaixo do campo, nunca como placeholder |

### Meus imóveis — Detalhes e aluguel

| Elemento                | Texto                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| Pergunta da localização | "Onde fica o imóvel?"                                                                       |
| Cartão urbano           | "Na cidade" — ajuda: "O imposto é o IPTU."                                                  |
| Cartão rural            | "Na zona rural" — ajuda: "Sítio, chácara ou fazenda. O imposto é o ITR."                    |
| Linha do imposto        | "IPTU" (na cidade) · "ITR" (na zona rural)                                                  |
| Opções de cada conta    | "O inquilino paga direto" · "Dividida entre as unidades" · "Eu pago" · "Não tem essa conta" |

No contrato, o imposto sai como "IPTU (Imposto Predial e Territorial Urbano)" ou "ITR (Imposto sobre a Propriedade Territorial Rural)". Conta marcada "Não tem essa conta" não aparece em nenhuma lista de contas do contrato.

### Rodapé (todas as telas com cabeçalho)

| Elemento       | Texto                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| Versão         | "Versão 1.0.0 · Modelo do contrato v2"                                                               |
| Crédito        | "Desenvolvido por nodechat" — a frase inteira é link para https://ryanpontes.com e abre em outra aba |
| Leitor de tela | "Desenvolvido por nodechat (abre em outra aba)" — o trecho entre parênteses só o leitor de tela ouve |

"nodechat" vai sempre em minúsculas. O link fica em `--color-text-muted`, sublinhado (não depende só da cor), com 48px de altura de toque. Versão e crédito nunca saem no contrato impresso nem no PDF.

### Regras opcionais (Meus dados e conferência)

| Elemento               | Texto                                                            |
| ---------------------- | ---------------------------------------------------------------- |
| Pergunta sobre animais | "Incluir regra sobre animais?"                                   |
| Pergunta sobre veículo | "Incluir regra sobre veículo de visitante?"                      |
| Opções (as duas)       | "Não incluir" (padrão de cadastro novo) · "Proibir" · "Permitir" |

"Não incluir" deixa o contrato calado sobre o assunto. "Permitir" veículo de visitante também não escreve nada no contrato; só a proibição vira parágrafo.

### Erros de campo (RF-11)

| Campo                     | Mensagem                                                    |
| ------------------------- | ----------------------------------------------------------- |
| CPF                       | "Esse CPF não confere. Confira os números."                 |
| RG                        | "Esse RG parece incompleto. Confira os números."            |
| CEP                       | "Esse CEP não parece completo. Confira os 8 números."       |
| Data                      | "Essa data não existe. Confira o dia, o mês e o ano."       |
| Valor em reais            | "Esse valor não parece reais. Use só números, como 900,00." |
| Campo obrigatório vazio   | "Falta preencher este campo para continuar."                |
| Percentual (multa, juros) | "Use só números, com vírgula se precisar, como 1,5."        |

Multa e juros aceitam vírgula decimal, até duas casas ("1,5", "0,33", "10"), com teclado decimal no celular. No contrato saem como "1,5% (um vírgula cinco por cento)".

### Bloqueio de geração (RF-04)

"Falta o CPF do inquilino para gerar o contrato." — leva direto ao campo, no passo correspondente.

### Confirmações destrutivas

| Ação               | Texto                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Remover imóvel     | "Remover o imóvel 'Rua das Flores, 100'? Os contratos já feitos com ele continuam no histórico."                   |
| Descartar rascunho | "Começar um novo contrato vai apagar o que você preencheu em 'Contrato de João Lima'. Quer mesmo começar de novo?" |
| Restaurar backup   | "Trazer esta cópia vai substituir tudo o que está aqui agora. Quer continuar?"                                     |

## 12. Lembrete de cópia de segurança

Aparece sempre na tela "Contrato gerado", em bloco inline (nunca pop-up por cima da tela), com um botão de ação e um link para dispensar — nunca repete duas vezes na mesma visita:

> "Contrato salvo neste aparelho. Para não perder seus dados se o celular ou o computador tiver algum problema, guarde uma cópia de segurança."
> **"Guardar cópia agora"** · _"Depois eu guardo"_

No app Android, "Guardar cópia agora" abre o "Compartilhar" e, na volta, o lembrete troca os dois botões pela mesma pergunta da seção 9: **"A cópia chegou onde você mandou?"** · **"Sim, chegou"** · **"Não, tentar de novo"**. Só o "Sim, chegou" grava a data e esconde o lembrete; fechar o "Compartilhar" sem escolher deixa o lembrete como estava.

## 13. Acessibilidade

- **Ordem de foco**: segue a ordem visual, de cima para baixo. Ao avançar de passo no assistente, o foco vai para o título do novo passo, anunciado por região viva (`aria-live="polite"`): "Passo 4 de 6, Garantia."
- **Rótulos**: todo campo com `<label>` associado ao input — nunca placeholder como único rótulo (placeholder some ao digitar, e quem tem baixa visão ou memória recente perde a referência). Textos de ajuda ligados por `aria-describedby`.
- **Erros**: anunciados com `aria-live="assertive"` junto ao campo, nunca só pela borda vermelha — sempre ícone + texto. Ao falhar o avanço, o foco move para o primeiro campo com erro.
- **Teclado**: toda ação alcançável por Tab/Shift+Tab; Enter confirma; Esc fecha a prévia do contrato e qualquer confirmação, devolvendo o foco a quem abriu. Grupos de escolha única (garantia, estado civil) navegam por setas.
- **Nada só por cor**: blocos recolhidos mostram ícone + palavra ("Mostrar outras condições" / "Ocultar"), nunca só uma seta mudando de cor.
- **Foco visível**: nunca remover o contorno de foco sem um substituto igualmente visível.
- **Alvos de toque**: 48–56px de altura mínima nos botões e campos, acima do mínimo de 44px do WCAG 2.2, por causa do público idoso.
- **Zoom**: layout testado a 200% sem rolagem lateral e sem perder campo.
- **Fonte**: inputs com pelo menos 16px, para não disparar zoom automático no celular.

## 14. Decisões tomadas sem perguntar

- Testemunhas entram como bloco opcional na Conferência, não como passo próprio — são poucos casos e não bloqueiam o fluxo principal.
- O cadastro de imóvel virou 2 telas, não 1 — juntos os campos do grupo B passam de 10 e feririam a regra de 1 assunto por tela.
- "Condições padrão" virou 2 cards ("Prazo e cobrança" e "Garantia e regras") em Meus Dados — os 7 campos do grupo C juntos excedem o limite de campos visíveis por tela.
- Vaga de garagem é pergunta do cadastro do imóvel, não do assistente — é característica fixa do imóvel, não varia por contrato.
- Animais e veículo de visitante ficam herdados do padrão, editáveis só dentro do bloco recolhido "Regras deste contrato" da conferência (antes previsto em "Outras condições" do passo 3; mudou nas stories 08/09) — evita repetir pergunta pouco variável em todo contrato novo.
- Animais e veículo de visitante são regras opcionais, com "Não incluir" como padrão (decisão de 02/12/2026): o contrato não fala desses assuntos a menos que o casal peça. Contratos e padrões feitos antes continuam com a escolha que tinham (sim → "Permitir", não → "Proibir").
- "Onde fica o imóvel?" fica na tela 2, logo acima de "Quem paga cada conta", e não junto do endereço: assim a pessoa vê a linha do imposto trocar de IPTU para ITR no mesmo lugar em que escolhe quem paga. Usa cartões grandes (como casa/kitnet) porque cada opção precisa de uma frase de ajuda.
- "Abrir impressão" na tela "Ver" do histórico (03/12/2026) vale no site e no app: no app é o único jeito de imprimir um contrato antigo; no site poupa procurar o "Imprimir" do navegador. Microcopy: botão principal "Abrir impressão", secundário "Voltar à lista"; os dois ficam fora do papel. Coberto por `Historico.test.tsx` (nome do arquivo e fora do papel).
- App Android (03/12/2026): os textos do passo 6 e da cópia de segurança valem no site e no app ("Toque em Abrir impressão…", "neste aparelho"). As outras telas ainda falam em "site" e "navegador" (Antes de começar, avisos de armazenamento e de versão, mensagens de importação); ajustar é item próprio.
- Contrato sem data de assinatura (decisão de 03/12/2026). Antes, a data era gravada sozinha no rascunho no dia em que se escolhia o imóvel e não havia tela para mudá-la; um contrato retomado dias depois, renovado, duplicado ou importado saía com a data errada. Agora o fecho leva lacunas (§7) e a data vem da caneta ou do gov.br. `templateVersion` 3; contratos antigos, que têm a data no snapshot, saem idênticos.
- A orientação gov.br abre com a assinatura em papel, não com o gov.br — o requisito RF-10 não distingue as duas, e pôr o digital primeiro faria parecer obrigatório para quem talvez não tenha conta gov.br configurada.
