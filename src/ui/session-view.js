import { availableSentimentos } from '../domain/character-catalog.js';

export function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = String(value ?? '');
  return div.innerHTML;
}

function renderHumanSvg(pele, roupa, porte) {
  const widthScale = porte === 'robusto' ? 1.22 : porte === 'esguio' ? 0.85 : 1;
  return `<svg class="human-figure" viewBox="0 0 64 96" width="44" height="66" aria-hidden="true" style="transform:scaleX(${widthScale})">
    <circle cx="32" cy="18" r="11" fill="${escapeHtml(pele)}" stroke="#fff" stroke-width="2"/>
    <path d="M16 40 C16 32, 48 32, 48 40 L45 64 L39 64 L38 90 L26 90 L25 64 L19 64 Z" fill="${escapeHtml(roupa)}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}

function renderFigureVisual(character) {
  if (character.tipo === 'animal' || character.tipo === 'estrutura') {
    return `<span class="element-token" style="border-color:${escapeHtml(character.roupa)}">${escapeHtml(character.icone || '✨')}</span>`;
  }
  return renderHumanSvg(character.pele, character.roupa, character.porte);
}

export function renderCharacterLibrary(catalog, session, selectedId) {
  const groups = [
    ['Pessoas da família', catalog.filter((c) => c.tipo === 'humano')],
    ['Animais', catalog.filter((c) => c.tipo === 'animal')],
    ['Elementos estruturais', catalog.filter((c) => c.tipo === 'estrutura')],
  ];

  return groups.map(([title, items]) => `
    <h4 class="cat-title">${title}</h4>
    <div class="library">${items.map((character) => {
      const inSession = session.personagens.find((item) => item.id === character.id);
      const selected = selectedId === character.id;
      const displayName = inSession ? inSession.nome : character.nome;
      const badge = character.tipo === 'humano'
        ? `<span class="avatar" style="background:${escapeHtml(character.roupa)}">${escapeHtml(displayName.slice(0, 1))}</span>`
        : `<span class="avatar" style="background:#f5efe0;color:#17253e;font-size:1rem">${escapeHtml(character.icone)}</span>`;

      return `<button class="character-card ${selected ? 'active' : ''}" data-add="${escapeHtml(character.id)}">
        ${badge}
        ${escapeHtml(displayName)}<small>${inSession ? 'Na sessão' : 'Adicionar'}</small>
      </button>`;
    }).join('')}</div>
  `).join('');
}

export function renderSessionList(session, selectedId) {
  if (!session.personagens.length) {
    return '<p class="empty">Este cliente ainda não organizou elementos.</p>';
  }

  return `<div class="library">${session.personagens.map((character) => `
    <button class="character-card ${selectedId === character.id ? 'active' : ''}" data-select="${escapeHtml(character.id)}">
      <span class="avatar" style="background:${escapeHtml(character.roupa)}">${character.tipo === 'humano' ? escapeHtml(character.nome.slice(0, 1)) : escapeHtml(character.icone)}</span>
      ${escapeHtml(character.nome)}
      <small>${character.sentimento ? `Sentimento: ${escapeHtml(character.sentimento)}` : escapeHtml(character.tipo || 'humano')}</small>
    </button>`).join('')}</div>`;
}

export function renderStage(session) {
  return session.personagens.map((character) => `
    <button class="stage-person" data-person="${escapeHtml(character.id)}"
      style="left:${escapeHtml(character.x)}%;top:${escapeHtml(character.y)}%"
      title="Arrastar ${escapeHtml(character.nome)}" aria-label="Arrastar ${escapeHtml(character.nome)}">
      <span class="figure-wrap" style="transform:scale(${escapeHtml(character.altura)})">
        ${renderFigureVisual(character)}
      </span>
      <span class="tag">${escapeHtml(character.nome)}</span>
      ${character.tipo === 'humano' && character.sentimento ? `<span class="feeling-pill">${escapeHtml(character.sentimento)}</span>` : ''}
    </button>`).join('');
}

export function renderCustomizer(character, canRemove) {
  const isHuman = !character.tipo || character.tipo === 'humano';
  const options = (field, values) => values.map(([value, label]) => (
    `<option value="${value}" ${String(character[field]) === value ? 'selected' : ''}>${label}</option>`
  )).join('');

  const sentimentOptions = availableSentimentos.map((s) => (
    `<option value="${escapeHtml(s)}" ${character.sentimento === s ? 'selected' : ''}>${s || '— Escolher sentimento —'}</option>`
  )).join('');

  return `<label style="display:grid;gap:.3rem;margin-bottom:.75rem;font-size:.82rem;font-weight:700;">
    Nome / Papel na família
    <input data-field="nome" type="text" maxlength="40" value="${escapeHtml(character.nome)}" placeholder="Ex.: Mãe, Pai, Filho..." />
  </label>
  <div class="form-row">
    ${isHuman ? `<label>Cor da pele<input data-field="pele" type="color" value="${escapeHtml(character.pele)}"></label>` : ''}
    <label>${isHuman ? 'Cor da roupa' : 'Cor da borda'}<input data-field="roupa" type="color" value="${escapeHtml(character.roupa)}"></label>
    <label>Tamanho<select data-field="altura">${options('altura', [['0.85', 'Pequeno'], ['1', 'Médio'], ['1.18', 'Grande']])}</select></label>
    ${isHuman ? `<label>Porte<select data-field="porte">${options('porte', [['esguio', 'Esguio'], ['medio', 'Médio'], ['robusto', 'Robusto']])}</select></label>` : ''}
  </div>
  ${isHuman ? `<label style="display:grid;gap:.3rem;margin-top:.75rem;font-size:.82rem;font-weight:700;">
    Sentimento deste personagem
    <select data-field="sentimento">${sentimentOptions}</select>
  </label>` : ''}
  <div class="actions">
    <button class="primary" id="save-custom">Salvar alterações</button>
    ${canRemove ? '<button class="danger" id="remove">Remover</button>' : ''}
  </div>`;
}

export function renderHistory(session) {
  if (!session.historico.length) {
    return '<li class="empty">Nenhum movimento registrado.</li>';
  }

  return session.historico.slice(0, 10).map((entry) => `
    <li><strong>${escapeHtml(entry.personagem)}</strong> — ${escapeHtml(entry.acao)}
      <time>${escapeHtml(entry.quando)} · ${escapeHtml(entry.autor)} (${escapeHtml(entry.papel)})</time>
    </li>`).join('');
}

export function renderFeedbackSection(session, isAdmin) {
  const items = (session.retornos || []).map((item) => `
    <article class="feedback-card">
      <header class="feedback-meta">
        <strong>${escapeHtml(item.autor)}</strong>
        <time>${escapeHtml(item.quando)}</time>
      </header>
      ${item.texto ? `<p>${escapeHtml(item.texto)}</p>` : ''}
      ${item.audioUrl ? `<audio controls src="${escapeHtml(item.audioUrl)}" style="width:100%;margin-top:.5rem;"></audio>` : ''}
      ${item.videoUrl ? `<video controls src="${escapeHtml(item.videoUrl)}" style="width:100%;max-height:260px;border-radius:10px;margin-top:.5rem;"></video>` : ''}
    </article>
  `).join('');

  return `<section class="panel" style="margin-top:1rem;">
    <h3>${isAdmin ? 'Enviar retorno para o cliente (Texto, Áudio ou Vídeo)' : 'Retorno e orientações de Liane Amaral'}</h3>
    ${isAdmin ? `
      <form id="admin-feedback-form" class="feedback-form">
        <label>Mensagem escrita
          <textarea id="fb-text" rows="3" placeholder="Escreva aqui sua percepção, oração ou orientação para o cliente..."></textarea>
        </label>
        <div class="media-controls">
          <div>
            <strong>Áudio:</strong>
            <button type="button" class="secondary" id="btn-record-audio">🎙️ Gravar áudio</button>
            <span id="record-status" class="helper-inline"></span>
            <input type="file" id="fb-audio-file" accept="audio/*" style="margin-top:.4rem;" />
          </div>
          <div>
            <strong>Vídeo:</strong>
            <input type="file" id="fb-video-file" accept="video/*" />
          </div>
        </div>
        <button type="submit" class="primary" id="fb-submit">Publicar retorno para o cliente</button>
      </form>
    ` : ''}
    <div class="feedback-list" style="margin-top:1rem;">
      ${items || '<p class="empty">Ainda não há retornos registrados para esta sessão.</p>'}
    </div>
  </section>`;
}

export function renderAdminClientBar(clients, activeClient) {
  const options = clients.map((c) => (
    `<option value="${escapeHtml(c.id)}" ${activeClient?.id === c.id ? 'selected' : ''}>
      ${escapeHtml(c.nome)}${c.telefone ? ` (${escapeHtml(c.telefone)})` : ''}
    </option>`
  )).join('');

  return `<div class="panel" style="margin-bottom: 1rem;">
    <div style="display:flex; flex-wrap:wrap; gap:1rem; align-items:flex-end; justify-content:space-between;">
      <div style="flex: 1; min-width: 240px;">
        <label style="display:block; font-weight:700; margin-bottom:0.35rem; color:var(--navy);">Cliente em atendimento:</label>
        <select id="admin-client-select" style="width:100%; padding:0.55rem;">
          ${clients.length ? options : '<option value="">Nenhum cliente cadastrado ainda</option>'}
        </select>
      </div>
      ${activeClient?.email || activeClient?.telefone ? `
        <div style="font-size:0.85rem; color:#4f5b70;">
          ${activeClient.telefone ? `<span>📱 ${escapeHtml(activeClient.telefone)}</span> ` : ''}
          ${activeClient.email ? `<span>✉️ ${escapeHtml(activeClient.email)}</span>` : ''}
        </div>
      ` : ''}
    </div>

    ${activeClient?.observacoes ? `
      <details class="intake-box" open>
        <summary>📋 Ficha de Acolhimento Familiar e Emocional de ${escapeHtml(activeClient.nome)}</summary>
        <div class="intake-content">${escapeHtml(activeClient.observacoes)}</div>
      </details>
    ` : ''}
  </div>

  <form id="admin-new-client-form" class="panel" style="margin-bottom: 1rem; display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); align-items: end;">
    <label>Cadastrar novo cliente *<input id="new-client-name" required placeholder="Nome completo" /></label>
    <label>Telefone<input id="new-client-phone" placeholder="(00) 00000-0000" /></label>
    <label>E-mail<input id="new-client-email" type="email" placeholder="cliente@email.com" /></label>
    <label>Anotações iniciais<input id="new-client-notes" placeholder="Observações da administradora" /></label>
    <button class="primary" type="submit">+ Salvar cliente</button>
  </form>`;
}

export function renderSessionPage({ session, user, selectedId, catalog, clients = [], activeClient = null }) {
  const isAdmin = user.role === 'admin';
  const selectedCharacter = session.personagens.find((character) => character.id === selectedId);
  const characterPanel = isAdmin
    ? renderSessionList(session, selectedId)
    : `${renderCharacterLibrary(catalog, session, selectedId)}
      <div class="helper" style="margin-top:.6rem;">Adicione pessoas, animais ou elementos e arraste-os para o círculo.</div>`;

  return `<div class="shell">
    <header>
      <img src="assets/logo-liane-amaral.jpeg" alt="">
      <div><h1>Espaço Sistêmico</h1><small>Liane Amaral · Bióloga Sistêmica</small></div>
      <div class="spacer"></div>
      <span class="mode">${isAdmin ? 'Atendimento — Administradora' : `Cliente: ${escapeHtml(user.nome)}`}</span>
      <button class="logout" id="logout">Sair</button>
    </header>
    <div class="page">
      ${isAdmin ? renderAdminClientBar(clients, activeClient) : ''}
      <div class="intro">
        <div>
          <h2>${isAdmin ? `Condução do atendimento${activeClient ? `: ${escapeHtml(activeClient.nome)}` : ''}` : 'Preparação da sua sessão'}</h2>
          <p>${isAdmin
    ? 'Movimente os elementos durante o atendimento e envie seu retorno abaixo.'
    : 'Escolha os personagens, defina seus nomes e sentimentos, e organize-os no círculo.'}</p>
        </div>
        ${isAdmin ? '' : '<button class="secondary" id="reset">Limpar círculo</button>'}
      </div>
      <div class="layout">
        <aside class="panel">
          <h3>${isAdmin ? 'Elementos da sessão' : 'Biblioteca'}</h3>
          ${characterPanel}
        </aside>
        <section class="panel stage-panel">
          <h3>Círculo da sessão</h3>
          <div class="circle-stage" id="stage"><i class="cross-x"></i><i class="cross-y"></i>${renderStage(session)}</div>
          <p class="helper">${isAdmin
    ? 'Arraste qualquer figura para representar o movimento sistêmico.'
    : 'Arraste cada figura até a posição que melhor representa sua percepção.'}</p>
        </section>
        <aside class="panel">
          <h3>${selectedCharacter ? `Personalizar: ${escapeHtml(selectedCharacter.nome)}` : 'Detalhes'}</h3>
          ${selectedCharacter
    ? renderCustomizer(selectedCharacter, true)
    : '<p class="empty">Clique em uma figura para editar o nome, cor, tamanho ou sentimento.</p>'}
          <h4>Histórico de movimentos</h4>
          <ul class="history">${renderHistory(session)}</ul>
        </aside>
      </div>
      ${renderFeedbackSection(session, isAdmin)}
    </div>
  </div>`;
}