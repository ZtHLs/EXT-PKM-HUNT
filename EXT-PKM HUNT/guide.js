'use strict';

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || message.action !== 'importCatalog') return;
  (async () => {
    if (location.hash !== '#pokedex') throw new Error('Abra a aba Pokédex no guia.');
    const table = document.querySelector('#app table.data-table');
    if (!table) throw new Error('A tabela do guia ainda não está disponível.');
    const catalog = WeeklyCatch.catalogFromTable(table);
    if (!catalog.length) throw new Error('Nenhuma hunt encontrada. Confira os filtros do guia.');
    await chrome.storage.local.set({catalog, catalogAt: new Date().toISOString()});
    return {message: `${catalog.length} entradas importadas do guia.`};
  })().then(respond, error => respond({error: error.message}));
  return true;
});
