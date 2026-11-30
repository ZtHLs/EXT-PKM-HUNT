'use strict';

globalThis.WeeklyCatch = (() => {
  const clean = value => String(value ?? '').trim().replace(/\s+/g, ' ');
  const key = value => clean(value).normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/[’‘]/g, "'").replace(/[‐‑–]/g, '-');
  const number = value => {
    const text = clean(value);
    if (!/^\d+$|^\d{1,3}(?:[., ]\d{3})+$/.test(text)) return NaN;
    return Number(text.replace(/\D/g, ''));
  };
  const level = value => {
    const text = clean(value);
    const match = text.match(/(?:^|\s)(?:nv\.?|n[ií]vel|lvl\.?|level)\s*(\d[\d.,]*)/i);
    return number(match ? match[1] : text);
  };

  function catalogFromTable(table) {
    const headers = [...(table.tHead?.rows[0]?.cells ?? [])].map(cell => key(cell.innerText));
    const columns = [
      headers.findIndex(header => header.startsWith('#id')),
      headers.indexOf('pokemon'),
      headers.indexOf('hunt')
    ];
    if (columns.includes(-1)) throw new Error('Abra Pokédex → Captura e Shiny no guia.');
    return [...table.tBodies[0].rows].flatMap(row => {
      const [rawId, name, hunt] = columns.map(index => clean(row.cells[index]?.innerText));
      const id = rawId.match(/^#(\d+)$/)?.[1]?.replace(/^0+(?=\d)/, '');
      const area = hunt.match(/^(.+?),\s*Nv\.?\s*([\d.,]+)$/i);
      const minLevel = number(area?.[2]);
      if (!id || !name || !Number.isSafeInteger(minLevel) || minLevel < 1) return [];
      return [{id, name, region: area[1], minLevel}];
    });
  }

  function plan(catalog, trainerLevel, caught) {
    const names = new Map();
    for (const species of catalog) {
      const name = key(species.name);
      const ids = names.get(name) ?? new Set();
      ids.add(species.id);
      names.set(name, ids);
    }
    const unique = new Map();
    for (const target of catalog) {
      if (target.minLevel > trainerLevel || names.get(key(target.name)).size !== 1) continue;
      const previous = unique.get(target.id);
      if (!previous || target.minLevel < previous.minLevel) unique.set(target.id, target);
    }
    return [...unique.values()].filter(target => !caught.has(key(target.name)))
      .sort((a, b) => a.minLevel - b.minLevel || Number(a.id) - Number(b.id));
  }

  function snapshot(week, countText, entries) {
    const count = number(countText);
    const caught = new Set(entries.map(key).filter(Boolean));
    if (!clean(week) || !Number.isSafeInteger(count) || count !== caught.size || entries.length !== count) {
      throw new Error('A lista semanal está incompleta ou o contador não corresponde às espécies visíveis.');
    }
    return {week: clean(week), caught, count};
  }

  return {clean, key, number, level, catalogFromTable, plan, snapshot};
})();
