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
    const {catalog, milestone, source} = await chrome.storage.local.get(['catalog', 'milestone', 'source']);
    const inventory = source === 'manual' ? `Catálogo manual · ${catalog?.length ?? 0} hunts` : 'Mapa e Pokédex do jogo';
    const goal = milestone ? `meta de ${milestone} espécies` : 'todas as hunts liberadas';
    el('catalog').textContent = `${inventory} · ${goal}`;
  }
  function render(response) {
    const message = response?.error ?? response?.message ?? 'Recarregue a aba para conectar a extensão.';
    if (el('status').textContent !== message) show(message);
    const stopping = Boolean(response?.stopping);
    const busy = response?.checking || response?.running;
    el('start').disabled = !response?.ready || busy;
    el('stop').disabled = !response?.running || stopping;
    el('refresh').disabled = !response || busy;
    el('stop').textContent = stopping ? 'Parando…' : 'Parar progresso semanal';
    const details = [];
    if (response?.week) details.push(`${response.week} · ${response.caught} no Top Catch`);
    if (response?.hunt) details.push(`Hunt atual: ${response.hunt}`);
    if (response?.region && response.regionRemaining != null) {
      details.push(`${response.region} · faltam ${response.regionRemaining} de ${response.regionTotal} espécies liberadas`);
    }
    if (response?.regions != null) details.push(`${response.regions} regiões liberadas · ${response.pending} espécies pendentes`);
    const progress = details.join('\n');
    if (el('progress').textContent !== progress) el('progress').textContent = progress;
    el('progress').hidden = !progress;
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
      el('refresh').disabled = true;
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
    for (const action of ['start', 'stop', 'refresh']) el(action).addEventListener('click', () => send(action));
    await send('inspect');
    setInterval(() => send('status'), 1000);
  } else {
    show('Abra uma aba do jogo para iniciar ou use Opções para configurar a extensão.');
  }
}

initialize().catch(error => { el('status').textContent = error.message; });
