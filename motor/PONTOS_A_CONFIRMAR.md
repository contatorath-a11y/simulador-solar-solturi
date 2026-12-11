# O que é certo e o que ainda falta confirmar

Os valores em reais abaixo são aproximados, para 1.000 kWh por mês, ligação trifásica, 40% usado na hora, em 2027.

## Como foi conferido

| | Celesc | Copel |
|---|---|---|
| Duas implementações independentes (JavaScript e Python) | batem, diferença máxima de 3 centavos | batem, diferença máxima de 2 centavos |
| Fatura real de GD II | **sim**, de 11/2026, diferença de 1 centavo | **não** |
| Fatura real de GD I | sim, de 09/2026, diferença de 3 centavos | não |
| Fatura real de 2027, com ECR e CBS | ainda não existe | ainda não existe |

**A Celesc está mais firme que a Copel.** Uma fatura real de GD II da Copel, de 2026, resolve quase todos os pontos da Copel de uma vez.

## O que é certo
- Tarifas da ANEEL em vigor: Celesc até 21/08/2027 e Copel até 23/06/2027.
- Fio B de 60% em 2026, 75% em 2027 e 90% em 2028 (Lei 14.300/2022).
- A GD I não paga Fio B (até 2045) nem ECR nestas duas distribuidoras.
- O ECR incide sobre o benefício tarifário da energia **compensada**. O que a casa usa na hora não paga.

## Vale para as duas

| Ponto | O que o motor usa | Peso se mudar |
|---|---|---|
| Percentual do ECR | 52,4%, prévia da ANEEL | R$ 2 por ponto percentual |
| Mês em que o ECR começa | janeiro de 2027 | o ECR inteiro, cerca de R$ 105 |
| CBS e IBS sobre a energia compensada | incidem, sobre TUSD + TE SCEE | R$ 27 a R$ 31 |
| CBS e IBS dentro da base do ICMS | dentro | R$ 5 a R$ 7 |
| Alíquota da CBS + IBS | 10,5%, aprovada no Senado em 09/12/2026, falta promulgar | R$ 3 a R$ 4 por ponto |
| Fio B de 2029 em diante | 100%, só no payback | muda o payback |

## Só Celesc

| Ponto | O que o motor usa | Peso se mudar |
|---|---|---|
| ICMS sobre o ECR | não incide | R$ 22 |
| Faixa da iluminação de quem tem solar | kWh medido da rede | R$ 20 (só Florianópolis) |
| ECR e custo de disponibilidade | ECR somado por fora do mínimo | R$ 12 |

## Só Copel

| Ponto | O que o motor usa | Peso se mudar |
|---|---|---|
| **Forma do custo de disponibilidade na GD II** | compensa só até o mínimo, igual à Celesc | **até R$ 60** |
| Fim da isenção de ICMS da TE após 48 meses | cliente novo está isento | R$ 53 depois dos 48 meses |
| Iluminação de Curitiba | teto de 10% sobre a conta já reduzida | R$ 41 |
| ICMS sobre o ECR | não incide | R$ 2 |

## Recomendações para a ferramenta
1. Mostrar o percentual do ECR como **prévia**, nunca como número definitivo.
2. Na Copel, perguntar **em que mês o cliente começou a compensar** (define os 48 meses).
3. Perguntar a **cidade**, ou o valor da iluminação que vem na conta do cliente.
4. Mostrar o que está em `aConfirmar` de cada linha.
