#!/usr/bin/env node
// Build the standalone SVG figures for both dialog sizes and the static page.
// Source images are embedded verbatim. The viewports use the original 1200 x 675 grid.
const fs = require("node:fs");
const path = require("node:path");
const folder = path.resolve(__dirname, "../../assets/images/covers");
const font = fs.readFileSync(path.resolve(folder, "../../fonts/dmsans-latin.woff2"), "base64");
const { sin, cos, exp, PI } = Math;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("\n");
const number = x => Math.round(x * 10) / 10;
const points = xy => xy.map(p => p.map(number).join(",")).join(" ");
const curve = (count, fn) => Array.from({ length: count }, (_, i) => fn(i / (count - 1)));
const escape = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
let seed;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

// Paper, ink, accent, secondary text. Each palette follows its gallery piece.
const themes = {
  cirstag: ["#193ce0", "#ffffff", "#92ffff", "#e1ebff"],
  "wafer-segmentation": ["#121725", "#f8fbff", "#98eaff", "#d4dff0"],
  "spectral-diffusion": ["#e1e6ff", "#1c1940", "#3f36b8", "#373965"],
  spade: ["#19131b", "#fff5e8", "#ff994f", "#ffdcc0"],
  "sgm-pinn": ["#081f2f", "#f1ffff", "#6ef5e9", "#bfedff"],
  avatars: ["#ffe3d7", "#361a22", "#a02842", "#723543"],
  salman: ["#e1e9d2", "#162b20", "#2239d6", "#445342"],
  sagman: ["#edf0f5", "#10204c", "#c62e07", "#394f6a"],
  "copper-dishing": ["#2e1918", "#fff2eb", "#ffb48b", "#f6d7c8"],
  "vial-inspection": ["#c6e6e3", "#0b3040", "#145c74", "#264e58"],
  "hair-detection": ["#f1ebe0", "#261c18", "#ac2b1d", "#594336"],
  forecasting: ["#181836", "#f9f7ff", "#d8bcff", "#c3d3ff"]
};
let paper, ink, accent, secondary;
function label(x, y, str, size = 32, fill = ink, anchor = "middle", weight = 500) {
  return `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}">${escape(str)}</text>`;
}
const heading = (x, title) => label(x, 84, title, 40, ink, "middle", 600);
const box = (x, y, w, h, color, rx = 0, opacity = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" rx="${rx}" opacity="${opacity}"/>`;
const dot = (x, y, r, color, edge = "none", width = 0) =>
  `<circle cx="${number(x)}" cy="${number(y)}" r="${r}" fill="${color}" stroke="${edge}" stroke-width="${width}"/>`;
const stroke = (d, color = ink, width = 3, opacity = 1, dash = "none", fill = "none") =>
  `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${width}" opacity="${opacity}" stroke-dasharray="${dash}"/>`;
const line = (xy, ...args) => stroke("M" + points(xy), ...args);
const arrow = (x, y, end, color = ink) => stroke(`M${x} ${y}H${end}m-15 -14 15 14-15 14`, color, 4);
const group = (content, opacity) => `<g opacity="${opacity}">${content}</g>`;
const grad = (name, colors, vertical = false) =>
  `<linearGradient id="${name}" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${colors.map((c,i) => `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
function source(x, y, w, h, viewBox) {
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${viewBox}" overflow="hidden"><use xlink:href="#source"/></svg>`;
}

function plate(id, title, footer, build, withSource = false) {
  [paper, ink, accent, secondary] = themes[id];
  seed = 78132;
  const original = withSource ? fs.readFileSync(path.join(folder, id + ".webp"), "base64") : null;
  const content = [
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="675" viewBox="0 0 1200 675" stroke-linejoin="round" stroke-linecap="round">',
    `<title>${escape(title)}</title>`,
    '<defs>',
    `<style>@font-face{font-family:DM;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400 700}text{font-family:DM,Arial,sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums}</style>`,
    original ? `<image id="source" width="1200" height="675" xlink:href="data:image/webp;base64,${original}"/>` : "",
    '</defs>',
    box(0,0,1200,675,paper),
    build(),
    stroke("M52 583H1148", ink, 1.5, 0.32),
    dot(62,627,8,accent),
    label(86,637,footer,29,secondary,"start"),
    "</svg>\n"
  ];
  fs.writeFileSync(path.join(folder, id + ".svg"), content.join("\n"));
}

function graph(nodes, edges, color, selected = [], hot = accent) {
  return edges.map(([i,j]) => line([nodes[i],nodes[j]], color, 3, 0.48)).join("")
    + nodes.map(([x,y],i) => selected.includes(i)
      ? dot(x,y,24,paper,hot,2) + dot(x,y,12,hot)
      : dot(x,y,10,color)).join("");
}

plate("cirstag", "CirSTAG · DES delay sensitivity", "DES benchmark · 10× pin capacitance · 10% of nodes perturbed", () => {
  // Two AND gates feeding an OR gate. B branches to both AND gates.
  const wiring = "M103 211H200 M103 316H155V267H200 M155 316V365H200 M103 421H200 M292 239H338V289H391 M292 393H338V343H391 M480 316H530";
  const gates = "M200 194h47a45 45 0 0 1 0 90h-47z M200 348h47a45 45 0 0 1 0 90h-47z M375 265Q440 265 480 316Q440 367 375 367Q415 316 375 265Z";
  const start = 676, width = 430;
  return [
    heading(289,"Circuit graph"), heading(878,"Delay sensitivity"),
    repeat(7, i => stroke(`M0 ${458+i*12}H${108+i*22}l36 36h115`,accent,1.8,0.27)),
    stroke(wiring,ink,4), stroke(gates,ink,4,1,"none",paper), dot(155,316,6,ink),
    [211,316,421].map((y,i)=>label(64,y+10,"ABC"[i],31)+dot(103,y,7,ink)).join(""),
    dot(530,316,7,ink),
    [[200,267],[292,239],[480,316]].map(([x,y])=>dot(x,y,17,paper,accent,2)+dot(x,y,9,accent)).join(""),
    stroke("M490 298l28 -55h28",accent,2.5),
    label(490,182,"Sensitive",28,accent),label(490,215,"pins",28,accent),
    arrow(559,316,620),
    repeat(3, i => {
      const x = start + width * i / 2;
      return stroke(`M${x} 151V464`,ink,1.5,0.34) + label(x,509,(i*.3).toFixed(1)+"%",27,secondary);
    }),
    // Published values in percentage points, drawn to a common 0–0.6% scale.
    ...[0.0068,0.5211].map((value,i) => {
      const y = 207 + i*151;
      const color = i ? accent : ink;
      return label(start+16,y,i?"Sensitive":"Stable",32,ink,"start")
        + label(1140,y,value.toFixed(4)+"%",34,color,"end",650)
        + box(start,y+24,width*value/.6,34,color);
    }),
    stroke("M676 464H1106",secondary,2)
  ].join("\n");
});

plate("wafer-segmentation", "Wafer image and corresponding particle mask", "Find the particles. Preserve their boundaries.", () => {
  return [
    grad("wafer",["#435683","#9cd6ed","#bbaac0","#36568d","#ecbba5"]),
    group(repeat(20,i=>stroke(`M${-510+i*30} 707L${530+i*30} -25`,"url(#wafer)",3)),.2),
    heading(290,"Wafer image"), heading(890,"Particle mask"),
    box(76,125,428,424,"url(#wafer)"),box(677,125,427,424,"url(#wafer)"),
    source(80,129,420,416,"120 121 408 404"),
    source(681,129,419,416,"674 121 407 404"),
    arrow(550,337,650,accent)
  ].join("\n");
}, true);

plate("spectral-diffusion", "Conditional diffusion · Spectral synthesis", "Generate data for changing conditions.", () => {
  const traces = repeat(3,i=>{
    const y = 232 + i*108;
    const noise = curve(145, t=>[58+338*t, y-30+74*(rand()-.5)]);
    const peak = (x,c,w) => exp(-(((x-c)/w)**2));
    const spectra = curve(140,t=>[804+t*336, y-29*peak(t,.18+.04*i,.065)-76*peak(t,.53-.025*i,.047)-38*peak(t,.78+.02*i,.1)]);
    const slider = 70+i*122;
    return line(noise,["#283ec4","#6733ab","#933e83"][i],3.2)
      + repeat(12, j=>line(spectra.map(([x,h])=>[x+j*1.2,h+j*1.25]),"url(#spectrum)",2.2,.65))
      + stroke(`M${slider} 513h82`,secondary,4,.6)
      + dot(slider+[55,17,35][i],513,11,accent);
  });
  return [
    grad("spectrum",["#2246de","#6734c1","#aa3ab6"]),
    heading(228,"Noise + conditions"), heading(940,"Synthetic spectra"),
    traces, label(975,535,"New samples",30,secondary),
    arrow(426,313,483), arrow(717,313,774),
    repeat(11,i=>stroke(`M${532+i*13} 213q-62 100 0 200`,"url(#spectrum)",3,.57)),
    box(492,250,216,125,paper,18),
    label(600,303,"Diffusion",37,ink,"middle",600),label(600,346,"model",36,ink)
  ].join("\n");
});

plate("spade", "SPADE · Model sensitivity", "Find vulnerable inputs before relying on a model", () => {
  const nodes = [[471,269],[548,205],[634,221],[723,268],[480,369],[568,308],[657,324],[723,396],[536,452],[626,455]];
  const edges = [[0,1],[0,4],[0,5],[1,2],[1,5],[2,3],[2,5],[2,6],[3,6],[3,7],[4,5],[4,8],[5,6],[5,8],[5,9],[6,7],[6,9],[7,9],[8,9]];
  return [
    heading(203,"Input images"), heading(602,"Model sensitivity"), heading(963,"Fragile examples"),
    group(repeat(12,i=>`<rect x="${28+i*4}" y="${146+i*4}" width="${343-i*8}" height="${355-i*8}" transform="rotate(${i-10} 200 325)" fill="none" stroke="#ff7939" stroke-width="2"/>`),.52),
    box(50,170,300,310,paper),
    repeat(9,i=>{
      const x=i%3, y=Math.floor(i/3);
      return source(55+x*100,179+y*103,91,91,`${60+x*103} ${205+y*110} 88 88`);
    }),
    arrow(378,324,424),
    graph(nodes, edges, secondary, [1,5,6]),
    line([1,5,6,7].map(i=>nodes[i]),accent,3),arrow(787,324,844),
    repeat(3,i=>box(912,131+147*i,128,128,accent,4)
      + source(916,135+i*147,120,120,`920 ${164+i*142} 116 116`))
  ].join("\n");
},true);

plate("sgm-pinn", "SGM-PINN · Absolute pressure error", "Focus training on informative parts of the flow", () => {
  // The two sampling clouds are illustrative. The map and scale use the same
  // original Figure 4 panels as the source WebP, with no colour transformation.
  const points = [];
  for (let i = 0; i < 210; i++) {
    const x = 77 + 415 * rand(), dy = (rand() - .5) * 156;
    const r = Math.hypot(x - 285, dy);
    if (r < 39 || (Math.abs(dy) > 31 && r > 75)) continue;
    points.push({ x, dy, selected: rand() < (r < 95 ? .58 : .19) });
  }
  function flow(y, sparse) {
    const pts = points.map(({ x, dy, selected }) => {
      if (sparse && !selected) return dot(x, y + dy, 1.8, "#57889e");
      return dot(x, y + dy, sparse ? 5.5 : 3.7, accent);
    });
    return stroke(`M70 ${y-34}h142a80 80 0 0 1 146 0h142v68H358a80 80 0 0 1-146 0H70Z`,"#4ca6b1",2)
      + dot(285,y,33,paper,accent,2)+pts.join("");
  }
  return [
    heading(285,"Flow-domain points"), heading(890,"Pressure error"),
    flow(205,false),stroke("M285 297v32m-12 -12 12 12 12-12",ink,3.5),
    label(285,376,"Informative subset",36), flow(479,true),
    arrow(520,338,591,accent),
    label(895,181,"SGM-S · 350K iterations",32,accent),
    box(620,209,525,225,"#ffffff",10),
    source(638,260,402,122,"658 255 402 122"),
    source(1049,226,17,190,"1080 254 17 190"),
    label(1074,247,"0.07",25,paper,"start"),label(1074,411,"0.01",25,paper,"start"),
    label(891,490,"Absolute pressure error",34),label(891,535,"Published result · 4.1 h",28,secondary)
  ].join("\n");
},true);

plate("avatars", "RITA · Real-time talking avatar", "Expression, frame by frame", () => [
  label(59,85,"Real-time talking avatar",43,ink,"start",600),
  // The arcs echo the outline of the gallery portrait. They do not encode audio.
  repeat(12,i=>stroke(`M${820+i*24} -10q-72 72 0 146`,accent,2,.55)),
  box(47,133,1106,398,ink,10),
  repeat(33,i=>box(60+i*33.1,145,16,7,paper,2)+box(60+i*33.1,511,16,7,paper,2)),
  ...[0,1,3].map((t,i) => source(64+i*361,157,350,350,`${80+i*355} 195 330 330`)
    + label(239+i*361,567,t+".0 s",29,secondary)),
  arrow(962,626,1142,accent)
].join("\n"),true);

function node(x,y,text,color) {
  return dot(x,y,26,paper,color,3)+label(x,y+10,text,31,color,"middle",650);
}

function model(text) {
  return box(523,252,154,128,ink,12)
    + repeat(3, i=>stroke(`M566 ${278+10*i}h68`,paper,3,.76))
    + label(600,354,text,38,paper,"middle",600);
}

plate("salman", "SALMAN · Language-model stability", "Find language-model inputs with fragile mappings", () => {
  const positions = [[794,263],[817,412],[873,194],[887,333],[959,251],[973,419],[1050,366]];
  const edges = [[0,2],[0,3],[0,4],[1,3],[1,5],[2,4],[3,4],[3,5],[4,6],[5,6]];
  return [
    heading(228,"Text variants"), heading(921,"Output relationships"),
    repeat(2,i=>{
      const y = 230+i*159, color = i ? accent : ink;
      const word = i?"this":"the";
      return box(52,y-67,344,134,"#ffffff",8,.65)
        + node(104,y,i?"B":"A",color)
        + label(156,y-6,"Explain",37,ink,"start")
        + label(156,y+39,word,37,color,"start",700)
        + label(i ? 236:223,y+39,"result.",37,ink,"start");
    }),
    stroke("M411 230h30v159h-30",secondary,2.5),
    arrow(441,316,499),model("LLM"),arrow(701,316,758),
    graph(positions,edges,secondary),
    line([[959,251],[1091,192],[1050,366]],accent,3),
    stroke("M887 333L1091 192",accent,3,1,"10 8"),
    node(887,333,"A",ink),dot(1091,192,43,"none",accent,1),
    node(1091,192,"B",accent),
    label(226,519,"Small wording change",30,secondary),
    label(936,519,"Compare sample similarity",30,secondary),
    label(1148,637,"Method illustration",27,secondary,"end")
  ].join("\n");
});

plate("sagman", "SAGMAN · Graph-model stability", "Trace graph changes through a neural network", () => {
  const left = [[104,268],[189,192],[290,223],[406,288],[119,398],[238,332],[352,420]];
  const right = [[790,268],[858,192],[1091,180],[1086,288],[792,398],[923,332],[1035,420]];
  const edges = [[0,1],[0,4],[0,5],[1,2],[1,5],[2,3],[2,5],[3,6],[4,5],[5,6]];
  return [
    heading(251,"Graph input"),heading(923,"Model relationships"),
    ...[left,right].map((vertices,i) => graph(vertices,edges,"#234ce3")
      + line([vertices[4],vertices[2]],accent,3,1,"10 8")
      + (i?dot(1091,180,43,"none",accent,1):"")
      + node(...vertices[2],"A",accent)),
    node(196,319,"+",accent),
    arrow(445,316,497), model("GNN"), arrow(701,316,756),
    dot(955,223,14,paper,secondary,2),
    stroke("M971 218L1060 190",accent,3,1,"7 7"),stroke("M1043 182l17 8-9 16",accent,3),
    label(251,519,"Change a connection",30,secondary),
    label(936,519,"Locate sensitive nodes",30,secondary),
    label(1148,637,"Method illustration",27,secondary,"end")
  ].join("\n");
});

plate("copper-dishing", "Copper dishing · ML metrology", "Conceptual cross-section · semiconductor metrology", () => {
  const nodes = [[938,254],[938,332],[998,276],[998,310],[1061,293]];
  return [
    grad("metal",["#fff5de","#d67248","#feb98a","#a84523","#6e2a1e"],true),
    heading(360,"Copper dishing"), heading(944,"ML metrology"),
    label(374,195,"Polished reference plane",30,secondary),
    box(55,247,614,247,"#553432"),repeat(10,i=>stroke(`M55 ${262+i*24}H669`,accent,2,.21)),
    stroke("M215 247H509V478H215Z","none",0,1,"none",paper),
    stroke("M215 247C269 360 454 360 509 247V494H215Z",accent,2,1,"none","url(#metal)"),
    stroke("M55 247H215 M509 247H669",ink,3.2),stroke("M215 247H509",ink,2,.95,"8 7"),
    stroke("M362 252v73m-9-11 9 11 9-11M353 263l9-11 9 11",ink,3),
    label(385,300,"depth",27,ink,"start"),
    label(362,389,"Copper",36,paper,"middle",700),
    label(133,444,"Dielectric",29),label(590,444,"Dielectric",29),
    arrow(692,313,748,accent),
    label(964,193,"Measurements → estimate",30,secondary),
    box(786,266,12,65,accent),box(813,235,12,96,accent),box(840,290,12,41,accent),
    arrow(869,293,906),graph(nodes,[[0,2],[1,2],[1,3],[0,3],[2,4],[3,4]],accent),
    label(955,391,"Learn from physical signals",28,secondary),
    stroke("M955 416v38m-12-12 12 12 12-12",accent,4),label(955,515,"Depth estimate",36,ink,"middle",600)
  ].join("\n");
});

plate("vial-inspection", "Vial classification", "Source examples · original class labels and annotations", () => [
  label(54,84,"Vial classification",42,ink,"start",600),
  label(1002,80,"Two classes, subtle visual differences",30,secondary,"end"),
  group(repeat(4,i=>repeat(5,j=>dot(i%2*54+j*270-10,127+i*143,85,"none",accent,2)
    + dot(i%2*54+j*270-10,127+i*143,74,"none",accent,1.5))),.14),
  ...["Negative","Positive"].map((text,i) => {
    const x = 118+575*i;
    return box(x-4,118,397,435,ink,6)
      + label(x+195,163,text,35,paper,"middle",600)
      + source(x,180,389,369,`${x} 207 389 369`);
  })
].join("\n"),true);

plate("hair-detection", "Finding a fine contaminant", "Same source image · original annotation and magnified detail", () => [
  label(54,83,"Finding a fine contaminant",43,ink,"start",600),
  repeat(14,i=>stroke(`M${598+i*23} 0q180 151 465 54`, i === 4 ? accent : secondary, 2, i === 4 ? .86 : .3)),
  label(309,154,"Inspection image",34),label(934,154,"Magnified hair strand",34),
  source(59,171,501,400,"59 183 501 400"),source(747,177,388,388,"747 190 388 388"),
  stroke("M434 333H610V371H722M711 360l11 11-11 11",accent,4),
  label(655,418,"Detail",28,accent)
].join("\n"),true);

plate("forecasting", "Forecasting with calibrated uncertainty", "Method illustration · point-in-time model evaluation", () => {
  // Original illustrative time series. The band has no assigned probability level.
  const history = [0,9,3,24,20,7,12,-4,11,15,6,32,22,37,26,30,18,26,11,16,33,23,39,30,47,36,22,34,31,46,38,47,28,35,19,30,40];
  const mid = t => 305-28*sin(t*PI*1.4)+15*t;
  const forecast = offset => curve(61,t=>[645+t*450,mid(t)+offset*(6+78*t**.75)]);
  const band = forecast(-1).concat(forecast(1).reverse());
  return [
    grad("band",["#80c8ff","#d697ff","#886df8"],true),
    heading(319,"Past observations"),heading(888,"Future forecasts"),
    box(645,123,500,358,"#adbcff",0,.065),
    repeat(4,i=>stroke(`M65 ${207+i*77}H1144`,ink,1,.23)),
    label(330,167,"Available evidence",30,secondary),label(900,167,"Illustrative uncertainty",30,secondary),
    line(history.map((v,i)=>[73+i*572/36,365-1.5*v]),ink,4),
    stroke("M"+points(band)+"Z","none",0,.24,"none","url(#band)"),
    repeat(17,i=>line(forecast((i-8)/8),i<8 ? "#f4baff":"#8baaff",1.3,.52)),
    ...[-38,45].map(o=>line(curve(61,t=>[645+t*450,mid(t)+o*t+11*sin(t*6)*t]),secondary,2.5,1,"12 10")),
    line(forecast(0),"#ffe5ad",4),
    stroke("M645 123V427",ink,2.5,.85,"8 8"),dot(645,305,9,accent,ink,3),
    label(645,465,"Forecast cutoff",29),
    repeat(3,i=>stroke(`M74 ${513+i*12}h41`,[accent,"#8baaff",ink][i],3)),
    label(138,536,"Model specialists",30,ink,"start"),arrow(407,525,475,accent),
    label(598,536,"Calibrate",33,accent,"middle",650),arrow(714,525,776,accent),
    label(982,536,"Forecast + uncertainty",30,ink)
  ].join("\n");
});

