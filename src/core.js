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

  function catalogFromText(text) {
    const catalog = [];
    let firstRow = true;
    for (const [index, line] of text.split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      const fields = line.split('\t').map(clean);
      const header = firstRow && fields.map(key).join('\t') === 'id\tespecie\tregiao\tnivel';
      firstRow = false;
      if (header) continue;
      const [rawId, name, region, rawLevel] = fields;
      const id = /^#?\d+$/.test(rawId) ? Number(rawId.replace(/^#/, '')) : NaN;
      const minLevel = number(rawLevel?.replace(/^(?:nv\.?|nível|nivel|lvl\.?|level)\s+/i, ''));
      if (fields.length !== 4 || !Number.isSafeInteger(id) || id < 1 || !name || !region ||
          !Number.isSafeInteger(minLevel) || minLevel < 1) {
        throw new Error(`Linha ${index + 1} inválida. Use ID, espécie, região e nível em quatro colunas separadas por tabulação.`);
      }
      catalog.push({id: String(id), name, region, minLevel});
    }
    if (!catalog.length) throw new Error('Cole ao menos uma hunt para importar.');
    return catalog;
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

  function planMap(hunts, caught) {
    const byRegion = new Map();
    const all = new Set();
    for (const hunt of hunts) {
      const region = byRegion.get(hunt.regionId) ?? {pending: new Set(), total: new Set(), targets: []};
      byRegion.set(hunt.regionId, region);
      const missing = [];
      for (const name of hunt.species) {
        const species = key(name);
        region.total.add(species);
        if (caught.has(species)) continue;
        all.add(species);
        region.pending.add(species);
        missing.push(species);
      }
      if (missing.length) region.targets.push({...hunt, missing});
    }
    for (const region of byRegion.values()) {
      if (!region.targets.length) continue;
      region.targets.sort((a, b) => a.minLevel - b.minLevel);
      return {target: region.targets[0], regionRemaining: region.pending.size, regionTotal: region.total.size, pending: all.size};
    }
    return {pending: 0};
  }

  return {clean, key, number, level, catalogFromText, plan, planMap, snapshot};
})();
