// Porta de entrada do motor. Tudo o que a ferramenta precisa sai daqui.
import tarifas from "../dados/tarifas.json" with { type: "json" };
import celesc from "../dados/celesc.json" with { type: "json" };
import copel from "../dados/copel.json" with { type: "json" };
import { calcularConta, montarRegra, MINIMO_KWH, FATOR_ECR_PREVIA } from "./conta.mjs";
import { calcularPayback as payback } from "./payback.mjs";
import { calcularFinanciamento, fluxoNoBolso, paybackFinanciado } from "./financiamento.mjs";

export { calcularConta, montarRegra, MINIMO_KWH, FATOR_ECR_PREVIA, calcularFinanciamento, fluxoNoBolso, paybackFinanciado };

export const REGRAS = { celesc: montarRegra(celesc, tarifas), copel: montarRegra(copel, tarifas) };

/** Cenário inicial sugerido. Copel: a GD I em geral já passou dos 48 meses de isenção da TE. */
export const cenarioSugerido = (id, perfil) => (id === "copel" && perfil === "gd1" ? "tributada" : REGRAS[id].cenario_padrao);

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
export function simularConta(e) {
  const { regra, minimoKwh } = preparar(e);
  return calcularConta(regra, {
    consumo: e.consumo, minimoKwh, usoNaHora: e.usoNaHora, perfil: e.perfil, ano: e.ano ?? 2027, fatorEcr: e.fatorEcr,
    cenario: e.cenario ?? cenarioSugerido(e.distribuidora, e.perfil), pisCofins: e.pisCofins, cbsIbs: e.cbsIbs,
  });
}

/** Payback de um sistema novo (GD II ligada em jan/2027). Para a versão sem ECR, passe fatorEcr: 0. */
export function simularPayback(e) {
  const { regra, minimoKwh } = preparar(e);
  return payback(regra, { consumo: e.consumo, minimoKwh, usoNaHora: e.usoNaHora, cenario: e.cenario ?? regra.cenario_padrao, fatorEcr: e.fatorEcr, investimento: e.investimento });
}
