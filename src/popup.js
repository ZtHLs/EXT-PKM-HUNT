'use strict';

const el = id => document.getElementById(id);

function sessionDuration(startedAt, endedAt) {
  const seconds = Number.isFinite(startedAt) ? Math.max(0, Math.floor(((endedAt ?? Date.now()) - startedAt) / 1000)) : 0;
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}

async function initialize() {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
  const url = tab?.url ? new URL(tab.url) : null;
  const game = url?.origin === 'https://pokeidle.io' && /^\/app\/?$/.test(url.pathname);
  const show = message => { el('status-message').textContent = message; };
  let reading = false;
  let commandPending = false;
  let commandVersion = 0;
  function render(response) {
    const message = response?.error ?? response?.message ?? 'Recarregue a aba para conectar a extensão.';
    if (el('status-message').textContent !== message) show(message);
    el('status').dataset.state = response?.completed ? 'complete' : '';
    let huntContext = '';
    if (response?.hunt) {
      const level = Number.isSafeInteger(response.pokemonLevel) ? ` · Nv. ${response.pokemonLevel.toLocaleString('pt-BR')}` : '';
      huntContext = `Hunt atual: ${response.hunt}${level}`;
      if (response.huntRegion) huntContext += `\nMapa: ${response.huntRegion}`;
    }
    const hunt = el('hunt-context');
    if (hunt.textContent !== huntContext) hunt.textContent = huntContext;
    hunt.hidden = !huntContext;
    el('session-details').hidden = !response;
    el('trainer-name').textContent = response?.trainerName || '—';
    const trainerLevel = response?.trainerLevel;
    el('trainer-level').textContent = Number.isSafeInteger(trainerLevel) ? trainerLevel.toLocaleString('pt-BR') : '—';
    el('session-captures').textContent = (response?.sessionCaptures ?? 0).toLocaleString('pt-BR');
    el('session-time').textContent = sessionDuration(response?.sessionStartedAt, response?.sessionEndedAt);
    const stopping = Boolean(response?.stopping);
    const busy = response?.checking || response?.running;
    el('start').disabled = !response?.ready || busy;
    el('stop').disabled = !busy || stopping;
    el('refresh').disabled = !response || Boolean(response.checking) || stopping;
    el('stop').textContent = stopping ? 'Parando…' : 'Parar progresso';
    const details = [];
    if (response?.week) details.push(`${response.week} · ${response.caught} no Top Catch`);
    const bar = el('region-progress');
    bar.hidden = !response?.region || !response.regionTotal;
    if (!bar.hidden) {
      const remaining = response.regionRemaining;
      details.push(`${response.region} · ${remaining} de ${response.regionTotal} espécies ainda pendentes`);
      bar.max = response.regionTotal;
      bar.value = response.regionTotal - remaining;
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

  if (game) {
    for (const action of ['start', 'stop', 'refresh']) el(action).addEventListener('click', () => send(action));
    await send('inspect');
    setInterval(() => send('status'), 1000);
  } else {
    show('Abra a aba do PokeIdle.io para consultar o progresso semanal.');
  }
}

initialize().catch(error => { el('status-message').textContent = error.message; });
