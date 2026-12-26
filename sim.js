/* Pure game simulation, pricing, news engine, turn flow, and AI planner.
   Has zero DOM or Three.js dependencies so it runs in both the browser and Node tests. */

import {
  WEEK, SHIFT, COLORS, LOCS, LI, HOMES, JOBS, JB, DEGREES, DG, ITEMS, CLOTHES, CL,
  EVENTS, STORIES, SB, BAILOUT, clamp, money, steps,
} from './constants.js';

export function newPlayer(cfg, i) {
  return {
    name: cfg.name,
    cpu: !!cfg.cpu,
    color: cfg.slot !== undefined ? COLORS[cfg.slot] : COLORS[i % COLORS.length],
    idx: i,
    hours: WEEK,
    loc: 0,
    cash: 200,
    bank: 0,
    shares: 0,
    happy: 25,
    home: 'brick',
    rentOwed: 0,
    late: false,
    job: null,
    jobWeeks: 0,
    raise: 0,
    exp: 0,
    degrees: [],
    enrolled: {},
    clothes: { 1: 4, 2: 0, 3: 0 },
    items: {},
    food: 0,
    fed: false,
    starving: false,
    fun: 0,
    relaxN: 0,
    classes: 0,
    studiedHome: false,
    worked: 0,
  };
}

export const SAVE_SCHEMA = 1;

export function createGameState(cfgs, goals) {
  return {
    schema: SAVE_SCHEMA,
    week: 1,
    turn: 0,
    eco: 1,
    goals,
    stock: { price: 50, prev: 50, hist: [50] },
    log: [],
    over: false,
    fast: false,
    ending: false,
    players: cfgs.map((c, i) => newPlayer(c, i)),
  };
}

const finiteNum = (v, fb) => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
const finiteInt = (v, fb) => Math.trunc(finiteNum(v, fb));

function validateFinal(raw, n) {
  if (!raw || !Array.isArray(raw.reached)) return null;
  const reached = [];
  for (const r of raw.reached) {
    if (!r || !Number.isInteger(r.idx) || r.idx < 0 || r.idx >= n || reached.some(o => o.idx === r.idx)) continue;
    const sc = r.scores && typeof r.scores === 'object' ? r.scores : {};
    const scores = {};
    for (const k of ['wealth', 'happy', 'edu', 'career']) scores[k] = clamp(finiteInt(sc[k], 0), 0, 100);
    reached.push({ idx: r.idx, scores, worth: finiteNum(r.worth, 0) });
  }
  return reached.length ? { reached } : null;
}

export function validateSave(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.over) return null;
  if (!Array.isArray(raw.players) || raw.players.length < 1 || raw.players.length > 4) return null;

  const week = Math.max(1, finiteInt(raw.week, 1));
  const eco = clamp(Math.round(finiteNum(raw.eco, 1) * 100) / 100, 0.85, 1.2);
  const rawGoals = raw.goals && typeof raw.goals === 'object' ? raw.goals : {};
  const goals = {
    wealth: clamp(finiteInt(rawGoals.wealth, 40), 10, 100),
    happy: clamp(finiteInt(rawGoals.happy, 60), 10, 100),
    edu: clamp(finiteInt(rawGoals.edu, 40), 10, 100),
    career: clamp(finiteInt(rawGoals.career, 50), 10, 100),
  };

  const rawStock = raw.stock && typeof raw.stock === 'object' ? raw.stock : {};
  const stockPrice = clamp(Math.round(finiteNum(rawStock.price, 50) * 100) / 100, 5, 600);
  const stockPrev = clamp(Math.round(finiteNum(rawStock.prev, stockPrice) * 100) / 100, 5, 600);
  const rawHist = Array.isArray(rawStock.hist)
    ? rawStock.hist.filter(v => typeof v === 'number' && Number.isFinite(v)).map(v => clamp(Math.round(v * 100) / 100, 5, 600)).slice(-24)
    : [];
  const stock = { price: stockPrice, prev: stockPrev, hist: rawHist.length ? rawHist : [stockPrice] };

  const players = [];
  for (let i = 0; i < raw.players.length; i++) {
    const rp = raw.players[i];
    if (!rp || typeof rp !== 'object' || Array.isArray(rp)) return null;
    const base = newPlayer({ name: typeof rp.name === 'string' && rp.name.trim() ? rp.name.trim().slice(0, 24) : `Player ${i + 1}`, cpu: !!rp.cpu }, i);
    const home = typeof rp.home === 'string' && HOMES[rp.home] ? rp.home : 'brick';
    const validJob = typeof rp.job === 'string' && JB[rp.job] ? rp.job : null;
    const degrees = Array.isArray(rp.degrees)
      ? [...new Set(rp.degrees.filter(d => typeof d === 'string' && DG[d]))]
      : [];
    const enrolled = {};
    if (rp.enrolled && typeof rp.enrolled === 'object' && !Array.isArray(rp.enrolled)) {
      for (const [k, v] of Object.entries(rp.enrolled)) {
        if (DG[k] && !degrees.includes(k)) {
          enrolled[k] = clamp(finiteInt(v, 0), 0, Math.max(0, DG[k].ses - 1));
        }
      }
    }
    const rawCl = rp.clothes && typeof rp.clothes === 'object' ? rp.clothes : {};
    const clothes = {
      1: clamp(finiteInt(rawCl[1], 0), 0, 24),
      2: clamp(finiteInt(rawCl[2], 0), 0, 24),
      3: clamp(finiteInt(rawCl[3], 0), 0, 24),
    };
    const items = {};
    if (rp.items && typeof rp.items === 'object' && !Array.isArray(rp.items)) {
      for (const [k, v] of Object.entries(rp.items)) {
        if (ITEMS[k] && (v === 1 || v === 2)) items[k] = v;
      }
    }
    const loc = finiteInt(rp.loc, LI[home].node);
    const p = {
      ...base,
      color: typeof rp.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(rp.color) ? rp.color : base.color,
      hours: clamp(finiteNum(rp.hours, WEEK), 0, WEEK),
      loc: loc >= 0 && loc < LOCS.length ? loc : LI[home].node,
      cash: Math.round(finiteNum(rp.cash, base.cash)),
      bank: Math.max(0, Math.round(finiteNum(rp.bank, 0))),
      shares: Math.max(0, finiteInt(rp.shares, 0)),
      happy: clamp(finiteNum(rp.happy, base.happy), 0, 100),
      home,
      rentOwed: Math.max(0, Math.round(finiteNum(rp.rentOwed, 0))),
      late: !!rp.late && Math.max(0, Math.round(finiteNum(rp.rentOwed, 0))) > 0,
      job: validJob,
      jobWeeks: validJob ? Math.max(0, finiteInt(rp.jobWeeks, 0)) : 0,
      raise: validJob ? Math.max(0, finiteNum(rp.raise, 0)) : 0,
      exp: Math.max(0, finiteNum(rp.exp, 0)),
      degrees,
      enrolled,
      clothes,
      items,
      food: clamp(finiteInt(rp.food, 0), 0, items.fridge ? 4 : 1),
      fed: !!rp.fed,
      starving: !!rp.starving,
      fun: Math.max(0, finiteInt(rp.fun, 0)),
      relaxN: Math.max(0, finiteInt(rp.relaxN, 0)),
      classes: Math.max(0, finiteInt(rp.classes, 0)),
      studiedHome: !!rp.studiedHome,
      worked: Math.max(0, finiteNum(rp.worked, 0)),
    };
    if (typeof rp.newsSeen === 'number' && Number.isFinite(rp.newsSeen)) p.newsSeen = Math.max(0, Math.trunc(rp.newsSeen));
    if (Array.isArray(rp.newsRead)) p.newsRead = rp.newsRead.filter(n => typeof n === 'number' && Number.isFinite(n)).map(n => Math.trunc(n));
    if (typeof rp.dinerWk === 'number' && Number.isFinite(rp.dinerWk)) p.dinerWk = Math.trunc(rp.dinerWk);
    if (typeof rp.skint === 'number' && Number.isFinite(rp.skint)) p.skint = rp.skint ? 1 : 0;
    if (typeof rp.bailouts === 'number' && Number.isFinite(rp.bailouts)) p.bailouts = Math.max(0, Math.trunc(rp.bailouts));
    if (typeof rp.bailedWk === 'number' && Number.isFinite(rp.bailedWk)) p.bailedWk = Math.trunc(rp.bailedWk);
    players.push(p);
  }

  const rawTurn = finiteInt(raw.turn, 0);
  const turn = rawTurn >= 0 && rawTurn < players.length ? rawTurn : 0;
  const log = Array.isArray(raw.log)
    ? raw.log
      .filter(e => e && typeof e === 'object' && typeof e.t === 'string')
      .slice(0, 40)
      .map(e => ({
        w: Math.max(1, finiteInt(e.w, week)),
        c: typeof e.c === 'string' ? e.c : COLORS[0],
        t: e.t,
      }))
    : [];

  const state = {
    schema: SAVE_SCHEMA,
    week,
    turn,
    eco,
    goals,
    stock,
    log,
    over: false,
    fast: false,
    ending: false,
    players,
  };

  const final = validateFinal(raw.final, players.length);
  if (final) state.final = final;

  if (raw.news && typeof raw.news === 'object' && !Array.isArray(raw.news)) {
    let maxSerial = Math.max(0, finiteInt(raw.news.serial, 0));
    const hist = Array.isArray(raw.news.hist)
      ? raw.news.hist
        .filter(h => h && typeof h === 'object' && (h.id === 'eco' || SB[h.id]))
        .slice(-40)
        .map(h => {
          const serial = Math.max(1, finiteInt(h.serial, maxSerial + 1));
          if (serial > maxSerial) maxSerial = serial;
          const entry = {
            id: h.id,
            week: Math.max(1, finiteInt(h.week, week)),
            dur: finiteInt(h.dur, h.id === 'eco' ? 0 : 1),
            serial,
          };
          if (h.id === 'eco') {
            entry.eco = clamp(Math.round(finiteNum(h.eco, eco) * 100) / 100, 0.85, 1.2);
            entry.prev = clamp(Math.round(finiteNum(h.prev, entry.eco) * 100) / 100, 0.85, 1.2);
          }
          return entry;
        })
      : [];
    state.news = {
      hist,
      serial: maxSerial,
      first: !!raw.news.first,
      last: Math.max(0, finiteInt(raw.news.last, 0)),
    };
  }

  return state;
}

export const curPlayer = S => S.players[S.turn];
export const homeNode = p => LI[p.home].node;
export const clLevel = p => [3, 2, 1].find(k => p.clothes[k] > 0) || 0;
export const nextDue = S => S.week + 4 - ((S.week - 1) % 4);
export const travel = (p, a, b) => steps(a, b) * (p.items.scooter ? 1 : 2);

/* ================= NEWS ENGINE ================= */
// Pacing: nothing in weeks 1-5 so players find a rhythm, a mild first headline in
// weeks 6-8, then 20% a week rising to 35% by week 12, never two weeks running, harsh ones from week 10.
export const NS = S => S.news || (S.news = { hist: [], serial: 0, first: false, last: 0 });
export const liveN = (S, h) => h.dur === -1 || (h.dur > 0 && S.week < h.week + h.dur);
export const liveNews = S => (S && S.news ? S.news.hist.filter(h => h.id !== 'eco' && liveN(S, h)) : []);
export const NA = (S, id) => !!(S && S.news && S.news.hist.some(h => h.id === id && liveN(S, h)));

export function newsMul(S, k) {
  let m = NA(S, 'prices') ? 1.1 : 1;
  if (k === 'diner' && NA(S, 'heat')) m *= 1.2;
  if (k === 'cinema' && NA(S, 'festival')) m *= 0.5;
  if (k === 'voltage' && NA(S, 'clearance')) m *= 0.7;
  if (k === 'threads' && NA(S, 'craze')) m *= 0.8;
  if (k === 'college' && NA(S, 'grants')) m *= 0.5;
  return m;
}

// Shop prices follow the economy and the news (k names the shop); rent has its own rules.
export const price = (S, n, k) => Math.round(n * S.eco * newsMul(S, k));
export const rentOf = (S, h) => Math.round(HOMES[h].rent * S.eco * (h === 'brick' && NA(S, 'brickrent') ? 1.2 : 1));
export const nextBill = w => w + (((1 - w) % 4) + 4) % 4;

export function pushStory(S, o) {
  const N = NS(S);
  o.serial = ++N.serial;
  N.hist.push(o);
  while (N.hist.length > 40) {
    const i = N.hist.findIndex(h => !liveN(S, h));
    if (i < 0) break;
    N.hist.splice(i, 1);
  }
  return o;
}

export function fireStory(S, s, onLog) {
  const N = NS(S);
  const wk = S.week;
  const st = S.stock;
  if (s.id === 'crash' || s.id === 'boom') {
    st.price = clamp(Math.round(st.price * (s.id === 'crash' ? 0.75 : 1.2) * 100) / 100, 5, 600);
    st.hist[st.hist.length - 1] = st.price;
  }
  N.first = true;
  N.last = wk;
  if (onLog) onLog('Heights Daily: ' + s.h + '.');
  return pushStory(S, { id: s.id, week: wk, dur: s.dur === 'bill' ? nextBill(wk) - wk + 1 : s.dur });
}

export function rollNews(S, rng = Math.random, onLog) {
  const N = NS(S);
  const wk = S.week;
  if (wk < 6 || N.last === wk - 1) return null;
  const chance = !N.first ? (wk >= 8 ? 1 : wk === 7 ? 0.5 : 1 / 3) : Math.min(0.35, 0.2 + Math.max(0, wk - 9) * 0.05);
  if (rng() >= chance) return null;
  const live = liveNews(S);
  if (live.filter(h => h.dur !== -1).length >= 3) return null;
  const prev = N.hist.filter(h => h.id !== 'eco').pop();
  const pool = STORIES.filter(
    s =>
      !live.some(h => h.id === s.id) &&
      !(prev && prev.id === s.id) &&
      !(s.dur === -1 && N.hist.some(h => h.id === s.id)) &&
      (N.first ? !s.harsh || wk >= 10 : s.w > 1 && !s.harsh),
  );
  if (!pool.length) return null;
  let r = rng() * pool.reduce((a, s) => a + s.w, 0);
  let pick = pool[0];
  for (const s of pool) {
    r -= s.w;
    if (r <= 0) {
      pick = s;
      break;
    }
  }
  return fireStory(S, pick, onLog);
}

export function storyOf(h) {
  if (h.id !== 'eco') return SB[h.id];
  const pct = Math.round(h.eco * 100);
  const up = h.eco > h.prev + 0.001;
  const dn = h.eco < h.prev - 0.001;
  return {
    cat: 'eco',
    tone: '',
    kick: 'Monthly update',
    h: `Economy ${up ? 'heats up' : dn ? 'cools off' : 'holds steady'}: prices and wages at ${pct}%`,
    t: up
      ? 'Everything costs more, but so do you. Congratulations, probably.'
      : dn
        ? 'Prices dip, and so do paychecks. Bargains for anyone with money left.'
        : 'Nothing much changed. Economists are furious.',
    fx: [
      [pct + '%', `Shop prices, wages and rent are now ${pct}% of normal`, up ? 'bad' : dn ? 'good' : ''],
      up
        ? ['+', 'Paychecks grow, and so does every bill', '']
        : dn
          ? ['-', 'Bills shrink, and so do paychecks', '']
          : ['=', 'Your budget looks the same as last month', ''],
    ],
    s: `Prices and wages at ${pct}%`,
  };
}

export function lastsTxt(h) {
  const s = storyOf(h);
  if (h.id === 'eco') return 'Until the next monthly update';
  if (h.dur === 0) return 'Happened right away';
  if (h.dur === -1) return 'Here to stay';
  if (s.dur === 'bill') return `Until the rent bill in week ${h.week + h.dur - 1}`;
  return `Lasts ${h.dur} week${h.dur > 1 ? 's' : ''}`;
}

export function leftTxt(S, h) {
  if (h.dur === -1) return 'For good';
  const n = h.week + h.dur - S.week;
  return n <= 1 ? 'Last week' : n + ' weeks left';
}

export const unreadNews = (S, p) =>
  !p || p.cpu || !S || !S.news
    ? []
    : S.news.hist.filter(h => h.serial > (p.newsSeen || 0) && !(p.newsRead || []).includes(h.serial));

export function markStoryRead(S, p, n) {
  if (!p || p.cpu || !S.news || n <= (p.newsSeen || 0)) return false;
  const r = (p.newsRead = (p.newsRead || []).concat((p.newsRead || []).includes(n) ? [] : [n]));
  while (r.includes((p.newsSeen || 0) + 1)) p.newsSeen = (p.newsSeen || 0) + 1;
  p.newsRead = r.filter(x => x > p.newsSeen);
  return true;
}

/* ================= SCORING & JOBS ================= */
export function netWorth(S, p) {
  let v = p.cash + p.bank + p.shares * S.stock.price;
  for (const k in p.items) {
    if (p.items[k]) v += ITEMS[k].price * (p.items[k] === 1 ? 0.4 : 0.25) * S.eco;
  }
  return v;
}

export function career(p) {
  const j = p.job && JB[p.job];
  return j ? clamp(j.lvl * 10 + Math.min(20, p.jobWeeks * 2), 0, 100) : 0;
}

export function scores(S, p) {
  return {
    wealth: clamp(Math.floor(netWorth(S, p) / 100), 0, 100),
    happy: clamp(Math.round(p.happy), 0, 100),
    edu: Math.round((p.degrees.length / DEGREES.length) * 100),
    career: career(p),
  };
}

export const hasWon = (S, p) => {
  const s = scores(S, p);
  const g = S.goals;
  return s.wealth >= g.wealth && s.happy >= g.happy && s.edu >= g.edu && s.career >= g.career;
};

/* ================= FINAL ROUND =================
   Reaching all four goals starts a final round instead of ending the game: everyone still to play
   this week gets their turn, then the best total score wins. Only players who reached all four goals
   can win, and each is held to their best moment, so playing on never costs them anything.
   Ties go to the higher net worth, then to whoever got there first.
   S.final = { reached: [{ idx, scores, worth }] }, in the order players got there. */
export const totalScore = s => s.wealth + s.happy + s.edu + s.career;

const beats = (a, b) => totalScore(a.scores) - totalScore(b.scores) || a.worth - b.worth;

// Records a player who meets every goal right now. True the first time they do.
export function recordGoals(S, p) {
  if (!hasWon(S, p)) return false;
  const now = { idx: p.idx, scores: scores(S, p), worth: netWorth(S, p) };
  const reached = (S.final || (S.final = { reached: [] })).reached;
  const i = reached.findIndex(r => r.idx === p.idx);
  if (i < 0) {
    reached.push(now);
    return true;
  }
  if (beats(now, reached[i]) > 0) reached[i] = now;
  return false;
}

export const finalLeader = S => (S.final ? S.final.reached.reduce((a, b) => (beats(b, a) > 0 ? b : a)) : null);

// The winner's entry once nobody left to play can change it, otherwise null.
export function finalWinner(S, turnDone = false) {
  const lead = finalLeader(S);
  if (!lead || S.turn < S.players.length - 1) return null;
  return turnDone || lead.idx === S.turn ? lead : null;
}

export const expNeed = (S, j) => (j.loc === 'tower' && NA(S, 'spree') ? Math.ceil(j.exp * 0.75) : j.exp);

export function jobWhy(S, p, j, skipClothes) {
  if (NA(S, 'freeze')) return 'Hiring freeze: nobody in town is hiring this week';
  if (j.loc === 'iron' && NA(S, 'strike')) return 'The crew is on strike. Nobody is hiring';
  const miss = j.deg.filter(d => !p.degrees.includes(d));
  if (miss.length) return 'Needs ' + miss.map(d => DG[d].name).join(' + ');
  if (p.exp < expNeed(S, j)) return `Needs ${expNeed(S, j)} shifts of experience (you have ${Math.floor(p.exp)})`;
  if (!skipClothes && clLevel(p) < j.cl) return `Needs ${CL[j.cl]} clothes`;
  return '';
}

export const wageOf = (S, p, j) =>
  (j.wage + (j.lvl <= 2 && NA(S, 'minwage') ? 1 : 0)) *
  S.eco *
  (p.job === j.id ? 1 + p.raise : 1) *
  (NA(S, 'wages') ? 1.08 : 1) *
  (j.loc === 'tower' && NA(S, 'spree') ? 1.1 : 1);

export const bonus = (p, n) => {
  p.happy = clamp(p.happy + n, 0, 100);
  return n;
};

export function joy(p, base) {
  const g = Math.max(1, base - p.fun);
  p.fun++;
  p.happy = clamp(p.happy + g, 0, 100);
  return g;
}

/* ================= ACTIONS ================= */
export function A(id, label, detail, hours, cost, run, why, extra) {
  return Object.assign({ id, label, detail, hours, cost, run, why: why || '' }, extra || {});
}

export function canDo(p, a) {
  if (a.why) return a.why;
  if (a.hours > p.hours) return 'Not enough time left this week';
  if (a.cost > p.cash) return 'Not enough cash on hand';
  return '';
}

export function attendClass(S, p, c) {
  const d = DG[c];
  const n = NA(S, 'cram') ? 2 : 1;
  p.enrolled[c] = Math.min(d.ses, p.enrolled[c] + n);
  p.classes++;
  if (p.enrolled[c] >= d.ses) {
    delete p.enrolled[c];
    p.degrees.push(c);
    p.happy = clamp(p.happy + 5, 0, 100);
    return `Graduated in ${d.name}! +5 happiness`;
  }
  return `Class done${n > 1 ? ' (cram week counts double)' : ''}: ${d.name} ${p.enrolled[c]}/${d.ses}`;
}

export function doWork(S, p, j, hrs) {
  let pay = Math.round(hrs * wageOf(S, p, j));
  let g = 0;
  if (p.late && p.rentOwed > 0) {
    g = Math.min(p.rentOwed, Math.round(pay / 2));
    p.rentOwed -= g;
    pay -= g;
    if (p.rentOwed <= 0) {
      p.rentOwed = 0;
      p.late = false;
    }
  }
  p.cash += pay;
  p.exp += hrs / SHIFT;
  p.worked += hrs;
  return `Worked ${hrs}h as ${j.title}: +${money(pay)}${g ? ` (${money(g)} to back rent)` : ''}`;
}

export function getActions(S, p, id, opts = {}) {
  const rng = opts.rng || Math.random;
  const onEnd = opts.onEnd || (() => {});
  const L = [];
  const add = (...args) => {
    const x = A(...args);
    L.push(x);
    return x;
  };

  if (id === 'brick' || id === 'parkview') {
    if (p.home === id) {
      const base = (p.items.tv ? 3 : 2) + (id === 'parkview' ? 1 : 0);
      add('relax', 'Put your feet up', p.items.tv ? 'Rest at home with the TV on.' : 'Rest at home. A TV would help.', 3, 0, () => {
        const g = Math.max(1, base - p.relaxN);
        p.relaxN++;
        p.happy = clamp(p.happy + g, 0, 100);
        return `You relax at home. +${g} happiness`;
      });
      if (p.items.pc) {
        const c = Object.keys(p.enrolled)[0];
        add(
          'study_home',
          'Study online',
          c ? 'One class session of ' + DG[c].name : 'Counts as a class session',
          SHIFT,
          0,
          () => {
            p.studiedHome = true;
            return attendClass(S, p, c);
          },
          !c ? 'Enroll at Northgate College first' : p.studiedHome ? 'Already studied at home this week' : '',
        );
      }
      add('end', 'Turn in for the week', 'End your week now', 0, 0, () => {
        onEnd();
        return '';
      });
    } else {
      add('noop', "You don't live here", `Lease it at Keystone Realty for ${money(rentOf(S, id))} a month.`, 0, 0, () => '', 'Not your home');
    }
  }

  switch (id) {
    case 'grocer': {
      const cap = p.items.fridge ? 4 : 1;
      add(
        'groceries',
        'Week of groceries',
        `Covers one week of meals. Stocked: ${p.food}/${cap}`,
        1,
        price(S, 22, 'grocer'),
        () => {
          p.food++;
          return 'Bought a week of groceries.';
        },
        p.food >= cap ? (p.items.fridge ? 'Your fridge is full' : 'Without a fridge you can only keep one week') : '',
      );
      add('treat', 'Bakery treat', 'A little something sweet', 1, price(S, 6, 'grocer'), () => `Mmm. +${joy(p, 2)} happiness`);
      break;
    }
    case 'diner':
      add(
        'eat_combo',
        'Combo meal',
        'Fills you up for the week',
        1,
        price(S, 14, 'diner'),
        () => {
          p.fed = true;
          p.dinerWk = S.week;
          return 'You ate a combo meal. Fed for the week.';
        },
        p.fed ? 'Already ate this week' : '',
      );
      add(
        'eat_feast',
        'Sizzle Feast',
        'Big plate, extra fries, fed for the week',
        1,
        price(S, 28, 'diner'),
        () => {
          p.fed = true;
          p.dinerWk = S.week;
          return `A feast! Fed for the week, +${joy(p, 3)} happiness`;
        },
        p.fed ? 'Already ate this week' : '',
      );
      break;
    case 'cinema':
      add('matinee', 'Matinee film', 'Two hours of popcorn', 3, price(S, 12, 'cinema'), () => `Good movie. +${joy(p, 3) + (NA(S, 'festival') ? bonus(p, 2) : 0)} happiness`);
      add('show', 'Live show', 'Music on the big stage', 4, price(S, 40, 'cinema'), () => `What a night! +${joy(p, 7) + (NA(S, 'festival') ? bonus(p, 2) : 0)} happiness`);
      break;
    case 'tower':
      add('mixer', 'Networking mixer', 'Counts as a shift of work experience', 2, price(S, 25, 'tower'), () => {
        p.exp += 1;
        p.happy = clamp(p.happy + 1, 0, 100);
        return 'You swapped cards with people who matter. +1 experience';
      });
      break;
    case 'bank': {
      const sp = S.stock.price;
      add('dep100', 'Deposit $100', '', 0, 100, () => { p.bank += 100; return 'Deposited $100.'; }, p.cash < 100 ? 'Not enough cash on hand' : '', { grp: 'dep' });
      add('dep500', 'Deposit $500', '', 0, 500, () => { p.bank += 500; return 'Deposited $500.'; }, p.cash < 500 ? 'Not enough cash on hand' : '', { grp: 'dep' });
      const keep = Math.max(0, Math.floor(p.cash - 100));
      add('dep_keep', 'Deposit all but $100', '', 0, keep, () => { p.bank += keep; return `Deposited ${money(keep)}.`; }, keep <= 0 ? 'Nothing to deposit' : '', { grp: 'dep' });
      for (const amt of [100, 500]) {
        add('wd' + amt, 'Withdraw $' + amt, '', 0, 0, () => { p.bank -= amt; p.cash += amt; return `Withdrew $${amt}.`; }, p.bank < amt ? 'Not enough savings' : '', { grp: 'wd' });
      }
      const all = Math.floor(p.bank);
      add('wdall', 'Withdraw all', '', 0, 0, () => { p.bank -= all; p.cash += all; return `Withdrew ${money(all)}.`; }, all <= 0 ? 'No savings' : '', { grp: 'wd' });
      add('buy1', 'Buy 1 share', '', 0, Math.round(sp), () => { p.shares += 1; return `Bought 1 share at ${money(sp)}.`; }, '', { grp: 'stk' });
      add('buy10', 'Buy 10 shares', '', 0, Math.round(sp * 10), () => { p.shares += 10; return `Bought 10 shares at ${money(sp)}.`; }, '', { grp: 'stk' });
      add('sellall', 'Sell all shares', '', 0, 0, () => {
        const n = p.shares;
        p.cash += Math.round(n * sp);
        p.shares = 0;
        return `Sold ${n} shares for ${money(n * sp)}.`;
      }, p.shares <= 0 ? 'You own no shares' : '', { grp: 'stk' });
      break;
    }
    case 'realty': {
      const owed = p.rentOwed;
      add(
        'pay_rent',
        'Pay rent',
        owed > 0 ? `You owe ${money(owed)}${p.late ? ' and it is late' : ''}.` : `Nothing owed. Next rent due week ${nextDue(S)}.`,
        0,
        Math.round(owed),
        () => {
          p.rentOwed = 0;
          p.late = false;
          return 'Rent paid. The landlord nods.';
        },
        owed <= 0 ? 'Nothing owed right now' : '',
      );
      if (p.home === 'brick') {
        const c = rentOf(S, 'parkview') + Math.round(owed);
        add('lease_parkview', 'Lease Parkview Towers', `First month up front plus any rent you owe. ${money(rentOf(S, 'parkview'))} a month after that.`, 1, c, () => {
          p.home = 'parkview';
          p.rentOwed = 0;
          p.late = false;
          p.happy = clamp(p.happy + 5, 0, 100);
          return 'You moved into Parkview Towers! +5 happiness';
        });
      } else {
        const c = Math.round(100 * S.eco) + Math.round(owed);
        add('lease_brick', 'Move back to Brickside', `Moving fee plus any rent owed. ${money(rentOf(S, 'brick'))} a month after that.`, 1, c, () => {
          p.home = 'brick';
          p.rentOwed = 0;
          p.late = false;
          return 'You moved back to Brickside Apartments.';
        });
      }
      break;
    }
    case 'voltage':
      for (const k in ITEMS) {
        const it = ITEMS[k];
        add('buy:' + k, it.name, it.note, 1, price(S, it.price, 'voltage'), () => {
          p.items[k] = 1;
          p.happy = clamp(p.happy + it.joy, 0, 100);
          return `New ${it.name}! +${it.joy} happiness`;
        }, p.items[k] ? 'You already own one' : '');
      }
      break;
    case 'threads':
      for (const k of [1, 2, 3]) {
        const c = CLOTHES[k];
        add('clothes' + k, c.name, `Lasts ${c.weeks} weeks. You have ${p.clothes[k]} week${p.clothes[k] === 1 ? '' : 's'} left.`, 1, price(S, c.price, 'threads'), () => {
          const fresh = p.clothes[k] <= 0;
          p.clothes[k] = Math.min(24, p.clothes[k] + c.weeks);
          if (fresh) p.happy = clamp(p.happy + c.joy, 0, 100);
          return `Bought ${c.name.toLowerCase()}.${fresh ? ` +${c.joy} happiness` : ''}`;
        });
      }
      break;
    case 'college':
      for (const c in p.enrolled) {
        const d = DG[c];
        add('attend:' + c, 'Attend class: ' + d.name, `Session ${p.enrolled[c] + 1} of ${d.ses}${NA(S, 'cram') ? ' · cram week counts double' : ''}`, SHIFT, 0, () => attendClass(S, p, c));
      }
      for (const d of DEGREES) {
        if (p.degrees.includes(d.id) || p.enrolled[d.id] !== undefined) continue;
        const miss = d.pre.filter(x => !p.degrees.includes(x));
        add('enroll:' + d.id, 'Enroll: ' + d.name, `${d.ses} class sessions of 6 hours`, 1, price(S, d.cost, 'college'), () => {
          p.enrolled[d.id] = 0;
          return `Enrolled in ${d.name}.`;
        }, miss.length ? 'Requires ' + miss.map(x => DG[x].name).join(' + ') : '', { grp: 'enroll' });
      }
      break;
    case 'pawn':
      for (const k in p.items) {
        if (!p.items[k]) continue;
        const v = Math.round(ITEMS[k].price * (p.items[k] === 1 ? 0.4 : 0.25) * S.eco);
        add('sell:' + k, 'Sell your ' + ITEMS[k].name, 'Cash on the counter, no questions', 1, 0, () => {
          delete p.items[k];
          p.cash += v;
          if (k === 'fridge') p.food = Math.min(p.food, 1);
          return `Sold your ${ITEMS[k].name} for ${money(v)}.`;
        }, '', { gain: v });
      }
      for (const k in ITEMS) {
        if (p.items[k]) continue;
        add('used:' + k, 'Used ' + ITEMS[k].name, 'Cheaper, but used gear breaks more often', 1, price(S, ITEMS[k].price * 0.55, 'pawn'), () => {
          p.items[k] = 2;
          p.happy = clamp(p.happy + 1, 0, 100);
          return `Bought a used ${ITEMS[k].name}. +1 happiness`;
        });
      }
      add('scratch', 'Scratch card', 'Top prize $1,000. Odds: not great.', 0, 5, () => {
        const r = rng();
        if (r < 0.002) {
          p.cash += 1000;
          p.happy = clamp(p.happy + 8, 0, 100);
          return 'JACKPOT! You won $1,000!';
        }
        if (r < 0.035) {
          p.cash += 40;
          return 'Winner! $40.';
        }
        if (r < 0.14) {
          p.cash += 8;
          return 'Small win: $8.';
        }
        return 'No luck this time.';
      });
      break;
    case 'park':
      add('stroll', 'Stroll under the willows', 'Free, and it clears your head', 3, 0, () => `A peaceful walk. +${joy(p, 2) + (NA(S, 'fair') ? bonus(p, 3) : 0)} happiness`);
      add('ducks', 'Feed the ducks', 'A bag of seed from the cart', 1, 2, () => `The ducks approve. +${joy(p, 1) + (NA(S, 'fair') ? bonus(p, 3) : 0)} happiness`);
      break;
  }

  for (const j of JOBS.filter(j => j.loc === id)) {
    const w = wageOf(S, p, j);
    if (p.job === j.id) {
      const workWhy =
        j.loc === 'iron' && NA(S, 'strike')
          ? 'The crew is on strike this week. No shifts'
          : clLevel(p) < j.cl
            ? `You need ${CL[j.cl]} clothes to work`
            : '';
      add('work', 'Work a shift: ' + j.title, `6 hours at ${money(w)}/h${p.late && p.rentOwed > 0 ? '. Half goes to back rent.' : ''}`, SHIFT, 0, () => doWork(S, p, j, SHIFT), workWhy, { grp: 'job', job: j, mine: true });
      if (p.hours < SHIFT && p.hours > 0) {
        add('work_rest', `Work ${p.hours} more hour${p.hours > 1 ? 's' : ''}`, 'Use up the rest of your week', p.hours, 0, () => doWork(S, p, j, p.hours), workWhy, { grp: 'job', job: j, mine: true });
      }
    } else {
      add('apply:' + j.id, 'Apply: ' + j.title, `${money(w)}/h · level ${j.lvl}`, 1, 0, () => {
        const old = p.job && JB[p.job];
        p.job = j.id;
        p.jobWeeks = 0;
        p.raise = 0;
        let m = `Hired as ${j.title} at ${LOCS[LI[j.loc].node].name}!`;
        if (!old || j.lvl > old.lvl) {
          p.happy = clamp(p.happy + 3, 0, 100);
          m += ' +3 happiness';
        }
        return m;
      }, jobWhy(S, p, j), { grp: 'job', job: j });
    }
  }

  return L;
}

/* ================= TURN FLOW ================= */
export function bailout(S, p, E) {
  const need = price(S, CLOTHES[1].price, 'threads') + price(S, 14, 'diner');
  if (clLevel(p) > 0 || p.cash + p.bank >= need) {
    p.skint = 0;
    return;
  }
  if (!p.skint) {
    p.skint = 1;
    E('You have nothing to wear and no money to fix it. Somewhere, Aunt Marjorie senses weakness.', 'bad');
    return;
  }
  const n = Math.ceil((need - p.cash) / 5) * 5;
  const k = p.bailouts || 0;
  p.cash += n;
  p.bailouts = k + 1;
  p.skint = 0;
  p.bailedWk = S.week;
  p.happy = clamp(p.happy - 3, 0, 100);
  E(BAILOUT[Math.min(k, BAILOUT.length - 1)](money(n)) + ' -3 happiness');
}

export function weekStart(S, p, rng = Math.random) {
  const out = [];
  const E = (t, k) => out.push({ t, k: k || '' });
  p.hours = WEEK;
  if (p.starving) {
    p.hours -= 10;
    p.happy = clamp(p.happy - 6, 0, 100);
    E('You went hungry last week. You start weak: -10 hours, -6 happiness.', 'bad');
    p.starving = false;
  }
  if (S.week > 1 && (S.week - 1) % 4 === 0) {
    const cut = NA(S, 'rentfreeze');
    const rent = Math.round(rentOf(S, p.home) * (cut ? 0.75 : 1));
    if (p.rentOwed > 0) {
      p.late = true;
      p.happy = clamp(p.happy - 5, 0, 100);
      E("You missed last month's rent. Half your wages now go to the landlord until it's paid. -5 happiness", 'bad');
    }
    p.rentOwed += rent;
    E(`Rent of ${money(rent)} is due at Keystone Realty.${cut ? ' The rent freeze took 25% off. Do not get used to it.' : ''}`, cut ? 'good' : '');
  }
  if (p.home === 'brick' && p.cash > 250 && rng() < 0.18 * (NA(S, 'breakins') ? 3 : 1)) {
    const l = Math.round(p.cash * (0.3 + rng() * 0.25));
    p.cash -= l;
    p.happy = clamp(p.happy - 5, 0, 100);
    E(`Someone broke into your apartment and took ${money(l)} in cash. Banks exist for a reason. -5 happiness`, 'bad');
  }
  for (const k in p.items) {
    if (!p.items[k]) continue;
    const r = rng();
    if (r < (p.items[k] === 2 ? 0.08 : 0.025)) {
      delete p.items[k];
      p.happy = clamp(p.happy - 3, 0, 100);
      E(`Your ${ITEMS[k].name} broke down for good. -3 happiness`, 'bad');
      if (k === 'fridge') p.food = Math.min(p.food, 1);
    } else if (p.home === 'brick' && r > (NA(S, 'breakins') ? 0.91 : 0.97)) {
      delete p.items[k];
      p.happy = clamp(p.happy - 4, 0, 100);
      E(`Your ${ITEMS[k].name} was stolen from your apartment. -4 happiness`, 'bad');
      if (k === 'fridge') p.food = Math.min(p.food, 1);
    }
  }
  if (p.job && rng() < 0.03 * (NA(S, 'freeze') ? 2 : 1)) {
    const j = JB[p.job];
    p.job = null;
    p.jobWeeks = 0;
    p.raise = 0;
    p.happy = clamp(p.happy - 5, 0, 100);
    E(`Layoffs! You lost your job as ${j.title}. -5 happiness`, 'bad');
  }
  if (p.bank > 0) {
    const i = Math.round(p.bank * (NA(S, 'savings') ? 0.006 : 0.003));
    if (i > 0) p.bank += i;
  }
  if (NA(S, 'heat')) {
    p.hours -= 4;
    E('Heat wave: you start the week 4 hours short. Even the shade is sweating.', 'bad');
  }
  if (NA(S, 'flu')) {
    if (p.dinerWk === S.week - 1) {
      E("The flu is going around, but last week's Sizzle Shack meal kept you on your feet.", 'good');
    } else {
      p.hours -= 6;
      E('The flu got you: -6 hours. Should have eaten at Sizzle Shack.', 'bad');
    }
  }
  bailout(S, p, E);
  if (S.week > 1) {
    const pool = EVENTS.filter(
      e => !(e.cash < 0 && p.bailedWk === S.week) && (!e.need || p.items[e.need]) && (!e.min || p.cash >= e.min) && (!e.home || p.home === e.home),
    );
    let r = rng() * pool.reduce((a, e) => a + e.w, 0);
    let ev = pool[0];
    for (const e of pool) {
      r -= e.w;
      if (r <= 0) {
        ev = e;
        break;
      }
    }
    if (ev.cash) p.cash += ev.cash;
    if (ev.joy) p.happy = clamp(p.happy + ev.joy, 0, 100);
    if (ev.hours) p.hours += ev.hours;
    const bits = [];
    if (ev.cash) bits.push((ev.cash > 0 ? '+' : '') + money(ev.cash));
    if (ev.joy) bits.push((ev.joy > 0 ? '+' : '') + ev.joy + ' happiness');
    if (ev.hours) bits.push(ev.hours + ' hours');
    E('Weekend: ' + ev.t + (bits.length ? ' (' + bits.join(', ') + ')' : ''), ev.joy > 0 || ev.cash > 0 ? 'good' : ev.hours || ev.cash < 0 ? 'bad' : '');
  }
  p.fed = false;
  p.fun = 0;
  p.relaxN = 0;
  p.classes = 0;
  p.studiedHome = false;
  p.worked = 0;
  p.loc = homeNode(p);
  return out;
}

export function weekEnd(S, p) {
  const out = [];
  if (p.hours >= 8) {
    const g = Math.min(3, Math.floor(p.hours / 8));
    p.happy = clamp(p.happy + g, 0, 100);
    out.push(`Spent ${p.hours} spare hours resting. +${g} happiness`);
  }
  if (!p.fed) {
    if (p.food > 0) {
      p.food--;
      p.fed = true;
    } else {
      p.starving = true;
      out.push('You did not eat this week!');
    }
  }
  const wear = NA(S, 'craze') ? 2 : 1;
  for (const k of [1, 2, 3]) {
    if (p.clothes[k] > 0) p.clothes[k] = Math.max(0, p.clothes[k] - wear);
  }
  p.happy -= 2;
  if (p.home === 'parkview') p.happy += 2;
  if (p.items.tv) p.happy += 1;
  if (clLevel(p) === 0) {
    p.happy -= 3;
    out.push('You have nothing decent to wear. -3 happiness');
  }
  p.happy = clamp(p.happy, 0, 100);
  if (p.job && p.worked > 0) {
    p.jobWeeks++;
    if (p.jobWeeks % 6 === 0) {
      p.raise += 0.06;
      out.push('Your boss gave you a 6% raise.');
    }
  }
  return out;
}

export function roundStart(S, rng = Math.random, onLog) {
  const st = S.stock;
  const ch = (rng() - 0.47) * 0.14 + (S.eco - 1) * 0.05;
  st.prev = st.price;
  st.price = clamp(Math.round(st.price * (1 + ch) * 100) / 100, 5, 600);
  st.hist.push(st.price);
  if (st.hist.length > 24) st.hist.shift();
  if ((S.week - 1) % 4 === 0 && S.week > 1) {
    const prev = S.eco;
    S.eco = clamp(Math.round((S.eco + (rng() - 0.5) * 0.14) * 100) / 100, 0.85, 1.2);
    if (onLog) {
      onLog(`Economy update: prices and wages are now at ${Math.round(S.eco * 100)}% (${S.eco > 1.05 ? 'booming' : S.eco < 0.95 ? 'slumping' : 'steady'}).`);
    }
    if (NS(S).first) pushStory(S, { id: 'eco', week: S.week, dur: 0, eco: S.eco, prev });
  }
  rollNews(S, rng, onLog);
}

/* ================= COMPUTER PLAYER ================= */
export function pickWithdraw(p, shortfall) {
  const avail = Math.floor(p.bank);
  if (avail <= 0 || shortfall <= 0) return null;
  if (shortfall > 500) {
    return avail >= 500 && avail > shortfall + 100 ? 'wd500' : 'wdall';
  }
  if (shortfall > 100) {
    return avail >= 500 ? 'wd500' : 'wdall';
  }
  return avail >= 100 ? 'wd100' : 'wdall';
}

export function aiPlan(S, p) {
  const c = [];
  const add = (loc, act, extra) => c.push(Object.assign({ node: LI[loc].node, loc, act }, extra || {}));
  const job = p.job && JB[p.job];
  const sc = scores(S, p);
  const G = S.goals;
  const bankAvail = Math.floor(p.bank);
  const totalFunds = p.cash + bankAvail;
  const bankNode = LI.bank.node;

  const canReachAfterBank = (destLoc, actHours, reserve = 0) =>
    travel(p, p.loc, bankNode) + travel(p, bankNode, LI[destLoc].node) + actHours + reserve <= p.hours;

  const addFunded = (loc, act, cost, actHours, reserve = 0) => {
    if (p.cash >= cost) {
      add(loc, act, reserve ? { reserve } : undefined);
      return true;
    }
    if (totalFunds >= cost && bankAvail > 0 && canReachAfterBank(loc, actHours, reserve)) {
      const wd = pickWithdraw(p, cost - p.cash);
      if (wd) {
        add('bank', wd);
        return true;
      }
    }
    return false;
  };

  // 1. Food
  const foodCost = price(S, 14, 'diner');
  const needFood = !p.fed && p.food === 0;
  if (needFood) addFunded('diner', 'eat_combo', foodCost, 1);

  // 2. Rent
  const rentOwed = Math.round(p.rentOwed);
  if (rentOwed > 0) addFunded('realty', 'pay_rent', rentOwed, 0);

  // 3. Work clothes replacement
  const need = job ? job.cl : 1;
  const haveWk = Math.max(...[1, 2, 3].filter(k => k >= need).map(k => p.clothes[k]));
  const clCost = price(S, CLOTHES[need].price, 'threads');
  if (haveWk <= 1) addFunded('threads', 'clothes' + need, clCost, 1);

  // Reserve money for upcoming work clothes & unpaid rent before discretionary spending
  const clReserve = haveWk <= 3 ? clCost : 0;
  const cashSpare = p.cash - clReserve - rentOwed;
  const totalSpare = totalFunds - clReserve - rentOwed;

  // Can't work current job and can't afford its clothes even with savings: drop to a job current clothes allow
  const stuck = job && clLevel(p) < job.cl && totalFunds < clCost;
  const cl1Cost = price(S, CLOTHES[1].price, 'threads');
  if (stuck && clLevel(p) === 0 && totalFunds >= cl1Cost) addFunded('threads', 'clothes1', cl1Cost, 1);

  // 4. Better jobs (and clothes upgrades for them, funded by cash or savings)
  const better = JOBS.filter(
    j => !jobWhy(S, p, j, true) && j.id !== p.job && (stuck ? clLevel(p) >= j.cl : !job || j.wage > job.wage * (1 + p.raise) * 1.05),
  ).sort((a, b) => b.wage - a.wage || b.lvl - a.lvl);

  let upgradeClNeed = 0;
  for (const j of better) {
    if (clLevel(p) >= j.cl) {
      add(j.loc, 'apply:' + j.id);
      break;
    }
    const upCost = price(S, CLOTHES[j.cl].price, 'threads');
    upgradeClNeed = upCost + 30;
    if (totalFunds >= upCost + 30) {
      addFunded('threads', 'clothes' + j.cl, upCost, 1);
      break;
    }
  }

  // 5. Education (enroll using cash or savings, and attend classes)
  const enr = Object.keys(p.enrolled);
  const wantEdu = sc.edu < G.edu || (sc.career < G.career && p.degrees.length < 6);
  let nextDegNeed = 0;
  if (wantEdu && !enr.length) {
    const opts = DEGREES.filter(d => !p.degrees.includes(d.id) && d.pre.every(x => p.degrees.includes(x)));
    const pref = ['gen', 'biz', 'acct', 'mgmt', 'cs', 'trade', 'eng', 'research'];
    opts.sort((a, b) => pref.indexOf(a.id) - pref.indexOf(b.id));
    if (opts[0]) {
      const degCost = price(S, opts[0].cost, 'college');
      nextDegNeed = degCost + 80;
      if (totalSpare >= degCost + 80) {
        addFunded('college', 'enroll:' + opts[0].id, degCost, 1);
      }
    }
  }
  // 5b. One-time major upgrades (appliances & Parkview, funded by cash or savings)
  // Placed before work shifts so the AI has hours left to visit the bank and complete the purchase.
  const fridgeCost = price(S, ITEMS.fridge.price, 'voltage');
  const tvCost = price(S, ITEMS.tv.price, 'voltage');
  const pcCost = price(S, ITEMS.pc.price, 'voltage');
  const scooterCost = price(S, ITEMS.scooter.price, 'voltage');
  const pvCost = rentOf(S, 'parkview') + rentOwed;

  let readyGoalNeed = 0;
  if (!p.items.scooter && totalSpare > scooterCost + 1200) {
    readyGoalNeed = Math.max(readyGoalNeed, scooterCost);
    addFunded('voltage', 'buy:scooter', scooterCost, 1);
  }
  if (!p.items.pc && wantEdu && totalSpare > pcCost + 900) {
    readyGoalNeed = Math.max(readyGoalNeed, pcCost);
    addFunded('voltage', 'buy:pc', pcCost, 1);
  }
  if (!p.items.fridge && totalSpare > fridgeCost + 700) {
    readyGoalNeed = Math.max(readyGoalNeed, fridgeCost);
    addFunded('voltage', 'buy:fridge', fridgeCost, 1);
  }
  if (!p.items.tv && sc.happy < G.happy && totalSpare > tvCost + 700) {
    readyGoalNeed = Math.max(readyGoalNeed, tvCost);
    addFunded('voltage', 'buy:tv', tvCost, 1);
  }
  if (p.home === 'brick' && job && job.lvl >= 4 && totalSpare > pvCost + 1200) {
    readyGoalNeed = Math.max(readyGoalNeed, pvCost);
    addFunded('realty', 'lease_parkview', pvCost, 1);
  }

  // 6. Classes, work & happiness
  if (enr.length && p.items.pc && !p.studiedHome) add(p.home, 'study_home');
  if (enr.length && p.classes < 2) add('college', 'attend:' + enr[0]);
  if (job) c.push({ node: LI[job.loc].node, loc: job.loc, act: 'work', reserve: sc.happy < G.happy ? 5 : 2 });
  if (sc.happy < G.happy - 10 && p.fun < 2 && cashSpare > price(S, 40, 'cinema') + 150) add('cinema', 'show');
  if (sc.happy < G.happy && p.fun < 2 && cashSpare > price(S, 12, 'cinema') + 60) add('cinema', 'matinee');
  if (sc.happy < G.happy && p.fun < 3) add('park', 'stroll');
  if (p.items.fridge && p.food < 2 && p.cash > price(S, 22, 'grocer') + 40) add('grocer', 'groceries');

  // 7. Banking surplus cash without sweeping money saved for near-term goals
  const upcomingRent = rentOwed > 0 ? rentOwed : nextDue(S) - S.week <= 1 ? rentOf(S, p.home) : 0;
  const nearTermNeed =
    (needFood ? foodCost : 0) +
    upcomingRent +
    clReserve +
    Math.max(upgradeClNeed, nextDegNeed, readyGoalNeed);

  if (nearTermNeed <= 100 && p.cash > 450) {
    add('bank', 'dep_keep');
  } else if (p.cash - Math.max(100, nearTermNeed) >= 500) {
    add('bank', 'dep500');
  }

  if (job) add(job.loc, 'work_rest');

  for (const x of c) {
    const t = travel(p, p.loc, x.node);
    const left = p.hours - t;
    if (left < 0) continue;
    if (x.act === 'work_rest') {
      if (left >= 1 && left < SHIFT) return x;
      continue;
    }
    const a = getActions(S, p, x.loc).find(act => act.id === x.act);
    if (!a || a.why || a.cost > p.cash) continue;
    if (a.hours + (x.reserve || 0) > left) continue;
    return x;
  }
  return null;
}
