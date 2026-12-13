/* Tela do simulador. Contas: Simulador (simulador.js) sobre o motor (motor.js). */
{
const M = window.Motor, S = window.Simulador, LT = window.Leitor;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const brl = (v) => (Math.abs(v) < 0.005 ? 0 : v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const brl0 = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const num = (v, d = 0) => (+v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v, d = 0) => num(v * 100, d) + "%";
const meses = (m) => { if (m == null) return "mais de 30 anos"; const a = Math.floor(m / 12), r = m % 12; return (a ? `${a} ${a > 1 ? "anos" : "ano"}` : "") + (a && r ? " e " : "") + (r ? `${r} ${r > 1 ? "meses" : "mês"}` : ""); };
const radio = (n) => document.querySelector(`input[name=${n}]:checked`)?.value;
const setRadio = (n, v) => { const el = document.querySelector(`input[name=${n}][value="${v}"]`); if (el) el.checked = true; };
const nb = (id, d = 0) => { const x = parseFloat(String($(id).value).replace(",", ".")); return Number.isFinite(x) ? x : d; };
const use = (n) => (window.claude && typeof window.claude.use === "function" ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
const hoje = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`; };

const CLASSE = { residencial: "Residencial", comercial: "Comercial", industrial: "Industrial", rural: "Rural" };
const LIG = { mono: "monofásica", bi: "bifásica", tri: "trifásica" };
const PERFIL = { novo: "sistema novo", gd2: "GD II", gd1: "GD I" };
const COR = { bandeira: "#d4a017", minimo: "var(--c-min)", fp: "var(--c-min)", p: "var(--c-dem)", demanda: "#7b8bb0", fiob: "var(--c-fiob)", icms: "var(--c-icms)", federais: "var(--c-fed)", ecr: "var(--c-ecr)", reservado: "#9aa9c4", cip: "var(--c-cip)" };
const CURTO = { bandeira: "Bandeira", minimo: "Mínimo", fp: "Fora ponta", p: "Ponta", demanda: "Demanda", fiob: "Fio B", icms: "ICMS", federais: "Tributos", ecr: "ECR", reservado: "Reservado", cip: "Iluminação" };
const MERCADO = { CELESC: [184818, 2132756.51], "COPEL-DIS": [353290, 6964045.33] };

/* ---------------- distribuidoras ---------------- */
$("dist").innerHTML = ["SC", "PR"].map((uf) => `<optgroup label="${uf === "SC" ? "Santa Catarina" : "Paraná"}">` +
  S.DISTRIBUIDORAS.filter((d) => d.uf === uf).map((d) => `<option value="${esc(d.id)}">${esc(d.nome)}${d.coop ? (d.id.startsWith("C") ? " (cooperativa)" : "") : ""}</option>`).join("") + "</optgroup>").join("");
$("batModelo").innerHTML = S.BATERIAS.map((b) => `<option value="${b.id}">${esc(b.nome)}</option>`).join("");

/* ---------------- estado ---------------- */
const CHAVE = "solturi-simulador-v2";
const CAMPOS = ["cliente", "endereco", "uc", "consultor", "dist", "consumo", "reservado", "descRes", "fp", "ponta", "demContr", "demMed", "geracao", "diurno", "simultNum", "inicioComp", "cipSem", "cipCom", "fator", "cbs", "pis", "invest", "entrada", "prazo", "parcela", "carencia", "taxa", "batModelo", "batUtil", "batEfic"];
const RADIOS = ["classe", "tensao", "modal", "lig", "perfil", "ano", "forma", "bandeira"];
const CHECKS = ["irrigante", "semEcr", "usarTaxa", "batRel", "simultManual", "beneficiaria"];
let batQtd = 0;
function ler() {
  const st = {}; for (const k of CAMPOS) st[k] = $(k).value; for (const r of RADIOS) st[r] = radio(r); for (const c of CHECKS) st[c] = $(c).checked;
  st.batQtd = batQtd;
  return st;
}
function salvar(st) { try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch (e) {} }
function aplicarEstado(st) {
  for (const k of CAMPOS) if (st[k] != null) $(k).value = st[k];
  for (const r of RADIOS) if (st[r]) setRadio(r, st[r]);
  for (const c of CHECKS) $(c).checked = !!st[c];
  sincronizarSimult();
  batQtd = st.batQtd || 0;
  if (!S.BATERIAS.some((b) => b.id === $("batModelo").value)) { $("batModelo").value = S.BATERIAS[0].id; $("batUtil").value = S.BATERIAS[0].util; }
  if (!$("batUtil").value) $("batUtil").value = (S.BATERIAS.find((b) => b.id === $("batModelo").value) || S.BATERIAS[0]).util;
}
/* consumo simultâneo: segue o consumo de dia, a não ser que o consultor marque "Informar manual";
   na unidade beneficiária (sistema em outra unidade) é sempre 0% */
function sincronizarSimult() {
  const benef = $("beneficiaria").checked, manual = $("simultManual").checked && !benef, diurno = nb("diurno", 50);
  if (benef) $("simultNum").value = 0;
  else if (!manual) $("simultNum").value = diurno;
  $("simult").value = Math.min(100, Math.max(0, nb("simultNum")));
  $("simult").disabled = $("simultNum").disabled = !manual;
  $("simultManual").disabled = benef;
  $("dicaBenef").classList.toggle("esconde", !benef);
  $("dicaSimult").textContent = benef ? "Unidade beneficiária: todo o consumo passa pelo medidor e é compensado com os créditos que vêm da unidade geradora."
    : manual ? "Do consumo total, quanto acontece enquanto o sol gera. Essa energia não passa pelo medidor: não paga Fio B, ICMS, tributos nem ECR."
    : `Igual ao consumo de dia (${diurno}%). Essa energia não passa pelo medidor: não paga Fio B, ICMS, tributos nem ECR. Para usar outro valor, marque Informar manual.`;
}
$("batUtil").value = S.BATERIAS[0].util;
const PADRAO = ler();
function restaurar() {
  let st; try { st = JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) { st = null; }
  if (st) aplicarEstado(st);
}

/* ---------------- entrada do simulador ---------------- */
function cenarioPR(st) {
  if (st.perfil === "novo") return "isenta";
  if (st.inicioComp) { const [y, m] = st.inicioComp.split("-").map(Number); return (+st.ano - y) * 12 + (1 - m) >= 48 ? "tributada" : "isenta"; }
  return M.cenarioSugerido("copel", st.perfil);
}
function entrada(st) {
  const d = S.DIST[st.dist], grupo = st.tensao === "mt" && st.modal === "verde" ? "A" : "B";
  const e = {
    grupo, dist: st.dist, perfil: st.perfil, ano: +st.ano, fatorEcr: st.semEcr ? 0 : nb("fator", 52.4) / 100, cbsIbs: nb("cbs", 10.5) / 100,
    geracao: Math.max(0, nb("geracao")), simult: Math.min(100, Math.max(0, nb("simultNum"))) / 100, noturno: (100 - nb("diurno", 50)) / 100,
    cosipSem: Math.max(0, nb("cipSem")), cosipCom: st.cipCom === "" ? Math.max(0, nb("cipSem")) : Math.max(0, nb("cipCom")),
    bandeira: (S.BANDEIRAS.find((b) => b.id === st.bandeira) || S.BANDEIRAS[0]).valor,
  };
  if (st.pis !== "" && +st.ano < 2027) e.pisCofins = nb("pis") / 100;
  if (d.uf === "PR") e.cenario = cenarioPR(st);
  if (grupo === "A") Object.assign(e, { fp: Math.max(0, nb("fp")), p: Math.max(0, nb("ponta")), demContr: Math.max(0, nb("demContr")), demMed: st.demMed === "" ? undefined : Math.max(0, nb("demMed")), classe: st.classe });
  else Object.assign(e, { classe: st.classe, consumo: Math.max(0, nb("consumo")), ligacao: st.tensao === "mt" ? "tri" : st.lig,
    reservado: st.classe === "rural" && st.irrigante ? Math.max(0, nb("reservado")) : 0, descReservado: nb("descRes", 60) / 100 });
  return e;
}
const consumoTotal = (e) => (e.grupo === "A" ? e.fp + e.p : e.consumo);

/* ---------------- interface que depende das escolhas ---------------- */
function ajustarTela(st) {
  const mt = st.tensao === "mt", verde = mt && st.modal === "verde", d = S.DIST[st.dist], t = S.TAR[st.dist];
  $("grupoModal").classList.toggle("esconde", !mt);
  $("grupoLig").classList.toggle("esconde", mt);
  $("grupoConsB").classList.toggle("esconde", verde);
  $("grupoConsA").classList.toggle("esconde", !verde);
  $("grupoIrrig").classList.toggle("esconde", st.classe !== "rural" || verde);
  $("grupoRes").classList.toggle("esconde", !st.irrigante);
  const a26 = document.querySelector("input[name=ano][value='2026']");
  a26.disabled = st.perfil === "novo"; if (a26.disabled && a26.checked) { setRadio("ano", "2027"); st.ano = "2027"; }
  $("grupoInicio").classList.toggle("esconde", !(d.uf === "PR" && st.perfil !== "novo"));
  if (d.uf === "PR" && st.perfil !== "novo") $("dicaInicio").textContent = (st.inicioComp ? "" : "Sem o mês, vale a sugestão. ") + (cenarioPR(st) === "tributada" ? `Em janeiro de ${st.ano} já passou de 48 meses: TE compensada paga ICMS.` : "Dentro dos 48 meses: TE compensada isenta de ICMS.");
  $("grupoCbs").classList.toggle("esconde", +st.ano < 2027);
  $("grupoPis").classList.toggle("esconde", +st.ano >= 2027);
  $("pis").placeholder = num((d.uf === "SC" ? M.dados.celesc : M.dados.copel).pis_cofins_2026.aliquota * 100, 2) + " (padrão)";
  $("fator").disabled = st.semEcr;
  $("dicaDist").textContent = `${d.uf} · tarifas ANEEL REH ${t.reh}, vigentes até ${t.fim.split("-").reverse().join("/")}`;
  $("grupoFin").classList.toggle("esconde", st.forma === "vista");
  $("grupoEntrada").classList.toggle("esconde", st.forma !== "entrada");
  $("grupoTaxa").classList.toggle("esconde", !st.usarTaxa);
  $("parcela").disabled = st.usarTaxa;
  const diurno = nb("diurno", 50);
  $("perfilTxt").textContent = `${diurno}% dia · ${100 - diurno}% noite`;
  const s = nb("simultNum");
  $("alertaSimult").classList.toggle("esconde", s <= diurno);
  $("alertaSimult").textContent = `O consumo simultâneo (${s}%) está acima do consumo diurno (${diurno}%). Confira os dois valores.`;
}

/* ---------------- economia ---------------- */
let ult = null;
function calcular() {
  sincronizarSimult();
  const st = ler();
  ajustarTela(st);
  salvar(st);
  const e = entrada(st);
  const C = consumoTotal(e);
  if (!(C > 0)) { $("pctEco").innerHTML = `—<small>informe o consumo</small>`; ult = null; return; }
  let r, rSem;
  try { r = S.calc(e); rSem = S.calc({ ...e, fatorEcr: 0 }); } catch (err) { $("heroiRot").textContent = err.message; return; }
  ult = { st, e, r, rSem };
  $("dicaGer").textContent = st.beneficiaria
    ? (e.geracao > 0 ? `Créditos destinados a esta unidade: cobrem ${pct(e.geracao / C)} do consumo.` + (r.kwh.sobra > 1 ? ` Sobram ${num(r.kwh.sobra)} kWh por mês.` : "") : "Informe quantos kWh por mês a unidade geradora vai destinar a esta unidade.")
    : e.geracao > 0 ? `A geração cobre ${pct(e.geracao / C)} do consumo.` + (r.kwh.sobra > 1 ? ` Sobram ${num(r.kwh.sobra)} kWh de créditos por mês.` : "") : "Informe a geração média do sistema ofertado.";
  $("painelSimult").classList.toggle("esconde", !!st.beneficiaria);
  const av = $("avisoClasse"), est = [];
  if (st.tensao === "mt" && st.modal === "verde") est.push("Grupo A verde é estimativa (modelo simplificado, conferido com uma fatura sem Fio B de ponta).");
  if (st.tensao === "mt" && st.modal === "optante") est.push("Optante pelo Grupo B: conta calculada com a tarifa do Grupo B e ligação trifásica.");
  if (S.DIST[st.dist].coop) est.push(`${S.DIST[st.dist].nome}: tarifa oficial da ANEEL; ICMS e PIS/Cofins supostos iguais aos da Celesc.`);
  av.classList.toggle("esconde", !est.length); av.textContent = est.join(" ");

  renderHeroi(st, e, r);
  renderBarras(r);
  renderCards(st, e, r, rSem);
  renderBandeiras(st, e);
  renderFluxo(e, r);
  renderTabela(e, r);
  ult.curva = [];
  for (let s = 0; s <= 100; s += 5) { try { const x = S.calc({ ...e, simult: s / 100 }); ult.curva.push({ s, v: x.pct }); } catch (err) {} }
  desenharSimult();
  renderBaterias();
  renderRetorno();
  renderCalculo(st);
  $("bfPct").textContent = pct(r.pct);
  $("bfConta").textContent = `${brl(r.semSolar)} → ${brl(r.total)}`;
}

function nomeLinha(l, r) {
  if (l.id === "minimo") return r.kwh.naoCompensado > (r.K || 0) + 1e-6 ? "Energia da rede não compensada (tarifa cheia)" : "Custo de disponibilidade (mínimo)";
  return l.nome;
}
function renderHeroi(st, e, r) {
  $("heroiRot").textContent = `Economia na conta de luz em ${st.ano}`;
  $("pctEco").innerHTML = `${esc(pct(r.pct))}<small>de economia</small>`;
  $("vSem").textContent = brl(r.semSolar) + "/mês";
  $("vCom").textContent = brl(r.total) + "/mês";
  $("vEco").textContent = brl(r.economia) + "/mês";
  $("kEco").textContent = `Economia por mês · ${brl(r.economia * 12)} por ano`;
  const d = S.DIST[st.dist];
  const pills = [`${d.nome} · ${CLASSE[st.classe]}`, e.grupo === "A" ? `A4 verde · ${num(e.fp + e.p)} kWh` : `${num(e.consumo)} kWh/mês`, st.beneficiaria ? `${num(e.geracao)} kWh de créditos` : `geração ${num(e.geracao)} kWh`, st.beneficiaria ? "unidade beneficiária" : `${num(e.simult * 100)}% simultâneo`, PERFIL[st.perfil]].concat(st.bandeira !== "verde" ? ["bandeira " + (S.BANDEIRAS.find((b) => b.id === st.bandeira)?.nome || "").toLowerCase()] : []);
  $("pilulas").innerHTML = pills.map((t) => `<span class="pil">${esc(t)}</span>`).join("");
}
function renderBarras(r) {
  const ids = r.linhas.filter((l) => !["consumo", "creditos"].includes(l.id)).map((l) => l.id);
  const L = Object.fromEntries(r.linhas.map((l) => [l.id, l]));
  const w = (v) => (r.semSolar > 0 ? Math.max(0, (v / r.semSolar) * 100) : 0);
  $("barras").innerHTML =
    `<div class="br"><span class="bl">Sem solar</span><div class="bt"><i style="width:100%;background:var(--c-cip)"></i></div><b class="bv num">${esc(brl(r.semSolar))}</b></div>` +
    `<div class="br"><span class="bl">Com solar</span><div class="bt">${ids.map((id) => `<i title="${esc(CURTO[id] || id)}" style="width:${w(L[id].valor)}%;background:${COR[id] || "#999"}"></i>`).join("")}</div><b class="bv num">${esc(brl(r.total))}</b></div>`;
  $("legenda").innerHTML = ids.filter((id) => L[id].valor > 0).map((id) => `<span><i style="background:${COR[id] || "#999"}"></i>${esc(id === "minimo" && r.kwh.naoCompensado > (r.K || 0) + 1e-6 ? "Rede" : id === "federais" ? L.federais.nome : CURTO[id] || id)} <b class="num">${esc(brl(L[id].valor))}</b></span>`).join("");
}
function renderCards(st, e, r, rSem) {
  const L = Object.fromEntries(r.linhas.map((l) => [l.id, l])), comp = r.kwh.compensado;
  const ecrAplica = st.perfil !== "gd1" && +st.ano >= 2027;
  const parc = M.PARCELA_FIO_B[+st.ano] * 100;
  $("cards").innerHTML = [
    { id: "fiob", k: "Fio B", v: L.fiob.valor, d: st.perfil === "gd1" ? "GD I não paga Fio B até 2045." : e.grupo === "A" ? `No Grupo A verde o Fio B fica na ponta: ${num(r.kwh.compP || 0, 1)} kWh de ponta compensados (${parc}% em ${st.ano}).` : `Sobre ${num(comp, 1)} kWh compensados (${parc}% do Fio B em ${st.ano}).` },
    { id: "icms", k: "ICMS", v: L.icms.valor, d: `Sobre a energia compensada. O ICMS da parte que paga tarifa cheia está dentro dela.` },
    { id: "ecr", k: "ECR", v: L.ecr.valor, ecr: true, d: !ecrAplica ? (st.perfil === "gd1" ? "GD I não paga ECR nestas distribuidoras." : "O ECR começa em janeiro de 2027.") : st.semEcr ? "Simulação sem ECR." : `Fator de ${num(nb("fator", 52.4), 1)}%. Sem ECR a conta seria ${brl(rSem.total)}.` },
  ].map((c) => `<div class="card${c.ecr ? " ecr" : ""}"><div class="k"><i style="background:${COR[c.id]}"></i>${c.k}${c.ecr && ecrAplica && !st.semEcr ? ' <span class="selo">prévia</span>' : ""}</div><div class="v num">${esc(brl(c.v))}</div><div class="d">${esc(c.d)}</div></div>`).join("");
}
const COR_BAND = { verde: "#2f9e6b", amarela: "#e0b31a", vermelha1: "#d9502b", vermelha2: "#a5281b" };
function renderBandeiras(st, e) {
  const cmp = S.comparaBandeiras(e);
  ult.bandeiras = cmp;
  const max = Math.max(...cmp.map((b) => b.sem), 1);
  $("bandeiras").innerHTML = `<div class="lb cab"><span>Bandeira</span><span>Sem solar</span><span>Com solar</span><span>Fica no bolso</span></div>` +
    cmp.map((b) => `<div class="lb${b.id === st.bandeira ? " sel" : ""}"><span class="nm"><i style="background:${COR_BAND[b.id]}"></i>${esc(b.nome)}</span>` +
      `<span class="vv"><small class="ml">Sem solar</small><span class="num">+ ${esc(brl(b.sem))}/mês</span><u style="width:${Math.max(2, (b.sem / max) * 100)}%"></u></span>` +
      `<span class="vv"><small class="ml">Com solar</small><span class="num">+ ${esc(brl(b.com))}/mês</span><u class="c" style="width:${Math.max(2, (b.com / max) * 100)}%"></u></span>` +
      `<span class="pr"><small class="ml">Fica no bolso</small>${b.id === "verde" ? "—" : esc(brl(b.sem - b.com)) + "/mês"}</span></div>`).join("");
}
function renderFluxo(e, r) {
  const k = r.kwh, C = consumoTotal(e), comp = k.compensado, cheia = Math.max(0, k.rede - comp);
  const partes = [
    { q: Math.min(k.naHora, C), cor: "var(--c-hora)", t: "Usado na hora do sol", d: "não passa pelo medidor" },
    { q: comp, cor: "var(--c-fiob)", t: "Da rede, compensado", d: "paga Fio B, ICMS, tributos e ECR" },
    { q: cheia, cor: "var(--c-icms)", t: "Da rede, tarifa cheia", d: r.minimoAplicado && cheia <= (r.K || 0) + 1e-6 ? "custo de disponibilidade" : "a geração não cobre" },
  ].filter((p) => p.q > 0.05);
  $("fluxoBar").innerHTML = partes.map((p) => { const w = (p.q / C) * 100; return `<i style="width:${w}%;background:${p.cor}">${w >= 12 ? Math.round(w) + "%" : ""}</i>`; }).join("");
  $("fluxoLeg").innerHTML = partes.map((p) => `<div><i style="background:${p.cor}"></i><span><b>${num(p.q)} kWh</b> ${esc(p.t)}<br><span class="mut">${esc(p.d)}</span></span></div>`).join("") +
    (k.sobra > 1 ? `<div><i style="background:var(--c-bat)"></i><span><b>${num(k.sobra)} kWh</b> de créditos sobram<br><span class="mut">ficam guardados por 60 meses</span></span></div>` : "");
  $("fluxoTit").textContent = `Para onde vão os ${num(C)} kWh do mês`;
}
function renderTabela(e, r) {
  const conf = r.aConfirmar, idx = Object.fromEntries(conf.map((c, i) => [c.id, i + 1]));
  const marca = (l) => (l.aConfirmar?.length ? `<sup class="ac" title="A confirmar">${l.aConfirmar.map((a) => idx[a]).filter(Boolean).join(",")}</sup>` : "");
  const qtd = (l) => (l.id === "cip" || !l.qtd ? "—" : num(l.qtd, l.id === "demanda" ? 0 : 1));
  const tar = (l) => (l.tarifa == null || !l.tarifa ? "—" : num(Math.abs(l.tarifa), l.id === "demanda" ? 2 : 6));
  $("tabela").innerHTML = `<thead><tr><th>Item da conta</th><th class="n">${e.grupo === "A" ? "kWh ou kW" : "kWh"}</th><th class="n">R$/un.</th><th class="n">Valor</th></tr></thead><tbody>` +
    r.linhas.map((l) => `<tr class="${["consumo", "creditos"].includes(l.id) || !l.valor ? "mudo" : ""}"><td>${COR[l.id] ? `<span class="sw" style="background:${COR[l.id]}"></span>` : ""}${esc(nomeLinha(l, r))}${marca(l)}</td><td class="n">${qtd(l)}</td><td class="n">${tar(l)}</td><td class="n">${esc(brl(l.valor))}</td></tr>`).join("") +
    `<tr class="tot"><td>Total com solar</td><td></td><td></td><td class="n">${esc(brl(r.total))}</td></tr><tr class="sem"><td>Conta sem solar</td><td></td><td></td><td class="n">${esc(brl(r.semSolar))}</td></tr></tbody>`;
  const fixo = e.grupo === "B" ? ["Consumo da rede e créditos se anulam na fatura; o que sobra são as linhas abaixo deles."] : [];
  $("avisos").innerHTML = [...r.avisos.map((t) => t.replace(/(\d)\.(\d)/g, "$1,$2")), ...fixo, `Tarifas ${r.regra.ato.replace("REH ANEEL", "REH")}, vigentes até ${r.regra.vig_fim.split("-").reverse().join("/")}.`].map((t) => `<li>${esc(t)}</li>`).join("");
  $("confWrap").classList.toggle("esconde", !conf.length);
  $("aConfirmar").innerHTML = conf.map((c) => `<li>${esc(c.texto)} <b>Adotado: ${esc(c.padrao)}.</b></li>`).join("");
}

/* ---------------- baterias ---------------- */
let ultBat = null;
// baterias entram no retorno, no relatório e no resumo só se marcadas e se a unidade tem geração no local
const bateriaNaConta = () => !!(ult && !ult.st.beneficiaria && ult.st.batRel && batQtd > 0 && ultBat);
function bateriaAtual() {
  const b = S.BATERIAS.find((x) => x.id === $("batModelo").value) || S.BATERIAS[0];
  return { ...b, util: nb("batUtil", b.util) || b.util };
}
function renderBaterias() {
  if (!ult) return;
  const bat = bateriaAtual(), efic = Math.min(1, Math.max(0.5, nb("batEfic", 90) / 100));
  if (batQtd > bat.max) batQtd = bat.max;
  $("batQtd").textContent = batQtd;
  $("batNota").textContent = `${bat.nome}: ${bat.nota}. Até ${bat.max} unidades nesta simulação.`;
  const tb = S.tabelaBaterias(ult.e, bat, efic);
  ultBat = { bat, efic, tb };
  const base = tb.base, sel = tb.linhas[batQtd], semSobra = base.kwh.injetado < 1, benef = !!ult.st.beneficiaria;
  $("batBenef").classList.toggle("esconde", !benef);
  $("batFigs").classList.toggle("esconde", benef);
  $("batTabPainel").classList.toggle("esconde", benef);
  for (const id of ["batMenos", "batMais", "batRel"]) $(id).disabled = benef;
  $("batSug").textContent = tb.sugestao ? `Usar sugestão (${tb.sugestao})` : "Sem sugestão";
  $("batSug").disabled = !tb.sugestao || benef;
  const noite = ult.e.grupo === "A" ? Math.max(ult.e.p, (ult.e.fp + ult.e.p) * ult.e.noturno) : Math.min(base.kwh.rede, ult.e.consumo * ult.e.noturno);
  $("batFigs").innerHTML = [
    { k: batQtd ? `Economia com ${batQtd} ${batQtd > 1 ? "baterias" : "bateria"}` : "Economia só com solar", v: pct(sel.pct), d: batQtd ? `antes ${pct(base.pct)}; conta de ${brl(sel.total)}` : "escolha a quantidade de baterias", c: "verde" },
    { k: "Ganho das baterias", v: brl(sel.ganho) + "/mês", d: `${brl(sel.ganho * 12)} por ano` },
    { k: "Noite coberta", v: `${num(sel.kwh)} kWh`, d: `de ${num(noite)} kWh por mês consumidos à noite` },
  ].map((f) => `<div class="fg ${f.c || ""}"><div class="k">${esc(f.k)}</div><div class="v num">${esc(f.v)}</div><div class="d">${esc(f.d)}</div></div>`).join("");
  $("batTabela").innerHTML = `<thead><tr><th>Baterias</th><th class="n">kWh à noite</th><th class="n">Conta com solar</th><th class="n">Economia</th><th class="n">Ganho/mês</th></tr></thead><tbody>` +
    tb.linhas.map((l) => `<tr class="${l.q === batQtd ? "sel" : ""}"><td>${l.q === 0 ? "Só solar" : l.q}${l.q === tb.sugestao && l.q ? ' <span class="selo">sugestão</span>' : ""}</td><td class="n">${num(l.kwh)}</td><td class="n">${esc(brl(l.total))}</td><td class="n">${esc(pct(l.pct, 1))}</td><td class="n">${esc(brl(l.ganho))}</td></tr>`).join("") + "</tbody>";
  $("batRodape").textContent = semSobra ? "Não sobra energia solar de dia para carregar baterias: aumente a geração ou reduza o consumo simultâneo." :
    `De dia sobram ${num(base.kwh.injetado)} kWh por mês para a rede. A sugestão é a menor quantidade que alcança 95% do ganho possível.`;
}

/* ---------------- pagamento e retorno ---------------- */
function renderRetorno() {
  if (!ult) return;
  const st = ult.st, e = { ...ult.e };
  const invest = Math.max(0, nb("invest"));
  const comBat = bateriaNaConta();
  if (comBat) e.bat = S.energiaBateria(ult.e, ultBat.bat, batQtd, ultBat.efic);
  let serie;
  try { serie = S.serieMensal(e); } catch (err) { $("figsRet").innerHTML = `<p>${esc(err.message)}</p>`; return; }
  const pb = S.payback(serie, invest), e25 = serie.slice(0, 300).reduce((s, x) => s + x.economia, 0);
  let fin = null;
  if (st.forma !== "vista") {
    const entradaV = st.forma === "entrada" ? Math.max(0, nb("entrada")) : 0;
    const modo = st.usarTaxa ? "taxa" : "parcela";
    fin = M.calcularFinanciamento({ valor: invest, entrada: entradaV, prazo: Math.round(nb("prazo", 72)), carencia: Math.round(nb("carencia")), modo, taxa: nb("taxa", 1.9) / 100, parcela: nb("parcela") });
  }
  const figs = [];
  let pbFin = null, fluxo = null;
  if (fin && fin.ok) {
    pbFin = M.paybackFinanciado(serie, fin); fluxo = M.fluxoNoBolso(serie, fin, Math.round(nb("prazo", 72)));
    figs.push({ k: "Payback financiado", v: pbFin ? `${pbFin} meses` : "—", d: pbFin ? `${meses(pbFin)}, com juros de ${brl0(fin.juros)}` : "não se paga em 30 anos", dest: true });
    figs.push({ k: `Parcela (${Math.round(nb("prazo", 72))}x)`, v: brl(fin.parcela), d: `taxa de ${num(fin.taxa * 100, 2)}% a.m.; total ${brl0(fin.totalPago)}` });
  }
  figs.push({ k: "Payback à vista", v: pb ? `${pb} meses` : "—", d: pb ? meses(pb) : invest ? "não se paga em 30 anos" : "informe o valor do kit", dest: !fin || !fin.ok });
  figs.push({ k: "Economia em 25 anos", v: brl0(e25), d: comBat ? "com as baterias" : "com reajuste pelo IPCA" });
  $("figsRet").innerHTML = figs.map((f) => `<div class="fg${f.dest ? " dest" : ""}"><div class="k">${esc(f.k)}</div><div class="v num">${esc(f.v)}</div><div class="d">${esc(f.d)}</div></div>`).join("");
  const bolso = $("bolso");
  if (fin && !fin.ok) { bolso.classList.remove("esconde"); bolso.textContent = (!st.usarTaxa && !(nb("parcela") > 0)) ? "Informe o valor da parcela da proposta, ou marque para calcular pela taxa." : "Financiamento: " + fin.erro; }
  else if (fluxo) {
    const p = fluxo.primeiraParcela, sobra = p.sobra;
    bolso.classList.remove("esconde");
    bolso.innerHTML = `No mês ${fin.primeiraParcelaMes}, com a 1ª parcela: conta com solar <b>${esc(brl(p.comSolar))}</b> + parcela <b>${esc(brl(p.parcela))}</b> = <b>${esc(brl(p.comSolar + p.parcela))}</b>, contra <b>${esc(brl(p.semSolar))}</b> sem solar. ` +
      (sobra >= 0 ? `Sobram <b>${esc(brl(sobra))}</b> no mês: a economia já paga a parcela.` : `Faltam <b>${esc(brl(-sobra))}</b> no mês` + (fluxo.mesEconomiaPagaParcela && fluxo.mesEconomiaPagaParcela <= fluxo.mesQuitacao ? `; a economia passa a pagar a parcela no mês ${fluxo.mesEconomiaPagaParcela}.` : `; durante o financiamento a economia não cobre a parcela inteira. Quitação em ${fluxo.anoQuitacao}.`));
  } else bolso.classList.add("esconde");
  const meta = fin && fin.ok ? fin.totalPago : invest, pm = fin && fin.ok ? pbFin : pb;
  ult.pay = { serie, meta, metaTxt: fin && fin.ok ? "Total pago com juros" : "Investimento", pm, pb, pbFin, fin, invest, e25, comBat };
  $("payTit").textContent = pm ? `O sistema se paga em ${meses(pm)}` : "Economia acumulada";
  desenharPay();
}

/* ---------------- como calculamos ---------------- */
function renderCalculo(st) {
  const t = S.TAR[st.dist], d = S.DIST[st.dist], f6 = (v) => num(v, 5);
  $("tabTarifas").innerHTML = `<thead><tr><th>Subgrupo</th><th class="n">TUSD</th><th class="n">TE</th><th class="n">TE SCEE</th><th class="n">Fio B</th></tr></thead><tbody>` +
    ["B1", "B2", "B3"].map((s) => `<tr><td>${s}</td><td class="n">${f6(t[s].TUSD)}</td><td class="n">${f6(t[s].TE)}</td><td class="n">${f6(t[s].TE_SCEE)}</td><td class="n">${f6(t[s].FIOB)}</td></tr>`).join("") +
    `<tr><td>A4 verde fora ponta</td><td class="n">${f6(t.A4.TUSD_FP)}</td><td class="n">${f6(t.A4.TE_FP)}</td><td class="n">${f6(t.A4.TE_SCEE_FP)}</td><td class="n">${f6(t.A4.FIOB_FP)}</td></tr>` +
    `<tr><td>A4 verde ponta</td><td class="n">${f6(t.A4.TUSD_P)}</td><td class="n">${f6(t.A4.TE_P)}</td><td class="n">${f6(t.A4.TE_SCEE_P)}</td><td class="n">${f6(t.A4.FIOB_P)}</td></tr>` +
    `<tr><td>A4 demanda (R$/kW)</td><td class="n">${num(t.A4.DEM, 2)}</td><td></td><td></td><td class="n">${num(t.A4.FIOB_DEM, 2)}</td></tr></tbody>`;
  const m = MERCADO[st.dist];
  $("mercado").textContent = (m ? `Na ${d.nome}, ${num(m[0])} sistemas de geração distribuída (${num(m[1] / 1e6, 2)} GW). ` : "") + "No Brasil, 4.868.074 sistemas (56,26 GW), 3,86 milhões deles residenciais.";
}

/* ---------------- gráficos ---------------- */
const passoBom = (max, n) => { const raw = max / n, p = 10 ** Math.floor(Math.log10(raw || 1)), m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
const curtoR = (v) => (v >= 1e6 ? `R$ ${num(v / 1e6, 1)} mi` : v >= 1e3 ? `R$ ${num(v / 1e3, v >= 1e4 ? 0 : 1)} mil` : `R$ ${num(v)}`);
function desenharSimult() {
  const s = $("figSimult"), W = s.clientWidth, H = s.clientHeight;
  if (!W || !H || !ult?.curva?.length) return;
  const pts = ult.curva, cur = Math.round(ult.e.simult * 100), curV = ult.r.pct;
  const ml = 52, mr = 18, mt = 26, mb = 32;
  const vals = pts.map((p) => p.v).concat(curV);
  const lo = Math.max(0, Math.floor(Math.min(...vals) * 10 - 1) / 10), hi = Math.min(1, Math.ceil(Math.max(...vals) * 10 + 0.5) / 10);
  const X = (v) => ml + (v / 100) * (W - ml - mr), Y = (v) => mt + (1 - (v - lo) / (hi - lo || 1)) * (H - mt - mb);
  let g = "";
  for (let v = lo; v <= hi + 1e-9; v += 0.1) g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${ml - 8}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v * 100)}%</text>`;
  for (let v = 0; v <= 100; v += W < 520 ? 25 : 10) g += `<text x="${X(v)}" y="${H - 8}" text-anchor="${v === 100 ? "end" : "middle"}">${v}%</text>`;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${X(p.s).toFixed(1)},${Y(p.v).toFixed(1)}`).join("");
  g += `<path d="${d}L${X(100)},${Y(lo)}L${X(0)},${Y(lo)}Z" fill="var(--azul2)" opacity=".1"/><path d="${d}" fill="none" stroke="var(--azul2)" stroke-width="3" stroke-linejoin="round"/>`;
  const cx = X(cur), cy = Y(curV), lbl = `${cur}% simultâneo → ${pct(curV)} de economia`, lw = lbl.length * 7;
  const lx = Math.min(Math.max(cx, ml + lw / 2), W - mr - lw / 2), ly = cy - 14 < mt ? cy + 24 : cy - 14;
  g += `<line x1="${cx}" x2="${cx}" y1="${cy}" y2="${H - mb}" stroke="var(--lar)" stroke-dasharray="4 4"/><circle cx="${cx}" cy="${cy}" r="7" fill="var(--lar)" stroke="var(--panel)" stroke-width="3"/><text x="${lx}" y="${ly}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${esc(lbl)}</text>`;
  s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.innerHTML = g;
}
function desenharPay() {
  const s = $("figPay"), W = s.clientWidth, H = s.clientHeight;
  if (!W || !H || !ult?.pay) return;
  const { serie, meta, metaTxt, pm } = ult.pay;
  const N = Math.min(360, Math.max(60, Math.ceil(((pm || 60) * 1.8) / 12) * 12));
  let a = 0; const A = serie.slice(0, N).map((x) => (a += x.economia));
  const ml = W < 520 ? 66 : 80, mr = 22, mt = 22, mb = 32;
  const maxY = Math.max(A[N - 1], meta) * 1.06 || 1, st = passoBom(maxY, 4), y1 = Math.ceil(maxY / st) * st;
  const X = (m) => ml + (m / N) * (W - ml - mr), Y = (v) => mt + (1 - v / y1) * (H - mt - mb);
  let g = "";
  for (let v = 0; v <= y1 + 1e-9; v += st) g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${ml - 8}" y="${Y(v) + 4}" text-anchor="end">${curtoR(v)}</text>`;
  const anos = N / 12, passoA = anos <= 6 ? 1 : anos <= 12 ? 2 : 5;
  for (let k = 0; k <= anos; k += passoA) g += `<text x="${X(k * 12)}" y="${H - 8}" text-anchor="${k + passoA > anos ? "end" : "middle"}">${k === 0 ? "início" : k + (W < 520 ? "a" : k > 1 ? " anos" : " ano")}</text>`;
  g += `<path d="${A.map((v, i) => `${i ? "L" : "M"}${X(i + 1).toFixed(1)},${Y(v).toFixed(1)}`).join("")}" fill="none" stroke="var(--azul2)" stroke-width="3.5" stroke-linejoin="round"/>`;
  if (meta > 0) g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(meta)}" y2="${Y(meta)}" stroke="var(--lar)" stroke-width="2"/><text x="${ml + 8}" y="${Y(meta) - 8}" style="fill:var(--lar2);font-weight:600">${esc(metaTxt)} ${esc(brl0(meta))}</text>`;
  if (pm && pm <= N) g += `<circle cx="${X(pm)}" cy="${Y(meta)}" r="7" fill="var(--lar)" stroke="var(--panel)" stroke-width="3"/><text x="${Math.min(X(pm) + 10, W - mr - 70)}" y="${Y(meta) + 22}" style="fill:var(--ink);font-weight:600">${pm} meses</text>`;
  g += `<text x="${X(N) - 4}" y="${Y(A[N - 1]) - 10}" text-anchor="end" style="fill:var(--azul2);font-weight:600">economia ${esc(curtoR(A[N - 1]))}</text>`;
  s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.innerHTML = g;
}
const roSim = new ResizeObserver(() => desenharSimult()); roSim.observe($("figSimultBox"));
const roPay = new ResizeObserver(() => desenharPay()); roPay.observe($("figPayBox"));

/* ---------------- abas ---------------- */
const ABAS = ["economia", "baterias", "pagamento", "calculo"];
function abrirAba(id, foco) {
  if (!ABAS.includes(id)) id = "economia";
  for (const a of ABAS) { $("t-" + a).setAttribute("aria-selected", a === id); $("p-" + a).classList.toggle("esconde", a !== id); }
  if (foco) $("t-" + id).focus();
  requestAnimationFrame(() => { desenharSimult(); desenharPay(); });
}
for (const a of ABAS) $("t-" + a).addEventListener("click", () => { history.replaceState(null, "", "#" + a); abrirAba(a); });
document.querySelector("[role=tablist]").addEventListener("keydown", (ev) => {
  const i = ABAS.findIndex((a) => $("t-" + a).getAttribute("aria-selected") === "true");
  if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { const j = (i + (ev.key === "ArrowRight" ? 1 : ABAS.length - 1)) % ABAS.length; history.replaceState(null, "", "#" + ABAS[j]); abrirAba(ABAS[j], true); }
});
window.addEventListener("hashchange", () => abrirAba(location.hash.slice(1)));

/* ---------------- leitura da fatura ---------------- */
let sample = null, podeImagem = false, lido = null;
use("sample").then(async (s) => { sample = s; if (s) { try { podeImagem = !!(await s.limits()).images; } catch (e) {} } });
const statusL = (t, erro) => { const el = $("statusLeitura"); el.classList.toggle("esconde", !t); el.textContent = t || ""; el.style.color = erro ? "var(--lar2)" : ""; };
const LIB = { pdf: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", pdfWorker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js", jspdf: "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" };
const script = (src, msg) => new Promise((ok, err) => { const sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = () => err(new Error(msg)); document.head.appendChild(sc); });
async function carregarPdfJs() {
  if (window.pdfjsLib && window.pdfjsWorker) return;
  // o leitor roda na própria página (o worker de outro endereço não pode ser criado aqui)
  await script(LIB.pdf, "Não deu para carregar o leitor de PDF.");
  await script(LIB.pdfWorker, "Não deu para carregar o leitor de PDF.");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = LIB.pdfWorker;
}
async function claudeLer(texto, imagens) {
  if (!sample) throw new Error("A leitura inteligente não está disponível aqui. Preencha os campos à mão.");
  if (imagens && !podeImagem) throw new Error("Este navegador não pode enviar imagens ao Claude. Use o PDF original da distribuidora ou preencha à mão.");
  statusL("Lendo a fatura com o Claude… (pode levar até um minuto)");
  const j = await sample.json(LT.promptClaude(texto), imagens ? { images: imagens } : {});
  return LT.normalizar(j);
}
async function lerArquivo(file, forcarClaude) {
  if (!file) return;
  $("lido").classList.add("esconde");
  statusL("Lendo a fatura…");
  try {
    let f = null;
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
      await carregarPdfJs();
      const { texto, doc } = await LT.textoPdf(await file.arrayBuffer());
      if (texto.length > 300) {
        f = forcarClaude ? { origem: "leitura pelo Claude" } : LT.lerTexto(texto);
        if (forcarClaude) f = await claudeLer(texto);
        else if (LT.cobertura(f) < 0.8 && sample) { const g = await claudeLer(texto); f = { ...g, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v != null && v !== "")), origem: "leitura local + Claude" }; }
      } else f = await claudeLer(null, await LT.paginasPng(doc, 2));
    } else f = await claudeLer(null, [file]);
    lido = f; mostrarLido(f); statusL("");
  } catch (err) {
    const msg = err?.code === "not_granted" ? "A leitura pelo Claude não foi autorizada. Preencha os campos à mão." : err?.code === "rate_limited" ? "Muitas leituras seguidas. Tente de novo em instantes." : err?.message || "Não deu para ler a fatura.";
    statusL(msg, true);
  }
}
const ROTULOS = [["distribuidora", "Distribuidora", (v, f) => S.DIST[v]?.nome || f.distribuidoraTexto || v], ["nome", "Titular"], ["uc", "Unidade consumidora"], ["endereco", "Endereço", (v, f) => [v, f.cidade, f.uf].filter(Boolean).join(", ")],
  ["classificacao", "Classificação"], ["classe", "Classe", (v) => CLASSE[v] || v], ["grupo", "Grupo", (v, f) => v + (f.subgrupo ? " / " + f.subgrupo : "") + (f.modalidade ? " · " + f.modalidade : "")], ["ligacao", "Ligação", (v) => LIG[v] || v],
  ["consumoMedio", "Consumo médio", (v) => num(v) + " kWh/mês"], ["reservado", "Consumo reservado", (v) => num(v) + " kWh/mês"], ["fpMedia", "Fora de ponta (média)", (v) => num(v) + " kWh"], ["pMedia", "Ponta (média)", (v) => num(v) + " kWh"],
  ["fp", "Fora de ponta (mês)", (v) => num(v) + " kWh"], ["p", "Ponta (mês)", (v) => num(v) + " kWh"], ["demContr", "Demanda contratada", (v) => num(v) + " kW"], ["demMed", "Demanda medida", (v) => num(v, 1) + " kW"],
  ["cosip", "Iluminação pública", (v) => brl(v)], ["tarifaTE", "TE da fatura", (v) => num(v, 6)], ["tarifaTUSD", "TUSD da fatura", (v) => num(v, 6)], ["referencia", "Referência"], ["total", "Total da fatura", (v) => brl(v)]];
function mostrarLido(f) {
  const linhas = ROTULOS.filter(([k]) => f[k] != null && f[k] !== "" && f[k] !== false).map(([k, rot, fmt]) => `<tr><td>${esc(rot)}</td><td>${esc(fmt ? fmt(f[k], f) : f[k])}</td></tr>`).join("");
  const notas = [];
  if (f.temGeracao) notas.push("A conta já mostra energia injetada: o consumo da fatura é só o que veio da rede. Some o que o sistema atual gera e usa na hora.");
  const t = f.distribuidora && S.TAR[f.distribuidora];
  if (t && f.tarifaTE && Math.abs(f.tarifaTE - t.B1.TE) > 0.0005 && (!f.grupo || f.grupo === "B" || f.modalidade === "optante")) notas.push(`A fatura usa TE ${num(f.tarifaTE, 5)}; o simulador usa a tarifa vigente da ANEEL (${num(t.B1.TE, 5)}, REH ${t.reh}).`);
  if (!f.distribuidora && f.distribuidoraTexto) notas.push(`Distribuidora "${f.distribuidoraTexto}" sem tarifa carregada: escolha a mais próxima ou confira.`);
  $("lido").innerHTML = `<b>Dados lidos (${esc(f.origem || "leitura")}). Confira antes de aplicar.</b><table>${linhas || "<tr><td>Nada encontrado</td><td></td></tr>"}</table>${notas.map((n) => `<p class="dica">${esc(n)}</p>`).join("")}` +
    `<div class="bts"><button type="button" class="bt2" id="btAplicar">Aplicar na simulação</button><button type="button" class="bt2 claro" id="btDescartar">Descartar</button>${sample && f.origem === "leitura local" ? '<button type="button" class="bt2 claro" id="btClaude">Ler de novo com o Claude</button>' : ""}</div>`;
  $("lido").classList.remove("esconde");
  $("btAplicar").onclick = () => aplicarLido(f);
  $("btDescartar").onclick = () => { $("lido").classList.add("esconde"); lido = null; };
  if ($("btClaude")) $("btClaude").onclick = () => lerArquivo(ultimoArquivo, true);
}
let ultimoArquivo = null;
function aplicarLido(f) {
  const set = (id, v) => { if (v != null && v !== "") $(id).value = v; };
  set("cliente", f.nome); set("uc", f.uc); set("endereco", [f.endereco, f.cidade, f.uf].filter(Boolean).join(", "));
  if (f.distribuidora && S.DIST[f.distribuidora]) $("dist").value = f.distribuidora;
  if (f.classe) setRadio("classe", f.classe);
  if (f.grupo === "A") { setRadio("tensao", "mt"); setRadio("modal", f.modalidade === "verde" || f.modalidade === "azul" ? "verde" : "optante"); } else if (f.grupo === "B") setRadio("tensao", "bt");
  if (f.ligacao) setRadio("lig", f.ligacao);
  if (f.consumoMedio) set("consumo", Math.round(f.consumoMedio));
  set("fp", f.fpMedia ? Math.round(f.fpMedia) : f.fp ? Math.round(f.fp) : null);
  set("ponta", f.pMedia ? Math.round(f.pMedia) : f.p ? Math.round(f.p) : null);
  set("demContr", f.demContr); set("demMed", f.demMed != null ? Math.round(f.demMed * 10) / 10 : null);
  if (f.cosip != null) { $("cipSem").value = f.cosip; $("cipCom").value = ""; }
  if (f.reservado > 0) { $("irrigante").checked = true; set("reservado", Math.round(f.reservado)); }
  $("lido").classList.add("esconde");
  statusL("Dados aplicados. Informe a geração do sistema ofertado e o perfil de consumo do cliente.");
  agendar();
}
const solta = $("solta");
$("arquivo").addEventListener("change", () => { ultimoArquivo = $("arquivo").files[0]; lerArquivo(ultimoArquivo); });
solta.addEventListener("dragover", (ev) => { ev.preventDefault(); solta.classList.add("sobre"); });
solta.addEventListener("dragleave", () => solta.classList.remove("sobre"));
solta.addEventListener("drop", (ev) => { ev.preventDefault(); solta.classList.remove("sobre"); ultimoArquivo = ev.dataTransfer.files[0]; lerArquivo(ultimoArquivo); });

/* ---------------- relatório PDF ---------------- */
let downloads = null;
use("downloads").then((d) => { downloads = d; });
function dadosRelatorio() {
  const { st, e, r } = ult, d = S.DIST[st.dist];
  const cliente = [["Cliente", $("cliente").value || "-"], ["Unidade consumidora", $("uc").value || "-"], ["Endereço", $("endereco").value || "-"], ["Distribuidora", `${d.nome} (${d.uf})`],
    ["Classe", CLASSE[st.classe] + (e.grupo === "A" ? " · Grupo A verde" : st.tensao === "mt" ? " · Grupo A optante pelo B" : ` · ${LIG[e.ligacao]}`)], ["Consultor", $("consultor").value || "-"]];
  const linhasDados = [
    e.grupo === "A" ? ["Consumo", `${num(e.fp)} kWh fora de ponta + ${num(e.p)} kWh de ponta; demanda ${num(e.demContr)} kW`] : ["Consumo médio", `${num(e.consumo)} kWh/mês` + (e.reservado ? ` + ${num(e.reservado)} kWh reservados` : "")],
    ...(st.beneficiaria
      ? [["Unidade beneficiária", "recebe os créditos de um sistema instalado em outra unidade"], ["Créditos destinados", `${num(e.geracao)} kWh/mês`], ["Consumo simultâneo", "0% (sem geração no local)"]]
      : [["Geração média do sistema", `${num(e.geracao)} kWh/mês`], ["Consumo simultâneo", `${num(e.simult * 100)}% do consumo`]]), ["Perfil de consumo", `${num(100 - e.noturno * 100)}% de dia, ${num(e.noturno * 100)}% à noite`],
    ["Situação", PERFIL[st.perfil]], ["Conta simulada", `${st.ano} (Fio B de ${M.PARCELA_FIO_B[+st.ano] * 100}%), bandeira ${(S.BANDEIRAS.find((b) => b.id === st.bandeira)?.nome || "Verde").toLowerCase()}`]];
  const itens = r.linhas.filter((l) => !["consumo", "creditos"].includes(l.id) && l.valor).map((l) => [nomeLinha(l, r), l.valor, l.id === "ecr" && !st.semEcr ? `fator ${num(nb("fator", 52.4), 1)}%, prévia ANEEL` : ""]);
  let retorno = null;
  if (ult.pay && ult.pay.invest > 0) {
    const p = ult.pay;
    retorno = [["Valor do kit fotovoltaico", brl(p.invest)], ["Condição", st.forma === "vista" ? "À vista" : st.forma === "entrada" ? `Entrada de ${brl(nb("entrada"))} + financiamento` : "100% financiado"]];
    if (p.fin && p.fin.ok) retorno.push(["Parcelas", `${Math.round(nb("prazo", 72))}x de ${brl(p.fin.parcela)} (${num(p.fin.taxa * 100, 2)}% a.m.)`], ["Payback financiado", p.pbFin ? `${p.pbFin} meses (${meses(p.pbFin)})` : "acima de 30 anos"]);
    retorno.push(["Payback à vista", p.pb ? `${p.pb} meses (${meses(p.pb)})` : "acima de 30 anos"], ["Economia em 25 anos", brl0(p.e25)]);
  }
  let bateria = null;
  if (bateriaNaConta()) {
    const l = ultBat.tb.linhas[batQtd];
    bateria = [["Baterias", `${batQtd} x ${ultBat.bat.nome}`], ["Economia com baterias", `${pct(l.pct)} (conta de ${brl(l.total)}/mês)`], ["Ganho das baterias", `${brl(l.ganho)}/mês`], ["Energia da noite coberta", `${num(l.kwh)} kWh/mês`]];
  }
  const premissas = [
    `Tarifas oficiais da ANEEL (${r.regra.ato.replace("REH ANEEL", "REH")}), sem bandeira tarifária, valores sem reajuste futuro na conta do mês.`,
    `Fio B de 60% em 2026, 75% em 2027 e 90% em 2028 sobre a energia compensada (Lei 14.300/2022). ECR com fator de ${num(nb("fator", 52.4), 1)}%, prévia da ANEEL (Lei 15.269/2025, REN 1.176/2026).`,
    `CBS + IBS de ${num(nb("cbs", 10.5), 1)}% a partir de 2027; ICMS conforme a legislação de ${d.uf}.`,
    "A energia consumida enquanto o sistema gera não passa pelo medidor e não paga Fio B, ICMS, tributos nem ECR.",
    "Payback com tarifas reajustadas pelo IPCA do Boletim Focus, bandeira verde, Fio B de 100% a partir de 2029 e perda de 0,5% ao ano na geração.",
    "Bandeiras tarifárias (R$ por 100 kWh, sem tributos): amarela 1,885; vermelha patamar 1 4,463; vermelha patamar 2 7,877. Só a energia que paga tarifa cheia paga bandeira.",
  ];
  const bandeiras = (ult.bandeiras || []).filter((b) => b.id !== "verde").map((b) => [b.nome, b.sem, b.com]);
  return { cliente, consultor: $("consultor").value.trim(), data: hoje(), linhasDados, itens, retorno, bateria, premissas, bandeiras,
    resultado: { pct: r.pct, sem: r.semSolar, com: r.total, ref: `Conta de ${st.ano}${st.perfil === "gd1" ? "" : ", Fio B de " + M.PARCELA_FIO_B[+st.ano] * 100 + "%"}` } };
}
const msgTopo = (t) => { const el = $("msgTopo"); el.textContent = t; el.classList.toggle("esconde", !t); if (t) setTimeout(() => el.classList.add("esconde"), 6000); };
$("btnPdf").addEventListener("click", async () => {
  if (!ult) return;
  const b = $("btnPdf"); b.disabled = true; b.textContent = "Gerando…";
  if (!downloads) downloads = await use("downloads");
  const foraDoClaude = !window.claude;
  if (!downloads && !foraDoClaude) { msgTopo("O download do PDF não está disponível nesta visualização. Abra o simulador pelo Claude."); b.disabled = false; b.textContent = "Gerar relatório em PDF"; return; }
  try {
    if (!window.jspdf) await script(LIB.jspdf, "Não deu para carregar o gerador de PDF.");
    const blob = await window.Relatorio.gerar(dadosRelatorio());
    const nome = ($("cliente").value || "cliente").normalize("NFKC").replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 60) || "cliente";
    const arquivo = `Simulacao Solturi - ${nome}.pdf`;
    if (downloads) await downloads.save({ filename: arquivo, data: blob });
    else {
      // aberto fora do Claude (GitHub Pages ou arquivo local): download normal do navegador
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = arquivo; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    msgTopo("Relatório salvo.");
  } catch (err) {
    msgTopo(err?.code === "declined" ? "Download cancelado." : err?.code ? "Não deu para salvar o PDF aqui (" + err.code + ")." : "Não deu para gerar o PDF.");
  } finally { b.disabled = false; b.textContent = "Gerar relatório em PDF"; }
});

/* ---------------- novo atendimento ---------------- */
function msgAcao(texto, rotulo, acao) {
  const el = $("msgTopo");
  el.innerHTML = `${esc(texto)} <button type="button" class="btn" id="msgBt" style="min-height:36px;margin-left:8px">${esc(rotulo)}</button>`;
  el.classList.remove("esconde");
  $("msgBt").onclick = () => { acao(); el.classList.add("esconde"); };
  clearTimeout(msgAcao.t); msgAcao.t = setTimeout(() => el.classList.add("esconde"), 10000);
}
$("btnNovo").addEventListener("click", () => {
  const antes = ler(), consultor = $("consultor").value;
  aplicarEstado({ ...PADRAO, consultor, cliente: "", endereco: "", uc: "", inicioComp: "", reservado: "", demMed: "", cipCom: "", pis: "", parcela: "", batQtd: 0 });
  for (const id of ["cliente", "endereco", "uc", "inicioComp", "reservado", "demMed", "cipCom", "pis", "parcela"]) $(id).value = "";
  $("arquivo").value = ""; $("lido").classList.add("esconde"); statusL(""); lido = null;
  if (document.body.classList.contains("apres")) $("btnApres").click();
  history.replaceState(null, "", "#economia"); abrirAba("economia");
  calcular(); window.scrollTo({ top: 0, behavior: "smooth" });
  msgAcao("Dados limpos para um novo atendimento.", "Desfazer", () => { aplicarEstado(antes); calcular(); });
});

/* ---------------- resumo e apresentação ---------------- */
function resumo() {
  if (!ult) return "";
  const { st, e, r } = ult, L = Object.fromEntries(r.linhas.map((l) => [l.id, l]));
  const out = ["*Simulação Solturi Energia Solar*"];
  if ($("cliente").value) out.push(`Cliente: ${$("cliente").value}` + ($("uc").value ? ` · UC ${$("uc").value}` : ""));
  out.push(`${S.DIST[st.dist].nome} · ${CLASSE[st.classe]} · consumo ${num(consumoTotal(e))} kWh/mês · ` + (st.beneficiaria ? `unidade beneficiária com ${num(e.geracao)} kWh/mês de créditos` : `geração ${num(e.geracao)} kWh/mês · ${num(e.simult * 100)}% simultâneo`), "");
  out.push(`*${pct(r.pct)} de economia*`, `Sem energia solar: ${brl(r.semSolar)}/mês`, `Com energia solar (${st.ano}): ${brl(r.total)}/mês`);
  for (const id of ["fiob", "icms", "ecr"]) if (L[id]?.valor > 0) out.push(`• ${id === "ecr" ? `ECR (fator ${num(nb("fator", 52.4), 1)}%, prévia ANEEL)` : L[id].nome}: ${brl(L[id].valor)}`);
  out.push(`Economia: ${brl(r.economia)}/mês, ${brl(r.economia * 12)}/ano`);
  const v2 = (ult.bandeiras || []).find((b) => b.id === "vermelha2");
  if (v2) out.push(`Na bandeira vermelha 2: sem solar a conta sobe ${brl(v2.sem)}/mês; com solar, só ${brl(v2.com)}/mês`);
  if (bateriaNaConta()) { const l = ultBat.tb.linhas[batQtd]; out.push(`Com ${batQtd} x ${ultBat.bat.nome}: ${pct(l.pct)} de economia, conta de ${brl(l.total)}/mês`); }
  if (ult.pay?.pm) out.push(`Payback${ult.pay.fin?.ok ? " financiado" : ""}: ${ult.pay.pm} meses (${meses(ult.pay.pm)})`);
  out.push("", "Simulação sem vínculo com a distribuidora ou com a ANEEL.");
  if ($("consultor").value) out.push(`Consultor: ${$("consultor").value}`);
  return out.join("\n");
}
/* modo noite e dia: fica guardado neste navegador */
const CHAVE_TEMA = "solturi-tema";
const temaAtual = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
function aplicarTema(t) {
  if (t) document.documentElement.dataset.theme = t;
  const escuro = temaAtual() === "dark";
  $("btnTema").textContent = escuro ? "Modo dia" : "Modo noite";
  $("btnTema").setAttribute("aria-pressed", escuro);
  requestAnimationFrame(() => { desenharSimult(); desenharPay(); });
}
let temaSalvo = null; try { temaSalvo = localStorage.getItem(CHAVE_TEMA); } catch (e) {}
if (temaSalvo !== "dark" && temaSalvo !== "light") temaSalvo = null;
$("btnTema").addEventListener("click", () => {
  temaSalvo = temaAtual() === "dark" ? "light" : "dark";
  try { localStorage.setItem(CHAVE_TEMA, temaSalvo); } catch (e) {}
  aplicarTema(temaSalvo);
});
aplicarTema(temaSalvo);
// a escolha feita no botão vale mesmo se a janela do Claude trocar o tema depois
new MutationObserver(() => { if (temaSalvo && document.documentElement.dataset.theme !== temaSalvo) document.documentElement.dataset.theme = temaSalvo; else aplicarTema(); })
  .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
$("btnApres").addEventListener("click", () => {
  const on = document.body.classList.toggle("apres");
  $("btnApres").setAttribute("aria-pressed", on); $("btnApres").textContent = on ? "Sair da apresentação" : "Modo apresentação";
  $("apresCab").textContent = $("cliente").value ? `Proposta para ${$("cliente").value}` + ($("consultor").value ? ` · ${$("consultor").value}` : "") : "Sua conta de luz com energia solar";
  if (on && $("t-calculo").getAttribute("aria-selected") === "true") abrirAba("economia");
  window.scrollTo({ top: 0, behavior: "smooth" });
  requestAnimationFrame(() => { desenharSimult(); desenharPay(); });
});

/* ---------------- eventos ---------------- */
let pend = 0;
const agendar = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; calcular(); }); };
$("simult").addEventListener("input", () => { $("simultNum").value = $("simult").value; agendar(); });
// ao marcar beneficiária, sai do modo manual: ao desmarcar, o simultâneo volta a seguir o consumo de dia
$("beneficiaria").addEventListener("change", () => { if ($("beneficiaria").checked) $("simultManual").checked = false; });
$("simultNum").addEventListener("input", () => { $("simult").value = Math.min(100, Math.max(0, nb("simultNum"))); agendar(); });
$("batModelo").addEventListener("change", () => { const b = S.BATERIAS.find((x) => x.id === $("batModelo").value); $("batUtil").value = b.util; batQtd = Math.min(batQtd, b.max); agendar(); });
$("batMenos").addEventListener("click", () => { batQtd = Math.max(0, batQtd - 1); agendar(); });
$("batMais").addEventListener("click", () => { batQtd = Math.min(bateriaAtual().max, batQtd + 1); agendar(); });
$("batSug").addEventListener("click", () => { if (ultBat?.tb.sugestao) { batQtd = ultBat.tb.sugestao; agendar(); } });
for (const id of ["form", "formFin"]) { $(id).addEventListener("input", agendar); $(id).addEventListener("change", agendar); }
for (const id of ["batUtil", "batEfic", "batRel"]) { $(id).addEventListener("input", agendar); $(id).addEventListener("change", agendar); }
const ioHeroi = new IntersectionObserver(([en]) => $("barraFixa").classList.toggle("on", !en.isIntersecting && !!ult), { threshold: 0 });
ioHeroi.observe($("heroi"));

restaurar();
abrirAba(location.hash.slice(1) || "economia");
calcular();
window.SolturiApp = { dadosRelatorio, resumo };
}
