'use strict';

(() => {
  if (!/^\/app\/?$/.test(location.pathname)) return;
  const {clean, key, number, planMap} = WeeklyCatch;
  const openPokedex = 'button[data-modal="pokedex"]';
  const pokedexPanel = '#dex-painel';
  const weeklyPanel = '#tc';
  let job = null;
  let refreshQueued = false;
  let lastInspection = 0;
  let weekDeadline = 0;
  let status = {message: 'Verificando o jogo ao abrir o painel.', running: false};

  function visible(element) {
    return Boolean(element?.getClientRects().length && getComputedStyle(element).visibility === 'visible');
  }

  function nodes(spec, root = document) {
    return [...root.querySelectorAll(spec)].filter(visible);
  }

  function one(spec, label, root) {
    const result = nodes(spec, root);
    if (result.length !== 1) throw new Error(`Esperava um elemento visível para ${label}; encontrei ${result.length}.`);
    return result[0];
  }

  function click(element) {
    if (element.closest('[aria-disabled="true"], [inert], :disabled')) {
      throw new Error('O controle do jogo está desativado.');
    }
    element.click();
  }

  function sleep(ms, signal) {
    signal?.throwIfAborted();
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      signal?.addEventListener('abort', onAbort, {once: true});
    });
  }

  async function waitFor(read, signal, timeout = 6000) {
    const deadline = Date.now() + timeout;
    let lastError;
    do {
      signal?.throwIfAborted();
      try {
        const value = read();
        if (value) return value;
      } catch (error) {
        lastError = error;
      }
      await sleep(250, signal);
    } while (Date.now() < deadline);
    throw lastError ?? new Error('O jogo não confirmou a ação no prazo esperado.');
  }

  async function clickWhenReady(selector, label, signal) {
    const element = await waitFor(() => one(selector, label), signal);
    signal.throwIfAborted();
    click(element);
  }

  function trainerLevel() {
    const value = number(one('#tr-level', 'nível do treinador').innerText);
    if (!Number.isSafeInteger(value) || value < 1) throw new Error('Nível do treinador não identificado.');
    return value;
  }

  function currentAccount() {
    const account = clean(one('#tr-nick', 'nome da conta').innerText);
    if (!account || account === '—') throw new Error('Entre no jogo para consultar o Top Catch.');
    return account;
  }

  function sameAccount(account) {
    if (currentAccount() !== account) throw new Error('A conta ativa mudou.');
  }

  function closePanel(selector) {
    if (nodes(selector).length === 1) click(one('#modal-fechar', 'fechar painel'));
  }

  function canOpenPanel(...panels) {
    return !nodes('#modal:not(.hidden)').length || panels.some(panel => nodes(panel).length === 1);
  }

  function nativeSnapshot(panel) {
    const all = panel.querySelector('#tc-gers [data-ger="0"]:not(.on)');
    const onlyNew = panel.querySelector('#tc-so-semana:checked');
    if (onlyNew || all) {
      click(onlyNew ?? all);
      return null;
    }
    if (panel.querySelector('.tc-heroi.apurando, #tc-msg .tc-carregando')) return null;
    const week = clean(one('.tc-datas > span', 'período semanal', panel).innerText);
    const count = number(one('#tc-n', 'contador semanal', panel).dataset.n);
    const cards = nodes('#tc-grade .tc-card[data-chave]', panel);
    const ids = new Set(cards.map(card => card.dataset.chave));
    const names = cards.map(card => key(card.querySelector('.dx-nome')?.innerText));
    if (!week || !Number.isSafeInteger(count) || ids.has('') || ids.size !== count || cards.length !== count || names.includes('')) {
      throw new Error('A lista semanal ainda não corresponde ao total da Pokédex.');
    }
    return {week, count, caught: new Set(names)};
  }

  async function weekly(signal, previousWeek) {
    let fingerprint;
    try {
      if (!nodes(weeklyPanel).length) {
        if (!nodes(pokedexPanel).length) await clickWhenReady(openPokedex, 'abrir Pokédex', signal);
        await clickWhenReady('#dex-abas [data-painel="topcatch"]', 'abrir Top Catch', signal);
      }
      return await waitFor(() => {
        const panel = one(weeklyPanel, 'painel semanal');
        const next = nativeSnapshot(panel);
        if (!next || next.week === previousWeek) {
          fingerprint = undefined;
          return null;
        }
        const current = JSON.stringify([next.week, next.count, [...next.caught].sort()]);
        if (current !== fingerprint) {
          fingerprint = current;
          return null;
        }
        return next;
      }, signal, previousWeek ? 25000 : 12000);
    } finally {
      closePanel(pokedexPanel);
    }
  }

  const mapPanel = '#mapa-principal';
  const listRows = '#ml-corpo .ml-linha[data-slug]';
  const regionTabs = '#f-regiao [data-regiao]';
  const availableRegions = `${regionTabs}:not(.mapa-area-travada):not(:disabled):not([aria-disabled="true"])`;

  async function mapList(signal) {
    if (!nodes(mapPanel).length) await clickWhenReady('button[data-modal="mapa"]', 'abrir mapa', signal);
    const list = await waitFor(() => one('#mapa-modo [data-modo="lista"]', 'modo lista do mapa'), signal);
    if (list.getAttribute('aria-checked') !== 'true') click(list);
    for (const id of ['#f-mapa', '#f-nivel-min', '#f-nivel-max']) {
      const input = document.querySelector(id);
      if (input?.value) {
        input.value = '';
        input.dispatchEvent(new Event('input', {bubbles: true}));
      }
    }
    for (const selector of ['#f-tipos button[data-elem=""]', '#f-captura button[data-captura=""]']) {
      const filter = document.querySelector(selector);
      if (filter?.getAttribute('aria-pressed') === 'false') click(filter);
    }
  }

  async function regionList(id, signal) {
    const selector = `${availableRegions}[data-regiao="${CSS.escape(id)}"]`;
    const tab = await waitFor(() => one(selector, 'região liberada'), signal);
    if (tab.getAttribute('aria-selected') !== 'true') click(tab);
    return waitFor(() => {
      if (!nodes(`${selector}[aria-selected="true"]`).length || !nodes('#ml-corpo').length) return null;
      const rows = [...document.querySelectorAll(listRows)];
      const footer = document.querySelector('#mapa-rodape-txt')?.textContent;
      const count = Number(clean(footer).match(/^\d+/)?.[0]);
      return count === rows.length && (rows.length || document.querySelector('#ml-vazio:not([hidden])')) ? rows : null;
    }, signal);
  }

  async function discoverMap(signal) {
    try {
      await mapList(signal);
      const tabs = nodes(regionTabs);
      if (!tabs.length) throw new Error('Nenhuma região encontrada no mapa do jogo.');
      const regions = nodes(availableRegions).map(tab => ({
        id: tab.dataset.regiao,
        name: clean(tab.querySelector('.mapa-reg-nome')?.innerText).replace(/^✓\s*/, '')
      }));
      const hunts = [];
      for (const region of regions) {
        signal.throwIfAborted();
        const rows = await regionList(region.id, signal);
        for (const row of rows) {
          if (row.getAttribute('aria-disabled') !== 'false' || row.disabled || row.classList.contains('travada')) continue;
          const name = clean(row.querySelector('.ml-nome')?.innerText);
          const minLevel = number(clean(row.querySelector('.ml-nv')?.innerText).match(/\d[\d., ]*$/)?.[0]);
          if (!name || !Number.isSafeInteger(minLevel) || minLevel < 1) {
            throw new Error('Uma hunt liberada não apresentou nome e nível no mapa.');
          }
          const others = row.querySelector('.ml-outras')?.innerText.split(':').slice(1).join(':') ?? '';
          hunts.push({name, minLevel, region: region.name, regionId: region.id, slug: row.dataset.slug,
            species: [...new Set([name, ...others.split(',').map(clean).filter(Boolean)])]});
        }
      }
      return {hunts, regions: regions.length};
    } finally {
      closePanel(mapPanel);
    }
  }

function currentHunt() {
    const hunt = nodes('#hud-hunt[data-poke-id]')[0];
    return clean(hunt?.innerText.split(' · ')[0]);
  }

  function inTarget(target) {
    return key(currentHunt()) === key(target.name);
  }

  async function waitForDeparture(session, retryAt, signal) {
    let clearSince;
    let combatUntil;
    while (true) {
      signal.throwIfAborted();
      const now = Date.now();
      if (now >= session.boundary) return false;
      if (!nodes(mapPanel).length) throw new Error('O mapa foi fechado. Recarregue a sessão para continuar.');

      const exit = document.querySelector('#hunt-saida:not(.hidden) #ir-centro');
      let message;
      if (exit?.disabled) {
        clearSince = undefined;
        const countdown = clean(document.querySelector('#ir-centro-conta')?.textContent).match(/^(\d+(?:[.,]\d+)?)\s*s$/i);
        combatUntil = countdown ? now + Math.ceil(Number(countdown[1].replace(',', '.')) * 1000) + 50 : undefined;
        message = countdown ? `Em combate · saída em ${countdown[1]} s.` : 'Aguardando o fim do combate.';
      } else {
        clearSince ??= now;
        const outOfCombatAt = exit ? combatUntil ?? clearSince + 3000 : now;
        const remaining = Math.max(outOfCombatAt, retryAt) - now;
        if (remaining <= 0) return true;
        const seconds = Math.ceil(remaining / 1000);
        message = retryAt > outOfCombatAt
          ? `Aguardando liberação do jogo · ${seconds} s.`
          : `Aguardando ${seconds} s fora de combate.`;
      }
      if (status.message !== message) status = {...status, message};
      await sleep(80, signal);
    }
  }

  function departureNotice(toast, previousText) {
    if (!toast || toast.firstChild === previousText || !visible(toast)) return null;
    const message = clean(toast.textContent);
    const match = key(message).match(/^(?:em combate|in combat|en combate|voce entrou numa area ha pouco|you just entered an area|acabas de entrar a un area)\s*[—-]\s*(?:espere|wait|espera)\s+(\d+(?:[.,]\d+)?)\s*s\b/);
    return match ? {retryAt: Date.now() + Math.ceil(Number(match[1].replace(',', '.')) * 1000)} : null;
  }

  async function travel(session, target, signal) {
    try {
      await mapList(signal);
      let retryAt = 0;
      for (let attempt = 0; attempt < 3; attempt++) {
        const rows = await regionList(target.regionId, signal);
        const row = rows.find(entry => entry.dataset.slug === target.slug && entry.getAttribute('aria-disabled') === 'false');
        if (!row || target.minLevel > trainerLevel()) {
          throw new Error('A hunt saiu da lista de opções liberadas. Recarregue a sessão.');
        }
        const sameName = inTarget(target);
        if (row.classList.contains('on') && sameName) return;

        if (!await waitForDeparture(session, retryAt, signal)) return;
        sameAccount(session.account);
        if (!row.isConnected) continue;
        const toast = document.querySelector('#toast');
        const previousNotice = toast?.firstChild;
        click(row);
        const mobile = nodes('#hunt-analyser .ha-cacar')[0];
        if (mobile) click(mobile);
        const result = await waitFor(() => {
          if (nodes('#confirmar:not(.hidden)').length) return {confirmation: true};
          if (!nodes(mapPanel).length) return {accepted: true};
          return departureNotice(toast, previousNotice);
        }, signal).catch(() => {
          signal.throwIfAborted();
          return null;
        });
        if (result?.confirmation) throw new Error('O jogo pediu confirmação para trocar de hunt.');
        if (!result?.accepted) {
          retryAt = result?.retryAt ?? 0;
          continue;
        }
        await waitFor(() => inTarget(target), signal, 12000);
        if (sameName) {
          await mapList(signal);
          await regionList(target.regionId, signal);
          await waitFor(() => document.querySelector(`${listRows}.on[data-slug="${CSS.escape(target.slug)}"]`), signal);
        }
        return;
      }
      throw new Error('O jogo ainda não liberou a troca de hunt. Recarregue a sessão para tentar novamente.');
    } finally {
      closePanel(mapPanel);
    }
  }

  function nextRollover(now = new Date()) {
    const sunday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - now.getUTCDay(), 3);
    return sunday > now.getTime() ? sunday : sunday + 7 * 86_400_000;
  }

  function queueFor(session) {
    return planMap(session.map.hunts, session.currentLevel, session.progress.caught);
  }

  function updateStatus(session, queue, {running = false, message} = {}) {
    const {progress, map} = session;
    const {target} = queue;
    status = {
      running,
      ready: !running && Boolean(target),
      week: progress.week,
      caught: progress.count,
      regions: map.regions,
      hunt: currentHunt(),
      region: target?.region,
      regionRemaining: queue.regionRemaining,
      regionTotal: queue.regionTotal,
      pending: queue.pending,
      message: message ?? (target
        ? `Próxima hunt: ${target.name} · Nv ${target.minLevel.toLocaleString('pt-BR')}.`
        : 'Sem espécies pendentes nas hunts liberadas.')
    };
  }

  async function inspect(signal, progress) {
    const account = currentAccount();
    progress ??= await weekly(signal);
    const checkedAt = Date.now();
    const boundary = nextRollover();
    const map = await discoverMap(signal);
    sameAccount(account);
    return {progress, map, boundary, account, currentLevel: trainerLevel(), checkedAt};
  }

  async function run(session, signal) {
    const check = () => {
      signal.throwIfAborted();
      sameAccount(session.account);
    };

    async function refresh(rollover) {
      const previous = session.progress;
      const next = await weekly(signal, rollover ? previous.week : undefined);
      check();
      if (next.week !== previous.week) {
        const fresh = await inspect(signal, next);
        sameAccount(session.account);
        weekDeadline = fresh.boundary;
        updateStatus(fresh, queueFor(fresh), {message: 'Nova semana detectada. Fila recalculada.'});
        return false;
      }
      if (next.count < previous.count || [...previous.caught].some(name => !next.caught.has(name))) {
        throw new Error('O jogo mostrou um progresso semanal anterior. Recarregue a sessão.');
      }
      session.progress = next;
      session.checkedAt = Date.now();
      return true;
    }

    let activeSlug;
    while (true) {
      check();
      await waitFor(() => canOpenPanel(mapPanel, pokedexPanel), signal, 30000);
      if (Date.now() >= session.boundary) {
        await refresh(true);
        return;
      }
      const currentLevel = trainerLevel();
      if (currentLevel !== session.currentLevel) session.map = await discoverMap(signal);
      session.currentLevel = currentLevel;
      const queue = queueFor(session);
      const target = queue.target;
      if (!target) {
        updateStatus(session, queue);
        return;
      }
      if (activeSlug !== target.slug || !inTarget(target)) {
        updateStatus(session, queue, {running: true, message: `Indo para ${target.name} · Nv ${target.minLevel.toLocaleString('pt-BR')}…`});
        await travel(session, target, signal);
        check();
        activeSlug = target.slug;
      }
      while (true) {
        const message = document.querySelector('#auto-ball-sem-parar:checked')
          ? 'Aguardando confirmação da captura no Top Catch.'
          : 'Aguardando captura no jogo.';
        if (status.message !== message) updateStatus(session, queueFor(session), {running: true, message});
        await sleep(1500, signal);
        check();

        const now = Date.now();
        const rollover = now >= session.boundary;
        if (!rollover && !inTarget(target)) throw new Error('A hunt ativa mudou. Recarregue a sessão.');
        if (!canOpenPanel(pokedexPanel)) continue;

        const elapsed = now - session.checkedAt;
        const badge = document.querySelector(`${openPokedex} .tc-selo`);
        if (!rollover && elapsed < 60000 && (elapsed < 10000 || !badge)) continue;
        if (!await refresh(rollover)) return;
        if (target.missing.some(name => session.progress.caught.has(name))) break;
        updateStatus(session, queueFor(session), {running: true, message});
      }
    }
  }

  function startJob(action) {
    const previousStatus = status;
    const starting = action === 'start';
    job = new AbortController();
    const {signal} = job;
    status = {...status, ready: false, running: starting, checking: true,
      message: action === 'refresh' ? 'Recalculando a sessão…' : 'Conferindo mapa e Top Catch…'};
    (async () => {
      if (!navigator.locks) throw new Error('O navegador não disponibilizou o bloqueio de abas.');
      await navigator.locks.request('weekly-catch-session', {ifAvailable: true}, async lock => {
        signal.throwIfAborted();
        if (!lock) throw new Error('Já existe uma sessão de captura semanal em outra aba do jogo.');
        if (!canOpenPanel(mapPanel, pokedexPanel)) throw new Error('Feche o painel aberto no jogo para consultar o mapa e a Pokédex.');
        const session = await inspect(signal);
        weekDeadline = session.boundary;
        const queue = queueFor(session);
        const newWeek = Boolean(previousStatus.week && previousStatus.week !== session.progress.week);
        updateStatus(session, queue, {message: newWeek ? 'Nova semana detectada. Fila recalculada.' : undefined});
        if (starting && queue.target) {
          status = {...status, running: true, ready: false};
          await run(session, signal);
        }
      });
    })().catch(error => {
      const stopped = signal.aborted && error === signal.reason;
      status = {...status, running: false, checking: false, stopping: false,
        ready: stopped && status.pending > 0, message: error.message};
    }).finally(() => {
      lastInspection = Date.now();
      job = null;
      if (refreshQueued) {
        refreshQueued = false;
        startJob('refresh');
      }
    });
  }

  chrome.runtime.onMessage.addListener((request, sender, respond) => {
    if (sender.id !== chrome.runtime.id) return;
    if (request.action === 'status') {
      if (!job && weekDeadline && Date.now() >= weekDeadline && Date.now() - lastInspection >= 30000) startJob('refresh');
      respond(status);
      return;
    }
    if (request.action === 'stop') {
      if (job && status.running && !job.signal.aborted) {
        status = {...status, stopping: true, message: 'Parando o progresso semanal…'};
        job.abort(new Error('Progresso semanal parado por você.'));
      }
      respond(status);
      return;
    }
    if (!['start', 'inspect', 'refresh'].includes(request.action)) return;
    if (request.action === 'refresh' && job && status.running && !job.signal.aborted) {
      refreshQueued = true;
      status = {...status, running: false, checking: true, message: 'Recalculando a sessão…'};
      job.abort(new Error(status.message));
    }
    if (!job && (request.action !== 'inspect' || Date.now() - lastInspection >= 30000)) startJob(request.action);
    respond(status);
  });
})();
