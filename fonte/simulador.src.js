/* Simulador Solturi: camada sobre o motor (window.Motor).
   - tarifas oficiais da ANEEL (componentes tarifárias 2026) de 27 distribuidoras de SC e PR
   - ICMS por estado e classe (faturas reais da Celesc), geração informada, Grupo A verde,
     baterias WEG, payback mês a mês e financiamento. */
(function (global) {
"use strict";
const M = global.Motor;
const TAR = __TARIFAS__;
const arred2 = M.arred2;
const rN = (x, n) => Math.round(x * 10 ** n) / 10 ** n;

const DISTRIBUIDORAS = [
  ["CELESC", "Celesc", "SC"], ["COPEL-DIS", "Copel", "PR"], ["COCEL", "Cocel", "PR"], ["ESS", "Energisa Sul-Sudeste", "PR"],
  ["CEJAMA", "Cejama", "SC"], ["CERAL ANITÁPOLIS", "Ceral Anitápolis", "SC"], ["CERBRANORTE", "Cerbranorte", "SC"], ["CEREJ", "Cerej", "SC"],
  ["CERGAL", "Cergal", "SC"], ["CERGAPA", "Cergapa", "SC"], ["CERGRAL", "Cergral", "SC"], ["CERMOFUL", "Cermoful", "SC"], ["CERPALO", "Cerpalo", "SC"],
  ["CERSAD DISTRIBUI", "Cersad", "SC"], ["CERSUL", "Cersul", "SC"], ["CERTREL", "Certrel", "SC"], ["COOPERA", "Coopera", "SC"],
  ["COOPERALIANÇA", "Cooperaliança", "SC"], ["COOPERCOCAL", "Coopercocal", "SC"], ["COOPERMILA", "Coopermila", "SC"], ["COOPERZEM", "Cooperzem", "SC"],
  ["COORSEL", "Coorsel", "SC"], ["Ceraçá", "Ceraçá", "SC"], ["CODESAM", "Codesam", "SC"], ["DCELT", "DCELT", "SC"], ["EFLJC", "EFLJC", "SC"], ["EFLUL", "EFLUL", "SC"],
].map(([id, nome, uf]) => ({ id, nome, uf, coop: !["CELESC", "COPEL-DIS", "COCEL", "ESS"].includes(id) }));
const DIST = Object.fromEntries(DISTRIBUIDORAS.map((d) => [d.id, d]));

// ICMS por estado e classe. SC: faturas da Celesc (residencial 12% até 150 kWh; rural 12% até 500 kWh; comercial e industrial 17%).
const ICMS = {
  SC: { residencial: [{ ate_kwh: 150, aliquota: 0.12 }, { ate_kwh: null, aliquota: 0.17 }], rural: [{ ate_kwh: 500, aliquota: 0.12 }, { ate_kwh: null, aliquota: 0.17 }],
        comercial: [{ ate_kwh: null, aliquota: 0.17 }], industrial: [{ ate_kwh: null, aliquota: 0.17 }], grupoA: 0.17 },
  PR: { residencial: [{ ate_kwh: 30, aliquota: 0 }, { ate_kwh: null, aliquota: 0.19 }], rural: [{ ate_kwh: null, aliquota: 0.19 }],
        comercial: [{ ate_kwh: null, aliquota: 0.19 }], industrial: [{ ate_kwh: null, aliquota: 0.19 }], grupoA: 0.19 },
};
const SUBGRUPO = { residencial: "B1", rural: "B2", comercial: "B3", industrial: "B3" };
// Bandeiras tarifárias (R$/kWh sem tributos). Só a energia que paga tarifa cheia paga bandeira:
// a energia compensada recebe o crédito da bandeira e a usada na hora nem passa pelo medidor.
const BANDEIRAS = [
  { id: "verde", nome: "Verde", valor: 0 }, { id: "amarela", nome: "Amarela", valor: 0.01885 },
  { id: "vermelha1", nome: "Vermelha patamar 1", valor: 0.04463 }, { id: "vermelha2", nome: "Vermelha patamar 2", valor: 0.07877 },
];
/** Bandeira com tributos sobre q kWh. SC: faixas de ICMS a partir do 1º kWh; PR: alíquota da conta inteira pelo kWh da conta. */
function valorBandeira(d, classe, e, q, kwhConta, b) {
  if (!(b > 0) || !(q > 0)) return 0;
  const tr = tributos(d.uf, e.ano, e);
  if (e.grupo === "A") return arred2(q * b * tr.g(ICMS[d.uf].grupoA));
  const fx = ICMS[d.uf][classe];
  if (d.uf === "PR") { const a = fx.find((f) => f.ate_kwh == null || kwhConta <= f.ate_kwh).aliquota; return arred2(q * b * tr.g(a)); }
  let usado = 0, v = 0;
  for (const f of fx) { const cabe = Math.max(0, (f.ate_kwh ?? Infinity) - usado), x = Math.min(q - usado, cabe); if (x <= 0) continue; v += arred2(x * b * tr.g(f.aliquota)); usado += x; }
  return arred2(v);
}

// Baterias WEG. Energia utilizável: folha do fabricante (90% de profundidade de descarga). Editáveis na tela.
const BATERIAS = [
  { id: "cb057", nome: "WEG SBW 200 CB057 W00", util: 5.59, nominal: null, kw: null, max: 8, nota: "5,59 kWh por unidade" },
  { id: "cb115", nome: "WEG SBW 200 CB115 W00", util: 11.06, nominal: null, kw: null, max: 8, nota: "11,06 kWh por unidade" },
  { id: "bess", nome: "BESS WEG 125 kW / 241 kWh", util: 216.9, nominal: 241, kw: 125, max: 4, nota: "241 kWh nominais com 90% de descarga: confirmar ficha" },
];

const aConfirmarExtra = (d, classe) => {
  const v = [];
  if (!["CELESC", "COPEL-DIS"].includes(d.id)) v.push({ id: "regras_dist", texto: `${d.nome}: ICMS, PIS/Cofins e custo de disponibilidade supostos iguais aos da ${d.uf === "SC" ? "Celesc" : "Copel"}.`, padrao: "iguais", linhas: ["icms", "federais", "minimo"] });
  if (d.uf === "PR" && classe !== "residencial") v.push({ id: "icms_pr_classe", texto: `ICMS de 19% para ${classe} no Paraná, sem faixa reduzida.`, padrao: "19%", linhas: ["icms", "minimo"] });
  return v;
};

/** Regra do motor para distribuidora + classe (subgrupo B). */
function regraDe(distId, classe) {
  const d = DIST[distId], t = TAR[distId];
  if (!d || !t) throw new Error("Distribuidora sem tarifa: " + distId);
  const base = JSON.parse(JSON.stringify(d.uf === "SC" ? M.dados.celesc : M.dados.copel));
  base.id = distId; base.nome = d.nome;
  base.icms = { ...base.icms, faixas: ICMS[d.uf][classe] };
  base.iluminacao = { tipo: "fixo", valor: 0 };
  base.a_confirmar = base.a_confirmar.filter((a) => a.id !== "iluminacao_gd").concat(aConfirmarExtra(d, classe));
  const tarifas = { distribuidoras: { [distId]: { nome: d.nome, ato: `REH ANEEL ${t.reh}`, vig_ini: t.ini, vig_fim: t.fim, B1: t[SUBGRUPO[classe]] } } };
  return M.montarRegra(base, tarifas);
}
const escala = (regra, f) => f === 1 ? regra : { ...regra, tarifa: { ...regra.tarifa, valores: { ...regra.tarifa.valores,
  TUSD: regra.tarifa.valores.TUSD * f, TE: regra.tarifa.valores.TE * f, TE_SCEE: regra.tarifa.valores.TE_SCEE * f, FIOB: regra.tarifa.valores.FIOB * f } } };

/** Tributos do ano (mesma regra do motor), para as contas fora dele (Grupo A, horário reservado). */
function tributos(uf, ano, e) {
  if (ano < 2027) {
    const p = e.pisCofins ?? (uf === "SC" ? M.dados.celesc : M.dados.copel).pis_cofins_2026.aliquota;
    return { p, c: 0, g: (i) => 1 / ((1 - i) * (1 - p)), icmsDe: (i, V) => (i * V) / ((1 - i) * (1 - p)), fed: (fioB) => (uf === "PR" ? (fioB * p) / (1 - p) : 0) };
  }
  const c = e.cbsIbs ?? 0.105;
  return { p: 0, c, g: (i) => (1 + c) / (1 - i), icmsDe: (i, V) => (i * V * (1 + c)) / (1 - i), fed: (fioB, tusd, scee) => c * (tusd + scee) };
}

/* ------------------------------------------------------------------ Grupo B (e Grupo A optante pelo B) */
function calcB(e) {
  const d = DIST[e.dist];
  const regra = escala(e.regra || regraDe(e.dist, e.classe), e.fator || 1);
  const C = Math.max(0, e.consumo), K = M.MINIMO_KWH[e.ligacao], G = Math.max(0, e.geracao);
  let A = Math.min(C * e.simult, G), I = G - A;
  if (e.bat) { A += e.bat.D; I = Math.max(0, I - e.bat.Dc); }
  const caso = { consumo: C, minimoKwh: K, usoNaHora: C > 0 ? Math.min(1, A / C) : 0, perfil: e.perfil, ano: e.ano, fatorEcr: e.fatorEcr, injetado: I };
  if (d.uf === "PR") caso.cenario = e.cenario || "isenta";
  if (e.ano >= 2027) caso.cbsIbs = e.cbsIbs; else if (e.pisCofins != null) caso.pisCofins = e.pisCofins;
  const r = M.calcularConta(regra, caso);
  // Irrigante: consumo no horário reservado, com desconto, fora da compensação (premissa)
  let res = 0;
  if (e.reservado > 0) {
    const tr = tributos(d.uf, e.ano, e), V = regra.tarifa.valores;
    res = arred2(e.reservado * (V.TE + V.TUSD) * (1 - (e.descReservado ?? 0.6)) * tr.g(ICMS[d.uf].comercial[0].aliquota));
  }
  const cipSem = e.cosipSem || 0, cipCom = e.cosipCom ?? cipSem;
  const bv = (e.bandeira || 0) * (e.fator || 1);
  const bandSem = valorBandeira(d, e.classe, e, Math.max(C, K), C, bv), bandCom = valorBandeira(d, e.classe, e, r.kwh.naoCompensado, r.kwh.rede, bv);
  const semSolar = arred2(r.semSolar + res + cipSem + bandSem), total = arred2(r.total + res + cipCom + bandCom);
  const linhas = r.linhas.map((l) => (l.id === "cip" ? { ...l, valor: cipCom, qtd: 0, aConfirmar: [] } : l));
  if (bv > 0) linhas.splice(linhas.length - 1, 0, { id: "bandeira", nome: "Bandeira tarifária", qtd: r.kwh.naoCompensado, tarifa: r.kwh.naoCompensado ? bandCom / r.kwh.naoCompensado : null, valor: bandCom, aConfirmar: [] });
  if (res) linhas.splice(linhas.length - 1, 0, { id: "reservado", nome: "Consumo no horário reservado (irrigação)", qtd: e.reservado, tarifa: res / e.reservado, valor: res, aConfirmar: ["reservado"] });
  const aConfirmar = r.aConfirmar.concat(res ? [{ id: "reservado", texto: "Consumo do horário reservado: desconto de " + Math.round((e.descReservado ?? 0.6) * 100) + "% e sem compensação pelos créditos.", padrao: "fora da compensação" }] : []);
  return {
    grupo: "B", r, semSolar, total, economia: semSolar - total, pct: semSolar > 0 ? (semSolar - total) / semSolar : 0,
    linhas, avisos: r.avisos, aConfirmar, minimoAplicado: r.minimoAplicado, regra: r.regra, porKwh: r.porKwh, K,
    kwh: { consumo: C, geracao: G, naHora: A, injetado: I, rede: r.kwh.rede, compensado: r.kwh.compensado, naoCompensado: r.kwh.naoCompensado, sobra: Math.max(0, I - r.kwh.compensado) },
    cip: { sem: cipSem, com: cipCom }, bandeira: { sem: bandSem, com: bandCom },
  };
}

/* ------------------------------------------------------------------ Grupo A, horossazonal verde (estimativa) */
function calcA(e) {
  const d = DIST[e.dist], t0 = TAR[e.dist].A4, f = e.fator || 1;
  const T = Object.fromEntries(Object.entries(t0).map(([k, v]) => [k, v * f]));
  const i = ICMS[d.uf].grupoA, tr = tributos(d.uf, e.ano, e);
  const ehGd2 = e.perfil !== "gd1";
  const pct = ehGd2 ? (M.PARCELA_FIO_B[e.ano] ?? (e.ano >= 2029 ? 1 : 0)) : 0;
  const fatorEcr = e.fatorEcr ?? M.FATOR_ECR_PREVIA, ecrOn = ehGd2 && e.ano >= 2027;
  const cheiaFP = T.TE_FP + T.TUSD_FP, cheiaP = T.TE_P + T.TUSD_P, g = tr.g(i);
  const FP = Math.max(0, e.fp), P = Math.max(0, e.p), G = Math.max(0, e.geracao);
  let A = Math.min(FP * e.simult, G), I = G - A, FPg = FP - A, Pg = P, Dp = 0;
  if (e.bat) {
    Dp = Math.min(e.bat.D, Pg, e.bat.pontaMax ?? Infinity); Pg -= Dp;
    const Dfp = Math.min(e.bat.D - Dp, FPg); FPg -= Dfp; A += Dfp;
    I = Math.max(0, I - e.bat.Dc);
  }
  const nFP = Math.min(I, FPg), fa = T.TE_P > 0 ? T.TE_FP / T.TE_P : 1;
  const nP = Math.min((I - nFP) * fa, Pg), sobra = Math.max(0, I - nFP - nP / fa);
  const fioFP = rN(T.FIOB_FP * pct, 6), fioP = rN(T.FIOB_P * pct, 6);
  const benFP = T.TUSD_FP + T.TE_SCEE_FP - fioFP, benP = T.TUSD_P + T.TE_SCEE_P - fioP;
  // Demanda: fatura o maior entre medida e contratada; a parte contratada e não usada não paga ICMS.
  // Acima de 5% da contratada, a ultrapassagem paga o dobro (REN 1.000/2021).
  const demC = Math.max(0, e.demContr || 0), demM = Math.max(0, e.demMed ?? demC);
  const ultra = demM > demC * 1.05 ? demM - demC : 0;
  const demanda = arred2(demM * T.DEM * g + Math.max(0, demC - demM) * T.DEM * g * (1 - i) + ultra * T.DEM * 2 * g);
  const cipSem = e.cosipSem || 0, cipCom = e.cosipCom ?? cipSem;
  const bv = (e.bandeira || 0) * f, naoComp = FPg - nFP + Pg - nP;
  const bandSem = valorBandeira(d, e.classe, e, FP + P, FP + P, bv), bandCom = valorBandeira(d, e.classe, e, naoComp, naoComp, bv);
  const semSolar = arred2(arred2(FP * cheiaFP * g) + arred2(P * cheiaP * g) + demanda + cipSem + bandSem);
  const L = {
    demanda, fp: arred2((FPg - nFP) * cheiaFP * g), p: arred2((Pg - nP) * cheiaP * g),
    fiob: arred2(nFP * fioFP + nP * fioP), icms: arred2(nFP * tr.icmsDe(i, T.TUSD_FP) + nP * tr.icmsDe(i, T.TUSD_P)),
    federais: arred2(nFP * tr.fed(fioFP, T.TUSD_FP, T.TE_SCEE_FP) + nP * tr.fed(fioP, T.TUSD_P, T.TE_SCEE_P)),
    ecr: ecrOn ? arred2(fatorEcr * (nFP * benFP + nP * benP)) : 0, bandeira: bandCom, cip: cipCom,
  };
  const total = arred2(Object.values(L).reduce((s, v) => s + v, 0));
  const comp = nFP + nP;
  const linhas = [
    { id: "demanda", nome: ultra ? "Demanda (com ultrapassagem)" : "Demanda", qtd: Math.max(demM, demC), tarifa: T.DEM * g, valor: L.demanda, aConfirmar: [] },
    { id: "fp", nome: "Energia fora de ponta não compensada", qtd: FPg - nFP, tarifa: cheiaFP * g, valor: L.fp, aConfirmar: [] },
    { id: "p", nome: "Energia de ponta não compensada", qtd: Pg - nP, tarifa: cheiaP * g, valor: L.p, aConfirmar: [] },
    { id: "fiob", nome: "Fio B (uso da rede)", qtd: comp, tarifa: comp ? L.fiob / comp : 0, valor: L.fiob, aConfirmar: ["grupo_a"] },
    { id: "icms", nome: "ICMS sobre a energia compensada", qtd: comp, tarifa: comp ? L.icms / comp : 0, valor: L.icms, aConfirmar: [] },
    { id: "federais", nome: e.ano < 2027 ? "PIS/Cofins" : "CBS + IBS", qtd: comp, tarifa: comp ? L.federais / comp : 0, valor: L.federais, aConfirmar: e.ano >= 2027 ? ["cbs_compensada"] : [] },
    { id: "ecr", nome: "ECR (Encargo Complementar de Recursos)", qtd: ecrOn ? comp : 0, tarifa: comp && ecrOn ? L.ecr / comp : 0, valor: L.ecr, aConfirmar: ecrOn ? ["fator_ecr", "grupo_a"] : [] },
    ...(bv > 0 ? [{ id: "bandeira", nome: "Bandeira tarifária", qtd: naoComp, tarifa: naoComp ? bandCom / naoComp : null, valor: bandCom, aConfirmar: [] }] : []),
    { id: "cip", nome: "Iluminação pública", qtd: 0, tarifa: null, valor: cipCom, aConfirmar: [] },
  ];
  const avisos = [];
  if (sobra > 0.5) avisos.push(`Sobram ${rN(sobra, 1)} kWh de créditos no mês: o sistema gera mais que o consumo.`);
  if (nP > 0) avisos.push(`${rN(nP, 1)} kWh de ponta compensados com o fator de ajuste ${rN(fa, 3)} (TE fora de ponta ÷ TE ponta).`);
  return {
    grupo: "A", semSolar, total, economia: semSolar - total, pct: semSolar > 0 ? (semSolar - total) / semSolar : 0, linhas, avisos,
    aConfirmar: [
      { id: "grupo_a", texto: "Grupo A verde é estimativa: Fio B só na TUSD de ponta, ECR sobre TUSD + TE SCEE − Fio B pago, demanda sem ultrapassagem e sem demanda de geração (TUSDg).", padrao: "modelo simplificado" },
      ...(e.ano >= 2027 ? [{ id: "cbs_compensada", texto: "CBS + IBS de 10,5% sobre TUSD + TE SCEE da energia compensada.", padrao: "incidem" }] : []),
      ...(ecrOn ? [{ id: "fator_ecr", texto: "Fator do ECR de 52,4% é prévia da ANEEL (NT 192/2026-STR).", padrao: "0,524" }] : []),
    ],
    porKwh: { fioB: fioFP, fioBP: fioP, ecr: comp && ecrOn ? L.ecr / comp : 0, icmsCompensada: comp ? L.icms / comp : 0 },
    kwh: { consumo: FP + P, fp: FP, p: P, geracao: G, naHora: A, injetado: I, rede: FPg + Pg, compensado: comp, compFP: nFP, compP: nP, naoCompensado: FPg - nFP + Pg - nP, sobra, bateriaPonta: Dp },
    regra: { id: e.dist, ato: `REH ANEEL ${TAR[e.dist].reh}`, vig_fim: TAR[e.dist].fim }, cip: { sem: cipSem, com: cipCom }, bandeira: { sem: bandSem, com: bandCom },
  };
}

const calc = (e) => (e.grupo === "A" ? calcA(e) : calcB(e));

/** Quanto cada bandeira acrescenta na conta sem e com solar (diferencial da energia solar). */
function comparaBandeiras(e) {
  const base = calc({ ...e, bat: null, bandeira: 0 });
  return BANDEIRAS.map((b) => { const r = calc({ ...e, bat: null, bandeira: b.valor }); return { ...b, sem: r.semSolar - base.semSolar, com: r.total - base.total, contaSem: r.semSolar, contaCom: r.total }; });
}

/* ------------------------------------------------------------------ Baterias */
/** Energia que a bateria desloca por mês: guarda o excedente do dia e entrega à noite (Grupo A: primeiro na ponta). */
function energiaBateria(e, bat, qtd, efic) {
  if (!qtd) return null;
  const s = calc({ ...e, bat: null });
  const I = s.kwh.injetado;
  const noite = e.grupo === "A" ? Math.max(e.p, (e.fp + e.p) * e.noturno) : Math.min(s.kwh.rede, e.consumo * e.noturno);
  const util = bat.util * qtd * 30;                                  // um ciclo por dia
  const guardado = Math.min(I, util);
  const D = Math.min(guardado * efic, noite), Dc = D / efic;
  return { D, Dc, pontaMax: bat.kw ? bat.kw * qtd * 3 * 22 : Infinity, guardado, util, noite, I };
}
function tabelaBaterias(e, bat, efic) {
  const base = calc({ ...e, bat: null }), linhas = [];
  for (let q = 0; q <= bat.max; q++) {
    const en = energiaBateria(e, bat, q, efic), r = q ? calc({ ...e, bat: en }) : base;
    const ganho = r.economia - base.economia;
    linhas.push({ q, kwh: en ? en.D : 0, economia: r.economia, pct: r.pct, total: r.total, ganho, r });
  }
  const max = linhas[linhas.length - 1].ganho;
  const sug = max > 1 ? linhas.find((l) => l.q > 0 && l.ganho >= 0.95 * max) : null;
  return { base, linhas, sugestao: sug ? sug.q : 0 };
}

/* ------------------------------------------------------------------ Payback mês a mês (sistema novo, janeiro de 2027) */
const IPCA_INICIO = 2027;
// Reajuste das tarifas no retorno: IPCA projetado (Boletim Focus, do motor) + 2,8% ao ano, compostos:
// (1 + IPCA) x (1 + 2,8%) a cada aniversário da tarifa. Premissa interna: não aparece na tela nem no relatório.
const REAJUSTE_REAL = 0.028;
const ipcaAno = (ano) => M.IPCA_FOCUS[ano] ?? M.IPCA_DEPOIS;
/** Igual ao fatorReajuste do motor, com o ganho real somado ao IPCA. vigFim: "AAAA-MM-DD". */
function fatorReajuste(vigFim, ano, mes, real = REAJUSTE_REAL) {
  const dia = `${ano}-${String(mes).padStart(2, "0")}-15`;
  const prox = new Date(vigFim + "T12:00:00Z");
  prox.setUTCDate(prox.getUTCDate() + 1);
  let f = 1;
  for (let n = 0; n < 40; n++) {
    const dt = new Date(prox);
    dt.setUTCFullYear(prox.getUTCFullYear() + n);
    if (dt.toISOString().slice(0, 10) > dia) break;
    f *= (1 + ipcaAno(dt.getUTCFullYear())) * (1 + real);
  }
  return f;
}
function serieMensal(e, meses = 360) {
  const vigFim = TAR[e.dist].fim, memo = new Map(), serie = [], real = e.reajusteReal ?? REAJUSTE_REAL;
  for (let m = 0; m < meses; m++) {
    const k = Math.floor(m / 12), ano = IPCA_INICIO + k, mes = (m % 12) + 1;
    const f = fatorReajuste(vigFim, ano, mes, real), anoR = Math.min(ano, 2029), chave = `${anoR}|${f}|${k}`;
    if (!memo.has(chave)) {
      const deg = (1 - M.PERDA_PAINEL) ** k;
      const bat = e.bat ? { ...e.bat, D: e.bat.D * deg, Dc: e.bat.Dc * deg } : null;
      const r = calc({ ...e, perfil: "novo", ano: anoR, fator: f, geracao: e.geracao * deg, bat, pisCofins: undefined, bandeira: e.bandeiraPayback ?? 0 });
      memo.set(chave, { sem: r.semSolar, com: r.total });
    }
    const c = memo.get(chave);
    serie.push({ ano, mes, semSolar: c.sem, comSolar: c.com, economia: c.sem - c.com });
  }
  return serie;
}
function payback(serie, valor) {
  let a = 0;
  for (let m = 0; m < serie.length; m++) { a += serie[m].economia; if (valor > 0 && a >= valor) return m + 1; }
  return null;
}

global.Simulador = { DISTRIBUIDORAS, DIST, TAR, ICMS, SUBGRUPO, BATERIAS, BANDEIRAS, regraDe, calcB, calcA, calc, comparaBandeiras, energiaBateria, tabelaBaterias, fatorReajuste, serieMensal, payback };
})(typeof window !== "undefined" ? window : globalThis);
