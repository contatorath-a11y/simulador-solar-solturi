// Rode: npm run exemplo
import { simularConta, simularPayback, calcularFinanciamento, fluxoNoBolso, paybackFinanciado } from "../src/index.mjs";

const reais = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const cliente = { consumo: 1000, ligacao: "tri", usoNaHora: 0.4, perfil: "novo" };

for (const distribuidora of ["celesc", "copel"]) {
  const com = simularConta({ ...cliente, distribuidora, ano: 2027 });
  const semEcr = simularConta({ ...cliente, distribuidora, ano: 2027, fatorEcr: 0 });
  console.log(`\n${distribuidora.toUpperCase()}: 1.000 kWh, trifásica, 40% usado na hora, janeiro de 2027`);
  console.log(`  Sem solar            ${reais(com.semSolar)}`);
  for (const l of com.linhas) if (l.valor && l.id !== "consumo" && l.id !== "creditos") console.log(`  ${l.nome.padEnd(42)}${reais(l.valor)}`);
  console.log(`  Com solar            ${reais(com.total)}   (sem ECR: ${reais(semEcr.total)})`);

  const pb = simularPayback({ ...cliente, distribuidora, investimento: 25000 });
  console.log(`  Payback à vista de R$ 25.000: ${pb.meses} meses`);

  const fin = calcularFinanciamento({ valor: 25000, entrada: 0, prazo: 72, carencia: 3, modo: "taxa", taxa: 0.023 });
  const fluxo = fluxoNoBolso(pb.serie, fin, 72);
  console.log(`  Financiado em 72x: parcela ${reais(fin.parcela)}; payback ${paybackFinanciado(pb.serie, fin)} meses; sobra ou falta no 1º mês de parcela ${reais(fluxo.primeiraParcela.sobra)}`);
}
