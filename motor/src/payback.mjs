// Payback mês a mês de um sistema GD II ligado em janeiro de 2027.
// Premissas (mostre todas para o usuário):
// 1. Fio B de 75% em 2027 e 90% em 2028 (Lei 14.300). De 2029 em diante, 100%: é PREMISSA, a regra ainda não existe.
// 2. Tarifa de hoje até o fim da vigência; no dia seguinte, reajuste pelo IPCA projetado, e de novo a cada 12 meses.
//    Vale a tarifa do dia 15 de cada mês.
// 3. Painéis perdem 0,5% de geração por ano: o que a usina deixa de gerar é comprado da rede pela tarifa cheia.
// 4. Ficam como em 2027: fator do ECR, CBS/IBS, ICMS e iluminação pública.
// Payback simples: sem manutenção, sem troca de inversor e sem desconto do dinheiro no tempo.
import { calcularConta } from "./conta.mjs";

export const IPCA_FOCUS = { 2027: 0.0532, 2028: 0.0402, 2029: 0.04 };   // Boletim Focus do Banco Central, 04/12/2026
export const IPCA_DEPOIS = 0.04;
export const PERDA_PAINEL = 0.005;
export const INICIO = 2027;
const MESES = 12 * 30;
const ipca = (ano) => IPCA_FOCUS[ano] ?? IPCA_DEPOIS;

/** Fator acumulado de reajuste no dia 15 do mês (1 enquanto vale a tarifa de hoje). vigFim: "AAAA-MM-DD". */
export function fatorReajuste(vigFim, ano, mes) {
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
export function calcularPayback(regra, e) {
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
