// Confere os bancos de alimentos e exercícios: números válidos, sem repetição e toda foto com arquivo e crédito.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const abre = (f) => { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(new URL(`../site/${f}`, import.meta.url), 'utf8'), c); return c.window; };
const ha = (p) => fs.existsSync(new URL(`../site/img/${p}`, import.meta.url));
const AL = abre('alimentos.js').ALIMENTOS, EX = abre('exercicios.js').EXERCICIOS;
const repetidos = (l) => l.filter((x, i) => l.indexOf(x) !== i);
test('alimentos: números, nomes e fotos', () => {
  const cred = fs.readFileSync(new URL('../site/img/alimentos/CREDITOS.md', import.meta.url), 'utf8');
  assert.deepEqual([...repetidos(AL.map((a) => a.n.toLowerCase()))], []);
  for (const a of AL) {
    for (const k of ['kcal', 'p', 'c', 'g']) assert.ok(Number.isFinite(a[k]) && a[k] >= 0 && a[k] <= 950, `${a.n}: ${k}`);
    assert.ok(a.taco || a.usda || a.rot, `${a.n}: sem fonte`);
    if (a.f) { assert.ok(ha(`alimentos/${a.f}.webp`), `${a.n}: falta a foto`); assert.ok(cred.includes(`| ${a.f}.webp |`), `${a.f}: falta o crédito`); }
  }
  for (const n of ['terra crua', 'terra madura assada', 'terra verde cozida', 'terra madura frita']) assert.ok(AL.some((a) => a.n.includes(n)), n);
});
test('exercícios: nomes e desenhos', () => {
  assert.deepEqual([...repetidos(EX.map((x) => x.n.toLowerCase()))], []);
  for (const x of EX) { if (x.m) assert.ok(ha(`mov/${x.m}.webp`) && ha(`mov/p/${x.m}.webp`), x.n); if (x.f) assert.ok(ha(`ex/${x.f}-1.svg`), x.n); }
});
