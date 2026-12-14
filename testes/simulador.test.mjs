// Testes do simulador: rode na raiz do repositório com  npm test
// Confere o motor empacotado contra os 672 casos de referência e o simulador contra faturas reais.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const tarifas = () => JSON.parse(readFileSync("fonte/tarifas_aneel.json", "utf8"));
function carregar() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  for (const f of ["site/motor.js", "site/simulador.js"]) vm.runInContext(readFileSync(f, "utf8"), ctx);
  return { M: ctx.window.Motor, S: ctx.window.Simulador };
}
const perto = (valor, esperado, tol, msg) => assert.ok(Math.abs(valor - esperado) <= tol, `${msg}: ${valor} (esperado ${esperado} ± ${tol})`);

test("motor empacotado dá o mesmo resultado dos 672 casos de referência", () => {
  const { M } = carregar();
  const casos = JSON.parse(readFileSync("motor/testes/casos.json", "utf8"));
  const falhas = casos.filter((c) => {
    const r = M.simularConta(c), L = (id) => r.linhas.find((l) => l.id === id).valor;
    return r.total !== c.total || r.semSolar !== c.semSolar
      || ["minimo", "fiob", "icms", "federais", "ecr", "cip"].some((id) => L(id) !== c[id])
      || Math.abs(r.kwh.compensado - c.kwhCompensado) >= 1e-5;
  });
  assert.equal(falhas.length, 0);
});

test("fatura real Celesc B3 optante, GD II, 09/2026 (R$ 2.303,90 sem reativo e bandeira)", () => {
  const { S } = carregar();
  const r = S.calcB({ dist: "CELESC", classe: "industrial", consumo: 2820.009, geracao: 517.538, simult: 0, ligacao: "tri", perfil: "gd2", ano: 2026, pisCofins: 0.0501, fatorEcr: 0.524, cosipSem: 0, cosipCom: 0 });
  perto(r.total, 2303.90, 0.02, "total");
});

test("fatura real Celesc A4 verde, GD I, 05/2026 (tarifas da época)", () => {
  const { S } = carregar();
  S.TAR.CELESC.A4 = { ...S.TAR.CELESC.A4, TE_FP: 0.30123, TUSD_FP: 0.14435, TE_P: 0.48363, TUSD_P: 1.06941, DEM: 18.09 };
  const r = S.calcA({ dist: "CELESC", fp: 28986.02, p: 1796.844, geracao: 5390.42, simult: 0, demContr: 430, demMed: 134.51, perfil: "gd1", ano: 2026, pisCofins: 0.0321, cosipSem: 0, cosipCom: 0 });
  const fatura = 10868.72 + 5208.30 + 1081.72 + 2391.91 - 2021.21 - 803.90 + 3028.94 + 5522.66;
  perto(r.total, fatura, 0.02, "total");
});

test("fatura real Copel A4 verde, 09/2026 (R$ 43.776,03 sem reativo e bandeira)", () => {
  const { S } = carregar();
  S.TAR["COPEL-DIS"] = tarifas()["COPEL-DIS"];
  const r = S.calcA({ dist: "COPEL-DIS", fp: 54973, p: 30, demContr: 300, demMed: 301.69, geracao: 0, simult: 0, perfil: "gd2", ano: 2026, pisCofins: 0.0807, cosipSem: 779.40, cosipCom: 779.40 });
  perto(r.semSolar, 43776.03, 0.05, "sem solar");
});

test("bandeira amarela: fatura residencial bifásica Celesc 06/2026", () => {
  const { S } = carregar();
  S.TAR.CELESC.B1 = { ...S.TAR.CELESC.B1, TE: 0.32193, TUSD: 0.37375 };
  const r = S.calcB({ dist: "CELESC", classe: "residencial", consumo: 436, geracao: 0, simult: 0, ligacao: "bi", perfil: "gd2", ano: 2026, pisCofins: 0.0616, fatorEcr: 0.524, cosipSem: 0, cosipCom: 0, bandeira: 0.01885 });
  perto(r.semSolar, 392.15, 0.02, "sem solar");
  perto(r.bandeira.sem, 10.34, 0.005, "bandeira");
});

const casoPayback = { grupo: "B", dist: "CELESC", classe: "residencial", consumo: 1000, geracao: 1000, simult: 0.3, ligacao: "tri", cbsIbs: 0.105, cosipSem: 55.32, cosipCom: 42.19 };

test("sem o ganho real, payback igual ao do motor (Celesc, iluminação de Florianópolis)", () => {
  const { S } = carregar();
  for (const [fator, meses] of [[0, 29], [0.524, 34]]) {
    const serie = S.serieMensal({ ...casoPayback, fatorEcr: fator, reajusteReal: 0 });
    assert.equal(S.payback(serie, 25000), meses, `ECR ${fator}`);
  }
});

test("reajuste do retorno: IPCA + 2,8% ao ano, compostos", () => {
  const { M, S } = carregar();
  const fim = S.TAR.CELESC.fim;                       // 2027-08-21: reajustes em 22/08 de cada ano
  assert.equal(S.fatorReajuste(fim, 2027, 8), 1);     // agosto/2027 ainda na tarifa de hoje
  const um = (1 + M.IPCA_FOCUS[2027]) * 1.028, dois = um * (1 + M.IPCA_FOCUS[2028]) * 1.028;
  assert.ok(Math.abs(S.fatorReajuste(fim, 2027, 9) - um) < 1e-12, "primeiro reajuste");
  assert.ok(Math.abs(S.fatorReajuste(fim, 2028, 9) - dois) < 1e-12, "segundo reajuste");
  const comReal = S.payback(S.serieMensal({ ...casoPayback, fatorEcr: 0.524 }), 25000);
  const semReal = S.payback(S.serieMensal({ ...casoPayback, fatorEcr: 0.524, reajusteReal: 0 }), 25000);
  assert.ok(comReal <= semReal, `com ganho real ${comReal} meses, sem ${semReal}`);
});

test("quem tem solar paga muito menos bandeira", () => {
  const { S } = carregar();
  const b = S.comparaBandeiras({ grupo: "B", dist: "CELESC", classe: "residencial", consumo: 1000, geracao: 1000, simult: 0.4, ligacao: "tri", perfil: "novo", ano: 2027, fatorEcr: 0.524, cbsIbs: 0.105, cosipSem: 35.26, cosipCom: 35.26 });
  const v2 = b.find((x) => x.id === "vermelha2");
  assert.ok(v2, "bandeira vermelha patamar 2 presente");
  assert.ok(v2.com < v2.sem / 10, `com solar ${v2.com} contra sem solar ${v2.sem}`);
});
