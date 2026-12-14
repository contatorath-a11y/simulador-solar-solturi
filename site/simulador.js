/* Simulador Solturi: camada sobre o motor (window.Motor).
   - tarifas oficiais da ANEEL (componentes tarifárias 2026) de 27 distribuidoras de SC e PR
   - ICMS por estado e classe (faturas reais da Celesc), geração informada, Grupo A verde,
     baterias WEG, payback mês a mês e financiamento. */
(function (global) {
"use strict";
const M = global.Motor;
const TAR = {"CELESC":{"ini":"2026-08-22","fim":"2027-08-21","reh":"3.602","B1":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.132790301,"TE_SCEE":0.04043},"B2":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.132790301,"TE_SCEE":0.04043},"B3":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.132790301,"TE_SCEE":0.04043},"A4":{"TE_FP":0.32908,"TUSD_FP":0.17119,"FIOB_FP":0,"TE_P":0.52711,"TUSD_P":1.18924,"FIOB_P":0.649752237,"DEM":20.27,"FIOB_DEM":8.858284786,"TE_SCEE_FP":0.04031,"TE_SCEE_P":0.04031}},"CEJAMA":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.762","B1":{"TE":0.21145,"TUSD":0.5587,"FIOB":0.262009787,"TE_SCEE":0.02127},"B2":{"TE":0.21145,"TUSD":0.5587,"FIOB":0.262009787,"TE_SCEE":0.02127},"B3":{"TE":0.21145,"TUSD":0.5587,"FIOB":0.262009787,"TE_SCEE":0.02127},"A4":{"TE_FP":0.21145,"TUSD_FP":0.12722,"FIOB_FP":0,"TE_P":0.21145,"TUSD_P":2.34395,"FIOB_P":1.282465075,"DEM":36.98,"FIOB_DEM":14.59497842,"TE_SCEE_FP":0.02127,"TE_SCEE_P":0.02127}},"CERAL ANITÁPOLIS":{"ini":"2026-11-30","fim":"2027-11-29","reh":"4.509","B1":{"TE":0.21434,"TUSD":0.67922,"FIOB":0.232049553,"TE_SCEE":-0.00037},"B2":{"TE":0.21434,"TUSD":0.67922,"FIOB":0.232049553,"TE_SCEE":-0.00037},"B3":{"TE":0.21434,"TUSD":0.67922,"FIOB":0.232049553,"TE_SCEE":-0.00037},"A4":{"TE_FP":0.21434,"TUSD_FP":0.17603,"FIOB_FP":0,"TE_P":0.21434,"TUSD_P":2.59736,"FIOB_P":1.135818761,"DEM":43.67,"FIOB_DEM":12.926100274,"TE_SCEE_FP":-0.00037,"TE_SCEE_P":-0.00037}},"CERBRANORTE":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.764","B1":{"TE":0.2198,"TUSD":0.43178,"FIOB":0.169714446,"TE_SCEE":0.03136},"B2":{"TE":0.2198,"TUSD":0.43178,"FIOB":0.169714446,"TE_SCEE":0.03136},"B3":{"TE":0.2198,"TUSD":0.43178,"FIOB":0.169714446,"TE_SCEE":0.03136},"A4":{"TE_FP":0.2198,"TUSD_FP":0.14131,"FIOB_FP":0,"TE_P":0.2198,"TUSD_P":1.46242,"FIOB_P":0.830705592,"DEM":21.18,"FIOB_DEM":9.453769076,"TE_SCEE_FP":0.03136,"TE_SCEE_P":0.03136}},"CEREJ":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.765","B1":{"TE":0.29664,"TUSD":0.76292,"FIOB":0.306471592,"TE_SCEE":-0.00063},"B2":{"TE":0.29664,"TUSD":0.76292,"FIOB":0.306471592,"TE_SCEE":-0.00063},"B3":{"TE":0.29664,"TUSD":0.76292,"FIOB":0.306471592,"TE_SCEE":-0.00063},"A4":{"TE_FP":0.29664,"TUSD_FP":0.16792,"FIOB_FP":0,"TE_P":0.29664,"TUSD_P":3.32637,"FIOB_P":1.771021844,"DEM":43.89,"FIOB_DEM":20.577231215,"TE_SCEE_FP":-0.00063,"TE_SCEE_P":-0.00063}},"CERGAL":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.767","B1":{"TE":0.25937,"TUSD":0.60643,"FIOB":0.35161005,"TE_SCEE":0.0303},"B2":{"TE":0.25937,"TUSD":0.60643,"FIOB":0.35161005,"TE_SCEE":0.0303},"B3":{"TE":0.25937,"TUSD":0.60643,"FIOB":0.35161005,"TE_SCEE":0.0303},"A4":{"TE_FP":0.25937,"TUSD_FP":0.13127,"FIOB_FP":0,"TE_P":0.25937,"TUSD_P":2.4472,"FIOB_P":1.721033883,"DEM":33.82,"FIOB_DEM":19.585976261,"TE_SCEE_FP":0.0303,"TE_SCEE_P":0.0303}},"CERGAPA":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.768","B1":{"TE":0.25304,"TUSD":0.29207,"FIOB":0,"TE_SCEE":0.02808},"B2":{"TE":0.25304,"TUSD":0.29207,"FIOB":0,"TE_SCEE":0.02808},"B3":{"TE":0.25304,"TUSD":0.29207,"FIOB":0,"TE_SCEE":0.02808},"A4":{"TE_FP":0.25304,"TUSD_FP":0.14548,"FIOB_FP":0,"TE_P":0.25304,"TUSD_P":0.77848,"FIOB_P":0,"DEM":15.16,"FIOB_DEM":0,"TE_SCEE_FP":0.02808,"TE_SCEE_P":0.02808}},"CERGRAL":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.769","B1":{"TE":0.23506,"TUSD":0.25523,"FIOB":0.000285448,"TE_SCEE":0.03019},"B2":{"TE":0.23506,"TUSD":0.25523,"FIOB":0.000285448,"TE_SCEE":0.03019},"B3":{"TE":0.23506,"TUSD":0.25523,"FIOB":0.000285448,"TE_SCEE":0.03019},"A4":{"TE_FP":0.23506,"TUSD_FP":0.14184,"FIOB_FP":0,"TE_P":0.23506,"TUSD_P":0.60095,"FIOB_P":0.001397189,"DEM":10.68,"FIOB_DEM":0.015900589,"TE_SCEE_FP":0.03019,"TE_SCEE_P":0.03019}},"CERMOFUL":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.778","B1":{"TE":0.30403,"TUSD":0.61388,"FIOB":0.338976847,"TE_SCEE":0.0254},"B2":{"TE":0.30403,"TUSD":0.61388,"FIOB":0.338976847,"TE_SCEE":0.0254},"B3":{"TE":0.30403,"TUSD":0.61388,"FIOB":0.338976847,"TE_SCEE":0.0254},"A4":{"TE_FP":0.30403,"TUSD_FP":0.13534,"FIOB_FP":0,"TE_P":0.30403,"TUSD_P":2.51444,"FIOB_P":1.745933847,"DEM":43.94,"FIOB_DEM":23.802792232,"TE_SCEE_FP":0.0254,"TE_SCEE_P":0.0254}},"CERPALO":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.771","B1":{"TE":0.32119,"TUSD":0.69852,"FIOB":0.398262371,"TE_SCEE":0.00354},"B2":{"TE":0.32119,"TUSD":0.69852,"FIOB":0.398262371,"TE_SCEE":0.00354},"B3":{"TE":0.32119,"TUSD":0.69852,"FIOB":0.398262371,"TE_SCEE":0.00354},"A4":{"TE_FP":0.32119,"TUSD_FP":0.13352,"FIOB_FP":0,"TE_P":0.32119,"TUSD_P":3.33119,"FIOB_P":2.301457114,"DEM":41.8,"FIOB_DEM":26.740343149,"TE_SCEE_FP":0.00354,"TE_SCEE_P":0.00354}},"CERSAD DISTRIBUI":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.772","B1":{"TE":0.13946,"TUSD":0.26556,"FIOB":0,"TE_SCEE":0.02853},"B2":{"TE":0.13946,"TUSD":0.26556,"FIOB":0,"TE_SCEE":0.02853},"B3":{"TE":0.13946,"TUSD":0.26556,"FIOB":0,"TE_SCEE":0.02853},"A4":{"TE_FP":0.13946,"TUSD_FP":0.11705,"FIOB_FP":0,"TE_P":0.13946,"TUSD_P":0.89593,"FIOB_P":0,"DEM":24.78,"FIOB_DEM":0,"TE_SCEE_FP":0.02853,"TE_SCEE_P":0.02853}},"CERSUL":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.773","B1":{"TE":0.31999,"TUSD":0.3906,"FIOB":0.158905524,"TE_SCEE":0.03478},"B2":{"TE":0.31999,"TUSD":0.3906,"FIOB":0.158905524,"TE_SCEE":0.03478},"B3":{"TE":0.31999,"TUSD":0.3906,"FIOB":0.158905524,"TE_SCEE":0.03478},"A4":{"TE_FP":0.31999,"TUSD_FP":0.13707,"FIOB_FP":0,"TE_P":0.31999,"TUSD_P":1.20967,"FIOB_P":0.777798637,"DEM":20.27,"FIOB_DEM":8.851715816,"TE_SCEE_FP":0.03478,"TE_SCEE_P":0.03478}},"CERTREL":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.774","B1":{"TE":0.21719,"TUSD":1.00701,"FIOB":0.611834907,"TE_SCEE":-0.00145},"B2":{"TE":0.21719,"TUSD":1.00701,"FIOB":0.611834907,"TE_SCEE":-0.00145},"B3":{"TE":0.21719,"TUSD":1.00701,"FIOB":0.611834907,"TE_SCEE":-0.00145},"A4":{"TE_FP":0.21719,"TUSD_FP":0.17105,"FIOB_FP":0,"TE_P":0.21719,"TUSD_P":4.30203,"FIOB_P":2.994761903,"DEM":61.29,"FIOB_DEM":34.081667521,"TE_SCEE_FP":-0.00145,"TE_SCEE_P":-0.00145}},"COOPERA":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.775","B1":{"TE":0.16433,"TUSD":0.55827,"FIOB":0.350431229,"TE_SCEE":-0.00055},"B2":{"TE":0.16433,"TUSD":0.55827,"FIOB":0.350431229,"TE_SCEE":-0.00055},"B3":{"TE":0.16433,"TUSD":0.55827,"FIOB":0.350431229,"TE_SCEE":-0.00055},"A4":{"TE_FP":0.16433,"TUSD_FP":0.1286,"FIOB_FP":0,"TE_P":0.16433,"TUSD_P":2.08842,"FIOB_P":1.715264103,"DEM":29.31,"FIOB_DEM":19.520471305,"TE_SCEE_FP":-0.00055,"TE_SCEE_P":-0.00055}},"COOPERALIANÇA":{"ini":"2026-08-29","fim":"2027-08-28","reh":"3.398","B1":{"TE":0.25829,"TUSD":0.49944,"FIOB":0.186965574,"TE_SCEE":0.03352},"B2":{"TE":0.25829,"TUSD":0.49944,"FIOB":0.186965574,"TE_SCEE":0.03352},"B3":{"TE":0.25829,"TUSD":0.49944,"FIOB":0.186965574,"TE_SCEE":0.03352},"A4":{"TE_FP":0.24665,"TUSD_FP":0.17119,"FIOB_FP":0,"TE_P":0.38797,"TUSD_P":1.18924,"FIOB_P":0.648058885,"DEM":20.27,"FIOB_DEM":10.331512603,"TE_SCEE_FP":0.03365,"TE_SCEE_P":0.03365}},"COOPERCOCAL":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.781","B1":{"TE":0.32933,"TUSD":0.46694,"FIOB":0.264482831,"TE_SCEE":0.0307},"B2":{"TE":0.32933,"TUSD":0.46694,"FIOB":0.264482831,"TE_SCEE":0.0307},"B3":{"TE":0.32933,"TUSD":0.46694,"FIOB":0.264482831,"TE_SCEE":0.0307},"A4":{"TE_FP":0.32933,"TUSD_FP":0.12514,"FIOB_FP":0,"TE_P":0.32933,"TUSD_P":1.78589,"FIOB_P":1.362245033,"DEM":28.07,"FIOB_DEM":18.571858005,"TE_SCEE_FP":0.0307,"TE_SCEE_P":0.0307}},"COOPERMILA":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.776","B1":{"TE":0.23114,"TUSD":0.49649,"FIOB":0.136672224,"TE_SCEE":0.0359},"B2":{"TE":0.23114,"TUSD":0.49649,"FIOB":0.136672224,"TE_SCEE":0.0359},"B3":{"TE":0.23114,"TUSD":0.49649,"FIOB":0.136672224,"TE_SCEE":0.0359},"A4":{"TE_FP":0.23114,"TUSD_FP":0.16411,"FIOB_FP":0,"TE_P":0.23114,"TUSD_P":2.0601,"FIOB_P":0.789794105,"DEM":27.76,"FIOB_DEM":9.17663777,"TE_SCEE_FP":0.0359,"TE_SCEE_P":0.0359}},"COOPERZEM":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.782","B1":{"TE":0.20964,"TUSD":0.2744,"FIOB":0.059610846,"TE_SCEE":0.02829},"B2":{"TE":0.20964,"TUSD":0.2744,"FIOB":0.059610846,"TE_SCEE":0.02829},"B3":{"TE":0.20964,"TUSD":0.2744,"FIOB":0.059610846,"TE_SCEE":0.02829},"A4":{"TE_FP":0.20964,"TUSD_FP":0.13131,"FIOB_FP":0,"TE_P":0.20964,"TUSD_P":0.70949,"FIOB_P":0.307031572,"DEM":12.81,"FIOB_DEM":4.185845143,"TE_SCEE_FP":0.02829,"TE_SCEE_P":0.02829}},"COORSEL":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.777","B1":{"TE":0.21196,"TUSD":0.37778,"FIOB":0.077494169,"TE_SCEE":0.03286},"B2":{"TE":0.21196,"TUSD":0.37778,"FIOB":0.077494169,"TE_SCEE":0.03286},"B3":{"TE":0.21196,"TUSD":0.37778,"FIOB":0.077494169,"TE_SCEE":0.03286},"A4":{"TE_FP":0.21196,"TUSD_FP":0.13283,"FIOB_FP":0,"TE_P":0.21196,"TUSD_P":1.37023,"FIOB_P":0.379312629,"DEM":24.84,"FIOB_DEM":4.316729335,"TE_SCEE_FP":0.03286,"TE_SCEE_P":0.03286}},"Ceraçá":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.763","B1":{"TE":0.28684,"TUSD":0.47505,"FIOB":0.122485088,"TE_SCEE":0.0176},"B2":{"TE":0.28684,"TUSD":0.47505,"FIOB":0.122485088,"TE_SCEE":0.0176},"B3":{"TE":0.28684,"TUSD":0.47505,"FIOB":0.122485088,"TE_SCEE":0.0176},"A4":{"TE_FP":0.28684,"TUSD_FP":0.14995,"FIOB_FP":0,"TE_P":0.28684,"TUSD_P":1.79564,"FIOB_P":0.707810499,"DEM":23.98,"FIOB_DEM":8.223982823,"TE_SCEE_FP":0.0176,"TE_SCEE_P":0.0176}},"CODESAM":{"ini":"2026-09-30","fim":"2027-09-29","reh":"3.780","B1":{"TE":0.2785,"TUSD":0.38768,"FIOB":0.168317526,"TE_SCEE":0.03182},"B2":{"TE":0.2785,"TUSD":0.38768,"FIOB":0.168317526,"TE_SCEE":0.03182},"B3":{"TE":0.2785,"TUSD":0.38768,"FIOB":0.168317526,"TE_SCEE":0.03182},"A4":{"TE_FP":0.2785,"TUSD_FP":0.12208,"FIOB_FP":0,"TE_P":0.2785,"TUSD_P":1.43783,"FIOB_P":0.866936101,"DEM":26.1,"FIOB_DEM":11.819176267,"TE_SCEE_FP":0.03182,"TE_SCEE_P":0.03182}},"DCELT":{"ini":"2026-08-29","fim":"2027-08-28","reh":"3.380","B1":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.142511762,"TE_SCEE":0.04043},"B2":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.142511762,"TE_SCEE":0.04043},"B3":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.142511762,"TE_SCEE":0.04043},"A4":{"TE_FP":0.30437,"TUSD_FP":0.14669,"FIOB_FP":0,"TE_P":0.49252,"TUSD_P":1.41348,"FIOB_P":0.346420006,"DEM":20.35,"FIOB_DEM":7.009685513,"TE_SCEE_FP":0.02987,"TE_SCEE_P":0.02987}},"EFLJC":{"ini":"2026-08-29","fim":"2027-08-28","reh":"3.392","B1":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.280538558,"TE_SCEE":0.04043},"B2":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.280538558,"TE_SCEE":0.04043},"B3":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.280538558,"TE_SCEE":0.04043},"A4":{"TE_FP":0.3193,"TUSD_FP":0.17119,"FIOB_FP":0,"TE_P":0.54619,"TUSD_P":1.18924,"FIOB_P":0.438763184,"DEM":20.27,"FIOB_DEM":6.463500655,"TE_SCEE_FP":0.00417,"TE_SCEE_P":0.00417}},"EFLUL":{"ini":"2026-08-29","fim":"2027-08-28","reh":"3.395","B1":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.197768441,"TE_SCEE":0.04043},"B2":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.197768441,"TE_SCEE":0.04043},"B3":{"TE":0.34571,"TUSD":0.41404,"FIOB":0.197768441,"TE_SCEE":0.04043},"A4":{"TE_FP":0.24638,"TUSD_FP":0.17119,"FIOB_FP":0,"TE_P":0.38911,"TUSD_P":1.18924,"FIOB_P":0.356006557,"DEM":20.27,"FIOB_DEM":13.108750365,"TE_SCEE_FP":0.03123,"TE_SCEE_P":0.03123}},"COPEL-DIS":{"ini":"2026-06-24","fim":"2027-06-23","reh":"3.592","B1":{"TE":0.31085,"TUSD":0.45717,"FIOB":0.2145356,"TE_SCEE":0.0302},"B2":{"TE":0.31085,"TUSD":0.45717,"FIOB":0.2145356,"TE_SCEE":0.0302},"B3":{"TE":0.31085,"TUSD":0.45717,"FIOB":0.2145356,"TE_SCEE":0.0302},"A4":{"TE_FP":0.29575,"TUSD_FP":0.14659,"FIOB_FP":0,"TE_P":0.47555,"TUSD_P":1.46339,"FIOB_P":1.018535062,"DEM":25.33,"FIOB_DEM":16.079775956,"TE_SCEE_FP":0.03009,"TE_SCEE_P":0.03009}},"COCEL":{"ini":"2026-06-29","fim":"2027-06-28","reh":"3.595","B1":{"TE":0.29303,"TUSD":0.44134,"FIOB":0.153571441,"TE_SCEE":0.03221},"B2":{"TE":0.29303,"TUSD":0.44134,"FIOB":0.153571441,"TE_SCEE":0.03221},"B3":{"TE":0.29303,"TUSD":0.44134,"FIOB":0.153571441,"TE_SCEE":0.03221},"A4":{"TE_FP":0.27903,"TUSD_FP":0.12436,"FIOB_FP":0,"TE_P":0.44749,"TUSD_P":1.39731,"FIOB_P":0.422332002,"DEM":16.82,"FIOB_DEM":5.446109187,"TE_SCEE_FP":0.03224,"TE_SCEE_P":0.03224}},"ESS":{"ini":"2026-07-12","fim":"2027-07-11","reh":"3.599","B1":{"TE":0.32156,"TUSD":0.49268,"FIOB":0.200814806,"TE_SCEE":0.03124},"B2":{"TE":0.32156,"TUSD":0.49268,"FIOB":0.200814806,"TE_SCEE":0.03124},"B3":{"TE":0.32156,"TUSD":0.49268,"FIOB":0.200814806,"TE_SCEE":0.03124},"A4":{"TE_FP":0.3058,"TUSD_FP":0.14535,"FIOB_FP":0,"TE_P":0.49245,"TUSD_P":1.38143,"FIOB_P":0.711280351,"DEM":26.14,"FIOB_DEM":13.934808954,"TE_SCEE_FP":0.03103,"TE_SCEE_P":0.03103}}};
const arred2 = M.arred2;
const rN = (x, n) => Math.round(x * 10 ** n) / 10 ** n;

const DISTRIBUIDORAS = [
  ["CELESC", "Celesc", "SC"], ["COPEL-DIS", "Copel", "PR"], ["COCEL", "Cocel", "PR"], ["ESS", "Energisa Sul-Sudeste", "PR"],
  ["CEJAMA", "Cejama", "SC"], ["CERAL ANITÁPOLIS", "Ceral Anitápolis", "SC"], ["CERBRANORTE", "Cerbranorte", "SC"], ["CEREJ", "Cerej", "SC"],
  ["CERGAL", "Cergal", "SC"], ["CERGAPA", "Cergapa", "SC"], ["CERGRAL", "Cergral", "SC"], ["CERMOFUL", "Cermoful", "SC"], ["CERPALO", "Cerpalo", "SC"],
  ["CERSAD DISTRIBUI", "Cersad", "SC"], ["CERSUL", "Cersul", "SC"], ["CERTREL", "Certrel", "SC"], ["COOPERA", "Coopera", "SC"],
  ["COOPERALIANÇA", "Cooperaliança", "SC"], ["COOPERCOCAL", "Coopercocal", "SC"], ["COOPERMILA", "Coopermila", "SC"], ["COOPERZEM", "Cooperzem", "SC"],
  ["COORSEL", "Coorsel", "SC"], ["Ceraçá", "Ceraçá", "SC"], ["CODESAM", "Codesam", "SC"], ["DCELT", "DCELT", "SC"], ["EFLJC", "EFLJC", "SC"], ["EFLUL", "EFLUL", "SC"],
].map(([id, nome, uf]) => ({ id, nome, uf, coop: !["CELESC", "COPEL-DIS", "COCEL", "ESS"].includes(id) }));
const DIST = Object.fromEntries(DISTRIBUIDORAS.map((d) => [d.id, d]));

// ICMS por estado e classe. SC: faturas da Celesc (residencial 12% até 150 kWh; rural 12% até 500 kWh; comercial e industrial 17%).
const ICMS = {
  SC: { residencial: [{ ate_kwh: 150, aliquota: 0.12 }, { ate_kwh: null, aliquota: 0.17 }], rural: [{ ate_kwh: 500, aliquota: 0.12 }, { ate_kwh: null, aliquota: 0.17 }],
        comercial: [{ ate_kwh: null, aliquota: 0.17 }], industrial: [{ ate_kwh: null, aliquota: 0.17 }], grupoA: 0.17 },
  PR: { residencial: [{ ate_kwh: 30, aliquota: 0 }, { ate_kwh: null, aliquota: 0.19 }], rural: [{ ate_kwh: null, aliquota: 0.19 }],
        comercial: [{ ate_kwh: null, aliquota: 0.19 }], industrial: [{ ate_kwh: null, aliquota: 0.19 }], grupoA: 0.19 },
};
const SUBGRUPO = { residencial: "B1", rural: "B2", comercial: "B3", industrial: "B3" };
// Bandeiras tarifárias (R$/kWh sem tributos). Só a energia que paga tarifa cheia paga bandeira:
// a energia compensada recebe o crédito da bandeira e a usada na hora nem passa pelo medidor.
const BANDEIRAS = [
  { id: "verde", nome: "Verde", valor: 0 }, { id: "amarela", nome: "Amarela", valor: 0.01885 },
  { id: "vermelha1", nome: "Vermelha patamar 1", valor: 0.04463 }, { id: "vermelha2", nome: "Vermelha patamar 2", valor: 0.07877 },
];
/** Bandeira com tributos sobre q kWh. SC: faixas de ICMS a partir do 1º kWh; PR: alíquota da conta inteira pelo kWh da conta. */
function valorBandeira(d, classe, e, q, kwhConta, b) {
  if (!(b > 0) || !(q > 0)) return 0;
  const tr = tributos(d.uf, e.ano, e);
  if (e.grupo === "A") return arred2(q * b * tr.g(ICMS[d.uf].grupoA));
  const fx = ICMS[d.uf][classe];
  if (d.uf === "PR") { const a = fx.find((f) => f.ate_kwh == null || kwhConta <= f.ate_kwh).aliquota; return arred2(q * b * tr.g(a)); }
  let usado = 0, v = 0;
  for (const f of fx) { const cabe = Math.max(0, (f.ate_kwh ?? Infinity) - usado), x = Math.min(q - usado, cabe); if (x <= 0) continue; v += arred2(x * b * tr.g(f.aliquota)); usado += x; }
  return arred2(v);
}

// Baterias WEG. Energia utilizável: folha do fabricante (90% de profundidade de descarga). Editáveis na tela.
const BATERIAS = [
  { id: "cb057", nome: "WEG SBW 200 CB057 W00", util: 5.59, nominal: null, kw: null, max: 8, nota: "5,59 kWh por unidade" },
  { id: "cb115", nome: "WEG SBW 200 CB115 W00", util: 11.06, nominal: null, kw: null, max: 8, nota: "11,06 kWh por unidade" },
  { id: "bess", nome: "BESS WEG 125 kW / 241 kWh", util: 216.9, nominal: 241, kw: 125, max: 4, nota: "241 kWh nominais com 90% de descarga: confirmar ficha" },
];

const aConfirmarExtra = (d, classe) => {
  const v = [];
  if (!["CELESC", "COPEL-DIS"].includes(d.id)) v.push({ id: "regras_dist", texto: `${d.nome}: ICMS, PIS/Cofins e custo de disponibilidade supostos iguais aos da ${d.uf === "SC" ? "Celesc" : "Copel"}.`, padrao: "iguais", linhas: ["icms", "federais", "minimo"] });
  if (d.uf === "PR" && classe !== "residencial") v.push({ id: "icms_pr_classe", texto: `ICMS de 19% para ${classe} no Paraná, sem faixa reduzida.`, padrao: "19%", linhas: ["icms", "minimo"] });
  return v;
};

/** Regra do motor para distribuidora + classe (subgrupo B). */
function regraDe(distId, classe) {
  const d = DIST[distId], t = TAR[distId];
  if (!d || !t) throw new Error("Distribuidora sem tarifa: " + distId);
  const base = JSON.parse(JSON.stringify(d.uf === "SC" ? M.dados.celesc : M.dados.copel));
  base.id = distId; base.nome = d.nome;
  base.icms = { ...base.icms, faixas: ICMS[d.uf][classe] };
  base.iluminacao = { tipo: "fixo", valor: 0 };
  base.a_confirmar = base.a_confirmar.filter((a) => a.id !== "iluminacao_gd").concat(aConfirmarExtra(d, classe));
  const tarifas = { distribuidoras: { [distId]: { nome: d.nome, ato: `REH ANEEL ${t.reh}`, vig_ini: t.ini, vig_fim: t.fim, B1: t[SUBGRUPO[classe]] } } };
  return M.montarRegra(base, tarifas);
}
const escala = (regra, f) => f === 1 ? regra : { ...regra, tarifa: { ...regra.tarifa, valores: { ...regra.tarifa.valores,
  TUSD: regra.tarifa.valores.TUSD * f, TE: regra.tarifa.valores.TE * f, TE_SCEE: regra.tarifa.valores.TE_SCEE * f, FIOB: regra.tarifa.valores.FIOB * f } } };

/** Tributos do ano (mesma regra do motor), para as contas fora dele (Grupo A, horário reservado). */
function tributos(uf, ano, e) {
  if (ano < 2027) {
    const p = e.pisCofins ?? (uf === "SC" ? M.dados.celesc : M.dados.copel).pis_cofins_2026.aliquota;
    return { p, c: 0, g: (i) => 1 / ((1 - i) * (1 - p)), icmsDe: (i, V) => (i * V) / ((1 - i) * (1 - p)), fed: (fioB) => (uf === "PR" ? (fioB * p) / (1 - p) : 0) };
  }
  const c = e.cbsIbs ?? 0.105;
  return { p: 0, c, g: (i) => (1 + c) / (1 - i), icmsDe: (i, V) => (i * V * (1 + c)) / (1 - i), fed: (fioB, tusd, scee) => c * (tusd + scee) };
}

/* ------------------------------------------------------------------ Grupo B (e Grupo A optante pelo B) */
function calcB(e) {
  const d = DIST[e.dist];
  const regra = escala(e.regra || regraDe(e.dist, e.classe), e.fator || 1);
  const C = Math.max(0, e.consumo), K = M.MINIMO_KWH[e.ligacao], G = Math.max(0, e.geracao);
  let A = Math.min(C * e.simult, G), I = G - A;
  if (e.bat) { A += e.bat.D; I = Math.max(0, I - e.bat.Dc); }
  const caso = { consumo: C, minimoKwh: K, usoNaHora: C > 0 ? Math.min(1, A / C) : 0, perfil: e.perfil, ano: e.ano, fatorEcr: e.fatorEcr, injetado: I };
  if (d.uf === "PR") caso.cenario = e.cenario || "isenta";
  if (e.ano >= 2027) caso.cbsIbs = e.cbsIbs; else if (e.pisCofins != null) caso.pisCofins = e.pisCofins;
  const r = M.calcularConta(regra, caso);
  // Irrigante: consumo no horário reservado, com desconto, fora da compensação (premissa)
  let res = 0;
  if (e.reservado > 0) {
    const tr = tributos(d.uf, e.ano, e), V = regra.tarifa.valores;
    res = arred2(e.reservado * (V.TE + V.TUSD) * (1 - (e.descReservado ?? 0.6)) * tr.g(ICMS[d.uf].comercial[0].aliquota));
  }
  const cipSem = e.cosipSem || 0, cipCom = e.cosipCom ?? cipSem;
  const bv = (e.bandeira || 0) * (e.fator || 1);
  const bandSem = valorBandeira(d, e.classe, e, Math.max(C, K), C, bv), bandCom = valorBandeira(d, e.classe, e, r.kwh.naoCompensado, r.kwh.rede, bv);
  const semSolar = arred2(r.semSolar + res + cipSem + bandSem), total = arred2(r.total + res + cipCom + bandCom);
  const linhas = r.linhas.map((l) => (l.id === "cip" ? { ...l, valor: cipCom, qtd: 0, aConfirmar: [] } : l));
  if (bv > 0) linhas.splice(linhas.length - 1, 0, { id: "bandeira", nome: "Bandeira tarifária", qtd: r.kwh.naoCompensado, tarifa: r.kwh.naoCompensado ? bandCom / r.kwh.naoCompensado : null, valor: bandCom, aConfirmar: [] });
  if (res) linhas.splice(linhas.length - 1, 0, { id: "reservado", nome: "Consumo no horário reservado (irrigação)", qtd: e.reservado, tarifa: res / e.reservado, valor: res, aConfirmar: ["reservado"] });
  const aConfirmar = r.aConfirmar.concat(res ? [{ id: "reservado", texto: "Consumo do horário reservado: desconto de " + Math.round((e.descReservado ?? 0.6) * 100) + "% e sem compensação pelos créditos.", padrao: "fora da compensação" }] : []);
  return {
    grupo: "B", r, semSolar, total, economia: semSolar - total, pct: semSolar > 0 ? (semSolar - total) / semSolar : 0,
    linhas, avisos: r.avisos, aConfirmar, minimoAplicado: r.minimoAplicado, regra: r.regra, porKwh: r.porKwh, K,
    kwh: { consumo: C, geracao: G, naHora: A, injetado: I, rede: r.kwh.rede, compensado: r.kwh.compensado, naoCompensado: r.kwh.naoCompensado, sobra: Math.max(0, I - r.kwh.compensado) },
    cip: { sem: cipSem, com: cipCom }, bandeira: { sem: bandSem, com: bandCom },
  };
}

/* ------------------------------------------------------------------ Grupo A, horossazonal verde (estimativa) */
function calcA(e) {
  const d = DIST[e.dist], t0 = TAR[e.dist].A4, f = e.fator || 1;
  const T = Object.fromEntries(Object.entries(t0).map(([k, v]) => [k, v * f]));
  const i = ICMS[d.uf].grupoA, tr = tributos(d.uf, e.ano, e);
  const ehGd2 = e.perfil !== "gd1";
  const pct = ehGd2 ? (M.PARCELA_FIO_B[e.ano] ?? (e.ano >= 2029 ? 1 : 0)) : 0;
  const fatorEcr = e.fatorEcr ?? M.FATOR_ECR_PREVIA, ecrOn = ehGd2 && e.ano >= 2027;
  const cheiaFP = T.TE_FP + T.TUSD_FP, cheiaP = T.TE_P + T.TUSD_P, g = tr.g(i);
  const FP = Math.max(0, e.fp), P = Math.max(0, e.p), G = Math.max(0, e.geracao);
  let A = Math.min(FP * e.simult, G), I = G - A, FPg = FP - A, Pg = P, Dp = 0;
  if (e.bat) {
    Dp = Math.min(e.bat.D, Pg, e.bat.pontaMax ?? Infinity); Pg -= Dp;
    const Dfp = Math.min(e.bat.D - Dp, FPg); FPg -= Dfp; A += Dfp;
    I = Math.max(0, I - e.bat.Dc);
  }
  const nFP = Math.min(I, FPg), fa = T.TE_P > 0 ? T.TE_FP / T.TE_P : 1;
  const nP = Math.min((I - nFP) * fa, Pg), sobra = Math.max(0, I - nFP - nP / fa);
  const fioFP = rN(T.FIOB_FP * pct, 6), fioP = rN(T.FIOB_P * pct, 6);
  const benFP = T.TUSD_FP + T.TE_SCEE_FP - fioFP, benP = T.TUSD_P + T.TE_SCEE_P - fioP;
  // Demanda: fatura o maior entre medida e contratada; a parte contratada e não usada não paga ICMS.
  // Acima de 5% da contratada, a ultrapassagem paga o dobro (REN 1.000/2021).
  const demC = Math.max(0, e.demContr || 0), demM = Math.max(0, e.demMed ?? demC);
  const ultra = demM > demC * 1.05 ? demM - demC : 0;
  const demanda = arred2(demM * T.DEM * g + Math.max(0, demC - demM) * T.DEM * g * (1 - i) + ultra * T.DEM * 2 * g);
  const cipSem = e.cosipSem || 0, cipCom = e.cosipCom ?? cipSem;
  const bv = (e.bandeira || 0) * f, naoComp = FPg - nFP + Pg - nP;
  const bandSem = valorBandeira(d, e.classe, e, FP + P, FP + P, bv), bandCom = valorBandeira(d, e.classe, e, naoComp, naoComp, bv);
  const semSolar = arred2(arred2(FP * cheiaFP * g) + arred2(P * cheiaP * g) + demanda + cipSem + bandSem);
  const L = {
    demanda, fp: arred2((FPg - nFP) * cheiaFP * g), p: arred2((Pg - nP) * cheiaP * g),
    fiob: arred2(nFP * fioFP + nP * fioP), icms: arred2(nFP * tr.icmsDe(i, T.TUSD_FP) + nP * tr.icmsDe(i, T.TUSD_P)),
    federais: arred2(nFP * tr.fed(fioFP, T.TUSD_FP, T.TE_SCEE_FP) + nP * tr.fed(fioP, T.TUSD_P, T.TE_SCEE_P)),
    ecr: ecrOn ? arred2(fatorEcr * (nFP * benFP + nP * benP)) : 0, bandeira: bandCom, cip: cipCom,
  };
  const total = arred2(Object.values(L).reduce((s, v) => s + v, 0));
  const comp = nFP + nP;
  const linhas = [
    { id: "demanda", nome: ultra ? "Demanda (com ultrapassagem)" : "Demanda", qtd: Math.max(demM, demC), tarifa: T.DEM * g, valor: L.demanda, aConfirmar: [] },
    { id: "fp", nome: "Energia fora de ponta não compensada", qtd: FPg - nFP, tarifa: cheiaFP * g, valor: L.fp, aConfirmar: [] },
    { id: "p", nome: "Energia de ponta não compensada", qtd: Pg - nP, tarifa: cheiaP * g, valor: L.p, aConfirmar: [] },
    { id: "fiob", nome: "Fio B (uso da rede)", qtd: comp, tarifa: comp ? L.fiob / comp : 0, valor: L.fiob, aConfirmar: ["grupo_a"] },
    { id: "icms", nome: "ICMS sobre a energia compensada", qtd: comp, tarifa: comp ? L.icms / comp : 0, valor: L.icms, aConfirmar: [] },
    { id: "federais", nome: e.ano < 2027 ? "PIS/Cofins" : "CBS + IBS", qtd: comp, tarifa: comp ? L.federais / comp : 0, valor: L.federais, aConfirmar: e.ano >= 2027 ? ["cbs_compensada"] : [] },
    { id: "ecr", nome: "ECR (Encargo Complementar de Recursos)", qtd: ecrOn ? comp : 0, tarifa: comp && ecrOn ? L.ecr / comp : 0, valor: L.ecr, aConfirmar: ecrOn ? ["fator_ecr", "grupo_a"] : [] },
    ...(bv > 0 ? [{ id: "bandeira", nome: "Bandeira tarifária", qtd: naoComp, tarifa: naoComp ? bandCom / naoComp : null, valor: bandCom, aConfirmar: [] }] : []),
    { id: "cip", nome: "Iluminação pública", qtd: 0, tarifa: null, valor: cipCom, aConfirmar: [] },
  ];
  const avisos = [];
  if (sobra > 0.5) avisos.push(`Sobram ${rN(sobra, 1)} kWh de créditos no mês: o sistema gera mais que o consumo.`);
  if (nP > 0) avisos.push(`${rN(nP, 1)} kWh de ponta compensados com o fator de ajuste ${rN(fa, 3)} (TE fora de ponta ÷ TE ponta).`);
  return {
    grupo: "A", semSolar, total, economia: semSolar - total, pct: semSolar > 0 ? (semSolar - total) / semSolar : 0, linhas, avisos,
    aConfirmar: [
      { id: "grupo_a", texto: "Grupo A verde é estimativa: Fio B só na TUSD de ponta, ECR sobre TUSD + TE SCEE − Fio B pago, demanda sem ultrapassagem e sem demanda de geração (TUSDg).", padrao: "modelo simplificado" },
      ...(e.ano >= 2027 ? [{ id: "cbs_compensada", texto: "CBS + IBS de 10,5% sobre TUSD + TE SCEE da energia compensada.", padrao: "incidem" }] : []),
      ...(ecrOn ? [{ id: "fator_ecr", texto: "Fator do ECR de 52,4% é prévia da ANEEL (NT 192/2026-STR).", padrao: "0,524" }] : []),
    ],
    porKwh: { fioB: fioFP, fioBP: fioP, ecr: comp && ecrOn ? L.ecr / comp : 0, icmsCompensada: comp ? L.icms / comp : 0 },
    kwh: { consumo: FP + P, fp: FP, p: P, geracao: G, naHora: A, injetado: I, rede: FPg + Pg, compensado: comp, compFP: nFP, compP: nP, naoCompensado: FPg - nFP + Pg - nP, sobra, bateriaPonta: Dp },
    regra: { id: e.dist, ato: `REH ANEEL ${TAR[e.dist].reh}`, vig_fim: TAR[e.dist].fim }, cip: { sem: cipSem, com: cipCom }, bandeira: { sem: bandSem, com: bandCom },
  };
}

const calc = (e) => (e.grupo === "A" ? calcA(e) : calcB(e));

/** Quanto cada bandeira acrescenta na conta sem e com solar (diferencial da energia solar). */
function comparaBandeiras(e) {
  const base = calc({ ...e, bat: null, bandeira: 0 });
  return BANDEIRAS.map((b) => { const r = calc({ ...e, bat: null, bandeira: b.valor }); return { ...b, sem: r.semSolar - base.semSolar, com: r.total - base.total, contaSem: r.semSolar, contaCom: r.total }; });
}

/* ------------------------------------------------------------------ Baterias */
/** Energia que a bateria desloca por mês: guarda o excedente do dia e entrega à noite (Grupo A: primeiro na ponta). */
function energiaBateria(e, bat, qtd, efic) {
  if (!qtd) return null;
  const s = calc({ ...e, bat: null });
  const I = s.kwh.injetado;
  const noite = e.grupo === "A" ? Math.max(e.p, (e.fp + e.p) * e.noturno) : Math.min(s.kwh.rede, e.consumo * e.noturno);
  const util = bat.util * qtd * 30;                                  // um ciclo por dia
  const guardado = Math.min(I, util);
  const D = Math.min(guardado * efic, noite), Dc = D / efic;
  return { D, Dc, pontaMax: bat.kw ? bat.kw * qtd * 3 * 22 : Infinity, guardado, util, noite, I };
}
function tabelaBaterias(e, bat, efic) {
  const base = calc({ ...e, bat: null }), linhas = [];
  for (let q = 0; q <= bat.max; q++) {
    const en = energiaBateria(e, bat, q, efic), r = q ? calc({ ...e, bat: en }) : base;
    const ganho = r.economia - base.economia;
    linhas.push({ q, kwh: en ? en.D : 0, economia: r.economia, pct: r.pct, total: r.total, ganho, r });
  }
  const max = linhas[linhas.length - 1].ganho;
  const sug = max > 1 ? linhas.find((l) => l.q > 0 && l.ganho >= 0.95 * max) : null;
  return { base, linhas, sugestao: sug ? sug.q : 0 };
}

/* ------------------------------------------------------------------ Payback mês a mês (sistema novo, janeiro de 2027) */
const IPCA_INICIO = 2027;
// Reajuste das tarifas no retorno: IPCA projetado (Boletim Focus, do motor) + 2,8% ao ano, compostos:
// (1 + IPCA) x (1 + 2,8%) a cada aniversário da tarifa. Premissa interna: não aparece na tela nem no relatório.
const REAJUSTE_REAL = 0.028;
const ipcaAno = (ano) => M.IPCA_FOCUS[ano] ?? M.IPCA_DEPOIS;
/** Igual ao fatorReajuste do motor, com o ganho real somado ao IPCA. vigFim: "AAAA-MM-DD". */
function fatorReajuste(vigFim, ano, mes, real = REAJUSTE_REAL) {
  const dia = `${ano}-${String(mes).padStart(2, "0")}-15`;
  const prox = new Date(vigFim + "T12:00:00Z");
  prox.setUTCDate(prox.getUTCDate() + 1);
  let f = 1;
  for (let n = 0; n < 40; n++) {
    const dt = new Date(prox);
    dt.setUTCFullYear(prox.getUTCFullYear() + n);
    if (dt.toISOString().slice(0, 10) > dia) break;
    f *= (1 + ipcaAno(dt.getUTCFullYear())) * (1 + real);
  }
  return f;
}
function serieMensal(e, meses = 360) {
  const vigFim = TAR[e.dist].fim, memo = new Map(), serie = [], real = e.reajusteReal ?? REAJUSTE_REAL;
  for (let m = 0; m < meses; m++) {
    const k = Math.floor(m / 12), ano = IPCA_INICIO + k, mes = (m % 12) + 1;
    const f = fatorReajuste(vigFim, ano, mes, real), anoR = Math.min(ano, 2029), chave = `${anoR}|${f}|${k}`;
    if (!memo.has(chave)) {
      const deg = (1 - M.PERDA_PAINEL) ** k;
      const bat = e.bat ? { ...e.bat, D: e.bat.D * deg, Dc: e.bat.Dc * deg } : null;
      const r = calc({ ...e, perfil: "novo", ano: anoR, fator: f, geracao: e.geracao * deg, bat, pisCofins: undefined, bandeira: e.bandeiraPayback ?? 0 });
      memo.set(chave, { sem: r.semSolar, com: r.total });
    }
    const c = memo.get(chave);
    serie.push({ ano, mes, semSolar: c.sem, comSolar: c.com, economia: c.sem - c.com });
  }
  return serie;
}
function payback(serie, valor) {
  let a = 0;
  for (let m = 0; m < serie.length; m++) { a += serie[m].economia; if (valor > 0 && a >= valor) return m + 1; }
  return null;
}

global.Simulador = { DISTRIBUIDORAS, DIST, TAR, ICMS, SUBGRUPO, BATERIAS, BANDEIRAS, regraDe, calcB, calcA, calc, comparaBandeiras, energiaBateria, tabelaBaterias, fatorReajuste, serieMensal, payback };
})(typeof window !== "undefined" ? window : globalThis);
