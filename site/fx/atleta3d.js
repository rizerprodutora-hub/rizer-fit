// Rizer Fit · fundo 3D da entrada: um atleta musculoso de partículas fazendo agachamento, levantamento terra e supino.
// O corpo é feito de volumes (elipsoides no tronco, cápsulas com bojo nos membros) e cada partícula mora num ponto fixo
// da superfície de um volume. A pose move um esqueleto simples (com IK de braço e perna) e as partículas vão junto.
// Leve de propósito: o three.js só é baixado depois que a página carregou e o navegador ficou ocioso, pausa com a aba
// escondida, respeita prefers-reduced-motion e reduz partículas sozinho se o aparelho estiver sofrendo.

const tela = document.getElementById('fx3d');
if (tela && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const depois = () => (window.requestIdleCallback || ((f) => setTimeout(f, 150)))(() => iniciar().catch(() => { tela.style.display = 'none'; }), { timeout: 1500 });
  if (document.readyState === 'complete') depois(); else addEventListener('load', depois, { once: true });
}

// medidas do atleta (metros)
const BRACO = .31, ANTE = .33, COXA = .45, PERNA = .44, OMB_U = .43, OMB_Z = .2, QUA_Z = .095;

// Volumes do corpo.
// tronco, no sistema do tronco (ao longo da coluna, para a frente, para o lado):
//   ['eli', u, f, 0, meio-eixo u, f, lado]  peça única · ['eli2', u, f, lado, ...] peça em par (esquerda/direita)
// membros: ['cap', junta de, junta para, raio início, raio fim, bojo, onde fica o bojo (0..1), até onde vai (0..1)]
//          ['esf', junta, raio, deslocamento para fora]
const V = [
  ['eli', .34, .01, 0, .17, .12, .175],      // caixa torácica
  ['eli2', .37, .088, .085, .075, .055, .095], // peitoral
  ['eli2', .31, -.035, .128, .14, .075, .082], // dorsal (dá o V)
  ['eli', .15, .012, 0, .14, .1, .122],      // abdômen (cintura fina)
  ['eli', .0, -.005, 0, .1, .1, .15],        // pelve
  ['eli2', -.01, -.07, .075, .1, .075, .085], // glúteo
  ['eli', .47, -.03, 0, .06, .075, .14],     // trapézio
  ['eli', .55, .0, 0, .08, .058, .058],      // pescoço
  ['eli', .69, .02, 0, .115, .1, .085],      // cabeça
  ['esf', 'S', .086, .028],                  // deltoide
  ['cap', 'S', 'E', .063, .045, .017, .45, 1], // braço (bíceps/tríceps)
  ['cap', 'E', 'M', .053, .032, .01, .2, .84], // antebraço
  ['esf', 'M', .045, 0],                     // mão
  ['cap', 'Q', 'K', .102, .062, .02, .3, 1],  // coxa
  ['esf', 'K', .058, 0],                     // joelho
  ['cap', 'K', 'T', .056, .034, .022, .28, 1], // panturrilha
  ['cap', 'T', 'D', .042, .03, 0, 0, 1]       // pé
];

// Poses: [em cima, embaixo]. px/py = centro da pelve; a = inclinação da coluna (0 em pé, + para a frente);
// ank = tornozelo [x, y, lado]; kp/ep = para onde dobram joelho e cotovelo; bar = onde fica a barra; grip = meia pegada.
// x = frente do atleta, y = cima, z = lado. A barra fica sempre no eixo z.
const AG = { ank: [0, .08, .17], kp: [1, 0, .35], grip: .42, ep: [-.5, -1, .3], banco: 0 };
const TE = { ank: [-.02, .08, .12], kp: [1, 0, .15], grip: .25, ep: [-1, -.2, 0], banco: 0 };
const SU = { px: .28, py: .57, a: -1.5708, ank: [.7, .08, .3], kp: [.5, 1, .3], grip: .42, ep: [.25, -1, .5], banco: 1 };
const POSES = {
  // barra nas costas (em cima do trapézio), desce com o quadril para trás e o peito inclinado
  agachamento: [{ ...AG, px: 0, py: .93, a: .2, bar: { ref: 'nuca', d: [.45, -.11] } },
    { ...AG, px: -.22, py: .52, a: .72, bar: { ref: 'nuca', d: [.45, -.11] } }],
  // barra sai do chão rente à canela, braços esticados, quadril e ombro sobem juntos
  terra: [{ ...TE, px: 0, py: .93, a: -.03, bar: { ref: 'abs', d: [.11, .74] } },
    { ...TE, px: -.24, py: .56, a: 1.0, bar: { ref: 'abs', d: [.1, .225] } }],
  // deitado de costas no banco, cabeça para trás, pés no chão, pegada larga; barra desce até o peito e sobe esticada
  supino: [{ ...SU, bar: { ref: 'ombro', d: [0, .57] } }, { ...SU, bar: { ref: 'ombro', d: [.08, .165] } }]
};
const ORDEM = ['agachamento', 'terra', 'supino'];
// meio do conjunto (corpo + barra) em cada exercício: é para lá que a câmera olha, para nada ficar torto na tela
const MEIO = { agachamento: [-.02, .8], terra: [-.02, .8], supino: [0, .66] };

const mix = (a, b, k) => a + (b - a) * k;
const mixV = (A, B, k) => A.map((v, i) => mix(v, B[i], k));
function mixPose(A, B, k) {
  return { px: mix(A.px, B.px, k), py: mix(A.py, B.py, k), a: mix(A.a, B.a, k), ank: mixV(A.ank, B.ank, k), kp: A.kp, ep: A.ep,
    grip: A.grip, banco: A.banco, bar: { ref: A.bar.ref, d: mixV(A.bar.d, B.bar.d, k) } };
}

// IK de dois ossos: raiz R, alvo T, comprimentos l1 e l2, "pole" diz para onde a junta do meio dobra
function ik(R, T, l1, l2, pole) {
  let dx = T[0] - R[0], dy = T[1] - R[1], dz = T[2] - R[2];
  const d = Math.hypot(dx, dy, dz) || 1e-4; dx /= d; dy /= d; dz /= d;
  const D = Math.min(Math.max(d, Math.abs(l1 - l2) + .01), l1 + l2 - .002);
  const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pd = pole[0] * dx + pole[1] * dy + pole[2] * dz;
  let bx = pole[0] - dx * pd, by = pole[1] - dy * pd, bz = pole[2] - dz * pd; const bl = Math.hypot(bx, by, bz) || 1;
  bx /= bl; by /= bl; bz /= bl;
  return [[R[0] + dx * a + bx * h, R[1] + dy * a + by * h, R[2] + dz * a + bz * h], [R[0] + dx * D, R[1] + dy * D, R[2] + dz * D]];
}

function esqueleto(p) {
  const su = Math.sin(p.a), cu = Math.cos(p.a), P = [p.px, p.py, 0], u = [su, cu, 0], f = [cu, -su, 0];
  const tp = (a, b, c) => [P[0] + u[0] * a + f[0] * b, P[1] + u[1] * a + f[1] * b, c];
  const om = tp(OMB_U, -.01, 0), d = p.bar.d;
  const bar = p.bar.ref === 'nuca' ? tp(d[0], d[1], 0) : p.bar.ref === 'ombro' ? [om[0] + d[0], om[1] + d[1], 0] : [d[0], d[1], 0];
  const sk = { P, u, f, bar, banco: p.banco, S: [], E: [], M: [], Q: [], K: [], T: [], D: [] };
  for (let k = 0; k < 2; k++) {
    const s = k ? 1 : -1, S = tp(OMB_U, -.01, s * OMB_Z), Q = tp(-.03, 0, s * QUA_Z);
    const [E, M] = ik(S, [bar[0], bar[1], s * p.grip], BRACO, ANTE, [p.ep[0], p.ep[1], p.ep[2] * s]);
    const [K, T] = ik(Q, [p.ank[0], p.ank[1], s * p.ank[2]], COXA, PERNA, [p.kp[0], p.kp[1], p.kp[2] * s]);
    sk.S[k] = S; sk.E[k] = E; sk.M[k] = M; sk.Q[k] = Q; sk.K[k] = K; sk.T[k] = T; sk.D[k] = [T[0] + .17, T[1] - .05, T[2] + s * .02];
  }
  return sk;
}

async function iniciar() {
  const THREE = await import('https://unpkg.com/three@0.160.0/build/three.module.js');
  const celular = Math.min(innerWidth, innerHeight) < 700;
  const NC = celular ? 1800 : 2900, NB = celular ? 400 : 620, NE = celular ? 420 : 600, N = NC + NB + NE;

  const ren = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: false, powerPreference: 'low-power' });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, celular ? 1.75 : 2));
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 60);

  // ---- instâncias: cada volume (os em par viram dois) + a barra no fim
  const INST = [];
  V.forEach((v, i) => { if (v[0] === 'eli') INST.push({ v: i, s: 1 }); else INST.push({ v: i, s: -1 }, { v: i, s: 1 }); });
  const I_BAR = INST.length; INST.push({ v: -1, s: 1 });
  const COMP = { SE: BRACO, EM: ANTE, QK: COXA, KT: PERNA, TD: .18 };
  const area = (v) => {
    if (v[0] === 'esf') return 12.57 * v[2] * v[2];
    if (v[0] === 'cap') return 6.283 * ((v[3] + v[4]) / 2 + v[5] * .4) * COMP[v[1] + v[2]] * v[7];
    const a = v[4], b = v[5], c = v[6], q = 1.6; return 12.57 * Math.pow((Math.pow(a * b, q) + Math.pow(a * c, q) + Math.pow(b * c, q)) / 3, 1 / q);
  };
  const pesos = INST.slice(0, I_BAR).map((it) => area(V[it.v])), somaP = pesos.reduce((a, b) => a + b, 0);

  // ---- endereço fixo de cada partícula (embaralhado, para poder cortar o fim se o aparelho for fraco)
  const ordem = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
  const inst = new Int16Array(N), loc = new Float32Array(N * 3), eqB = new Float32Array(N * 3), eqP = new Float32Array(N * 3), jit = new Float32Array(N * 3);
  const cor = new Float32Array(N * 3), tam = new Float32Array(N), pos = new Float32Array(N * 3);
  const R = Math.random, g = () => (R() + R() + R() - 1.5) / 1.5;
  // no fundo branco a luz não soma: cores mais fechadas e mistura normal
  const claro = document.documentElement.classList.contains('claro'), K = (escuro, cl) => new THREE.Color(claro ? cl : escuro);
  const AZ = K('#5B73FF', '#2340F5'), AZ2 = K('#2340F5', '#1428C8'), BR = K('#ffffff', '#0A1470'), AM = K('#FFD60A', '#FFDA00'),
    LA = K('#FF9F0A', '#FFC400'), CZ = K('#9AA6C8', '#7D87A8'), c = new THREE.Color();
  const esfera = (rf) => { const th = R() * 6.283, cp = R() * 2 - 1, sp = Math.sqrt(1 - cp * cp); return [cp * rf, sp * Math.cos(th) * rf, sp * Math.sin(th) * rf]; };

  for (let n = 0; n < N; n++) {
    const i = ordem[n], o = i * 3;
    jit[o] = g(); jit[o + 1] = g(); jit[o + 2] = g();
    if (n < NC) { // corpo
      let k = R() * somaP, q = 0; while (q < pesos.length - 1 && (k -= pesos[q]) > 0) q++;
      inst[i] = q; const v = V[INST[q].v], rf = 1 - .13 * R() * R();
      let L;
      if (v[0] === 'cap') {
        const t = R(), th = R() * 6.283, r = (v[3] + (v[4] - v[3]) * t + v[5] * Math.exp(-(((t - v[6]) / .22) ** 2))) * rf;
        L = [t, Math.cos(th) * r, Math.sin(th) * r];
      } else L = esfera(rf);
      loc.set(L, o);
      c.copy(R() < .55 ? AZ : AZ2).lerp(BR, R() * R() * .45);
      tam[i] = .75 + R() * .7;
    } else if (n < NC + NB) { // barra e anilhas (eixo z)
      inst[i] = I_BAR; const s = R() < .5 ? -1 : 1, q = R();
      if (q < .3) { const a = R() * 6.283; loc.set([Math.cos(a) * .016, Math.sin(a) * .016, (R() * 2 - 1) * 1.02], o); c.copy(AM); }
      else if (q < .36) { const a = R() * 6.283; loc.set([Math.cos(a) * .035, Math.sin(a) * .035, s * (.815 + R() * .03)], o); c.copy(AM); } // presilha
      else { // duas anilhas por lado: aro + faces
        const z0 = R() < .5 ? .7 : .757, a = R() * 6.283, aro = R() < .45;
        const r = aro ? .225 : .225 * Math.sqrt(.12 + R() * .88), z = aro ? z0 + R() * .05 : z0 + (R() < .5 ? 0 : .05);
        loc.set([Math.cos(a) * r, Math.sin(a) * r, s * z], o); c.copy(AM).lerp(LA, aro ? 0 : R() * .35);
      }
      tam[i] = .7 + R() * .6;
    } else { // equipamento: banco + suportes (supino) ou plataforma no chão (agachamento e terra)
      inst[i] = -1; const q = R(), s = R() < .5 ? -1 : 1;
      let b;
      if (q < .42) b = [-.66 + R() * 1.08, .45, (R() * 2 - 1) * .16];                       // estofado
      else if (q < .56) b = R() < .75 ? [-.66 + R() * 1.08, .38 + R() * .07, s * .16] : [R() < .5 ? -.66 : .42, .38 + R() * .07, (R() * 2 - 1) * .16];                   // lateral do estofado
      else if (q < .7) { const x = R() < .5 ? -.5 : .32; b = R() < .7 ? [x + g() * .02, R() * .39, g() * .03] : [x, .01, (R() * 2 - 1) * .22]; } // pés
      else if (q < .9) b = [-.42 + g() * .015, R() * 1.15, s * .5 + g() * .015];             // suportes da barra
      else b = R() < .5 ? [-.42 + R() * .09, 1.08, s * .5] : [-.62 + R() * .4, .01, s * .5]; // ganchos e base
      eqB.set(b, o);
      const a = R() * 6.283, r = R() < .4 ? .6 : .6 * Math.sqrt(R());
      eqP.set([r * Math.cos(a) * 1.1 + .02, g() * .006, r * Math.sin(a) * .95], o);
      c.copy(CZ).lerp(AZ, R() * .3); tam[i] = .75 + R() * .55;
    }
    cor.set([c.r, c.g, c.b], o);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('cor', new THREE.BufferAttribute(cor, 3));
  geo.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: claro ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { px: { value: ren.getPixelRatio() * 5.6 }, alfa: { value: celular ? .78 : .8 } },
    vertexShader: `attribute vec3 cor; attribute float tam; varying vec3 vc; uniform float px;
      void main(){ vc = cor; vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = px * tam * (3.2 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vc; uniform float alfa; void main(){ float d = length(gl_PointCoord - .5); if(d > .5) discard; gl_FragColor = vec4(vc, alfa * smoothstep(.5, .0, d)); }`
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; cena.add(pts);

  // poeira de fundo
  const M = celular ? 150 : 240, g2 = new THREE.BufferGeometry(), p2 = new Float32Array(M * 3), c2 = new Float32Array(M * 3), t2 = new Float32Array(M);
  for (let i = 0; i < M; i++) { p2.set([(R() - .5) * 8, R() * 4.5 - .8, (R() - .5) * 6], i * 3); const k = R() < .15 ? AM : AZ; c2.set([k.r, k.g, k.b], i * 3); t2[i] = .35 + R() * .5; }
  g2.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g2.setAttribute('cor', new THREE.BufferAttribute(c2, 3)); g2.setAttribute('tam', new THREE.BufferAttribute(t2, 1));
  const poeira = new THREE.Points(g2, mat); if (!claro) cena.add(poeira); // no branco a poeira parece sujeira

  // ---- quadro de cada instância: origem + 3 eixos (12 números). Partícula = origem + eixoX*lx + eixoY*ly + eixoZ*lz
  const FA = new Float32Array(INST.length * 12), FB = new Float32Array(INST.length * 12);
  function quadros(sk, F) {
    const { P, u, f } = sk;
    for (let k = 0; k < INST.length; k++) {
      const o = k * 12, it = INST[k];
      if (it.v < 0) { F.set([sk.bar[0], sk.bar[1], 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], o); continue; }
      const v = V[it.v], s = it.s, lado = s > 0 ? 1 : 0;
      if (v[0] === 'eli' || v[0] === 'eli2') {
        const cz = v[0] === 'eli2' ? v[3] * s : 0;
        F.set([P[0] + u[0] * v[1] + f[0] * v[2], P[1] + u[1] * v[1] + f[1] * v[2], cz, u[0] * v[4], u[1] * v[4], 0, f[0] * v[5], f[1] * v[5], 0, 0, 0, v[6]], o);
      } else if (v[0] === 'esf') {
        const J = sk[v[1]][lado], r = v[2];
        F.set([J[0], J[1], J[2] + s * v[3], r, 0, 0, 0, r, 0, 0, 0, r], o);
      } else {
        const A = sk[v[1]][lado], B = sk[v[2]][lado], fim = v[7];
        const dx = (B[0] - A[0]) * fim, dy = (B[1] - A[1]) * fim, dz = (B[2] - A[2]) * fim, l = Math.hypot(dx, dy, dz) || 1e-4;
        const ex = dx / l, ey = dy / l, ez = dz / l, nn = Math.hypot(ex, ey);
        const ax = nn > 1e-3 ? ey / nn : 1, ay = nn > 1e-3 ? -ex / nn : 0; // perpendicular no plano do movimento
        F.set([A[0], A[1], A[2], dx, dy, dz, ax, ay, 0, -ez * ay, ez * ax, ex * ay - ey * ax], o);
      }
    }
  }
  function coloca(sk, F, i, out) {
    const o = i * 3, k = inst[i];
    if (k < 0) { const E = sk.banco ? eqB : eqP; out[0] = E[o]; out[1] = E[o + 1]; out[2] = E[o + 2]; return; }
    const b = k * 12, x = loc[o], y = loc[o + 1], z = loc[o + 2];
    out[0] = F[b] + F[b + 3] * x + F[b + 6] * y + F[b + 9] * z;
    out[1] = F[b + 1] + F[b + 4] * x + F[b + 7] * y + F[b + 10] * z;
    out[2] = F[b + 2] + F[b + 5] * x + F[b + 8] * y + F[b + 11] * z;
  }

  // ---- câmera: o boneco cabe e fica centralizado no espaço livre entre a logo e a frase (.ent__palco)
  const alvo = new THREE.Vector3(...MEIO.agachamento, 0), palco = document.querySelector('.ent__palco');
  let dist = 5;
  function tamanho() {
    const w = innerWidth, h = innerHeight, q = palco.getBoundingClientRect(), meia = Math.tan(20 * Math.PI / 180);
    ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = 40;
    const porMetro = Math.min(q.height / 1.95, Math.min(w, 620) / 2.1); // pixels por metro que cabem na altura e na largura
    dist = h / (2 * meia * porMetro);
    cam.setViewOffset(w, h, 0, h / 2 - (q.top + scrollY + q.height / 2), w, h); cam.updateProjectionMatrix();
  }
  tamanho(); addEventListener('resize', tamanho); document.fonts?.ready.then(tamanho);

  const REP = 2.8, REPS = 3, TROCA = 1.8, CICLO = REP * REPS + TROCA, tmp = [0, 0, 0], tmp2 = [0, 0, 0];
  const suave = (x) => x * x * (3 - 2 * x);
  let tempo = 0, ultimo = performance.now(), raf = 0, ativos = N, amostras = 0, somaDt = 0;

  function quadro(agora) {
    raf = requestAnimationFrame(quadro);
    const dt0 = agora - ultimo; ultimo = agora;
    const dt = Math.max(0, Math.min(dt0, 60)) / 1000; tempo += dt;
    // aparelho sofrendo (média > 28 ms por quadro nos primeiros segundos)? corta 40% das partículas
    if (amostras < 150 && tempo > 1) { amostras++; somaDt += dt0; if (amostras === 150 && somaDt / 150 > 28) { ativos = Math.floor(N * .6); geo.setDrawRange(0, ativos); } }

    const idx = Math.floor(tempo / CICLO) % 3, dentro = tempo % CICLO;
    const ex = POSES[ORDEM[idx]], prox = POSES[ORDEM[(idx + 1) % 3]];
    let skA, skB = null, k = 0;
    if (dentro < REP * REPS) { const f = (1 - Math.cos((dentro % REP) / REP * 6.283)) / 2; skA = esqueleto(mixPose(ex[0], ex[1], suave(f))); }
    else { skA = esqueleto(ex[0]); skB = esqueleto(prox[0]); k = suave((dentro - REP * REPS) / TROCA); quadros(skB, FB); }
    quadros(skA, FA);
    const explode = skB ? Math.sin(k * Math.PI) * .5 : 0;
    for (let i = 0; i < ativos; i++) {
      coloca(skA, FA, i, tmp);
      if (skB) { coloca(skB, FB, i, tmp2); for (let q = 0; q < 3; q++) tmp[q] += (tmp2[q] - tmp[q]) * k + jit[i * 3 + q] * explode; }
      pos[i * 3] = tmp[0]; pos[i * 3 + 1] = tmp[1]; pos[i * 3 + 2] = tmp[2];
    }
    geo.attributes.position.needsUpdate = true;

    const m0 = MEIO[ORDEM[idx]], m1 = MEIO[ORDEM[(idx + 1) % 3]]; alvo.set(mix(m0[0], m1[0], k), mix(m0[1], m1[1], k), 0);
    const fi = .55 + Math.sin(tempo * .11) * .4; // gira devagar entre perfil e três-quartos de frente
    cam.position.set(alvo.x + Math.sin(fi) * dist, alvo.y + dist * .11 + Math.sin(tempo * .2) * .08, Math.cos(fi) * dist);
    cam.lookAt(alvo);
    poeira.rotation.y = tempo * .02;
    ren.render(cena, cam);
  }
  const liga = () => { if (!raf && !document.hidden) { ultimo = performance.now(); raf = requestAnimationFrame(quadro); } };
  const para = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
  document.addEventListener('visibilitychange', () => (document.hidden ? para() : liga()));
  addEventListener('pagehide', para);
  addEventListener('pageshow', liga);
  liga();
}
