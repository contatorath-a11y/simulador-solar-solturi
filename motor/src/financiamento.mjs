// Financiamento do sistema: tabela Price, com entrada e carência.
// Tabela Price. Valor financiado = valor do sistema − entrada. Na carência os juros se somam à dívida:
// saldo = financiado × (1 + i)^carência, e a parcela é calculada sobre esse saldo; a 1ª parcela vence no mês carência + 1.
// A taxa (ou a parcela) informada é tratada como custo total (CET): IOF e seguro ficam dentro dela.

export const LIMITES = { prazoMin: 6, prazoMax: 120, carenciaMax: 12, taxaMax: 0.1 };
export const TAXA_REFERENCIA = 0.023;   // só um valor inicial para a tela (2,3% ao mês); troque pela taxa da proposta

/** Parcela fixa da tabela Price. Com taxa zero, divide o saldo pelo prazo. */
export function parcelaPrice(pv, i, n) {
  return i === 0 ? pv / n : (pv * i) / (1 - (1 + i) ** -n);
}

/**
 * @param {{ valor: number, entrada: number, prazo: number, carencia: number, modo: "taxa"|"parcela", taxa?: number, parcela?: number }} e
 * @returns {{ ok: true, financiado: number, saldoInicio: number, taxa: number, parcela: number, totalPago: number, juros: number, primeiraParcelaMes: number }
 *         | { ok: false, erro: string }}
 */
export function calcularFinanciamento(e) {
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
export function fluxoNoBolso(serie, fin, prazo, inicio = 2027) {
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
export function paybackFinanciado(serie, fin) {
  let acum = 0;
  for (let m = 0; m < serie.length; m++) {
    acum += serie[m].economia;
    if (acum >= fin.totalPago) return m + 1;
  }
  return null;
}
