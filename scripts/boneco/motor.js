// Boneco do Rizer Fit: manequim 3D próprio (sem imagem de terceiros). Gera as animações de site/img/mov.
// x = frente do boneco, y = cima, z = lado de perto da câmera. Medidas em metros.
const L = { braco: .29, ante: .26, coxa: .43, canela: .42, cint: .19, torax: .29, qz: .088, sz: .175 };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1);
const len = (a) => Math.hypot(...a), nor = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const meio = (a, b, k = .5) => a.map((v, i) => v + (b[i] - v) * k);
function ik(R, T, l1, l2, pole) {
  const v = sub(T, R), d = len(v) || 1e-4, u = nor(v), D = Math.min(Math.max(d, Math.abs(l1 - l2) + .02), l1 + l2 - .001);
  const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const b = nor(sub(pole, u.map((x) => x * dot(pole, u))));
  return [add(add(R, u, a), b, h), add(R, u, D)];
}
const par = (v) => (Array.isArray(v[0]) ? v : [v, [v[0], v[1], -v[2]]]);
const EM_PE = { p: [0, .92, 0], a: 0, c: 0, h: 0, roll: 0, tw: 0, ptw: 0, m: [.03, .8, .25], e: [-1, -.2, .3], t: [0, .075, .1], k: [1, 0, .12], f: [1, -.18, .18], d: null };
function completa(p, base = EM_PE) { const q = { ...base, ...p }; for (const k of ['m', 'e', 't', 'k', 'f']) q[k] = par(q[k]); q.d = q.d ? par(q.d) : null; return q; }
function mistura(A, B, k) { const m = (a, b) => (a == null || b == null ? (k < .5 ? a : b) : Array.isArray(a) ? a.map((x, i) => m(x, b[i])) : typeof a === 'number' ? a + (b - a) * k : a); const o = {}; for (const c in A) o[c] = m(A[c], B[c]); return o; }

// eixos do tronco: inclina (a, + para a frente), tomba de lado (roll, + para perto) e gira (tw)
function eixos(a, roll, tw) {
  const u0 = [Math.sin(a), Math.cos(a), 0], f0 = [Math.cos(a), -Math.sin(a), 0], z0 = [0, 0, 1];
  const cr = Math.cos(roll), sr = Math.sin(roll), u = nor(add(u0.map((x) => x * cr), z0, sr)), z1 = nor(add(z0.map((x) => x * cr), u0, -sr));
  const ct = Math.cos(tw), st = Math.sin(tw);
  return { u, f: nor(add(f0.map((x) => x * ct), z1, st)), z: nor(add(z1.map((x) => x * ct), f0, -st)) };
}
export function esqueleto(p) {
  const E1 = eixos(p.a, p.roll * .5, p.tw * .4 + p.ptw), E2 = eixos(p.a + p.c, p.roll, p.tw + p.ptw), Ep = eixos(p.a - p.c * .5, p.roll * .15, p.ptw);
  const P = p.p, cint = add(P, E1.u, L.cint), pesc = add(cint, E2.u, L.torax), Eh = eixos(p.a + p.c + p.h, p.roll + (p.hr || 0), p.tw + p.ptw);
  const s = { P, cint, pesc, Ep, E1, E2, Eh, cab: add(add(pesc, E2.u, .06), Eh.u, .125), S: [], C: [], M: [], Q: [], J: [], T: [], D: [], G: [] };
  for (let i = 0; i < 2; i++) {
    const l = i ? -1 : 1;
    const S = add(add(pesc, E2.z, L.sz * l), E2.u, -.055), Q = add(add(P, Ep.z, L.qz * l), Ep.u, -.02);
    const [C, M] = ik(S, p.m[i], L.braco, L.ante, p.e[i]), [J, T] = ik(Q, p.t[i], L.coxa, L.canela, p.k[i]);
    s.S[i] = S; s.C[i] = C; s.M[i] = M; s.Q[i] = Q; s.J[i] = J; s.T[i] = T; s.D[i] = add(T, nor(p.f[i]), .16);
    s.G[i] = p.d ? add(M, nor(p.d[i]), .1) : add(M, nor(sub(M, C)), .1);
  }
  return s;
}
// ---- volumes: [tipo, a, b, r1, r2, cor, grupo]  tipo 0 = cone arredondado, 1 = caixa (b = meia medida), 2 = disco no eixo z
const PELE = 0, SHORT = 1, TENIS = 2, FERRO = 3, AZUL = 4, MADEIRA = 5, VIVO = 6, CLARO = 7;
export const COR = { PELE, SHORT, TENIS, FERRO, AZUL, MADEIRA, VIVO, CLARO };
export function corpo(s, vivo = '') {
  const V = [], on = (k) => (vivo.split(' ').includes(k) ? VIVO : PELE), { Ep, E1, E2, Eh } = s;
  const c = (a, b, r1, r2, cor, g) => V.push([0, a, b, r1, r2, cor, g]);
  const em = (O, E, u, f, z) => add(add(add(O, E.u, u), E.f, f), E.z, z);
  // tronco (grupo 0)
  c(em(s.P, Ep, -.005, 0, .062), em(s.P, Ep, -.005, 0, -.062), .1, .1, SHORT, 0);
  for (const l of [1, -1]) {
    c(em(s.P, Ep, -.02, -.055, .062 * l), em(s.P, Ep, .02, -.045, .058 * l), .088, .075, vivo.includes('gluteo') ? VIVO : SHORT, 0);
    c(em(s.P, E1, .09, .0, .05 * l), em(s.cint, E1, 0, .0, .055 * l), .088, .09, on('abdomen'), 0);
    c(em(s.cint, E2, .0, 0, .055 * l), em(s.cint, E2, .17, -.005, .078 * l), .092, .102, on('costelas'), 0);
    c(em(s.cint, E2, .16, .05, .07 * l), em(s.cint, E2, .19, .045, .1 * l), .068, .062, on('peito'), 0);
    c(em(s.cint, E2, .06, -.052, .06 * l), em(s.cint, E2, .19, -.055, .098 * l), .06, .066, on('costas'), 0);
    c(em(s.pesc, E2, .0, -.012, .035 * l), em(s.S[l > 0 ? 0 : 1], E2, .012, -.005, -.03 * l), .05, .054, on('trapezio'), 0);
  }
  c(em(s.P, E1, .06, -.055, 0), em(s.cint, E1, .03, -.05, 0), .062, .058, on('lombar'), 0);
  c(em(s.pesc, E2, -.02, .0, 0), em(s.cab, Eh, -.07, -.005, 0), .054, .05, on('pescoco'), 0);
  // cabeça (grupo 5)
  c(em(s.cab, Eh, .025, -.012, 0), em(s.cab, Eh, .02, .012, 0), .09, .086, PELE, 5);
  c(em(s.cab, Eh, -.02, .03, 0), em(s.cab, Eh, -.06, .042, 0), .066, .042, PELE, 5);
  c(em(s.cab, Eh, .045, -.026, 0), em(s.cab, Eh, .05, .006, 0), .086, .078, SHORT, 6); // cabelo curto
  for (let i = 0; i < 2; i++) {
    const g = 1 + i, gp = 3 + i, S = s.S[i], C = s.C[i], M = s.M[i], Q = s.Q[i], J = s.J[i], T = s.T[i], l = i ? -1 : 1;
    c(add(S, E2.z, .008 * l), meio(S, C, .3), .064, .052, on('ombro'), g);
    c(meio(S, C, .25), meio(S, C, .75), .05, .046, vivo.includes('biceps') || vivo.includes('triceps') ? VIVO : PELE, g);
    c(meio(S, C, .6), C, .044, .037, PELE, g);
    c(C, meio(C, M, .35), .037, .041, on('antebraco'), g); c(meio(C, M, .35), M, .041, .026, on('antebraco'), g);
    c(M, s.G[i], .03, .026, PELE, g);
    c(meio(M, s.G[i], .2), add(meio(M, s.G[i], .55), E2.f, .035), .015, .013, PELE, g);
    const dc = nor(sub(J, Q)), fr = nor(sub(cruz([0, 0, 1], dc), [0, 0, 0])); // frente da coxa
    c(Q, meio(Q, J, .42), .092, .08, SHORT, gp);
    c(add(meio(Q, J, .45), fr, .012), meio(Q, J, .8), .07, .055, on('quadriceps'), gp);
    c(add(meio(Q, J, .45), fr, -.016), meio(Q, J, .85), .066, .046, on('posterior'), gp);
    c(meio(Q, J, .8), J, .052, .05, PELE, gp);
    if (vivo.includes('adutor')) c(add(meio(Q, J, .3), Ep.z, -.03 * l), add(meio(Q, J, .7), Ep.z, -.015 * l), .066, .046, VIVO, gp);
    const dp = nor(sub(T, J)), tr = nor(cruz(dp, [0, 0, 1]));
    c(J, T, .046, .032, PELE, gp);
    const pra = dot(tr, sub(s.D[i], T)) > 0 ? -1 : 1;
    c(add(meio(J, T, .2), tr, .016 * pra), add(meio(J, T, .5), tr, .012 * pra), .047, .037, on('panturrilha'), gp);
    const pe = nor(sub(s.D[i], T)), cal = add(T, dp, .03);
    c(add(cal, pe, -.035), add(add(T, dp, .036), pe, .15), .038, .03, TENIS, gp); c(T, cal, .036, .04, TENIS, gp);
  }
  return V;
}
// ---- objetos
const cap = (a, b, r, cor = FERRO, r2 = r) => [0, a, b, r, r2, cor, 9];
const caixa = (c, h, cor = MADEIRA) => [1, c, h, .012, 0, cor, 9];
const disco = (c, r, w, cor = AZUL) => [2, c, [r, w, 0], .008, 0, cor, 9];
const maos = (s) => meio(s.G[0], s.G[1]), palma = (s, i) => meio(s.M[i], s.G[i], .6);
export const OBJ = {
  barra: (r = .2) => (s) => { const c = meio(palma(s, 0), palma(s, 1)); return [cap([c[0], c[1], -.72], [c[0], c[1], .72], .013), disco([c[0], c[1], .6], r, .03), disco([c[0], c[1], -.6], r, .03)]; },
  halteres: (s) => [0, 1].flatMap((i) => { const c = palma(s, i); return [cap([c[0] - .09, c[1], c[2]], [c[0] + .09, c[1], c[2]], .014), cap([c[0] - .1, c[1], c[2]], [c[0] - .07, c[1], c[2]], .046, AZUL), cap([c[0] + .07, c[1], c[2]], [c[0] + .1, c[1], c[2]], .046, AZUL)]; }),
  halter: (i = 0) => (s) => { const c = palma(s, i); return [cap([c[0] - .1, c[1], c[2]], [c[0] + .1, c[1], c[2]], .014), cap([c[0] - .11, c[1], c[2]], [c[0] - .075, c[1], c[2]], .052, AZUL), cap([c[0] + .075, c[1], c[2]], [c[0] + .11, c[1], c[2]], .052, AZUL)]; },
  kettlebell: (s) => { const c = maos(s), d = nor(sub(c, meio(s.S[0], s.S[1]))), b = add(c, d, .15); return [cap(b, add(b, d, .01), .088, AZUL), cap(add(c, [0, 0, .05]), add(b, [0, 0, .055]), .013), cap(add(c, [0, 0, -.05]), add(b, [0, 0, -.055]), .013), cap(add(c, [0, 0, .05]), add(c, [0, 0, -.05]), .014)]; },
  malas: (s) => [0, 1].flatMap((i) => { const c = palma(s, i); return [cap([c[0] - .13, c[1], c[2]], [c[0] + .13, c[1], c[2]], .015), cap([c[0] - .14, c[1] - .1, c[2]], [c[0] + .14, c[1] - .1, c[2]], .07, AZUL)]; }),
  bola: (r = .13) => (s) => { const c = meio(palma(s, 0), palma(s, 1)); return [cap(c, add(c, [.001, 0, 0]), r, AZUL)]; },
  barraFixa: (y = 2.12, x = 0) => () => [cap([x, y, -.62], [x, y, .62], .017), cap([x, y, .62], [x, 0, .62], .02), cap([x, y, -.62], [x, 0, -.62], .02)],
  parede: (x) => () => [caixa([x + .04, 1, 0], [.03, 1.02, .5], CLARO)],
  caixote: (x, h, w = .25) => () => [caixa([x, h / 2, 0], [w, h / 2, .3])],
  colchonete: (x = 0, w = .95) => () => [caixa([x, .004, 0], [w, .008, .33], AZUL)]
};
// ---- desenho (raymarching em WebGL2)
const PAL = [[.80, .82, .86], [.13, .15, .19], [.16, .18, .23], [.24, .26, .31], [.137, .25, .96], [.80, .64, .44], [.96, .25, .22], [.88, .90, .93]];
const MAX = 72;
const FS = `#version 300 es
precision highp float; out vec4 o; uniform vec2 res; uniform int n; uniform vec4 A[${MAX}],B[${MAX}],C[${MAX}]; uniform vec3 pal[8]; uniform vec3 cp,cr,cu,cf; uniform float esc; uniform vec2 desl;
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba);if(l2<1e-6)return length(p-a)-max(r1,r2);float rr=r1-r2,a2=l2-rr*rr,il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 xx=pa*l2-ba*y;float x2=dot(xx,xx),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return(sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float pr(int i,vec3 p){float t=C[i].x;if(t<.5)return rc(p,A[i].xyz,B[i].xyz,A[i].w,B[i].w);if(t<1.5){vec3 q=abs(p-A[i].xyz)-B[i].xyz;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-A[i].w;}
 vec3 q=p-A[i].xyz;vec2 d=abs(vec2(length(q.xy),q.z))-B[i].xy;return min(max(d.x,d.y),0.)+length(max(d,0.))-A[i].w;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float mapa(vec3 p){float g[7];for(int i=0;i<7;i++)g[i]=9.;float ob=9.;for(int i=0;i<n;i++){float d=pr(i,p);int k=int(C[i].z+.5);if(k>6)ob=min(ob,d);else g[k]=sm(g[k],d,.035);}
 float c=g[0];c=sm(c,g[1],.03);c=sm(c,g[2],.03);c=sm(c,g[3],.03);c=sm(c,g[4],.03);c=sm(c,g[5],.018);c=min(c,g[6]);return min(c,ob);}
vec3 cor(vec3 p){vec3 s=vec3(0);float w=0.;for(int i=0;i<n;i++){float d=pr(i,p);float k=exp(-max(d,-.03)*220.);s+=pal[int(C[i].y+.5)]*k;w+=k;}return s/max(w,1e-9);}
vec3 nrm(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*mapa(p+e.xyy)+e.yyx*mapa(p+e.yyx)+e.yxy*mapa(p+e.yxy)+e.xxx*mapa(p+e.xxx));}
void main(){vec3 tot=vec3(0);for(int s=0;s<4;s++){vec2 j=vec2(float(s&1),float(s>>1))*.5-.25;vec2 u=(gl_FragCoord.xy+j-.5*res)/res.y*esc+desl;vec3 ro=cp+cr*u.x+cu*u.y,rd=cf;float t=0.;bool hit=false;
 for(int i=0;i<110;i++){float d=mapa(ro+rd*t);if(d<.0007){hit=true;break;}t+=d*.92;if(t>9.)break;}
 float tc=rd.y<-1e-4?-ro.y/rd.y:1e9;vec3 c=vec3(1);
 if(hit&&t<tc+.03){vec3 p=ro+rd*t,N=nrm(p),b=cor(p);vec3 l=normalize(vec3(.35,.9,.75));float df=clamp(dot(N,l)*.5+.5,0.,1.);float ao=1.;for(int i=1;i<5;i++){float h=.028*float(i);ao-=(h-mapa(p+N*h))*1.9/float(i);}ao=clamp(ao,.35,1.);
  float rim=pow(1.-max(dot(N,-rd),0.),3.);float sp=pow(max(dot(reflect(-l,N),-rd),0.),28.)*.16;c=b*(.42+.72*df*df)*mix(.62,1.,ao)+sp;c=mix(c,b*.42,rim*.55);}
 else if(tc<1e8){vec3 p=ro+rd*tc;float d=mapa(p+vec3(0,.012,0));float d2=mapa(p+vec3(0,.12,0));float sh=exp(-max(d,0.)*16.)*.30+exp(-max(d2,0.)*7.)*.10;c=vec3(1.-sh);}
 tot+=clamp(c,0.,1.);}o=vec4(tot/4.,1);}`;
export function tela(cv) {
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }), pg = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 q;void main(){gl_Position=vec4(q,0,1);}'], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(pg, h); }
  gl.linkProgram(pg); gl.useProgram(pg);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const q = gl.getAttribLocation(pg, 'q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pg, n);
  gl.uniform3fv(U('pal'), new Float32Array(PAL.flat()));
  return (V, cam) => {
    if (V.length > MAX) throw new Error('volumes demais: ' + V.length);
    const A = new Float32Array(MAX * 4), B = new Float32Array(MAX * 4), C = new Float32Array(MAX * 4);
    V.forEach(([t, a, b, r1, r2, c, g], i) => { A.set([...a, r1], i * 4); B.set([...b, r2], i * 4); C.set([t, c, g, 0], i * 4); });
    const y = cam.giro ?? .45, e = cam.alto ?? .16, f = [-Math.sin(y) * Math.cos(e), -Math.sin(e), -Math.cos(y) * Math.cos(e)], r = nor(cruz(f, [0, 1, 0])), u = cruz(r, f), alvo = cam.alvo;
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('res'), cv.width, cv.height); gl.uniform1i(U('n'), V.length);
    gl.uniform4fv(U('A'), A); gl.uniform4fv(U('B'), B); gl.uniform4fv(U('C'), C);
    gl.uniform3fv(U('cp'), add(alvo, f, -4)); gl.uniform3fv(U('cr'), r); gl.uniform3fv(U('cu'), u); gl.uniform3fv(U('cf'), f);
    gl.uniform1f(U('esc'), cam.esc); gl.uniform2f(U('desl'), 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  };
}
// quadros de um movimento: q = lista de poses; volta ao começo sozinho. seg = duração de cada passagem
const suave = (x) => x * x * (3 - 2 * x);
export function quadro(mov, t) { // t de 0 a 1
  const ps = mov.poses, n = ps.length, x = (t % 1) * n, i = Math.floor(x), k = x - i, pausa = mov.pausa ?? .25;
  const kk = suave(Math.min(1, Math.max(0, (k - pausa) / (1 - pausa))));
  const p = mistura(ps[i], ps[(i + 1) % n], kk), s = esqueleto(p);
  const V = corpo(s, mov.vivo || ''); for (const o of mov.obj || []) V.push(...o(s, t, p));
  return V;
}
export function prepara(mov) { mov.poses = mov.poses.map((p, i, l) => completa(p, mov.base ? { ...EM_PE, ...mov.base } : EM_PE)); return mov; }
