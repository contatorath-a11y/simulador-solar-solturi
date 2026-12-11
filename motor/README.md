# Motor de cálculo: conta de luz com energia solar (Celesc e Copel)

Calcula a conta de luz com e sem solar em 2026, 2027 e 2028, com Fio B, ECR, ICMS, tributos federais, custo de disponibilidade e iluminação pública. Também calcula payback e financiamento.

Não traz tela nenhuma: é só a conta. JavaScript puro, sem dependências, roda no Node (20.10 ou mais novo) e em qualquer projeto web com Vite, Next.js ou similar.

**Versão 1.0.0, de 11/12/2026.**

## O que tem na pasta

| Arquivo | Para quê |
|---|---|
| `ESPECIFICACAO.md` | Todas as fórmulas, passo a passo, com exemplo resolvido. Serve para reescrever em qualquer linguagem |
| `PONTOS_A_CONFIRMAR.md` | O que ainda depende da ANEEL, do governo ou de fatura real. **Leia antes de publicar** |
| `src/index.mjs` | Porta de entrada: é daqui que a ferramenta importa |
| `src/conta.mjs` | A conta de luz do mês |
| `src/payback.mjs` | Payback mês a mês |
| `src/financiamento.mjs` | Parcela, taxa, entrada e carência |
| `dados/tarifas.json` | Tarifas da ANEEL. É o arquivo que muda a cada reajuste |
| `dados/celesc.json`, `dados/copel.json` | Impostos, iluminação e pontos a confirmar de cada uma |
| `testes/casos.json` e `casos.csv` | 672 contas prontas, para provar que a sua versão dá o mesmo resultado |

## Como rodar

```
npm run exemplo
npm test
```

Não precisa instalar nada.

## Como usar

```js
import { simularConta, simularPayback, calcularFinanciamento, fluxoNoBolso, paybackFinanciado } from "./src/index.mjs";

const r = simularConta({
  distribuidora: "celesc",   // "celesc" ou "copel"
  consumo: 1000,             // kWh por mês, o consumo total da casa
  ligacao: "tri",            // "mono", "bi" ou "tri"
  usoNaHora: 0.4,            // 0 a 1: quanto do consumo acontece enquanto o sol gera
  perfil: "novo",            // "gd1", "gd2" ou "novo"
  ano: 2027,
});

r.semSolar   // 1058.17  conta sem solar
r.total      // 304.03   conta com solar
r.linhas     // cada item da conta, com kWh, tarifa, valor e o que falta confirmar
```

### Perfis
| Valor | Quem é | Fio B | ECR |
|---|---|---|---|
| `gd1` | Pediu acesso até 07/01/2023 | não paga | não paga |
| `gd2` | Pediu acesso depois disso e já tem solar | 60% em 2026, 75% em 2027, 90% em 2028 | a partir de 2027 |
| `novo` | Vai instalar em 2027 (é uma GD II) | 75% em 2027, 90% em 2028 | a partir de 2027 |

### Opções
| Campo | Padrão | Serve para |
|---|---|---|
| `fatorEcr` | 0,524 | Mudar o percentual do ECR. Use `0` para mostrar a conta sem ECR |
| `cenario` | automático | Só Copel: `"isenta"` (até 48 meses da primeira compensação) ou `"tributada"` (depois) |
| `iluminacao` | Florianópolis ou Curitiba | **Trocar a iluminação pública pela da cidade do cliente** |
| `pisCofins` | 0,64% Celesc; 7,85% Copel | Alíquota do mês, só para contas de 2026 |
| `cbsIbs` | 10,5% | Alíquota da CBS + IBS a partir de 2027 |

Iluminação de outra cidade, por valor fixo ou por faixa:

```js
iluminacao: { tipo: "fixo", valor: 22.50 }
iluminacao: { tipo: "tabela_reais", faixas: [{ ate_kwh: 100, valor: 0 }, { ate_kwh: 300, valor: 12.4 }, { ate_kwh: null, valor: 30 }] }
```

### O que volta em `simularConta`
| Campo | Conteúdo |
|---|---|
| `semSolar`, `total` | Conta do mês sem e com solar, com iluminação |
| `energia` | Conta com solar, sem a iluminação |
| `linhas` | `consumo`, `creditos`, `minimo`, `fiob`, `icms`, `federais`, `ecr`, `cip`. As duas primeiras se anulam; a soma das linhas é o total |
| `kwh` | Consumo, rede, usado na hora, compensado e não compensado |
| `porKwh` | Tarifa, Fio B, benefício, ECR e tributos, por kWh |
| `minimoAplicado`, `avisos` | Se o custo de disponibilidade pesou na conta, e por quê |
| `aConfirmar` | Os pontos ainda em aberto que tocam essa conta. Cada linha também traz os seus |

### Payback e financiamento

```js
const cliente = { distribuidora: "copel", consumo: 1000, ligacao: "tri", usoNaHora: 0.3 };
const pb = simularPayback({ ...cliente, investimento: 25000 });
pb.meses                                        // 32 (payback à vista, em meses)

const fin = calcularFinanciamento({ valor: 25000, entrada: 0, prazo: 72, carencia: 3, modo: "taxa", taxa: 0.023 });
if (fin.ok) {
  fin.parcela                                   // 764.25
  paybackFinanciado(pb.serie, fin)              // payback contando os juros, em meses
  fluxoNoBolso(pb.serie, fin, 72)               // conta + parcela, mês a mês
}
```

Se o cliente só sabe a parcela, use `modo: "parcela", parcela: 780` e o motor descobre a taxa.

## Limites: o que o motor não faz

1. **Só residencial B1.** Comércio, rural, baixa renda e Grupo A têm outras tarifas e outros impostos.
2. **Só usina do mesmo titular.** Geração compartilhada, consórcio e cooperativa pagam mais imposto.
3. **GD III não entra** (remota ou compartilhada acima de 500 kW).
4. **A usina gera todo o consumo.** Todo kWh que vem da rede é compensado, até o limite do custo de disponibilidade.
5. **Iluminação só de Florianópolis e Curitiba.** Para outra cidade, informe a da cidade do cliente.
6. **Sem bandeira tarifária** (bandeira verde).
7. **Fatura que cruza 1º de janeiro** não é dividida por dias: o mês inteiro usa a regra do ano.

## Manutenção

| Quando | O que mudar |
|---|---|
| 24/06/2027 (Copel) e 22/08/2027 (Celesc) | Tarifas novas em `dados/tarifas.json` |
| Quando a ANEEL fixar o ECR | `FATOR_ECR_PREVIA` em `src/conta.mjs` |
| Quando a CBS for promulgada | `tributos_2027` nos dois arquivos de `dados/` |
| A cada trimestre | IPCA projetado em `src/payback.mjs` |

Depois de mudar tarifa, fator ou imposto, os valores de `testes/casos.json` deixam de valer: eles são a foto de 11/12/2026.

## Aviso

O resultado é uma simulação. Não é fatura e não tem vínculo com a Celesc, a Copel ou a ANEEL. Diga isso na tela.
