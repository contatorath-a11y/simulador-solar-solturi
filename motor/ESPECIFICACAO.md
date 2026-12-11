# Especificação do cálculo

Tudo o que é preciso para refazer o motor em qualquer linguagem. Para saber se ficou igual, rode as 672 contas de `testes/casos.json`.

Tarifas sempre em R$/kWh **sem tributos**. Valores em R$ por mês. `arred(x; n)` arredonda a n casas, meio para cima.

## 1. Dados de entrada

| Símbolo | Significado |
|---|---|
| C | Consumo total da casa, em kWh por mês |
| s | Uso na hora (simultaneidade), de 0 a 1 |
| K | Custo de disponibilidade: 30 (mono), 50 (bi) ou 100 (tri) kWh |
| R | kWh que vêm da rede: `R = C x (1 - s)` |
| F | Fator do ECR: 0,524 (prévia) |

### Tarifas B1

| | Celesc | Copel |
|---|---|---|
| Ato | REH 3.602/2026 | REH 3.592/2026 |
| Vigência | 22/08/2026 a 21/08/2027 | 24/06/2026 a 23/06/2027 |
| TUSD | 0,41404 | 0,45717 |
| TE | 0,34571 | 0,31085 |
| TE SCEE | 0,04043 | 0,03020 |
| Fio B (componente inteira) | 0,132790301 | 0,2145356 |

### Impostos

| | Celesc | Copel |
|---|---|---|
| ICMS (i) | 12% nos primeiros 150 kWh e 17% no resto | 19% na conta inteira (isento se R for até 30 kWh) |
| PIS/Cofins em 2026 (p) | 0,64% (11/2026) | 7,85% (10/2026) |
| CBS + IBS a partir de 2027 (c) | 10,5% | 10,5% |

## 2. Valores por kWh

**Parcela do Fio B:** 60% em 2026, 75% em 2027, 90% em 2028. Na GD I é zero.

**Fio B pago:**
- Celesc: `arred(parcela x Fio B; 6)`
- Copel: `arred(TUSD x arred(parcela x Fio B / TUSD; 4); 6)`

A Celesc não arredonda o percentual (visto em fatura). A Copel arredonda, como a ANEEL publica.

**Benefício tarifário:** `TUSD + TE SCEE - Fio B pago`

**ECR** (GD II, a partir de 2027): `F x benefício`

**Fator de tributos (g)** da energia que paga tarifa cheia:
- 2026: `g = 1 / ((1 - i) x (1 - p))`
- 2027 em diante: `g = (1 + c) / (1 - i)`

A fórmula `1 / (1 - i - p)` está errada: não fecha com fatura real.

**Tributo federal por kWh compensado:**
- 2026, Celesc: zero
- 2026, Copel: `Fio B pago x p / (1 - p)`
- 2027 em diante, as duas: `c x (TUSD + TE SCEE)`

## 3. Quantos kWh são compensados

O crédito só abate até a conta, sem tributos, chegar ao custo de disponibilidade (REN 1.000/2021, art. 655-I). O que não cabe paga tarifa cheia.

```
se R < K:   n = 0                                 u = K
senão:      n = mín(R ; (R - K) x (TUSD + TE) / (TUSD + TE - Fio B pago))
            u = R - n
```

- `n`: kWh compensados. Pagam Fio B, ICMS, tributo federal e ECR.
- `u`: kWh que pagam tarifa cheia, com todos os tributos.
- `n` é arredondado a 6 casas.
- Na GD I o Fio B é zero, então a conta dá `n = R - K` e `u = K`.
- O ECR fica **fora** desse limite: é somado por cima (REN 1.176/2026, art. 310-A, § 3º).

## 4. Conta da Copel

Cada linha é arredondada a 2 casas e depois somada.

| Linha | Fórmula |
|---|---|
| Mínimo | `u x (TUSD + TE) x g` |
| Fio B | `n x Fio B pago` |
| ICMS | `n x ICMS por kWh compensado` |
| Tributo federal | `n x federal por kWh compensado` |
| ECR | `n x ECR` |

**ICMS por kWh compensado:** `i x base x g`, com base:
- **TUSD**, até 48 meses depois da primeira compensação
- **TUSD + TE**, depois dos 48 meses

Em 2026 o `g` já inclui o PIS/Cofins; em 2027, a CBS.

**Sem solar:** `arred(máx(C ; K) x (TUSD + TE) x g; 2)` + iluminação.

## 5. Conta da Celesc

### Faixas do ICMS
Os 150 kWh a 12% são contados **duas vezes, à parte: uma na TE e outra na TUSD**. Em cada uma, os 12% vão primeiro para a energia de tarifa cheia.

Ordem na TE:
1. `u` kWh de tarifa cheia
2. `máx(0; K - u)` kWh compensados que pagam ICMS (a "TE do mínimo")
3. o resto, isento

Ordem na TUSD:
1. `u` kWh de tarifa cheia
2. `n` kWh compensados, todos com ICMS

Se `R < K`, só existe o item 1, com `u = K`.

### Arredondamento em três passos
Para cada pedaço de q kWh, com tarifa t e alíquota i:

| Tipo | Passos |
|---|---|
| Tarifa cheia, 2026 | `base = arred(q x t)`; `valor = arred(base / ((1 - i) x (1 - p)))` |
| Tarifa cheia, 2027 | `base = arred(q x t)`; `valor = arred(base x (1 + c) / (1 - i))` |
| Compensada com ICMS, 2026 | `base = arred(q x t)`; `ICMS = arred(arred(base / (1 - i)) x i)` |
| TUSD compensada, 2027 | `base = arred(q x t)`; `ICMS = arred(arred(base x (1 + c) / (1 - i)) x i)` |
| TE do mínimo, 2027 | igual a 2026: a CBS não entra na base |
| TE isenta | `base = arred(q x t)`, uma por faixa |

### Linhas

| Linha | Fórmula |
|---|---|
| Mínimo | soma dos valores dos pedaços de tarifa cheia |
| ICMS | soma do ICMS dos pedaços compensados |
| Fio B | soma das bases dos pedaços compensados `- arred(n x TE) - arred(n x (TUSD - Fio B pago))` |
| Tributo federal | `arred(n x federal por kWh compensado)` |
| ECR | `arred(n x ECR)` |

A linha do Fio B pode dar 1 ou 2 centavos a mais ou a menos que `n x Fio B`: é o resíduo de arredondamento das linhas de crédito.

**Sem solar:** `máx(C ; K)` kWh de tarifa cheia, pelas faixas, na TE e na TUSD, mais a iluminação.

## 6. Iluminação pública

Não paga tributo. A faixa é definida por R (com solar) ou por C (sem solar).

- **Florianópolis:** valor em reais da faixa (`dados/celesc.json`).
- **Curitiba:** `mín( arred(percentual da faixa x TEIP) ; arred(10% x energia) )`. TEIP de 353,33 em 2026 e 422,41 em 2027. "Energia" é a conta sem a iluminação.

## 7. Total

`total = mínimo + Fio B + ICMS + tributo federal + ECR + iluminação`

## 8. Exemplo resolvido: Copel

1.000 kWh, trifásica, 40% na hora, cliente novo, 2027. `R = 600`, `K = 100`.

| Passo | Conta | Resultado |
|---|---|---|
| Percentual da TUSD | arred(0,75 x 0,2145356 / 0,45717; 4) | 0,3520 |
| Fio B pago | 0,45717 x 0,3520 | 0,160924 |
| Benefício | 0,45717 + 0,03020 - 0,160924 | 0,326446 |
| ECR | 0,524 x 0,326446 | 0,171058 |
| ICMS por kWh compensado | 0,19 x 0,45717 x 1,105 / 0,81 | 0,118497 |
| Federal por kWh compensado | 0,105 x 0,48737 | 0,051174 |
| kWh compensados | mín(600 ; 500 x 0,76802 / 0,607096 = 632,5) | 600 |

| Linha | Conta | R$ |
|---|---|---|
| Fio B | 600 x 0,160924 | 96,55 |
| ICMS | 600 x 0,118497 | 71,10 |
| CBS + IBS | 600 x 0,051174 | 30,70 |
| ECR | 600 x 0,171058 | 102,63 |
| Energia | | 300,98 |
| Iluminação | mín(16,92% x 422,41 = 71,47 ; 10% x 300,98) | 30,10 |
| **Total com solar** | | **331,08** |
| **Sem solar** | 1.047,73 + 104,77 | **1.152,50** |

## 9. Exemplo resolvido: Celesc

Mesmo caso.

| Passo | Conta | Resultado |
|---|---|---|
| Fio B pago | 0,75 x 0,132790301 | 0,099593 |
| Benefício | 0,41404 + 0,04043 - 0,099593 | 0,354877 |
| ECR | 0,524 x 0,354877 | 0,185956 |
| Federal por kWh compensado | 0,105 x 0,45447 | 0,047719 |
| kWh compensados (n) | 500 x 0,75975 / 0,660157 | 575,431299 |
| kWh de tarifa cheia (u) | 600 - 575,431299 | 24,568701 |

| Pedaço | kWh | ICMS | Base | Valor ou ICMS |
|---|---|---|---|---|
| TE cheia | 24,568701 | 12% | 8,49 | valor 10,66 |
| TUSD cheia | 24,568701 | 12% | 10,17 | valor 12,77 |
| TE do mínimo | 75,431299 | 12% | 26,08 | ICMS 3,56 |
| TE isenta | 50 + 450 | isenta | 17,29 + 155,57 | |
| TUSD compensada | 125,431299 | 12% | 51,93 | ICMS 7,83 |
| TUSD compensada | 450 | 17% | 186,32 | ICMS 42,17 |

| Linha | Conta | R$ |
|---|---|---|
| Mínimo | 10,66 + 12,77 | 23,43 |
| Fio B | 437,19 - 198,93 - 180,94 | 57,32 |
| ICMS | 3,56 + 7,83 + 42,17 | 53,56 |
| CBS + IBS | 575,431299 x 0,047719 | 27,46 |
| ECR | 575,431299 x 0,185956 | 107,00 |
| Iluminação | faixa de 401 a 600 kWh | 35,26 |
| **Total com solar** | | **304,03** |
| **Sem solar** | 1.002,85 + 55,32 | **1.058,17** |

## 10. Payback

Sistema ligado em janeiro de 2027. Para cada mês, até 30 anos:

1. **Tarifa do mês:** a de hoje até o fim da vigência. No dia seguinte, TUSD, TE, TE SCEE e Fio B sobem pelo IPCA projetado, e de novo a cada 12 meses. Vale a tarifa do dia 15. IPCA: 5,32% (2027), 4,02% (2028) e 4% depois (Boletim Focus de 04/12/2026).
2. **Fio B:** 75% em 2027, 90% em 2028 e 100% de 2029 em diante (premissa).
3. **Conta do mês:** sem solar e com solar, pelas seções 2 a 7.
4. **Perda dos painéis:** 0,5% por ano. `kWh perdidos = C x (1 - 0,995^anos)`. Cada um custa a diferença entre a tarifa cheia com tributos e o custo do kWh compensado (Fio B + ICMS + federal + ECR, divididos por n).
5. **Economia do mês:** `sem solar - com solar - custo dos kWh perdidos`.

O payback é o primeiro mês em que a economia acumulada alcança o investimento. Fator do ECR, impostos e iluminação ficam como em 2027. Não entram manutenção, troca de inversor nem correção do dinheiro no tempo.

Referência, para R$ 25.000, 1.000 kWh, trifásica e 30% na hora:

| | Sem ECR | Com ECR de 52,4% |
|---|---|---|
| Celesc | 29 meses | 34 meses |
| Copel | 27 meses | 32 meses |

## 11. Financiamento

- `financiado = valor - entrada`
- Na carência os juros viram dívida: `saldo = financiado x (1 + taxa)^carência`
- Parcela (Price): `saldo x taxa / (1 - (1 + taxa)^(-prazo))`
- A primeira parcela vence no mês `carência + 1`
- `total pago = entrada + parcela x prazo`
- **Sai do bolso no mês:** conta com solar + parcela. Compare com a conta sem solar
- **Payback financiado:** primeiro mês em que a economia acumulada alcança o total pago, com juros

A taxa é tratada como custo total (CET), com IOF e seguro dentro.

## 12. Fontes

- **Fio B e GD I:** Lei 14.300/2022, arts. 17, 26 e 27
- **ECR:** Lei 15.269/2025; REN ANEEL 1.176/2026 (art. 310-A da REN 1.000); NT 192/2026-STR (prévia de 52,4%)
- **Custo de disponibilidade e compensação:** REN ANEEL 1.000/2021, arts. 291 e 655-I
- **Tarifas:** dados abertos da ANEEL; REH 3.592/2026 (Copel) e REH 3.602/2026 (Celesc)
- **CBS e IBS:** LC 214/2025; PRS 76/2026 do Senado (a promulgar)
- **PIS/Cofins na compensada:** Lei 13.169/2015, art. 8º
- **ICMS em SC:** Lei 10.297/1996, art. 19; RICMS/SC, Anexo 2, art. 233; guia de geração distribuída da Celesc
- **ICMS no PR:** Lei 21.850/2023; Lei 19.595/2018; RICMS/PR, Anexo V, item 104-A
- **Iluminação:** Florianópolis, LC 790/2026; Curitiba, LC 46/2002 e LC 129/2021
- **IPCA:** Boletim Focus do Banco Central, 04/12/2026
