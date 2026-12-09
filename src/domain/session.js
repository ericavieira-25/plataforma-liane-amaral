export function createEmptySession() {
  return { personagens: [], historico: [], retornos: [] };
}

export function constrainPosition(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new TypeError('As coordenadas do personagem precisam ser números válidos.');
  }

  const offsetX = x - 50;
  const offsetY = y - 50;
  const distance = Math.hypot(offsetX, offsetY);

  if (distance <= 42) return { x, y };

  const ratio = 42 / distance;
  return {
    x: 50 + offsetX * ratio,
    y: 50 + offsetY * ratio,
  };
}

export function recordSessionEvent(session, character, actor, action, occurredAt) {
  session.historico.unshift({
    quando: occurredAt,
    autor: actor.nome,
    papel: actor.role,
    personagem: character.nome,
    acao: action,
  });
}