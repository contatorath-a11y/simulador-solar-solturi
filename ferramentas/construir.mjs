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
console.log("site/motor.js, site/simulador.js e site/leitor.js atualizados.");
