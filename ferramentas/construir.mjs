// Gera os arquivos do site a partir das fontes. Rode na raiz do repositório: npm run build
//   motor/            -> site/motor.js      (motor empacotado para o navegador, window.Motor)
//   fonte/simulador.src.js + fonte/tarifas_aneel.json -> site/simulador.js
//   fonte/leitor.src.js -> site/leitor.js
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const aqui = fileURLToPath(new URL(".", import.meta.url));
execFileSync(process.execPath, [aqui + "empacotar-motor.mjs", "motor", "site/motor.js"], { stdio: "inherit" });

const tarifas = JSON.stringify(JSON.parse(readFileSync("fonte/tarifas_aneel.json", "utf8")));
const src = readFileSync("fonte/simulador.src.js", "utf8");
if (!src.includes("__TARIFAS__")) throw new Error("fonte/simulador.src.js sem o marcador __TARIFAS__");
writeFileSync("site/simulador.js", src.replace("__TARIFAS__", () => tarifas));
copyFileSync("fonte/leitor.src.js", "site/leitor.js");

// carimba a versão (data e hora de Brasília) no topo da página e nos scripts:
// o ?v= novo obriga o navegador de quem já abriu o simulador a baixar os arquivos atualizados
const p = Object.fromEntries(new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
  .formatToParts(new Date()).map((x) => [x.type, x.value]));
const v = `${p.year}${p.month}${p.day}${p.hour}${p.minute}`;
let html = readFileSync("site/index.html", "utf8");
html = html.replace(/src="(motor|simulador|leitor|relatorio|app)\.js(?:\?v=\d+)?"/g, (_, n) => `src="${n}.js?v=${v}"`)
  .replace(/<p class="versao" id="versao">[^<]*<\/p>/, `<p class="versao" id="versao">versão ${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}</p>`);
writeFileSync("site/index.html", html);
console.log(`site/motor.js, site/simulador.js e site/leitor.js atualizados; versão ${v}.`);
