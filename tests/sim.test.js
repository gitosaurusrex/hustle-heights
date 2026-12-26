import test from 'node:test';
import assert from 'node:assert/strict';

import {
  WEEK, SHIFT, LOCS, LI, JOBS, JB, DEGREES, ITEMS, CLOTHES, SB, clamp, money, steps,
} from '../constants.js';
import {
  SAVE_SCHEMA, createGameState, validateSave, clLevel, travel, netWorth, scores,
  fireStory, rollNews, newsMul, price, rentOf, liveNews, unreadNews, NA,
  doWork, getActions, canDo, weekStart, weekEnd, roundStart, hasWon,
  pickWithdraw, aiPlan, totalScore, recordGoals, finalLeader, finalWinner,
} from '../sim.js';
import { SHOPS, shopPrice, shopMul, ShopScenes } from '../shop-scenes.js';

function makeRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function baseState(overrides = {}) {
  const S = createGameState(
    [{ name: 'Bot', cpu: true, slot: 0 }],
    { wealth: 40, happy: 60, edu: 40, career: 50 },
  );
  Object.assign(S.players[0], overrides);
  return S;
}

function executePlanStep(S, p, plan, rng) {
  const cost = travel(p, p.loc, plan.node);
  assert.ok(cost <= p.hours, `travel cost ${cost} exceeded remaining hours ${p.hours}`);
  p.hours -= cost;
  p.loc = plan.node;
  const a = getActions(S, p, plan.loc, { rng }).find(act => act.id === plan.act);
  assert.ok(a, `planned action ${plan.loc}:${plan.act} must exist`);
  const why = canDo(p, a);
  assert.equal(why, '', `planned action ${plan.loc}:${plan.act} should be valid, got: ${why}`);
  p.hours -= a.hours;
  p.cash -= a.cost;
  a.run();
  return a;
}

test('shared pricing and newsMul apply economy and active stories consistently', () => {
  const S = baseState();
  S.eco = 1.1;
  assert.equal(newsMul(S, 'diner'), 1);
  assert.equal(price(S, 14, 'diner'), Math.round(14 * 1.1));

  // Activate prices (+10%), heat (+20% diner), festival (-50% cinema), clearance (-30% voltage), grants (-50% college), craze (-20% threads)
  fireStory(S, SB.prices);
  fireStory(S, SB.heat);
  fireStory(S, SB.festival);
  fireStory(S, SB.clearance);
  fireStory(S, SB.grants);
  fireStory(S, SB.craze);
  fireStory(S, SB.brickrent);

  assert.equal(price(S, 14, 'diner'), Math.round(14 * 1.1 * 1.1 * 1.2));
  assert.equal(price(S, 12, 'cinema'), Math.round(12 * 1.1 * 1.1 * 0.5));
  assert.equal(price(S, 450, 'voltage'), Math.round(450 * 1.1 * 1.1 * 0.7));
  assert.equal(price(S, 250, 'college'), Math.round(250 * 1.1 * 1.1 * 0.5));
  assert.equal(price(S, 60, 'threads'), Math.round(60 * 1.1 * 1.1 * 0.8));
  assert.equal(rentOf(S, 'brick'), Math.round(300 * 1.1 * 1.2));
  assert.equal(rentOf(S, 'parkview'), Math.round(750 * 1.1));
  assert.ok(NA(S, 'prices'));
  assert.ok(liveNews(S).length >= 3);
});

test('shop-scenes.js imports safely without THREE and respects shared price()/newsMul()', () => {
  const S = baseState({ cash: 8, fed: false });
  fireStory(S, SB.festival); // Starlight cinema tickets are 50% off ($6 instead of $12)
  const p = S.players[0];
  const ctx = {
    eco: S.eco,
    stockCh: 0,
    jobLoc: null,
    cl: clLevel(p),
    hours: () => p.hours,
    price: (n, k) => price(S, n, k),
    newsMul: k => newsMul(S, k),
  };

  assert.equal(shopPrice(ctx, 12, 'cinema'), 6);
  // With $8 cash and half-price festival tickets ($6), Desmond should NOT greet as broke
  for (let i = 0; i < 10; i++) {
    assert.notEqual(SHOPS.cinema.enter(p, ctx), 'broke');
  }
  // Without festival, $8 < $12 so Desmond greets as broke
  S.news.hist = [];
  assert.equal(SHOPS.cinema.enter(p, ctx), 'broke');

  // With prices + heat active, shopMul exceeds 1.07 even when eco is 1.0
  fireStory(S, SB.prices);
  assert.ok(shopMul(ctx, 'diner') > 1.07);

  // Without THREE in headless Node, enter returns false safely without throwing
  assert.equal(ShopScenes.enter('diner', p, ctx), false);
});

test('pickWithdraw chooses wd100, wd500, and wdall appropriately', () => {
  assert.equal(pickWithdraw({ bank: 0 }, 50), null);
  assert.equal(pickWithdraw({ bank: 0.9 }, 50), null);
  assert.equal(pickWithdraw({ bank: 65 }, 50), 'wdall');
  assert.equal(pickWithdraw({ bank: 250 }, 50), 'wd100');
  assert.equal(pickWithdraw({ bank: 350 }, 250), 'wdall');
  assert.equal(pickWithdraw({ bank: 1000 }, 250), 'wd500');
  assert.equal(pickWithdraw({ bank: 750 }, 700), 'wdall');
  assert.equal(pickWithdraw({ bank: 2000 }, 800), 'wd500');
});

test('aiPlan withdraws from savings (including wdall) for rent', () => {
  const S = baseState({ cash: 50, bank: 260, rentOwed: 300, fed: true, job: 'dish', clothes: { 1: 6, 2: 0, 3: 0 } });
  const p = S.players[0];
  const plan1 = aiPlan(S, p);
  assert.deepEqual({ loc: plan1.loc, act: plan1.act }, { loc: 'bank', act: 'wdall' });
  executePlanStep(S, p, plan1, makeRng(1));
  assert.equal(p.cash, 310);
  assert.equal(p.bank, 0);

  const plan2 = aiPlan(S, p);
  assert.deepEqual({ loc: plan2.loc, act: plan2.act }, { loc: 'realty', act: 'pay_rent' });
  executePlanStep(S, p, plan2, makeRng(1));
  assert.equal(p.rentOwed, 0);
});

test('aiPlan withdraws small balance via wdall for clothes replacement', () => {
  const S = baseState({ cash: 20, bank: 55, fed: true, job: 'dish', clothes: { 1: 1, 2: 0, 3: 0 } });
  const p = S.players[0];
  const plan1 = aiPlan(S, p);
  assert.deepEqual({ loc: plan1.loc, act: plan1.act }, { loc: 'bank', act: 'wdall' });
  executePlanStep(S, p, plan1, makeRng(2));

  const plan2 = aiPlan(S, p);
  assert.deepEqual({ loc: plan2.loc, act: plan2.act }, { loc: 'threads', act: 'clothes1' });
  executePlanStep(S, p, plan2, makeRng(2));
  assert.ok(p.clothes[1] > 1);
});

test('aiPlan withdraws from savings for degrees', () => {
  const S = baseState({ cash: 80, bank: 400, fed: true, job: 'laborer', clothes: { 1: 8, 2: 0, 3: 0 } });
  const p = S.players[0];
  const plan1 = aiPlan(S, p);
  assert.equal(plan1.loc, 'bank');
  assert.equal(plan1.act, 'wdall');
  executePlanStep(S, p, plan1, makeRng(3));

  const plan2 = aiPlan(S, p);
  assert.deepEqual({ loc: plan2.loc, act: plan2.act }, { loc: 'college', act: 'enroll:gen' });
  executePlanStep(S, p, plan2, makeRng(3));
  assert.equal(p.enrolled.gen, 0);
});

test('aiPlan withdraws from savings for appliances and Parkview without sweeping cash back', () => {
  // Appliance (scooter): cash $100, bank $3000, education/career goals met -> withdraws then buys scooter
  const S = baseState({
    cash: 100, bank: 3000, fed: true, job: 'dinermgr',
    jobWeeks: 6, // career = 40 + 12 = 52 >= 50
    degrees: ['gen', 'biz', 'acct', 'mgmt'], // edu = 50 >= 40
    clothes: { 1: 0, 2: 8, 3: 0 },
    happy: 70,
  });
  const p = S.players[0];
  const actionsTaken = [];
  for (let i = 0; i < 6; i++) {
    const plan = aiPlan(S, p);
    if (!plan) break;
    actionsTaken.push(`${plan.loc}:${plan.act}`);
    executePlanStep(S, p, plan, makeRng(4));
    if (p.items.scooter) break;
  }
  assert.ok(p.items.scooter, `AI should withdraw from savings and buy scooter, got actions: ${actionsTaken.join(', ')}`);
  assert.ok(!actionsTaken.includes('bank:dep_keep'), 'AI must not sweep withdrawn cash back into bank');

  // Parkview lease: give enough savings and all appliances so Parkview is next
  p.items = { scooter: 1, pc: 1, fridge: 1, tv: 1 };
  p.cash = 100;
  p.bank = 2500;
  p.hours = WEEK;
  const pvActions = [];
  for (let i = 0; i < 6; i++) {
    const plan = aiPlan(S, p);
    if (!plan) break;
    pvActions.push(`${plan.loc}:${plan.act}`);
    executePlanStep(S, p, plan, makeRng(5));
    if (p.home === 'parkview') break;
  }
  assert.equal(p.home, 'parkview', `AI should withdraw from savings to lease Parkview, got: ${pvActions.join(', ')}`);
  assert.ok(!pvActions.includes('bank:dep_keep'));
});

test('aiPlan withdraws from savings for higher-tier job upgrade clothes', () => {
  const S = baseState({
    cash: 50, bank: 600, fed: true, job: 'loan',
    degrees: ['gen', 'biz', 'acct', 'mgmt'],
    exp: 75, // qualifies for VP (lvl 8, formal cl=3, $450)
    clothes: { 1: 0, 2: 8, 3: 0 },
    happy: 70,
  });
  const p = S.players[0];
  const plan1 = aiPlan(S, p);
  assert.deepEqual({ loc: plan1.loc, act: plan1.act }, { loc: 'bank', act: 'wd500' });
  executePlanStep(S, p, plan1, makeRng(6));
  const plan2 = aiPlan(S, p);
  assert.deepEqual({ loc: plan2.loc, act: plan2.act }, { loc: 'threads', act: 'clothes3' });
  executePlanStep(S, p, plan2, makeRng(6));
  assert.equal(clLevel(p), 3);
});

test('aiPlan avoids sweeping cash into the bank while saving for a near-term degree or rent', () => {
  // Saving $480 cash for a $500 CS degree ($580 threshold) with upcoming rent: must NOT sweep to bank
  const S = baseState({
    cash: 480,
    bank: 0,
    fed: true,
    job: 'laborer',
    degrees: ['gen', 'biz', 'acct', 'mgmt'], // next preferred degree is cs ($500)
    clothes: { 1: 8, 2: 0, 3: 0 },
    happy: 80,
    hours: 4, // too few hours for a 6h shift, enough to reach bank if it wrongly tried to deposit
    loc: LI.tower.node,
  });
  const p = S.players[0];
  const plan = aiPlan(S, p);
  assert.ok(!plan || plan.act !== 'dep_keep', `AI should not sweep degree savings into bank, got: ${JSON.stringify(plan)}`);
});

test('headless multi-week AI simulation progresses and wins without stalling', () => {
  const rng = makeRng(12345);
  const S = createGameState(
    [{ name: 'Rae', cpu: true, slot: 1 }],
    { wealth: 40, happy: 60, edu: 40, career: 50 },
  );
  const p = S.players[0];
  let wonWeek = 0;
  let totalWithdraws = 0;
  let totalDeposits = 0;

  for (let w = 1; w <= 120; w++) {
    weekStart(S, p, rng);
    for (let step = 0; step < 45; step++) {
      const plan = aiPlan(S, p);
      if (!plan) break;
      if (plan.loc === 'bank' && plan.act.startsWith('wd')) totalWithdraws++;
      if (plan.loc === 'bank' && plan.act.startsWith('dep')) totalDeposits++;
      executePlanStep(S, p, plan, rng);
      if (hasWon(S, p)) {
        wonWeek = S.week;
        break;
      }
      if (p.hours <= 0) break;
    }
    if (wonWeek) break;
    weekEnd(S, p);
    if (hasWon(S, p)) {
      wonWeek = S.week;
      break;
    }
    S.week++;
    roundStart(S, rng);
  }

  const sc = scores(S, p);
  assert.ok(wonWeek > 0, `AI should reach default win goals within 120 weeks; ended at scores ${JSON.stringify(sc)}, cash=${p.cash}, bank=${p.bank}, job=${p.job}, degs=${p.degrees.join(',')}`);
  assert.ok(totalDeposits > 0, 'AI should deposit surplus into savings during a game');
  assert.ok(totalWithdraws > 0, 'AI should withdraw from savings during a game');
});

test('weekStart handles rent, garnishment, rentfreeze, break-ins, heat, flu, interest, and bailouts', () => {
  // Rent due on week 5 with unpaid balance -> late flag + 50% wage garnishment
  const S = baseState({ rentOwed: 300, cash: 50, bank: 1000, job: 'dish', happy: 50 });
  S.week = 5;
  fireStory(S, SB.rentfreeze);
  fireStory(S, SB.savings);
  // Deterministic high RNG avoids break-in/layoff/breakdown, picks a weekend event cleanly
  const notes = weekStart(S, S.players[0], () => 0.5);
  const p = S.players[0];
  assert.equal(p.late, true);
  assert.equal(p.rentOwed, 300 + Math.round(300 * 0.75)); // 525
  assert.equal(p.bank, 1006); // 0.6% savings interest
  assert.ok(notes.some(n => /missed last month's rent/i.test(n.t)));

  // Garnishment takes half of wages toward back rent
  const cashBefore = p.cash;
  const owedBefore = p.rentOwed;
  const fullPay = Math.round(SHIFT * JB.dish.wage);
  const expectedHalf = Math.round(fullPay / 2);
  const workMsg = doWork(S, p, JB.dish, SHIFT);
  assert.match(workMsg, /to back rent/);
  assert.equal(p.cash - cashBefore, fullPay - expectedHalf);
  assert.equal(owedBefore - p.rentOwed, expectedHalf);

  // Heat wave (-4h) and flu (-6h unless ate at Sizzle Shack last week)
  const S2 = baseState({ happy: 50, cash: 100 });
  S2.week = 7;
  fireStory(S2, SB.heat);
  fireStory(S2, SB.flu);
  weekStart(S2, S2.players[0], () => 0.5);
  assert.ok(S2.players[0].hours <= WEEK - 10, `expected <= ${WEEK - 10} hours under heat + flu, got ${S2.players[0].hours}`);

  const S3 = baseState({ happy: 50, cash: 100, dinerWk: 6 });
  S3.week = 7;
  fireStory(S3, SB.flu);
  const fluNotes = weekStart(S3, S3.players[0], () => 0.5);
  assert.ok(fluNotes.some(n => /kept you on your feet/i.test(n.t)));

  // Brickside break-in steals cash when rng() is low; Parkview is immune
  const S4 = baseState({ home: 'brick', cash: 500, happy: 50 });
  S4.week = 1; // skips weekend event so cash change is purely break-in
  const biNotes = weekStart(S4, S4.players[0], () => 0.05);
  assert.ok(S4.players[0].cash < 500, 'Brickside cash should drop on break-in');
  assert.ok(biNotes.some(n => /broke into your apartment/i.test(n.t)));

  const S5 = baseState({ home: 'parkview', cash: 500, happy: 50 });
  S5.week = 1;
  weekStart(S5, S5.players[0], () => 0.05);
  assert.equal(S5.players[0].cash, 500, 'Parkview should be immune to break-ins');

  // Aunt Marjorie bailout: week 1 warns (skint=1), week 2 wires funds with -3 happiness
  const S6 = baseState({ cash: 5, bank: 0, clothes: { 1: 0, 2: 0, 3: 0 }, happy: 40 });
  S6.week = 1;
  const b1 = weekStart(S6, S6.players[0], () => 0.5);
  assert.equal(S6.players[0].skint, 1);
  assert.equal(S6.players[0].cash, 5);
  assert.ok(b1.some(n => /Aunt Marjorie/i.test(n.t)));

  const b2 = weekStart(S6, S6.players[0], () => 0.5);
  assert.equal(S6.players[0].skint, 0);
  assert.equal(S6.players[0].bailouts, 1);
  assert.ok(S6.players[0].cash >= CLOTHES[1].price + 14);
  assert.equal(S6.players[0].happy, 37);
  assert.ok(b2.some(n => /Aunt Marjorie/i.test(n.t)));
});

test('weekEnd handles resting bonus, groceries vs starvation, craze clothes wear, and raises', () => {
  const S = baseState({
    hours: 16,
    fed: false,
    food: 1,
    clothes: { 1: 4, 2: 0, 3: 0 },
    home: 'parkview',
    items: { tv: 1 },
    happy: 50,
    job: 'dish',
    jobWeeks: 5,
    worked: 6,
  });
  fireStory(S, SB.craze); // 2x clothes wear
  const out = weekEnd(S, S.players[0]);
  const p = S.players[0];
  assert.equal(p.food, 0);
  assert.equal(p.fed, true);
  assert.equal(p.starving, false);
  assert.equal(p.clothes[1], 2); // wore down by 2 during craze
  assert.equal(p.jobWeeks, 6);
  assert.equal(p.raise, 0.06);
  // happy: 50 + 2 (16 spare hrs) - 2 (base) + 2 (parkview) + 1 (tv) = 53
  assert.equal(p.happy, 53);
  assert.ok(out.some(t => /6% raise/.test(t)));

  // Without food and unfed -> starving flag set
  p.fed = false;
  p.food = 0;
  p.hours = 0;
  p.worked = 0;
  const out2 = weekEnd(S, p);
  assert.equal(p.starving, true);
  assert.ok(out2.some(t => /did not eat/i.test(t)));
});

test('roundStart and rollNews respect news pacing, economy updates, and stock history cap', () => {
  const S = baseState();
  // Weeks 1-5 are quiet for news
  for (let w = 1; w <= 5; w++) {
    S.week = w;
    assert.equal(rollNews(S, () => 0), null);
  }
  // Week 6 with rng=0 fires a mild first headline
  S.week = 6;
  const first = rollNews(S, () => 0);
  assert.ok(first && !SB[first.id].harsh, 'First headline should be mild');

  // Week 7 cannot fire back-to-back right after week 6
  S.week = 7;
  assert.equal(rollNews(S, () => 0), null);

  // Economy update on week 9 (1 + 4*2) logs eco story once first headline has occurred
  S.week = 9;
  S.stock.hist = Array.from({ length: 24 }, () => 50);
  const logs = [];
  roundStart(S, () => 0.99, msg => logs.push(msg));
  assert.equal(S.stock.hist.length, 24, 'Stock history stays capped at 24 entries');
  assert.ok(logs.some(m => /Economy update/.test(m)));
  assert.ok(S.news.hist.some(h => h.id === 'eco' && h.week === 9));
});

test('validateSave migrates legacy saves, rejects broken saves, and normalizes invalid fields', () => {
  assert.equal(validateSave(null), null);
  assert.equal(validateSave({}), null);
  assert.equal(validateSave({ players: [], over: false }), null);
  assert.equal(validateSave({ players: [{ name: 'A' }], over: true }), null);
  assert.equal(validateSave({ players: [{}, {}, {}, {}, {}] }), null);

  // Legacy/corrupted save with missing schema, bad turn, unknown job/home/degree/item, excessive food
  const migrated = validateSave({
    week: -3,
    turn: 99,
    eco: 5.5,
    goals: { wealth: 5, happy: 150, edu: 'bad', career: 60 },
    stock: { price: 9999, prev: NaN, hist: [40, 'bad', 55] },
    news: {
      hist: [
        { id: 'prices', week: 6, dur: 3, serial: 1 },
        { id: 'not_a_real_story', week: 7, dur: 2, serial: 2 },
        { id: 'eco', week: 9, dur: 0, eco: 1.08, prev: 1, serial: 3 },
      ],
      serial: 3,
      first: true,
      last: 6,
    },
    players: [
      {
        name: '  Alex  ',
        cpu: false,
        color: 'javascript:alert(1)',
        hours: 999,
        loc: 42,
        cash: 320.4,
        bank: -50,
        shares: -4,
        happy: 130,
        home: 'penthouse',
        rentOwed: 0,
        late: true,
        job: 'astronaut',
        jobWeeks: 10,
        raise: 0.5,
        degrees: ['gen', 'gen', 'wizardry'],
        enrolled: { gen: 2, biz: 99, bogus: 1 },
        clothes: { 1: 30, 2: -5 },
        items: { tv: 1, raygun: 1, pc: 99 },
        food: 4,
        newsSeen: 1,
        newsRead: [3],
      },
    ],
  });

  assert.ok(migrated);
  assert.equal(migrated.schema, SAVE_SCHEMA);
  assert.equal(migrated.week, 1);
  assert.equal(migrated.turn, 0);
  assert.equal(migrated.eco, 1.2);
  assert.deepEqual(migrated.goals, { wealth: 10, happy: 100, edu: 40, career: 60 });
  assert.equal(migrated.stock.price, 600);
  assert.deepEqual(migrated.stock.hist, [40, 55]);
  assert.equal(migrated.news.hist.length, 2);

  const p = migrated.players[0];
  assert.equal(p.name, 'Alex');
  assert.match(p.color, /^#[0-9a-fA-F]{6}$/);
  assert.equal(p.hours, WEEK);
  assert.equal(p.home, 'brick');
  assert.equal(p.loc, LI.brick.node);
  assert.equal(p.cash, 320);
  assert.equal(p.bank, 0);
  assert.equal(p.shares, 0);
  assert.equal(p.happy, 100);
  assert.equal(p.late, false);
  assert.equal(p.job, null);
  assert.equal(p.jobWeeks, 0);
  assert.equal(p.raise, 0);
  assert.deepEqual(p.degrees, ['gen']);
  assert.deepEqual(p.enrolled, { biz: DEGREES.find(d => d.id === 'biz').ses - 1 });
  assert.deepEqual(p.clothes, { 1: 24, 2: 0, 3: 0 });
  assert.deepEqual(p.items, { tv: 1 });
  assert.equal(p.food, 1); // capped to 1 without a fridge
  assert.equal(unreadNews(migrated, p).length, 0);
});


const GOALS_DEFAULT = { wealth: 40, happy: 60, edu: 40, career: 50 };
const seats = n => Array.from({ length: n }, (_, i) => ({ name: 'P' + i, cpu: true, slot: i }));

// Puts a player exactly where we want them on the four goals (career 50 needs a level 3+ job).
function setGoals(p, { wealth = 40, happy = 60, degrees = 4, weeks = 10 } = {}) {
  p.items = {};
  p.shares = 0;
  p.bank = 0;
  p.cash = wealth * 100;
  p.happy = happy;
  p.degrees = DEGREES.slice(0, degrees).map(d => d.id);
  p.job = JOBS.find(j => j.lvl === 4).id;
  p.jobWeeks = weeks;
}

// Same order of play as beginTurn / perform / endTurn in index.html.
function playGame(seed, n, onStep) {
  const rng = makeRng(seed);
  let S = createGameState(seats(n), GOALS_DEFAULT);
  for (let guard = 0; guard < 200 * n; guard++) {
    let p = S.players[S.turn];
    weekStart(S, p, rng);
    for (let step = 0; step < 45 && p.hours > 0; step++) {
      const plan = aiPlan(S, p);
      if (!plan) break;
      p.hours -= travel(p, p.loc, plan.node);
      p.loc = plan.node;
      const act = getActions(S, p, plan.loc, { rng }).find(x => x.id === plan.act);
      if (!act || canDo(p, act)) break; // like cpuTurn, a plan that turns out impossible ends the week
      p.hours -= act.hours;
      p.cash -= act.cost;
      act.run();
      recordGoals(S, p);
      const w = finalWinner(S);
      if (w) return { S, w };
      if (onStep) {
        S = onStep(S);
        p = S.players[S.turn];
      }
    }
    weekEnd(S, p);
    recordGoals(S, p);
    const w = finalWinner(S, true);
    if (w) return { S, w };
    if (++S.turn >= n) {
      S.turn = 0;
      S.week++;
      roundStart(S, rng);
    }
  }
  return { S, w: null };
}

test('reaching all four goals starts a final round, and the best total score wins it', () => {
  const S = createGameState(seats(3), GOALS_DEFAULT);
  const [a, b, c] = S.players;
  assert.equal(recordGoals(S, a), false);
  assert.equal(S.final, undefined);

  setGoals(a);
  assert.equal(recordGoals(S, a), true);
  assert.equal(recordGoals(S, a), false, 'only the first time counts as reaching the goals');
  assert.equal(finalWinner(S, true), null, 'two players still have a turn to come');

  // Playing on never costs a player their place: spending below a goal keeps their best moment
  const best = totalScore(finalLeader(S).scores);
  a.cash = 0;
  recordGoals(S, a);
  assert.equal(totalScore(finalLeader(S).scores), best);

  // A bigger total that misses a goal is not eligible
  S.turn = 1;
  setGoals(b, { wealth: 100, happy: 100, degrees: 8 });
  b.job = null;
  assert.equal(recordGoals(S, b), false);
  assert.equal(finalLeader(S).idx, 0);

  // The last seat overtakes and wins on the spot
  S.turn = 2;
  assert.equal(finalWinner(S), null, 'the last player still has time to catch up');
  setGoals(c, { happy: 70 });
  recordGoals(S, c);
  assert.equal(finalWinner(S).idx, 2);
});

test('the final round goes to the leader when the last player falls short, and ties go to net worth, then first there', () => {
  const S = createGameState(seats(2), GOALS_DEFAULT);
  const [a, b] = S.players;
  setGoals(a);
  recordGoals(S, a);
  S.turn = 1;
  assert.equal(finalWinner(S), null);
  assert.equal(finalWinner(S, true).idx, 0);

  setGoals(b);
  recordGoals(S, b);
  assert.equal(finalLeader(S).idx, 0, 'a dead heat goes to whoever got there first');
  b.cash += 50;
  recordGoals(S, b);
  assert.equal(totalScore(S.final.reached[0].scores), totalScore(S.final.reached[1].scores));
  assert.equal(finalLeader(S).idx, 1, 'the higher net worth breaks the tie');
});

test('a solo player wins the moment they reach all four goals', () => {
  const S = createGameState(seats(1), GOALS_DEFAULT);
  setGoals(S.players[0]);
  recordGoals(S, S.players[0]);
  assert.equal(finalWinner(S).idx, 0);
});

test('no seat is favored among identical computer players', () => {
  const wins = [0, 0, 0, 0], games = 240;
  for (let g = 1; g <= games; g++) wins[playGame(g * 7919, 4).w.idx]++;
  for (const w of wins) assert.ok(w / games > 0.15 && w / games < 0.35, `wins by seat: ${wins}`);
});

test('saving and reloading after every action changes nothing, final round included', () => {
  let sawFinal = 0;
  const reload = S => {
    const back = validateSave(JSON.parse(JSON.stringify(S)));
    assert.deepEqual(back, JSON.parse(JSON.stringify(S)));
    if (S.final) sawFinal++;
    return back;
  };
  for (let g = 1; g <= 12; g++) {
    const plain = playGame(g * 104729, 4), reloaded = playGame(g * 104729, 4, reload);
    assert.equal(reloaded.w.idx, plain.w.idx);
    assert.equal(reloaded.S.week, plain.S.week);
  }
  assert.ok(sawFinal > 0, 'some reloads should land in a final round');
});

test('validateSave loads saves without a final round and drops a broken one', () => {
  const S = createGameState(seats(2), GOALS_DEFAULT);
  assert.equal('final' in validateSave(S), false);
  for (const bad of [true, {}, { reached: [] }, { reached: [{ idx: 7 }, null, { idx: '0' }] }]) {
    assert.equal('final' in validateSave({ ...S, final: bad }), false);
  }
  const entry = { idx: 1, scores: { wealth: 999, happy: 60, edu: 'x' }, worth: 4000 };
  assert.deepEqual(validateSave({ ...S, final: { reached: [entry, entry] } }).final, {
    reached: [{ idx: 1, scores: { wealth: 100, happy: 60, edu: 0, career: 0 }, worth: 4000 }],
  });
});
