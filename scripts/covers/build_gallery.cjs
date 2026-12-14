/**
 * Rebuild the twelve abstract gallery illustrations with Playwright and local
 * Chrome. Run "node scripts/covers/build_gallery.cjs" from the project root.
 * No online resources, photographs, model outputs or paper figures are used.
 *
 * Keep the print order and grain pass together. They consume one continuous
 * random stream. Browser rasterization and available fonts can affect encoded
 * bytes across rebuilds, so review the resulting files before replacing a set.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

async function build() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ offline: true });
    const prints = await page.evaluate(drawGallery);
    const output = path.resolve(__dirname, "../../assets/art");
    fs.mkdirSync(output, { recursive: true });
    for (const [name, data] of Object.entries(prints)) {
      fs.writeFileSync(path.join(output, name + ".webp"), Buffer.from(data, "base64"));
    }
  } finally {
    await browser.close();
  }
}

function drawGallery() {
  const { sin, cos, PI, sqrt, exp, hypot, abs, atan2, tanh } = Math;
  const tau = 2 * PI;
  const width = 900, height = 600;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 2 * width;
  canvas.height = 2 * height;
  const cards = {};

  let seed = 1430;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function colors(gradient, stops) {
    stops.forEach((color, i) => gradient.addColorStop(i / (stops.length - 1), color));
    return gradient;
  }

  function linear(x1, y1, x2, y2, ...stops) {
    return colors(ctx.createLinearGradient(x1, y1, x2, y2), stops);
  }

  function circle(x, y, radius, fill, stroke, weight = 1) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = weight;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function line(points, color, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function print(name, background, draw) {
    ctx.resetTransform();
    ctx.scale(2, 2);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    draw();
    ctx.restore();

    // Render at double resolution before adding fine monochrome paper grain.
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const g = out.getContext("2d");
    g.drawImage(canvas, 0, 0, width, height);
    const img = g.getImageData(0, 0, width, height);
    for (let i = 0; i < img.data.length; i += 4) {
      const grain = (rand() + rand() - 1) * 3.2;
      for (let j = 0; j < 3; j++) img.data[i + j] += grain;
    }
    g.putImageData(img, 0, 0);
    cards[name] = out.toDataURL("image/webp", 0.81).split(",")[1];
  }

  print("cirstag", "#193ce0", () => {
    ctx.rotate(-0.61);
    ctx.translate(-60, 0);
    for (let i = -40; i < 36; i++) {
      const y = i * 15.8;
      let x = (i % 9) * 13 + rand() * 6;
      const size = 130 + (i % 9) * 12;
      if (i < 0) x -= 160;
      const trace = [[-780, y], [-475 - i * 4, y], [-385 - i * 4, y + 90],
        [x - 60, y + 90], [x + 100, y - 70], [x + size + 22, y - 70]];
      const color = i % 9 === 0 || i % 8 === 0 ? "#b2fbff" : "#f3f9ff";
      const last = trace.at(-1);
      line(trace, color, i % 9 === 0 ? 4.4 : 1.8);
      circle(...last, 5.5, "#193ce0", color, 2.1);
      line([[last[0] + 30, last[1]], [350 + i * 8, last[1]],
        [470 + i * 8, last[1] + 120], [800, last[1] + 120]], color, 1.6);
      if (i % 4 === 0) circle(last[0] + 30, last[1], 4, color);
      if (i % 8 === 0) circle(x - 60, y + 90, 9, "#f6fafc");
    }
  });

  print("vision", "#121520", () => {
    ctx.rotate(-0.42);
    ctx.scale(1, 0.66);
    ctx.translate(0, 190);
    circle(0, 0, 478, linear(-450, 0, 450, 0, "#728499", "#101624", "#cfdefa", "#4d5166", "#e1f4ff"));
    ctx.save();
    circle(0, -7, 474, "#172045");
    ctx.clip();
    ctx.fillStyle = linear(-370, -60, 410, 270, "#5c688c", "#9cddff", "#302637", "#131c45",
      "#4a6fbe", "#b0f5ff", "#f7c3b5", "#2c2b52", "#3d6e98", "#161f36");
    ctx.fillRect(-480, -490, 960, 960);
    for (let y = -500; y < 500; y += 37) {
      for (let x = -500; x < 500; x += 34) {
        ctx.fillStyle = "rgba(10,15,24," + (rand() * 0.27) + ")";
        ctx.fillRect(x + 1, y + 1, 32, 35);
        ctx.strokeStyle = "#030d23";
        ctx.lineWidth = 1.15;
        ctx.strokeRect(x, y, 34, 37);
        ctx.strokeStyle = "#ffffff55";
        ctx.lineWidth = 0.9;
        ctx.strokeRect(x + 1, y + 1, 32, 35);
        ctx.fillStyle = "#050e2955";
        ctx.fillRect(x + 3, y + 4, 9, 19);
        ctx.fillRect(x + 15, y + 11, 13, 19);
      }
    }
    ctx.restore();
    circle(0, -7, 474, null, "#dcfcff", 2);
  });

  print("diffusion", "#e0e5fe", () => {
    ctx.rotate(-0.13);
    for (let i = 0; i < 210; i++) {
      const f = i / 210;
      const pts = [];
      for (let x = -530; x <= 530; x += 3) {
        const s = x + f * 320;
        const peak = (t, q) => exp(-((s - t) ** 2) / q);
        const h = 248 * peak(52, 3100) + 142 * peak(150, 8700) + 84 * peak(339, 1600)
          + 100 * peak(423, 800) + 140 * peak(240, 3100);
        const y = f * 420 - 60 - h * (0.82 + sin(f * 8 + 1) * 0.22)
          + sin(s / 42 + f * 7) * 22 + (rand() - 0.5) * 22 * abs(sin(f * 3));
        pts.push([x, y]);
      }
      ctx.beginPath();
      ctx.moveTo(...pts[0]);
      for (const p of pts) ctx.lineTo(...p);
      ctx.strokeStyle = linear(-420, 0, 420, 0, "#a5baff", "#283bee", "#7c47d0", "#dc88ec", "#7c52f8");
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
  });

  print("spade", "#150f14", () => {
    for (let i = 0; i < 120; i++) {
      const f = i / 120, r = 470 * (1 - f) ** 1.4;
      ctx.save();
      ctx.rotate(f * 1.15 - 0.82);
      ctx.translate(40 * f, 0);
      ctx.strokeStyle = "hsl(" + (10 + f * 25) + " 100% " + (55 + 28 * f) + "%)";
      ctx.lineWidth = 2.7;
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
  });

  print("sgm", "#081f2f", () => {
    ctx.rotate(-0.18);
    for (let i = 0; i < 190; i++) {
      const y = (rand() - 0.5) * 900;
      const pts = [];
      for (let x = -600; x < 600; x += 3) {
        const radius = 120, d = hypot(x, y);
        const a = atan2(y, x), r = 0.5 * (d + sqrt(d * d + 4 * radius ** 2));
        pts.push([r * cos(a) - 90, r * sin(a) + Math.max(0, x / 390) * 52 * sin(x * 0.018 + abs(y / 180))]);
      }
      const ink = linear(-450, 0, 450, 0, "#11648b", "#26cacc", "#fefba2", "#02b2d7", "#1677b0");
      line(pts, ink, 0.35 + rand() * 1.4);
    }
    circle(-90, 0, 112, "#e3fff1");
  });

  print("avatars", "#fae2d7", () => {
    for (let i = 32; i >= 0; i--) {
      ctx.save();
      ctx.translate(-160 + i * 10, -38 + i * 2);
      ctx.scale(1 - i * 0.009, 1 - i * 0.009);
      const profile = new Path2D("M-245 420 Q-108 287 -153 183 C-237 83 -233 -170 -81 -211"
        + " Q123 -272 153 -67 Q169 -33 152 -7 L199 66 Q205 79 165 81 Q157 91 166 106"
        + " L145 116 Q175 132 147 139 Q148 192 114 191 L47 188 Q18 272 106 419Z");
      ctx.strokeStyle = linear(-150, -160, 137, 180, "#ed4922", "#a73151", "#222080");
      ctx.lineWidth = 2.3;
      ctx.stroke(profile);
      ctx.restore();
    }
  });

  print("salman", "#dee6cd", () => {
    ctx.textAlign = "center";
    const letters = "lAnguAgeM0delΣσβ01*";
    for (let j = -16; j <= 16; j++) {
      for (let i = -19; i <= 19; i++) {
        const x = i * 28, y = j * 28;
        const w = exp(-(x * x + y * y) / 86000);
        ctx.save();
        ctx.translate(x + 60 * w * sin(y / 90), y + 122 * w * sin(x / 97));
        ctx.rotate(-0.1 + w * sin(x / 97 + 0.95));
        ctx.font = (14 + 24 * w) + "px Georgia";
        ctx.fillStyle = rand() < 0.17 ? "#2b49ed" : "#14230b";
        ctx.fillText(letters[Math.floor(rand() * letters.length)], 0, 0);
        ctx.restore();
      }
    }
  });

  print("sagman", "#edf0f3", () => {
    ctx.rotate(-0.28);
    const nodes = [];
    for (let i = 0; i < 175; i++) {
      const t = rand() * tau, r = 210 + 160 * (rand() + rand() - 1);
      const x = r * cos(t) * 1.27, y = r * sin(t) * 0.86;
      for (const p of nodes) {
        if (hypot(x - p[0], y - p[1]) < 91) line([p, [x, y]], "#2b467888", 1);
      }
      nodes.push([x, y]);
    }
    for (const [x, y] of nodes) {
      circle(x, y, rand() * 8 + 2, rand() < 0.12 ? "#f14a14" : rand() < 0.65 ? "#2145fa" : "#19194d");
    }
  });

  print("copper", "#32201d", () => {
    ctx.rotate(-0.48);
    for (let i = -6; i <= 6; i++) {
      const y = 98 * i;
      ctx.fillStyle = linear(-320, y - 150, -320, y + 60, "#411812", "#f8a667", "#ffebc9",
        "#682318", "#140b08", "#8d3418", "#e5ae83", "#3e180b", "#140e0b");
      ctx.beginPath();
      ctx.moveTo(-800, 700);
      for (let x = -800; x < 800; x += 3) ctx.lineTo(x, y - (1 - tanh((x - 50 * i) * 0.009)) * 68);
      ctx.lineTo(800, 700);
      ctx.fill();
    }
  });

  print("vials", "#badbd9", () => {
    ctx.rotate(-0.32);
    for (let i = -4; i < 5; i++) {
      for (let j = -4; j < 5; j++) {
        const x = j * 153 + i % 2 * 76, y = i * 136;
        ctx.save();
        ctx.translate(x, y);
        circle(0, 0, 73, colors(ctx.createRadialGradient(-15, -12, 0, 0, 0, 72),
          ["#cfeaed", "#448d97", "#f3ffff", "#275c71", "#9cddf2", "#15445b", "#d0f0ec"]));
        circle(0, 0, 67, linear(-42, -43, 39, 49,
          "#225972", "#ecfafd", "#73b7cf", "#0c5467", "#c9f9ff", "#3d7d85"));
        circle(0, 0, 54, colors(ctx.createRadialGradient(-20, -5, 0, 0, 0, 56),
          ["#bbdce1", "#cef4f4", "#5d9da4", "#164854", "#cfeded"]));
        circle(-23, -30, 4, "white");
        circle(0, 0, 61, null, "white", 1.2);
        ctx.restore();
      }
    }
  });

  print("hair", "#eee8dc", () => {
    ctx.rotate(0.5);
    for (let i = 0; i < 560; i++) {
      const y = rand() * 970 - 485, t = rand(), pts = [];
      for (let x = -630; x <= 630; x += 7) {
        pts.push([x, y * 0.84 + 78 * sin(x * 0.006 + t * 6) + y * 0.31 * sin(x * 0.008 + 1.2 * t)]);
      }
      line(pts, "#56362883", 0.8 * rand() + 0.25);
    }
    const hair = [];
    for (let x = -600; x <= 600; x += 4) hair.push([x, 105 * cos(x * 0.006 - 1) - 17]);
    line(hair, "#d3280d", 5);
  });

  print("forecasting", "#191939", () => {
    ctx.rotate(-0.18);
    for (let n = 0; n < 125; n++) {
      let dy = 0;
      const pts = [];
      for (let i = -420; i <= 705; i += 5) {
        dy = dy * 0.92 + (rand() - 0.5) * 18;
        const y = 31 * sin(i * 0.031) + 26 * cos(i * 0.008) + sin(i * 0.21) * 5
          + dy * Math.max(i, 0) / 330 + (n - 62) * Math.max(i, 0) * 0.008;
        pts.push([i - 130, y]);
      }
      line(pts, n < 41 ? "#e0a9ff8a" : n < 83 ? "#e7fbff8a" : "#3d82ff8a", 1.4);
    }
    line([[-130, -400], [-130, 370]], "#FFFFFF", 2);
    circle(-130, 26, 10, "#ffffff");
  });

  return cards;
}

build().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
