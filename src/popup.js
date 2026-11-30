'use strict';

const el = id => document.getElementById(id);
el('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());

async function initialize() {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
  const url = tab?.url ? new URL(tab.url) : null;
  const game = url?.origin === 'https://pokeidle.io' && /^\/app\/?$/.test(url.pathname);
  const show = message => { el('status').textContent = message; };
  let reading = false;
  let commandPending = false;
  let commandVersion = 0;
  async function catalogStatus() {
    const {catalog, catalogAt, milestone} = await chrome.storage.local.get(['catalog', 'catalogAt', 'milestone']);
    const date = catalogAt ? new Date(catalogAt).toLocaleDateString('pt-BR') : '';
    const inventory = catalog?.length ? `${catalog.length} hunts${date ? ` · atualizado em ${date}` : ''}` : 'Importe um catálogo em Opções';
    const goal = milestone ? `meta de ${milestone} espécies` : 'todas as hunts liberadas';
    el('catalog').textContent = `${inventory} · ${goal}`;
  }
  function render(response) {
    const message = response?.error ?? response?.message ?? 'Recarregue a aba para conectar a extensão.';
    if (el('status').textContent !== message) show(message);
    const stopping = Boolean(response?.stopping);
    el('start').disabled = !response || Boolean(response.running);
    el('stop').disabled = !response?.running || stopping;
    el('stop').textContent = stopping ? 'Parando…' : 'Parar progresso semanal';
  }
  async function send(action) {
    const poll = action === 'status';
    if (commandPending || (poll && reading)) return;
    if (poll) {
      reading = true;
    } else {
      commandPending = true;
      commandVersion++;
      el('start').disabled = true;
      el('stop').disabled = true;
    }
    const version = commandVersion;
    try {
      const response = await chrome.tabs.sendMessage(tab.id, {action});
      if (version === commandVersion) render(response);
    } catch {
      if (version === commandVersion) render(null);
    } finally {
      if (poll) reading = false;
      else commandPending = false;
    }
  }

  await catalogStatus();
  if (game) {
    for (const action of ['start', 'stop']) el(action).addEventListener('click', () => send(action));
    await send('status');
    setInterval(() => send('status'), 1000);
  } else {
    show('Abra uma aba do jogo para iniciar ou use Opções para configurar a extensão.');
  }
}

initialize().catch(error => { el('status').textContent = error.message; });
