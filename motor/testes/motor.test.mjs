// Rode: npm test
// casos.json traz 672 contas conferidas por duas implementações independentes (JavaScript e Python).
// Se você reescrever o motor em outra linguagem, é este arquivo que prova que ficou igual.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { simularConta, simularPayback, calcularFinanciamento, calcularConta, montarRegra } from "../src/index.mjs";

const ler = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const casos = ler("./casos.json");
const linha = (r, id) => r.linhas.find((l) => l.id === id).valor;

test("as 672 contas de referência batem ao centavo, linha a linha", () => {
  for (const c of casos) {
    const r = simularConta(c), msg = JSON.stringify(c);
    assert.equal(r.total, c.total, msg);
    assert.equal(r.semSolar, c.semSolar, msg);
    for (const id of ["minimo", "fiob", "icms", "federais", "ecr", "cip"]) assert.equal(linha(r, id), c[id], `${id} ${msg}`);
    assert.ok(Math.abs(r.kwh.compensado - c.kwhCompensado) < 1e-5, msg);
  }
});

test("a soma das linhas é igual ao total, e o ECR só aparece na GD II a partir de 2027", () => {
  for (const c of casos) {
    const r = simularConta(c);
    assert.equal(Math.round(r.linhas.reduce((s, l) => s + l.valor, 0) * 100) / 100, r.total);
    if (c.perfil === "gd1" || c.ano < 2027 || c.fatorEcr === 0) assert.equal(linha(r, "ecr"), 0);
  }
});

test("Celesc: fatura real de GD II de 11/2026, anonimizada, com diferença de 1 centavo", () => {
  // 266 kWh da rede, trifásica, PIS/Cofins do mês. Na fatura: 185,455 kWh compensados e R$ 99,47 de energia.
  const r = simularConta({ distribuidora: "celesc", consumo: 266, ligacao: "tri", usoNaHora: 0, perfil: "gd2", ano: 2026, pisCofins: 0.006511 });
  assert.equal(r.porKwh.fioB, 0.079674);
  assert.ok(Math.abs(r.kwh.compensado - 185.455) < 0.01);
  assert.equal(r.energia, 99.46);
});

test("payback e financiamento", () => {
  const e = { consumo: 1000, ligacao: "tri", usoNaHora: 0.3, investimento: 25000 };
  const p = (distribuidora, fatorEcr) => simularPayback({ ...e, distribuidora, fatorEcr }).meses;
  assert.deepEqual([p("celesc", 0), p("celesc", 0.524), p("copel", 0), p("copel", 0.524)], [29, 34, 27, 32]);
  const f = calcularFinanciamento({ valor: 25000, entrada: 0, prazo: 72, carencia: 0, modo: "taxa", taxa: 0.023 });
  assert.equal(Math.round(f.parcela * 100) / 100, 713.86);
  const volta = calcularFinanciamento({ valor: 25000, entrada: 0, prazo: 72, carencia: 0, modo: "parcela", parcela: f.parcela });
  assert.ok(Math.abs(volta.taxa - 0.023) < 1e-9);
});

test("trocar a tarifa no JSON muda a conta, sem tocar no código", () => {
  const t = ler("../dados/tarifas.json");
  t.distribuidoras.copel.B1.TUSD += 0.1;
  const caso = { consumo: 1000, minimoKwh: 100, usoNaHora: 0.4, perfil: "novo", ano: 2027 };
  assert.ok(calcularConta(montarRegra(ler("../dados/copel.json"), t), caso).total > simularConta({ distribuidora: "copel", consumo: 1000, ligacao: "tri", usoNaHora: 0.4, perfil: "novo" }).total);
});

test("entradas inválidas dão erro claro", () => {
  const ok = { distribuidora: "celesc", consumo: 500, ligacao: "bi", usoNaHora: 0.3, perfil: "novo" };
  for (const x of [{ distribuidora: "outra" }, { ligacao: "x" }, { consumo: 0 }, { usoNaHora: 30 }, { perfil: "gd3" }, { ano: 2026 }]) assert.throws(() => simularConta({ ...ok, ...x }));
});
