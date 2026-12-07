# PRD: contratos-aluguel (nome provisório)

## Problema e usuários

Um casal mais velho, dono de imóveis pequenos (casas e kitnets), não tem um modelo de contrato de locação. O casal tem pouca familiaridade digital e precisa de um jeito simples de gerar sozinho um contrato correto, do preenchimento ao PDF assinável.

Referência de estrutura: um contrato real de locação (~22 cláusulas). Ele serve de inspiração de formato e de anti-exemplo dos erros que a edição manual produz. Nenhum texto e nenhum dado dele entram no produto ou no repositório.

Usuários: o casal (locadores). Sem outros papéis, sem login, sem compartilhamento. O mantenedor faz a configuração inicial e acompanha o primeiro uso.

## Objetivo e métricas de sucesso

Uma página web estática em que o casal gera sozinho contratos de locação sem erro de forma, a partir de um modelo próprio validado por advogado.

Sem analytics no produto (decisão de privacidade). Medição manual, por observação:

| Tipo       | Métrica                                                                            | Baseline                              | Target                       | Sucesso se                          |
| ---------- | ---------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------- | ----------------------------------- |
| Primária   | Casal gera contrato completo sem ajuda                                             | 0% (hoje não há contrato padronizado) | 100% a partir do 2º contrato | casal não recorre a terceiros       |
| Secundária | Tempo para gerar contrato de imóvel já cadastrado                                  | sem baseline (processo novo)          | < 10 min                     | < 15 min                            |
| Guardrail  | Erro de forma no PDF (numeral × extenso, referência cruzada, parte sem assinatura) | presentes no contrato de referência   | zero                         | zero (revisão dos 2 primeiros PDFs) |

Failure mode: se o casal não gerar sozinho após 2 contratos reais, revisar o assistente com eles antes de qualquer feature nova.

## Entregável central: o modelo de contrato

O modelo é um entregável novo do projeto, não um texto herdado:

- **Texto-base redigido do zero**, inspirado só na estrutura da referência (cláusulas numeradas, parágrafos, blocos de assinatura), alinhado à Lei 8.245/91 e revisado por advogado uma vez antes do primeiro contrato real.
- **Template com variáveis nomeadas**: cada variável liga a um campo do formulário (tabela abaixo). Cláusulas condicionais entram ou saem conforme as respostas: fiador, caução, vaga de garagem, animais, taxa de pintura, contas do inquilino (individuais ou rateadas).
- **Duas variantes**: casa e kitnet. Diferenças previstas: descrição do imóvel, regras de área comum e convivência, contas rateadas. Detalhamento em aberto (decisão 6).

O que o modelo novo NÃO deve repetir (observado na referência):

- Forma: valor numérico divergente do extenso; erros de digitação em títulos de cláusula; referências cruzadas apontando para cláusula errada; parte citada em cláusula mas ausente do bloco de assinatura.
- Jurídico (base Lei 8.245/91, a validar por advogado): fiador e aluguel antecipado juntos, quando a lei veda mais de uma garantia (art. 37, § único) e só admite antecipação sem garantia (arts. 20 e 42; art. 43, III trata a cobrança indevida como contravenção); multa de atraso de 30%, acima do que tribunais costumam aceitar (comum: 10%); duas multas distintas para a mesma infração; reajuste em mês fixo do ano desvinculado da data de início, em conflito com a periodicidade mínima anual (Lei 10.192/01); "todas as obras" de conservação a cargo do inquilino e renúncias de direitos (art. 45 pode torná-las nulas); citações do Código Civil onde vale a Lei do Inquilinato.

## Escopo v1

1. Configuração inicial e tela "Meus dados" com os dados fixos do casal.
2. Lista de imóveis salvos, para escolher em vez de redigitar.
3. Assistente passo a passo para contrato novo: imóvel → inquilino → datas e valores → garantia → conferir → gerar.
4. Modelo em template com variáveis, cláusulas condicionais e variantes casa/kitnet.
5. Cálculos automáticos: extenso, data de término, numeração e referências entre cláusulas.
6. Histórico local com renovar/duplicar.
7. PDF/impressão A4, fiador e testemunhas só quando existirem.
8. Backup por arquivo: exportar e importar.
9. Orientação curta de assinatura pelo gov.br.

## Fora do escopo (v1)

- **Cobrança, recibos e controle de pagamentos**: o produto resolve o contrato, não a gestão. Revisitar se o casal pedir 3x depois de 3 meses de uso.
- **Envio por WhatsApp**: imprimem ou mandam o PDF por conta própria. Revisitar se pedirem após os primeiros contratos.
- **Multiusuário / sincronização entre aparelhos**: 1 casal, provavelmente 1 computador. Revisitar se usarem 2+ aparelhos e o backup manual falhar na prática.
- **Assinatura digital integrada**: a orientação gov.br (RF-10) cobre. Revisitar se a instrução não bastar no primeiro contrato real.
- **Outros tipos de contrato** (comercial, temporada): só residencial, variantes casa e kitnet. Revisitar se surgir caso real.

## Requisitos funcionais

- **RF-01 Configuração inicial e "Meus dados".** Três grupos fixos (casal, imóveis, condições padrão) preenchidos uma vez na tela "Meus dados" ou importados de arquivo de configuração preparado pelo mantenedor, pelo mesmo mecanismo do backup (RF-09); tudo editável depois. Aceite: com a configuração importada, a página abre na tela inicial com "Novo contrato" disponível, sem cadastro pendente.
- **RF-02 Imóveis salvos.** Adicionar, editar e remover imóveis; remoção pede confirmação em frase simples. Aceite: com 3 imóveis cadastrados, o assistente abre com a escolha entre eles, sem digitação.
- **RF-03 Assistente passo a passo.** Um assunto por tela, na ordem imóvel → inquilino → datas e valores → garantia → conferir → gerar; valores vêm pré-preenchidos pelos padrões salvos e qualquer um pode ser alterado naquele contrato sem mudar o padrão. Aceite: alterar a multa num contrato não altera a multa em "Meus dados"; dá para voltar sem perder o digitado.
- **RF-04 Template com variáveis.** O texto do contrato é um template com variáveis nomeadas, cada uma ligada a um campo; cláusulas condicionais entram ou saem conforme as respostas; variável não preenchida nunca aparece vazia nem com marcador no PDF: a geração bloqueia e aponta o campo. Aceite: tentar gerar sem o CPF do inquilino leva ao campo com aviso; nenhum PDF gerado contém marcador ou lacuna.
- **RF-05 Cálculos automáticos.** Extenso gerado para aluguel, caução, taxa de pintura e parcela (ex.: R$ 1.234,56 → "mil duzentos e trinta e quatro reais e cinquenta e seis centavos"); término = início + meses; numeração ordinal e referências cruzadas geradas pelo sistema; parte citada em cláusula se e somente se presente na assinatura. Aceite: nenhum número, extenso ou referência do PDF é digitado à mão.
- **RF-06 Variantes casa e kitnet.** O tipo do imóvel define a variante do modelo. Aceite: contrato de kitnet traz regras de área comum e contas rateadas quando configuradas; o de casa, não.
- **RF-07 Histórico com renovar/duplicar.** Contratos ficam listados no aparelho; "renovar" abre o assistente pré-preenchido com datas novas, "duplicar" copia tudo para editar. Aceite: renovar exige preencher só data de início e valores novos.
- **RF-08 PDF/impressão A4.** Saída fiel a contrato (título, cláusulas, parágrafos, blocos de assinatura com cidade e data), sem elementos de interface; blocos de fiador e testemunhas saem apenas quando existem, com renumeração sem buracos. Aceite: contrato sem fiador não contém a palavra "fiador".
- **RF-09 Backup.** "Guardar cópia de segurança" baixa um arquivo com tudo (configuração, imóveis, histórico); "Trazer cópia de volta" restaura, com confirmação antes de substituir. Aceite: exportar, limpar o navegador, importar e encontrar tudo como estava.
- **RF-10 Orientação gov.br.** Após gerar o PDF, tela com passo a passo curto de como assinar no portal do governo, em linguagem simples; só instrução. Aceite: cabe em uma rolagem e não usa termo técnico sem explicação.
- **RF-11 Máscaras e validação.** CPF, CEP, RG, moeda e data com máscara; CPF validado por dígito verificador; erro em frase do dia a dia ("Esse CPF parece incompleto. Confira os números."). Aceite: impossível chegar à conferência com CPF inválido ou obrigatório vazio.
- **RF-12 Nada se perde.** Cada passo salva no aparelho ao avançar; fechar a aba e reabrir retoma com aviso "Você tem um contrato pela metade. Continuar?". Aceite: fechar o navegador no passo 4 e reabrir recupera os 4 passos.

## Requisitos não funcionais

- **Privacidade / LGPD.** Dados pessoais ficam só no aparelho do casal; nada sai para servidor. Sem analytics, sem cookies de terceiros, sem scripts externos em tempo de execução. Dado "fixo" vive na configuração do aparelho, nunca no código: o site é estático e público, quem tiver o link vê o código, e aluguéis e regras mudam com o tempo. Dado real nunca entra no repositório; exemplos e testes usam dados fictícios.
- **Acessibilidade.** WCAG 2.2 AA. Fonte grande por padrão, botões grandes, contraste alto, navegável por teclado. Linguagem do dia a dia na interface ("inquilino", "dono do imóvel"); o termo jurídico só no texto do contrato.
- **Impressão.** A4 como formato de referência; o CSS de impressão é parte do produto. Uso provável: computador com impressora. Interface mobile-first a partir de 375px mesmo assim.
- **Offline.** Depois da primeira visita, a página abre e gera contratos sem internet. Implementação a cargo da @edu.
- **Hospedagem.** Estática. Sem variável de ambiente com segredo, sem backend.

## Dados e campos do contrato

Grupos A, B e C são fixos (configuração, RF-01); grupo D é preenchido a cada contrato. Exemplos fictícios.

| Grupo       | Campo                                                                                                                                                                        | Formato                                         | Obrig.                        | Padrão · exemplo fictício                                                             |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------- |
| A. Casal    | Qualificação de cada locador (1 ou 2): nome, nacionalidade, estado civil, profissão                                                                                          | texto / seleção                                 | sim                           | "Maria Souza, brasileira, casada, aposentada"                                         |
| A. Casal    | RG e CPF de cada locador                                                                                                                                                     | máscaras + validação CPF                        | sim                           | "1.234.567 · 123.456.789-09"                                                          |
| A. Casal    | Endereço dos locadores (rua, nº, bairro, cidade/UF, CEP)                                                                                                                     | texto + máscara CEP                             | sim                           | "Rua das Acácias, 10, Centro"                                                         |
| A. Casal    | Cidade de assinatura                                                                                                                                                         | texto                                           | sim                           | cidade dos locadores                                                                  |
| A. Casal    | Dados de recebimento (chave Pix ou conta)                                                                                                                                    | texto                                           | sim                           | "Pix: chave@exemplo.br"                                                               |
| B. Imóvel   | Tipo: casa ou kitnet                                                                                                                                                         | seleção                                         | sim                           | define a variante do modelo                                                           |
| B. Imóvel   | Endereço e identificação da unidade                                                                                                                                          | texto + máscara CEP                             | sim                           | "Rua das Flores, 100, kitnet 03"                                                      |
| B. Imóvel   | Descrição: quartos, banheiros, cozinha, vaga de garagem                                                                                                                      | número / seleção                                | sim                           | "1 quarto, 1 banheiro, cozinha conjugada, sem vaga"                                   |
| B. Imóvel   | Aluguel de referência                                                                                                                                                        | moeda                                           | sim                           | R$ 900,00                                                                             |
| B. Imóvel   | Contas (luz, água, lixo, IPTU): individuais ou rateadas                                                                                                                      | seleção por conta                               | sim                           | individuais                                                                           |
| C. Padrões  | Prazo (meses)                                                                                                                                                                | número                                          | sim                           | 12                                                                                    |
| C. Padrões  | Dia de vencimento                                                                                                                                                            | número 1 a 31                                   | sim                           | 5                                                                                     |
| C. Padrões  | Multa e juros por atraso                                                                                                                                                     | %                                               | sim                           | sugerido 10% (decisão 3)                                                              |
| C. Padrões  | Índice de reajuste                                                                                                                                                           | seleção                                         | sim                           | em aberto (decisão 4)                                                                 |
| C. Padrões  | Garantia habitual                                                                                                                                                            | fiador / caução / sem garantia + mês antecipado | sim                           | em aberto (decisão 2)                                                                 |
| C. Padrões  | Regras: animais, veículos de visitantes                                                                                                                                      | seleção                                         | sim                           | "não permitidos"                                                                      |
| C. Padrões  | Foro                                                                                                                                                                         | texto                                           | sim                           | cidade do imóvel                                                                      |
| D. Contrato | Inquilino: tratamento (Senhor/Senhora), nome, nacionalidade, estado civil, profissão, RG, CPF. Data de nascimento e telefone são opcionais e não entram no texto do contrato | texto + máscaras                                | sim, exceto os dois opcionais | "João Lima, brasileiro, solteiro, padeiro"                                            |
| D. Contrato | Imóvel escolhido                                                                                                                                                             | seleção da lista                                | sim                           | —                                                                                     |
| D. Contrato | Data de início (término calculado)                                                                                                                                           | data                                            | sim                           | —                                                                                     |
| D. Contrato | Valor do aluguel (extenso automático)                                                                                                                                        | moeda                                           | sim                           | pré-preenchido pelo de referência                                                     |
| D. Contrato | Garantia deste contrato                                                                                                                                                      | escolha exclusiva                               | sim                           | padrão do casal, alterável                                                            |
| D. Contrato | Fiador: nome, estado civil, RG, CPF, endereço; cônjuge (nome e CPF) quando casado                                                                                            | texto + máscaras                                | se fiador                     | cônjuge do fiador assina junto (anuência; a validar por advogado)                     |
| D. Contrato | Caução: valor (extenso automático)                                                                                                                                           | moeda                                           | se caução                     | limite de 3 aluguéis (Lei 8.245/91, art. 38, § 2º); acima disso o assistente bloqueia |
| D. Contrato | Taxa de pintura: total e parcela (extenso automático)                                                                                                                        | moeda                                           | opcional                      | legalidade pende advogado (decisão 5)                                                 |
| D. Contrato | Testemunhas (até 2): nome e CPF                                                                                                                                              | texto + máscara                                 | opcional                      | —                                                                                     |

## Riscos

1. **Jurídico.** O modelo novo nasce alinhado à Lei 8.245/91, mas só vale com revisão de advogado antes do primeiro contrato real (quem revisa: decisão 1). Sem essa revisão, o produto não entra em uso.
2. **Perda de dados locais.** Limpeza do navegador apaga tudo. Mitigação: RF-09 e lembrete de backup após cada contrato gerado.
3. **Adoção pelo casal.** Pouca familiaridade digital. Mitigação: configuração inicial pronta (RF-01), requisitos de UX como aceite (RF-03, RF-11), primeiro uso acompanhado pelo mantenedor.

## Exceções ao DNA do squad

Exceção consciente, decidida com o mantenedor: **sem banco, sem backend, sem login**. Multi-tenant, RLS, Supabase Auth e soft delete não se aplicam: não há servidor nem dado compartilhado, tudo vive no navegador do casal. Os 4 números de capacidade (QPS, payload, latency budget, tenant model) também não: site estático, 1 casal, zero requisição de API. Framework fica com a @edu, com uma restrição dura: **100% client-side**, build que gera site estático. Mobile-first e identidade visual própria seguem valendo.

## Decisões em aberto

1. **Revisão jurídica.** Quem revisa o modelo novo (advogado do casal ou indicado pelo mantenedor) e quando, antes do primeiro contrato real.
2. **Garantia habitual.** Default do casal entre fiador, caução ou sem garantia com 1 mês antecipado (escolha sempre exclusiva). Pende casal e advogado.
3. **Multa e juros por atraso.** Percentual padrão (proposta: 10%, com aviso no formulário para valores acima). Pende advogado.
4. **Índice de reajuste.** IGP-M ou IPCA como padrão, sempre anual a partir do início do contrato. Pende advogado e casal.
5. **Taxa de pintura.** Mantida como cláusula opcional; legalidade da cobrança pende advogado.
6. **Variantes casa × kitnet.** Detalhamento das diferenças (área comum, convivência, rateio de contas). Pende casal.
7. **Cidade e UF do casal e dos imóveis.** Dados a coletar pelo mantenedor; nada de cidade assumida no produto. Foro com padrão sugerido = cidade do imóvel.
8. **Nome definitivo e endereço de publicação** (Vercel, Netlify ou similar estático). Em aberto.
