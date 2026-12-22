/* The theatre on the landing screen: layout, cloth curtain (WebGL), arch lights and dust. */
window.TalkiesLanding = opening => {
  if (!opening) return null;
  const $ = s => opening.querySelector(s);
  const drape = $('[data-drape]');
  const lights = $('[data-lights]');
  const ctx = lights.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const tallView = matchMedia('(max-aspect-ratio: 7/10)');
  const clamp = v => Math.min(1, Math.max(0, v));
  let arch, W, H, raf = 0, began = 0, torn = 0, last = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  /* ---------- curtain ---------- */
  const gl = drape.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  let uniforms, ready = false;
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const initCurtain = () => {
    if (!gl) { opening.classList.add('no-gl'); return; }
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER,
      'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec2 v;
      uniform sampler2D cloth;
      uniform float open, time, reach, light;
      void main(){
        float side = step(.5, v.x);
        float s = mix(v.x, 1. - v.x, side) * 2.;            // 0 at the wall, 1 at the centre seam
        float q = clamp(open * 1.45 - .45 * v.y, 0., 1.);   // the rail pulls first, the hem follows
        q = q * q * (3. - 2. * q);
        float swing = q * (1. - q) * 4.;
        float w = mix(1.004, .07, q) + swing * .035 * sin(v.y * 7. - time * 5.) * v.y;
        if (s > w) discard;
        float u = s / w;
        float folds = u * 6.2832 * 6.;
        float breath = sin(v.y * 2.6 + time * .8 + u * 9.) * .0035 * v.y;
        float t = u + sin(folds + v.y * 2.) * .014 * q + breath;
        float x = mix(.5 - reach + t * reach, .5 + reach - t * reach, side);
        float hem = .004 * sin(folds * .5 + time * .9) * v.y;
        vec3 c = texture2D(cloth, vec2(x, clamp(v.y + hem, 0., 1.))).rgb;
        c *= 1. + .05 * sin(time * .8 + u * 9. + v.y * 2.6);        // light sliding over the folds
        c *= mix(1., .7 + .45 * sin(folds + v.y * 2.), q * .75);    // folds deepen as it gathers
        c *= 1. - .55 * smoothstep(.95, 1., u);                     // turned edge
        float a = smoothstep(0., .006, w - s);
        gl_FragColor = vec4(c * light * a, a);
      }`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { opening.classList.add('no-gl'); return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    uniforms = Object.fromEntries(['open', 'time', 'reach', 'light'].map(n => [n, gl.getUniformLocation(program, n)]));
    const cloth = new Image();
    cloth.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      // Opened straight from disk, browsers refuse this read: use the plain curtain that lifts instead.
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cloth); }
      catch { opening.classList.add('no-gl'); return; }
      for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      ready = true;
      if (opening.open) drawCurtain(0, 0, 1);
    };
    cloth.src = 'assets/art/landing-curtain.webp';
  };
  const drawCurtain = (time, open, light) => {
    if (!ready || !arch) return;
    gl.viewport(0, 0, drape.width, drape.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.open, open);
    gl.uniform1f(uniforms.light, light);
    gl.uniform1f(uniforms.reach, Math.min(.42, drape.width / drape.height / (1376 / 768) / 2));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /* ---------- layout ---------- */
  const layout = () => {
    const vw = opening.clientWidth, vh = opening.clientHeight;
    if (!vw || !vh) return;
    const tall = tallView.matches;
    arch = window.TALKIES_ARCH[tall ? 'tall' : 'wide'];
    const ratio = tall ? 768 / 1376 : 1376 / 768;
    W = Math.max(vw, vh * ratio) * 1.02;
    H = W / ratio;
    const [x0, y0, x1, y1] = arch.box;
    const sx = (vw - W) / 2;
    const sy = (vh - H) * .5;
    const bw = (x1 - x0) * W, bh = (y1 - y0) * H, by = y0 * H;
    const push = Math.max(vw / bw, vh / bh) * 1.4;
    const contentTop = sy + by + bh * (tall ? .1 : .13);
    const set = (k, val) => opening.style.setProperty(k, val);
    set('--sx', `${sx}px`); set('--sy', `${sy}px`); set('--sw', `${W}px`); set('--sh', `${H}px`);
    set('--bx', `${x0 * W}px`); set('--by', `${by}px`); set('--bw', `${bw}px`); set('--bh', `${bh}px`);
    set('--ox', `${(x0 + x1) * 50}%`); set('--oy', `${(y0 + y1) * 50}%`);
    set('--push-s', push.toFixed(3));
    set('--push-x', '0px');
    set('--push-y', `${vh / 2 - (sy + by + bh / 2)}px`);
    set('--cy', `${contentTop}px`); set('--ch', `${bh * (tall ? .92 : .75)}px`);
    set('--tw', `${Math.min(vw - 32, bh * (tall ? 1.2 : 1.04), 660)}px`);
    // The heads stay just above the stage floor, clear of the buttons.
    const crowd = Math.max(vw, 620);
    const seen = Math.max(70, vh - (sy + by + bh) + bh * .045);
    set('--aud-crop', Math.max(0, .2994 - seen / crowd).toFixed(4));
    const density = Math.min(devicePixelRatio || 1, 2);
    drape.width = Math.round((bw + 8) * density);
    drape.height = Math.round((bh + 8) * density);
    lights.width = Math.round(W * Math.min(density, 1.5));
    lights.height = Math.round(H * Math.min(density, 1.5));
    if (!raf) { drawCurtain(0, 0, 1); drawLights(9, 0); }
  };

  /* ---------- arch lights and dust ---------- */
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const g = glow.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,246,214,1)');
  grad.addColorStop(.16, 'rgba(255,214,130,.85)');
  grad.addColorStop(.45, 'rgba(255,160,60,.25)');
  grad.addColorStop(1, 'rgba(255,140,40,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const motes = Array.from({ length: 34 }, () => ({
    x: Math.random(), y: Math.random(), s: .4 + Math.random() * .9, a: Math.random() * 6.28, v: .008 + Math.random() * .018
  }));
  const drawLights = (time, show) => {
    if (!arch) return;
    const w = lights.width, h = lights.height, n = arch.pts.length;
    const [x0, y0, x1, y1] = arch.box;
    const unit = (x1 - x0) * w;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    arch.pts.forEach(([x, y], i) => {
      const fromTop = Math.min(i, n - 1 - i) / (n / 2);          // both sides light from the lotus down
      const struck = clamp((time - .35 - fromTop * .8) * 6);
      const flash = struck * Math.max(0, 1 - (time - .35 - fromTop * .8) * 1.4);
      const chase = Math.pow(.5 + .5 * Math.sin(fromTop * 9 - time * 2.4), 6);
      const level = struck * (.38 + .5 * chase) + flash * .7;
      const size = unit * (.085 + .05 * chase + .07 * flash);
      ctx.globalAlpha = Math.min(1, level) * (1 - show * .55);
      ctx.drawImage(glow, x * w - size / 2, y * h - size / 2, size, size);
    });
    const dust = clamp((time - 1) / 1.5);
    motes.forEach(m => {
      const y = (m.y - time * m.v + 10) % 1;
      const x = m.x + Math.sin(time * .35 + m.a) * .03;
      const size = unit * .012 * m.s;
      ctx.globalAlpha = dust * (.25 + .35 * show) * Math.sin(y * Math.PI) * (.6 + .4 * Math.sin(time * 1.3 + m.a));
      ctx.drawImage(glow, (x0 + x * (x1 - x0)) * w, (y0 + y * (y1 - y0)) * h, size, size);
    });
    ctx.globalAlpha = 1;
  };

  /* ---------- loop ---------- */
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if (now - last < 15) return;
    last = now;
    const time = (now - began) / 1000;
    const since = torn ? (now - torn) / 1000 : 0;
    const open = clamp((since - .55) / 1.9);
    drawCurtain(time, open, 1 - .3 * clamp((since - .3) / .6));
    drawLights(time, clamp((since - .3) / .8));
    pointer.x += (pointer.tx - pointer.x) * .08;
    pointer.y += (pointer.ty - pointer.y) * .08;
    const float = torn ? 0 : 1;
    const style = opening.style;
    style.setProperty('--ry', `${(pointer.x * 9 + Math.sin(time * .9) * 2.2 * float).toFixed(2)}deg`);
    style.setProperty('--rx', `${(-pointer.y * 7 + Math.cos(time * .7) * 1.6 * float).toFixed(2)}deg`);
    style.setProperty('--px', `${(-pointer.x * 5).toFixed(2)}px`);
    style.setProperty('--py', `${(-pointer.y * 3).toFixed(2)}px`);
    style.setProperty('--ax', `${(-pointer.x * 18).toFixed(2)}px`);
  };
  opening.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || torn) return;
    pointer.tx = event.clientX / opening.clientWidth * 2 - 1;
    pointer.ty = event.clientY / opening.clientHeight * 2 - 1;
  });
  addEventListener('resize', () => { if (opening.open && !torn) layout(); });
  initCurtain();

  return {
    start() {
      torn = 0;
      pointer.tx = pointer.ty = 0;
      layout();
      opening.classList.add('is-lit');
      if (calm.matches) return;
      began = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    tear() { torn = performance.now(); pointer.tx = pointer.ty = 0; },
    stop() { cancelAnimationFrame(raf); raf = 0; }
  };
};
