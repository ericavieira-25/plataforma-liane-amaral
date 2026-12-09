import { constrainPosition, createEmptySession, recordSessionEvent } from '../domain/session.js';

const editableCharacterFields = new Set(['nome', 'pele', 'roupa', 'altura', 'porte', 'sentimento']);

export class SessionService {
  constructor(repository, clock = () => new Date()) {
    this.repository = repository;
    this.clock = clock;
  }

  getSession() {
    const session = this.repository.load();
    if (!Array.isArray(session.retornos)) session.retornos = [];
    return session;
  }

  addCharacter(character, actor) {
    const session = this.getSession();
    if (session.personagens.some((item) => item.id === character.id)) return false;

    const addedCharacter = { ...character, x: 50, y: 50 };
    session.personagens.push(addedCharacter);
    this.record(session, addedCharacter, actor, 'foi adicionado à sessão');
    this.repository.save(session);
    return true;
  }

  updateCharacter(characterId, changes, actor) {
    const session = this.getSession();
    const character = session.personagens.find((item) => item.id === characterId);
    if (!character) return false;

    const previousName = character.nome;

    for (const [field, value] of Object.entries(changes)) {
      if (!editableCharacterFields.has(field)) {
        throw new TypeError(`O campo "${field}" não pode ser personalizado.`);
      }
      if (field === 'nome') {
        const cleanName = String(value ?? '').trim();
        if (cleanName) character.nome = cleanName;
      } else {
        character[field] = value;
      }
    }

    const details = [];
    if (previousName !== character.nome) details.push(`renomeado de ${previousName} para ${character.nome}`);
    if (changes.sentimento) details.push(`sentimento: ${changes.sentimento}`);
    const suffix = details.length ? ` (${details.join(', ')})` : '';

    this.record(session, character, actor, `teve os detalhes atualizados${suffix}`);
    this.repository.save(session);
    return true;
  }

  removeCharacter(characterId, actor) {
    const session = this.getSession();
    const characterIndex = session.personagens.findIndex((item) => item.id === characterId);
    if (characterIndex === -1) return false;

    const [character] = session.personagens.splice(characterIndex, 1);
    this.record(session, character, actor, 'foi removido da sessão');
    this.repository.save(session);
    return true;
  }

  moveCharacter(characterId, position, actor) {
    const session = this.getSession();
    const character = session.personagens.find((item) => item.id === characterId);
    if (!character) return false;

    Object.assign(character, constrainPosition(position.x, position.y));
    const action = actor.role === 'admin'
      ? 'foi movimentado durante o atendimento'
      : 'foi posicionado pela família';
    this.record(session, character, actor, action);
    this.repository.save(session);
    return true;
  }

  addFeedback({ texto, audioUrl, videoUrl }, actor) {
    const session = this.getSession();
    session.retornos.unshift({
      id: crypto.randomUUID(),
      quando: this.clock().toLocaleString('pt-BR'),
      autor: actor.nome,
      texto: texto?.trim() || '',
      audioUrl: audioUrl || '',
      videoUrl: videoUrl || '',
    });
    this.repository.save(session);
  }

  reset() {
    this.repository.clear();
    return createEmptySession();
  }

  record(session, character, actor, action) {
    recordSessionEvent(
      session,
      character,
      actor,
      action,
      this.clock().toLocaleString('pt-BR'),
    );
  }
}