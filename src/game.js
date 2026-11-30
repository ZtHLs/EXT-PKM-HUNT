'use strict';

(() => {
  if (!/^\/app\/?$/.test(location.pathname)) return;
  const {clean, key, level, plan, snapshot} = WeeklyCatch;
  const period = 1500;
  let job = null;
  let status = {message: 'Captura semanal parada.', running: false};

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

  async function weekly(profile, signal) {
    await steps(profile.openWeekly, null, signal);
    let fingerprint;
    let result;
    try {
      result = await waitFor(() => {
        const panel = one(profile.weeklyPanel, 'painel semanal');
        const week = one(profile.week, 'identificador da semana', panel).innerText;
        const count = one(profile.count, 'contador semanal', panel).innerText;
        const entries = nodes(profile.entries, panel).map(element => element.innerText);
        const next = snapshot(week, count, entries);
        const current = JSON.stringify([next.week, [...next.caught].sort()]);
        if (current !== fingerprint) {
          fingerprint = current;
          return null;
        }
        return next;
      }, signal, 10000);
    } finally {
      if (nodes(profile.weeklyPanel).length === 1) await steps(profile.closeWeekly);
    }
    return result;
  }

  function nativeToggle(spec, label) {
    const element = one(spec, label);
    const input = element instanceof HTMLLabelElement ? element.control : element;
    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox') {
      throw new Error(`Selecione o checkbox ou o rótulo do controle ${label}.`);
    }
    return input;
  }

  function control(profile) {
    return nativeToggle(profile.autoCatch, 'Lançar até Capturar');
  }

  function catchMode(profile, enabled) {
    const input = control(profile);
    if (input.checked === enabled) return;
    if (input.disabled) throw new Error('Lançar até Capturar está indisponível; confira o VIP e o estoque.');
    click(input);
    if (input.checked !== enabled) throw new Error('O jogo não aplicou a mudança no Auto-Catch.');
  }

  function assertNoContinuousMode(profile) {
    if (nativeToggle(profile.continuous, 'Lançar sem Parar').checked) {
      throw new Error('Desative Lançar sem Parar antes de iniciar.');
    }
  }

  function inTarget(profile, target) {
    const found = nodes(profile.activeSpecies);
    return found.length === 1 && key(found[0].innerText) === key(target.name);
  }

  async function travel(profile, target, signal) {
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

  async function run(profile, catalog, milestone, signal) {
    const account = clean(one(profile.account, 'nome da conta').innerText);
    if (!account) throw new Error('Entre no jogo antes de iniciar.');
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
      let progress = await weekly(profile, signal);
      const refresh = async () => {
        check();
        const next = await weekly(profile, signal);
        check();
        if (next.week !== progress.week) throw new Error('O ranking virou para outra semana. Inicie novamente.');
        if ([...progress.caught].some(name => !next.caught.has(name))) {
          throw new Error('O ranking devolveu um progresso anterior. Automação pausada.');
        }
        progress = next;
      };
      while (!reachedGoal(progress.count)) {
        check();
        const currentLevel = trainerLevel(profile);
        const pending = plan(catalog, currentLevel, progress.caught);
        const target = pending[0];
        if (!target) {
          status = {running: false, message: `Sem mais alvos no catálogo até o nível ${currentLevel}. Ranking: ${progress.count} espécies.`};
          return;
        }

        status = {running: true, message: `${progress.count} espécies na semana · ${pending.length} pendentes · Alvo: ${target.name} · ${target.region}, Nv ${target.minLevel}`};
        await travel(profile, target, signal);
        check();
        owned = true;
        catchMode(profile, true);
        do {
          await sleep(period, signal);
          check();
          if (!inTarget(profile, target)) throw new Error('A hunt ativa mudou. Automação pausada.');
        } while (control(profile).checked);

        owned = false;
        await refresh();
        if (!progress.caught.has(key(target.name)) && !reachedGoal(progress.count)) {
          await sleep(3500, signal);
          await refresh();
          if (!progress.caught.has(key(target.name)) && !reachedGoal(progress.count)) {
            throw new Error('O Auto-Catch parou sem confirmação da espécie no ranking semanal.');
          }
        }
      }
      status = {running: false, message: `Milestone confirmado no jogo: ${progress.count}/${milestone} espécies.`};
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

  chrome.runtime.onMessage.addListener((request, sender, respond) => {
    if (sender.id !== chrome.runtime.id) return;
    if (request.action === 'status') {
      respond(status);
      return;
    }
    if (request.action === 'stop') {
      if (job && !job.signal.aborted) {
        status = {running: true, stopping: true, message: 'Parando o progresso semanal…'};
        job.abort(new Error('Progresso semanal parado por você.'));
      }
      respond(status);
      return;
    }
    if (request.action !== 'start') return;
    if (job) {
      respond(status);
      return;
    }
    job = new AbortController();
    const {signal} = job;
    status = {running: true, message: 'Conferindo integração e progresso semanal…'};
    (async () => {
      const {profile, catalog, milestone = null} = await chrome.storage.local.get(['profile', 'catalog', 'milestone']);
      if (!profile?.weeklyPanel) throw new Error('Configure a integração na página de opções.');
      if (!catalog?.length) throw new Error('Importe o catálogo na página de opções.');
      if (milestone !== null && (!Number.isSafeInteger(milestone) || milestone < 1)) throw new Error('Configure o milestone.');
      if (!navigator.locks) throw new Error('O navegador não disponibilizou o bloqueio de abas.');
      await navigator.locks.request('weekly-catch-session', {ifAvailable: true, signal}, async lock => {
        if (!lock) throw new Error('Já existe uma sessão de captura semanal em outra aba do jogo.');
        await run(profile, catalog, milestone, signal);
      });
    })().catch(error => {
      status = {running: false, message: error.message};
    }).finally(() => {
      job = null;
    });
    respond(status);
  });
})();
