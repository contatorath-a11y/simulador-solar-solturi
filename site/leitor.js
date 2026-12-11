/* Leitura da fatura: texto do PDF (pdf.js), leitura local do layout da Celesc e, para os demais casos
   (outras distribuidoras, PDF escaneado, foto), leitura pelo Claude. Tudo volta no mesmo formato. */
(function (global) {
"use strict";
const MESES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const br = (s) => { if (s == null) return null; const v = parseFloat(String(s).replace(/\./g, "").replace(",", ".")); return Number.isFinite(v) ? v : null; };
const nums = (s) => (s.match(/-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:,\d+)?/g) || []).map(br);
const media = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

/** Texto do PDF linha a linha (itens agrupados pela altura e ordenados da esquerda para a direita). */
async function textoPdf(buf) {
  const pdfjs = global.pdfjsLib;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const linhas = [];
  for (let p = 1; p <= Math.min(doc.numPages, 4); p++) {
    const tc = await (await doc.getPage(p)).getTextContent(), rows = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4];
      let row = rows.find((r) => Math.abs(r.y - y) < 2.5);
      if (!row) rows.push((row = { y, it: [] }));
      row.it.push({ x, s: it.str });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) linhas.push(r.it.sort((a, b) => a.x - b.x).map((i) => i.s).join(" ").replace(/\s+/g, " ").trim());
  }
  return { texto: linhas.join("\n"), paginas: doc.numPages, doc };
}

/** Páginas do PDF como imagens PNG (para PDF escaneado). */
async function paginasPng(doc, max = 2) {
  const out = [];
  for (let p = 1; p <= Math.min(doc.numPages, max); p++) {
    const pg = await doc.getPage(p), vp = pg.getViewport({ scale: 2 });
    const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;
    await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
    out.push(await new Promise((ok) => cv.toBlob(ok, "image/png")));
  }
  return out;
}

const DIST_PISTAS = [["CELESC", /celesc/i], ["COPEL-DIS", /copel/i], ["COCEL", /cocel/i], ["ESS", /energisa/i], ["COOPERALIANÇA", /cooperalian/i],
  ["CERSUL", /cersul/i], ["CERBRANORTE", /cerbranorte/i], ["CERMOFUL", /cermoful/i], ["CERGRAL", /cergral/i], ["CERGAL", /cergal\b/i], ["CERGAPA", /cergapa/i],
  ["CEJAMA", /cejama/i], ["CEREJ", /cerej/i], ["CERPALO", /cerpalo/i], ["CERSAD DISTRIBUI", /cersad/i], ["CERTREL", /certrel/i], ["COOPERA", /\bcoopera\b/i],
  ["COOPERCOCAL", /coopercocal/i], ["COOPERMILA", /coopermila/i], ["COOPERZEM", /cooperzem/i], ["COORSEL", /coorsel/i], ["Ceraçá", /cera[çc][áa]/i],
  ["CODESAM", /codesam/i], ["CERAL ANITÁPOLIS", /anit[áa]polis/i], ["DCELT", /dcelt/i], ["EFLJC", /eflj|jo[ãa]o cesa/i], ["EFLUL", /eflul|urussanga/i]];

/** Leitura local: layout da fatura da Celesc (e de quem usa o mesmo formato). */
function lerTexto(t) {
  const f = { origem: "leitura local" };
  for (const [id, re] of DIST_PISTAS) if (re.test(t)) { f.distribuidora = id; break; }
  const mc = t.match(/^(RESIDENCIAL|COMERCIAL|INDUSTRIAL|RURAL|PODER P[ÚU]BLICO|SERVI[ÇC]O P[ÚU]BLICO|ILUMINA[ÇC][ÃA]O P[ÚU]BLICA)\s*-.*$/m);
  if (mc) {
    const c = mc[0];
    f.classificacao = c.trim();
    f.classe = /^RURAL/.test(c) ? "rural" : /^RESIDENCIAL/.test(c) ? "residencial" : /^INDUSTRIAL/.test(c) ? "industrial" : "comercial";
    f.ligacao = /MONOF/i.test(c) ? "mono" : /BIF/i.test(c) ? "bi" : /TRIF/i.test(c) ? "tri" : null;
    if (/optante/i.test(c)) f.modalidade = "optante";
    const hs = c.match(/horo\w*\s*sazonal\s*(verde|azul)/i); if (hs) f.modalidade = hs[1].toLowerCase();
    if (/irrig/i.test(t)) f.irrigante = true;
  }
  const mg = t.match(/Grupo\/Subgrupo Tens[ãa]o:\s*([AB])\s*\/\s*([AB]\d\w*)/i);
  if (mg) { f.grupo = mg[1].toUpperCase(); f.subgrupo = mg[2].toUpperCase(); }
  if (f.grupo === "B" && !f.modalidade) f.modalidade = "convencional";
  // unidade consumidora: número novo (REN 1.095) primeiro
  const uc = t.match(/passar[áa] a ser\s*([\d.\-]+\d)/i) || t.match(/\b(\d\.\d{3}\.\d{3}\.\d{3}-\d{2})\b/) || t.match(/Unidade Consumidora[^\n]*\n\S+\s+\S+\s+(\d{6,})/);
  if (uc) f.uc = uc[1];
  const pag = t.match(/Pagador:\s*([^\n]+)/);
  if (pag) f.nome = pag[1].replace(/CPF\/CNPJ.*$/i, "").trim();
  else { const n = t.match(/NOME:\s*([^\n]+)/); if (n) f.nome = n[1].trim(); }
  const end = t.match(/Endere[çc]o:\s*([^\n]+)/);
  const cep = t.match(/CEP:\s*([\d.\-]+)\s*Cidade:\s*(.+?)\s+(SC|PR)\b/i) || t.match(/CEP:\s*([\d.\-]+)\s*CIDADE:\s*(.+?)\s+(SC|PR)\b/i);
  if (end) f.endereco = end[1].replace(/\s+\d{8,}\s*$/, "").trim();
  if (cep) { f.cep = cep[1]; f.cidade = cep[2].trim(); f.uf = cep[3].toUpperCase(); }
  const ref = t.match(/\b(\d{2}\/\d{4})\s+\d{2}\/\d{2}\/\d{4}\s+R\$\s*([\d.]+,\d{2})/);
  if (ref) { f.referencia = ref[1]; f.total = br(ref[2]); }
  const cip = t.match(/COSIP Municipal\s+[\d.,]+\s+[\d.,]+\s+([\d.]*\d,\d{2})/i) || t.match(/(?:COSIP|CIP|Ilumina[çc][ãa]o P[úu]blica)[^\n\d]*([\d.]*\d,\d{2})\s*$/im);
  if (cip) f.cosip = br(cip[1]);
  // tarifa sem tributos: último valor com 6 casas da linha, antes de qualquer mês do histórico colado
  const tarifa = (re) => { const m = t.match(re); if (!m) return null; const seg = m[0].split(/\b[A-Z]{3}\/\d{2}\b/)[0]; const v = seg.match(/\d,\d{6}/g); return v ? br(v[v.length - 1]) : null; };
  f.tarifaTE = tarifa(/^\(\w\w\)\s*Consumo TE\s+KWH.*$/m);
  f.tarifaTUSD = tarifa(/^\(\w\w\)\s*Consumo TUSD?\s+KWH.*$/m);
  const pis = t.match(/^PIS\s+[\d.,]+\s+(\d+,\d+)\s+[\d.,]+\s*$/m), cof = t.match(/^COFINS\s+[\d.,]+\s+(\d+,\d+)\s+[\d.,]+\s*$/m);
  if (pis && cof) f.pisCofins = (br(pis[1]) + br(cof[1])) / 100;
  // Grupo A
  const fp = t.match(/Consumo Fora Ponta TE\s+KWH\s+([\d.]+,\d+)/i), p = t.match(/Consumo Ponta TE\s+KWH\s+([\d.]+,\d+)/i);
  if (fp) f.fp = br(fp[1]); if (p) f.p = br(p[1]);
  const dc = t.match(/\bDemanda\s+(\d[\d.]*)\s*KW\b/i); if (dc) f.demContr = br(dc[1]);
  const dm = t.match(/^\(\w\w\)\s*Demanda\s+KW\s+([\d.]+,\d+)/m); if (dm) f.demMed = br(dm[1]);
  // layout da Copel (Grupo A)
  const cfp = t.match(/ENERGIA EL[ÉE]TRICA TE F(?:ORA)?\.?\s*PONTA\s+kWh\s+([\d.]+(?:,\d+)?)/i), cp = t.match(/ENERGIA EL[ÉE]TRICA TE PONTA\s+kWh\s+([\d.]+(?:,\d+)?)/i);
  if (cfp && f.fp == null) f.fp = br(cfp[1]); if (cp && f.p == null) f.p = br(cp[1]);
  const cdc = t.match(/Demanda Todos os Per[íi]odos:\s*([\d.,]+)\s*kW/i) || t.match(/Demanda Fora Ponta:\s*([\d.,]+)\s*kW/i);
  if (cdc && !(f.demContr > 0)) f.demContr = br(cdc[1]) || null;
  const cdm = t.match(/DEMANDA USD\s+kW\s+([\d.,]+)/i); if (cdm && f.demMed == null) f.demMed = br(cdm[1]);
  const ccip = t.match(/CONT\.?\s*ILUMIN\w*\s+P[ÚU]BLICA\s+MUNIC\w*\s+([\d.]*\d,\d{2})/i); if (ccip && f.cosip == null) f.cosip = br(ccip[1]);
  const cpis = t.match(/^PIS\s+[\d.,]+\s+(\d+,\d+)\s*%/m), ccof = t.match(/^COFINS\s+[\d.,]+\s+(\d+,\d+)\s*%/m);
  if (cpis && ccof && f.pisCofins == null) f.pisCofins = (br(cpis[1]) + br(ccof[1])) / 100;
  if ((f.fp != null || f.p != null) && !f.grupo) { f.grupo = "A"; f.modalidade = f.modalidade || "verde"; }
  // histórico de consumo
  const hist = [];
  const linhaHist = (nome) => { const m = t.match(new RegExp("^" + nome + "\\s+(.+)$", "m")); if (!m) return null; const v = nums(m[1]); return v.length >= 4 ? { atual: v[2], hist: v.slice(3, 15) } : null; };
  const hFP = linhaHist("Consumo Fora Ponta"), hP = linhaHist("Consumo Ponta"), hT = linhaHist("Consumo Total");
  if (hFP) { f.fpMedia = media(hFP.hist.filter((x) => x > 0)); }
  if (hP) { f.pMedia = media(hP.hist.filter((x) => x > 0)); }
  if (hT) { const v = hT.hist.filter((x) => x > 0); f.consumoMedio = media(v); f.historico = v; }
  if (!hT && !hFP) {
    const rural = /CRV\s+CON/i.test(t);
    const re = rural ? /\b(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)\/(\d{2})\s+(\d[\d.]*)\s+(\d[\d.]*)\s+(\d[\d.]*)/g
                     : /\b(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)\/(\d{2})\s+(\d[\d.]*)\s+(\d{1,2})\b/g;
    for (const m of t.matchAll(re)) hist.push({ mes: m[1] + "/" + m[2], kwh: br(rural ? m[4] : m[3]), res: rural ? br(m[3]) : 0 });
    const atual = t.match(/Energia\s+[ÚU]nico\s+[\d.]+\s+[\d.]+\s+[\d.,]+\s+[\d.,]+\s+([\d.]+(?:,\d+)?)\s*$/m);
    const atualRes = t.match(/Energia\s+Reservado\s+[\d.]+\s+[\d.]+\s+[\d.,]+\s+[\d.,]+\s+([\d.]+(?:,\d+)?)\s*$/m);
    if (rural) {
      // CON = consumo total do mês, CRV = parte no horário reservado: o consumo "normal" é a diferença
      const meses = (atual ? [{ kwh: br(atual[1]), res: atualRes ? br(atualRes[1]) : 0 }] : []).concat(hist).filter((h) => h.kwh > 0).slice(0, 12);
      if (meses.length) { f.consumoMedio = media(meses.map((h) => h.kwh - h.res)); f.reservado = media(meses.map((h) => h.res)); f.historico = meses.map((h) => h.kwh - h.res); }
    } else {
      const v = (atual ? [br(atual[1])] : []).concat(hist.map((h) => h.kwh)).filter((x) => x > 0).slice(0, 12);
      if (v.length) { f.consumoMedio = media(v); f.historico = v; }
    }
  }
  f.temGeracao = /Injet|Inje[çc][ãa]o|Benef[íi]cio Tarif[áa]rio/i.test(t);
  if (f.temGeracao) f.perfil = /G2\b|GD2|GD II/i.test(t) ? "gd2" : null;
  return f;
}

/** Quantos campos importantes a leitura achou (para decidir se vale pedir ao Claude). */
function cobertura(f) {
  const chaves = f.grupo === "A" && f.modalidade !== "optante" ? ["nome", "uc", "classe", "fp", "p", "demContr", "cosip"] : ["nome", "uc", "classe", "ligacao", "consumoMedio", "cosip"];
  return chaves.filter((k) => f[k] != null && f[k] !== "").length / chaves.length;
}

const FORMATO = `{
 "distribuidora": "nome da distribuidora ou cooperativa (ex.: Celesc, Copel, Cocel, Energisa, Cooperaliança)",
 "nome": "titular da conta", "endereco": "rua, número e bairro", "cidade": "cidade", "uf": "SC ou PR",
 "uc": "número da unidade consumidora (use o número novo, se houver)",
 "grupo": "A ou B", "subgrupo": "B1, B2, B3, A4...", "modalidade": "convencional, optante, verde ou azul",
 "classe": "residencial, comercial, industrial ou rural", "ligacao": "mono, bi ou tri",
 "consumoMedio": "média mensal de consumo em kWh dos meses do histórico com consumo (Grupo B ou optante)",
 "fp": "consumo fora de ponta do mês em kWh (Grupo A)", "p": "consumo de ponta do mês em kWh (Grupo A)",
 "fpMedia": "média do histórico fora de ponta em kWh (Grupo A)", "pMedia": "média do histórico de ponta em kWh (Grupo A)",
 "demContr": "demanda contratada em kW", "demMed": "demanda medida ou faturada em kW",
 "cosip": "valor em R$ da iluminação pública (COSIP/CIP)", "tarifaTE": "tarifa TE sem tributos em R$/kWh", "tarifaTUSD": "tarifa TUSD sem tributos em R$/kWh",
 "pisCofins": "soma das alíquotas de PIS e Cofins como fração (ex.: 0.0321)",
 "temGeracao": "true se a conta mostra energia injetada ou créditos", "irrigante": "true se tem consumo em horário reservado de irrigação",
 "reservado": "média do consumo no horário reservado em kWh", "referencia": "mês/ano da conta", "total": "total a pagar em R$"
}`;
function promptClaude(texto) {
  return "Você lê faturas de energia elétrica do Brasil. Extraia os dados da fatura abaixo" + (texto ? "" : " (imagens anexas)") +
    ". Responda só com um objeto JSON neste formato, com números como número (ponto decimal, sem R$), null quando a informação não estiver na fatura, e nada além do JSON. Não invente valores. Não inclua CPF ou CNPJ.\n\n" +
    FORMATO + (texto ? "\n\nTexto da fatura:\n" + texto.slice(0, 30000) : "");
}
const DIST_NOMES = DIST_PISTAS;
function normalizar(j) {
  if (!j || typeof j !== "object") return {};
  const f = { origem: "leitura pelo Claude" };
  const txt = (v) => (v == null ? null : String(v).trim() || null);
  const n = (v) => (v == null || v === "" ? null : typeof v === "number" ? v : br(String(v).replace(/[^\d.,-]/g, "")));
  const d = txt(j.distribuidora);
  if (d) for (const [id, re] of DIST_NOMES) if (re.test(d)) { f.distribuidora = id; break; }
  f.distribuidoraTexto = d;
  for (const k of ["nome", "endereco", "cidade", "uc", "referencia"]) f[k] = txt(j[k]);
  f.uf = /^(SC|PR)$/i.test(j.uf || "") ? j.uf.toUpperCase() : null;
  f.grupo = /^[AB]$/i.test(j.grupo || "") ? j.grupo.toUpperCase() : null;
  f.subgrupo = txt(j.subgrupo);
  f.modalidade = ["convencional", "optante", "verde", "azul"].includes(String(j.modalidade || "").toLowerCase()) ? String(j.modalidade).toLowerCase() : null;
  f.classe = ["residencial", "comercial", "industrial", "rural"].includes(String(j.classe || "").toLowerCase()) ? String(j.classe).toLowerCase() : null;
  f.ligacao = ["mono", "bi", "tri"].includes(String(j.ligacao || "").toLowerCase()) ? String(j.ligacao).toLowerCase() : null;
  for (const k of ["consumoMedio", "fp", "p", "fpMedia", "pMedia", "demContr", "demMed", "cosip", "tarifaTE", "tarifaTUSD", "pisCofins", "reservado", "total"]) f[k] = n(j[k]);
  if (f.pisCofins > 0.5) f.pisCofins /= 100;
  f.temGeracao = j.temGeracao === true; f.irrigante = j.irrigante === true;
  return f;
}

global.Leitor = { textoPdf, paginasPng, lerTexto, cobertura, promptClaude, normalizar, MESES };
})(typeof window !== "undefined" ? window : globalThis);
