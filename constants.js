/* Pure game constants, lookup tables, and formatting/math helpers shared across
   index.html, shop-scenes.js, sim.js, and headless Node tests. */

export const VERSION = '0.5.1'; // bump on every release, see README
export const WEEK = 60;
export const SHIFT = 6;
export const SAVE_KEY = 'hustle-heights-save-v1';
export const COLORS = ['#ff5b3a', '#2f7de1', '#f2b705', '#13a39a'];

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const LOCS = [
  { id: 'brick', name: 'Brickside Apartments', color: '#b5523b', desc: 'Cheap walk-up flats. Thin walls, thinner locks.' },
  { id: 'grocer', name: 'Corner Grocer', color: '#3f9b4f', desc: 'Groceries by the week. A fridge lets you stock up.' },
  { id: 'diner', name: 'Sizzle Shack', color: '#e8452c', desc: 'Hot food, fast. Everybody has to eat once a week.' },
  { id: 'cinema', name: 'Starlight Cinema', color: '#7a4fc9', desc: 'Films and live shows. The fun fades if you overdo it in one week.' },
  { id: 'tower', name: 'Meridian Tower', color: '#3c7fd1', desc: 'Corporate offices. Big salaries for the right degrees.' },
  { id: 'bank', name: 'Granite Trust Bank', color: '#8d97a3', desc: 'Savings earn interest. The City Index fund rises and falls.' },
  { id: 'realty', name: 'Keystone Realty', color: '#11a39a', desc: 'Pay rent and sign leases. Rent comes due every four weeks.' },
  { id: 'parkview', name: 'Parkview Towers', color: '#c9a46a', desc: 'Doorman, balconies, quiet halls. No break-ins, happier weeks.' },
  { id: 'voltage', name: 'Voltage Electronics', color: '#e0a800', desc: 'Appliances that make life easier, brand new.' },
  { id: 'threads', name: 'Threadline Outfitters', color: '#e06a9a', desc: 'Clothes for every kind of job. They wear out week by week.' },
  { id: 'college', name: 'Northgate College', color: '#c48a3f', desc: 'Enroll in a program, then attend classes until you graduate.' },
  { id: 'iron', name: 'Ironworks Plant', color: '#6f7882', desc: 'Steady industrial work. Trade skills pay off here.' },
  { id: 'pawn', name: 'Second Chance Pawn', color: '#8a8240', desc: 'Sell what you own, buy used gear, scratch a ticket.' },
  { id: 'park', name: 'Willow Park', color: '#3f9b4f', desc: 'Free fresh air, a duck pond and a bench with your name on it.' },
];

export const LI = {};
LOCS.forEach((l, i) => {
  l.node = i;
  LI[l.id] = l;
});

export const NODES = [
  [-20, -12], [-10, -12], [0, -12], [10, -12], [20, -12],
  [20, -4], [20, 4], [20, 12],
  [10, 12], [0, 12], [-10, 12], [-20, 12],
  [-20, 4], [-20, -4],
];
export const NODE_S = [0, 10, 20, 30, 40, 48, 56, 64, 74, 84, 94, 104, 112, 120];
export const PER = 128;
export const N = 14;

export function steps(a, b) {
  const d = Math.abs(a - b);
  return Math.min(d, N - d);
}

export const HOMES = {
  brick: { rent: 300, name: 'Brickside Apartments' },
  parkview: { rent: 750, name: 'Parkview Towers' },
};

export const JOBS = [
  { id: 'dish', loc: 'diner', title: 'Dishwasher', lvl: 1, wage: 6, cl: 1, exp: 0, deg: [] },
  { id: 'cook', loc: 'diner', title: 'Line Cook', lvl: 2, wage: 8, cl: 1, exp: 8, deg: [] },
  { id: 'dinermgr', loc: 'diner', title: 'Shift Manager', lvl: 4, wage: 13, cl: 2, exp: 24, deg: ['gen'] },
  { id: 'stock', loc: 'grocer', title: 'Stock Clerk', lvl: 1, wage: 6, cl: 1, exp: 0, deg: [] },
  { id: 'cashier', loc: 'grocer', title: 'Cashier', lvl: 2, wage: 8, cl: 1, exp: 6, deg: [] },
  { id: 'grocmgr', loc: 'grocer', title: 'Store Manager', lvl: 4, wage: 14, cl: 2, exp: 20, deg: ['biz'] },
  { id: 'usher', loc: 'cinema', title: 'Usher', lvl: 1, wage: 7, cl: 1, exp: 0, deg: [] },
  { id: 'projector', loc: 'cinema', title: 'Projectionist', lvl: 3, wage: 11, cl: 1, exp: 10, deg: ['trade'] },
  { id: 'mail', loc: 'tower', title: 'Mailroom Clerk', lvl: 2, wage: 9, cl: 2, exp: 4, deg: [] },
  { id: 'coder', loc: 'tower', title: 'Software Developer', lvl: 6, wage: 24, cl: 2, exp: 30, deg: ['cs'] },
  { id: 'analyst', loc: 'tower', title: 'Financial Analyst', lvl: 6, wage: 25, cl: 2, exp: 30, deg: ['acct'] },
  { id: 'vp', loc: 'tower', title: 'Vice President', lvl: 8, wage: 42, cl: 3, exp: 70, deg: ['mgmt', 'acct'] },
  { id: 'teller', loc: 'bank', title: 'Bank Teller', lvl: 3, wage: 11, cl: 2, exp: 6, deg: ['gen'] },
  { id: 'loan', loc: 'bank', title: 'Loan Officer', lvl: 5, wage: 19, cl: 2, exp: 24, deg: ['biz'] },
  { id: 'director', loc: 'bank', title: 'Branch Director', lvl: 7, wage: 30, cl: 3, exp: 50, deg: ['acct', 'mgmt'] },
  { id: 'agent', loc: 'realty', title: 'Leasing Agent', lvl: 3, wage: 12, cl: 2, exp: 10, deg: ['gen'] },
  { id: 'floor', loc: 'voltage', title: 'Floor Clerk', lvl: 2, wage: 9, cl: 1, exp: 4, deg: [] },
  { id: 'tech', loc: 'voltage', title: 'Repair Technician', lvl: 4, wage: 15, cl: 1, exp: 16, deg: ['trade'] },
  { id: 'sales', loc: 'threads', title: 'Sales Associate', lvl: 2, wage: 8, cl: 2, exp: 0, deg: [] },
  { id: 'buyer', loc: 'threads', title: 'Fashion Buyer', lvl: 5, wage: 18, cl: 3, exp: 24, deg: ['biz'] },
  { id: 'janitor', loc: 'college', title: 'Custodian', lvl: 1, wage: 7, cl: 1, exp: 0, deg: [] },
  { id: 'ta', loc: 'college', title: 'Teaching Assistant', lvl: 5, wage: 17, cl: 2, exp: 12, deg: ['cs'] },
  { id: 'prof', loc: 'college', title: 'Professor', lvl: 7, wage: 32, cl: 3, exp: 40, deg: ['research'] },
  { id: 'laborer', loc: 'iron', title: 'Laborer', lvl: 1, wage: 8, cl: 1, exp: 0, deg: [] },
  { id: 'machinist', loc: 'iron', title: 'Machinist', lvl: 3, wage: 12, cl: 1, exp: 10, deg: ['trade'] },
  { id: 'foreman', loc: 'iron', title: 'Foreman', lvl: 5, wage: 19, cl: 1, exp: 30, deg: ['trade', 'mgmt'] },
  { id: 'engineer', loc: 'iron', title: 'Plant Engineer', lvl: 7, wage: 29, cl: 2, exp: 40, deg: ['eng'] },
  { id: 'pawnclerk', loc: 'pawn', title: 'Counter Clerk', lvl: 1, wage: 6, cl: 1, exp: 0, deg: [] },
];
export const JB = {};
JOBS.forEach(j => { JB[j.id] = j; });

export const DEGREES = [
  { id: 'gen', name: 'General Studies', cost: 250, ses: 4, pre: [] },
  { id: 'trade', name: 'Trade Skills', cost: 300, ses: 5, pre: ['gen'] },
  { id: 'biz', name: 'Business Admin', cost: 400, ses: 5, pre: ['gen'] },
  { id: 'cs', name: 'Computer Science', cost: 500, ses: 6, pre: ['gen'] },
  { id: 'acct', name: 'Accounting', cost: 500, ses: 6, pre: ['biz'] },
  { id: 'mgmt', name: 'Management', cost: 600, ses: 6, pre: ['biz'] },
  { id: 'eng', name: 'Engineering', cost: 700, ses: 7, pre: ['trade', 'cs'] },
  { id: 'research', name: 'Graduate Research', cost: 900, ses: 8, pre: ['cs', 'acct'] },
];
export const DG = {};
DEGREES.forEach(d => { DG[d.id] = d; });

export const ITEMS = {
  tv: { name: 'Widescreen TV', price: 450, joy: 4, note: '+1 happiness every week, better nights in' },
  pc: { name: 'Home Computer', price: 900, joy: 3, note: 'Study online at home once a week' },
  fridge: { name: 'Refrigerator', price: 550, joy: 2, note: 'Store up to 4 weeks of groceries' },
  scooter: { name: 'Motor Scooter', price: 1400, joy: 5, note: 'Travel costs 1 hour per block instead of 2' },
};

export const CLOTHES = {
  1: { name: 'Casual wear', price: 60, weeks: 8, joy: 1 },
  2: { name: 'Business suit', price: 200, weeks: 10, joy: 2 },
  3: { name: 'Formal attire', price: 450, weeks: 12, joy: 3 },
};
export const CL = ['no', 'casual', 'business', 'formal'];

export const GOALS = [
  ['wealth', 'Wealth', '#2f9e5b'],
  ['happy', 'Happiness', '#ff5b3a'],
  ['edu', 'Education', '#2f7de1'],
  ['career', 'Career', '#e0a800'],
];

export const EVENTS = [
  { w: 3, t: 'Lazy weekend on the couch. Nothing much happened.' },
  { w: 2, t: 'Picnic by the river with friends.', joy: 3, cash: -10, min: 10 },
  { w: 2, t: 'Found a crumpled $20 bill in an old jacket.', cash: 20 },
  { w: 1, t: 'Caught a nasty cold and spent Monday in bed.', hours: -6, joy: -1 },
  { w: 2, t: 'Joined a weekend bowling league.', cash: -25, joy: 4, min: 60 },
  { w: 1, t: 'Your cousin borrowed $50. You will not see it again.', cash: -50, min: 120 },
  { w: 2, t: 'Binge-watched a whole series on your TV.', joy: 3, need: 'tv' },
  { w: 1, t: 'Volunteered at the community kitchen.', joy: 4 },
  { w: 1, t: 'Splurged at the street fair.', cash: -60, joy: 5, min: 150 },
  { w: 1, t: 'Got a parking ticket for your scooter.', cash: -35, need: 'scooter', min: 35 },
  { w: 1, t: 'Helped a neighbor move. They paid in pizza and cash.', cash: 30, joy: 1 },
  { w: 1, t: 'Overslept on Monday and lost the morning.', hours: -4 },
  { w: 1, t: 'Ran a charity 5K. Sore legs, great mood.', joy: 3, cash: -15, min: 40 },
  { w: 1, t: 'Your landlord fixed the leaky faucet, finally.', joy: 2, home: 'brick' },
  { w: 1, t: 'Rooftop party at Parkview. The view was worth it.', joy: 4, home: 'parkview' },
];

/* ================= TOWN NEWS: the Heights Daily ================= */
// w: how often it runs (3 common, 2 uncommon, 1 rare). dur: weeks in effect, 0 = happens at once,
// -1 = for good, 'bill' = until the next rent bill. harsh: never the first headline, only from week 10.
export const NEWSCAT = {
  eco: ['Economy', '#2f9e5b'],
  home: ['Housing', '#11a39a'],
  work: ['Jobs', '#3c7fd1'],
  school: ['Education', '#c48a3f'],
  life: ['Life', '#d0508a'],
};

export const STORIES = [
  { id: 'prices', cat: 'eco', w: 3, dur: 4, tone: 'bad', h: 'Prices climb across town', t: 'Shops blame "the economy." The economy declined to comment.', fx: [['+10%', 'Everything in shops costs 10% more', 'bad'], ['=', 'Wages and rent stay the same', '']], s: 'Shop prices +10%' },
  { id: 'wages', cat: 'eco', w: 3, dur: 4, tone: 'good', h: 'Paychecks get a boost', t: 'Employers raise pay 8%, then spend a week telling everyone how generous that was.', fx: [['+8%', 'Every job pays 8% more', 'good']], s: 'Wages +8%' },
  { id: 'crash', cat: 'eco', w: 2, dur: 0, harsh: 1, tone: 'bad', h: 'City Index tumbles', t: 'Analysts call it a "healthy correction." Their portfolios call it something else.', fx: [['-25%', 'City Index shares lose a quarter of their value, right now', 'bad'], ['=', 'Money in the bank is safe', '']], s: 'Shares -25%' },
  { id: 'boom', cat: 'eco', w: 2, dur: 0, tone: 'good', h: 'City Index hits a record high', t: 'Everyone with shares is a genius this week. Please do not tell them otherwise.', fx: [['+20%', 'City Index shares jump 20%, right now', 'good']], s: 'Shares +20%' },
  { id: 'savings', cat: 'eco', w: 2, dur: 4, tone: 'good', h: 'Granite Trust doubles its savings rate', t: 'Mr. Pell calls the move "frankly reckless." The new rate is 0.6%.', fx: [['x2', 'Savings earn 0.6% a week instead of 0.3%', 'good']], s: 'Savings interest x2' },
  { id: 'clearance', cat: 'eco', w: 2, dur: 1, tone: 'good', h: 'Clearance sale at Voltage', t: 'Everything must go. Some of it may even work.', fx: [['-30%', 'New appliances at Voltage cost 30% less', 'good']], s: 'Voltage appliances -30%' },
  { id: 'rentfreeze', cat: 'home', w: 2, dur: 'bill', tone: 'good', h: 'Keystone freezes rent', t: 'A landlord did something nice. Experts are baffled and checking for a catch.', fx: [['-25%', 'Your next rent bill is 25% smaller', 'good']], s: 'Next rent bill -25%' },
  { id: 'brickrent', cat: 'home', w: 1, dur: 8, harsh: 1, tone: 'bad', h: 'Rents jump at Brickside', t: 'Management cites "improvements." Residents cite the same leaky faucet.', fx: [['+20%', 'Brickside rent goes up 20%', 'bad'], ['=', 'Parkview Towers rent stays the same', '']], s: 'Brickside rent +20%' },
  { id: 'breakins', cat: 'home', w: 2, dur: 3, tone: 'bad', h: 'Break-ins on the rise at Brickside', t: 'Police advise residents to own less stuff, or to discover the bank.', fx: [['x3', 'Break-ins at Brickside are three times as likely', 'bad'], ['=', 'Money in the bank is safe', '']], s: 'Brickside break-ins x3' },
  { id: 'spree', cat: 'work', w: 2, dur: 3, tone: 'good', h: 'Meridian Tower on a hiring spree', t: 'They need bodies in chairs. Lukewarm bodies will do.', fx: [['-25%', 'Tower jobs need 25% less experience', 'good'], ['+10%', 'Tower jobs pay 10% more', 'good']], s: 'Tower jobs easier, +10% pay' },
  { id: 'strike', cat: 'work', w: 2, dur: 1, tone: 'bad', h: 'Ironworks crew walks out', t: 'Workers demand fair pay and a chair that is not a bucket.', fx: [['X', 'No shifts and no hiring at Ironworks', 'bad']], s: 'Ironworks closed' },
  { id: 'freeze', cat: 'work', w: 1, dur: 1, harsh: 1, tone: 'bad', h: 'Hiring freeze hits the Heights', t: 'Every boss in town had the same idea at once, and the idea was "no."', fx: [['X', 'Nobody can take a new job', 'bad'], ['x2', 'Layoffs are twice as likely', 'bad']], s: 'No hiring, layoffs x2' },
  { id: 'minwage', cat: 'work', w: 1, dur: -1, tone: 'good', h: 'Minimum wage goes up', t: 'The council votes yes after only eleven hours of speeches.', fx: [['+$1', 'Level 1 and 2 jobs pay $1 more an hour, for good', 'good']], s: 'Level 1-2 jobs +$1/h' },
  { id: 'grants', cat: 'school', w: 2, dur: 2, tone: 'good', h: 'Northgate offers tuition grants', t: 'Half-price learning. The parking permit is still full price.', fx: [['-50%', 'Enrolling at Northgate costs half', 'good']], s: 'Tuition -50%' },
  { id: 'cram', cat: 'school', w: 1, dur: 1, tone: 'good', h: 'Cram week at Northgate', t: 'Professors double up the syllabus. Sleep is optional. So is joy.', fx: [['x2', 'Each class counts as two sessions', 'good']], s: 'Classes count double' },
  { id: 'heat', cat: 'life', w: 2, dur: 1, tone: 'bad', h: 'Heat wave rolls in', t: "Sizzle Shack's fryers are now cooler than the sidewalk.", fx: [['-4h', 'Everyone starts the week with 4 fewer hours', 'bad'], ['+20%', 'Sizzle Shack meals cost 20% more', 'bad']], s: '-4 hours, meals +20%' },
  { id: 'flu', cat: 'life', w: 2, dur: 1, tone: 'bad', h: 'Flu going around town', t: 'Doctors recommend rest, fluids and blaming your coworkers.', fx: [['-6h', 'Everyone loses 6 hours this week', 'bad'], ['OK', 'Unless you ate at Sizzle Shack last week', 'good']], s: '-6 hours unless you ate out' },
  { id: 'festival', cat: 'life', w: 2, dur: 1, tone: 'good', h: 'Film festival at Starlight', t: 'Subtitles, berets and half-price tickets. Nod as if you get it.', fx: [['-50%', 'Films and shows at Starlight cost half', 'good'], ['+2', 'Each one gives 2 extra happiness', 'good']], s: 'Starlight -50%, +2 fun' },
  { id: 'fair', cat: 'life', w: 2, dur: 1, tone: 'good', h: 'Spring fair in Willow Park', t: 'Funnel cakes, a petting zoo and one visibly exhausted clown.', fx: [['+3', 'Each park visit gives 3 extra happiness', 'good']], s: 'Park visits +3 happiness' },
  { id: 'craze', cat: 'life', w: 1, dur: 4, tone: 'mixed', h: 'Style craze sweeps the Heights', t: 'Everyone is wearing the thing. Next week it will be a different thing.', fx: [['-20%', 'Threadline clothes cost 20% less', 'good'], ['x2', 'All clothes wear out twice as fast', 'bad']], s: 'Clothes -20%, wear x2' },
];
export const SB = {};
STORIES.forEach(s => { SB[s.id] = s; });

export const BAILOUT = [
  n => `Aunt Marjorie wired you ${n} "for clothes, not scratch cards." She will bring it up at every holiday for the rest of your life.`,
  n => `Aunt Marjorie wired another ${n}. The memo line just says "Again?"`,
  n => `Aunt Marjorie wired ${n} and copied the entire family on the receipt.`,
  n => `Aunt Marjorie wired ${n}, plus a printout titled "Budgeting for Beginners." It's laminated.`,
];
