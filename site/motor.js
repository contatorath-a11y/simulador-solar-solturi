/* Motor de cálculo Celesc/Copel v1.0.0, empacotado para o navegador.
   Extensão: caso.injetado limita a compensação à energia injetada (sem ele, resultado idêntico ao original). */
(function (global) {
"use strict";
const tarifasJson = {"_leia":"R$/kWh sem tributos, B1 residencial convencional, bandeira verde. Fonte: dados abertos da ANEEL (tarifas homologadas e componentes tarifárias), extraídos em 08/12/2026. FIOB = componente TUSD Fio B inteira (100%). Atualize a cada reajuste: só este arquivo muda.","distribuidoras":{"celesc":{"nome":"Celesc","ato":"REH ANEEL 3.602, de 18/08/2026","vig_ini":"2026-08-22","vig_fim":"2027-08-21","B1":{"TUSD":0.41404,"TE":0.34571,"TE_SCEE":0.04043,"FIOB":0.132790301}},"copel":{"nome":"Copel","ato":"REH ANEEL 3.592, de 23/06/2026","vig_ini":"2026-06-24","vig_fim":"2027-06-23","B1":{"TUSD":0.45717,"TE":0.31085,"TE_SCEE":0.0302,"FIOB":0.2145356}}}};
const celescJson = {"id":"celesc","nome":"Celesc","uf":"SC","cidade_iluminacao":"Florianópolis","modelo":"celesc","tarifa":{"arredonda_percentual":false},"icms":{"modo":"faixa marginal","faixas":[{"ate_kwh":150,"aliquota":0.12},{"ate_kwh":null,"aliquota":0.17}],"nota":"12% nos primeiros 150 kWh e 17% no resto, contados à parte na TE e na TUSD, primeiro na parte não compensada.","fonte":"Lei SC 10.297/1996, art. 19; RICMS/SC, Anexo 2, art. 233, § 1º, II; guia de geração distribuída da Celesc"},"cenario_padrao":"padrao","cenarios":{"padrao":{"descricao":"ICMS sobre a TUSD cheia de todo kWh compensado; TE compensada isenta, menos a TE do mínimo","te_compensada":"isenta"}},"pis_cofins_2026":{"aliquota":0.0064,"mes":"11/2026","compensada":"zero","fonte":"página de tarifas da Celesc; Lei 13.169/2015, art. 8º. Muda todo mês."},"tributos_2027":{"cbs":0.104,"ibs":0.001,"por_fora":true,"cbs_na_base_icms":true,"base_compensada":"TUSD + TE SCEE","fonte":"LC 214/2025, arts. 12, 28, 344 e 347; referência de 10,5% aprovada pelo Senado em 09/12/2026 (PRS 76/2026), ainda a promulgar"},"iluminacao":{"tipo":"tabela_reais","faixas":[{"ate_kwh":100,"valor":0},{"ate_kwh":200,"valor":9.84},{"ate_kwh":400,"valor":17.71},{"ate_kwh":600,"valor":35.26},{"ate_kwh":800,"valor":42.19},{"ate_kwh":1000,"valor":55.32},{"ate_kwh":1300,"valor":64.97},{"ate_kwh":1600,"valor":72.72},{"ate_kwh":null,"valor":109.09}],"teto":null,"fonte":"Florianópolis: LC 790/2026, Anexo I (residencial). Faixa pelo kWh medido da rede."},"a_confirmar":[{"id":"inicio_ecr","texto":"Mês em que o ECR começa a ser cobrado e a forma da linha na fatura.","padrao":"cobrança desde janeiro de 2027","linhas":["ecr"],"anos":[2027,2028,2029],"perfis":["gd2","novo"]},{"id":"fator_ecr","texto":"Fator do ECR de 52,4% é prévia da ANEEL (NT 192/2026-STR). Cada ponto vale cerca de 0,35 centavo por kWh compensado.","padrao":"0,524","linhas":["ecr"],"anos":[2027,2028,2029],"perfis":["gd2","novo"]},{"id":"icms_ecr","texto":"ICMS sobre o ECR, se Santa Catarina tratar o ECR como uso da rede não compensado (até cerca de 3,8 centavos por kWh compensado).","padrao":"sem ICMS no ECR","linhas":["ecr"],"anos":[2027,2028,2029],"perfis":["gd2","novo"]},{"id":"ecr_no_limite","texto":"Forma do ECR junto do custo de disponibilidade. Adotado: por fora, somado por cima do mínimo (REN 1.176/2026, art. 310-A, § 3º).","padrao":"por fora do mínimo","linhas":["minimo","ecr"],"anos":[2027,2028,2029],"perfis":["gd2","novo"]},{"id":"cbs_aliquota","texto":"CBS de 10,4% + IBS de 0,1%: aprovada pelo Senado em 09/12/2026, falta promulgar.","padrao":"10,5%","linhas":["federais","icms","minimo"],"anos":[2027,2028,2029]},{"id":"cbs_compensada","texto":"Se a CBS e o IBS incidem sobre a energia compensada, e sobre qual base.","padrao":"incidem sobre TUSD + TE SCEE","linhas":["federais"],"anos":[2027,2028,2029]},{"id":"cbs_na_base_icms","texto":"Se a CBS e o IBS entram na base do ICMS em Santa Catarina.","padrao":"entram","linhas":["icms","minimo"],"anos":[2027,2028,2029]},{"id":"icms_tusd_justica","texto":"ICMS sobre a TUSD compensada pode ser contestado na Justiça (nenhuma decisão achada em SC).","padrao":"cobrado","linhas":["icms"]},{"id":"iluminacao_gd","texto":"Faixa da iluminação para quem tem solar (kWh medido da rede ou consumo total), correção pelo IPCA, e tabela de 2027 usada também em 2026. Vale só para Florianópolis.","padrao":"kWh medido da rede","linhas":["cip"]},{"id":"centavos","texto":"Empate exato no arredondamento de uma linha.","padrao":"meio para cima (até 1 centavo por linha)","linhas":["fiob","icms","ecr"]},{"id":"fio_b_2029","texto":"Regra do Fio B de 2029 em diante depende da ANEEL (Lei 14.300, art. 17).","padrao":"100% do Fio B","linhas":["fiob"],"anos":[2029],"perfis":["gd2","novo"]}]};
const copelJson = {"id":"copel","nome":"Copel","uf":"PR","cidade_iluminacao":"Curitiba","modelo":"copel","tarifa":{"arredonda_percentual":true},"icms":{"modo":"conta inteira","faixas":[{"ate_kwh":30,"aliquota":0},{"ate_kwh":null,"aliquota":0.19}],"nota":"Até 30 kWh, isento; passou de 30, 19% na conta inteira.","fonte":"Lei PR 21.850/2023; Lei PR 19.595/2018; RICMS/PR, Anexo V, item 104-A"},"cenario_padrao":"isenta","cenarios":{"isenta":{"descricao":"Até 48 meses da primeira compensação: ICMS só sobre a TUSD cheia do kWh compensado","te_compensada":"isenta"},"tributada":{"descricao":"Depois dos 48 meses: ICMS sobre TUSD + TE do kWh compensado","te_compensada":"tributada","aviso_perfis":{"novo":"Cliente novo de 2027 está dentro dos 48 meses: este cenário serve só para comparação.","gd2":"GD II começou em 2023 ou depois: só sai dos 48 meses a partir de 01/2027, conforme o mês de início."}}},"pis_cofins_2026":{"aliquota":0.0785,"mes":"10/2026","compensada":"fio_b_pago","fonte":"faturas da Copel de 10/2026 (PIS 1,40% + Cofins 6,45%). Muda todo mês."},"tributos_2027":{"cbs":0.104,"ibs":0.001,"por_fora":true,"cbs_na_base_icms":true,"base_compensada":"TUSD + TE SCEE","fonte":"LC 214/2025, arts. 12, 28, 344 e 347; referência de 10,5% aprovada pelo Senado em 09/12/2026 (PRS 76/2026), ainda a promulgar"},"iluminacao":{"tipo":"percentual_x_teip","faixas":[{"ate_kwh":100,"pct":0},{"ate_kwh":130,"pct":0.0177},{"ate_kwh":150,"pct":0.0266},{"ate_kwh":170,"pct":0.0337},{"ate_kwh":200,"pct":0.0354},{"ate_kwh":220,"pct":0.0532},{"ate_kwh":300,"pct":0.0673},{"ate_kwh":350,"pct":0.0921},{"ate_kwh":400,"pct":0.1063},{"ate_kwh":450,"pct":0.1232},{"ate_kwh":500,"pct":0.1382},{"ate_kwh":550,"pct":0.1541},{"ate_kwh":600,"pct":0.1692},{"ate_kwh":700,"pct":0.1843},{"ate_kwh":800,"pct":0.2153},{"ate_kwh":850,"pct":0.2498},{"ate_kwh":1000,"pct":0.2623},{"ate_kwh":1200,"pct":0.3083},{"ate_kwh":null,"pct":0.3544}],"teip":{"2026":353.33,"2027":422.41},"teto":0.1,"fonte":"Curitiba: LC 46/2002 com a LC 129/2021. Valor = percentual da faixa x TEIP, com teto de 10% da energia da fatura. Faixa pelo kWh medido da rede."},"a_confirmar":[{"id":"inicio_ecr","texto":"Mês em que o ECR começa a ser cobrado e a forma da linha na fatura.","padrao":"cobrança desde janeiro de 2027","linhas":["ecr"],"anos":[2027,2028,2029],"perfis":["gd2","novo"]},{"id":"fator_ecr","texto":"Fator do ECR de 52,4% é prévia da ANEEL (NT 192/2026-STR). Cada ponto vale cerca de 0,33 centavo por kWh compensado.","padrao":"0,524","linhas":["ecr"],"anos":[2027,2028,2029],"perfis":["gd2","novo"]},{"id":"minimo_gd2","texto":"Forma do custo de disponibilidade na GD II: nenhuma fatura da Copel com o limite atuando foi vista. É o ponto de maior peso.","padrao":"compensação limitada, sem tributos (igual à Celesc)","linhas":["minimo","fiob"],"perfis":["gd2","novo"]},{"id":"iluminacao_gd","texto":"COSIP de Curitiba com solar: teto de 10% sobre a fatura já reduzida e faixa pelo kWh da rede. Vale só para Curitiba.","padrao":"teto sobre a energia já compensada","linhas":["cip"]},{"id":"prazo_48_meses","texto":"Isenção de ICMS da TE por 48 meses: a ferramenta precisa perguntar o mês da primeira compensação.","padrao":"cliente novo: dentro dos 48 meses","linhas":["icms"]},{"id":"pis_cofins_compensada","texto":"Base do PIS/Cofins sobre a energia compensada em 2026.","padrao":"só sobre o Fio B pago","linhas":["federais"],"anos":[2026],"perfis":["gd2","novo"]},{"id":"gd1_icms_tusd","texto":"GD I paga ICMS sobre a TUSD compensada (a lei estadual não separa GD I de GD II).","padrao":"paga","linhas":["icms"],"perfis":["gd1"]},{"id":"icms_ecr","texto":"ICMS sobre a parte de TE do ECR (cerca de 0,4 centavo por kWh compensado).","padrao":"sem ICMS no ECR","linhas":["ecr"],"anos":[2027,2028,2029],"perfis":["gd2","novo"]},{"id":"cbs_aliquota","texto":"CBS de 10,4% + IBS de 0,1%: aprovada pelo Senado em 09/12/2026, falta promulgar.","padrao":"10,5%","linhas":["federais","icms","minimo"],"anos":[2027,2028,2029]},{"id":"cbs_compensada","texto":"Se a CBS e o IBS incidem sobre a energia compensada, e sobre qual base.","padrao":"incidem sobre TUSD + TE SCEE","linhas":["federais"],"anos":[2027,2028,2029]},{"id":"cbs_na_base_icms","texto":"Se a CBS e o IBS entram na base do ICMS no Paraná (posição da Fazenda vista só em fonte secundária).","padrao":"entram","linhas":["icms","minimo"],"anos":[2027,2028,2029]},{"id":"centavos","texto":"Arredondar ou truncar cada linha.","padrao":"arredonda","linhas":["fiob","icms","federais","ecr","cip"]},{"id":"fio_b_2029","texto":"Regra do Fio B de 2029 em diante depende da ANEEL (Lei 14.300, art. 17).","padrao":"100% do Fio B","linhas":["fiob"],"anos":[2029],"perfis":["gd2","novo"]}]};
const Conta = (function () {

// Motor da conta de luz com energia solar (Grupo B, B1 residencial): Celesc e Copel.
// JavaScript puro, sem dependências. As fórmulas estão explicadas em ESPECIFICACAO.md.
// Toda tarifa entra em R$/kWh SEM tributos (como a ANEEL publica). Todo valor sai em R$ por mês.

/** Parte do Fio B paga pela GD II (Lei 14.300/2022, art. 27). De 2029 em diante a regra ainda não existe: premissa de 100%. */
const PARCELA_FIO_B = { 2026: 0.6, 2027: 0.75, 2028: 0.9 };
/** Fator do ECR. É PRÉVIA (NT 192/2026-STR/ANEEL). Nunca deixe fixo na tela: é parâmetro. */
const FATOR_ECR_PREVIA = 0.524;
/** Custo de disponibilidade em kWh, por tipo de ligação (REN ANEEL 1.000/2021, art. 291). */
const MINIMO_KWH = { mono: 30, bi: 50, tri: 100 };
/** Linhas do resultado, sempre nesta ordem. */
const IDS_LINHAS = ["consumo", "creditos", "minimo", "fiob", "icms", "federais", "ecr", "cip"];

// Arredondamento meio para cima, à prova do erro de ponto flutuante (172,855 vira 172,86).
const rN = (x, n) => Math.round(x * 10 ** n) / 10 ** n;
const arred2 = (x) => (Math.sign(x) * Math.round(Number((Math.abs(x) * 100).toPrecision(12)))) / 100;
const soma = (...v) => arred2(v.reduce((a, b) => a + b, 0));

/**
 * Junta a regra da distribuidora (dados/<id>.json) com a tarifa (dados/tarifas.json).
 * Quando a ANEEL reajustar, só dados/tarifas.json muda.
 */
function montarRegra(regraJson, tarifas) {
  const d = tarifas?.distribuidoras?.[regraJson.id];
  if (!d) throw new Error(`Tarifa não achada em tarifas.json: ${regraJson.id}`);
  const { TUSD, TE, TE_SCEE, FIOB } = d.B1;
  return { ...regraJson, tarifa: { ...regraJson.tarifa, valores: { TUSD, TE, TE_SCEE, FIOB, ato: d.ato, vig_ini: d.vig_ini, vig_fim: d.vig_fim } } };
}

/** Percentual da TUSD que a GD II paga a título de Fio B no ano. */
function percentualDaTusd(regra, parcela, T) {
  const bruto = (parcela * T.FIOB) / T.TUSD;
  return regra.tarifa.arredonda_percentual ? rN(bruto, 4) : bruto;
}

/** Tributos do ano. 2026: PIS/Cofins por dentro. 2027 em diante: CBS + IBS por fora. */
function montarTributos(regra, ano, caso) {
  if (ano < 2027) {
    const p = caso.pisCofins ?? regra.pis_cofins_2026.aliquota;
    return { regime: "pis_cofins", p, c: 0, dentro: false, g: (i) => 1 / ((1 - i) * (1 - p)), icmsDe: (i, V) => (i * V) / ((1 - i) * (1 - p)) };
  }
  const t = regra.tributos_2027;
  const c = caso.cbsIbs ?? t.cbs + t.ibs;
  const dentro = caso.cbsNaBaseIcms ?? t.cbs_na_base_icms;
  return {
    regime: "cbs_ibs", p: 0, c, dentro,
    g: (i) => (dentro ? (1 + c) / (1 - i) : 1 / (1 - i) + c),
    icmsDe: (i, V) => (i * V * (dentro ? 1 + c : 1)) / (1 - i),
  };
}

/** Iluminação pública. kwh define a faixa; energia é o valor da energia na fatura, já arredondado (para o teto). */
function iluminacao(regra, ano, kwh, energia) {
  const il = regra.iluminacao, k = rN(kwh, 6);
  if (il.tipo === "fixo") return { valor: il.valor, tetoAplicado: false };
  const f = il.faixas.find((x) => x.ate_kwh == null || k <= x.ate_kwh);
  let v;
  if (il.tipo === "tabela_reais") v = f.valor;
  else if (il.tipo === "percentual_x_teip") {
    const anos = Object.keys(il.teip).map(Number).filter((a) => a <= ano);
    v = arred2(f.pct * il.teip[Math.max(...anos)]);        // depois do último ano publicado, vale o último
  } else throw new Error(`Tipo de iluminação desconhecido: ${il.tipo}`);
  const teto = il.teto != null ? arred2(il.teto * energia) : Infinity;
  return { valor: Math.min(v, teto), tetoAplicado: teto < v };
}

/**
 * Calcula a conta do mês.
 * @param {object} regra resultado de montarRegra()
 * @param {object} caso
 *   consumo     kWh/mês que a casa consome no total
 *   minimoKwh   30 | 50 | 100 (mono, bi, tri)
 *   usoNaHora   0 a 1: parte do consumo atendida na hora em que o sol gera (simultaneidade)
 *   perfil      "gd1" | "gd2" | "novo" ("novo" = GD II ligada em 2027)
 *   ano         2026 em diante
 *   fatorEcr    opcional (padrão 0,524); use 0 para a conta SEM ECR
 *   cenario     opcional (Copel: "isenta" | "tributada"; Celesc: "padrao")
 *   pisCofins, cbsIbs, cbsNaBaseIcms   opcionais, para trocar a alíquota sem editar o JSON
 */
function calcularConta(regra, caso) {
  const T = regra.tarifa?.valores;
  if (!T) throw new Error("Regra sem tarifa: monte com montarRegra(regraJson, tarifas)");
  const { consumo, minimoKwh: K, usoNaHora, perfil, ano } = caso;
  if (!["gd1", "gd2", "novo"].includes(perfil)) throw new Error(`Perfil inválido: ${perfil}`);
  if (perfil === "novo" && ano < 2027) throw new Error("Cliente novo só existe a partir de 2027");
  const parcela = PARCELA_FIO_B[ano] ?? (ano >= 2029 ? 1 : null);
  if (parcela == null) throw new Error("Use o ano de 2026 em diante");
  const nomeCen = caso.cenario ?? regra.cenario_padrao;
  const cen = regra.cenarios[nomeCen];
  if (!cen) throw new Error(`Cenário "${nomeCen}" não existe em ${regra.id}`);

  const avisos = [];
  if (cen.aviso_perfis?.[perfil]) avisos.push(cen.aviso_perfis[perfil]);
  const ehGd2 = perfil !== "gd1";
  const fator = caso.fatorEcr ?? FATOR_ECR_PREVIA;
  const tr = montarTributos(regra, ano, caso);

  // Valores por kWh, sem tributos
  const cheia = T.TUSD + T.TE;
  const pct = ehGd2 ? percentualDaTusd(regra, parcela, T) : 0;
  const fioBKwh = ehGd2 ? rN(T.TUSD * pct, 6) : 0;
  const beneficio = T.TUSD + T.TE_SCEE - fioBKwh;                    // benefício tarifário: a base do ECR
  const ecrKwh = ehGd2 && ano >= 2027 ? fator * beneficio : 0;

  const R = consumo * (1 - usoNaHora);                               // kWh que passam pela rede
  const H = consumo * usoNaHora;                                     // kWh usados na hora

  // Tributo federal por kWh compensado
  const fedCompKwh = tr.regime === "cbs_ibs" ? tr.c * (T.TUSD + T.TE_SCEE)
    : regra.pis_cofins_2026.compensada === "fio_b_pago" ? (fioBKwh * tr.p) / (1 - tr.p) : 0;

  const ctx = { regra, cen, T, tr, ano, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem: Math.max(consumo, K), cap: caso.injetado ?? Infinity };
  const r = regra.modelo === "copel" ? modeloCopel(ctx) : regra.modelo === "celesc" ? modeloCelesc(ctx) : null;
  if (!r) throw new Error(`Modelo desconhecido: ${regra.modelo}`);

  const cip = iluminacao(regra, ano, R, r.energia);                  // com solar: faixa pelo kWh medido da rede
  const cipSem = iluminacao(regra, ano, consumo, r.semSolarEnergia);
  if (cip.tetoAplicado) avisos.push("Iluminação limitada pelo teto sobre a energia.");

  const nomes = {
    consumo: "Consumo da rede (com tributos)", creditos: "Créditos da energia injetada", minimo: "Custo de disponibilidade (mínimo)",
    fiob: "Fio B (uso da rede)", icms: "ICMS sobre a energia compensada", federais: tr.regime === "pis_cofins" ? "PIS/Cofins" : "CBS + IBS",
    ecr: "ECR (Encargo Complementar de Recursos)", cip: "Iluminação pública",
  };
  const valores = { ...r.linhas, cip: cip.valor }, qtd = { ...r.qtd, cip: rN(R, 6) }, tarifas = { ...r.tarifas, cip: null };
  const aplicaveis = (regra.a_confirmar ?? []).filter((a) => (!a.anos || a.anos.includes(Math.min(ano, 2029))) && (!a.perfis || a.perfis.includes(perfil)));
  const linhas = IDS_LINHAS.map((id) => ({
    id, nome: nomes[id], qtd: qtd[id] ?? 0, tarifa: tarifas[id] ?? null, valor: (valores[id] ?? 0) + 0,
    aConfirmar: aplicaveis.filter((a) => a.linhas.includes(id)).map((a) => a.id),
  }));

  return {
    semSolar: soma(r.semSolarEnergia, cipSem.valor),
    total: soma(r.energia, cip.valor),
    energia: r.energia,
    linhas,
    kwh: { consumo, rede: R, naHora: H, compensado: r.kwhCompensado, naoCompensado: r.kwhNaoCompensado },
    porKwh: {
      cheia, cheiaComTributos: cheia * tr.g(r.aliquotaIcms), aliquotaIcms: r.aliquotaIcms, pctTusd: pct, fioB: fioBKwh,
      beneficio, ecr: ecrKwh, icmsCompensada: r.icmsCompKwh, federaisCompensada: fedCompKwh,
    },
    minimoAplicado: r.minimoAplicado,
    avisos,
    aConfirmar: aplicaveis.map(({ id, texto, padrao }) => ({ id, texto, padrao })),
    regra: { id: regra.id, cenario: nomeCen, regimeFederal: tr.regime, ato: T.ato, vig_fim: T.vig_fim },
  };
}

// ------------------------------------------------------------------------------------------ Copel
// ICMS de uma alíquota só na conta inteira; linhas arredondadas uma a uma.
function modeloCopel({ regra, cen, T, tr, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem, cap }) {
  const aliquota = (kwh) => regra.icms.faixas.find((f) => f.ate_kwh == null || rN(kwh, 6) <= f.ate_kwh).aliquota;
  const i = aliquota(R), g = tr.g(i);
  // base do ICMS no kWh compensado: TUSD cheia; fora dos 48 meses, TUSD + TE
  const icmsCompKwh = tr.icmsDe(i, T.TUSD + (cen.te_compensada === "tributada" ? T.TE : 0));

  let n, u;                                                          // n: kWh compensados; u: kWh que pagam tarifa cheia
  if (!ehGd2) { const nLim = Math.max(0, R - K); n = Math.min(nLim, cap); u = rN(R, 6) < K ? K : rN(R - n, 6); if (n < nLim) avisos.push(`Geração insuficiente: ${rN(n, 3)} kWh compensados; ${rN(u, 3)} kWh pagam tarifa cheia.`); }                     // GD I: K kWh cheios, o resto compensado
  else if (rN(R, 6) < K) { n = 0; u = K; }                           // rede abaixo do mínimo: nada compensado
  else {
    // Só se compensa até a conta sem tributos chegar ao custo de disponibilidade (REN 1.000, art. 655-I, § 2º, I):
    // (R - n) x (TUSD + TE) + n x Fio B = K x (TUSD + TE)
    const nLim = Math.min(R, rN(((R - K) * cheia) / (cheia - fioBKwh), 6));
    n = Math.min(nLim, cap);
    u = rN(R - n, 6);
    if (n < nLim) avisos.push(`Geração insuficiente: ${rN(n, 3)} kWh compensados; ${rN(u, 3)} kWh pagam tarifa cheia.`);
    else if (u > 0) avisos.push(`Mínimo aplicado: só ${rN(n, 3)} kWh compensados; ${rN(u, 3)} kWh pagam tarifa cheia.`);
  }
  const consumoV = arred2(R * cheia * g);
  const linhas = {
    consumo: consumoV, creditos: -consumoV,
    minimo: u > 0 ? arred2(u * cheia * g) : 0,
    fiob: arred2(n * fioBKwh), icms: arred2(n * icmsCompKwh), federais: arred2(n * fedCompKwh), ecr: arred2(n * ecrKwh),
  };
  return {
    linhas, energia: soma(linhas.minimo, linhas.fiob, linhas.icms, linhas.federais, linhas.ecr),
    semSolarEnergia: arred2(consumoSem * cheia * tr.g(aliquota(consumoSem))),
    minimoAplicado: u > 0, aliquotaIcms: i, icmsCompKwh, kwhCompensado: n, kwhNaoCompensado: u,
    qtd: { consumo: R, creditos: R, minimo: u, fiob: linhas.fiob ? n : 0, icms: linhas.icms ? n : 0, federais: linhas.federais ? n : 0, ecr: linhas.ecr ? n : 0 },
    tarifas: { consumo: cheia * g, creditos: -cheia * g, minimo: u > 0 ? cheia * g : null, fiob: fioBKwh, icms: icmsCompKwh, federais: fedCompKwh, ecr: ecrKwh },
  };
}

// ------------------------------------------------------------------------------------------ Celesc
// ICMS por faixa marginal (12% nos primeiros 150 kWh, 17% no resto), contada à parte na TE e na TUSD,
// primeiro na parte não compensada. Cada linha é arredondada em três passos: base, valor com tributo, ICMS.

/** Reparte [{q, tipo}] pelas faixas de ICMS, na ordem dada. */
function porFaixas(faixas, partes) {
  const out = [];
  let usado = 0;
  for (const p of partes) {
    let resto = p.q;
    for (const f of faixas) {
      if (resto <= 1e-9) break;
      const cabe = Math.max(0, (f.ate_kwh ?? Infinity) - usado);
      if (cabe <= 1e-9) continue;
      const q = Math.min(resto, cabe);
      out.push({ ...p, q, aliquota: f.aliquota });
      usado += q; resto -= q;
    }
  }
  return out;
}

/**
 * Um pedaço de linha. tipo:
 *   "cheia"        ICMS e tributo federal
 *   "icms"         compensada, só ICMS (em 2027 a CBS entra na base do ICMS)
 *   "icms_sem_cbs" TE do mínimo: compensada, só ICMS, sem CBS na base
 *   "isenta"       sem tributo
 */
function pedaco(q, tarifa, a, tipo, tr) {
  const base = arred2(q * tarifa);
  if (tipo === "isenta") return { base, valor: base, icms: 0 };
  if (tipo !== "cheia") {
    const comCbs = tipo === "icms" && tr.regime === "cbs_ibs" && tr.dentro;
    const icms = arred2(arred2((base * (comCbs ? 1 + tr.c : 1)) / (1 - a)) * a);
    return { base, valor: soma(base, icms), icms };
  }
  if (tr.regime === "pis_cofins") { const valor = arred2(base / ((1 - a) * (1 - tr.p))); return { base, valor, icms: arred2(valor * a) }; }
  if (tr.dentro) { const valor = arred2((base * (1 + tr.c)) / (1 - a)); return { base, valor, icms: arred2(valor * a) }; }
  const v = arred2(base / (1 - a));
  return { base, valor: soma(v, arred2(tr.c * base)), icms: arred2(v * a) };
}

function modeloCelesc({ regra, T, tr, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem, cap }) {
  const faixas = regra.icms.faixas;
  // Mesmo limite da Copel: a conta sem tributos não fica abaixo de K x (TE + TUSD). O ECR fica fora do limite.
  const abaixo = rN(R, 6) < K;
  const nLim = abaixo ? 0 : Math.min(R, rN(((R - K) * cheia) / (cheia - fioBKwh), 6));
  const n = Math.min(nLim, cap);
  const u = abaixo ? K : rN(R - n, 6);
  if (abaixo) avisos.push(`Mínimo aplicado: a rede (${rN(R, 3)} kWh) ficou abaixo do custo de disponibilidade; fatura ${K} kWh cheios.`);
  else if (n < nLim) avisos.push(`Geração insuficiente: ${rN(n, 3)} kWh compensados; ${rN(u, 3)} kWh pagam tarifa cheia.`);
  else if (u > 0 && ehGd2) avisos.push(`Mínimo aplicado: só ${rN(n, 3)} kWh compensados; ${rN(u, 3)} kWh pagam tarifa cheia.`);

  const tK = abaixo ? 0 : Math.max(0, K - u);                        // TE de K kWh paga ICMS mesmo compensada
  const calc = (s, tarifa) => ({ ...s, ...pedaco(s.q, tarifa, s.aliquota, s.tipo, tr) });
  const te = porFaixas(faixas, [{ q: u, tipo: "cheia" }, { q: tK, tipo: "icms_sem_cbs" }, { q: Math.max(0, R - u - tK), tipo: "isenta" }]).map((s) => calc(s, T.TE));
  const tusd = porFaixas(faixas, [{ q: u, tipo: "cheia" }, { q: n, tipo: "icms" }]).map((s) => calc(s, T.TUSD));
  const segs = [...te, ...tusd].filter((s) => s.q > 1e-9);
  const cheias = segs.filter((s) => s.tipo === "cheia"), comps = segs.filter((s) => s.tipo !== "cheia");

  const credTE = -arred2(n * T.TE), credTUSD = -arred2(n * (T.TUSD - fioBKwh));
  const toda = (q) => soma(...[T.TE, T.TUSD].flatMap((t) => porFaixas(faixas, [{ q, tipo: "cheia" }]).map((s) => pedaco(s.q, t, s.aliquota, "cheia", tr).valor)));
  const consumoV = toda(R);
  const linhas = {
    consumo: consumoV, creditos: -consumoV,
    minimo: soma(...cheias.map((s) => s.valor)),
    fiob: soma(...comps.map((s) => s.base), credTE, credTUSD),       // Fio B + resíduo de centavos das linhas de crédito
    icms: soma(...comps.map((s) => s.icms)), federais: arred2(n * fedCompKwh), ecr: arred2(n * ecrKwh),
  };
  const icmsQ = comps.filter((s) => s.icms).reduce((a, s) => a + s.q, 0);
  const icmsCompKwh = icmsQ ? linhas.icms / icmsQ : 0;
  return {
    linhas, energia: soma(linhas.minimo, linhas.fiob, linhas.icms, linhas.federais, linhas.ecr),
    semSolarEnergia: toda(consumoSem),
    minimoAplicado: u > 0, aliquotaIcms: faixas[faixas.length - 1].aliquota, icmsCompKwh, kwhCompensado: n, kwhNaoCompensado: u,
    qtd: { consumo: R, creditos: R, minimo: u, fiob: n, icms: icmsQ, federais: linhas.federais ? n : 0, ecr: linhas.ecr ? n : 0 },
    tarifas: { consumo: R ? consumoV / R : 0, creditos: R ? -consumoV / R : 0, minimo: u ? linhas.minimo / u : null, fiob: fioBKwh, icms: icmsCompKwh, federais: fedCompKwh, ecr: ecrKwh },
  };
}

return { PARCELA_FIO_B, FATOR_ECR_PREVIA, MINIMO_KWH, IDS_LINHAS, arred2, montarRegra, calcularConta };
})();

const Payback = (function () {
const { calcularConta } = Conta;
// Payback mês a mês de um sistema GD II ligado em janeiro de 2027.
// Premissas (mostre todas para o usuário):
// 1. Fio B de 75% em 2027 e 90% em 2028 (Lei 14.300). De 2029 em diante, 100%: é PREMISSA, a regra ainda não existe.
// 2. Tarifa de hoje até o fim da vigência; no dia seguinte, reajuste pelo IPCA projetado, e de novo a cada 12 meses.
//    Vale a tarifa do dia 15 de cada mês.
// 3. Painéis perdem 0,5% de geração por ano: o que a usina deixa de gerar é comprado da rede pela tarifa cheia.
// 4. Ficam como em 2027: fator do ECR, CBS/IBS, ICMS e iluminação pública.
// Payback simples: sem manutenção, sem troca de inversor e sem desconto do dinheiro no tempo.

const IPCA_FOCUS = { 2027: 0.0532, 2028: 0.0402, 2029: 0.04 };   // Boletim Focus do Banco Central, 04/12/2026
const IPCA_DEPOIS = 0.04;
const PERDA_PAINEL = 0.005;
const INICIO = 2027;
const MESES = 12 * 30;
const ipca = (ano) => IPCA_FOCUS[ano] ?? IPCA_DEPOIS;

/** Fator acumulado de reajuste no dia 15 do mês (1 enquanto vale a tarifa de hoje). vigFim: "AAAA-MM-DD". */
function fatorReajuste(vigFim, ano, mes) {
  const dia = `${ano}-${String(mes).padStart(2, "0")}-15`;
  const prox = new Date(vigFim + "T12:00:00Z");
  prox.setUTCDate(prox.getUTCDate() + 1);
  let f = 1;
  for (let n = 0; n < 40; n++) {
    const dt = new Date(prox);
    dt.setUTCFullYear(prox.getUTCFullYear() + n);
    if (dt.toISOString().slice(0, 10) > dia) break;
    f *= 1 + ipca(dt.getUTCFullYear());
  }
  return f;
}

/**
 * @param {object} regra  resultado de montarRegra()
 * @param {{ consumo: number, minimoKwh: number, usoNaHora: number, cenario?: string, fatorEcr?: number, investimento?: number }} e
 * @returns {{ meses: number|null, serie: {ano,mes,semSolar,comSolar,economia}[], anos: {ano,economiaMes,economiaAno,acumulado}[] }}
 *   meses: payback à vista (null se não se paga em 30 anos ou sem investimento); serie: 360 meses desde jan/2027
 */
function calcularPayback(regra, e) {
  const T0 = regra.tarifa.valores, memo = new Map();
  const conta = (ano, f) => {
    const chave = `${ano}|${f}`;
    if (!memo.has(chave)) {
      const valores = { ...T0, TUSD: T0.TUSD * f, TE: T0.TE * f, TE_SCEE: T0.TE_SCEE * f, FIOB: T0.FIOB * f };
      const r = calcularConta({ ...regra, tarifa: { ...regra.tarifa, valores } }, {
        consumo: e.consumo, minimoKwh: e.minimoKwh, usoNaHora: e.usoNaHora, perfil: "novo", ano, fatorEcr: e.fatorEcr, cenario: e.cenario,
      });
      const comp = r.kwh.compensado;
      const custoComp = comp > 0
        ? r.linhas.filter((l) => ["fiob", "icms", "federais", "ecr"].includes(l.id)).reduce((s, l) => s + l.valor, 0) / comp : 0;
      memo.set(chave, { sem: r.semSolar, com: r.total, cheia: r.porKwh.cheiaComTributos, custoComp });
    }
    return memo.get(chave);
  };

  const serie = [];
  let acum = 0, meses = null;
  for (let m = 0; m < MESES; m++) {
    const k = Math.floor(m / 12), ano = INICIO + k, mes = (m % 12) + 1;
    const c = conta(Math.min(ano, 2029), fatorReajuste(T0.vig_fim, ano, mes));
    const perdidos = e.consumo * (1 - (1 - PERDA_PAINEL) ** k);      // kWh que a usina deixou de gerar no ano k
    const economia = c.sem - c.com - perdidos * Math.max(0, c.cheia - c.custoComp);
    serie.push({ ano, mes, semSolar: c.sem, comSolar: c.sem - economia, economia });
    acum += economia;
    if (meses == null && e.investimento > 0 && acum >= e.investimento) meses = m + 1;
  }
  const anos = [];
  for (let k = 0, a = 0; k < MESES / 12; k++) {
    const doAno = serie.slice(k * 12, k * 12 + 12).reduce((s, x) => s + x.economia, 0);
    a += doAno;
    anos.push({ ano: INICIO + k, economiaMes: doAno / 12, economiaAno: doAno, acumulado: a });
  }
  return { meses, serie, anos };
}

return { IPCA_FOCUS, IPCA_DEPOIS, PERDA_PAINEL, INICIO, fatorReajuste, calcularPayback };
})();

const Financiamento = (function () {

// Financiamento do sistema: tabela Price, com entrada e carência.
// Tabela Price. Valor financiado = valor do sistema − entrada. Na carência os juros se somam à dívida:
// saldo = financiado × (1 + i)^carência, e a parcela é calculada sobre esse saldo; a 1ª parcela vence no mês carência + 1.
// A taxa (ou a parcela) informada é tratada como custo total (CET): IOF e seguro ficam dentro dela.

const LIMITES = { prazoMin: 6, prazoMax: 120, carenciaMax: 12, taxaMax: 0.1 };
const TAXA_REFERENCIA = 0.023;   // só um valor inicial para a tela (2,3% ao mês); troque pela taxa da proposta

/** Parcela fixa da tabela Price. Com taxa zero, divide o saldo pelo prazo. */
function parcelaPrice(pv, i, n) {
  return i === 0 ? pv / n : (pv * i) / (1 - (1 + i) ** -n);
}

/**
 * @param {{ valor: number, entrada: number, prazo: number, carencia: number, modo: "taxa"|"parcela", taxa?: number, parcela?: number }} e
 * @returns {{ ok: true, financiado: number, saldoInicio: number, taxa: number, parcela: number, totalPago: number, juros: number, primeiraParcelaMes: number }
 *         | { ok: false, erro: string }}
 */
function calcularFinanciamento(e) {
  const { valor, entrada = 0, prazo, carencia = 0, modo } = e;
  if (!(valor > 0)) return { ok: false, erro: "Informe o valor do sistema." };
  if (!(entrada >= 0) || entrada >= valor) return { ok: false, erro: "A entrada precisa ser menor que o valor do sistema." };
  if (!Number.isInteger(prazo) || prazo < LIMITES.prazoMin || prazo > LIMITES.prazoMax)
    return { ok: false, erro: `Use um prazo de ${LIMITES.prazoMin} a ${LIMITES.prazoMax} meses.` };
  if (!Number.isInteger(carencia) || carencia < 0 || carencia > LIMITES.carenciaMax)
    return { ok: false, erro: `Use uma carência de 0 a ${LIMITES.carenciaMax} meses.` };
  const financiado = valor - entrada;
  const parcelaCom = (i) => parcelaPrice(financiado * (1 + i) ** carencia, i, prazo);

  let taxa;
  if (modo === "taxa") {
    taxa = e.taxa;
    if (!(taxa >= 0) || taxa > LIMITES.taxaMax) return { ok: false, erro: "Use uma taxa de 0% a 10% ao mês." };
  } else {
    const p = e.parcela;
    if (!(p > 0)) return { ok: false, erro: "Informe a parcela." };
    if (p < financiado / prazo - 0.005)
      return { ok: false, erro: "Essa parcela não paga o valor financiado no prazo: seria juro negativo. Confira o prazo e a entrada." };
    if (p > parcelaCom(LIMITES.taxaMax)) return { ok: false, erro: "Essa parcela dá mais de 10% ao mês. Confira os números da proposta." };
    // a parcela cresce com a taxa: bisseção em [0, 10%]
    let lo = 0, hi = LIMITES.taxaMax;
    for (let k = 0; k < 200 && hi - lo > 1e-13; k++) {
      const m = (lo + hi) / 2;
      if (parcelaCom(m) < p) lo = m; else hi = m;
    }
    taxa = (lo + hi) / 2;
  }
  const saldoInicio = financiado * (1 + taxa) ** carencia;
  const parcela = modo === "taxa" ? parcelaPrice(saldoInicio, taxa, prazo) : e.parcela;
  const totalPago = entrada + parcela * prazo;
  return { ok: true, financiado, saldoInicio, taxa, parcela, totalPago, juros: totalPago - valor, primeiraParcelaMes: carencia + 1 };
}

/**
 * Quanto sai do bolso mês a mês: conta com solar + parcela, contra a conta sem solar.
 * Na carência não há parcela; depois da última parcela, só a conta com solar.
 * @param {{ semSolar: number, comSolar: number }[]} serie  meses desde jan/2027 (calcularPayback().serie)
 * @param {{ parcela: number, primeiraParcelaMes: number }} fin  resultado ok de calcularFinanciamento
 * @param {number} prazo
 * @param {number} [inicio=2027]
 */
function fluxoNoBolso(serie, fin, prazo, inicio = 2027) {
  const ultima = fin.primeiraParcelaMes + prazo - 1;   // mês (1 = jan/2027) da última parcela
  const meses = serie.slice(0, ultima + 12).map((x, i) => {
    const m = i + 1, parcela = m >= fin.primeiraParcelaMes && m <= ultima ? fin.parcela : 0;
    return { mes: m, semSolar: x.semSolar, comSolar: x.comSolar, parcela, sobra: x.semSolar - x.comSolar - parcela };
  });
  const p1 = meses[fin.primeiraParcelaMes - 1];
  const nAnos = Math.ceil((ultima + 12) / 12);
  const anos = Array.from({ length: nAnos }, (_, k) => {
    const a = meses.slice(k * 12, k * 12 + 12), media = (f) => a.reduce((s, x) => s + f(x), 0) / a.length;
    return { ano: inicio + k, semSolar: media((x) => x.semSolar), comSolar: media((x) => x.comSolar), parcela: media((x) => x.parcela) };
  });
  const primeiroPositivo = meses.findIndex((x) => x.mes >= fin.primeiraParcelaMes && x.sobra >= 0);   // a carência não conta
  return {
    primeiraParcela: p1,                                            // mês da 1ª parcela (o "conta + parcela" do ticket)
    sobraNasParcelas: meses.slice(0, ultima).reduce((s, x) => s + x.sobra, 0),   // do 1º mês até a última parcela
    depoisDeQuitar: meses[ultima],                                  // mês seguinte à última parcela
    mesQuitacao: ultima, anoQuitacao: inicio + Math.floor(ultima / 12),
    mesEconomiaPagaParcela: primeiroPositivo < 0 ? null : primeiroPositivo + 1,
    anos,
  };
}

/**
 * Payback com financiamento: mês em que a economia acumulada cobre tudo o que o cliente paga pelo sistema
 * (entrada + todas as parcelas, juros incluídos). À vista, o mesmo cálculo usa só o valor do sistema.
 * @param {{ economia: number }[]} serie  meses desde jan/2027 (calcularPayback().serie)
 * @param {{ totalPago: number }} fin
 * @returns {number|null}
 */
function paybackFinanciado(serie, fin) {
  let acum = 0;
  for (let m = 0; m < serie.length; m++) {
    acum += serie[m].economia;
    if (acum >= fin.totalPago) return m + 1;
  }
  return null;
}

return { LIMITES, TAXA_REFERENCIA, parcelaPrice, calcularFinanciamento, fluxoNoBolso, paybackFinanciado };
})();

const Index = (function () {
const { calcularConta, montarRegra, MINIMO_KWH, FATOR_ECR_PREVIA } = Conta;
const payback = Payback.calcularPayback;
// Porta de entrada do motor. Tudo o que a ferramenta precisa sai daqui.







const REGRAS = { celesc: montarRegra(celescJson, tarifasJson), copel: montarRegra(copelJson, tarifasJson) };

/** Cenário inicial sugerido. Copel: a GD I em geral já passou dos 48 meses de isenção da TE. */
const cenarioSugerido = (id, perfil) => (id === "copel" && perfil === "gd1" ? "tributada" : REGRAS[id].cenario_padrao);

function preparar(e) {
  const base = REGRAS[e.distribuidora];
  if (!base) throw new Error(`Distribuidora inválida: ${e.distribuidora} (use "celesc" ou "copel")`);
  const minimoKwh = MINIMO_KWH[e.ligacao];
  if (!minimoKwh) throw new Error(`Ligação inválida: ${e.ligacao} (use "mono", "bi" ou "tri")`);
  if (!(e.consumo > 0)) throw new Error("Consumo precisa ser maior que zero (kWh por mês)");
  if (!(e.usoNaHora >= 0 && e.usoNaHora <= 1)) throw new Error("usoNaHora vai de 0 a 1 (0,3 = 30%)");
  // iluminacao: troca a tabela da capital pela do município do cliente (mesmo formato do JSON), ou { tipo: "fixo", valor }
  return { regra: e.iluminacao ? { ...base, iluminacao: e.iluminacao } : base, minimoKwh };
}

/** Conta de luz de um mês, com e sem solar. */
function simularConta(e) {
  const { regra, minimoKwh } = preparar(e);
  return calcularConta(regra, {
    consumo: e.consumo, minimoKwh, usoNaHora: e.usoNaHora, perfil: e.perfil, ano: e.ano ?? 2027, fatorEcr: e.fatorEcr,
    cenario: e.cenario ?? cenarioSugerido(e.distribuidora, e.perfil), pisCofins: e.pisCofins, cbsIbs: e.cbsIbs,
  });
}

/** Payback de um sistema novo (GD II ligada em jan/2027). Para a versão sem ECR, passe fatorEcr: 0. */
function simularPayback(e) {
  const { regra, minimoKwh } = preparar(e);
  return payback(regra, { consumo: e.consumo, minimoKwh, usoNaHora: e.usoNaHora, cenario: e.cenario ?? regra.cenario_padrao, fatorEcr: e.fatorEcr, investimento: e.investimento });
}

return { REGRAS, cenarioSugerido, simularConta, simularPayback };
})();
global.Motor = { ...Conta, ...Payback, ...Financiamento, ...Index, dados: { tarifas: tarifasJson, celesc: celescJson, copel: copelJson } };
})(typeof window !== "undefined" ? window : globalThis);
