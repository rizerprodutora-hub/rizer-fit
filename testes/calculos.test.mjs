// node --test testes/   (contas e formato do plano)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
new Function(readFileSync(new URL('../site/fit.js', import.meta.url), 'utf8'))();
new Function(readFileSync(new URL('../site/exemplo.js', import.meta.url), 'utf8'))();
const Fit = globalThis.Fit, Formato = require('../site/formato.js'), X = globalThis.PLANO_EXEMPLO;

test('macros somam itens e tratam vazio como zero', () => {
  assert.deepEqual(Fit.macros([{ kcal: 100, p: 10, c: 5, g: 2 }, { kcal: '50', p: 1 }, {}]), { kcal: 150, p: 11, c: 5, g: 2 });
});
test('volume ignora aquecimento, série não feita e exercício por tempo', () => {
  assert.equal(Fit.volume([
    { kg: 20, reps: 10, feito: true }, { kg: 20, reps: 8, feito: true },
    { kg: 10, reps: 10, feito: true, aquec: true }, { kg: 30, reps: 5, feito: false },
    { kg: 0, reps: 30, feito: true, tipo: 'tempo' }]), 360);
});
test('link: plano vai e volta igual', async () => {
  assert.deepEqual(await Fit.decode(await Fit.encode(X)), X);
});
test('link do exemplo cabe no WhatsApp', async () => {
  assert.ok((await Fit.encode(X)).length < 4000);
});
test('texto ↔ plano sem perda (dieta e treino)', () => {
  assert.deepEqual(Formato.lerDieta(Formato.escreverDieta(X.dieta)).refeicoes, X.dieta.refeicoes);
  assert.deepEqual(Formato.lerTreino(Formato.escreverTreino(X.treino)).dias, X.treino.dias);
});
test('prancha em segundos vira tipo tempo', () => {
  const ex = Formato.lerTreino('A\n- Prancha | 3 | 30s | 45').dias[0].ex[0];
  assert.equal(ex.tipo, 'tempo'); assert.equal(ex.r, '30');
});
test('erros de digitação são avisados', () => {
  assert.equal(Formato.lerDieta('- Ovo | 2').erros.length, 1);
  assert.equal(Formato.lerTreino('- Supino | 3').erros.length, 1);
});
