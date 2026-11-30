/* Circle module C - OWNER: Engineer C.
   Company Pages + page admin (CO1, CO2), Groups (G1), Events (E1), Newsletters + articles (NL1),
   Learning (L1), Creator analytics (AN1 / P4). Provides C.companyCard(company). */
(function(){
'use strict';
const { html, icon } = C;
const D = 864e5, H = 36e5;
const ME = () => C.db.meta.meId;

/* ======================================================================
   Helpers
   ====================================================================== */
const prng = (seed) => { let s = (C.hash(String(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const istDay = new Intl.DateTimeFormat('en-IN', { timeZone:'Asia/Kolkata', weekday:'short', day:'numeric', month:'short', year:'numeric' });
const istTime = new Intl.DateTimeFormat('en-IN', { timeZone:'Asia/Kolkata', hour:'numeric', minute:'2-digit' });
const istMon = new Intl.DateTimeFormat('en-IN', { timeZone:'Asia/Kolkata', month:'short' });
const istDom = new Intl.DateTimeFormat('en-IN', { timeZone:'Asia/Kolkata', day:'numeric' });
const istISO = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit' });
const dayLbl = new Intl.DateTimeFormat('en-IN', { day:'numeric', month:'short' });
const monLbl = new Intl.DateTimeFormat('en-IN', { month:'short', year:'2-digit' });
const fmtIST = t => istDay.format(t) + ', ' + istTime.format(t) + ' IST';
const fmtISTRange = (t, mins) => istDay.format(t) + ', ' + istTime.format(t) + ' to ' + istTime.format(t + mins * 60e3) + ' IST';
const dur = s => { const m = Math.round(s / 60); return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : ''); };
const clock = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const actor = id => (id && String(id).startsWith('company:')) ? C.company(id.slice(8)) : C.user(id);
const actorHref = id => (id && String(id).startsWith('company:')) ? '#/company/' + id.slice(8) : '#/in/' + id;
const sub = (a) => a ? (a.kind === 'company' ? a.industry + ' · ' + C.fmt.compact(a.followers) + ' followers' : (a.headline || '')) : '';
const pressed = b => String(!!b);
const cur = b => b ? C.raw('aria-current="page"') : '';
const sel = b => b ? C.raw('selected') : '';
const chk = b => b ? C.raw('checked') : '';

const head = (title, eyebrow, actions) => html`<div class="page-head"><div class="stack s4">${eyebrow ? html`<div class="eyebrow">${eyebrow}</div>` : ''}<h1>${title}</h1></div>${actions ? html`<div class="row wrap c-head-acts">${actions}</div>` : ''}</div>`;
const tabs = (base, items, current) => html`<nav class="tabs c-tabs" aria-label="Sections">${items.map(([k, l, n]) => html`<a href="${base}${k ? (base.includes('?') ? '&' : '?') + 'tab=' + k : ''}" ${cur(k === current)}>${l}${n ? html` <span class="c-tabn num">${n}</span>` : ''}</a>`)}</nav>`;
const thumb = (color, ic, cls = '') => html`<span class="c-thumb ${cls}" style="--c:${color}" aria-hidden="true">${icon(ic, 26)}</span>`;
const people = (ids, n = 3, size = 24) => html`<span class="c-faces">${ids.slice(0, n).map(id => C.avatar(C.user(id), size, { ring:false }))}</span>`;
const nameLink = (id) => { const a = actor(id); return a ? html`<a href="${actorHref(id)}">${a.name}</a>` : ''; };
const lastN = (n, step = D) => Array.from({ length:n }, (_, i) => Date.now() - (n - 1 - i) * step);
const series = (key, n, base, amp, trend = 0) => { const r = prng(key); return Array.from({ length:n }, (_, i) => Math.max(0, Math.round(base * (1 + trend * i / n) + (r() - .5) * 2 * amp + Math.sin(i / 2.3) * amp * .5))); };
const sum = a => a.reduce((x, y) => x + y, 0);
const deltaPct = (a, b) => b ? Math.round((a - b) / b * 1000) / 10 : 0;
const myConns = () => C.connsOf(ME()).map(C.user).filter(Boolean);

/* table + chart box with "View as Table" toggle */
const tableMode = new Set();
const tbl = (cols, rows, caption) => html`<div class="table-wrap"><table class="tbl">${caption ? html`<caption class="sr">${caption}</caption>` : ''}<thead><tr>${cols.map((c, i) => html`<th scope="col" class="${i ? 'n' : ''}">${c}</th>`)}</tr></thead><tbody>${rows.map(r => html`<tr>${r.map((v, i) => i ? html`<td class="n num">${v}</td>` : html`<td>${v}</td>`)}</tr>`)}</tbody></table></div>`;
const legend = (items) => html`<div class="row wrap c-legend tiny muted">${items.map(([l, dashed, color]) => html`<span class="row"><span class="c-sw ${dashed ? 'dash' : ''}" style="--c:${color || 'var(--accent)'}"></span>${l}</span>`)}</div>`;
const chartBox = (key, title, subtitle, chart, cols, rows, extra) => html`<section class="card pad c-chart" aria-label="${title}">
  <div class="row between top wrap"><div class="stack s4"><h2 class="c-h2">${title}</h2>${subtitle ? html`<div class="small muted">${subtitle}</div>` : ''}</div>
  <button class="btn sm" data-act="c.chart.table" data-k="${key}" aria-pressed="${pressed(tableMode.has(key))}">${tableMode.has(key) ? 'View as Chart' : 'View as Table'}</button></div>
  <div class="c-chart-bd">${tableMode.has(key) ? tbl(cols, rows, title) : html`${chart}${extra || ''}`}</div></section>`;
C.act('c.chart.table', el => { const k = el.dataset.k; tableMode.has(k) ? tableMode.delete(k) : tableMode.add(k); C.rerender(); });
const lineBox = (key, title, subtitle, labels, cur, prev, unit = 'Value') => {
  const s = [{ values:cur, color:'var(--accent)' }]; if (prev) s.push({ values:prev, color:'var(--accent)', dashed:true });
  const cols = ['Date', unit + (prev ? ' (current)' : '')].concat(prev ? [unit + ' (previous)'] : []);
  const rows = labels.map((l, i) => [l, C.fmt.num(cur[i])].concat(prev ? [C.fmt.num(prev[i])] : []));
  return chartBox(key, title, subtitle, C.ui.lineChart(s, labels, { label: title + ' line chart' }), cols, rows, prev ? legend([['Current period', false], ['Previous period', true]]) : '');
};
const barBox = (key, title, rows, fmt = C.fmt.num, colName = 'Share') => chartBox(key, title, '', C.ui.barList(rows, { fmt }), ['Category', colName], rows.map(([l, v]) => [l, fmt(v)]));

/* fallbacks for other engineers' contracts */
const miniPost = p => {
  const a = actor(p.author); const liked = p.reactions && p.reactions[ME()];
  const n = Object.keys(p.reactions || {}).length + (p.reactCountExtra || 0);
  const nc = C.where('comments', c => c.post === p.id).length;
  return html`<article class="card pad c-post"><div class="row top">${C.avatar(a, 44)}<div class="grow"><h3 class="c-name"><a href="${actorHref(p.author)}">${a ? a.name : 'Member'}</a></h3><div class="tiny muted ellipsis">${sub(a)}</div><div class="tiny muted">${C.fmt.ago(p.createdAt)}</div></div></div>
    <p class="c-ptext">${p.text}</p><div class="row between tiny muted c-pmeta"><span class="num">${C.fmt.plural(n, 'reaction')}</span><span class="num">${C.fmt.plural(nc, 'comment')}</span></div>
    <div class="c-pacts row"><button class="btn plain sm" data-act="c.post.like" data-id="${p.id}" aria-pressed="${pressed(liked)}">${icon('thumb', 18)}${liked ? 'Liked' : 'Like'}</button><a class="btn plain sm" href="#/post/${p.id}">${icon('comment', 18)}Comment</a></div></article>`;
};
const postCard = p => (C.feed && C.feed.postCard) ? C.feed.postCard(p) : miniPost(p);
C.act('c.post.like', el => { const p = C.get('posts', el.dataset.id); if (!p) return; p.reactions = p.reactions || {}; if (p.reactions[ME()]) delete p.reactions[ME()]; else p.reactions[ME()] = 'like'; C.save(); C.rerender(); });
const personTile = u => (C.profileCard) ? C.profileCard(u) : html`<div class="card pad c-person stack s8">${C.avatar(u, 64)}<h3 class="c-name"><a href="#/in/${u.id}">${u.name}</a></h3><div class="small muted clamp2">${u.headline}</div><div class="tiny muted">${C.degreeLabel(u.id)}</div></div>`;
const jobRow = j => (C.jobs && C.jobs.card) ? C.jobs.card(j) : html`<li class="c-jobrow">${C.avatar(C.company(j.company), 44)}<div class="grow"><h3 class="c-name"><a href="#/jobs/view/${j.id}">${j.title}</a></h3><div class="small muted">${C.company(j.company)?.name} · ${j.location} (${j.workplace})</div><div class="tiny muted">${C.fmt.ago(j.postedAt)} ago · ${C.fmt.plural(j.applicants, 'applicant')}${j.easyApply ? ' · Easy Apply' : ''}</div></div></li>`;

/* simple composer fallback (used for groups always, for pages when A's composer is absent) */
const composer = (opts) => {
  const asCo = opts.asCompany && C.company(opts.asCompany); const g = opts.group && C.get('groups', opts.group);
  const who = asCo || C.me();
  C.dialog({ title: asCo ? 'Post as ' + asCo.name : g ? 'Post in ' + g.name : 'Start a post',
    body: html`<form id="c-comp" class="stack"><div class="row">${C.avatar(who, 40)}<div><div class="strong">${who.name}</div><div class="tiny muted">${g ? 'Visible to group members' : 'Anyone'}</div></div></div>
      <label class="sr" for="c-comp-t">Post text</label><textarea id="c-comp-t" class="textarea c-comp-ta" name="text" required autofocus placeholder="What do you want to talk about?"></textarea>
      ${g && g.postApproval && !g.admins.includes(ME()) ? html`<p class="small muted row">${icon('info', 16)}Admins review posts in this group before they appear.</p>` : ''}</form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" type="submit" form="c-comp">Post</button>`,
    onMount: (root, close) => {
      C.qs('form', root).addEventListener('submit', ev => { ev.preventDefault(); const text = new FormData(ev.target).get('text').trim(); if (!text) return;
        if (g && g.postApproval && !g.admins.includes(ME())) { C.insert('groupQueue', { group:g.id, author:ME(), text }); close(); C.toast('Post sent to admins for approval'); C.rerender(); return; }
        const p = C.insert('posts', { author: asCo ? 'company:' + asCo.id : ME(), text, kind:'text', audience: g ? 'group' : 'anyone', group: g ? g.id : undefined, reactions:{}, reposts:0, impressions:0, hashtags:[] });
        if (asCo) C.audit('page.post', asCo.id + ': Posted an update as the page');
        close(); C.toast('Post published', () => C.remove('posts', p.id)); C.rerender(); });
    } });
};
const pageComposer = (cid) => (C.feed && C.feed.composer) ? C.feed.composer({ asCompany: cid }) : composer({ asCompany: cid });

/* ======================================================================
   Seed
   ====================================================================== */
C.seedExtra.push((db, rnd, h) => {
  const { pick, pickN, now, users, companies } = h;
  const others = users.filter(u => u.id !== 'me').map(u => u.id);
  const sizeNum = { '51-200':140, '201-500':360, '501-1,000':780, '1,001-5,000':2900, '5,001-10,000':7400, '10,001+':16800 };
  companies.forEach(c => {
    c.employees = sizeNum[c.size] || 60; c.pageType = 'Company'; c.verified = rnd() < .7;
    c.locations = [c.hq].concat(pickN(['Bengaluru, Karnataka','Mumbai, Maharashtra','Pune, Maharashtra','Hyderabad, Telangana','Singapore','London, United Kingdom'].filter(x => x !== c.hq), 2));
    c.values = pickN([['Customer obsession','We start with the person on the other side of the screen and work backwards.'],['Ownership','Everyone owns outcomes, not tasks. We fix what we find.'],['Craft','Details compound. We sweat the last 5% because users feel it.'],['Candour','We say the hard thing kindly and early.'],['Learning','Every team gets a learning budget and Friday afternoons for growth.'],['Inclusion','Teams that look like India build better products for India.']], 4);
    c.benefits = pickN(['Hybrid work, 3 days in office','Health cover for parents','26 weeks parental leave','Learning budget of 50,000 per year','ESOPs for every employee','Annual offsite','Wellness days every quarter'], 4);
  });
  const coVoice = {
    northwind:['Northwind Deploy Previews are now on for every plan. Every pull request gets a live URL in under a minute. #developerexperience','We are hiring across platform, payments and design in Bengaluru. Explore open roles on our page.'],
    kestrel:['Kestrel Pay now supports UPI Autopay mandates for subscriptions, with retries built in. #payments','Our 2026 payments report is out: failure rates fell 18% year on year across 4,000 merchants.'],
    vista:['New on Vista Learning: 40 short courses on AI for product teams, each under an hour. #learning','Thank you to the 12,000 learners who took part in our Learning at Work survey. Findings drop next month.'],
  };
  const coIdx = {};
  db.posts.forEach(p => { if (String(p.author).startsWith('company:')) { const id = p.author.slice(8); const list = coVoice[id] || [companies.find(c => c.id === id)?.name + ' shares an update: ' + (companies.find(c => c.id === id)?.tagline || '')];
    coIdx[id] = (coIdx[id] || 0); p.text = list[coIdx[id]++ % list.length]; p.kind = 'text'; delete p.media; delete p.article; delete p.poll; delete p.celebrate; } });
  if (!db.posts.some(p => p.author === 'company:northwind' && p.text === coVoice.northwind[1])) db.posts.push({ id:'p_nw2', author:'company:northwind', text: coVoice.northwind[1], kind:'text', createdAt: now - 3 * D, audience:'anyone', reactions:{}, reactCountExtra: 214, reposts: 12, impressions: 18400, hashtags:['hiring'] });
  db.pageAdmins = [
    { id:'pa1', company:'northwind', user:'me', role:'Super admin', addedAt: now - 400 * D },
    { id:'pa2', company:'northwind', user:'u0', role:'Content admin', addedAt: now - 200 * D },
    { id:'pa3', company:'northwind', user:'u12', role:'Analyst', addedAt: now - 90 * D },
    { id:'pa4', company:'vista', user:'me', role:'Super admin', addedAt: now - 300 * D },
    { id:'pa5', company:'vista', user:'u8', role:'Content admin', addedAt: now - 120 * D },
  ];
  db.audit.push({ id:'au_c1', action:'page.admin.add', detail:'northwind: Added Varun Gupta as Analyst', actor:'me', at: now - 90 * D, createdAt: now - 90 * D },
    { id:'au_c2', action:'page.edit', detail:'northwind: Updated tagline and specialties', actor:'me', at: now - 20 * D, createdAt: now - 20 * D },
    { id:'au_c3', action:'page.admin.add', detail:'vista: Added Arjun Rao as Content admin', actor:'me', at: now - 120 * D, createdAt: now - 120 * D });
  db.pageInvites = [];

  /* groups */
  const G = [
    ['g1','Product Managers India','A community for product people building in India. Share frameworks, case studies, openings and lessons from the field.','public',false,['me','u0'],'#0A84FF','Product Management', 48210],
    ['g2','Bengaluru Tech Leaders','Private circle for engineering and product leaders in Bengaluru. Monthly roundtables, candid conversations, no recruiting spam.','private',true,['me'],'#5E5CE6','Technology', 3120],
    ['g3','Design Systems Guild','Designers and engineers who build and maintain design systems. Tokens, components, governance and tooling.','public',false,['u3'],'#BF5AF2','Design', 18450],
    ['g4','Fintech Builders Network','Founders, operators and investors building the future of finance in India. Members are verified before joining.','private',false,['u1'],'#30B0C7','Financial Services', 9870],
    ['g5','Women in Data Science','Support, mentorship and opportunities for women working in data science, analytics and machine learning.','public',false,['u5'],'#FF6482','Data', 27340],
    ['g6','Startup Founders Circle','Peer group for early-stage founders. Fundraising notes, hiring help and honest feedback on decks.','private',true,['u8'],'#FF9F0A','Startups', 5620],
    ['g7','Developer Experience Community','Everything about DX: onboarding, docs, SDKs, internal platforms and developer productivity metrics.','public',false,['u10'],'#34C759','Software', 12880],
    ['g8','HR and Talent Leaders','People leaders sharing playbooks on hiring, retention, performance and culture.','private',false,['u13'],'#AC8E68','Human Resources', 7430],
  ];
  const rules = [['Be kind and courteous','We are all here to learn. Healthy debate is welcome, personal attacks are not.'],['No promotions or spam','Self-promotion and irrelevant links will be removed.'],['Respect everyone\'s privacy','What is shared in the group stays in the group.'],['Stay on topic','Posts should be relevant to the group\'s focus.']];
  db.groups = G.map(([id, name, desc, visibility, postApproval, admins, color, industry, extra], i) => {
    const members = Array.from(new Set(admins.concat(pickN(others, 10 + Math.floor(rnd() * 10)))));
    if (['g1','g2','g3','g7'].includes(id) && !members.includes('me')) members.push('me');
    if (!['g1','g2','g3','g7'].includes(id)) { const k = members.indexOf('me'); if (k > -1) members.splice(k, 1); }
    return { id, kind:'group', name, desc, visibility, postApproval, admins, members, memberExtra: extra, color, industry, location: i % 3 ? 'India' : 'Bengaluru, Karnataka',
      rules: rules.slice(0, 3 + (i % 2)).map(([t, d]) => ({ t, d })), createdAt: now - (300 + i * 80) * D,
      pending: (id === 'g1' || id === 'g2') ? others.filter(u => !members.includes(u)).slice(i * 4, i * 4 + 3 + i).map((u, k) => ({ id: 'gr_' + id + k, user:u, at: now - (k + 1) * 7 * H, note: k % 2 ? '' : 'I lead a product team and would love to learn from this community.' })) : [] };
  });
  const gpText = [
    'What is the best way you have found to run quarterly planning without it eating three weeks? We are trying a two-day planning sprint next quarter.',
    'Sharing our PRD template that cut review cycles in half. Problem first, then evidence, then the bet, then what would make us stop.',
    'Anyone here moved from a services company to a product company? Would love to hear what surprised you most.',
    'Roundtable notes from last week: the biggest theme was hiring senior ICs who want to stay ICs. Full notes in the comments.',
    'We are open-sourcing our token pipeline next month. Looking for early reviewers from this group.',
    'How are you measuring developer onboarding? We track time to first merged PR and it has been a great north star.',
    'Monthly thread: what did you ship this month? Celebrate small wins too.',
  ];
  db.groups.forEach((g, gi) => { for (let k = 0; k < 3; k++) db.posts.push({ id:'gp_' + g.id + k, author: k === 0 ? g.admins[0] === 'me' ? g.members[2] : g.admins[0] : pick(g.members.filter(m => m !== 'me')), group:g.id, text: gpText[(gi + k * 3) % gpText.length], kind:'text', createdAt: now - (k * 30 + gi * 5 + 2) * H, audience:'group', reactions:{}, reactCountExtra: Math.floor(rnd() * 80), reposts:0, impressions: Math.floor(200 + rnd() * 4000), hashtags:[] }); });
  db.groupQueue = [
    { id:'gq1', group:'g2', author: db.groups[1].members[1], text:'Hosting a dinner for CTOs at Indiranagar next Thursday. 12 seats, DM me if you would like to come.', createdAt: now - 5 * H },
    { id:'gq2', group:'g2', author: db.groups[1].members[3], text:'Our team is hiring a Staff Engineer for our platform group. Happy to share details with anyone interested.', createdAt: now - 26 * H },
  ];

  /* events */
  const istAt = (days, hh, mm) => { const d = new Date(now + days * D); const ymd = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit' }).format(d); return Date.parse(ymd + 'T' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':00+05:30'); };
  const E = [
    ['e1','Product Leaders Summit 2026','in-person',6,10,0,480,'company:northwind','Northwind Labs Campus, Outer Ring Road','Bengaluru, Karnataka','#0A84FF','A full day of talks and workshops on product leadership, AI-native products and building for Bharat. Lunch and evening networking included.'],
    ['e2','Designing Trustworthy AI Features','online',3,18,30,60,'u3','','Online','#BF5AF2','A practical session on building AI features users trust: showing your work, designing undo and handling uncertainty in the interface.'],
    ['e3','Fintech Founders Breakfast','in-person',10,8,30,120,'company:kestrel','Kestrel Pay HQ, Lower Parel','Mumbai, Maharashtra','#30B0C7','Informal breakfast for fintech founders and operators. Limited to 40 seats, first come first served.'],
    ['e4','Data Science Career AMA','online',1,19,0,45,'u5','','Online','#FF6482','Ask anything about breaking into data science, switching teams and growing into senior roles.'],
    ['e5','Kubernetes Day Pune','in-person',17,9,30,420,'company:orbit','Orbit Cloud Office, Hinjewadi','Pune, Maharashtra','#5E5CE6','Hands-on labs and talks about running Kubernetes in production at Indian scale.'],
    ['e6','Learning at Work: Annual Report Launch','online',24,16,0,60,'company:vista','','Online','#FF6482','Vista Learning shares findings from 12,000 learners on how Indian professionals build skills at work.'],
    ['e7','Hiring Senior Engineers Roundtable','online',-6,17,0,60,'u13','','Online','#AC8E68','Talent leaders compare notes on sourcing, interviewing and closing senior engineering candidates.'],
    ['e8','Developer Experience Meetup','in-person',-21,18,0,150,'u10','WeWork Galaxy, Residency Road','Bengaluru, Karnataka','#34C759','Lightning talks on onboarding, docs and internal platforms followed by pizza.'],
    ['e9','Payments Product Teardown','online',8,20,0,60,'me','','Online','#FF9F0A','I walk through how three Indian payments apps design checkout, failure handling and refunds. Bring questions.'],
  ];
  db.events = E.map(([id, name, format, days, hh, mm, mins, organiser, venue, city, color, desc], i) => {
    const att = pickN(others, 8 + Math.floor(rnd() * 14));
    if (['e1','e4','e8','e9'].includes(id)) att.unshift('me');
    return { id, kind:'event', name, format, start: istAt(days, hh, mm), mins, organiser, venue, city, color, desc, link: format === 'online' ? 'https://live.circle.example/' + id : '',
      speakers: pickN(others, 1 + (i % 3)), attendees: Array.from(new Set(att)), attendeeExtra: Math.floor(rnd() * 900), invited: [], createdAt: now - (20 + i) * D };
  });

  /* newsletters + articles */
  db.newsletters = [
    { id:'nl1', name:'Shipping Notes', desc:'Field notes on product management, developer tools and building teams that ship with craft.', author:'me', cadence:'Biweekly', color:'#5E5CE6', subscribers:['u1','u2','u4','u6','u9'], subExtra: 1840, createdAt: now - 160 * D },
    { id:'nl2', name:'Northwind Engineering Weekly', desc:'How we build Northwind: architecture, incidents, tooling and the people behind it.', author:'company:northwind', cadence:'Weekly', color:'#0A84FF', subscribers:['me','u3','u7'], subExtra: 22410, createdAt: now - 400 * D },
    { id:'nl3', name:'Design, Plainly', desc:'Short essays on interface design, design systems and the craft of making things clear.', author:'u3', cadence:'Monthly', color:'#BF5AF2', subscribers:['me','u5'], subExtra: 9310, createdAt: now - 260 * D },
    { id:'nl4', name:'Learning at Work', desc:'Research and practical advice on building skills on the job, from the Vista Learning team.', author:'company:vista', cadence:'Monthly', color:'#FF6482', subscribers:['u8'], subExtra: 5120, createdAt: now - 220 * D },
    { id:'nl5', name:'The Payments Desk', desc:'What is changing in Indian payments and why it matters for product teams.', author:'u1', cadence:'Weekly', color:'#30B0C7', subscribers:['u2'], subExtra: 14200, createdAt: now - 180 * D },
  ];
  const A = [
    ['ar1','nl1','me','The invoice comes first','Why usage-based billing projects should start with the bill, not the meter.',6,[
      'When we set out to move every Northwind customer to usage-based billing, the first instinct was to start with metering. Count the events, store them reliably, then figure out pricing. It felt like the engineering-first, sensible order of things.',
      'It was the wrong order. Six weeks in, we had a beautiful metering pipeline and no agreement on what a customer would actually see at the end of the month. Finance wanted line items per project. Sales wanted a single number with a discount applied. Customers wanted to know, before the month ended, roughly what they would owe.',
      'So we stopped and drew the invoice. Literally: a sketch of the PDF a customer would receive, with every line, every subtotal and every tax. That sketch settled more arguments in an afternoon than a month of design reviews had.',
      'Working backwards from the invoice gave us three constraints we had missed. Every metered unit needed a human-readable name. Every price needed an effective date. And every estimate shown in the product needed to match the invoice to the rupee, or trust would erode fast.',
      'If you are about to start a billing project, my advice is simple: model the invoice first, then the product. The meter is an implementation detail.']],
    ['ar2','nl1','me','Ruthless onboarding','How we cut time to first deploy from two days to eleven minutes.',8,[
      'Two years ago, a new Northwind customer needed about two days to deploy their first service. Most of that time was spent waiting: for an account approval, for a CLI download, for a DNS record to propagate.',
      'We set a single goal for the onboarding squad: time to first deploy under fifteen minutes, measured at the median, for a new account on a fresh laptop.',
      'The biggest wins were deletions. We removed the manual account review for self-serve plans, replaced the CLI install with a browser-based first deploy, and pre-provisioned a subdomain so DNS was never on the critical path.',
      'The metric moved from two days to eleven minutes. Activation went up 41 percent. More importantly, the team now treats every new step in onboarding as a cost that has to justify itself.']],
    ['ar3','nl2','company:northwind','Inside our incident review process','Blameless reviews, written within 72 hours, read by everyone.',5,[
      'Every incident at Northwind ends with a written review within 72 hours. The review is blameless, short and public to the whole company.',
      'We use a fixed template: what happened, how we found out, what we did, what we learned and what we are changing. The last section is the only one with owners and dates.',
      'Reviews are read aloud at our weekly engineering meeting. Reading them together turns every incident into shared learning rather than one team\'s bad week.']],
    ['ar4','nl3','u3','Tokens are a contract','Design tokens work when both sides treat them as an API.',4,[
      'Design tokens fail when they are treated as a colour palette with fancier names. They succeed when design and engineering treat them as a contract.',
      'A contract has versioning, deprecation and a changelog. It has an owner. And it has tests: if a token is removed, the build should tell you before a user does.',
      'Start with semantic tokens that describe purpose, like label, fill and accent, rather than raw values. Your future dark mode will thank you.']],
    ['ar5','nl4','company:vista','How Indian professionals learn at work','Findings from 12,000 learners across 40 companies.',7,[
      'This year we surveyed 12,000 learners across 40 companies to understand how people actually build skills on the job.',
      'Three findings stood out. Short courses completed within a week are three times more likely to be applied at work. Learning with a peer doubles completion. And managers who ask about learning in one-on-ones see the biggest gains.',
      'The full report, with data by industry and city, is free for every Circle member.']],
    ['ar6','nl5','u1','UPI at 20 billion','What the next phase of UPI means for product teams.',6,[
      'UPI now processes more than 20 billion transactions a month. The next phase is less about volume and more about new rails: credit on UPI, recurring mandates and international acceptance.',
      'For product teams, the opportunity is in the edges: failed payment recovery, refunds that feel instant and receipts people can actually find.']],
  ];
  db.articles = A.map(([id, newsletter, author, title, subtitle, minutes, body], i) => ({ id, newsletter, author, title, subtitle, minutes, body, likes: pickN(others, 4 + i), likeExtra: Math.floor(rnd() * 600), createdAt: now - (i * 9 + 3) * D, status:'published' }));
  db.articleComments = db.articles.flatMap((a, i) => Array.from({ length: 1 + (i % 3) }, (_, k) => ({ id:'ac' + i + k, article:a.id, author: pick(others), text: pick(['This is exactly the lesson we learned the hard way.','Saving this for our next planning cycle.','Clear and practical, thank you for writing it.','Would love a follow-up on how you measured this.','Sharing with my team today.']), createdAt: a.createdAt + (k + 1) * 6 * H })));

  /* courses */
  const CR = [
    ['cr1','Product Strategy Fundamentals',['Product Strategy','Roadmapping'],'Beginner',['Why strategy matters','Finding your market','Making bets','Communicating strategy'],1.0,'#0A84FF','Shreya Kulkarni','Product leader and author'],
    ['cr2','SQL for Product Managers',['SQL','Data Analysis'],'Beginner',['Getting started','Selecting and filtering','Joins and aggregates','Answering product questions'],1.2,'#30B0C7','Rahul Menon','Analytics lead'],
    ['cr3','Running A/B Tests That Matter',['A/B Testing','Analytics'],'Intermediate',['Designing experiments','Sample size and power','Reading results'],0.7,'#34C759','Tanvi Bose','Head of Experimentation'],
    ['cr4','User Research Methods',['User Research'],'Beginner',['Planning research','Interviews','Usability testing','Synthesis'],0.9,'#FF9F0A','Meera Pillai','Principal UX Researcher'],
    ['cr5','System Design for Product Managers',['System Design'],'Intermediate',['Architecture basics','Scaling and reliability','APIs and data','Trade-offs'],1.6,'#5E5CE6','Karan Rao','Staff Engineer'],
    ['cr6','Leading Without Authority',['Leadership','Stakeholder Management'],'Intermediate',['Influence','Alignment','Difficult conversations'],0.6,'#AC8E68','Nisha Verma','Executive coach'],
    ['cr7','Prompt Engineering for Product Teams',['Prompt Engineering','Machine Learning'],'Intermediate',['How language models work','Writing prompts','Evaluating outputs','Shipping AI features'],0.8,'#BF5AF2','Dev Chawla','AI product lead'],
    ['cr8','React Essentials',['React','TypeScript'],'Beginner',['Components','State and effects','Data fetching','Testing'],2.4,'#64D2FF','Isha Joshi','Senior Frontend Engineer'],
    ['cr9','Kubernetes in Practice',['Kubernetes','AWS'],'Advanced',['Clusters and pods','Deployments','Networking','Observability','Operating at scale'],3.2,'#5E5CE6','Imran Khan','Platform architect'],
    ['cr10','Machine Learning in Production',['Machine Learning','Python'],'Advanced',['From notebook to service','Feature stores','Monitoring models','Retraining'],2.8,'#FF453A','Sara Fernandes','ML engineering manager'],
    ['cr11','Design Systems at Scale',['Design Systems','Figma'],'Intermediate',['Foundations and tokens','Components','Governance'],1.1,'#FF6482','Kabir Sethi','Design systems lead'],
    ['cr12','Negotiation for Everyone',['Negotiation','Communication'],'Beginner',['Preparing','At the table','Closing'],0.5,'#FF9F0A','Zoya Mirza','Negotiation trainer'],
    ['cr13','Go-to-Market Playbooks',['Go-to-Market','B2B Sales'],'Intermediate',['Positioning','Pricing and packaging','Launch'],1.3,'#30B0C7','Varun Bhatt','VP Marketing'],
    ['cr14','Public Speaking with Confidence',['Public Speaking','Communication'],'Beginner',['Finding your story','Structure','Delivery'],0.4,'#34C759','Tara Nair','Speaker coach'],
  ];
  const vt = ['Welcome','What you should know','Key ideas','A worked example','Common mistakes','Putting it into practice','Recap'];
  db.courses = CR.map(([id, title, skills, level, chs, scale, color, iname, ititle], ci) => { let vn = 0; return { id, kind:'course', title, skills, level, color,
    instructor:{ name:iname, title:ititle }, learners: Math.floor(4000 + rnd() * 160000), rating: (4.3 + rnd() * .6).toFixed(1), released: now - (40 + ci * 23) * D,
    desc: 'A practical course on ' + skills.join(' and ') + ', with examples from Indian product and engineering teams. By the end you will be able to apply ' + skills[0] + ' in your day-to-day work with confidence.',
    chapters: chs.map((t, k) => ({ id: id + 'c' + k, title: (k + 1) + '. ' + t, videos: Array.from({ length: 2 + ((ci + k) % 3) }, (_, v) => ({ id: id + 'c' + k + 'v' + v, title: k === 0 && v === 0 ? 'Welcome' : k === chs.length - 1 && v === 1 + ((ci + k) % 3) ? 'Recap' : vt[1 + (vn++ % (vt.length - 2))] + (vn > vt.length - 2 ? ', part ' + (1 + Math.floor((vn - 1) / (vt.length - 2))) : ''), dur: Math.round((150 + rnd() * 420) * scale * 1.6) })) })) }; });
  const vids = c => c.chapters.flatMap(ch => ch.videos.map(v => v.id));
  const crs = id => db.courses.find(c => c.id === id);
  db.learnProgress = [
    { id:'lp1', course:'cr2', done: vids(crs('cr2')).slice(0, 5), current: vids(crs('cr2'))[5], pos:{}, notes:[{ id:'nt1', video: vids(crs('cr2'))[2], t:94, text:'LEFT JOIN keeps rows with no match. Use it for funnel drop-offs.', at: now - 3 * D }], startedAt: now - 9 * D, lastAt: now - 1 * D },
    { id:'lp2', course:'cr7', done: vids(crs('cr7')).slice(0, 2), current: vids(crs('cr7'))[2], pos:{}, notes:[], startedAt: now - 4 * D, lastAt: now - 2 * D },
    { id:'lp3', course:'cr3', done: vids(crs('cr3')).slice(0, vids(crs('cr3')).length - 1), current: vids(crs('cr3')).slice(-1)[0], pos:{}, notes:[], startedAt: now - 14 * D, lastAt: now - 5 * D },
  ];
  db.learningPaths = [
    { id:'lpa1', title:'Become a Product Leader', desc:'Move from shipping features to setting direction for a product area.', courses:['cr1','cr6','cr3','cr13'], color:'#0A84FF' },
    { id:'lpa2', title:'Data Fluency for Product Managers', desc:'Answer your own questions with data and run experiments with confidence.', courses:['cr2','cr3','cr10'], color:'#30B0C7' },
    { id:'lpa3', title:'Frontend Engineering', desc:'Build modern interfaces with React and design systems.', courses:['cr8','cr11','cr5'], color:'#64D2FF' },
    { id:'lpa4', title:'AI for Product Teams', desc:'Understand, design and ship AI features responsibly.', courses:['cr7','cr10','cr1'], color:'#BF5AF2' },
  ];
});

/* ======================================================================
   Contracts + launcher
   ====================================================================== */
const coFollowBtn = (c, cls = '') => C.follows(c.id)
  ? html`<button class="btn ${cls}" data-act="c.co.follow" data-id="${c.id}" aria-pressed="true">${icon('check', 16)}Following</button>`
  : html`<button class="btn prominent ${cls}" data-act="c.co.follow" data-id="${c.id}" aria-pressed="false">${icon('plus', 16)}Follow</button>`;
C.companyCard = (c) => c ? html`<div class="card pad c-cocard"><div class="row top">${C.avatar(c, 56)}<div class="grow stack s4"><h3 class="c-name"><a href="#/company/${c.id}">${c.name}</a></h3><div class="small muted">${c.industry}</div><div class="tiny muted num">${C.fmt.compact(c.followers)} followers</div></div></div><div class="c-cocard-act">${coFollowBtn(c, 'sm')}</div></div>` : '';
C.act('c.co.follow', el => { const c = C.company(el.dataset.id); if (!c) return; const on = C.toggleFollow(c.id); c.followers += on ? 1 : -1; C.save();
  C.toast(on ? 'Following ' + c.name : 'Unfollowed ' + c.name, () => { C.toggleFollow(c.id); c.followers += on ? -1 : 1; C.save(); }); C.rerender(); });

C.tool({ label:'Company Pages', icon:'building', href:'#/pages', desc:'Manage your pages, post as your company and see page analytics.', group:'Market' });
C.tool({ label:'Groups', icon:'group', href:'#/groups', desc:'Join communities and run your own groups.', group:'Market' });
C.tool({ label:'Events', icon:'calendar', href:'#/events', desc:'Host online and in-person events and invite your network.', group:'Market' });
C.tool({ label:'Newsletters', icon:'doc', href:'#/newsletters', desc:'Write articles and grow a subscriber base.', group:'Market' });
C.tool({ label:'Creator Analytics', icon:'chart', href:'#/analytics', desc:'Impressions, followers and audience demographics for your posts.', group:'Market' });
C.tool({ label:'Learning', icon:'school', href:'#/learning', desc:'Courses, learning paths and certificates for your profile.', group:'Learn' });

/* ======================================================================
   CO1 Company page
   ====================================================================== */
const isAdmin = (cid) => C.col('pageAdmins').some(a => a.company === cid && a.user === ME());
const myRole = (cid) => (C.col('pageAdmins').find(a => a.company === cid && a.user === ME()) || {}).role;
const coPosts = c => C.where('posts', p => (p.author === 'company:' + c.id || p.asCompany === c.id) && !p.group).sort(C.by('createdAt', -1));
const coJobs = c => C.where('jobs', j => j.company === c.id);
const coPeople = c => C.where('users', u => u.company === c.id && u.id !== ME()).concat(C.me().company === c.id ? [C.me()] : []);
const coConnCount = c => C.where('users', u => u.company === c.id && C.isConn(ME(), u.id)).length;
const FUNCS = ['Engineering','Product Management','Sales','Operations','Marketing','Human Resources','Finance','Design','Customer Success'];

const coHero = (c, tab) => {
  const conns = coConnCount(c); const base = '#/company/' + c.id;
  return html`<div class="card c-hero">
    <div class="c-cover" style="--c:${c.color}" aria-hidden="true"></div>
    <div class="c-hero-bd">
      <div class="c-logo">${C.avatar(c, 88)}</div>
      <div class="row wrap c-title-row"><h1>${c.name}</h1>${c.verified ? html`<span class="badge blue">${icon('check', 12)}Verified</span>` : ''}</div>
      <p class="c-tag">${c.tagline}</p>
      <div class="small muted c-meta">${c.industry} <span aria-hidden="true">·</span> ${c.hq} <span aria-hidden="true">·</span> <span class="num">${C.fmt.compact(c.followers)}</span> followers <span aria-hidden="true">·</span> ${c.size} employees</div>
      ${conns ? html`<div class="row small c-conns">${people(C.where('users', u => u.company === c.id && C.isConn(ME(), u.id)).map(u => u.id), 3, 24)}<span class="muted">${C.fmt.plural(conns, 'connection')} work here</span></div>` : ''}
      <div class="row wrap c-hero-acts">${coFollowBtn(c)}<a class="btn tinted" href="${c.website}" target="_blank" rel="noopener">${icon('link', 16)}Visit Website</a>
        ${isAdmin(c.id) ? html`<a class="btn" href="${base}/admin">${icon('settings', 16)}Admin Tools</a>` : ''}
        <button class="btn icon" data-act="c.co.more" data-id="${c.id}" aria-label="More actions" aria-haspopup="menu">${icon('more', 20)}</button></div>
    </div>
    ${tabs(base, [['home','Home'],['about','About'],['posts','Posts'],['jobs','Jobs', coJobs(c).length || ''],['people','People'],['life','Life'],['insights','Insights']], tab)}
  </div>`;
};
C.act('c.co.more', el => { const c = C.company(el.dataset.id); C.menu(el, [
  { label:'Share Page', icon:'send', onClick: () => copyLink('#/company/' + c.id) },
  { label:'Send in a Message', icon:'message', onClick: () => C.openChat ? C.go('#/messaging') : C.toast('Messaging is not available yet') },
  { sep:true }, { label:'Report Page', icon:'flag', onClick: () => C.toast('Thanks. Our team will review this page.') } ]); });
const copyLink = (hash) => { const url = location.href.split('#')[0] + hash; try { navigator.clipboard.writeText(url).catch(() => {}); } catch (e) {} C.toast('Link copied'); };

const aboutCard = (c, full) => html`<section class="card pad stack"><h2 class="c-h2">${full ? 'Overview' : 'About'}</h2><p class="${full ? '' : 'clamp3'}">${c.about}</p>
  ${full ? html`<dl class="kv c-kv"><dt>Website</dt><dd><span><a href="${c.website}" target="_blank" rel="noopener">${c.website.replace('https://', '')}</a></span></dd><dt>Industry</dt><dd>${c.industry}</dd><dt>Company size</dt><dd>${c.size} employees</dd><dt>Headquarters</dt><dd>${c.hq}</dd><dt>Founded</dt><dd class="num">${c.founded}</dd><dt>Specialties</dt><dd>${(c.specialties || []).join(', ')}</dd></dl>`
  : html`<div><a class="link-chev c-lc" href="#/company/${c.id}?tab=about">Show All Details</a></div>`}</section>`;
const jobsList = (jobs) => jobs.length ? html`<ul class="list c-joblist">${jobs.map(jobRow)}</ul>` : C.ui.empty('briefcase', 'No open jobs right now', 'Follow this page to hear about new roles first.');

const coTab = {
  home: c => { const ps = coPosts(c).slice(0, 2); const js = coJobs(c).slice(0, 3);
    return html`<div class="stack">${aboutCard(c)}
      <section class="card"><div class="hd row between"><h2 class="c-h2">Recent posts</h2><a class="link-chev c-lc" href="#/company/${c.id}?tab=posts">Show All Posts</a></div><div class="pad">${ps.length ? html`<div class="stack">${ps.map(p => html`<div class="c-snip"><p class="clamp3">${p.text}</p><div class="tiny muted">${C.fmt.ago(p.createdAt)} · <span class="num">${C.fmt.plural(Object.keys(p.reactions || {}).length + (p.reactCountExtra || 0), 'reaction')}</span></div></div>`)}</div>` : html`<p class="muted small">No posts yet.</p>`}</div></section>
      <section class="card"><div class="hd row between"><h2 class="c-h2">Recently posted jobs</h2><a class="link-chev c-lc" href="#/company/${c.id}?tab=jobs">Show All Jobs</a></div>${jobsList(js)}</section></div>`; },
  about: c => html`<div class="stack">${aboutCard(c, true)}<section class="card pad stack"><h2 class="c-h2">Locations</h2><ul class="list c-loclist">${(c.locations || [c.hq]).map((l, i) => html`<li>${icon('mappin', 18)}<span class="grow">${l}</span>${i === 0 ? html`<span class="badge">Primary</span>` : ''}</li>`)}</ul></section></div>`,
  posts: c => { const ps = coPosts(c);
    return html`<div class="stack">${isAdmin(c.id) ? html`<div class="card pad row">${C.avatar(c, 40)}<button class="grow c-startpost" data-act="c.co.post" data-id="${c.id}">Start a post as ${c.name}</button></div>` : ''}
      ${ps.length ? ps.map(postCard) : html`<div class="card">${C.ui.empty('doc', 'No posts yet', c.name + ' has not posted any updates.')}</div>`}</div>`; },
  jobs: c => { const js = coJobs(c); return html`<section class="card"><div class="hd row between wrap"><h2 class="c-h2">${C.fmt.plural(js.length, 'open job')}</h2><a class="link-chev c-lc" href="#/jobs/search?company=${c.id}">Search All Jobs</a></div>${jobsList(js)}</section>`; },
  people: (c, q) => { const ps = coPeople(c); const term = (q.q || '').toLowerCase(); const shown = ps.filter(u => !term || (u.name + ' ' + u.headline).toLowerCase().includes(term));
    return html`<div class="stack"><section class="card pad stack"><div class="row between wrap"><h2 class="c-h2"><span class="num">${C.fmt.num(c.employees)}</span> associated members</h2></div>
      <form class="row c-search" data-submit="c.co.peopleq"><label class="sr" for="c-pq">Search employees</label><input id="c-pq" class="input" name="q" type="search" value="${q.q || ''}" placeholder="Search employees by title, keyword or school"><button class="btn" type="submit">Search</button></form>
      <div class="c-funcs">${C.ui.barList(FUNCS.slice(0, 5).map((f, i) => [f, Math.round(c.employees * [.34, .08, .16, .12, .07][i])]))}</div></section>
      ${shown.length ? html`<div class="c-grid">${shown.map(personTile)}</div>` : html`<div class="card">${C.ui.empty('search', 'No employees match', 'Try a different keyword.', html`<a class="btn" href="#/company/${c.id}?tab=people">Clear Filters</a>`)}</div>`}</div>`; },
  life: c => { const ps = coPeople(c).slice(0, 3);
    return html`<div class="stack"><section class="card pad stack"><h2 class="c-h2">Life at ${c.name}</h2><p>${c.about}</p>
      <div class="c-values">${(c.values || []).map(([t, d]) => html`<div class="c-value"><h3>${t}</h3><p class="small muted">${d}</p></div>`)}</div></section>
      <section class="card pad stack"><h2 class="c-h2">Benefits</h2><ul class="list c-loclist">${(c.benefits || []).map(b => html`<li>${icon('check', 18)}<span>${b}</span></li>`)}</ul></section>
      ${ps.length ? html`<section class="card pad stack"><h2 class="c-h2">Employee perspectives</h2>${ps.map(u => html`<figure class="c-quote"><blockquote>The best part of working here is the trust. I get to own real problems from week one, and the people around me care about doing the work well.</blockquote><figcaption class="row">${C.avatar(u, 32)}<span class="small"><a href="#/in/${u.id}">${u.name}</a> <span class="muted">${u.title}</span></span></figcaption></figure>`)}</section>` : ''}</div>`; },
  insights: c => { const r = prng(c.id + 'hc'); const months = lastN(24, 30.4 * D).map(t => monLbl.format(t));
    const hc = []; let v = c.employees * .78; for (let i = 0; i < 24; i++) { v *= 1 + (r() * .025 - .002); hc.push(Math.round(v)); }
    const g6 = deltaPct(hc[23], hc[17]), g12 = deltaPct(hc[23], hc[11]), g24 = deltaPct(hc[23], hc[0]);
    const funcs = FUNCS.map((f, i) => [f, Math.round(c.employees * [.34, .08, .16, .12, .07, .05, .05, .06, .07][i])]).sort((a, b) => b[1] - a[1]);
    const tenure = (1.8 + r() * 2.6).toFixed(1);
    return html`<div class="stack"><div class="row between wrap"><h2 class="c-h2">Insights</h2><span class="badge gold">${C.ui.premium()} Premium</span></div>
      <div class="stats">${C.ui.stat('Total employees', C.fmt.num(hc[23]))}${C.ui.stat('6 month growth', (g6 >= 0 ? '+' : '') + g6 + '%')}${C.ui.stat('1 year growth', (g12 >= 0 ? '+' : '') + g12 + '%')}${C.ui.stat('Median tenure', tenure + ' years')}</div>
      ${lineBox('co-hc-' + c.id, 'Total Employee Count', 'Headcount over the last 24 months · ' + (g24 >= 0 ? '+' : '') + g24 + '% over 2 years', months, hc, null, 'Employees')}
      ${barBox('co-fn-' + c.id, 'Employee Distribution by Function', funcs, C.fmt.num, 'Employees')}</div>`; },
};
C.act('c.co.peopleq', (f, ev, d) => C.setQuery({ q: d.q }));
C.act('c.co.post', el => pageComposer(el.dataset.id));

const coRail = (c) => { const similar = C.where('companies', x => x.id !== c.id && (x.industry === c.industry || x.hq === c.hq)).concat(C.col('companies').filter(x => x.id !== c.id)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 4);
  return html`<aside class="stack c-rail">${isAdmin(c.id) ? html`<section class="card pad stack"><h2 class="c-h2">You manage this page</h2><p class="small muted">Your role: ${myRole(c.id)}</p><div class="row wrap"><a class="btn tinted sm" href="#/company/${c.id}/admin">Open Admin Tools</a><button class="btn sm" data-act="c.co.post" data-id="${c.id}">Post as Page</button></div></section>` : ''}
    <section class="card"><div class="hd"><h2 class="c-h2">Pages people also viewed</h2></div><ul class="list">${similar.map(x => html`<li>${C.avatar(x, 40)}<div class="grow"><h3 class="c-name"><a href="#/company/${x.id}">${x.name}</a></h3><div class="tiny muted ellipsis">${x.industry}</div></div>${C.follows(x.id) ? html`<button class="btn sm" data-act="c.co.follow" data-id="${x.id}" aria-label="Unfollow ${x.name}">Following</button>` : html`<button class="btn sm tinted" data-act="c.co.follow" data-id="${x.id}" aria-label="Follow ${x.name}">Follow</button>`}</li>`)}</ul></section></aside>`; };

C.route('/company/:id', { title: p => (C.company(p.id) || {}).name || 'Company',
  render: (p, q) => { const c = C.company(p.id); if (!c) return notFound('This page does not exist', 'The company may have been removed.');
    const tab = coTab[q.tab] ? q.tab : 'home';
    return html`<div class="stack s16">${coHero(c, tab)}<div class="l2"><div class="c-main">${coTab[tab](c, q)}</div>${coRail(c)}</div></div>`; } });
const notFound = (t, s) => html`<h1 class="sr">${t}</h1><div class="card">${C.ui.empty('search', t, s, html`<a class="btn prominent" href="#/feed">Go to Feed</a>`)}</div>`;

/* ======================================================================
   CO2 Page admin
   ====================================================================== */
const ROLES = [['Super admin','Full control: edit the page, manage admins and see all analytics.'],['Content admin','Post as the page, edit page details and manage events and jobs.'],['Analyst','View page analytics and export reports. Cannot post or edit.']];
const coAudit = c => C.where('audit', a => String(a.detail || '').startsWith(c.id + ':')).sort(C.by('at', -1));
const INDUSTRIES = ['Software Development','Financial Services','Hospitals and Health Care','Transportation and Logistics','Media Production','IT Services and IT Consulting','Food and Beverage Services','Banking','E-Learning Providers','Motor Vehicle Manufacturing','Business Consulting and Services','Retail'];
const SIZES = ['2-10','11-50','51-200','201-500','501-1,000','1,001-5,000','5,001-10,000','10,001+'];
const SWATCH = ['#0A84FF','#5E5CE6','#30B0C7','#34C759','#FF9F0A','#FF6482','#BF5AF2','#AC8E68','#FF453A','#3634A3'];

const adminTab = {
  edit: c => html`<form class="card pad stack s16" data-submit="c.adm.save" data-id="${c.id}">
    <div class="row between wrap"><h2 class="c-h2">Page info</h2><span class="small muted">Changes are visible to everyone right away.</span></div>
    <div class="form-grid">
      <div class="field"><label for="ce-name">Name</label><input id="ce-name" class="input" name="name" required maxlength="80" value="${c.name}"></div>
      <div class="field"><label for="ce-web">Website</label><input id="ce-web" class="input" name="website" type="url" value="${c.website}"></div>
      <div class="field full"><label for="ce-tag">Tagline</label><input id="ce-tag" class="input" name="tagline" maxlength="120" value="${c.tagline}"><span class="hint">Up to 120 characters. Shown under your page name.</span></div>
      <div class="field"><label for="ce-ind">Industry</label><select id="ce-ind" class="select" name="industry">${INDUSTRIES.concat(INDUSTRIES.includes(c.industry) ? [] : [c.industry]).map(i => html`<option ${sel(i === c.industry)}>${i}</option>`)}</select></div>
      <div class="field"><label for="ce-size">Company size</label><select id="ce-size" class="select" name="size">${SIZES.map(s => html`<option value="${s}" ${sel(s === c.size)}>${s} employees</option>`)}</select></div>
      <div class="field"><label for="ce-hq">Headquarters</label><input id="ce-hq" class="input" name="hq" value="${c.hq}"></div>
      <div class="field"><label for="ce-fd">Founded</label><input id="ce-fd" class="input num" name="founded" type="number" min="1800" max="2030" value="${c.founded}"></div>
      <div class="field full"><label for="ce-about">About</label><textarea id="ce-about" class="textarea" name="about" maxlength="2000">${c.about}</textarea></div>
      <div class="field full"><label for="ce-sp">Specialties</label><input id="ce-sp" class="input" name="specialties" value="${(c.specialties || []).join(', ')}"><span class="hint">Separate with commas.</span></div>
      <fieldset class="field full c-fs"><legend class="lbl">Brand colour</legend><div class="row wrap">${SWATCH.map(s => html`<label class="c-swatch" style="--c:${s}"><input type="radio" name="color" value="${s}" ${chk(s.toLowerCase() === String(c.color).toLowerCase())}><span class="sr">${s}</span></label>`)}</div></fieldset>
    </div>
    <div class="row c-formft"><a class="btn" href="#/company/${c.id}">Cancel</a><button class="btn prominent" type="submit">Save Changes</button></div></form>`,
  admins: c => { const admins = C.where('pageAdmins', a => a.company === c.id); const canManage = myRole(c.id) === 'Super admin'; const log = coAudit(c).slice(0, 8);
    return html`<div class="stack"><section class="card"><div class="hd row between wrap"><div><h2 class="c-h2">Page admins</h2><p class="small muted">${C.fmt.plural(admins.length, 'admin')} manage this page.</p></div>${canManage ? html`<button class="btn prominent" data-act="c.adm.add" data-id="${c.id}">${icon('plus', 16)}Add Admin</button>` : ''}</div>
      <ul class="list inset c-admins">${admins.map(a => { const u = C.user(a.user); return html`<li>${C.avatar(u, 40)}<div class="grow"><h3 class="c-name"><a href="#/in/${u.id}">${u.id === ME() ? u.name + ' (you)' : u.name}</a></h3><div class="tiny muted ellipsis">${u.headline}</div></div>
        ${canManage && u.id !== ME() ? html`<label class="sr" for="role-${a.id}">Role for ${u.name}</label><select id="role-${a.id}" class="select c-rolesel" data-change="c.adm.role" data-id="${a.id}">${ROLES.map(([r]) => html`<option ${sel(r === a.role)}>${r}</option>`)}</select><button class="iconbtn" data-act="c.adm.remove" data-id="${a.id}" aria-label="Remove ${u.name} as admin">${icon('trash', 18)}</button>` : html`<span class="badge ${a.role === 'Super admin' ? 'blue' : ''}">${a.role}</span>`}</li>`; })}</ul></section>
      <section class="card pad stack"><h2 class="c-h2">Roles</h2><dl class="kv c-kv">${ROLES.map(([r, d]) => html`<dt class="strong">${r}</dt><dd class="small muted">${d}</dd>`)}</dl></section>
      <section class="card"><div class="hd"><h2 class="c-h2">Admin activity</h2></div>${log.length ? html`<ul class="list">${log.map(a => html`<li><span class="c-dot" aria-hidden="true">${icon('clock', 16)}</span><div class="grow"><div class="small">${String(a.detail).slice(c.id.length + 2)}</div><div class="tiny muted">${(C.user(a.actor) || {}).name} · ${C.fmt.datetime(a.at || a.createdAt)}</div></div></li>`)}</ul>` : html`<p class="pad small muted">No admin activity yet.</p>`}</section></div>`; },
  analytics: (c, q) => { const view = ['visitors','followers','updates'].includes(q.a) ? q.a : 'visitors'; const labels = lastN(28).map(t => dayLbl.format(t)); const k = c.id + view;
    const scale = Math.max(1, c.followers / 40000);
    const seg = html`<div class="c-segrow">${C.ui.seg([['visitors','Visitors'],['followers','Followers'],['updates','Updates']], view, 'c.adm.aview')}<span class="small muted">Last 28 days vs prior 28 days</span></div>`;
    if (view === 'visitors') { const cv = series(k, 28, 420 * scale, 120 * scale, .25), pv = series(k + 'p', 28, 380 * scale, 110 * scale, .1); const uv = cv.map(x => Math.round(x * .62));
      return html`<div class="stack">${seg}<div class="stats">${C.ui.stat('Page views', C.fmt.num(sum(cv)), deltaPct(sum(cv), sum(pv)))}${C.ui.stat('Unique visitors', C.fmt.num(sum(uv)), deltaPct(sum(uv), sum(pv) * .6))}${C.ui.stat('Button clicks', C.fmt.num(Math.round(sum(cv) * .031)), 6.2)}</div>
        <div class="l2"><div class="c-main">${lineBox('adm-v-' + c.id, 'Page Views', 'Daily page views across all sections', labels, cv, pv, 'Page views')}</div>
        <div class="stack c-rail">${barBox('adm-vs-' + c.id, 'Views by Section', [['Home', .41], ['Jobs', .24], ['About', .13], ['People', .12], ['Life', .1]].map(([l, f]) => [l, Math.round(sum(cv) * f)]))}
        ${barBox('adm-vf-' + c.id, 'Visitors by Job Function', [['Engineering', .32], ['Product Management', .18], ['Sales', .14], ['Human Resources', .11], ['Operations', .09]].map(([l, f]) => [l, Math.round(sum(uv) * f)]))}</div></div></div>`; }
    if (view === 'followers') { const nf = series(k, 28, 60 * scale, 25 * scale, .3), pf = series(k + 'p', 28, 52 * scale, 20 * scale, .1);
      return html`<div class="stack">${seg}<div class="stats">${C.ui.stat('Total followers', C.fmt.num(c.followers))}${C.ui.stat('New followers', C.fmt.num(sum(nf)), deltaPct(sum(nf), sum(pf)))}${C.ui.stat('Organic share', '91%')}</div>
        <div class="l2"><div class="c-main">${lineBox('adm-f-' + c.id, 'New Followers', 'Daily new followers', labels, nf, pf, 'Followers')}</div>
        <div class="stack c-rail">${barBox('adm-fi-' + c.id, 'Followers by Industry', [['Software Development', .29], ['IT Services', .21], ['Financial Services', .14], ['Education', .09], ['Retail', .06]].map(([l, f]) => [l, Math.round(c.followers * f)]))}
        ${barBox('adm-fl-' + c.id, 'Followers by Location', [['Bengaluru', .31], ['Mumbai', .17], ['Hyderabad', .12], ['Pune', .11], ['Delhi NCR', .1]].map(([l, f]) => [l, Math.round(c.followers * f)]))}
        ${barBox('adm-fs-' + c.id, 'Followers by Seniority', [['Entry', .26], ['Senior', .31], ['Manager', .18], ['Director', .07], ['CXO', .03]].map(([l, f]) => [l, Math.round(c.followers * f)]))}</div></div></div>`; }
    const ci = series(k, 28, 2600 * scale, 900 * scale, .2), pi = series(k + 'p', 28, 2300 * scale, 800 * scale, .05); const ps = coPosts(c);
    return html`<div class="stack">${seg}<div class="stats">${C.ui.stat('Impressions', C.fmt.compact(sum(ci)), deltaPct(sum(ci), sum(pi)))}${C.ui.stat('Reactions', C.fmt.num(Math.round(sum(ci) * .021)), 8.4)}${C.ui.stat('Comments', C.fmt.num(Math.round(sum(ci) * .003)), -2.1)}${C.ui.stat('Engagement rate', '3.4%', 0.6)}</div>
      <div class="l2"><div class="c-main">${lineBox('adm-u-' + c.id, 'Update Impressions', 'Organic impressions for page posts', labels, ci, pi, 'Impressions')}</div><div class="stack c-rail">${barBox('adm-ub-' + c.id, 'Engagement Breakdown', [['Reactions', Math.round(sum(ci) * .021)], ['Clicks', Math.round(sum(ci) * .018)], ['Comments', Math.round(sum(ci) * .003)], ['Reposts', Math.round(sum(ci) * .002)]], C.fmt.num, 'Count')}</div></div>
      <section class="card"><div class="hd"><h2 class="c-h2">Update performance</h2></div>${ps.length ? tbl(['Update', 'Posted', 'Impressions', 'Clicks', 'CTR', 'Reactions'], ps.map(p => { const im = p.impressions || 900; const cl = Math.round(im * .018); return [html`<a class="clamp2 c-cell" href="#/post/${p.id}">${p.text}</a>`, C.fmt.date(p.createdAt), C.fmt.num(im), C.fmt.num(cl), C.fmt.pct(cl / Math.max(im, 1) * 100, 1), C.fmt.num(Object.keys(p.reactions || {}).length + (p.reactCountExtra || 0))]; }), 'Update performance') : html`<p class="pad small muted">Post as the page to see update performance here.</p>`}</section></div>`; },
  followers: (c, q) => { const r = prng(c.id + 'fol'); const list = C.col('users').filter(u => u.id !== ME() && (C.hash(u.id + c.id) % 3 === 0 || u.company === c.id)).map(u => ({ u, at: Date.now() - Math.floor(r() * 90) * D - r() * D })).sort(C.by('at', -1));
    const invited = C.where('pageInvites', i => i.company === c.id).length; const left = Math.max(0, 250 - invited);
    return html`<div class="stack"><section class="card pad row between wrap"><div><h2 class="c-h2"><span class="num">${C.fmt.num(c.followers)}</span> followers</h2><p class="small muted">Showing the most recent members who followed. <span class="num">${left}</span> of 250 invitations left this month.</p></div><button class="btn prominent" data-act="c.adm.invite" data-id="${c.id}">Invite Connections</button></section>
      <section class="card">${tbl(['Member', 'Followed'], list.map(({ u, at }) => [html`<span class="row">${C.avatar(u, 32)}<span class="stack s4"><span class="strong"><a href="#/in/${u.id}">${u.name}</a></span><span class="tiny muted c-tblsub">${u.headline}</span></span></span>`, C.fmt.date(at)]), 'Followers')}</section></div>`; },
};
C.act('c.adm.aview', el => C.setQuery({ a: el.dataset.v }));
C.act('c.adm.save', (form, ev, d) => { const c = C.company(form.dataset.id); if (!c) return; const prev = JSON.parse(JSON.stringify(c));
  if (!d.name.trim()) { C.toast('Add a page name'); return; }
  Object.assign(c, { name:d.name.trim(), website:d.website, tagline:d.tagline, industry:d.industry, size:d.size, hq:d.hq, founded:+d.founded || c.founded, about:d.about, specialties: d.specialties.split(',').map(s => s.trim()).filter(Boolean), color: d.color || c.color });
  C.save(); C.audit('page.edit', c.id + ': Updated page info');
  C.toast('Page updated', () => { Object.assign(c, prev); C.save(); }); C.rerender(); });
C.act('c.adm.role', el => { const a = C.get('pageAdmins', el.dataset.id); const old = a.role; const u = C.user(a.user); C.update('pageAdmins', a.id, { role: el.value }); C.audit('page.admin.role', a.company + ': Changed ' + u.name + ' from ' + old + ' to ' + el.value);
  C.toast(u.name + ' is now ' + el.value, () => C.update('pageAdmins', a.id, { role: old })); C.rerender(); });
C.act('c.adm.remove', el => { const a = C.remove('pageAdmins', el.dataset.id); const u = C.user(a.user); C.audit('page.admin.remove', a.company + ': Removed ' + u.name + ' as ' + a.role);
  C.toast('Removed ' + u.name, () => { C.col('pageAdmins').push(a); C.save(); C.audit('page.admin.add', a.company + ': Restored ' + u.name + ' as ' + a.role); }); C.rerender(); });

/* multi-select people picker dialog (used by page invites, event invites, add admin, speakers) */
const pickPeople = ({ title, people: list, ok, single, extra, onDone, note }) => {
  let chosen = new Set();
  C.dialog({ title, body: html`<div class="stack c-picker">${note ? html`<p class="small muted">${note}</p>` : ''}<label class="sr" for="c-pick-q">Search connections</label><input id="c-pick-q" class="input" type="search" placeholder="Search by name" autofocus>
    <ul class="list c-pick-list">${list.map(u => html`<li data-name="${(u.name + ' ' + u.headline).toLowerCase()}"><label class="row grow c-pick-row"><input class="check" type="${single ? 'radio' : 'checkbox'}" name="pick" value="${u.id}">${C.avatar(u, 36)}<span class="grow"><span class="strong ellipsis c-block">${u.name}</span><span class="tiny muted ellipsis c-block">${u.headline}</span></span></label></li>`)}</ul>
    ${list.length ? '' : html`<p class="small muted">Everyone in your network is already here.</p>`}${extra || ''}</div>`,
    foot: html`<span class="grow small muted c-pick-n" aria-live="polite">0 selected</span><button class="btn" data-close>Cancel</button><button class="btn prominent" data-ok disabled>${ok}</button>`,
    onMount: (root, close) => {
      const okb = C.qs('[data-ok]', root), n = C.qs('.c-pick-n', root);
      C.qs('#c-pick-q', root).addEventListener('input', e => { const t = e.target.value.toLowerCase(); C.qsa('.c-pick-list li', root).forEach(li => li.classList.toggle('hide', !li.dataset.name.includes(t))); });
      root.addEventListener('change', e => { if (e.target.name !== 'pick') return; chosen = new Set(C.qsa('input[name=pick]:checked', root).map(i => i.value)); n.textContent = chosen.size + ' selected'; okb.disabled = !chosen.size; });
      okb.onclick = () => { onDone([...chosen], root); close(); };
    } });
};
C.act('c.adm.add', el => { const c = C.company(el.dataset.id); const have = new Set(C.where('pageAdmins', a => a.company === c.id).map(a => a.user));
  pickPeople({ title:'Add page admin', single:true, ok:'Add Admin', people: myConns().filter(u => !have.has(u.id)), note:'Admins must be your connections.',
    extra: html`<div class="field"><label for="c-newrole">Role</label><select id="c-newrole" class="select">${ROLES.map(([r]) => html`<option ${sel(r === 'Content admin')}>${r}</option>`)}</select></div>`,
    onDone: (ids, root) => { const role = C.qs('#c-newrole', root).value; const u = C.user(ids[0]); const a = C.insert('pageAdmins', { company:c.id, user:u.id, role, addedAt: Date.now() });
      C.audit('page.admin.add', c.id + ': Added ' + u.name + ' as ' + role); C.notify({ type:'page', actor:'company:' + c.id, text:'You added ' + u.name + ' as a ' + role + ' of ' + c.name, ref:c.id });
      C.toast(u.name + ' added as ' + role, () => C.remove('pageAdmins', a.id)); C.rerender(); } }); });
C.act('c.adm.invite', el => { const c = C.company(el.dataset.id); const done = new Set(C.where('pageInvites', i => i.company === c.id).map(i => i.user));
  pickPeople({ title:'Invite connections to follow ' + c.name, ok:'Send Invitations', people: myConns().filter(u => !done.has(u.id) && u.company !== c.id),
    onDone: ids => { ids.forEach(id => C.insert('pageInvites', { company:c.id, user:id })); C.audit('page.invite', c.id + ': Invited ' + C.fmt.plural(ids.length, 'connection') + ' to follow'); C.toast(C.fmt.plural(ids.length, 'invitation') + ' sent'); C.rerender(); } }); });

C.route('/company/:id/admin', { title: p => 'Admin · ' + ((C.company(p.id) || {}).name || 'Page'),
  render: (p, q) => { const c = C.company(p.id); if (!c) return notFound('This page does not exist', 'The company may have been removed.');
    if (!isAdmin(c.id)) return html`${head(c.name, 'Page admin')}<div class="card">${C.ui.empty('lock', 'You are not an admin of this page', 'Ask a Super admin of ' + c.name + ' to add you.', html`<a class="btn prominent" href="#/company/${c.id}">View Page</a>`)}</div>`;
    const tab = adminTab[q.tab] ? q.tab : 'edit';
    return html`<div class="stack s16"><div class="card c-admhead"><div class="pad row wrap c-admrow">${C.avatar(c, 56)}<div class="grow stack s4"><div class="eyebrow">Page admin · ${myRole(c.id)}</div><h1>${c.name}</h1><div class="small muted"><span class="num">${C.fmt.num(c.followers)}</span> followers</div></div>
      <div class="row wrap"><a class="btn" href="#/company/${c.id}">${icon('eye', 16)}View as Member</a><button class="btn prominent" data-act="c.co.post" data-id="${c.id}">${icon('pen', 16)}Post as Page</button></div></div>
      ${tabs('#/company/' + c.id + '/admin', [['edit','Edit Page'],['admins','Admins'],['analytics','Analytics'],['followers','Followers']], tab)}</div>
      ${adminTab[tab](c, q)}</div>`; } });

/* /pages: pages I admin + create a page wizard */
C.route('/pages', { title:'Pages',
  render: () => { const mine = C.where('pageAdmins', a => a.user === ME()).map(a => ({ a, c: C.company(a.company) })).filter(x => x.c);
    return html`${head('Pages', 'Company Pages', html`<button class="btn prominent" data-act="c.page.create">${icon('plus', 16)}Create a Page</button>`)}
    <div class="l2"><div class="stack">${mine.length ? mine.map(({ a, c }) => { const nf = sum(series(c.id + 'followers', 28, 60 * Math.max(1, c.followers / 40000), 25, .3));
      return html`<section class="card pad c-pagecard"><div class="row top wrap">${C.avatar(c, 64)}<div class="grow stack s4"><h2 class="c-h2"><span><a href="#/company/${c.id}">${c.name}</a></span></h2><div class="small muted">${c.industry} · ${c.hq}</div><div class="row wrap"><span class="badge ${a.role === 'Super admin' ? 'blue' : ''}">${a.role}</span></div></div>
        <div class="row wrap"><a class="btn" href="#/company/${c.id}">View Page</a><a class="btn tinted" href="#/company/${c.id}/admin">Open Admin Tools</a></div></div>
        <div class="c-mini-stats"><div><div class="tiny muted">Followers</div><div class="strong num">${C.fmt.num(c.followers)}</div></div><div><div class="tiny muted">New followers, 28 days</div><div class="strong num">${C.fmt.num(nf)}</div></div><div><div class="tiny muted">Open jobs</div><div class="strong num">${coJobs(c).length}</div></div><div><div class="tiny muted">Admins</div><div class="strong num">${C.where('pageAdmins', x => x.company === c.id).length}</div></div></div></section>`; })
      : html`<div class="card">${C.ui.empty('building', 'You do not manage any pages', 'Create a page for your company, school or product.', html`<button class="btn prominent" data-act="c.page.create">Create a Page</button>`)}</div>`}</div>
      <aside class="stack c-rail"><section class="card pad stack"><h2 class="c-h2">Why create a page</h2><ul class="list c-loclist"><li>${icon('users', 18)}<span class="small">Grow followers and share updates as your organisation.</span></li><li>${icon('briefcase', 18)}<span class="small">Showcase open jobs and life at your company.</span></li><li>${icon('chart', 18)}<span class="small">Understand visitors and followers with analytics.</span></li></ul></section></aside></div>`; } });

C.act('c.page.create', () => {
  const st = { step:0, type:'Company', name:'', slug:'', industry:INDUSTRIES[0], size:'11-50', hq:'Bengaluru, Karnataka', tagline:'', website:'', color:SWATCH[0], ok:false };
  const types = [['Company','Small, medium and large businesses','building'],['Showcase','A sub-page for a brand, product or initiative','layers'],['Educational institution','Schools and universities','school']];
  const body = () => st.step === 0 ? html`<fieldset class="c-fs stack"><legend class="small muted">Step 1 of 3 · Choose a page type</legend>${types.map(([t, d, ic]) => html`<label class="c-opt row"><input class="check" type="radio" name="type" value="${t}" ${chk(st.type === t)}><span class="c-opt-ic">${icon(ic, 22)}</span><span class="grow"><span class="strong c-block">${t}</span><span class="small muted">${d}</span></span></label>`)}</fieldset>`
    : st.step === 1 ? html`<div class="stack"><p class="small muted">Step 2 of 3 · Page details</p>
      <div class="field"><label for="pw-name">Name</label><input id="pw-name" class="input" name="name" value="${st.name}" required autofocus></div>
      <div class="field"><label for="pw-slug">Public URL</label><div class="row c-prefix"><span class="small muted">circle.example/company/</span><input id="pw-slug" class="input" name="slug" value="${st.slug}" pattern="[a-z0-9-]+"></div><span class="hint">Lowercase letters, numbers and hyphens.</span></div>
      <div class="field"><label for="pw-web">Website</label><input id="pw-web" class="input" name="website" type="url" placeholder="https://" value="${st.website}"></div>
      <div class="form-grid"><div class="field"><label for="pw-ind">Industry</label><select id="pw-ind" class="select" name="industry">${INDUSTRIES.map(i => html`<option ${sel(i === st.industry)}>${i}</option>`)}</select></div>
      <div class="field"><label for="pw-size">Size</label><select id="pw-size" class="select" name="size">${SIZES.map(s => html`<option value="${s}" ${sel(s === st.size)}>${s} employees</option>`)}</select></div></div>
      <div class="field"><label for="pw-hq">Headquarters</label><input id="pw-hq" class="input" name="hq" value="${st.hq}"></div><p class="c-err small hide" role="alert"></p></div>`
    : html`<div class="stack"><p class="small muted">Step 3 of 3 · Profile</p>
      <div class="field"><label for="pw-tag">Tagline</label><input id="pw-tag" class="input" name="tagline" maxlength="120" value="${st.tagline}" placeholder="What does your organisation do?"></div>
      <fieldset class="field c-fs"><legend class="lbl">Logo colour</legend><div class="row wrap">${SWATCH.map(s => html`<label class="c-swatch" style="--c:${s}"><input type="radio" name="color" value="${s}" ${chk(s === st.color)}><span class="sr">${s}</span></label>`)}</div></fieldset>
      <div class="card c-preview pad row">${C.avatar({ name: st.name || 'New Page', color: st.color, kind:'company' }, 56)}<div><div class="strong">${st.name || 'Page name'}</div><div class="small muted">${st.tagline || 'Tagline'}</div><div class="tiny muted">${st.industry} · ${st.hq}</div></div></div>
      <label class="row c-opt"><input class="check" type="checkbox" name="ok" ${chk(st.ok)}><span class="small">I verify that I am an authorised representative of this organisation and have the right to create this page.</span></label><p class="c-err small hide" role="alert"></p></div>`;
  const foot = () => html`${st.step ? html`<button class="btn" data-back>Back</button>` : html`<button class="btn" data-close>Cancel</button>`}<button class="btn prominent" data-next>${st.step < 2 ? 'Continue' : 'Create Page'}</button>`;
  C.dialog({ title:'Create a page', body:'<form class="c-wiz"></form>', foot:'<div class="row c-wizft"></div>', onMount: (root, close) => {
    const form = C.qs('.c-wiz', root), ft = C.qs('.c-wizft', root);
    const read = () => { const d = Object.fromEntries(new FormData(form)); Object.keys(d).forEach(k => { st[k] = d[k]; }); if (st.step === 2) st.ok = !!d.ok; };
    const paint = () => { form.innerHTML = C._v(body()); ft.innerHTML = C._v(foot()); const f = C.qs('input:not([type=radio]):not([type=checkbox]),input', form); f && f.focus(); };
    const err = (m) => { const e = C.qs('.c-err', form); e.textContent = m; e.classList.remove('hide'); };
    form.addEventListener('input', e => { if (e.target.name === 'name' && st.step === 1) { const s = C.qs('#pw-slug', form); if (!s.dataset.touched) s.value = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); } if (e.target.name === 'slug') e.target.dataset.touched = '1'; });
    form.addEventListener('change', () => { if (st.step === 2) { read(); const sc = C.qs('#pw-tag', form).value; paint(); C.qs('#pw-tag', form).value = sc; } });
    form.addEventListener('submit', e => { e.preventDefault(); ft.querySelector('[data-next]').click(); });
    ft.addEventListener('click', e => {
      if (e.target.closest('[data-back]')) { read(); st.step--; paint(); }
      if (e.target.closest('[data-next]')) { read();
        if (st.step === 1) { if (!st.name.trim()) return err('Add a name for your page.'); st.slug = st.slug || st.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'); if (C.company(st.slug)) return err('That URL is taken. Try another.'); }
        if (st.step === 2) { if (!st.ok) return err('Confirm you are authorised to create this page.');
          const c = { id: st.slug.replace(/^-|-$/g, ''), kind:'company', name: st.name.trim(), industry: st.industry, hq: st.hq, size: st.size, color: st.color, tagline: st.tagline || 'Welcome to our page.', followers: 1, website: st.website || 'https://' + st.slug + '.example.com', founded: new Date().getFullYear(),
            about: st.name.trim() + ' is a ' + st.industry.toLowerCase() + ' organisation based in ' + st.hq + '.', specialties: [], employees: 10, pageType: st.type, verified:false, locations:[st.hq], values:[], benefits:[] };
          C.col('companies').push(c); C.insert('pageAdmins', { company:c.id, user:ME(), role:'Super admin', addedAt: Date.now() }); C.insert('follows', { from:ME(), to:c.id }); C.audit('page.create', c.id + ': Created the page'); C.save();
          close(); C.toast('Page created'); C.go('#/company/' + c.id + '/admin'); return; }
        st.step++; paint(); }
    });
    paint(); } });
});

/* ======================================================================
   G1 Groups
   ====================================================================== */
const gCount = g => g.members.length + (g.memberExtra || 0);
const gMember = g => g.members.includes(ME());
const gAdmin = g => g.admins.includes(ME());
const gPending = g => g.pending.some(r => r.user === ME());
const gPosts = g => C.where('posts', p => p.group === g.id).sort(C.by('createdAt', -1));
const gQueue = g => C.where('groupQueue', p => p.group === g.id);
const gBadge = g => g.visibility === 'private' ? html`<span class="badge">${icon('lock', 12)}Private</span>` : html`<span class="badge">${icon('globe', 12)}Public</span>`;
const gAction = (g, cls = '') => gMember(g) ? html`<a class="btn ${cls}" href="#/groups/${g.id}">View Group</a>`
  : gPending(g) ? html`<button class="btn ${cls}" data-act="c.g.withdraw" data-id="${g.id}">${icon('clock', 16)}Requested</button>`
  : g.visibility === 'private' ? html`<button class="btn tinted ${cls}" data-act="c.g.join" data-id="${g.id}">Request to Join</button>`
  : html`<button class="btn tinted ${cls}" data-act="c.g.join" data-id="${g.id}">Join</button>`;
const gRow = g => html`<li class="c-grow">${C.avatar(g, 56)}<div class="grow stack s4"><h3 class="c-name"><a href="#/groups/${g.id}">${g.name}</a></h3><div class="row wrap tiny muted">${gBadge(g)}<span class="num">${C.fmt.compact(gCount(g))} members</span>${gAdmin(g) ? html`<span class="badge blue">Admin</span>` : ''}</div><p class="small muted clamp2">${g.desc}</p></div><div class="c-grow-act">${gAction(g, 'sm')}</div></li>`;

C.act('c.g.join', el => { const g = C.get('groups', el.dataset.id); if (!g) return;
  if (g.visibility === 'private') { g.pending.push({ id: C.uid('gr'), user: ME(), at: Date.now(), note:'' }); C.save(); C.toast('Request sent to the admins of ' + g.name, () => { g.pending = g.pending.filter(r => r.user !== ME()); C.save(); }); }
  else { g.members.push(ME()); C.save(); C.toast('You joined ' + g.name, () => { g.members = g.members.filter(m => m !== ME()); C.save(); }); }
  C.rerender(); });
C.act('c.g.withdraw', el => { const g = C.get('groups', el.dataset.id); C.menu(el, [{ label:'Withdraw Request', icon:'x', danger:true, onClick: () => { const r = g.pending.find(x => x.user === ME()); g.pending = g.pending.filter(x => x.user !== ME()); C.save(); C.toast('Request withdrawn', () => { g.pending.push(r); C.save(); }); C.rerender(); } }]); });
C.act('c.g.more', el => { const g = C.get('groups', el.dataset.id); const items = [{ label:'Copy Link to Group', icon:'link', onClick: () => copyLink('#/groups/' + g.id) }];
  if (gMember(g)) items.push({ sep:true }, { label:'Leave Group', icon:'logout', danger:true, onClick: () => { g.members = g.members.filter(m => m !== ME()); const wasAdmin = gAdmin(g); g.admins = g.admins.filter(a => a !== ME()); C.save();
    C.toast('You left ' + g.name, () => { g.members.push(ME()); if (wasAdmin) g.admins.push(ME()); C.save(); }); C.go('#/groups'); } });
  C.menu(el, items); });
C.act('c.g.post', el => composer({ group: el.dataset.id }));
C.act('c.g.req', el => { const g = C.get('groups', el.dataset.g); const ids = el.dataset.id === 'all' ? g.pending.map(r => r.id) : [el.dataset.id]; const ok = el.dataset.v === 'approve';
  const reqs = g.pending.filter(r => ids.includes(r.id)); g.pending = g.pending.filter(r => !ids.includes(r.id)); if (ok) reqs.forEach(r => g.members.push(r.user)); C.save();
  reqs.forEach(r => C.audit(ok ? 'group.request.approve' : 'group.request.decline', g.name + ': ' + (C.user(r.user) || {}).name));
  C.toast((ok ? 'Approved ' : 'Declined ') + (reqs.length === 1 ? (C.user(reqs[0].user) || {}).name : C.fmt.plural(reqs.length, 'request')), () => { g.pending.push(...reqs); if (ok) g.members = g.members.filter(m => !reqs.some(r => r.user === m)); C.save(); }); C.rerender(); });
C.act('c.g.qpost', el => { const q = C.get('groupQueue', el.dataset.id); const ok = el.dataset.v === 'approve'; C.remove('groupQueue', q.id); let p;
  if (ok) p = C.insert('posts', { author:q.author, group:q.group, text:q.text, kind:'text', audience:'group', reactions:{}, reposts:0, impressions:0, hashtags:[], createdAt: Date.now() });
  C.audit(ok ? 'group.post.approve' : 'group.post.decline', (C.get('groups', q.group) || {}).name + ': post by ' + (C.user(q.author) || {}).name);
  C.toast(ok ? 'Post approved and published' : 'Post declined', () => { C.col('groupQueue').push(q); if (p) C.remove('posts', p.id); C.save(); }); C.rerender(); });
C.act('c.g.setting', el => { const g = C.get('groups', el.dataset.id); g[el.name] = el.type === 'checkbox' ? el.checked : el.value; C.save(); C.audit('group.settings', g.name + ': ' + el.name + ' changed'); C.toast('Group settings saved'); });

C.act('c.g.create', () => C.dialog({ title:'Create a group', size:'wide',
  body: html`<form id="c-gform" class="stack s16"><div class="form-grid">
    <div class="field full"><label for="gf-name">Group name</label><input id="gf-name" class="input" name="name" required maxlength="100" autofocus placeholder="Inspiring Product Leaders"></div>
    <div class="field full"><label for="gf-desc">Description</label><textarea id="gf-desc" class="textarea" name="desc" required maxlength="2000" placeholder="What is the purpose of your group?"></textarea></div>
    <div class="field"><label for="gf-ind">Industry</label><select id="gf-ind" class="select" name="industry">${['Product Management','Technology','Design','Data','Startups','Financial Services','Human Resources','Education'].map(i => html`<option>${i}</option>`)}</select></div>
    <div class="field"><label for="gf-loc">Location</label><input id="gf-loc" class="input" name="location" value="India"></div>
    <div class="field full"><label for="gf-rules">Rules</label><textarea id="gf-rules" class="textarea" name="rules" placeholder="One rule per line">Be kind and courteous\nNo promotions or spam\nRespect everyone's privacy</textarea><span class="hint">One rule per line. Members see these before posting.</span></div></div>
    <fieldset class="c-fs stack s8"><legend class="lbl">Discoverability</legend>
      <label class="c-opt row"><input class="check" type="radio" name="visibility" value="public" checked><span class="grow"><span class="strong c-block">Public</span><span class="small muted">Anyone can see the group and join right away.</span></span></label>
      <label class="c-opt row"><input class="check" type="radio" name="visibility" value="private"><span class="grow"><span class="strong c-block">Private</span><span class="small muted">People request to join and admins approve them. Only members see posts.</span></span></label></fieldset>
    <label class="c-opt row"><input class="check" type="checkbox" name="postApproval"><span class="grow"><span class="strong c-block">Require post approval</span><span class="small muted">Admins review member posts before they appear.</span></span></label></form>`,
  foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" type="submit" form="c-gform">Create Group</button>`,
  onMount: (root, close) => C.qs('form', root).addEventListener('submit', e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    const g = C.insert('groups', { kind:'group', name:d.name.trim(), desc:d.desc.trim(), industry:d.industry, location:d.location, visibility:d.visibility, postApproval: !!d.postApproval, admins:[ME()], members:[ME()], memberExtra:0, pending:[], color: SWATCH[C.hash(d.name) % SWATCH.length],
      rules: d.rules.split('\n').map(s => s.trim()).filter(Boolean).map(t => ({ t, d:'' })) });
    C.audit('group.create', g.name); close(); C.toast('Group created'); C.go('#/groups/' + g.id); }) }));

C.route('/groups', { title:'Groups',
  render: (p, q) => { const tab = q.tab === 'discover' ? 'discover' : 'mine'; const all = C.col('groups');
    const mine = all.filter(gMember), sugg = all.filter(g => !gMember(g)).sort((a, b) => gCount(b) - gCount(a)); const list = tab === 'mine' ? mine : sugg;
    const queue = all.filter(gAdmin).map(g => [g, g.pending.length + gQueue(g).length]).filter(x => x[1]);
    return html`${head('Groups', null, html`<button class="btn prominent" data-act="c.g.create">${icon('plus', 16)}Create Group</button>`)}
    <div class="l2"><div class="stack">${C.ui.segLinks([['#/groups', 'Your Groups', mine.length], ['#/groups?tab=discover', 'Discover', sugg.length]], tab === 'mine' ? '#/groups' : '#/groups?tab=discover')}
      <section class="card">${list.length ? html`<ul class="list c-glist">${list.map(gRow)}</ul>` : tab === 'mine' ? C.ui.empty('group', 'You have not joined any groups', 'Groups are a place to share and learn with people in your field.', html`<a class="btn prominent" href="#/groups?tab=discover">Discover Groups</a>`) : C.ui.empty('group', 'You are in every group', 'Create a new group to start a community.')}</section></div>
      <aside class="stack c-rail">${queue.length ? html`<section class="card"><div class="hd"><h2 class="c-h2">Needs your review</h2></div><ul class="list">${queue.map(([g, n]) => html`<li>${C.avatar(g, 36)}<div class="grow"><h3 class="c-name"><a href="#/groups/${g.id}?tab=manage">${g.name}</a></h3><div class="tiny muted">${C.fmt.plural(n, 'item')} waiting</div></div><span class="badge orange num">${n}</span></li>`)}</ul></section>` : ''}
        <section class="card pad stack"><h2 class="c-h2">About groups</h2><p class="small muted">Join groups to connect with people who share your interests. Private groups need admin approval, and only members can see their posts.</p></section></aside></div>`; } });

const gTab = {
  posts: g => { if (!gMember(g) && g.visibility === 'private') return html`<div class="card">${C.ui.empty('lock', 'This group is private', 'Only members can see posts. Request to join to take part.', gAction(g))}</div>`;
    const ps = gPosts(g); const mineQ = gQueue(g).filter(x => x.author === ME());
    return html`<div class="stack">${gMember(g) ? html`<div class="card pad row">${C.avatar(C.me(), 40)}<button class="grow c-startpost" data-act="c.g.post" data-id="${g.id}">Start a post in this group</button></div>` : ''}
      ${mineQ.length ? html`<div class="card pad row small">${icon('clock', 18)}<span class="grow">${C.fmt.plural(mineQ.length, 'post')} from you waiting for admin approval.</span></div>` : ''}
      ${ps.length ? ps.map(postCard) : html`<div class="card">${C.ui.empty('doc', 'No posts yet', 'Be the first to start a conversation.')}</div>`}</div>`; },
  about: g => html`<section class="card pad stack"><h2 class="c-h2">About this group</h2><p>${g.desc}</p><dl class="kv c-kv"><dt>Visibility</dt><dd>${g.visibility === 'private' ? 'Private: only members see posts' : 'Public: anyone can see posts'}</dd><dt>Industry</dt><dd>${g.industry}</dd><dt>Location</dt><dd>${g.location}</dd><dt>Created</dt><dd>${C.fmt.date(g.createdAt)}</dd><dt>Post approval</dt><dd>${g.postApproval ? 'Required' : 'Not required'}</dd></dl>
    <h3>Group rules</h3><ol class="c-rules">${g.rules.map(r => html`<li><span class="strong">${r.t}</span>${r.d ? html`<span class="small muted c-block">${r.d}</span>` : ''}</li>`)}</ol></section>`,
  members: (g, q) => { const t = (q.q || '').toLowerCase(); const ms = g.members.map(C.user).filter(Boolean).filter(u => !t || u.name.toLowerCase().includes(t));
    return html`<section class="card"><div class="hd stack"><h2 class="c-h2"><span class="num">${C.fmt.num(gCount(g))}</span> members</h2><form class="row c-search" data-submit="c.g.mq"><label class="sr" for="c-gmq">Search members</label><input id="c-gmq" class="input" type="search" name="q" value="${q.q || ''}" placeholder="Search members"><button class="btn" type="submit">Search</button></form></div>
      ${ms.length ? html`<ul class="list inset">${ms.map(u => html`<li>${C.avatar(u, 40)}<div class="grow"><h3 class="c-name"><a href="#/in/${u.id}">${u.id === ME() ? u.name + ' (you)' : u.name}</a></h3><div class="tiny muted ellipsis">${u.headline}</div></div>${g.admins.includes(u.id) ? html`<span class="badge blue">Admin</span>` : html`<span class="tiny muted">${C.degreeLabel(u.id)}</span>`}</li>`)}</ul>` : C.ui.empty('search', 'No members match', 'Try a different name.', html`<a class="btn" href="#/groups/${g.id}?tab=members">Clear Filters</a>`)}</section>`; },
  manage: (g, q) => { if (!gAdmin(g)) return html`<div class="card">${C.ui.empty('lock', 'Only admins can manage this group', '')}</div>`;
    const v = q.v === 'posts' ? 'posts' : q.v === 'settings' ? 'settings' : 'requests'; const qq = gQueue(g);
    return html`<div class="stack">${C.ui.seg([['requests', 'Join Requests', g.pending.length], ['posts', 'Pending Posts', qq.length], ['settings', 'Settings']], v, 'c.g.mv')}
      ${v === 'requests' ? html`<section class="card">${g.pending.length ? html`<div class="hd row between wrap"><h2 class="c-h2">${C.fmt.plural(g.pending.length, 'request')}</h2><button class="btn sm" data-act="c.g.req" data-g="${g.id}" data-id="all" data-v="approve">Approve All</button></div><ul class="list inset">${g.pending.map(r => { const u = C.user(r.user); return html`<li class="c-req">${C.avatar(u, 40)}<div class="grow"><h3 class="c-name"><a href="#/in/${u.id}">${u.name}</a></h3><div class="tiny muted ellipsis">${u.headline}</div>${r.note ? html`<p class="small c-note">${r.note}</p>` : ''}<div class="tiny muted">Requested ${C.fmt.ago(r.at)} ago · ${C.fmt.plural(C.mutuals(u.id).length, 'mutual connection')}</div></div><div class="row c-reqacts"><button class="btn sm" data-act="c.g.req" data-g="${g.id}" data-id="${r.id}" data-v="decline">Decline</button><button class="btn sm tinted" data-act="c.g.req" data-g="${g.id}" data-id="${r.id}" data-v="approve">Approve</button></div></li>`; })}</ul>` : C.ui.empty('check', 'No pending requests', 'New requests to join will appear here.')}</section>`
      : v === 'posts' ? html`<section class="card">${qq.length ? html`<ul class="list inset">${qq.map(x => { const u = C.user(x.author); return html`<li class="c-req">${C.avatar(u, 40)}<div class="grow"><h3 class="c-name"><a href="#/in/${u.id}">${u.name}</a></h3><div class="tiny muted">${C.fmt.ago(x.createdAt)} ago</div><p class="small c-note">${x.text}</p></div><div class="row c-reqacts"><button class="btn sm" data-act="c.g.qpost" data-id="${x.id}" data-v="decline">Decline</button><button class="btn sm tinted" data-act="c.g.qpost" data-id="${x.id}" data-v="approve">Approve</button></div></li>`; })}</ul>` : C.ui.empty('check', 'No posts to review', 'Posts from members will wait here when post approval is on.')}</section>`
      : html`<section class="card"><ul class="list"><li><label class="grow" for="gs-pa"><span class="c-block">Require post approval</span><span class="tiny muted">Admins review member posts before they appear</span></label><input id="gs-pa" class="switch" type="checkbox" role="switch" name="postApproval" data-change="c.g.setting" data-id="${g.id}" ${chk(g.postApproval)}></li>
        <li><label class="grow" for="gs-vis"><span class="c-block">Visibility</span><span class="tiny muted">Private groups need approval to join</span></label><select id="gs-vis" class="select c-rolesel" name="visibility" data-change="c.g.setting" data-id="${g.id}"><option value="public" ${sel(g.visibility === 'public')}>Public</option><option value="private" ${sel(g.visibility === 'private')}>Private</option></select></li></ul></section>`}</div>`; },
};
C.act('c.g.mv', el => C.setQuery({ v: el.dataset.v }));
C.act('c.g.mq', (f, e, d) => C.setQuery({ q: d.q }));

C.route('/groups/:id', { title: p => (C.get('groups', p.id) || {}).name || 'Group',
  render: (p, q) => { const g = C.get('groups', p.id); if (!g) return notFound('This group does not exist', 'It may have been deleted by its admins.');
    const nQ = g.pending.length + gQueue(g).length; const items = [['', 'Posts'], ['about', 'About'], ['members', 'Members']]; if (gAdmin(g)) items.push(['manage', 'Manage', nQ || '']);
    const tab = gTab[q.tab] && (q.tab !== 'manage' || gAdmin(g)) ? q.tab : 'posts';
    return html`<div class="stack s16"><div class="card c-hero"><div class="c-cover c-cover-sm" style="--c:${g.color}" aria-hidden="true"></div><div class="c-hero-bd">
      <div class="c-logo">${C.avatar(g, 80)}</div><h1>${g.name}</h1>
      <div class="row wrap small muted c-meta">${gBadge(g)}<span class="num">${C.fmt.num(gCount(g))} members</span>${gMember(g) ? html`<span>${people(g.members.filter(m => m !== ME()), 4, 24)}</span>` : ''}</div>
      <div class="row wrap c-hero-acts">${gMember(g) ? html`<button class="btn prominent" data-act="c.g.post" data-id="${g.id}">${icon('pen', 16)}Start a Post</button><button class="btn" data-act="c.g.invite" data-id="${g.id}">${icon('plus', 16)}Invite</button>` : gAction(g)}<button class="btn icon" data-act="c.g.more" data-id="${g.id}" aria-label="More actions" aria-haspopup="menu">${icon('more', 20)}</button></div></div>
      ${tabs('#/groups/' + g.id, items, tab === 'posts' ? '' : tab)}</div>
      <div class="l2"><div class="c-main">${gTab[tab](g, q)}</div><aside class="stack c-rail"><section class="card pad stack"><h2 class="c-h2">About</h2><p class="small clamp3">${g.desc}</p><a class="link-chev c-lc" href="#/groups/${g.id}?tab=about">Show All</a></section>
        <section class="card pad stack"><h2 class="c-h2">Rules</h2><ol class="c-rules small">${g.rules.slice(0, 4).map(r => html`<li>${r.t}</li>`)}</ol></section>
        <section class="card pad stack"><h2 class="c-h2">Admins</h2>${g.admins.map(C.user).filter(Boolean).map(u => html`<div class="row">${C.avatar(u, 32)}<span class="small"><a href="#/in/${u.id}">${u.name}</a></span></div>`)}</section></aside></div></div>`; } });
C.act('c.g.invite', el => { const g = C.get('groups', el.dataset.id); pickPeople({ title:'Invite to ' + g.name, ok:'Send Invitations', people: myConns().filter(u => !g.members.includes(u.id)),
  onDone: ids => { C.toast(C.fmt.plural(ids.length, 'invitation') + ' sent'); } }); });

/* ======================================================================
   E1 Events
   ====================================================================== */
const evAttending = e => e.attendees.includes(ME());
const evCount = e => e.attendees.length + (e.attendeeExtra || 0);
const evPast = e => e.start + e.mins * 60e3 < Date.now();
const evMine = e => e.organiser === ME();
const evTile = e => html`<span class="c-datetile" style="--c:${e.color}" aria-hidden="true"><span>${istMon.format(e.start)}</span><span class="num">${istDom.format(e.start)}</span></span>`;
const evFormat = e => e.format === 'online' ? html`<span class="badge blue">${icon('video', 12)}Online</span>` : html`<span class="badge">${icon('mappin', 12)}In person</span>`;
const evBtn = (e, cls = '') => evPast(e) ? html`<a class="btn ${cls}" href="#/events/${e.id}">View Event</a>` : evMine(e) ? html`<a class="btn ${cls}" href="#/events/${e.id}">Manage Event</a>` : evAttending(e)
  ? html`<button class="btn ${cls}" data-act="c.ev.rsvp" data-id="${e.id}" aria-pressed="true">${icon('check', 16)}Attending</button>`
  : html`<button class="btn tinted ${cls}" data-act="c.ev.rsvp" data-id="${e.id}" aria-pressed="false">Attend</button>`;
const evCard = e => { const o = actor(e.organiser);
  return html`<article class="card c-evcard"><div class="c-evband" style="--c:${e.color}" aria-hidden="true">${icon(e.format === 'online' ? 'video' : 'calendar', 28)}</div><div class="pad stack s8"><div class="tiny strong c-evtime">${fmtIST(e.start)}</div><h3 class="c-name clamp2"><a href="#/events/${e.id}">${e.name}</a></h3>
    <div class="small muted ellipsis">${e.format === 'online' ? 'Online' : e.city} · by ${o ? o.name : ''}</div><div class="row tiny muted">${people(e.attendees.filter(a => a !== ME()), 3, 20)}<span class="num">${C.fmt.compact(evCount(e))} attendees</span></div><div class="c-evact">${evBtn(e, 'sm')}</div></div></article>`; };
C.act('c.ev.ics', el => { const e = C.get('events', el.dataset.id); if (e) C.download(e.name.replace(/[^\w]+/g, '-') + '.ics', decodeURIComponent(ics(e).split(',').slice(1).join(',')), 'text/calendar'); });
C.act('c.ev.rsvp', el => { const e = C.get('events', el.dataset.id); if (!e) return;
  if (evAttending(e)) { e.attendees = e.attendees.filter(a => a !== ME()); C.save(); C.toast('You are no longer attending', () => { e.attendees.push(ME()); C.save(); }); }
  else { e.attendees.push(ME()); C.save(); C.toast('You are attending ' + e.name, () => { e.attendees = e.attendees.filter(a => a !== ME()); C.save(); }); }
  C.rerender(); });
const ics = e => { const f = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = s => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const s = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Circle//Events//EN','BEGIN:VEVENT','UID:' + e.id + '@circle.example','DTSTAMP:' + f(Date.now()),'DTSTART:' + f(e.start),'DTEND:' + f(e.start + e.mins * 60e3),'SUMMARY:' + esc(e.name),'DESCRIPTION:' + esc(e.desc),'LOCATION:' + esc(e.format === 'online' ? e.link : e.venue + ', ' + e.city),'END:VEVENT','END:VCALENDAR'].join('\r\n');
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(s); };

C.route('/events', { title:'Events',
  render: (p, q) => { const tab = ['mine','past'].includes(q.tab) ? q.tab : 'upcoming'; const all = C.col('events').slice();
    const up = all.filter(e => !evPast(e)).sort(C.by('start')), mine = all.filter(e => (evAttending(e) || evMine(e)) && !evPast(e)).sort(C.by('start')), past = all.filter(evPast).sort(C.by('start', -1));
    const list = { upcoming: up, mine, past }[tab]; const next = mine[0];
    return html`${head('Events', null, html`<button class="btn prominent" data-act="c.ev.create">${icon('plus', 16)}Create Event</button>`)}
    <div class="l2"><div class="stack">${C.ui.segLinks([['#/events', 'Upcoming', up.length], ['#/events?tab=mine', 'Your Events', mine.length], ['#/events?tab=past', 'Past', past.length]], tab === 'upcoming' ? '#/events' : '#/events?tab=' + tab)}
      ${list.length ? html`<div class="c-evgrid">${list.map(evCard)}</div>` : html`<div class="card">${C.ui.empty('calendar', tab === 'mine' ? 'You have no upcoming events' : 'No events here', tab === 'mine' ? 'Events you attend or host appear here.' : 'Check back soon.', tab === 'mine' ? html`<a class="btn prominent" href="#/events">Browse Events</a>` : '')}</div>`}</div>
      <aside class="stack c-rail">${next ? html`<section class="card pad stack"><h2 class="c-h2">Your next event</h2><div class="row top">${evTile(next)}<div class="grow"><h3 class="c-name"><a href="#/events/${next.id}">${next.name}</a></h3><div class="small muted">${fmtIST(next.start)}</div></div></div></section>` : ''}
        <section class="card pad stack"><h2 class="c-h2">Host an event</h2><p class="small muted">Bring people together online or in person. Invite your connections and share updates with attendees.</p><div><button class="btn tinted sm" data-act="c.ev.create">Create Event</button></div></section></aside></div>`; } });

C.act('c.ev.create', () => { let speakers = [];
  const tomorrow = istISO.format(Date.now() + D);
  C.dialog({ title:'Create an event', size:'wide', body: html`<form id="c-evform" class="stack s16">
    <fieldset class="c-fs stack s8"><legend class="lbl">Event type</legend><div class="seg c-evfmt" role="radiogroup"><label><input class="sr" type="radio" name="format" value="online" checked><span>Online</span></label><label><input class="sr" type="radio" name="format" value="in-person"><span>In person</span></label></div></fieldset>
    <div class="form-grid"><div class="field full"><label for="ef-name">Event name</label><input id="ef-name" class="input" name="name" required maxlength="75" autofocus></div>
      <div class="field"><label for="ef-date">Start date</label><input id="ef-date" class="input" type="date" name="date" required value="${tomorrow}" min="${istISO.format(Date.now())}"></div>
      <div class="field"><label for="ef-time">Start time (IST)</label><input id="ef-time" class="input" type="time" name="time" required value="18:30"></div>
      <div class="field"><label for="ef-mins">Duration</label><select id="ef-mins" class="select" name="mins">${[[30,'30 minutes'],[60,'1 hour'],[90,'1.5 hours'],[120,'2 hours'],[240,'4 hours'],[480,'Full day']].map(([v, l]) => html`<option value="${v}" ${sel(v === 60)}>${l}</option>`)}</select></div>
      <div class="field"><label for="ef-tz">Timezone</label><input id="ef-tz" class="input" value="(UTC+05:30) India Standard Time" readonly></div>
      <div class="field full c-online"><label for="ef-link">Event link</label><input id="ef-link" class="input" name="link" type="url" placeholder="https://"><span class="hint">Shown only to attendees.</span></div>
      <div class="field c-inperson hide"><label for="ef-venue">Venue</label><input id="ef-venue" class="input" name="venue" placeholder="Building, street"></div>
      <div class="field c-inperson hide"><label for="ef-city">City</label><input id="ef-city" class="input" name="city" value="Bengaluru, Karnataka"></div>
      <div class="field full"><label for="ef-desc">Description</label><textarea id="ef-desc" class="textarea" name="desc" required placeholder="What should attendees know?"></textarea></div>
      <div class="field full"><span class="lbl">Speakers</span><div class="row wrap c-speakers"><span class="small muted">No speakers added</span></div><div><button class="btn sm" type="button" data-speakers>${icon('plus', 14)}Add Speakers</button></div></div></div></form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" type="submit" form="c-evform">Create Event</button>`,
    onMount: (root, close) => { const form = C.qs('form', root);
      const paintSp = () => { C.qs('.c-speakers', root).innerHTML = speakers.length ? C._v(speakers.map(id => html`<span class="chip">${C.avatar(C.user(id), 20, { ring:false })}${C.user(id).name}</span>`)) : '<span class="small muted">No speakers added</span>'; };
      form.addEventListener('change', e => { if (e.target.name === 'format') { const on = e.target.value === 'online'; C.qsa('.c-online', root).forEach(x => x.classList.toggle('hide', !on)); C.qsa('.c-inperson', root).forEach(x => x.classList.toggle('hide', on)); } });
      C.qs('[data-speakers]', root).onclick = () => pickPeople({ title:'Add speakers', ok:'Add Speakers', people: myConns(), onDone: ids => { speakers = ids; paintSp(); } });
      form.addEventListener('submit', ev => { ev.preventDefault(); const d = Object.fromEntries(new FormData(form)); const start = Date.parse(d.date + 'T' + d.time + ':00+05:30');
        if (!(start > Date.now())) { C.toast('Choose a start time in the future'); return; }
        if (d.format === 'in-person' && !d.venue.trim()) { C.qs('#ef-venue', root).setAttribute('aria-invalid', 'true'); C.qs('#ef-venue', root).focus(); return; }
        const e = C.insert('events', { kind:'event', name:d.name.trim(), format:d.format, start, mins:+d.mins, organiser:ME(), venue:d.venue || '', city: d.format === 'online' ? 'Online' : d.city, link:d.link || 'https://live.circle.example/' + C.uid('ev'), desc:d.desc.trim(), color: SWATCH[C.hash(d.name) % SWATCH.length], speakers, attendees:[ME()], attendeeExtra:0, invited:[] });
        C.audit('event.create', e.name); close(); C.toast('Event created'); C.go('#/events/' + e.id); }); } }); });

C.route('/events/:id', { title: p => (C.get('events', p.id) || {}).name || 'Event',
  render: (p, q) => { const e = C.get('events', p.id); if (!e) return notFound('This event does not exist', 'It may have been cancelled.');
    const o = actor(e.organiser); const att = e.attendees.map(C.user).filter(Boolean); const tab = q.tab === 'attendees' ? 'attendees' : '';
    const t = (q.q || '').toLowerCase(); const attShown = att.filter(u => !t || u.name.toLowerCase().includes(t));
    return html`<div class="stack s16"><div class="card c-hero"><div class="c-evhero" style="--c:${e.color}" aria-hidden="true">${icon(e.format === 'online' ? 'video' : 'calendar', 44)}</div><div class="c-hero-bd c-evhd">
      <div class="row top c-evtitle">${evTile(e)}<div class="grow stack s4"><div class="small strong c-evtime">${fmtISTRange(e.start, e.mins)}</div><h1>${e.name}</h1><div class="small muted">Event by <a href="${actorHref(e.organiser)}">${o ? o.name : ''}</a></div></div></div>
      <div class="row wrap small muted c-meta">${evFormat(e)}<span>${e.format === 'online' ? 'Online event' : e.venue + ', ' + e.city}</span><span class="num">${C.fmt.num(evCount(e))} attendees</span>${evPast(e) ? html`<span class="badge">Ended</span>` : ''}</div>
      <div class="row wrap c-hero-acts">${evPast(e) ? '' : evMine(e) ? html`<span class="badge blue">You are hosting</span>` : evAttending(e) ? html`<button class="btn" data-act="c.ev.rsvp" data-id="${e.id}" aria-pressed="true">${icon('check', 16)}Attending</button>` : html`<button class="btn prominent" data-act="c.ev.rsvp" data-id="${e.id}" aria-pressed="false">Attend</button>`}
        ${evPast(e) ? '' : html`<button class="btn" data-act="c.ev.invite" data-id="${e.id}">${icon('users', 16)}Invite</button><button class="btn" data-act="c.ev.ics" data-id="${e.id}">${icon('calendar', 16)}Add to Calendar</button>`}
        <button class="btn" data-act="c.ev.share" data-id="${e.id}">${icon('send', 16)}Share</button></div></div>
      ${tabs('#/events/' + e.id, [['', 'Details'], ['attendees', 'Attendees', C.fmt.compact(evCount(e))]], tab)}</div>
      <div class="l2"><div class="c-main">${tab === 'attendees'
        ? html`<section class="card"><div class="hd stack"><h2 class="c-h2">Attendees</h2><form class="row c-search" data-submit="c.ev.aq"><label class="sr" for="c-evq">Search attendees</label><input id="c-evq" class="input" type="search" name="q" value="${q.q || ''}" placeholder="Search attendees"><button class="btn" type="submit">Search</button></form></div>
          ${attShown.length ? html`<ul class="list inset">${attShown.map(u => html`<li>${C.avatar(u, 40)}<div class="grow"><h3 class="c-name"><a href="#/in/${u.id}">${u.id === ME() ? u.name + ' (you)' : u.name}</a></h3><div class="tiny muted ellipsis">${u.headline}</div></div><span class="tiny muted">${C.degreeLabel(u.id)}</span></li>`)}</ul><p class="pad small muted">And <span class="num">${C.fmt.num(e.attendeeExtra || 0)}</span> others outside your network.</p>` : C.ui.empty('search', 'No attendees match', 'Try a different name.', html`<a class="btn" href="#/events/${e.id}?tab=attendees">Clear Filters</a>`)}</section>`
        : html`<div class="stack"><section class="card pad stack"><h2 class="c-h2">About</h2><p>${e.desc}</p></section>
          ${e.speakers.length ? html`<section class="card"><div class="hd"><h2 class="c-h2">Speakers</h2></div><ul class="list inset">${e.speakers.map(C.user).filter(Boolean).map(u => html`<li>${C.avatar(u, 48)}<div class="grow"><h3 class="c-name"><a href="#/in/${u.id}">${u.name}</a></h3><div class="small muted ellipsis">${u.headline}</div></div></li>`)}</ul></section>` : ''}
          ${e.invited.length ? html`<section class="card pad stack"><h2 class="c-h2">You invited</h2><div class="row wrap">${people(e.invited, 12, 32)}<span class="small muted">${C.fmt.plural(e.invited.length, 'connection')}</span></div></section>` : ''}</div>`}</div>
      <aside class="stack c-rail"><section class="card pad stack"><h2 class="c-h2">Details</h2><dl class="c-dl"><dt>${icon('clock', 18)}<span class="sr">When</span></dt><dd>${fmtISTRange(e.start, e.mins)}</dd>
        <dt>${icon(e.format === 'online' ? 'video' : 'mappin', 18)}<span class="sr">Where</span></dt><dd>${e.format === 'online' ? (evAttending(e) || evMine(e) ? html`<a href="${e.link}" target="_blank" rel="noopener">Join link</a>` : 'Link visible to attendees') : e.venue + ', ' + e.city}</dd>
        <dt>${icon('users', 18)}<span class="sr">Attendees</span></dt><dd><span class="num">${C.fmt.num(evCount(e))}</span> attending</dd></dl></section>
        <section class="card pad stack"><h2 class="c-h2">Organiser</h2><div class="row">${C.avatar(o, 48)}<div class="grow"><h3 class="c-name"><a href="${actorHref(e.organiser)}">${o ? o.name : ''}</a></h3><div class="tiny muted clamp2">${sub(o)}</div></div></div></section></aside></div></div>`; } });
C.act('c.ev.aq', (f, ev, d) => C.setQuery({ q: d.q }));
C.act('c.ev.share', el => copyLink('#/events/' + el.dataset.id));
C.act('c.ev.invite', el => { const e = C.get('events', el.dataset.id); const skip = new Set(e.attendees.concat(e.invited));
  pickPeople({ title:'Invite connections', ok:'Send Invitations', note:'Invite up to 1,000 connections per week.', people: myConns().filter(u => !skip.has(u.id)),
    onDone: ids => { e.invited.push(...ids); C.save(); C.audit('event.invite', e.name + ': ' + ids.length + ' invited'); C.toast(C.fmt.plural(ids.length, 'invitation') + ' sent', () => { e.invited = e.invited.filter(x => !ids.includes(x)); C.save(); }); C.rerender(); } }); });

/* ======================================================================
   NL1 Newsletters + articles
   ====================================================================== */
const nlSubbed = n => n.subscribers.includes(ME());
const nlMine = n => n.author === ME();
const nlCount = n => n.subscribers.length + (n.subExtra || 0);
const nlArticles = n => C.where('articles', a => a.newsletter === n.id && a.status === 'published').sort(C.by('createdAt', -1));
const nlBtn = (n, cls = '') => nlMine(n) ? html`<a class="btn tinted ${cls}" href="#/article/new?nl=${n.id}">${icon('pen', 16)}Write Edition</a>` : nlSubbed(n)
  ? html`<button class="btn ${cls}" data-act="c.nl.sub" data-id="${n.id}" aria-pressed="true">${icon('check', 16)}Subscribed</button>`
  : html`<button class="btn tinted ${cls}" data-act="c.nl.sub" data-id="${n.id}" aria-pressed="false">Subscribe</button>`;
const nlAv = (n, size) => C.avatar({ id:n.id, name:n.name, color:n.color, kind:'company' }, size);
const nlRow = n => { const a = actor(n.author);
  return html`<li class="c-grow">${nlAv(n, 56)}<div class="grow stack s4"><h3 class="c-name"><a href="#/newsletter/${n.id}">${n.name}</a></h3><div class="small muted">${a ? a.name : ''} · ${n.cadence}</div><p class="small muted clamp2">${n.desc}</p><div class="tiny muted num">${C.fmt.compact(nlCount(n))} subscribers</div></div><div class="c-grow-act">${nlBtn(n, 'sm')}</div></li>`; };
C.act('c.nl.sub', el => { const n = C.get('newsletters', el.dataset.id); if (!n) return;
  if (nlSubbed(n)) { n.subscribers = n.subscribers.filter(x => x !== ME()); C.save(); C.toast('Unsubscribed from ' + n.name, () => { n.subscribers.push(ME()); C.save(); }); }
  else { n.subscribers.push(ME()); C.save(); C.toast('Subscribed to ' + n.name + '. New editions arrive in your notifications.', () => { n.subscribers = n.subscribers.filter(x => x !== ME()); C.save(); }); }
  C.rerender(); });
C.act('c.nl.create', () => C.dialog({ title:'Create a newsletter', body: html`<form id="c-nlform" class="stack s16">
    <div class="field"><label for="nf-name">Newsletter title</label><input id="nf-name" class="input" name="name" required maxlength="30" autofocus><span class="hint">Up to 30 characters.</span></div>
    <div class="field"><label for="nf-cad">How often do you want to publish?</label><select id="nf-cad" class="select" name="cadence">${['Daily','Weekly','Biweekly','Monthly'].map(c => html`<option ${sel(c === 'Weekly')}>${c}</option>`)}</select></div>
    <div class="field"><label for="nf-desc">Description</label><textarea id="nf-desc" class="textarea" name="desc" required maxlength="300" placeholder="What will your newsletter be about?"></textarea></div></form>`,
  foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" type="submit" form="c-nlform">Create Newsletter</button>`,
  onMount: (root, close) => C.qs('form', root).addEventListener('submit', e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    const n = C.insert('newsletters', { name:d.name.trim(), desc:d.desc.trim(), cadence:d.cadence, author:ME(), color: SWATCH[C.hash(d.name) % SWATCH.length], subscribers:[], subExtra:0 });
    close(); C.toast('Newsletter created'); C.go('#/newsletter/' + n.id); }) }));

C.route('/newsletters', { title:'Newsletters',
  render: (p, q) => { const tab = ['discover','mine'].includes(q.tab) ? q.tab : 'subscribed'; const all = C.col('newsletters');
    const lists = { subscribed: all.filter(nlSubbed), discover: all.filter(n => !nlSubbed(n) && !nlMine(n)).sort((a, b) => nlCount(b) - nlCount(a)), mine: all.filter(nlMine) };
    const list = lists[tab]; const recent = C.col('articles').filter(a => a.status === 'published' && lists.subscribed.some(n => n.id === a.newsletter)).sort(C.by('createdAt', -1)).slice(0, 4);
    return html`${head('Newsletters', null, html`<button class="btn prominent" data-act="c.nl.create">${icon('plus', 16)}Create Newsletter</button>`)}
    <div class="l2"><div class="stack">${C.ui.segLinks([['#/newsletters', 'Subscribed', lists.subscribed.length], ['#/newsletters?tab=discover', 'Discover', lists.discover.length], ['#/newsletters?tab=mine', 'Yours', lists.mine.length]], tab === 'subscribed' ? '#/newsletters' : '#/newsletters?tab=' + tab)}
      <section class="card">${list.length ? html`<ul class="list c-glist">${list.map(nlRow)}</ul>` : tab === 'mine' ? C.ui.empty('doc', 'You have not started a newsletter', 'Share your expertise on a regular cadence and grow a subscriber base.', html`<button class="btn prominent" data-act="c.nl.create">Create Newsletter</button>`) : C.ui.empty('doc', tab === 'subscribed' ? 'No subscriptions yet' : 'You are subscribed to everything', tab === 'subscribed' ? 'Subscribe to newsletters to get new editions in your notifications.' : 'Check back for new newsletters.', tab === 'subscribed' ? html`<a class="btn prominent" href="#/newsletters?tab=discover">Discover Newsletters</a>` : '')}</section></div>
      <aside class="stack c-rail"><section class="card"><div class="hd"><h2 class="c-h2">Latest editions</h2></div>${recent.length ? html`<ul class="list">${recent.map(a => html`<li><div class="grow stack s4"><h3 class="c-name clamp2"><a href="#/article/${a.id}">${a.title}</a></h3><div class="tiny muted">${(C.get('newsletters', a.newsletter) || {}).name} · ${C.fmt.date(a.createdAt)}</div></div></li>`)}</ul>` : html`<p class="pad small muted">Editions from your subscriptions appear here.</p>`}</section></aside></div>`; } });

C.route('/newsletter/:id', { title: p => (C.get('newsletters', p.id) || {}).name || 'Newsletter',
  render: (p) => { const n = C.get('newsletters', p.id); if (!n) return notFound('This newsletter does not exist', 'It may have been removed.'); const a = actor(n.author); const arts = nlArticles(n);
    return html`<div class="l2"><div class="stack s16"><section class="card pad stack c-nlhead"><div class="row top wrap">${nlAv(n, 72)}<div class="grow stack s4"><div class="eyebrow">Newsletter · ${n.cadence}</div><h1>${n.name}</h1><p class="muted">${n.desc}</p>
        <div class="row small">${C.avatar(a, 24, { ring:false })}<span>By <a href="${actorHref(n.author)}">${a ? a.name : ''}</a></span><span class="muted">| <span class="num">${C.fmt.num(nlCount(n))}</span> subscribers</span></div></div></div>
        <div class="row wrap">${nlBtn(n)}<button class="btn" data-act="c.nl.share" data-id="${n.id}">${icon('send', 16)}Share</button></div></section>
      <section class="card"><div class="hd"><h2 class="c-h2">${C.fmt.plural(arts.length, 'edition')}</h2></div>${arts.length ? html`<ul class="list c-editions">${arts.map(x => html`<li><div class="grow stack s4"><h3 class="c-name"><a href="#/article/${x.id}">${x.title}</a></h3><p class="small muted clamp2">${x.subtitle}</p><div class="tiny muted">${C.fmt.date(x.createdAt)} · ${x.minutes} min read · <span class="num">${C.fmt.plural(x.likes.length + x.likeExtra, 'like')}</span></div></div></li>`)}</ul>`
        : C.ui.empty('doc', 'No editions yet', nlMine(n) ? 'Write your first edition. Subscribers get notified when you publish.' : 'The first edition is on its way.', nlMine(n) ? html`<a class="btn prominent" href="#/article/new?nl=${n.id}">Write Edition</a>` : '')}</section></div>
      <aside class="stack c-rail"><section class="card pad stack"><h2 class="c-h2">About the author</h2><div class="row">${C.avatar(a, 48)}<div class="grow"><h3 class="c-name"><a href="${actorHref(n.author)}">${a ? a.name : ''}</a></h3><div class="tiny muted clamp2">${sub(a)}</div></div></div></section></aside></div>`; } });
C.act('c.nl.share', el => copyLink('#/newsletter/' + el.dataset.id));

C.route('/article/new', { title:'Write an article',
  render: (p, q) => { const mine = C.col('newsletters').filter(nlMine); const d = C.db.meta.cDraft || {};
    if (!mine.length) return html`${head('Write an edition', 'Newsletters')}<div class="card">${C.ui.empty('doc', 'Create a newsletter first', 'Editions are published to a newsletter your subscribers follow.', html`<button class="btn prominent" data-act="c.nl.create">Create Newsletter</button>`)}</div>`;
    const nl = q.nl && mine.some(n => n.id === q.nl) ? q.nl : (d.nl || mine[0].id);
    return html`<form class="c-writer stack s16" data-submit="c.ar.publish"><div class="page-head"><div class="stack s4"><div class="eyebrow">New edition</div><h1>Write an edition</h1></div><div class="row wrap"><span class="small muted c-saved" aria-live="polite">${d.title || d.body ? 'Draft saved' : ''}</span><a class="btn" href="#/newsletter/${nl}">Cancel</a><button class="btn prominent" type="submit">Publish</button></div></div>
      <div class="card pad stack s16 c-paper"><div class="field"><label for="aw-nl">Publish to</label><select id="aw-nl" class="select" name="nl" data-change="c.ar.draft">${mine.map(n => html`<option value="${n.id}" ${sel(n.id === nl)}>${n.name}</option>`)}</select></div>
        <label class="sr" for="aw-title">Title</label><input id="aw-title" class="c-wtitle" name="title" required maxlength="150" placeholder="Title" value="${d.title || ''}" data-input="c.ar.draft">
        <label class="sr" for="aw-sub">Subtitle</label><input id="aw-sub" class="c-wsub" name="subtitle" maxlength="200" placeholder="Add a subtitle" value="${d.subtitle || ''}" data-input="c.ar.draft">
        <label class="sr" for="aw-body">Article body</label><textarea id="aw-body" class="c-wbody" name="body" required placeholder="Write here. Leave a blank line between paragraphs." data-input="c.ar.draft">${d.body || ''}</textarea>
        <div class="tiny muted c-wcount num">${C.fmt.plural(String(d.body || '').split(/\s+/).filter(Boolean).length, 'word')}</div></div></form>`; } });
const saveDraft = C.debounce(() => { const f = C.qs('.c-writer'); if (!f) return; const d = Object.fromEntries(new FormData(f)); C.db.meta.cDraft = d; C.save(); const s = C.qs('.c-saved'); if (s) s.textContent = 'Draft saved'; const w = C.qs('.c-wcount'); if (w) w.textContent = C.fmt.plural(d.body.split(/\s+/).filter(Boolean).length, 'word'); }, 400);
C.act('c.ar.draft', () => saveDraft());
C.act('c.ar.publish', (f, ev, d) => { if (!d.title.trim() || !d.body.trim()) return; const n = C.get('newsletters', d.nl);
  const body = d.body.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean); const words = d.body.split(/\s+/).length;
  const a = C.insert('articles', { newsletter:d.nl, author:ME(), title:d.title.trim(), subtitle:d.subtitle.trim(), body, minutes: Math.max(1, Math.round(words / 220)), likes:[], likeExtra:0, status:'published' });
  delete C.db.meta.cDraft; C.save(); C.notify({ type:'article', actor:ME(), text:'Your edition "' + a.title + '" was sent to ' + C.fmt.plural(nlCount(n), 'subscriber'), ref:a.id, kind:'posts' });
  C.toast('Edition published to ' + n.name); C.go('#/article/' + a.id); });

C.route('/article/:id', { title: p => (C.get('articles', p.id) || {}).title || 'Article',
  render: (p) => { const a = C.get('articles', p.id); if (!a) return notFound('This article does not exist', 'It may have been removed by the author.');
    const n = C.get('newsletters', a.newsletter); const au = actor(a.author); const liked = a.likes.includes(ME()); const cms = C.where('articleComments', c => c.article === a.id).sort(C.by('createdAt'));
    const more = n ? nlArticles(n).filter(x => x.id !== a.id).slice(0, 3) : [];
    return html`<article class="c-article">
      <header class="stack s16 c-arhead">${n ? html`<div class="row wrap c-arnl">${nlAv(n, 28)}<span class="strong"><a href="#/newsletter/${n.id}">${n.name}</a></span><span class="muted small">${n.cadence} newsletter</span>${!nlMine(n) ? nlBtn(n, 'sm') : ''}</div>` : ''}
        <h1>${a.title}</h1>${a.subtitle ? html`<p class="c-arsub">${a.subtitle}</p>` : ''}
        <div class="row c-arauthor">${C.avatar(au, 44)}<div class="grow"><div class="strong"><a href="${actorHref(a.author)}">${au ? au.name : ''}</a></div><div class="tiny muted">${C.fmt.date(a.createdAt)} · ${a.minutes} min read</div></div></div></header>
      <div class="c-arbody">${a.body.map(para => html`<p>${para}</p>`)}</div>
      <div class="row between wrap c-arbar"><div class="row"><button class="btn ${liked ? 'tinted' : ''}" data-act="c.ar.like" data-id="${a.id}" aria-pressed="${pressed(liked)}">${icon('thumb', 18)}${liked ? 'Liked' : 'Like'}</button><span class="small muted num">${C.fmt.plural(a.likes.length + a.likeExtra, 'like')} · ${C.fmt.plural(cms.length, 'comment')}</span></div><button class="btn" data-act="c.ar.share" data-id="${a.id}">${icon('send', 16)}Share</button></div>
      <section class="stack c-comments" aria-label="Comments"><h2 class="c-h2">Comments</h2>
        <form class="row top c-cform" data-submit="c.ar.comment" data-id="${a.id}">${C.avatar(C.me(), 36)}<div class="grow stack s8"><label class="sr" for="ar-c">Add a comment</label><textarea id="ar-c" class="textarea c-ctext" name="text" required placeholder="Add a comment"></textarea><div><button class="btn prominent sm" type="submit">Post Comment</button></div></div></form>
        ${cms.length ? cms.map(c => { const u = C.user(c.author); return html`<div class="row top c-cm">${C.avatar(u, 36)}<div class="grow c-cmb"><div class="row between"><span class="strong small"><a href="#/in/${u.id}">${u.name}</a></span><span class="tiny muted">${C.fmt.ago(c.createdAt)}</span></div><div class="tiny muted ellipsis">${u.headline}</div><p class="small c-cmt">${c.text}</p></div></div>`; }) : html`<p class="small muted">Be the first to comment.</p>`}</section>
      ${more.length ? html`<section class="stack c-more"><h2 class="c-h2">More from ${n.name}</h2><ul class="list card">${more.map(x => html`<li><div class="grow"><h3 class="c-name"><a href="#/article/${x.id}">${x.title}</a></h3><div class="tiny muted">${C.fmt.date(x.createdAt)} · ${x.minutes} min read</div></div></li>`)}</ul></section>` : ''}</article>`; } });
C.act('c.ar.like', el => { const a = C.get('articles', el.dataset.id); if (a.likes.includes(ME())) a.likes = a.likes.filter(x => x !== ME()); else a.likes.push(ME()); C.save(); C.rerender(); });
C.act('c.ar.share', el => copyLink('#/article/' + el.dataset.id));
C.act('c.ar.comment', (f, ev, d) => { if (!d.text.trim()) return; C.insert('articleComments', { article: f.dataset.id, author:ME(), text:d.text.trim() }); C.col('articleComments').sort(C.by('createdAt')); C.save(); C.toast('Comment posted'); C.rerender(); });

/* ======================================================================
   L1 Learning
   ====================================================================== */
const crVideos = c => c.chapters.flatMap(ch => ch.videos);
const crDur = c => sum(crVideos(c).map(v => v.dur));
const crProg = c => C.col('learnProgress').find(p => p.course === c.id);
const crPct = c => { const p = crProg(c); return p ? Math.round(p.done.length / crVideos(c).length * 100) : 0; };
const durBand = s => s < 3600 ? 'short' : s <= 3 * 3600 ? 'medium' : 'long';
const crThumb = (c, big) => html`<div class="c-crthumb ${big ? 'big' : ''}" style="--c:${c.color}" aria-hidden="true">${icon('play', big ? 32 : 22)}<span class="c-crdur num">${dur(crDur(c))}</span></div>`;
const crCard = c => { const pct = crPct(c); return html`<article class="card c-crcard">${crThumb(c)}<div class="pad stack s8"><div class="tiny muted">Course · ${c.level}</div><h3 class="c-name clamp2"><a href="#/learning/course/${c.id}">${c.title}</a></h3><div class="small muted ellipsis">${c.instructor.name}</div>
  ${pct ? html`<div class="stack s4"><div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><span style="width:${pct}%"></span></div><div class="tiny muted num">${pct === 100 ? 'Completed' : pct + '% complete'}</div></div>` : html`<div class="tiny muted num">${C.fmt.compact(c.learners)} learners · ${c.rating} rating</div>`}</div></article>`; };

C.route('/learning', { title:'Learning',
  render: (p, q) => { const cs = C.col('courses'); const mySkills = (C.me().skills || []).map(s => s.name);
    const going = C.col('learnProgress').slice().sort(C.by('lastAt', -1)).map(pg => C.get('courses', pg.course)).filter(c => c && crPct(c) < 100);
    const rec = cs.filter(c => !crProg(c) && c.skills.some(s => mySkills.includes(s))).slice(0, 4);
    const skills = [...new Set(cs.flatMap(c => c.skills))].sort();
    const f = cs.filter(c => (!q.skill || c.skills.includes(q.skill)) && (!q.level || c.level === q.level) && (!q.dur || durBand(crDur(c)) === q.dur));
    const filtered = q.skill || q.level || q.dur;
    return html`${head('Learning', null, C.ui.segLinks([['#/learning', 'Home'], ['#/learning/paths', 'Learning Paths']], '#/learning'))}
    <div class="stack s24">${going.length ? html`<section class="stack"><div class="row between"><h2 class="c-h2">Continue learning</h2></div><div class="c-crgrid">${going.map(c => { const pg = crProg(c); const v = crVideos(c).find(x => x.id === pg.current) || crVideos(c)[0];
        return html`<article class="card c-crcard">${crThumb(c)}<div class="pad stack s8"><h3 class="c-name clamp2"><a href="#/learning/course/${c.id}">${c.title}</a></h3><div class="small muted ellipsis">Up next: ${v.title}</div><div class="bar" role="progressbar" aria-valuenow="${crPct(c)}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress for ${c.title}"><span style="width:${crPct(c)}%"></span></div><div class="row between"><span class="tiny muted num">${crPct(c)}% complete</span><a class="btn sm tinted" href="#/learning/course/${c.id}">Resume</a></div></div></article>`; })}</div></section>` : ''}
      ${rec.length ? html`<section class="stack"><div class="stack s4"><h2 class="c-h2">Recommended for you</h2><p class="small muted">Based on your skills: ${mySkills.slice(0, 4).join(', ')}</p></div><div class="c-crgrid">${rec.map(crCard)}</div></section>` : ''}
      <section class="stack"><h2 class="c-h2">Browse the catalogue</h2>
        <form class="card pad c-filters" data-submit="c.lr.filter"><div class="field"><label for="lf-skill">Skill</label><select id="lf-skill" class="select" name="skill" data-change="c.lr.f"><option value="">All skills</option>${skills.map(s => html`<option ${sel(s === q.skill)}>${s}</option>`)}</select></div>
          <div class="field"><label for="lf-dur">Duration</label><select id="lf-dur" class="select" name="dur" data-change="c.lr.f"><option value="">Any length</option><option value="short" ${sel(q.dur === 'short')}>Under 1 hour</option><option value="medium" ${sel(q.dur === 'medium')}>1 to 3 hours</option><option value="long" ${sel(q.dur === 'long')}>Over 3 hours</option></select></div>
          <div class="field"><label for="lf-level">Level</label><select id="lf-level" class="select" name="level" data-change="c.lr.f"><option value="">All levels</option>${['Beginner','Intermediate','Advanced'].map(l => html`<option ${sel(l === q.level)}>${l}</option>`)}</select></div>
          <div class="c-fclear">${filtered ? html`<a class="btn" href="#/learning">Clear Filters</a>` : ''}</div></form>
        <div class="small muted num" aria-live="polite">${C.fmt.plural(f.length, 'course')}</div>
        ${f.length ? html`<div class="c-crgrid">${f.map(crCard)}</div>` : html`<div class="card">${C.ui.empty('search', 'No courses match these filters', 'Try another skill, length or level.', html`<a class="btn prominent" href="#/learning">Clear Filters</a>`)}</div>`}</section></div>`; } });
C.act('c.lr.f', el => { const f = el.form; const d = Object.fromEntries(new FormData(f)); C.setQuery({ skill: d.skill, dur: d.dur, level: d.level }); });
C.act('c.lr.filter', (f, ev, d) => C.setQuery(d));

C.route('/learning/paths', { title:'Learning paths',
  render: () => html`${head('Learning paths', 'Learning', C.ui.segLinks([['#/learning', 'Home'], ['#/learning/paths', 'Learning Paths']], '#/learning/paths'))}
    <div class="stack">${C.col('learningPaths').map(lp => { const cs = lp.courses.map(id => C.get('courses', id)).filter(Boolean); const done = cs.filter(c => crPct(c) === 100).length; const total = sum(cs.map(crDur)); const next = cs.find(c => crPct(c) < 100) || cs[0]; const pct = Math.round(sum(cs.map(crPct)) / cs.length);
      return html`<section class="card c-path"><div class="pad row top wrap">${thumb(lp.color, 'layers')}<div class="grow stack s4"><div class="tiny muted">Learning path · ${C.fmt.plural(cs.length, 'course')} · ${dur(total)}</div><h2 class="c-h2">${lp.title}</h2><p class="small muted">${lp.desc}</p>
        <div class="stack s4 c-pathbar"><div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress for ${lp.title}"><span style="width:${pct}%"></span></div><div class="tiny muted num">${done} of ${cs.length} courses complete</div></div></div>
        <a class="btn ${pct ? 'tinted' : 'prominent'}" href="#/learning/course/${next.id}">${pct ? 'Continue Path' : 'Start Path'}</a></div>
        <ol class="list c-pathlist">${cs.map((c, i) => html`<li><span class="c-step num ${crPct(c) === 100 ? 'done' : ''}" aria-hidden="true">${crPct(c) === 100 ? icon('check', 14) : i + 1}</span><div class="grow"><h3 class="c-name"><a href="#/learning/course/${c.id}">${c.title}</a></h3><div class="tiny muted">${c.level} · ${dur(crDur(c))}${crPct(c) ? ' · ' + crPct(c) + '% complete' : ''}</div></div></li>`)}</ol></section>`; })}</div>` });

/* course player */
const player = { timer:null, playing:false };
const stopPlayer = () => { if (player.timer) clearInterval(player.timer); player.timer = null; player.playing = false; };
C.hooks.afterRender.push(() => { if (player.playing) stopPlayer(); });
const ensureProg = c => crProg(c) || C.insert('learnProgress', { course:c.id, done:[], current: crVideos(c)[0].id, pos:{}, notes:[], startedAt: Date.now(), lastAt: Date.now() });
const transcript = (c, v) => { const r = prng(v.id); const lines = ['In this video, we look at ' + v.title.toLowerCase() + ' in ' + c.skills[0] + '.', 'Let us start with a simple example from a real product team.', 'Notice how the first step is to write down the question you want to answer.', 'Many teams skip this, and it costs them weeks later.', 'Here is a framework you can reuse: define, measure, decide and review.', 'Try this on a problem from your own work before the next video.', 'In the next video, we will build on this with a worked example.'];
  const n = Math.max(4, Math.min(lines.length, Math.round(v.dur / 60))); return lines.slice(0, n).map((t, i) => [Math.round(i * v.dur / n + r() * 4), t]); };
const certDialog = (c) => { const me = C.me(); const pg = crProg(c); const added = (me.certs || []).some(x => x.courseId === c.id); const cid = 'CL-' + (C.hash(c.id + me.id) % 1e8).toString(36).toUpperCase();
  C.dialog({ title:'Certificate of completion', size:'wide', body: html`<div class="c-cert"><div class="row between"><span class="row strong">${icon('award', 22)}Circle Learning</span><span class="tiny muted mono">${cid}</span></div>
      <div class="stack s8 c-cert-bd"><div class="small muted">This certifies that</div><div class="c-cert-name">${me.name}</div><div class="small muted">has completed the course</div><div class="c-cert-course">${c.title}</div><div class="small muted">${C.fmt.date(pg.completedAt || Date.now())} · ${dur(crDur(c))} · Taught by ${c.instructor.name}</div></div>
      <div class="row wrap c-cert-skills">${c.skills.map(s => html`<span class="chip">${s}</span>`)}</div></div>`,
    foot: html`<button class="btn" data-close>Close</button>${added ? html`<a class="btn tinted" href="#/in/me">${icon('check', 16)}Added to Profile</a>` : html`<button class="btn prominent" data-add>${icon('plus', 16)}Add to Profile</button>`}`,
    onMount: (root, close) => { const b = C.qs('[data-add]', root); if (b) b.onclick = () => { me.certs = me.certs || []; const cert = { id: C.uid('ce'), name: c.title, org:'Circle Learning', year: new Date().getFullYear(), credentialId: cid, courseId: c.id, skills: c.skills.slice() }; me.certs.push(cert); C.save(); C.audit('learning.cert.add', c.title); close();
      C.toast('Certificate added to your profile', () => { me.certs = me.certs.filter(x => x.id !== cert.id); C.save(); }); C.rerender(); }; } }); };
const markDone = (c, vid, silent) => { const pg = ensureProg(c); if (!pg.done.includes(vid)) pg.done.push(vid); pg.lastAt = Date.now(); const all = crVideos(c); const idx = all.findIndex(v => v.id === vid); const nxt = all.slice(idx + 1).find(v => !pg.done.includes(v.id)) || all.find(v => !pg.done.includes(v.id));
  if (nxt) pg.current = nxt.id; const complete = pg.done.length >= all.length; if (complete && !pg.completedAt) { pg.completedAt = Date.now(); C.save(); C.notify({ type:'learning', actor:ME(), text:'You completed ' + c.title + '. Your certificate is ready.', ref:c.id }); C.setQuery({ v: vid }); certDialog(c); return; }
  C.save(); if (!silent) C.toast('Marked complete'); C.setQuery({ v: nxt ? nxt.id : vid }); };

C.route('/learning/course/:id', { title: p => (C.get('courses', p.id) || {}).title || 'Course',
  render: (p, q) => { const c = C.get('courses', p.id); if (!c) return notFound('This course does not exist', 'It may have been retired from the catalogue.');
    const pg = crProg(c); const all = crVideos(c); const v = all.find(x => x.id === q.v) || all.find(x => pg && x.id === pg.current) || all[0]; const pos = (pg && pg.pos[v.id]) || 0;
    const pct = crPct(c); const panel = ['notes','transcript'].includes(q.panel) ? q.panel : 'overview'; const done = id => pg && pg.done.includes(id); const vi = all.indexOf(v);
    const notes = pg ? pg.notes.filter(n => all.some(x => x.id === n.video)).sort(C.by('at', -1)) : [];
    return html`<div class="page-head"><div class="stack s4"><div class="eyebrow"><span><a href="#/learning">Learning</a></span> · ${c.level}</div><h1>${c.title}</h1><div class="small muted">${c.instructor.name}, ${c.instructor.title} · ${dur(crDur(c))} · <span class="num">${C.fmt.compact(c.learners)}</span> learners</div></div>
      <div class="row wrap">${pct === 100 ? html`<button class="btn prominent" data-act="c.lr.cert" data-id="${c.id}">${icon('award', 16)}View Certificate</button>` : html`<span class="small muted num">${pct}% complete</span>`}<button class="btn" data-act="c.lr.share" data-id="${c.id}">${icon('send', 16)}Share</button></div></div>
    <div class="c-course"><div class="stack s16 c-cmain">
      <section class="c-player" aria-label="Video player"><div class="c-screen" style="--c:${c.color}"><div class="c-screen-t"><div class="tiny">${c.chapters.find(ch => ch.videos.includes(v)).title}</div><div class="strong">${v.title}</div></div>
        <button class="c-bigplay" data-act="c.lr.play" aria-label="Play video">${icon('play', 34)}</button></div>
        <div class="c-controls"><button class="iconbtn c-pp" data-act="c.lr.play" aria-label="Play">${icon('play', 20)}</button><span class="tiny num c-time">${clock(pos)} / ${clock(v.dur)}</span>
          <label class="sr" for="c-scrub">Seek</label><input id="c-scrub" class="c-scrub" type="range" min="0" max="${v.dur}" step="1" value="${Math.round(pos)}" data-input="c.lr.seek" style="--p:${(pos / v.dur * 100).toFixed(1)}%">
          <label class="sr" for="c-speed">Playback speed</label><select id="c-speed" class="c-speed" data-change="c.lr.speed"><option value="1">1x</option><option value="1.5">1.5x</option><option value="2">2x</option></select></div></section>
      <div class="row between wrap c-vnav"><div class="row">${vi > 0 ? html`<a class="btn sm" href="#/learning/course/${c.id}?v=${all[vi - 1].id}">${icon('chevL', 16)}Previous</a>` : ''}${vi < all.length - 1 ? html`<a class="btn sm" href="#/learning/course/${c.id}?v=${all[vi + 1].id}">Next${icon('chevR', 16)}</a>` : ''}</div>
        ${done(v.id) ? html`<span class="badge green">${icon('check', 12)}Completed</span>` : html`<button class="btn sm tinted" data-act="c.lr.done" data-id="${c.id}" data-v="${v.id}">${icon('check', 16)}Mark Complete</button>`}</div>
      <section class="card"><div class="c-ptabs">${C.ui.seg([['overview', 'Overview'], ['notes', 'Notes', notes.length || null], ['transcript', 'Transcript']], panel, 'c.lr.panel')}</div><div class="pad">
        ${panel === 'overview' ? html`<div class="stack"><p>${c.desc}</p><div class="row wrap">${c.skills.map(s => html`<span class="chip">${s}</span>`)}</div><div class="row">${C.avatar({ name:c.instructor.name, id:c.instructor.name }, 44)}<div><div class="strong">${c.instructor.name}</div><div class="small muted">${c.instructor.title}</div></div></div><div class="small muted">Released ${C.fmt.date(c.released)} · Rated ${c.rating} · Certificate of completion included</div></div>`
        : panel === 'notes' ? html`<div class="stack"><form class="stack s8" data-submit="c.lr.note" data-id="${c.id}" data-v="${v.id}"><label class="small strong" for="c-note">Add a note at <span class="c-notet num">${clock(pos)}</span></label><textarea id="c-note" class="textarea" name="text" required placeholder="Write a note for this moment"></textarea><div><button class="btn prominent sm" type="submit">Save Note</button></div></form>
            ${notes.length ? html`<ul class="list c-notes">${notes.map(n => { const nv = all.find(x => x.id === n.video); return html`<li><div class="grow stack s4"><div class="tiny muted"><a href="#/learning/course/${c.id}?v=${n.video}&panel=notes">${nv.title}</a> · <span class="num">${clock(n.t)}</span></div><p class="small">${n.text}</p></div><button class="iconbtn" data-act="c.lr.delnote" data-id="${c.id}" data-n="${n.id}" aria-label="Delete note">${icon('trash', 18)}</button></li>`; })}</ul>` : html`<p class="small muted">Notes you take are saved with the moment in the video.</p>`}</div>`
        : html`<div class="stack s8 c-transcript">${transcript(c, v).map(([t, line]) => html`<p class="row top"><button class="btn sm plain c-ts num" data-act="c.lr.jump" data-t="${t}" aria-label="Jump to ${clock(t)}">${clock(t)}</button><span>${line}</span></p>`)}</div>`}</div></section></div>
      <aside class="card c-outline" aria-label="Course contents"><div class="hd stack s8"><h2 class="c-h2">Contents</h2><div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Course progress"><span style="width:${pct}%"></span></div><div class="tiny muted num">${pg ? pg.done.length : 0} of ${all.length} videos complete</div></div>
        ${c.chapters.map(ch => html`<div class="c-chap"><h3 class="c-chap-t">${ch.title}</h3><ul class="list">${ch.videos.map(x => html`<li class="${x.id === v.id ? 'c-on' : ''}"><a class="row grow c-vlink" href="#/learning/course/${c.id}?v=${x.id}" ${cur(x.id === v.id)}><span class="c-vchk ${done(x.id) ? 'done' : ''}">${done(x.id) ? icon('check', 14) : C.raw('<span class="sr">Not complete</span>')}</span><span class="grow"><span class="small c-block">${x.title}</span><span class="tiny muted num">${clock(x.dur)}</span></span></a></li>`)}</ul></div>`)}</aside></div>`; },
  mount: (main, p, q) => { const c = C.get('courses', p.id); if (!c) return; const all = crVideos(c); const pg = crProg(c); const v = all.find(x => x.id === q.v) || all.find(x => pg && x.id === pg.current) || all[0]; player.c = c; player.v = v; player.speed = 1; } });
const syncUI = (pos) => { const v = player.v; const s = C.qs('#c-scrub'); if (!s) return; s.value = Math.round(pos); s.style.setProperty('--p', (pos / v.dur * 100).toFixed(1) + '%'); C.qs('.c-time').textContent = clock(pos) + ' / ' + clock(v.dur); const nt = C.qs('.c-notet'); if (nt) nt.textContent = clock(pos); };
const curPos = () => { const pg = crProg(player.c); return (pg && pg.pos[player.v.id]) || 0; };
const setPos = (t) => { const pg = ensureProg(player.c); pg.pos[player.v.id] = t; pg.current = player.v.id; pg.lastAt = Date.now(); C.save(); syncUI(t); };
C.act('c.lr.play', () => { if (!player.v) return; const pp = C.qs('.c-pp'), big = C.qs('.c-bigplay'), scr = C.qs('.c-screen');
  if (player.playing) { stopPlayer(); pp.innerHTML = C._v(icon('play', 20)); pp.setAttribute('aria-label', 'Play'); big.classList.remove('hide'); scr.classList.remove('on'); return; }
  player.playing = true; pp.innerHTML = C._v(icon('pause', 20)); pp.setAttribute('aria-label', 'Pause'); big.classList.add('hide'); scr.classList.add('on'); if (curPos() >= player.v.dur) setPos(0);
  player.timer = setInterval(() => { const t = Math.min(player.v.dur, curPos() + 8 * (player.speed || 1)); setPos(t); if (t >= player.v.dur) { stopPlayer(); markDone(player.c, player.v.id, true); } }, 250); });
C.act('c.lr.seek', el => { if (player.v) setPos(+el.value); });
C.act('c.lr.speed', el => { player.speed = +el.value; });
C.act('c.lr.jump', el => { if (player.v) setPos(+el.dataset.t); });
C.act('c.lr.done', el => markDone(C.get('courses', el.dataset.id), el.dataset.v));
C.act('c.lr.panel', el => C.setQuery({ panel: el.dataset.v === 'overview' ? '' : el.dataset.v }));
C.act('c.lr.cert', el => certDialog(C.get('courses', el.dataset.id)));
C.act('c.lr.share', el => copyLink('#/learning/course/' + el.dataset.id));
C.act('c.lr.note', (f, ev, d) => { const c = C.get('courses', f.dataset.id); const pg = ensureProg(c); pg.notes.push({ id: C.uid('nt'), video: f.dataset.v, t: Math.round((pg.pos[f.dataset.v]) || 0), text: d.text.trim(), at: Date.now() }); C.save(); C.toast('Note saved'); C.rerender(); });
C.act('c.lr.delnote', el => { const pg = crProg(C.get('courses', el.dataset.id)); const n = pg.notes.find(x => x.id === el.dataset.n); pg.notes = pg.notes.filter(x => x !== n); C.save(); C.toast('Note deleted', () => { pg.notes.push(n); C.save(); }); C.rerender(); });

/* ======================================================================
   AN1 / P4 Creator analytics
   ====================================================================== */
C.route('/analytics', { title:'Creator analytics',
  render: (p, q) => { const view = ['audience','profile'].includes(q.view) ? q.view : 'content'; const me = C.me(); const labels = lastN(28).map(t => dayLbl.format(t));
    const segs = C.ui.seg([['content', 'Content'], ['audience', 'Audience'], ['profile', 'Profile']], view, 'c.an.view');
    let body;
    if (view === 'content') { const ci = series('me-imp', 28, 2400, 1100, .35), pi = series('me-imp-p', 28, 2100, 900, .05); const reach = Math.round(sum(ci) * .58), preach = Math.round(sum(pi) * .6);
      const eng = Math.round(sum(ci) * .043), peng = Math.round(sum(pi) * .039);
      const posts = C.where('posts', x => x.author === ME() && !x.group).sort((a, b) => (b.impressions || 0) - (a.impressions || 0)).slice(0, 6);
      body = html`<div class="stats">${C.ui.stat('Impressions', C.fmt.num(sum(ci)), deltaPct(sum(ci), sum(pi)))}${C.ui.stat('Members reached', C.fmt.num(reach), deltaPct(reach, preach))}${C.ui.stat('Engagements', C.fmt.num(eng), deltaPct(eng, peng))}${C.ui.stat('Engagement rate', C.fmt.pct(eng / sum(ci) * 100, 1), deltaPct(eng / sum(ci), peng / sum(pi)))}</div>
        <div class="l2"><div class="c-main">${lineBox('an-imp', 'Impressions', 'Daily impressions on your posts', labels, ci, pi, 'Impressions')}</div><div class="stack c-rail">${barBox('an-eng', 'Engagement breakdown', [['Reactions', Math.round(eng * .71)], ['Comments', Math.round(eng * .14)], ['Reposts', Math.round(eng * .09)], ['Sends', Math.round(eng * .06)]], C.fmt.num, 'Count')}</div></div>
        <section class="card"><div class="hd row between wrap"><h2 class="c-h2">Top posts</h2><span class="small muted">By impressions</span></div>${posts.length ? tbl(['Post', 'Published', 'Impressions', 'Reactions', 'Comments', 'Engagement'], posts.map(x => { const r = Object.keys(x.reactions || {}).length + (x.reactCountExtra || 0); const cm = C.where('comments', k => k.post === x.id).length; return [html`<a class="clamp2 c-cell" href="#/post/${x.id}">${x.text}</a>`, C.fmt.date(x.createdAt), C.fmt.num(x.impressions || 0), C.fmt.num(r), C.fmt.num(cm), C.fmt.pct((r + cm) / Math.max(1, x.impressions || 1) * 100, 1)]; }), 'Top posts') : C.ui.empty('doc', 'No posts in this period', 'Post something to see how it performs.', html`<a class="btn prominent" href="#/feed?compose=1">Start a Post</a>`)}</section>`; }
    else if (view === 'audience') { const nf = series('me-fol', 28, 9, 5, .4), pf = series('me-fol-p', 28, 7, 4, .1); const tot = me.followers || 0; const trend = []; let t = tot - sum(nf); nf.forEach(x => { t += x; trend.push(t); });
      const pctRows = (rows) => rows.map(([l, f]) => [l, Math.round(tot * f)]);
      body = html`<div class="stats">${C.ui.stat('Total followers', C.fmt.num(tot))}${C.ui.stat('New followers', C.fmt.num(sum(nf)), deltaPct(sum(nf), sum(pf)))}${C.ui.stat('Followers from posts', C.fmt.num(Math.round(sum(nf) * .64)), 12.5)}</div>
        <div class="l2"><div class="stack c-main">${lineBox('an-fol', 'Followers trend', 'Total followers over time', labels, trend, null, 'Followers')}
        ${lineBox('an-nf', 'New followers', 'Daily new followers', labels, nf, pf, 'New followers')}</div>
        <div class="stack c-rail"><h2 class="c-h2 c-sechd">Demographics</h2>${barBox('an-d-title', 'Job titles', pctRows([['Product Manager', .18], ['Software Engineer', .15], ['Founder', .08], ['Engineering Manager', .07], ['Designer', .06]]))}
        ${barBox('an-d-loc', 'Locations', pctRows([['Bengaluru', .34], ['Mumbai', .13], ['Hyderabad', .1], ['Pune', .09], ['Delhi NCR', .09]]))}
        ${barBox('an-d-ind', 'Industries', pctRows([['Software Development', .38], ['IT Services', .17], ['Financial Services', .11], ['E-Learning', .06], ['Retail', .04]]))}
        ${barBox('an-d-size', 'Company size', pctRows([['10,001+', .24], ['1,001-5,000', .22], ['201-500', .17], ['51-200', .15], ['11-50', .1]]))}</div></div>`; }
    else { const pv = series('me-pv', 28, 34, 14, .3), ppv = series('me-pv-p', 28, 29, 12, .05); const sa = series('me-sa', 28, 22, 9, .2), psa = series('me-sa-p', 28, 21, 8, .05);
      body = html`<div class="stats">${C.ui.stat('Profile viewers', C.fmt.num(sum(pv)), deltaPct(sum(pv), sum(ppv)))}${C.ui.stat('Search appearances', C.fmt.num(sum(sa)), deltaPct(sum(sa), sum(psa)))}${C.ui.stat('Post-driven views', C.fmt.num(Math.round(sum(pv) * .37)), 9.1)}</div>
        <div class="l2"><div class="c-main">${lineBox('an-pv', 'Profile viewers', 'Members who viewed your profile each day', labels, pv, ppv, 'Viewers')}</div>
        <div class="stack c-rail">${barBox('an-sa-co', 'Where your searchers work', [['Northwind Labs', 41], ['Kestrel Pay', 28], ['Orbit Cloud', 22], ['Tidewater Bank', 17], ['Peak Analytics', 12]])}
        ${barBox('an-sa-kw', 'Keywords searchers used', [['Product manager', 63], ['Developer tools', 34], ['Fintech product', 21], ['Roadmapping', 15], ['Payments', 11]])}</div></div>
        <section class="card pad row between wrap"><div><h2 class="c-h2">See who viewed your profile</h2><p class="small muted">Viewers from the last 90 days, with Premium up to 365 days.</p></div><a class="btn tinted" href="#/me/profile-views">View Profile Viewers</a></section>`; }
    return html`${head('Creator analytics', 'Analytics', null)}<div class="stack s16"><div class="c-segrow">${segs}<span class="small muted">Last 28 days vs prior 28 days</span></div>${body}</div>`; } });
C.act('c.an.view', el => C.setQuery({ view: el.dataset.v === 'content' ? '' : el.dataset.v }));

/* ======================================================================
   QA routes
   ====================================================================== */
C.checkRoutes.push(
  '#/company/northwind', '#/company/northwind?tab=about', '#/company/northwind?tab=posts', '#/company/northwind?tab=jobs', '#/company/northwind?tab=people', '#/company/northwind?tab=people&q=zzz', '#/company/northwind?tab=life', '#/company/northwind?tab=insights', '#/company/kestrel', '#/company/peak?tab=jobs', '#/company/nope',
  '#/company/northwind/admin', '#/company/northwind/admin?tab=admins', '#/company/northwind/admin?tab=analytics', '#/company/northwind/admin?tab=analytics&a=followers', '#/company/northwind/admin?tab=analytics&a=updates', '#/company/northwind/admin?tab=followers', '#/company/kestrel/admin', '#/pages',
  '#/groups', '#/groups?tab=discover', '#/groups/g1', '#/groups/g1?tab=about', '#/groups/g1?tab=members', '#/groups/g2?tab=manage', '#/groups/g2?tab=manage&v=posts', '#/groups/g2?tab=manage&v=settings', '#/groups/g4',
  '#/events', '#/events?tab=mine', '#/events?tab=past', '#/events/e1', '#/events/e2', '#/events/e1?tab=attendees', '#/events/e7',
  '#/newsletters', '#/newsletters?tab=discover', '#/newsletters?tab=mine', '#/newsletter/nl1', '#/newsletter/nl2', '#/article/ar1', '#/article/new?nl=nl1',
  '#/learning', '#/learning?skill=SQL', '#/learning?level=Advanced&dur=short', '#/learning/paths', '#/learning/course/cr2', '#/learning/course/cr2?panel=notes', '#/learning/course/cr2?panel=transcript',
  '#/analytics', '#/analytics?view=audience', '#/analytics?view=profile');
})();
