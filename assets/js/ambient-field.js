(() => {
  "use strict";

  const tau = 2 * Math.PI;
  const { cos, sin } = Math;

  // Parameters u and v travel along and around each surface. Positive z is nearer.
  const surfaces = [
    {
      sample(u, v) {
        const a = 2 * u - 1, b = 2 * v - 1;
        const h = 0.55 * sin(3.9 * a + 2.2 * b) * cos(1.35 * b) + 0.18 * sin(4.8 * b + 0.5);
        return [a * 0.96 + b * 0.29 - 0.04, b * 0.32 - h * 0.77 - 0.29 * a - 0.03, b * 0.6 + h * 0.3];
      }
    },
    {
      scale: 0.9,
      sample(u, v) {
        const t = u * tau, s = v * tau;
        const w = 0.30 + 0.13 * cos(t * 3 + 0.3);
        const a = s + t;
        const r = 0.62 + w * cos(a) + 0.055 * cos(3 * t);
        const x = r * cos(t);
        const y = r * sin(t);
        const z = w * sin(a) + 0.43 * cos(2 * t - 0.24);
        return [0.92 * x + 0.4 * y, -0.26 * x + 0.40 * y - 0.59 * z, 0.6 * y + 0.75 * z];
      }
    },
    {
      scale: 0.84,
      sample(u, v) {
        const t = u * tau, s = v * tau + t * 2;
        const x = (sin(t) + 2 * sin(2 * t)) * 0.265;
        const y = (cos(t) - 2 * cos(2 * t)) * 0.265;
        const z = -0.34 * sin(3 * t);
        const dx = cos(t) + 4 * cos(2 * t), dy = -sin(t) + 4 * sin(2 * t);
        const l = Math.hypot(dx, dy);
        const r = 0.215 + 0.035 * cos(3 * t);
        return [x + r * cos(s) * dy / l, (y - r * cos(s) * dx / l + 0.065) * 0.88, z + r * sin(s)];
      }
    }
  ];

  // Retain the long strands of the parameter grid. A small proportion of the
  // points drift away from the surface, like dispersed ink around an etching.
  function sampleField(surface, columns, rows) {
    let seed = 91237;
    function random() {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
      return seed / 4294967296;
    }
    const size = surface.scale || 1;
    const data = new Float32Array(columns * rows * 4);
    let i = 0;
    for (let j = 0; j < rows; j++) {
      const shift = random();
      for (let k = 0; k < columns; k++) {
        const u = (k + shift + 0.12 * random()) / columns;
        const v = (j + 0.055 * random()) / rows;
        const [x, y, z] = surface.sample(u, v);
        const spread = random() ** 11;
        const d = spread * 0.74;
        data[i++] = size * x + (random() - 0.5) * d;
        data[i++] = size * y + (random() - 0.5) * d;
        data[i++] = size * z + (random() - 0.5) * d;
        data[i++] = size * (0.62 + 0.72 * random()) * (1 - spread * 0.41);
      }
    }
    return data;
  }

  const vertexSource = `
    attribute vec4 aFrom, aTo;
    uniform vec2 uSize, uCenter, uFade, uBend;
    uniform vec3 uPointer;
    uniform float uPhase, uScale, uDpr, uMix, uReach;
    varying vec4 vInk;
    void main() {
      // The left edge leads, with all strands settling together at the end.
      float delay = clamp(0.62 * aFrom.x + 0.2 * aFrom.y, -0.8, 0.8);
      vec4 p = mix(aFrom, aTo, uMix - delay * uMix * (1. - uMix));
      float a = 0.115 * sin(uPhase);
      float b = 0.09 * sin(1.5 * uPhase);
      p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
      p.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.yz;
      p.y += 0.04 * sin(2. * uPhase + p.x * 3.6 + p.z * 3.);
      vec2 pos = uCenter + p.xy * uScale / (1. - p.z * 0.15);

      // Bend the existing strands together, with zero slope at the edge.
      float depth = smoothstep(-0.74, 0.58, p.z);
      vec2 q = (pos - uPointer.xy) / uReach;
      float k = max(0., 1. - dot(q, q));
      float weight = k * k * uPointer.z * (0.78 + 0.25 * depth);
      pos += weight * uReach * (uBend + vec2(0.08 * q.y, -0.22 * q.x));

      float diameter = (1.03 + 1.5 * depth) * p.w * clamp(uScale / 389., 0.65, 1.35);
      vec3 color = mix(vec3(0.35, 0.64, 1.), vec3(0.007, 0.1, 0.73), depth);
      // Catch the light along the lifted crest without outlining the cursor.
      float glint = weight * smoothstep(-0.52, 0.28, q.x - 0.68 * q.y);
      color = mix(color, vec3(0.18, 0.46, 1.), glint * 0.87);
      vInk = vec4(color, (0.29 + 0.54 * depth) * p.w);
      vInk.a *= smoothstep(uFade.x, uFade.y, pos.x / uSize.x);
      vInk.a *= smoothstep(0., 26., pos.y);
      gl_Position = vec4((pos / uSize - 0.5) * vec2(2., -2.), 0., 1.);
      gl_PointSize = (diameter + 0.65) * uDpr;
    }`;
  const fragmentSource = `
    precision mediump float;
    varying vec4 vInk;
    void main() {
      vec2 p = gl_PointCoord * 2. - 1.;
      gl_FragColor = vec4(vInk.rgb, vInk.a * (1. - smoothstep(0.32, 1., length(p))));
    }`;

  // Upload the next surface only when the transition starts. Animation and
  // pointer deformation stay on the GPU between frames.
  function gpuRenderer(canvas) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(1, 1, 1, 1);
    const buffers = ["aFrom", "aTo"].map(name => {
      const buffer = gl.createBuffer();
      const index = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, 4, gl.FLOAT, false, 0, 0);
      return buffer;
    });
    const loc = name => gl.getUniformLocation(program, name);
    const size = loc("uSize"), center = loc("uCenter"), ratio = loc("uDpr"), radius = loc("uScale");
    const fade = loc("uFade"), reach = loc("uReach");
    const cursor = loc("uPointer"), clock = loc("uPhase"), mix = loc("uMix"), bend = loc("uBend");
    let count;
    return {
      dense: true,
      set(from, to) {
        count = to.length / 4;
        buffers.forEach((buffer, i) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, i ? to : from, gl.STATIC_DRAW);
        });
      },
      resize() {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(size, width, height);
        gl.uniform2f(center, centerX, centerY);
        // Reserve a wider quiet zone for the text on small laptops.
        if (compact) gl.uniform2f(fade, -1, 0);
        else if (width <= 1150) gl.uniform2f(fade, 0.44, 0.62);
        else gl.uniform2f(fade, 0.38, 0.56);
        gl.uniform1f(ratio, dpr);
        gl.uniform1f(radius, scale);
        gl.uniform1f(reach, hoverRadius);
      },
      draw(blend, phase) {
        gl.uniform1f(clock, phase);
        gl.uniform1f(mix, blend);
        gl.uniform2f(bend, pointer.dx, pointer.dy);
        gl.uniform3f(cursor, pointer.x, pointer.y, pointer.strength);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS, 0, count);
      }
    };
  }

  // Use a smaller set of points on machines without WebGL.
  function cpuRenderer(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    let a, b;
    return {
      set(from, to) { a = from; b = to; },
      resize() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); },
      draw(blend, phase) {
        ctx.clearRect(0, 0, width, height);
        const sway = 0.12 * sin(phase);
        const size = Math.max(1.25, scale / 150);
        for (let i = 0; i < b.length; i += 4) {
          const delay = Math.max(-0.8, Math.min(0.8, 0.62 * a[i] + 0.2 * a[i+1]));
          const amount = blend - delay * blend * (1 - blend);
          const u = a[i] + amount * (b[i] - a[i]);
          const v = a[i+1] + amount * (b[i+1] - a[i+1]);
          const z = a[i+2] + amount * (b[i+2] - a[i+2]);
          const s = scale / (1 - z * 0.15);
          let x = centerX + (u + sway * z) * s;
          let y = centerY + (v + 0.04 * sin(phase * 2 + 3.6 * u + z * 3)) * s;
          const r = size * (a[i+3] + amount * (b[i+3] - a[i+3])) * (1 + z * 0.6);
          if (pointer.strength > 0.001) {
            const dx = (x - pointer.x) / hoverRadius, dy = (y - pointer.y) / hoverRadius;
            const k = Math.max(0, 1 - dx * dx - dy * dy);
            const weight = k * k * pointer.strength * hoverRadius;
            x += weight * (pointer.dx + 0.08 * dy);
            y += weight * (pointer.dy - 0.22 * dx);
          }
          ctx.fillStyle = z > 0 ? "#143ae7aa" : "#4274ff77";
          ctx.fillRect(x, y, r, r);
        }
      }
    };
  }

  const canvas = document.getElementById("ambient-field");
  if (!canvas) return;
  const pause = document.getElementById("motion-toggle");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, dx: 0, dy: 0, strength: 0, active: false };
  // A silent 4/4 rhythm at 64 beats per minute. Hold for six bars and
  // transition for two. Only count time when the artwork is in view.
  const barSeconds = 4 * 60 / 64;
  const holdSeconds = 6 * barSeconds, morphSeconds = 2 * barSeconds;
  const phraseSeconds = holdSeconds + morphSeconds;
  let width, height, dpr, scale, centerX, centerY, hoverRadius;
  let time = 0, pluck = 1, progress = 1, selected = 0, nextChange = holdSeconds;
  let lost = false, paused = false, visible = true, last = 0, frame = 0;
  const renderer = gpuRenderer(canvas) || cpuRenderer(canvas);
  if (!renderer) return;

  let compact;
  const samples = [];
  function points(index) {
    if (!samples[index]) {
      const dims = !renderer.dense ? [240, 76] : compact ? [444, 94] : [885, 142];
      samples[index] = sampleField(surfaces[index], ...dims);
    }
    return samples[index];
  }

  function draw() {
    const blend = 0.5 - 0.5 * cos(Math.PI * progress);
    renderer.draw(blend, tau * time / phraseSeconds);
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    const density = Math.min(devicePixelRatio || 1, 2);
    if (width === w && height === h && dpr === density) return;
    width = w;
    height = h;
    dpr = density;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    if (compact !== (width <= 800)) {
      compact = width <= 800;
      samples.length = 0;
      const previous = (selected + surfaces.length - 1) % surfaces.length;
      renderer.set(points(progress === 1 ? selected : previous), points(selected));
    }
    // Let the surface continue off the edge, leaving the type in the quiet area.
    centerX = width * (compact ? 0.53 : 0.758);
    centerY = height * (compact ? 0.53 : 0.5);
    scale = compact ? Math.min(width * 0.53, height * 0.58)
                    : Math.min(width * 0.424, height * 0.65);
    // Cap the interaction in CSS pixels, independent of the surface or screen size.
    hoverRadius = Math.max(44, Math.min(82, scale * 0.17));
    renderer.resize();
    draw();
  }

  function advance() {
    const current = points(selected);
    selected = (selected + 1) % surfaces.length;
    renderer.set(current, points(selected));
    progress = (time - nextChange) / morphSeconds;
    nextChange += phraseSeconds;
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const moving = Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.5;
    const busy = moving || Math.abs(Number(pointer.active) - pointer.strength) > 0.01 || progress < 1 || pluck < 1;
    if (now - last < (busy && renderer.dense ? 15 : 32)) return;
    const dt = Math.min(0.15, (now - last) / 1000);
    last = now;
    time += dt;
    if (time >= nextChange) advance();
    else progress = Math.min(1, progress + dt / morphSeconds);
    // The lag between the pointer and its target gives the fold a direction.
    const follow = 1 - Math.exp(-dt * 14);
    pointer.x += (pointer.tx - pointer.x) * follow;
    pointer.y += (pointer.ty - pointer.y) * follow;
    const x = pointer.tx - pointer.x, y = pointer.ty - pointer.y;
    const drag = 0.16 / Math.max(30, Math.hypot(x, y));
    pluck = Math.min(1, pluck + dt / 1.2);
    const lift = sin(tau * pluck) * (1 - pluck) ** 2;
    pointer.dx = x * drag;
    pointer.dy = y * drag * 0.65 - 0.18 - 0.24 * lift;
    pointer.strength += (Number(pointer.active || pluck < 0.3) - pointer.strength) * (1 - Math.exp(-dt * 9));
    if (!pointer.active && pointer.strength < 0.001) pointer.strength = 0;
    draw();
  }

  // A short moving bundle of contours uses a small transparent canvas. The
  // tail catches up with the cursor, so no animation runs while reading.
  function installTrace() {
    const layer = document.createElement("canvas");
    const ctx = layer.getContext("2d");
    if (!ctx) return;
    layer.id = "pointer-trace";
    layer.setAttribute("aria-hidden", "true");
    layer.hidden = true;
    canvas.parentNode.after(layer);

    const half = 172;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    layer.width = layer.height = Math.round(2 * half * density);
    layer.style.width = layer.style.height = 2 * half + "px";
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.lineCap = ctx.lineJoin = "round";

    const path = Array.from({ length: 26 }, () => ({ x: 0, y: 0, arc: 0 }));
    const head = path[0], tail = path[path.length - 1];
    let request = 0, previous = 0, lastMove = -Infinity;
    let opacity = 0, intensity = 0, light = false;

    function stop() {
      cancelAnimationFrame(request);
      request = 0;
      lastMove = -Infinity;
      opacity = 0;
      layer.hidden = true;
    }

    function paint(now) {
      const dt = Math.min(48, Math.max(1, now - previous));
      previous = now;
      const follow = dt / (dt + 9);
      let distance = 0;
      for (let i = 1; i < path.length; i++) {
        const p = path[i], prev = path[i - 1];
        p.x += (prev.x - p.x) * follow;
        p.y += (prev.y - p.y) * follow;
        distance += Math.hypot(p.x - prev.x, p.y - prev.y);
        p.arc = distance;
      }
      if (distance < 1) return stop();

      // Keep fast gestures within the same footprint. A slow move draws finer lines.
      const scale = Math.min(1, 148 / distance);
      // Ease out on a sharp reversal, where the marks would overlap.
      const chord = Math.hypot(tail.x - head.x, tail.y - head.y);
      const energy = Math.min(1, distance / 86) * Math.sqrt(chord / distance);
      opacity += (intensity - opacity) * (1 - Math.exp(-dt / 65));
      const x = Math.round(head.x) - half, y = Math.round(head.y) - half;
      layer.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      ctx.clearRect(0, 0, half * 2, half * 2);
      const fade = ctx.createRadialGradient(half, half, 0, half, half, distance * scale);
      const ink = light ? "238,245,255" : "32,69,238";
      fade.addColorStop(0, "rgba(" + ink + ",0)");
      fade.addColorStop(0.26, "rgba(" + ink + ",0.82)");
      fade.addColorStop(0.62, "rgba(" + ink + ",0.42)");
      fade.addColorStop(1, "rgba(" + ink + ",0)");
      ctx.strokeStyle = fade;
      ctx.globalAlpha = opacity * energy;
      const twist = 0.25 + 0.42 * sin(now * 0.002);
      for (let row = -4; row <= 4; row++) {
        ctx.beginPath();
        ctx.lineWidth = row % 2 ? 1.35 : 0.85;
        ctx.setLineDash(row % 2 ? [0.5, 3.3] : []);
        ctx.moveTo(half, half);
        for (let i = 1; i < path.length; i++) {
          const p = path[i];
          const a = path[Math.max(0, i - 2)], b = path[Math.min(path.length - 1, i + 2)];
          const arc = Math.PI * p.arc / distance;
          const spread = 6 * sin(2 * arc) + row * 5.3 * cos(arc * 1.07 + twist);
          const offset = energy * sin(arc) * spread / Math.max(1, b.arc - a.arc);
          ctx.lineTo(half + scale * (p.x - head.x) - (b.y - a.y) * offset,
            half + scale * (p.y - head.y) + (b.x - a.x) * offset);
        }
        ctx.stroke();
      }
      layer.hidden = false;
      request = requestAnimationFrame(paint);
    }

    function track(event) {
      if (paused || reduced.matches || lost || event.pointerType !== "mouse" || event.buttons) return;
      if (event.target.closest("header, dialog, button, a, summary, input, label, img")) {
        intensity = 0;
        return;
      }
      const now = performance.now();
      if (Math.hypot(event.clientX - head.x, event.clientY - head.y) > 260) stop();
      if (!request && now - lastMove < 120) {
        for (const point of path) {
          point.x = head.x;
          point.y = head.y;
        }
        previous = lastMove;
        request = requestAnimationFrame(paint);
      }
      lastMove = now;
      head.x = event.clientX;
      head.y = event.clientY;
      light = !!event.target.closest("#contact, footer");
      intensity = event.target.closest("h1,h2,h3,h4,p,li,figcaption") ? 0.24 : 0.64;
      if (event.target === canvas) intensity *= compact ? 0.18 : Math.min(1, Math.max(0.32, (0.65 - head.x / width) * 4.5));
    }
    document.addEventListener("pointermove", track, { passive: true });
    document.addEventListener("pointerleave", stop);
    document.addEventListener("visibilitychange", stop);
    document.addEventListener("pointerdown", stop, { passive: true });
    window.addEventListener("scroll", stop, { passive: true });
    window.addEventListener("blur", stop);
    reduced.addEventListener("change", stop);
    pause.addEventListener("click", stop);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    pause.hidden = reduced.matches || lost;
    pause.classList.toggle("paused", paused);
    pause.title = paused ? "Resume background motion" : "Pause background motion";
    document.getElementById("motion-label").textContent = pause.title;
    pointer.active = false;
    if (reduced.matches) {
      progress = pluck = 1;
      pointer.strength = 0;
      draw();
    } else if (!paused && !lost && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function move(event) {
    if (!frame || !event.isPrimary) return;
    if (event.target !== canvas) {
      release();
      return;
    }
    const box = canvas.getBoundingClientRect();
    pointer.tx = event.clientX - box.left;
    pointer.ty = event.clientY - box.top;
    if (pointer.strength < 0.01) {
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
    }
    pointer.active = true;
    if (event.type === "pointerdown") pluck = 0;
  }
  function release() { pointer.active = false; }
  const hero = canvas.closest(".hero");
  hero.addEventListener("pointermove", move, { passive: true });
  hero.addEventListener("pointerdown", move, { passive: true });
  hero.addEventListener("pointerup", event => { if (event.pointerType !== "mouse") release(); });
  hero.addEventListener("pointercancel", release);
  hero.addEventListener("pointerleave", release);
  window.addEventListener("blur", release);
  window.addEventListener("scroll", release, { passive: true });
  pause.addEventListener("click", () => { paused = !paused; updateMotion(); });
  document.addEventListener("visibilitychange", updateMotion);
  reduced.addEventListener("change", updateMotion);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    }).observe(canvas);
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", () => {
    lost = true;
    updateMotion();
    canvas.parentElement.classList.remove("is-live");
  });
  resize();
  installTrace();
  canvas.parentElement.classList.toggle("is-gpu", !!renderer.dense);
  canvas.parentElement.classList.add("is-live");
  updateMotion();
})();
