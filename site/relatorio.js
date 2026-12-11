/* Relatório em PDF com o timbre da Solturi (jsPDF). */
(function (global) {
"use strict";
const AZUL = [20, 80, 168], NAVY = [16, 34, 61], LAR = [217, 106, 24], CINZA = [86, 104, 132], CLARO = [238, 243, 251], LINHA = [216, 225, 238];
const brl = (v) => (Math.abs(v) < 0.005 ? 0 : v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (v, d = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

async function logoDataUrl(src) {
  try {
    const b = await fetch(src).then((r) => r.blob());
    return await new Promise((ok, err) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = err; fr.readAsDataURL(b); });
  } catch (e) { return null; }
}

/** d = { cliente, consultor, data, linhasDados, resultado, itens, premissas, retorno?, bateria? } */
async function gerar(d) {
  const { jsPDF } = global.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297, mx = 16;
  const logo = await logoDataUrl("img/logo-branca.png");
  let y = 0;
  const cabecalho = () => {
    doc.setFillColor(...AZUL); doc.rect(0, 0, W, 30, "F");
    doc.setFillColor(...LAR); doc.rect(0, 30, W, 1.4, "F");
    if (logo) doc.addImage(logo, "PNG", mx, 8, 46, 14.5);
    doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(15);
    doc.text("Simulação de economia com energia solar", W - mx, 14, { align: "right" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
    doc.text(`Emitida em ${d.data}${d.consultor ? " por " + d.consultor : ""}`, W - mx, 21, { align: "right" });
    y = 40;
  };
  const rodape = (p, n) => {
    doc.setDrawColor(...LINHA); doc.line(mx, H - 16, W - mx, H - 16);
    doc.setTextColor(...CINZA); doc.setFontSize(7.5); doc.setFont("helvetica", "normal");
    doc.text("Solturi Energia Solar | WEG. Simulação sem vínculo com a distribuidora ou com a ANEEL; não é fatura.", mx, H - 11);
    doc.text(`Página ${p} de ${n}`, W - mx, H - 11, { align: "right" });
  };
  const precisa = (h) => { if (y + h > H - 22) { doc.addPage(); cabecalho(); } };
  const titulo = (t) => { precisa(14); doc.setTextColor(...NAVY); doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.text(t, mx, y); y += 6.5; };
  const par = (rot, val, x, w) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...CINZA); doc.text(rot, x, y);
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...NAVY);
    const l = doc.splitTextToSize(String(val || "-"), w); doc.text(l, x, y + 4.6); return 5 + l.length * 4.4;
  };

  cabecalho();
  // cliente
  titulo("Cliente");
  const colW = (W - 2 * mx - 8) / 2;
  for (let i = 0; i < d.cliente.length; i += 2) {
    precisa(12);
    const h1 = par(d.cliente[i][0], d.cliente[i][1], mx, colW), h2 = d.cliente[i + 1] ? par(d.cliente[i + 1][0], d.cliente[i + 1][1], mx + colW + 8, colW) : 0;
    y += Math.max(h1, h2) + 1.5;
  }
  y += 3;
  // resultado principal
  precisa(46);
  const R = d.resultado;
  doc.setFillColor(...CLARO); doc.roundedRect(mx, y, W - 2 * mx, 40, 3, 3, "F");
  doc.setTextColor(...LAR); doc.setFont("helvetica", "bold"); doc.setFontSize(38);
  doc.text(`${num(R.pct * 100)}%`, mx + 8, y + 20);
  doc.setFontSize(10.5); doc.setTextColor(...NAVY); doc.text("de economia na conta de luz", mx + 8, y + 28);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...CINZA);
  doc.text(R.ref, mx + 8, y + 34);
  const cx = mx + 82;
  const linhaHero = (rot, val, yy, cor, tam) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...CINZA); doc.text(rot, cx, yy);
    doc.setFont("helvetica", "bold"); doc.setFontSize(tam); doc.setTextColor(...cor); doc.text(val, W - mx - 6, yy, { align: "right" });
  };
  linhaHero("Conta sem energia solar", `${brl(R.sem)} / mês`, y + 10, NAVY, 13);
  linhaHero("Conta com energia solar", `${brl(R.com)} / mês`, y + 19, AZUL, 13);
  doc.setDrawColor(...LINHA); doc.line(cx, y + 23, W - mx - 6, y + 23);
  linhaHero("Economia", `${brl(R.sem - R.com)} / mês`, y + 29.5, LAR, 13);
  linhaHero("", `${brl((R.sem - R.com) * 12)} por ano`, y + 35.5, CINZA, 9.5);
  y += 49;
  // itens da conta
  titulo("Como fica a conta com energia solar");
  doc.setFontSize(9.5);
  for (const [nome, valor, nota] of d.itens) {
    precisa(7);
    doc.setFont("helvetica", "normal"); doc.setTextColor(...NAVY); doc.text(nome + (nota ? ` (${nota})` : ""), mx, y);
    doc.text(brl(valor), W - mx, y, { align: "right" });
    doc.setDrawColor(...LINHA); doc.line(mx, y + 2, W - mx, y + 2); y += 6.4;
  }
  precisa(14);
  doc.setFont("helvetica", "bold"); doc.setTextColor(...AZUL); doc.text("Total com energia solar", mx, y); doc.text(brl(R.com), W - mx, y, { align: "right" }); y += 6.4;
  doc.setTextColor(...CINZA); doc.text("Conta sem energia solar", mx, y); doc.text(brl(R.sem), W - mx, y, { align: "right" }); y += 9;
  // bandeiras tarifárias: diferencial de quem tem solar
  if (d.bandeiras && d.bandeiras.length) {
    titulo("Bandeiras tarifárias: quanto a conta sobe");
    precisa(8);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...CINZA);
    doc.text("Bandeira", mx, y); doc.text("Sem energia solar", mx + 92, y, { align: "right" }); doc.text("Com energia solar", mx + 138, y, { align: "right" }); doc.text("Fica no bolso", W - mx, y, { align: "right" });
    y += 5;
    doc.setFontSize(9.5);
    for (const [nome, sem, com] of d.bandeiras) {
      precisa(7);
      doc.setFont("helvetica", "normal"); doc.setTextColor(...NAVY); doc.text(nome, mx, y);
      doc.text(`+ ${brl(sem)}/mês`, mx + 92, y, { align: "right" }); doc.text(`+ ${brl(com)}/mês`, mx + 138, y, { align: "right" });
      doc.setFont("helvetica", "bold"); doc.setTextColor(47, 158, 107); doc.text(`${brl(sem - com)}/mês`, W - mx, y, { align: "right" });
      doc.setDrawColor(...LINHA); doc.line(mx, y + 2, W - mx, y + 2); y += 6.4;
    }
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...CINZA);
    const l = doc.splitTextToSize("A energia usada na hora do sol e a compensada pelos créditos não pagam bandeira; só a parte que paga tarifa cheia paga.", W - 2 * mx);
    precisa(l.length * 3.6 + 4); doc.text(l, mx, y + 1); y += l.length * 3.6 + 6;
  }
  // dados da simulação
  titulo("Dados usados na simulação");
  for (let i = 0; i < d.linhasDados.length; i += 2) {
    precisa(12);
    const h1 = par(d.linhasDados[i][0], d.linhasDados[i][1], mx, colW), h2 = d.linhasDados[i + 1] ? par(d.linhasDados[i + 1][0], d.linhasDados[i + 1][1], mx + colW + 8, colW) : 0;
    y += Math.max(h1, h2) + 1.5;
  }
  y += 2;
  if (d.retorno) {
    titulo("Investimento e retorno");
    for (let i = 0; i < d.retorno.length; i += 2) {
      precisa(12);
      const h1 = par(d.retorno[i][0], d.retorno[i][1], mx, colW), h2 = d.retorno[i + 1] ? par(d.retorno[i + 1][0], d.retorno[i + 1][1], mx + colW + 8, colW) : 0;
      y += Math.max(h1, h2) + 1.5;
    }
    y += 2;
  }
  if (d.bateria) {
    titulo("Armazenamento com baterias WEG");
    for (let i = 0; i < d.bateria.length; i += 2) {
      precisa(12);
      const h1 = par(d.bateria[i][0], d.bateria[i][1], mx, colW), h2 = d.bateria[i + 1] ? par(d.bateria[i + 1][0], d.bateria[i + 1][1], mx + colW + 8, colW) : 0;
      y += Math.max(h1, h2) + 1.5;
    }
    y += 2;
  }
  titulo("Premissas");
  doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...CINZA);
  for (const p of d.premissas) {
    const l = doc.splitTextToSize("- " + p, W - 2 * mx);
    precisa(l.length * 3.6 + 1); doc.text(l, mx, y); y += l.length * 3.6 + 0.8;
  }
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) { doc.setPage(p); rodape(p, n); }
  return doc.output("blob");
}
global.Relatorio = { gerar };
})(typeof window !== "undefined" ? window : globalThis);
