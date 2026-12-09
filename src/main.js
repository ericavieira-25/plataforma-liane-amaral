import { SessionService } from './application/session-service.js';
import { characterCatalog } from './domain/character-catalog.js';
import { SupabaseSessionRepository } from './infrastructure/supabase-repository.js';
import { escapeHtml, renderSessionPage } from './ui/session-view.js';

const app = document.querySelector('#app');
const repository = new SupabaseSessionRepository();
const sessionService = new SessionService(repository);

let user = null;
let selectedCharacterId = null;
let clientsList = [];
let activeClient = null;
let recordedAudioBlob = null;

function buildIntakeSummary() {
  const answers = [
    ['1. Núcleo familiar e clima em casa', document.querySelector('#q1-familia')?.value],
    ['2. Motivo principal do atendimento', document.querySelector('#q2-motivo')?.value],
    ['3. Sentimentos predominantes', document.querySelector('#q3-sentimentos')?.value],
    ['4. Perdas, lutos ou rompimentos na família', document.querySelector('#q4-historia')?.value],
    ['5. Relação com pai e mãe / origem', document.querySelector('#q5-origem')?.value],
    ['6. Expectativa de restauração', document.querySelector('#q6-expectativa')?.value],
  ];

  return answers
    .filter(([, ans]) => ans && ans.trim())
    .map(([question, ans]) => `${question}:\n${ans.trim()}`)
    .join('\n\n');
}

function start() {
  app.replaceChildren(document.querySelector('#login-template').content.cloneNode(true));

  const roleSelect = document.querySelector('#role');
  const clienteFields = document.querySelector('#cliente-fields');
  const novoClienteForm = document.querySelector('#novo-cliente-form');
  const adminFields = document.querySelector('#admin-fields');
  const clientNameInput = document.querySelector('#client-name');
  const clientPhoneInput = document.querySelector('#client-phone');
  const adminEmailInput = document.querySelector('#admin-email');
  const adminPassInput = document.querySelector('#admin-password');
  const submitBtn = document.querySelector('#login-submit');
  const requiredIntakeInputs = ['#q1-familia', '#q2-motivo', '#q3-sentimentos']
    .map((sel) => document.querySelector(sel));

  function syncRoleFields() {
    const mode = roleSelect.value;
    const isAdmin = mode === 'admin';
    const isNewClient = mode === 'novo_cliente';

    clienteFields.hidden = isAdmin;
    novoClienteForm.hidden = !isNewClient;
    adminFields.hidden = !isAdmin;

    clienteFields.querySelectorAll('input, textarea').forEach((el) => {
      el.disabled = isAdmin;
    });
    novoClienteForm.querySelectorAll('input, textarea').forEach((el) => {
      el.disabled = isAdmin || !isNewClient;
    });
    adminFields.querySelectorAll('input').forEach((el) => {
      el.disabled = !isAdmin;
    });

    clientNameInput.required = !isAdmin;
    clientPhoneInput.required = !isAdmin;
    adminEmailInput.required = isAdmin;
    adminPassInput.required = isAdmin;
    requiredIntakeInputs.forEach((el) => {
      if (el) el.required = isNewClient;
    });

    if (isAdmin) {
      submitBtn.textContent = 'Entrar como Administradora';
    } else if (isNewClient) {
      submitBtn.textContent = 'Enviar ficha e acessar ambiente';
    } else {
      submitBtn.textContent = 'Acessar minha sessão';
    }
  }

  roleSelect.addEventListener('change', syncRoleFields);
  syncRoleFields();

  document.querySelector('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    submitBtn.disabled = true;
    submitBtn.textContent = 'Conectando...';

    try {
      const mode = roleSelect.value;

      if (mode === 'admin') {
        const email = adminEmailInput.value.trim();
        const password = adminPassInput.value;
        await repository.loginAdmin(email, password);

        user = { nome: 'Liane Amaral', role: 'admin' };
        clientsList = await repository.listClients();
        activeClient = clientsList[0] || null;
        repository.setClient(activeClient?.id || null);
        await repository.loadFromCloud();
      } else {
        const isNewClient = mode === 'novo_cliente';
        const clientRecord = await repository.registerOrFindClient({
          nome: clientNameInput.value,
          telefone: clientPhoneInput.value,
          email: isNewClient ? document.querySelector('#client-email').value : '',
          observacoes: isNewClient ? buildIntakeSummary() : '',
        });
        activeClient = clientRecord;
        user = { nome: clientRecord.nome, role: 'cliente', clientId: clientRecord.id };
      }

      render();
    } catch (error) {
      showToast(error.message || 'Erro ao acessar a plataforma.');
      submitBtn.disabled = false;
      syncRoleFields();
    }
  });
}

function render() {
  let session;
  try {
    session = sessionService.getSession();
  } catch (error) {
    console.error('Não foi possível carregar a sessão.', error);
    app.innerHTML = `<section class="error-panel" role="alert">
      <h1>Não foi possível carregar a sessão</h1>
      <p>${escapeHtml(error.message)}</p>
      <button class="secondary" id="back-to-login">Voltar</button>
    </section>`;
    document.querySelector('#back-to-login').addEventListener('click', start);
    return;
  }

  if (!selectedCharacterId || !session.personagens.some((character) => character.id === selectedCharacterId)) {
    selectedCharacterId = session.personagens[0]?.id || null;
  }

  app.innerHTML = renderSessionPage({
    session,
    user,
    selectedId: selectedCharacterId,
    catalog: characterCatalog,
    clients: clientsList,
    activeClient,
  });
  bind(session);
}

function bind(session) {
  document.querySelector('#logout').addEventListener('click', async () => {
    if (user?.role === 'admin') await repository.logoutAdmin();
    user = null;
    activeClient = null;
    start();
  });

  document.querySelector('#admin-client-select')?.addEventListener('change', async (event) => {
    const clientId = event.target.value;
    activeClient = clientsList.find((c) => c.id === clientId) || null;
    repository.setClient(activeClient?.id || null);
    selectedCharacterId = null;
    await repository.loadFromCloud();
    render();
  });

  document.querySelector('#admin-new-client-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const created = await repository.registerOrFindClient({
        nome: document.querySelector('#new-client-name').value,
        telefone: document.querySelector('#new-client-phone').value,
        email: document.querySelector('#new-client-email').value,
        observacoes: document.querySelector('#new-client-notes').value,
      });
      clientsList = await repository.listClients();
      activeClient = created;
      selectedCharacterId = null;
      showToast(`Cliente "${created.nome}" cadastrado com sucesso!`);
      render();
    } catch (error) {
      showToast(error.message);
    }
  });

  const recordBtn = document.querySelector('#btn-record-audio');
  if (recordBtn) {
    let mediaRecorder = null;
    let chunks = [];
    recordedAudioBlob = null;

    recordBtn.addEventListener('click', async () => {
      const status = document.querySelector('#record-status');
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
        recordBtn.textContent = '🎙️ Gravar áudio novamente';
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        chunks = [];
        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorder.onstop = () => {
          recordedAudioBlob = new Blob(chunks, { type: 'audio/webm' });
          status.textContent = 'Áudio gravado pronto para envio!';
          stream.getTracks().forEach((t) => t.stop());
        };
        mediaRecorder.start();
        recordBtn.textContent = '⏹️ Parar gravação';
        status.textContent = 'Gravando...';
      } catch {
        showToast('Permita o acesso ao microfone no navegador para gravar áudio.');
      }
    });
  }

  document.querySelector('#admin-feedback-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = document.querySelector('#fb-submit');
    btn.disabled = true;
    btn.textContent = 'Enviando retorno...';

    try {
      const texto = document.querySelector('#fb-text').value;
      const audioFile = document.querySelector('#fb-audio-file').files[0] || recordedAudioBlob;
      const videoFile = document.querySelector('#fb-video-file').files[0];

      let audioUrl = '';
      let videoUrl = '';

      if (audioFile) {
        audioUrl = await repository.uploadMedia(audioFile, 'audio');
      }
      if (videoFile) {
        videoUrl = await repository.uploadMedia(videoFile, 'video');
      }

      if (!texto.trim() && !audioUrl && !videoUrl) {
        throw new Error('Escreva uma mensagem ou anexe um áudio/vídeo antes de publicar.');
      }

      sessionService.addFeedback({ texto, audioUrl, videoUrl }, user);
      recordedAudioBlob = null;
      showToast('Retorno publicado com sucesso para o cliente!');
      render();
    } catch (error) {
      showToast(error.message);
      btn.disabled = false;
      btn.textContent = 'Publicar retorno para o cliente';
    }
  });

  document.querySelector('#reset')?.addEventListener('click', () => runAction(() => {
    sessionService.reset();
    selectedCharacterId = null;
    render();
  }));

  document.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', () => runAction(() => {
      const character = characterCatalog.find((item) => item.id === button.dataset.add);
      if (!character) return;
      sessionService.addCharacter(character, user);
      selectedCharacterId = character.id;
      render();
    }));
  });

  document.querySelectorAll('[data-select]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedCharacterId = button.dataset.select;
      render();
    });
  });

  document.querySelector('#save-custom')?.addEventListener('click', () => runAction(() => {
    const changes = Object.fromEntries(
      [...document.querySelectorAll('[data-field]')].map((input) => [input.dataset.field, input.value]),
    );
    sessionService.updateCharacter(selectedCharacterId, changes, user);
    render();
    showToast('Alterações salvas no banco de dados.');
  }));

  document.querySelector('#remove')?.addEventListener('click', () => runAction(() => {
    sessionService.removeCharacter(selectedCharacterId, user);
    selectedCharacterId = null;
    render();
  }));

  document.querySelectorAll('[data-person]').forEach((element) => bindDrag(element, session));
}

function bindDrag(element, session) {
  let active = false;
  let position = null;

  element.addEventListener('pointerdown', (event) => {
    active = true;
    element.setPointerCapture(event.pointerId);
    selectedCharacterId = element.dataset.person;
    updateDragPosition(event);
  });

  element.addEventListener('pointermove', (event) => {
    if (active) updateDragPosition(event);
  });

  element.addEventListener('pointerup', () => {
    if (!active) return;
    active = false;
    const character = session.personagens.find((item) => item.id === element.dataset.person);
    if (!character || !position) return;

    runAction(() => {
      sessionService.moveCharacter(character.id, position, user);
      render();
    });
  });

  element.addEventListener('pointercancel', () => {
    active = false;
  });

  function updateDragPosition(event) {
    const stage = document.querySelector('#stage');
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    position = {
      x: (event.clientX - bounds.left) / bounds.width * 100,
      y: (event.clientY - bounds.top) / bounds.height * 100,
    };
    element.style.left = `${position.x}%`;
    element.style.top = `${position.y}%`;
  }
}

function runAction(action) {
  try {
    action();
  } catch (error) {
    console.error('Não foi possível concluir a ação.', error);
    showToast(error instanceof Error ? error.message : 'Não foi possível concluir a ação.');
  }
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  document.body.append(toast);
  setTimeout(() => toast.remove(), 3500);
}

start();