'use strict';

const el = id => document.getElementById(id);
el('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());

async function initialize() {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
  const url = tab?.url ? new URL(tab.url) : null;
  const game = url?.origin === 'https://pokeidle.io' && /^\/app\/?$/.test(url.pathname);
  const guide = url?.origin === 'https://pokeidleguide.io';
  const show = message => { el('status').textContent = message; };
  async function catalogStatus() {
    const {catalog, catalogAt, milestone} = await chrome.storage.local.get(['catalog', 'catalogAt', 'milestone']);
    const date = catalogAt ? new Date(catalogAt).toLocaleDateString('pt-BR') : '';
    const inventory = catalog?.length ? `${catalog.length} entradas importadas em ${date}` : 'Catálogo ainda não importado';
    const goal = milestone ? `meta de ${milestone} espécies` : 'todas as hunts liberadas';
    el('catalog').textContent = `${inventory} · ${goal}`;
  }
  function render(response) {
    show(response?.error ?? response?.message ?? 'Recarregue a aba depois de instalar a extensão.');
    if (game) {
      el('start').disabled = Boolean(response?.running);
      el('stop').disabled = !response?.running;
    }
  }
  async function send(action) {
    try {
      render(await chrome.tabs.sendMessage(tab.id, {action}));
    } catch {
      render(null);
    }
  }

  await catalogStatus();
  el('start').hidden = el('stop').hidden = !game;
  el('import').hidden = !guide;
  if (game) {
    for (const action of ['start', 'stop']) el(action).addEventListener('click', () => send(action));
    await send('status');
    let reading = false;
    setInterval(async () => {
      if (reading) return;
      reading = true;
      try { await send('status'); } finally { reading = false; }
    }, 1000);
  } else if (guide) {
    show('Abra Pokédex → Captura e Shiny e limpe os filtros antes de importar.');
    el('import').addEventListener('click', async () => {
      el('import').disabled = true;
      try {
        await send('importCatalog');
        await catalogStatus();
      } finally {
        el('import').disabled = false;
      }
    });
  } else {
    show('Abra o jogo para iniciar ou a Pokédex do guia para importar as hunts.');
  }
}

initialize().catch(error => { el('status').textContent = error.message; });
