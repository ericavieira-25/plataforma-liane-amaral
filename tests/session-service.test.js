import assert from 'node:assert/strict';
import test from 'node:test';
import { SessionService } from '../src/application/session-service.js';
import { characterCatalog } from '../src/domain/character-catalog.js';
import { LocalSessionRepository, SESSION_STORAGE_KEY } from '../src/infrastructure/local-session-repository.js';
import { renderHistory } from '../src/ui/session-view.js';

class MemoryStorage {
  values = new Map();

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, value);
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

const actor = { nome: 'Visitante', role: 'cliente' };
const fixedClock = () => new Date('2026-12-09T00:00:00.000Z');

function createService(storage = new MemoryStorage()) {
  const repository = new LocalSessionRepository(storage);
  return { service: new SessionService(repository, fixedClock), repository, storage };
}

test('adiciona personagem uma vez e registra o ator no histórico', () => {
  const { service } = createService();
  const character = characterCatalog[0];

  assert.equal(service.addCharacter(character, actor), true);
  assert.equal(service.addCharacter(character, actor), false);

  const session = service.getSession();
  assert.equal(session.personagens.length, 1);
  assert.equal(session.personagens[0].x, 50);
  assert.equal(session.historico.length, 1);
  assert.equal(session.historico[0].autor, actor.nome);
});

test('mantém o personagem dentro do círculo e aceita coordenadas zero', () => {
  const { service } = createService();
  const character = characterCatalog[0];
  service.addCharacter(character, actor);

  service.moveCharacter(character.id, { x: 0, y: 0 }, actor);
  const moved = service.getSession().personagens[0];

  assert.ok(Math.hypot(moved.x - 50, moved.y - 50) <= 42 + 1e-10);
  assert.ok(Number.isFinite(moved.x));
  assert.ok(Number.isFinite(moved.y));
});

test('rejeita coordenadas inválidas sem persistir um movimento', () => {
  const { service } = createService();
  const character = characterCatalog[0];
  service.addCharacter(character, actor);
  const historyLength = service.getSession().historico.length;

  assert.throws(
    () => service.moveCharacter(character.id, { x: Number.NaN, y: 50 }, actor),
    /números válidos/,
  );
  assert.equal(service.getSession().historico.length, historyLength);
});

test('preserva o formato de sessão existente e reporta JSON corrompido', () => {
  const storage = new MemoryStorage();
  const repository = new LocalSessionRepository(storage);
  storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ personagens: [], historico: [] }));
  assert.deepEqual(repository.load(), { personagens: [], historico: [] });

  storage.setItem(SESSION_STORAGE_KEY, '{inválido');
  assert.throws(() => repository.load(), /dados locais da sessão estão inválidos/);
});

test('escapa texto da sessão antes de incluí-lo no HTML', () => {
  const session = {
    personagens: [],
    historico: [{
      personagem: '<img src=x>',
      acao: 'movimentado',
      quando: 'hoje',
      autor: '<script>alert(1)</script>',
      papel: 'cliente',
    }],
  };

  const html = renderHistory(session);

  assert.equal(html.includes('<img src=x>'), false);
  assert.equal(html.includes('<script>'), false);
  assert.ok(html.includes('&lt;script&gt;'));
});
