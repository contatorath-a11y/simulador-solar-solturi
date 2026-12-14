# Simulador de economia solar — Solturi Energia Solar

Ferramenta do consultor comercial da Solturi (parceira WEG) para mostrar ao cliente quanto ele paga de energia **sem solar** e **com solar**, e qual o percentual de economia. Atende Santa Catarina (Celesc e cooperativas) e Paraná (Copel, Cocel e Energisa Sul-Sudeste).

O que a ferramenta calcula:

- conta do mês sem e com solar, separando **Fio B**, **ECR** (Encargo Complementar de Recursos), **ICMS**, PIS/Cofins, CBS/IBS, custo de disponibilidade e iluminação pública (COSIP);
- consumo simultâneo igual ao consumo de dia do perfil de consumo, com a opção de informar outro valor à mão: a energia usada enquanto o sistema gera não passa pelo medidor e não paga nada;
- unidade consumidora beneficiária (recebe créditos de um sistema em outra unidade): consumo simultâneo sempre em 0%;
- grupo B (residencial, comercial, industrial, rural, irrigante) e grupo A (horossazonal verde e optante pelo grupo B);
- bandeiras tarifárias: quanto o cliente paga a mais em cada bandeira sem solar e com solar;
- aba de baterias WEG (SBW 200 CB057 W00, SBW 200 CB115 W00 e BESS 125 kW / 241 kWh), com sugestão de quantidade e economia a cada bateria a mais;
- pagamento à vista, com entrada ou 100% financiado, e payback mês a mês;
- leitura da fatura em PDF (Celesc e Copel) para preencher os campos;
- relatório em PDF com papel timbrado, dados do cliente e nome do consultor;
- modo noite e modo dia, e botão de novo atendimento.

## Como abrir

O simulador é uma página estática na pasta `site/`, sem servidor e sem instalação.

- **GitHub Pages:** em *Settings > Pages*, escolha *Deploy from a branch*, ramo `main`, pasta `/ (root)`. O endereço do Pages abre direto o simulador.
- **No computador:** abra `site/index.html` no navegador (é preciso internet para carregar as bibliotecas de PDF e a fonte).
- **Pelo Claude:** o mesmo simulador está publicado como artifact.

Fora do Claude tudo funciona, com uma diferença: faturas escaneadas ou em foto precisam da leitura pelo Claude. Faturas em PDF digital (as que a Celesc e a Copel mandam por e-mail) são lidas na própria página.

## Pastas

| Pasta / arquivo | O que tem |
|---|---|
| `site/` | O simulador pronto: `index.html`, `app.js` (tela), `simulador.js` (regras e tarifas), `motor.js` (motor de cálculo), `leitor.js` (leitura da fatura), `relatorio.js` (PDF), `img/` |
| `fonte/simulador.src.js` | Fonte do `site/simulador.js`, com o marcador `__TARIFAS__` |
| `fonte/tarifas_aneel.json` | Tarifas 2026 da ANEEL (TE, TUSD, Fio B, TE SCEE, ponta e fora de ponta, demanda) de 27 distribuidoras de SC e PR |
| `fonte/leitor.src.js` | Fonte do `site/leitor.js` |
| `motor/` | Motor de cálculo Celesc/Copel original (v1.0.0), com especificação, pontos a confirmar e 672 casos de teste |
| `ferramentas/` | `construir.mjs` gera os arquivos do site; `empacotar-motor.mjs` transforma o motor em `site/motor.js` |
| `testes/` | Testes do simulador contra o motor e contra faturas reais |

Os arquivos `site/motor.js`, `site/simulador.js` e `site/leitor.js` são gerados. Altere as fontes e rode o build.

O build também carimba a versão (data e hora) no topo da página e no endereço dos scripts. Assim o navegador de quem já abriu o simulador baixa os arquivos novos. Rode `npm run build` sempre antes de subir uma alteração.

## Atualizar tarifas ou regras

Precisa do Node 20.10 ou mais novo. Não há dependências para instalar.

```
npm run build   # gera site/motor.js, site/simulador.js e site/leitor.js
npm test        # 7 testes do simulador + 6 do motor
```

No reajuste anual de uma distribuidora, atualize o bloco dela em `fonte/tarifas_aneel.json` (fonte: dados abertos da ANEEL, *Componentes tarifárias*) e rode os dois comandos.

O motor foi empacotado com uma única extensão: o parâmetro `injetado`, que limita a compensação à energia injetada no mês quando o sistema gera menos do que o consumo. Sem esse parâmetro o resultado é idêntico ao original, e os 672 casos de referência são conferidos no teste.

## Conferência com faturas reais

Os testes comparam o simulador com faturas reais (os valores ficam no teste, as faturas não ficam no repositório porque têm dados pessoais):

| Fatura | Fatura | Simulador |
|---|---|---|
| Celesc B3 optante, GD II, 09/2026 | R$ 2.303,90 | R$ 2.303,89 |
| Celesc A4 verde, GD I, 05/2026 | R$ 25.277,14 | R$ 25.277,13 |
| Copel A4 verde, 09/2026 | R$ 43.776,03 | R$ 43.776,07 |
| Celesc residencial bifásica, bandeira amarela, 06/2026 | R$ 392,15 | R$ 392,16 |

Valores sem energia reativa, juros e multas.

## Premissas e pontos a confirmar

- Fio B de 60% em 2026, 75% em 2027, 90% em 2028 e 100% a partir de 2029 (Lei 14.300/2022); GD I isento até 2045.
- ECR pela prévia da ANEEL (fator 52,4%), ajustável na tela.
- CBS e IBS de 10,5% a partir de 2027, ajustável na tela.
- ICMS de SC e PR por classe, conforme faturas reais.
- Payback com reajuste anual estimado das tarifas e perda de 0,5% ao ano na geração.
- A lista do que ainda depende de definição da ANEEL ou do governo está em `motor/PONTOS_A_CONFIRMAR.md` e na aba *Como calculamos* do simulador.

Simulação sem vínculo contratual: os valores reais dependem da fatura, da geração e das regras vigentes.
