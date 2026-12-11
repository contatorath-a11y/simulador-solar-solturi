// Motor da conta de luz com energia solar (Grupo B, B1 residencial): Celesc e Copel.
// JavaScript puro, sem dependências. As fórmulas estão explicadas em ESPECIFICACAO.md.
// Toda tarifa entra em R$/kWh SEM tributos (como a ANEEL publica). Todo valor sai em R$ por mês.

/** Parte do Fio B paga pela GD II (Lei 14.300/2022, art. 27). De 2029 em diante a regra ainda não existe: premissa de 100%. */
export const PARCELA_FIO_B = { 2026: 0.6, 2027: 0.75, 2028: 0.9 };
/** Fator do ECR. É PRÉVIA (NT 192/2026-STR/ANEEL). Nunca deixe fixo na tela: é parâmetro. */
export const FATOR_ECR_PREVIA = 0.524;
/** Custo de disponibilidade em kWh, por tipo de ligação (REN ANEEL 1.000/2021, art. 291). */
export const MINIMO_KWH = { mono: 30, bi: 50, tri: 100 };
/** Linhas do resultado, sempre nesta ordem. */
export const IDS_LINHAS = ["consumo", "creditos", "minimo", "fiob", "icms", "federais", "ecr", "cip"];

// Arredondamento meio para cima, à prova do erro de ponto flutuante (172,855 vira 172,86).
const rN = (x, n) => Math.round(x * 10 ** n) / 10 ** n;
export const arred2 = (x) => (Math.sign(x) * Math.round(Number((Math.abs(x) * 100).toPrecision(12)))) / 100;
const soma = (...v) => arred2(v.reduce((a, b) => a + b, 0));

/**
 * Junta a regra da distribuidora (dados/<id>.json) com a tarifa (dados/tarifas.json).
 * Quando a ANEEL reajustar, só dados/tarifas.json muda.
 */
export function montarRegra(regraJson, tarifas) {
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
export function calcularConta(regra, caso) {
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

  const ctx = { regra, cen, T, tr, ano, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem: Math.max(consumo, K) };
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
function modeloCopel({ regra, cen, T, tr, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem }) {
  const aliquota = (kwh) => regra.icms.faixas.find((f) => f.ate_kwh == null || rN(kwh, 6) <= f.ate_kwh).aliquota;
  const i = aliquota(R), g = tr.g(i);
  // base do ICMS no kWh compensado: TUSD cheia; fora dos 48 meses, TUSD + TE
  const icmsCompKwh = tr.icmsDe(i, T.TUSD + (cen.te_compensada === "tributada" ? T.TE : 0));

  let n, u;                                                          // n: kWh compensados; u: kWh que pagam tarifa cheia
  if (!ehGd2) { n = Math.max(0, R - K); u = K; }                     // GD I: K kWh cheios, o resto compensado
  else if (rN(R, 6) < K) { n = 0; u = K; }                           // rede abaixo do mínimo: nada compensado
  else {
    // Só se compensa até a conta sem tributos chegar ao custo de disponibilidade (REN 1.000, art. 655-I, § 2º, I):
    // (R - n) x (TUSD + TE) + n x Fio B = K x (TUSD + TE)
    n = Math.min(R, rN(((R - K) * cheia) / (cheia - fioBKwh), 6));
    u = rN(R - n, 6);
    if (u > 0) avisos.push(`Mínimo aplicado: só ${rN(n, 3)} kWh compensados; ${rN(u, 3)} kWh pagam tarifa cheia.`);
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

function modeloCelesc({ regra, T, tr, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem }) {
  const faixas = regra.icms.faixas;
  // Mesmo limite da Copel: a conta sem tributos não fica abaixo de K x (TE + TUSD). O ECR fica fora do limite.
  const abaixo = rN(R, 6) < K;
  const n = abaixo ? 0 : Math.min(R, rN(((R - K) * cheia) / (cheia - fioBKwh), 6));
  const u = abaixo ? K : rN(R - n, 6);
  if (abaixo) avisos.push(`Mínimo aplicado: a rede (${rN(R, 3)} kWh) ficou abaixo do custo de disponibilidade; fatura ${K} kWh cheios.`);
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
