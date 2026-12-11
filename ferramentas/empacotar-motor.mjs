// Empacota o motor do usuário (src/*.mjs + dados/*.json) num script clássico (window.Motor).
// Única mudança na lógica: o parâmetro opcional caso.injetado, que limita os kWh compensados
// à energia injetada no mês (sistema menor que o consumo). Sem ele, o motor é o original.
import { readFileSync, writeFileSync } from "node:fs";

const raiz = process.argv[2], saida = process.argv[3];
const ler = (p) => readFileSync(`${raiz}/${p}`, "utf8");
function troca(src, de, para) {
  if (!src.includes(de)) throw new Error("trecho não achado: " + de.slice(0, 80));
  return src.replace(de, para);
}

let conta = ler("src/conta.mjs");
conta = troca(conta,
  "const ctx = { regra, cen, T, tr, ano, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem: Math.max(consumo, K) };",
  "const ctx = { regra, cen, T, tr, ano, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem: Math.max(consumo, K), cap: caso.injetado ?? Infinity };");
conta = troca(conta,
  "function modeloCopel({ regra, cen, T, tr, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem }) {",
  "function modeloCopel({ regra, cen, T, tr, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem, cap }) {");
conta = troca(conta,
  "  if (!ehGd2) { n = Math.max(0, R - K); u = K; }",
  "  if (!ehGd2) { const nLim = Math.max(0, R - K); n = Math.min(nLim, cap); u = rN(R, 6) < K ? K : rN(R - n, 6); if (n < nLim) avisos.push(`Geração insuficiente: ${rN(n, 3)} kWh compensados; ${rN(u, 3)} kWh pagam tarifa cheia.`); }");
conta = troca(conta,
  `    n = Math.min(R, rN(((R - K) * cheia) / (cheia - fioBKwh), 6));
    u = rN(R - n, 6);
    if (u > 0) avisos.push(`,
  `    const nLim = Math.min(R, rN(((R - K) * cheia) / (cheia - fioBKwh), 6));
    n = Math.min(nLim, cap);
    u = rN(R - n, 6);
    if (n < nLim) avisos.push(\`Geração insuficiente: \${rN(n, 3)} kWh compensados; \${rN(u, 3)} kWh pagam tarifa cheia.\`);
    else if (u > 0) avisos.push(`);
conta = troca(conta,
  "function modeloCelesc({ regra, T, tr, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem }) {",
  "function modeloCelesc({ regra, T, tr, ehGd2, R, K, cheia, fioBKwh, ecrKwh, fedCompKwh, avisos, consumoSem, cap }) {");
conta = troca(conta,
  "  const n = abaixo ? 0 : Math.min(R, rN(((R - K) * cheia) / (cheia - fioBKwh), 6));",
  "  const nLim = abaixo ? 0 : Math.min(R, rN(((R - K) * cheia) / (cheia - fioBKwh), 6));\n  const n = Math.min(nLim, cap);");
conta = troca(conta,
  "  else if (u > 0 && ehGd2) avisos.push(",
  "  else if (n < nLim) avisos.push(`Geração insuficiente: ${rN(n, 3)} kWh compensados; ${rN(u, 3)} kWh pagam tarifa cheia.`);\n  else if (u > 0 && ehGd2) avisos.push(");

function modulo(nome, src, importacoes) {
  src = src.replace(/^import[^;]*;\s*$/gm, "");
  const exportados = [...src.matchAll(/^export\s+(?:const|function)\s+(\w+)/gm)].map((m) => m[1]);
  src = src.replace(/^export\s+(const|function)/gm, "$1");
  return `const ${nome} = (function () {\n${importacoes}\n${src}\nreturn { ${exportados.join(", ")} };\n})();\n`;
}
const dados = ["tarifas", "celesc", "copel"].map((n) => `const ${n}Json = ${JSON.stringify(JSON.parse(ler(`dados/${n}.json`)))};`).join("\n");
let index = ler("src/index.mjs").replace(/^import[^;]*;\s*$/gm, "").replace(/^export\s*\{[^}]*\};\s*$/gm, "");
const expIndex = [...index.matchAll(/^export\s+(?:const|function)\s+(\w+)/gm)].map((m) => m[1]);
index = index.replace(/^export\s+(const|function)/gm, "$1")
  .replace(/montarRegra\(celesc, tarifas\)/, "montarRegra(celescJson, tarifasJson)")
  .replace(/montarRegra\(copel, tarifas\)/, "montarRegra(copelJson, tarifasJson)");

const out = `/* Motor de cálculo Celesc/Copel v${JSON.parse(ler("package.json")).version}, empacotado para o navegador.
   Extensão: caso.injetado limita a compensação à energia injetada (sem ele, resultado idêntico ao original). */
(function (global) {
"use strict";
${dados}
${modulo("Conta", conta, "")}
${modulo("Payback", ler("src/payback.mjs"), "const { calcularConta } = Conta;")}
${modulo("Financiamento", ler("src/financiamento.mjs"), "")}
const Index = (function () {
const { calcularConta, montarRegra, MINIMO_KWH, FATOR_ECR_PREVIA } = Conta;
const payback = Payback.calcularPayback;
${index}
return { ${expIndex.join(", ")} };
})();
global.Motor = { ...Conta, ...Payback, ...Financiamento, ...Index, dados: { tarifas: tarifasJson, celesc: celescJson, copel: copelJson } };
})(typeof window !== "undefined" ? window : globalThis);
`;
writeFileSync(saida, out);
console.log("motor.js", out.length, "bytes");
