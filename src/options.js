'use strict';

const groups = [
  ['Conta', [
    ['account', 'Nome da conta', 'Elemento que mostra só o nome do treinador.'],
    ['trainerLevel', 'Nível do treinador', 'Elemento que mostra o nível do treinador, como Nv 2000.']
  ]],
  ['Top Catch semanal', [
    ['openWeekly', 'Abrir ranking semanal', 'Sequência de cliques que abre a lista pessoal da semana.', 'texto:Ranks'],
    ['weeklyPanel', 'Painel semanal', 'Contêiner visível que engloba a semana, o contador e a lista.'],
    ['week', 'Identificador da semana', 'Elemento de texto estável durante a semana, como uma data absoluta do período.'],
    ['count', 'Contador de espécies únicas', 'Elemento que mostra apenas a quantidade de espécies da conta.'],
    ['entries', 'Nomes já capturados', 'Selecione os elementos com os nomes exatos das espécies. Inclua todas as páginas na mesma visualização.'],
    ['closeWeekly', 'Fechar ranking', 'Sequência de cliques para fechar o painel e voltar à caçada.']
  ]],
  ['Hunts e captura', [
    ['openMap', 'Abrir mapa e selecionar região', 'Use {região} ou {espécie} para inserir os dados do alvo no seletor.', 'texto:Mapa'],
    ['huntSpecies', 'Nomes selecionáveis das hunts', 'O elemento deve conter só o nome da espécie e aceitar clique.'],
    ['confirmTravel', 'Confirmar entrada', 'Sequência opcional para confirmar a entrada na hunt.'],
    ['activeSpecies', 'Espécie da hunt atual', 'Elemento que mostra apenas o nome da espécie-alvo da hunt atual.'],
    ['autoCatch', 'Lançar até Capturar', 'Checkbox ou rótulo do Auto-Catch VIP.', 'texto:Lançar até Capturar VIP'],
    ['continuous', 'Lançar sem Parar', 'Checkbox ou rótulo da captura contínua.', 'texto:Lançar sem Parar VIP']
  ]]
];
const sequences = new Set(['openWeekly', 'closeWeekly', 'openMap', 'confirmTravel']);
const el = id => document.getElementById(id);

async function initialize() {
  const {profile, milestone, catalog, source} = await chrome.storage.local.get(['profile', 'milestone', 'catalog', 'source']);
  const manual = el('manual');
  manual.checked = source === 'manual';
  const showCatalog = count => {
    el('catalog-summary').textContent = count ? `${count} hunts no catálogo salvo.` : 'Nenhum catálogo salvo.';
  };
  const catalogForm = el('catalog-form');
  const importButton = catalogForm.querySelector('button[type="submit"]');
  showCatalog(catalog?.length);
  catalogForm.addEventListener('submit', async event => {
    event.preventDefault();
    importButton.disabled = true;
    try {
      const catalog = WeeklyCatch.catalogFromText(el('catalog-input').value);
      await chrome.storage.local.set({catalog, catalogAt: new Date().toISOString()});
      showCatalog(catalog.length);
      el('catalog-input').value = '';
      el('catalog-status').textContent = 'Catálogo salvo. Ele será usado na próxima sessão.';
    } catch (error) {
      el('catalog-status').textContent = error.message;
    } finally {
      importButton.disabled = false;
    }
  });
  el('milestone').value = milestone ?? '';
  for (const [title, fields] of groups) {
    const fieldset = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = title;
    fieldset.append(legend);
    for (const [id, title, detail, initial = ''] of fields) {
      const label = document.createElement('label');
      label.append(title);
      const control = document.createElement(sequences.has(id) ? 'textarea' : 'input');
      control.id = id;
      control.value = profile?.[id] ?? initial;
      control.required = id !== 'confirmTravel';
      const hint = document.createElement('small');
      hint.id = `hint-${id}`;
      hint.textContent = detail;
      control.setAttribute('aria-describedby', hint.id);
      label.append(control, hint);
      fieldset.append(label);
    }
    el('fields').append(fieldset);
  }
  const updateMode = () => {
    el('manual-fields').hidden = catalogForm.hidden = !manual.checked;
    for (const control of el('fields').querySelectorAll('input, textarea')) control.disabled = !manual.checked;
  };
  manual.addEventListener('change', updateMode);
  updateMode();
  el('settings').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const profile = {};
      for (const [, fields] of (manual.checked ? groups : [])) {
        for (const [id] of fields) {
          profile[id] = el(id).value.trim();
          for (const selector of profile[id].split('\n').map(value => value.trim()).filter(Boolean)) {
            if (!selector.startsWith('texto:')) {
              try {
                document.querySelector(selector.replaceAll('{região}', 'Kanto').replaceAll('{espécie}', 'Pidgey'));
              } catch {
                throw new Error(`Seletor inválido em ${fields.find(field => field[0] === id)[1]}: ${selector}`);
              }
            }
          }
        }
      }
      const milestone = el('milestone').value ? Number(el('milestone').value) : null;
      if (milestone !== null && (!Number.isSafeInteger(milestone) || milestone < 1)) throw new Error('Informe um milestone inteiro positivo.');
      const preferences = {milestone, source: manual.checked ? 'manual' : 'automatic'};
      if (manual.checked) preferences.profile = profile;
      await chrome.storage.local.set(preferences);
      el('status').textContent = 'Opções salvas. Recarregue a sessão para aplicar as mudanças.';
    } catch (error) {
      el('status').textContent = error.message;
    }
  });
}

initialize().catch(error => { el('status').textContent = error.message; });
