'use strict';

(() => {
  if (!/^\/app\/?$/.test(location.pathname)) return;
  const {clean, key, level, number, plan, planMap, snapshot} = WeeklyCatch;
  const period = 1500;
  const nativeProfile = {
    account: '#tr-nick',
    trainerLevel: '#tr-level',
    openWeekly: 'button[data-modal="pokedex"]\n#dex-abas [data-painel="topcatch"]',
    weeklyPanel: '#tc',
    closeWeekly: '#modal-fechar',
    activeSpecies: '#hud-hunt[data-poke-id]',
    autoCatch: '#auto-ball-captura',
    continuous: '#auto-ball-sem-parar'
  };
  let job = null;
  let lastInspection = 0;
  let weekDeadline = 0;
  let status = {message: 'Verificando o jogo ao abrir o painel.', running: false};

  function visible(element) {
    return Boolean(element?.getClientRects().length && getComputedStyle(element).visibility === 'visible');
  }

  function nodes(spec, root = document) {
    if (!spec?.trim()) return [];
    if (spec.startsWith('texto:')) {
      const text = key(spec.slice(6));
      return [...root.querySelectorAll('button, a, label, [role="button"], [role="tab"]')]
        .filter(element => visible(element) && key(element.innerText) === text);
    }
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

  async function steps(spec, target, signal) {
    for (const step of String(spec ?? '').split('\n').map(value => value.trim()).filter(Boolean)) {
      const selector = step.replaceAll('{região}', () => CSS.escape(target?.region ?? ''))
        .replaceAll('{espécie}', () => CSS.escape(target?.name ?? ''));
      const query = step.startsWith('texto:')
        ? step.replaceAll('{região}', () => target?.region ?? '')
          .replaceAll('{espécie}', () => target?.name ?? '')
        : selector;
      const element = await waitFor(() => one(query, query), signal);
      signal?.throwIfAborted();
      click(element);
    }
  }

  function trainerLevel(profile) {
    const value = level(one(profile.trainerLevel, 'nível do treinador').innerText);
    if (!Number.isSafeInteger(value) || value < 1) throw new Error('Nível do treinador não identificado.');
    return value;
  }

  function sameAccount(profile, account) {
    const current = clean(one(profile.account, 'nome da conta').innerText);
    if (!current || current !== account) throw new Error('A conta ativa mudou.');
  }

  function closePanel(selector) {
    if (nodes(selector).length === 1) click(one('#modal-fechar', 'fechar painel'));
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

  async function weekly(profile, signal, previousWeek) {
    let fingerprint;
    try {
      if (!nodes(profile.weeklyPanel).length) await steps(profile.openWeekly, null, signal);
      return await waitFor(() => {
        const panel = one(profile.weeklyPanel, 'painel semanal');
        const next = profile === nativeProfile
          ? nativeSnapshot(panel)
          : snapshot(one(profile.week, 'identificador da semana', panel).innerText,
            one(profile.count, 'contador semanal', panel).innerText,
            nodes(profile.entries, panel).map(element => element.innerText));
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
      if (profile === nativeProfile) closePanel('#dex-painel');
      else if (nodes(profile.weeklyPanel).length === 1) await steps(profile.closeWeekly);
    }
  }

  const mapPanel = '#mapa-principal';
  const listRows = '#ml-corpo .ml-linha[data-slug]';
  const regionTabs = '#f-regiao [data-regiao]';
  const availableRegions = `${regionTabs}:not(.mapa-area-travada):not(:disabled):not([aria-disabled="true"])`;

  async function mapList(signal) {
    if (!nodes(mapPanel).length) await steps('button[data-modal="mapa"]', null, signal);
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

  function nativeToggle(profile, spec, label) {
    const element = profile === nativeProfile ? document.querySelector(spec) : one(spec, label);
    const input = element instanceof HTMLLabelElement ? element.control : element;
    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox') {
      throw new Error(`Selecione o checkbox ou o rótulo do controle ${label}.`);
    }
    return input;
  }

  function control(profile) {
    return nativeToggle(profile, profile.autoCatch, 'Lançar até Capturar');
  }

  function catchMode(profile, enabled) {
    const input = control(profile);
    if (input.checked === enabled) return;
    if (input.disabled) throw new Error('Lançar até Capturar está indisponível; confira o VIP e o estoque.');
    click(input);
    if (input.checked !== enabled) throw new Error('O jogo não aplicou a mudança no Auto-Catch.');
  }

  function assertNoContinuousMode(profile) {
    if (nativeToggle(profile, profile.continuous, 'Lançar sem Parar').checked) {
      throw new Error('Desative Lançar sem Parar antes de iniciar.');
    }
  }

  function assertCaptureSupplies(profile) {
    if (profile !== nativeProfile) return;
    if (!document.querySelector('.tr-ativo.vip')) throw new Error('A captura automática requer VIP ativo.');
    if (!document.querySelector('#auto-ball-opts .auto-chip.on:not(.vazio)')) {
      throw new Error('Selecione uma Pokébola em estoque nas automações do jogo.');
    }
  }

  function inTarget(profile, target) {
    const found = nodes(profile.activeSpecies);
    if (found.length !== 1) return false;
    const name = profile === nativeProfile ? found[0].innerText.split(' · ')[0] : found[0].innerText;
    return key(name) === key(target.name);
  }

  async function travel(profile, target, signal) {
    if (profile === nativeProfile) {
      try {
        await mapList(signal);
        const rows = await regionList(target.regionId, signal);
        const row = rows.find(entry => entry.dataset.slug === target.slug && entry.getAttribute('aria-disabled') === 'false');
        if (!row) throw new Error('A hunt saiu da lista de opções liberadas. Recarregue a sessão.');
        signal.throwIfAborted();
        const sameName = inTarget(profile, target);
        if (!row.classList.contains('on') || !sameName) {
          click(row);
          const mobile = nodes('#hunt-analyser .ha-cacar')[0];
          if (mobile) click(mobile);
          await waitFor(() => inTarget(profile, target) && !nodes(mapPanel).length, signal, 12000);
          if (sameName) {
            await mapList(signal);
            await regionList(target.regionId, signal);
            await waitFor(() => document.querySelector(`${listRows}.on[data-slug="${CSS.escape(target.slug)}"]`), signal);
          }
        }
      } finally {
        closePanel(mapPanel);
      }
      return;
    }
    if (inTarget(profile, target)) return;
    await steps(profile.openMap, target, signal);
    const huntSelector = profile.huntSpecies
      .replaceAll('{região}', () => CSS.escape(target.region))
      .replaceAll('{espécie}', () => CSS.escape(target.name));
    const row = await waitFor(() => {
      const matches = nodes(huntSelector).filter(element => key(element.innerText) === key(target.name));
      if (matches.length > 1) throw new Error(`Mais de uma hunt encontrada para ${target.name}; filtre pela região.`);
      return matches[0];
    }, signal);
    signal.throwIfAborted();
    click(row);
    await steps(profile.confirmTravel, target, signal);
    await waitFor(() => inTarget(profile, target), signal, 12000);
  }

  function nextRollover(now = new Date()) {
    const sunday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - now.getUTCDay(), 3);
    return sunday > now.getTime() ? sunday : sunday + 7 * 86_400_000;
  }

  function currentHunt(profile) {
    const hunt = nodes(profile.activeSpecies)[0];
    if (!hunt) return '';
    return clean(profile === nativeProfile ? hunt.innerText.split(' · ')[0] : hunt.innerText);
  }

  function queueFor(session) {
    const {profile, map, catalog, currentLevel, progress} = session;
    if (profile === nativeProfile) return planMap(map.hunts, progress.caught);
    const pending = plan(catalog, currentLevel, progress.caught);
    return {target: pending[0], pending: pending.length};
  }

  function updateStatus(session, queue, {running = false, message, hunt} = {}) {
    const {profile, progress, milestone, map} = session;
    const metGoal = milestone !== null && progress.count >= milestone;
    const target = queue.target;
    const needed = target && !metGoal;
    status = {
      running,
      ready: !running && Boolean(needed),
      week: progress.week,
      caught: progress.count,
      regions: map?.regions,
      hunt: hunt ?? currentHunt(profile),
      region: target?.region,
      regionRemaining: queue.regionRemaining,
      regionTotal: queue.regionTotal,
      pending: queue.pending,
      message: message ?? (metGoal
        ? `Milestone confirmado no jogo: ${progress.count}/${milestone} espécies.`
        : needed ? `Próxima hunt: ${target.name}.` : 'Sem espécies pendentes nas hunts liberadas.')
    };
  }

  async function inspect(profile, catalog, milestone, signal) {
    const account = clean(one(profile.account, 'nome da conta').innerText);
    if (!account || account === '—') throw new Error('Entre no jogo antes de iniciar.');
    const progress = await weekly(profile, signal);
    const boundary = profile === nativeProfile ? nextRollover() : 0;
    const map = profile === nativeProfile ? await discoverMap(signal) : null;
    sameAccount(profile, account);
    return {profile, catalog, milestone, progress, map, boundary, account, currentLevel: trainerLevel(profile)};
  }

  async function run(session, signal) {
    const {profile, catalog, milestone, account} = session;
    const check = () => {
      signal.throwIfAborted();
      sameAccount(profile, account);
      assertNoContinuousMode(profile);
    };
    check();
    if (control(profile).checked) throw new Error('Desative Lançar até Capturar antes de entregar o controle à extensão.');
    let owned = false;
    const reachedGoal = count => milestone !== null && count >= milestone;
    try {
      const refresh = async () => {
        check();
        const previous = session.progress;
        const next = await weekly(profile, signal, profile === nativeProfile && Date.now() >= session.boundary ? previous.week : undefined);
        check();
        if (next.week !== previous.week) {
          const fresh = await inspect(profile, catalog, milestone, signal);
          weekDeadline = fresh.boundary;
          updateStatus(fresh, queueFor(fresh), {message: 'Nova semana detectada. Fila recalculada.'});
          return false;
        }
        if ([...previous.caught].some(name => !next.caught.has(name))) {
          throw new Error('O ranking devolveu um progresso anterior. Automação pausada.');
        }
        session.progress = next;
        return true;
      };
      while (!reachedGoal(session.progress.count)) {
        check();
        const currentLevel = trainerLevel(profile);
        if (profile === nativeProfile && currentLevel !== session.currentLevel) session.map = await discoverMap(signal);
        session.currentLevel = currentLevel;
        const queue = queueFor(session);
        const target = queue.target;
        if (!target) {
          updateStatus(session, queue);
          return;
        }
        assertCaptureSupplies(profile);
        if (session.boundary && Date.now() >= session.boundary) {
          await refresh();
          return;
        }
        updateStatus(session, queue, {running: true, message: `Abrindo a hunt ${target.name}…`});
        await travel(profile, target, signal);
        check();
        if (session.boundary && Date.now() >= session.boundary) {
          await refresh();
          return;
        }
        updateStatus(session, queue, {running: true, message: 'Aguardando a captura do VIP.', hunt: target.name});
        owned = true;
        catchMode(profile, true);
        do {
          await sleep(period, signal);
          check();
          if (!inTarget(profile, target)) throw new Error('A hunt ativa mudou. Automação pausada.');
          if (session.boundary && Date.now() >= session.boundary) {
            catchMode(profile, false);
            break;
          }
          if (control(profile).checked) assertCaptureSupplies(profile);
        } while (control(profile).checked);

        owned = false;
        const confirmed = () => (target.missing ?? [key(target.name)]).some(name => session.progress.caught.has(name));
        if (!await refresh()) return;
        if (!confirmed() && !reachedGoal(session.progress.count)) {
          await sleep(3500, signal);
          if (!await refresh()) return;
          if (!confirmed() && !reachedGoal(session.progress.count)) {
            throw new Error('O Auto-Catch parou sem confirmação da espécie no ranking semanal.');
          }
        }
      }
      updateStatus(session, queueFor(session));
    } finally {
      if (owned) {
        try {
          sameAccount(profile, account);
          catchMode(profile, false);
        } catch (error) {
          throw new Error(`Confira se Lançar até Capturar está desligado no jogo. ${error.message}`);
        }
      }
    }
  }

  function startJob(action) {
    const previousStatus = status;
    const starting = action === 'start';
    job = new AbortController();
    const {signal} = job;
    status = {...status, ready: false, running: starting, checking: true,
      message: action === 'refresh' ? 'Recalculando a sessão com os dados do jogo…' : 'Conferindo mapa e Top Catch…'};
    (async () => {
      const {profile: savedProfile, catalog, milestone = null, source} =
        await chrome.storage.local.get(['profile', 'catalog', 'milestone', 'source']);
      const profile = source === 'manual' ? savedProfile : nativeProfile;
      if (!profile?.weeklyPanel) throw new Error('Configure a integração manual em Opções.');
      if (profile !== nativeProfile && !catalog?.length) throw new Error('Importe um catálogo em Opções.');
      if (milestone !== null && (!Number.isSafeInteger(milestone) || milestone < 1)) throw new Error('Configure o milestone.');
      if (!navigator.locks) throw new Error('O navegador não disponibilizou o bloqueio de abas.');
      await navigator.locks.request('weekly-catch-session', {ifAvailable: true, signal}, async lock => {
        if (!lock) throw new Error('Já existe uma sessão de captura semanal em outra aba do jogo.');
        if (profile === nativeProfile && nodes('#modal:not(.hidden)').length &&
            !nodes(mapPanel).length && !nodes('#dex-painel').length) {
          throw new Error('Feche o painel aberto no jogo para consultar o mapa e a Pokédex.');
        }
        const session = await inspect(profile, catalog, milestone, signal);
        weekDeadline = session.boundary;
        const queue = queueFor(session);
        const newWeek = Boolean(previousStatus.week && previousStatus.week !== session.progress.week);
        updateStatus(session, queue, {message: newWeek ? 'Nova semana detectada. Fila recalculada.' : undefined});
        if (!status.ready) return;
        let blocked;
        try {
          assertNoContinuousMode(profile);
          assertCaptureSupplies(profile);
          const autoCatch = control(profile);
          if (autoCatch.checked) blocked = 'Desative Lançar até Capturar antes de iniciar.';
          else if (autoCatch.disabled) blocked = 'Lançar até Capturar está indisponível. Confira o VIP e as Pokébolas.';
        } catch (error) {
          blocked = error.message;
        }
        if (blocked) {
          status = {...status, ready: false, message: blocked};
        } else if (starting && !newWeek) {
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
    if (!job && (request.action !== 'inspect' || Date.now() - lastInspection >= 30000)) startJob(request.action);
    respond(status);
  });
})();
