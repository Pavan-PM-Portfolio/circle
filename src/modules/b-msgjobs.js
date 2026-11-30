/* Circle module B - Messaging (M1-M3), search (S1), jobs (J1-J5), Premium (PR1). OWNER: Engineer B */
(function(){
'use strict';
const { html, icon } = C;
const raw = C.raw;
const D = 864e5, H = 36e5, MIN = 6e4;

/* ================= helpers ================= */
const chk = c => c ? raw(' checked') : '';
const sel = c => c ? raw(' selected') : '';
const dis = c => c ? raw(' disabled') : '';
const lakhN = n => { const v = n / 1e5; return Number.isInteger(v) ? String(v) : v.toFixed(1); };
const salary = j => !j || !j.salary ? '' : '₹' + lakhN(j.salary) + 'L' + (j.salaryMax ? '-' + lakhN(j.salaryMax) + 'L' : '+') + '/yr';
const cap = x => String(x).charAt(0).toUpperCase() + String(x).slice(1);
const agoTxt = t => { const a = C.fmt.ago(t); return a === 'now' ? 'just now' : a.startsWith('in ') ? a : a + ' ago'; };
const firstName = u => String((u && u.name) || '').split(' ')[0];
const narrow = () => innerWidth <= 820;
const coOf = j => C.company(j.company) || { id: j.company || 'co', name: j.companyName || 'Company', kind:'company', industry:'', hq:'' };
const matchQ = (q, ...f) => { const t = String(q || '').toLowerCase().split(/\s+/).filter(Boolean); if (!t.length) return true; const hay = f.filter(Boolean).join(' ').toLowerCase(); return t.every(w => hay.includes(w)); };
const csv = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const tile = (ic, size = 48) => html`<span class="av sq bm-tile" style="width:${size}px;height:${size}px" aria-hidden="true">${icon(ic, Math.round(size * 0.46))}</span>`;
const authorName = a => !a ? '' : String(a).startsWith('company:') ? (C.company(a.slice(8)) || {}).name : (C.user(a) || {}).name;
const authorObj = a => !a ? null : String(a).startsWith('company:') ? C.company(a.slice(8)) : C.user(a);
C.act('b.go', el => C.go(el.dataset.href));
/* core clears toasts on hashchange: queue a toast to show after a pending navigation */
let navPending = false; window.addEventListener('hashchange', () => { navPending = false; });
const goTo = h => { const t = h.replace(/^#?/, '#'); if (location.hash !== t) { navPending = true; C.go(t); } };
const toastAfter = (msg, undo) => { if (!navPending) { C.toast(msg, undo); return; } const fn = () => { window.removeEventListener('hashchange', fn); setTimeout(() => C.toast(msg, undo), 0); }; window.addEventListener('hashchange', fn); };
/* dialogs: let the sheet shrink inside the core grid scrim on phones (see docs/requests-b.md) */
const dlg = o => C.dialog(Object.assign({}, o, { onMount(root, close){ root.style.minWidth = '0'; if (o.onMount) o.onMount(root, close); const af = C.qs('.dialog-bd [autofocus]', root); if (af) af.focus(); } }));

const premiumPrompt = (title, text) => dlg({ title, size:'narrow',
  body: html`<div class="bm-pp"><span class="bm-pp-ic">${icon('crown', 26)}</span><p class="muted">${text}</p></div>`,
  foot: html`<button class="btn" data-close>Not Now</button><button class="btn prominent" data-close data-act="b.go" data-href="#/premium">See Premium Plans</button>` });

/* ================= seed (runs at seed time, and lazily for stores seeded before this module) ================= */
function rng(seed){ let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function bSeed(db){
  if (!db || !db.meta || db.meta.bSeed) return;
  const rnd = rng(20261130); const pick = a => a[Math.floor(rnd() * a.length)];
  const now = Date.now(); const users = db.users || []; const companies = db.companies || [];
  const cities = ['Bengaluru, Karnataka','Mumbai, Maharashtra','Hyderabad, Telangana','Pune, Maharashtra','Delhi, India','Chennai, Tamil Nadu','Gurugram, Haryana'];
  const JT = [
    ['Senior Product Manager, Platform',['Product Strategy','Roadmapping','System Design','Stakeholder Management','SQL','Agile'],'Mid-Senior level',[32,48]],
    ['Product Manager, Growth',['A/B Testing','SQL','Analytics','Product Strategy','User Research','Go-to-Market'],'Associate',[24,36]],
    ['Product Manager, AI Experiences',['Prompt Engineering','Machine Learning','Product Strategy','User Research','Roadmapping','Python'],'Mid-Senior level',[35,55]],
    ['Lead Product Manager, Payments',['Product Strategy','Stakeholder Management','Roadmapping','Analytics','Agile','Communication'],'Mid-Senior level',[45,70]],
    ['Associate Product Manager',['SQL','User Research','Agile','Communication','Excel','Analytics'],'Entry level',[12,18]],
    ['Product Analyst',['SQL','Python','A/B Testing','Excel','Data Analysis','Analytics'],'Associate',[14,22]],
    ['Senior Product Designer',['Figma','Design Systems','User Research','Communication','A/B Testing','Agile'],'Mid-Senior level',[28,42]],
    ['Frontend Engineer',['React','TypeScript','Node.js','Design Systems','System Design','Agile'],'Associate',[18,30]],
    ['Data Scientist',['Python','Machine Learning','SQL','Data Analysis','A/B Testing','Analytics'],'Mid-Senior level',[28,45]],
    ['Program Manager, Launches',['Stakeholder Management','Agile','Communication','Roadmapping','Excel','Leadership'],'Mid-Senior level',[26,40]],
    ['Product Marketing Manager',['Go-to-Market','Communication','Analytics','Public Speaking','User Research','Product Strategy'],'Mid-Senior level',[24,38]],
    ['Director of Product',['Leadership','Product Strategy','Stakeholder Management','Roadmapping','Go-to-Market','Public Speaking'],'Director',[80,120]],
    ['Product Management Intern',['Communication','User Research','Excel','SQL','Agile','Analytics'],'Internship',[3,5]],
    ['Backend Engineer, Payments',['Java','Go','System Design','AWS','Kubernetes','SQL'],'Mid-Senior level',[30,50]],
  ];
  const extra = [];
  for (let i = 0; i < 40; i++) {
    const [title, skills, level, [lo, hi]] = JT[i % JT.length]; const c = companies[(i * 7 + 2) % companies.length] || { id:'northwind', name:'Northwind Labs', hq:'Bengaluru, Karnataka' };
    const wp = pick(['On-site','Hybrid','Remote','Hybrid']); const city = pick(cities);
    extra.push({ id:'jb' + i, title, company:c.id, location:city, workplace:wp,
      type: level === 'Internship' ? 'Internship' : i % 11 === 5 ? 'Contract' : i % 13 === 7 ? 'Part-time' : 'Full-time', level,
      salary: lo * 1e5, salaryMax: hi * 1e5, applicants: i % 5 === 0 ? Math.floor(rnd() * 9) : Math.floor(20 + rnd() * 380), easyApply: rnd() < .7, promoted: i % 9 === 0,
      postedAt: i < 8 ? now - (i + 2) * 2.5 * H : now - (1 + rnd() * 28) * D, poster:null, skills: skills.slice(),
      about: 'At ' + c.name + ', this team owns a part of the product that millions of people rely on every day. You will shape what we build next, working closely with design, engineering and business partners in ' + city.split(',')[0] + '.',
      resp: ['Own the roadmap and outcomes for your area','Turn customer insight into clear, testable bets','Work with engineering and design from discovery to launch','Report progress to leadership with crisp written updates'],
      quals: [(2 + i % 7) + '+ years of relevant experience','Hands-on with ' + skills.slice(0, 2).join(' and '),'Clear, structured written communication','Comfort working with ambiguity'],
      questions: [{ q:'How many years of experience do you have with ' + skills[0] + '?', type:'number' }, { q:'Are you legally authorised to work in India?', type:'yesno' }].concat(wp !== 'Remote' ? [{ q:'Can you work ' + wp.toLowerCase() + ' from ' + city.split(',')[0] + '?', type:'yesno' }] : []) });
  }
  extra.push({ id:'jp1', title:'Senior Product Designer', company:'northwind', location:'Bengaluru, Karnataka', workplace:'Hybrid', type:'Full-time', level:'Mid-Senior level',
    salary:30e5, salaryMax:45e5, applicants:9, easyApply:true, promoted:true, postedAt: now - 6 * D, poster:'me', postedBy:'me', status:'open', views:1284,
    budget:{ mode:'promoted', daily:1500, days:30 }, skills:['Figma','Design Systems','User Research','Prototyping','Communication','A/B Testing'],
    about:'Northwind Labs is hiring a Senior Product Designer to lead the end-to-end experience of our developer console. You will partner with product and engineering to take ideas from sketches to shipped, polished features.',
    resp:['Lead design for the developer console from discovery to launch','Grow and maintain our design system','Run research with developers every sprint','Mentor two mid-level designers'],
    quals:['5+ years designing software products','A portfolio of shipped work','Fluency in Figma and prototyping','Experience with design systems at scale'],
    questions:[{ q:'How many years of product design experience do you have?', type:'number', must:true, ideal:5 },{ q:'Do you have a portfolio of shipped work?', type:'yesno', must:true, ideal:'Yes' },{ q:'Can you work from our Bengaluru office three days a week?', type:'yesno', must:false, ideal:'Yes' }] });
  db.jobs = (db.jobs || []).concat(extra);
  const ratings = ['good','maybe',null,'not','good',null,'maybe',null,null]; const stages = ['interview','screening','applied','rejected','applied','applied','screening','applied','applied'];
  db.jobApplicants = users.filter(u => /^u3[0-8]$/.test(u.id)).map((u, i) => ({ id:'apl' + i, job:'jp1', user:u.id, rating: ratings[i], stage: stages[i],
    answers:[String([7, 3, 6, 2, 5, 9, 4, 1, 6][i]), i % 4 === 3 ? 'No' : 'Yes', i % 3 === 2 ? 'No' : 'Yes'], createdAt: now - (i * 14 + 3) * H, resume: u.name.replace(/\s+/g, '_') + '_Resume.pdf' }));
  db.msgTemplates = [
    { id:'tp1', title:'Thanks for reaching out', body:'Hi {firstName}, thanks for reaching out. I will take a look and get back to you by end of day.' },
    { id:'tp2', title:'Schedule a call', body:'Hi {firstName}, would you be open to a 20-minute call this week? Share two slots that work for you and I will send an invite.' },
    { id:'tp3', title:'Not looking right now', body:'Hi {firstName}, thank you for thinking of me. I am not exploring new roles right now, but I would be glad to stay in touch.' },
    { id:'tp4', title:'Ask for a referral', body:'Hi {firstName}, I noticed an opening on your team that matches my background. Would you be comfortable referring me? Happy to share my resume.' },
  ];
  const cvs = db.conversations || (db.conversations = []); const msgs = db.messages || (db.messages = []);
  [['cvr1','u41','Hi Aarav, I lead product at a Series B fintech in Mumbai. We are building a developer platform and your onboarding work caught my eye. Open to a quick chat next week?', 9 * H],
   ['cvr2','u45','Hello Aarav, I am organising a product meetup in Bengaluru next month and would love to have you on a panel about developer experience. Would you be interested?', 30 * H]]
    .forEach(([id, from, text, ago]) => { if (!users.some(u => u.id === from)) return; cvs.push({ id, members:['me', from], folder:'focused', starred:false, archived:false, unread:1, inmail:true, request:true, title:null, createdAt: now - ago });
      msgs.push({ id: id + 'm0', convo:id, from, text, createdAt: now - ago, read:false, reactions:{} }); });
  const cv0 = cvs.find(c => c.id === 'cv0');
  if (cv0) { const o = cv0.members.find(x => x !== 'me');
    msgs.push({ id:'cv0o1', convo:'cv0', from:o, text:'Loved your post on onboarding. Cutting the first-run flow from nine steps to three is a great story.', createdAt: now - 3 * D - 2 * H, read:true, reactions:{} },
      { id:'cv0o2', convo:'cv0', from:'me', text:'Thank you. It took us three attempts to get it right.', createdAt: now - 3 * D - 1.6 * H, read:true, reactions:{ [o]:'like' } },
      { id:'cv0o3', convo:'cv0', from:o, text:'Sharing the benchmarks deck I mentioned.', att:{ name:'Onboarding_Benchmarks.pdf', size:'2.4 MB', kind:'doc' }, createdAt: now - 26 * H, read:true, reactions:{ me:'insightful' } });
  }
  db.recentJobSearches = [{ id:'rjs1', keywords:'Product Manager', location:'Bengaluru, Karnataka', at: now - 2 * H }, { id:'rjs2', keywords:'Group Product Manager', location:'Remote', at: now - 2 * D }, { id:'rjs3', keywords:'Product Operations', location:'Mumbai, Maharashtra', at: now - 5 * D }];
  db.resumes = [{ id:'rs1', name:'Aarav_Shah_Resume_2026.pdf', size:'184 KB', at: now - 20 * D }, { id:'rs2', name:'Aarav_Shah_Product_Resume.pdf', size:'201 KB', at: now - 92 * D }];
  (db.applications = db.applications || []).push({ id:'ap3', job:'j12', status:'archived', prev:'applied', createdAt: now - 40 * D });
  (db.jobAlerts || []).forEach(a => { a.createdAt = a.createdAt || now - 10 * D; a.seenAt = a.seenAt || now - 2 * D; });
  db.meta.bContact = { name: (users[0] || {}).name || 'Aarav Shah', email:'aarav.shah@example.com', code:'+91', phone:'98450 12345', location:'Bengaluru, Karnataka' };
  db.meta.bSeed = 1;
}
C.seedExtra.push(db => bSeed(db));
const ensure = () => { if (C.db && C.db.meta && !C.db.meta.bSeed) { bSeed(C.db); C.save(); } };
const R = (pattern, def) => { const r = def.render; C.route(pattern, Object.assign({}, def, { render: (p, q) => { ensure(); return r(p, q); } })); };

/* ======================================================================
   M1 / M2 / M3  MESSAGING
   ====================================================================== */
const REACTS = [['like','Like','thumb'],['celebrate','Celebrate','party'],['support','Support','hands'],['love','Love','heart'],['insightful','Insightful','bulb'],['funny','Funny','smile']];
const FILTERS = [['focused','Focused'],['other','Other'],['unread','Unread'],['starred','Starred'],['archived','Archived'],['inmail','InMail']];
const EXTRA = { unread:'Unread', starred:'Starred', archived:'Archived', inmail:'InMail' };
const drafts = {}; const typing = {}; let listQ = '';
const cvs = () => C.col('conversations');
const msgsOf = id => C.col('messages').filter(m => m.convo === id).sort((a, b) => a.createdAt - b.createdAt);
const lastOf = id => { let l = null; C.col('messages').forEach(m => { if (m.convo === id && (!l || m.createdAt > l.createdAt)) l = m; }); return l; };
const others = cv => cv.members.filter(x => x !== C.db.meta.meId).map(C.user).filter(Boolean);
const cvName = cv => cv.title || others(cv).map(u => u.name).join(', ') || 'Conversation';
const cvAt = cv => (lastOf(cv.id) || {}).createdAt || cv.createdAt || 0;
const isGroup = cv => cv.members.length > 2;
const requests = () => cvs().filter(c => c.request);
const fq = () => { const f = C.current && C.current.query && C.current.query.f; return f ? '?f=' + f : ''; };
const inFilter = (cv, f) => {
  if (cv.request) return false;
  switch (f) {
    case 'other': return !cv.archived && cv.folder === 'other';
    case 'unread': return !cv.archived && cv.unread > 0;
    case 'starred': return !!cv.starred && !cv.archived;
    case 'archived': return !!cv.archived;
    case 'inmail': return !!cv.inmail && !cv.archived;
    default: return !cv.archived && cv.folder !== 'other';
  }
};
const unreadConvos = () => cvs().filter(c => !c.archived && !c.request && !c.muted && c.unread > 0).length + requests().filter(c => c.unread).length;
const needsCredit = cv => { const o = others(cv); return !!cv.inmail && !cv.request && !cv.inmailSent && o.length === 1 && C.degree(o[0].id) > 1; };
const credits = () => C.db.meta.inmailCredits || 0;
const markRead = cv => { if (!cv) return; cv.unread = 0; C.col('messages').forEach(m => { if (m.convo === cv.id && m.from !== C.db.meta.meId) m.read = true; }); C.save(); };

const cvAvatar = (cv, size = 48) => {
  const o = others(cv);
  if (o.length <= 1) return C.avatar(o[0] || C.me(), size, { presence:true, ring:false });
  const s = Math.round(size * 0.68);
  return html`<span class="bm-gav" style="width:${size}px;height:${size}px">${C.avatar(o[0], s, { ring:false })}${C.avatar(o[1], s, { ring:false })}</span>`;
};

const cvRow = (cv, cur, f) => {
  const l = lastOf(cv.id);
  const who = !l ? '' : l.from === C.db.meta.meId ? 'You: ' : isGroup(cv) ? firstName(C.user(l.from)) + ': ' : '';
  const txt = !l ? 'No messages yet' : (l.text || (l.att ? 'Sent ' + l.att.name : ''));
  const href = '#/messaging/' + cv.id + (f && f !== 'focused' ? '?f=' + f : '');
  return html`<a class="bm-cv${cv.id === cur ? ' on' : ''}${cv.unread ? ' unread' : ''}" href="${href}"${cv.id === cur ? raw(' aria-current="true"') : ''}>
    ${cvAvatar(cv)}
    <span class="grow bm-cv-main">
      <span class="bm-cv-top"><span class="bm-cv-name ellipsis">${cvName(cv)}</span><span class="tiny bm-cv-time num">${C.fmt.ago(cvAt(cv))}</span></span>
      <span class="bm-cv-bot"><span class="bm-cv-snip ellipsis">${who}${txt}</span>
        ${cv.starred ? html`<span class="bm-star-ic" role="img" aria-label="Starred">${icon('star', 13)}</span>` : ''}
        ${cv.muted ? html`<span class="badge">Muted</span>` : ''}
        ${cv.inmail ? html`<span class="badge gold">InMail</span>` : ''}
        ${cv.unread ? html`<span class="bm-udot" role="img" aria-label="Unread"></span>` : ''}</span>
    </span></a>`;
};

const emptyFor = f => {
  const map = {
    focused: ['message','No conversations yet','Start a conversation with someone in your network.'],
    other: ['layers','Nothing in Other','Messages that are less important to you land here.'],
    unread: ['check','You are all caught up','There are no unread conversations.'],
    starred: ['star','No starred conversations','Star a conversation to find it here quickly.'],
    archived: ['archive','No archived conversations','Archive a conversation to keep your inbox tidy. It comes back when someone replies.'],
    inmail: ['mail','No InMail yet','InMail you send or receive from people outside your network appears here.'],
  };
  const [ic, t, x] = map[f] || map.focused;
  return C.ui.empty(ic, t, x, f === 'focused' ? html`<button class="btn prominent" data-act="b.msg.new">New Message</button>` : html`<button class="btn" data-act="b.msg.filter" data-v="focused">Show Focused</button>`);
};

const listBody = (cur, f, view) => {
  const rq = requests();
  if (view === 'requests') return html`<div class="bm-req-hd"><a class="btn plain sm" href="#/messaging">${icon('chevL', 16)}All Messages</a><span class="small muted">${C.fmt.plural(rq.length, 'request')}</span></div>
    ${rq.length ? rq.sort((a, b) => cvAt(b) - cvAt(a)).map(cv => cvRow(cv, cur, '')) : C.ui.empty('mail', 'No message requests', 'Messages from people outside your network appear here first.')}`;
  let list = cvs().filter(cv => inFilter(cv, f) && (lastOf(cv.id) || cv.id === cur));
  if (listQ) list = list.filter(cv => matchQ(listQ, cvName(cv), msgsOf(cv.id).map(m => m.text).join(' ')));
  list.sort((a, b) => cvAt(b) - cvAt(a));
  return html`${rq.length && !listQ && f === 'focused' ? html`<a class="bm-reqrow" href="#/messaging?view=requests">${tile('mail', 48)}<span class="grow"><span class="strong" style="display:block">Message Requests</span><span class="small muted">${C.fmt.plural(rq.length, 'person', 'people')} outside your network</span></span><span class="badge blue num">${rq.length}</span>${icon('chevR', 16, 'chev')}</a>` : ''}
    ${list.length ? list.map(cv => cvRow(cv, cur, f)) : listQ ? C.ui.empty('search', 'No matches', 'No conversations match "' + listQ + '".', html`<button class="btn" data-act="b.msg.clearq">Clear Search</button>`) : emptyFor(f)}`;
};

const listPane = (cur, f, view) => html`<section class="bm-list" aria-label="Conversations">
  <div class="bm-list-hd">
    <div class="row between"><h1>Messaging</h1><div class="row" style="gap:2px">
      <button class="iconbtn" data-act="b.msg.listmenu" aria-label="Messaging Options" aria-haspopup="menu">${icon('more')}</button>
      <button class="iconbtn" data-act="b.msg.new" aria-label="New Message">${icon('edit')}</button></div></div>
    <div class="row" style="gap:6px"><div class="bm-srch grow">${icon('search', 16)}<input class="input" type="search" placeholder="Search messages" aria-label="Search messages" value="${listQ}" data-input="b.msg.q"></div>
      <button class="iconbtn bm-fbtn${EXTRA[f] ? ' is-act' : ''}" data-act="b.msg.fmenu" aria-haspopup="menu" aria-label="Filter Messages${EXTRA[f] ? ', showing ' + EXTRA[f] : ''}">${icon('filter', 18)}</button></div>
    ${view === 'requests' ? '' : html`<div class="row between" style="gap:8px">${C.ui.seg(FILTERS.slice(0, 2), EXTRA[f] ? '' : f, 'b.msg.filter')}
      ${EXTRA[f] ? html`<span class="bm-fchip">${EXTRA[f]}<button class="iconbtn bm-x" data-act="b.msg.filter" data-v="focused" aria-label="Clear ${EXTRA[f]} filter">${icon('x', 14)}</button></span>` : ''}</div>`}
  </div>
  <div class="bm-list-scroll" id="bm-ls">${listBody(cur, f, view)}</div></section>`;

const dayLabel = t => {
  const d = new Date(t); const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / D);
  return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : diff < 7 ? d.toLocaleDateString('en-IN', { weekday:'long' }) : C.fmt.date(t);
};

const msgHTML = (cv, m, start, end, isLastMine) => {
  const me = C.db.meta.meId; const mine = m.from === me; const u = C.user(m.from); const rx = m.reactions || {}; const counts = {};
  Object.values(rx).forEach(t => counts[t] = (counts[t] || 0) + 1);
  const seenBy = isGroup(cv) ? others(cv).length : 1;
  return html`<div class="bm-m ${mine ? 'mine' : 'theirs'}${start ? ' start' : ''}${end ? ' end' : ''}">
    ${!mine && isGroup(cv) && start ? html`<div class="bm-m-who tiny">${u ? u.name : 'Member'}</div>` : ''}
    <div class="bm-m-row">
      ${!mine && isGroup(cv) ? (end ? C.avatar(u, 28, { ring:false }) : html`<span class="bm-m-sp"></span>`) : ''}
      <div class="bm-bub" title="${C.fmt.datetime(m.createdAt)}">${m.text ? html`<span class="bm-txt">${m.text}</span>` : ''}${m.att ? html`<span class="bm-att">${icon(m.att.kind === 'image' ? 'image' : 'doc', 20)}<span class="grow"><span class="strong ellipsis" style="display:block">${m.att.name}</span><span class="tiny bm-att-sz">${m.att.size}</span></span></span>` : ''}</div>
      <button class="iconbtn bm-react-btn" data-act="b.msg.react" data-id="${m.id}" aria-label="React to message" aria-haspopup="menu">${icon('smile', 16)}</button>
    </div>
    ${Object.keys(counts).length ? html`<div class="bm-rx">${REACTS.filter(r => counts[r[0]]).map(([k, l, ic]) => html`<button class="bm-rx-chip${rx[me] === k ? ' on' : ''}" data-act="b.msg.rx" data-id="${m.id}" data-v="${k}" aria-pressed="${String(rx[me] === k)}" aria-label="${l}, ${counts[k]}">${icon(ic, 14)}<span class="num">${counts[k]}</span></button>`)}</div>` : ''}
    ${end ? html`<div class="bm-meta tiny">${C.fmt.time(m.createdAt)}${mine && isLastMine ? (m.read ? (isGroup(cv) ? ' · Seen by ' + seenBy : ' · Seen') : ' · Sent') : ''}</div>` : ''}
  </div>`;
};

const introHTML = cv => {
  const o = others(cv);
  if (o.length !== 1) return html`<div class="bm-intro">${cvAvatar(cv, 64)}<h3>${cvName(cv)}</h3><p class="small muted">${o.map(u => u.name).join(', ')} and you</p></div>`;
  const u = o[0]; const mut = C.mutuals(u.id);
  return html`<div class="bm-intro">${C.avatar(u, 64, { ring:false })}<h3><a href="#/in/${u.id}">${u.name}</a> <span class="tiny muted">${C.degreeLabel(u.id)}</span></h3><p class="small muted clamp2">${u.headline}</p>${mut.length ? html`<p class="tiny muted">${C.fmt.plural(mut.length, 'mutual connection')}</p>` : ''}</div>`;
};

const bodyHTML = cv => {
  const me = C.db.meta.meId; const ms = msgsOf(cv.id); const out = []; let lastDay = ''; let prev = null;
  const lastMine = ms.filter(m => m.from === me).pop();
  ms.forEach((m, i) => {
    const day = dayLabel(m.createdAt);
    if (day !== lastDay) { out.push(html`<div class="bm-day" role="separator" aria-label="${day}"><span>${day}</span></div>`); lastDay = day; prev = null; }
    const next = ms[i + 1];
    const start = !prev || prev.from !== m.from || m.createdAt - prev.createdAt > 10 * MIN;
    const end = !next || next.from !== m.from || next.createdAt - m.createdAt > 10 * MIN || dayLabel(next.createdAt) !== day;
    out.push(msgHTML(cv, m, start, end, m === lastMine)); prev = m;
  });
  if (typing[cv.id]) { const u = C.user(typing[cv.id]); out.push(html`<div class="bm-m theirs start end bm-typing-row"><div class="bm-m-row"><div class="bm-bub bm-typing" role="status" aria-label="${firstName(u)} is typing"><span></span><span></span><span></span></div></div></div>`); }
  return html`${introHTML(cv)}${out}`;
};

const QUICK = text => { const t = String(text || '').toLowerCase();
  if (/\?/.test(t)) return /call|free|chat|meet|time|week/.test(t) ? ['Yes, that works', 'How about Friday?', 'Not this week'] : ['Yes', 'Let me check', 'Not right now'];
  if (/thank/.test(t)) return ['You are welcome', 'Anytime', 'Glad it helped'];
  return ['Sounds good', 'Thanks', 'Talk soon'];
};

const footHTML = cv => {
  if (cv.request) { const o = others(cv)[0];
    return html`<div class="bm-reqbar"><p class="small"><span class="strong">${o ? o.name : 'This member'} wants to message you.</span> Accept to reply. They will not be told if you decline.</p><div class="row"><button class="btn" data-act="b.msg.decline" data-id="${cv.id}">Decline</button><button class="btn prominent" data-act="b.msg.accept" data-id="${cv.id}">Accept</button></div></div>`; }
  const nc = needsCredit(cv); const n = credits(); const blocked = nc && n <= 0; const dr = drafts[cv.id] || {}; const one = others(cv)[0];
  const last = lastOf(cv.id); const quick = last && last.from !== C.db.meta.meId ? QUICK(last.text) : [];
  return html`<form class="bm-comp" data-submit="b.msg.send" data-id="${cv.id}">
    ${nc ? (blocked
      ? html`<div class="bm-inm warn">${icon('crown', 18)}<div class="grow small"><span class="strong">You have no InMail credits left.</span> Premium plans include monthly credits for messaging people outside your network.</div><button type="button" class="btn sm tinted" data-act="b.go" data-href="#/premium">See Plans</button></div>`
      : html`<div class="bm-inm">${icon('mail', 18)}<div class="grow small"><span class="strong">InMail to ${firstName(one)}, a ${C.degreeLabel(one.id)} connection.</span> Sending uses 1 credit. You have <span class="num">${C.fmt.plural(n, 'credit')}</span> left.</div></div>`) : ''}
    ${quick.length && !blocked ? html`<div class="bm-quick${dr.text ? ' hide' : ''}" role="group" aria-label="Quick replies">${quick.map(q => html`<button type="button" class="chip" data-act="b.msg.quick" data-id="${cv.id}" data-v="${q}">${q}</button>`)}</div>` : ''}
    ${dr.ai ? html`<div class="bm-aibar">${icon('sparkle', 16)}<span class="grow small">Draft by Write With AI. Review and edit it before you send.</span><button type="button" class="btn plain sm" data-act="b.msg.aidiscard" data-id="${cv.id}">Discard Draft</button></div>` : ''}
    ${dr.att && dr.att.length ? html`<div class="bm-atts">${dr.att.map((a, i) => html`<span class="bm-attchip">${icon(a.kind === 'image' ? 'image' : 'doc', 16)}<span class="ellipsis">${a.name}</span><span class="tiny muted">${a.size}</span><button type="button" class="iconbtn bm-x" data-act="b.msg.unatt" data-id="${cv.id}" data-i="${i}" aria-label="Remove ${a.name}">${icon('x', 14)}</button></span>`)}</div>` : ''}
    <label class="sr" for="bm-input">Write a message</label>
    <textarea id="bm-input" class="bm-input" name="text" rows="1" placeholder="${blocked ? 'Get Premium to send InMail' : 'Write a message'}" data-input="b.msg.draft" data-id="${cv.id}"${dis(blocked)}>${dr.text || ''}</textarea>
    <div class="bm-tools">
      <button type="button" class="iconbtn" data-act="b.msg.attach" data-id="${cv.id}" aria-label="Attach File" aria-haspopup="menu"${dis(blocked)}>${icon('attach')}</button>
      <button type="button" class="iconbtn" data-act="b.msg.tpl" data-id="${cv.id}" aria-label="Saved Replies" aria-haspopup="menu"${dis(blocked)}>${icon('doc')}</button>
      <button type="button" class="btn sm tinted" data-act="b.msg.ai" data-id="${cv.id}"${dis(blocked)}>${icon('sparkle', 16)}Write With AI</button>
      <span class="grow"></span>
      <span class="tiny muted bm-hint">Enter to send</span>
      <button type="submit" class="btn sm prominent"${dis(blocked)}>Send</button>
    </div></form>`;
};

const threadPane = (cv, f, missing) => {
  if (!cv) return html`<section class="bm-thread bm-thread-empty" aria-label="Conversation">
    ${missing ? html`<div class="bm-th-hd"><a class="iconbtn bm-back" href="#/messaging" aria-label="Back to Messages">${icon('chevL')}</a></div>` : ''}
    ${C.ui.empty(missing ? 'alert' : 'message', missing ? 'Conversation not found' : 'Select a conversation', missing ? 'It may have been deleted or declined.' : 'Choose a conversation from the list, or start a new one.', html`<button class="btn prominent" data-act="b.msg.new">New Message</button>`)}</section>`;
  const o = others(cv); const one = o.length === 1 ? o[0] : null;
  return html`<section class="bm-thread" aria-label="Conversation with ${cvName(cv)}">
    <header class="bm-th-hd">
      <a class="iconbtn bm-back" href="#/messaging${f && f !== 'focused' ? '?f=' + f : ''}" aria-label="Back to Messages">${icon('chevL')}</a>
      ${one ? html`<a href="#/in/${one.id}" class="bm-th-av" aria-label="View profile of ${one.name}">${C.avatar(one, 40, { presence:true, ring:false })}</a>` : cvAvatar(cv, 40)}
      <div class="grow" style="min-width:0">
        <h2 class="bm-th-name ellipsis">${one ? html`<a href="#/in/${one.id}" class="strong">${one.name}</a>` : cvName(cv)}${one ? html` <span class="tiny muted">${C.degreeLabel(one.id)}</span>` : ''}${cv.inmail ? html` <span class="badge gold">InMail</span>` : ''}</h2>
        <div class="tiny muted ellipsis">${one ? (one.online ? 'Active now' : one.headline) : C.fmt.plural(cv.members.length, 'member') + ': ' + o.map(firstName).join(', ') + ' and you'}</div>
      </div>
      <button class="iconbtn${cv.starred ? ' is-on' : ''}" data-act="b.msg.star" data-id="${cv.id}" aria-pressed="${String(!!cv.starred)}" aria-label="${cv.starred ? 'Unstar Conversation' : 'Star Conversation'}">${icon('star')}</button>
      <button class="iconbtn" data-act="b.msg.more" data-id="${cv.id}" aria-label="Conversation Options" aria-haspopup="menu">${icon('more')}</button>
    </header>
    <div class="bm-tb" id="bm-tb" data-id="${cv.id}" role="log" aria-label="Messages">${bodyHTML(cv)}</div>
    <div class="bm-foot" id="bm-foot" data-id="${cv.id}">${footHTML(cv)}</div></section>`;
};

/* partial painters (keep caret + drafts; no full re-render while chatting) */
const autosize = () => { const t = C.qs('#bm-input'); if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 160) + 'px'; };
const paintThread = (cid, force) => { const tb = C.qs('#bm-tb'); if (!tb || tb.dataset.id !== cid) return; const cv = C.get('conversations', cid); if (!cv) return;
  const near = tb.scrollHeight - tb.scrollTop - tb.clientHeight < 160; tb.innerHTML = C._v(bodyHTML(cv)); if (near || force) tb.scrollTop = tb.scrollHeight; };
const paintFoot = (cid, focus) => { const f = C.qs('#bm-foot'); if (!f || f.dataset.id !== cid) return; const cv = C.get('conversations', cid); if (!cv) return;
  const had = document.activeElement && document.activeElement.id === 'bm-input'; f.innerHTML = C._v(footHTML(cv)); autosize();
  if (had || focus) { const i = C.qs('#bm-input'); if (i && !i.disabled) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } };
const paintList = () => { const ls = C.qs('#bm-ls'); if (!ls || !C.current) return; const { params, query } = C.current; ls.innerHTML = C._v(listBody(params.id, query.f || 'focused', query.view)); };
const bumpShell = () => C.shell.update(C.current ? C.current.path : '/messaging');

const autoReply = (text, u) => { const t = String(text || '').toLowerCase(); const n = firstName(C.me());
  if (/thank/.test(t)) return 'Anytime, ' + n + '. Happy to help.';
  if (/call|meet|chat|slot|time|invite|thursday|friday|monday/.test(t)) return 'That works for me. I will send a calendar invite shortly.';
  if (/role|job|jd|position|opening|resume|refer/.test(t)) return 'Thanks for the note. Let me check with the hiring team and get back to you by tomorrow.';
  if (/deck|review|feedback|doc|look/.test(t)) return 'Got it, I will go through it today and share comments.';
  if (/\?/.test(t)) return 'Good question. Let me think about it and reply properly this evening.';
  const opts = ['Sounds good.', 'Perfect, thanks ' + n + '.', 'Noted. Speak soon.', 'Great, appreciate it.'];
  return opts[C.hash(t + (u ? u.id : '')) % opts.length];
};
const simulateReply = cv => {
  const o = others(cv); if (!o.length) return; const who = o[C.hash(cv.id + Date.now()) % o.length]; const delay = 2400 + (C.hash(cv.id) % 5) * 250;
  clearTimeout(typing[cv.id + ':t1']); clearTimeout(typing[cv.id + ':t2']);
  typing[cv.id + ':t1'] = setTimeout(() => { typing[cv.id] = who.id; paintThread(cv.id); }, 900);
  typing[cv.id + ':t2'] = setTimeout(() => {
    delete typing[cv.id]; const live = C.get('conversations', cv.id); if (!live) return;
    const ms = msgsOf(cv.id); ms.forEach(m => { if (m.from === C.db.meta.meId) m.read = true; });
    const lastMine = ms.filter(m => m.from === C.db.meta.meId).pop();
    C.insert('messages', { convo:cv.id, from:who.id, text: autoReply(lastMine && lastMine.text, who), createdAt: Date.now(), read:false, reactions:{} });
    if (C.current && C.current.path === '/messaging/' + cv.id && !document.hidden) markRead(live); else { live.unread = (live.unread || 0) + 1; live.archived = false; }
    C.save(); paintThread(cv.id); paintFoot(cv.id); paintList(); bumpShell();
  }, delay);
};

const sendMsg = (cv, text, att) => {
  text = String(text || '').trim(); att = att || [];
  if (!text && !att.length) return false;
  if (needsCredit(cv)) {
    if (credits() <= 0) { premiumPrompt('You are out of InMail credits', 'Premium plans include monthly InMail credits so you can message people outside your network.'); return false; }
    C.db.meta.inmailCredits = credits() - 1; cv.inmailSent = true; C.audit('inmail.send', cvName(cv) + ' (' + credits() + ' credits left)');
    toastAfter('InMail sent. ' + C.fmt.plural(credits(), 'credit') + ' left.');
  }
  const base = Date.now(); const me = C.db.meta.meId;
  if (text) C.insert('messages', { convo:cv.id, from:me, text, createdAt: base, read:false, reactions:{} });
  att.forEach((a, i) => C.insert('messages', { convo:cv.id, from:me, text:'', att:a, createdAt: base + i + 1, read:false, reactions:{} }));
  delete drafts[cv.id]; cv.unread = 0; cv.archived = false; C.save();
  paintThread(cv.id, true); paintFoot(cv.id, true); paintList(); C.announce('Message sent');
  simulateReply(cv); return true;
};

// Send text to each person in their own 1:1 conversation without navigating (used by "Send" on posts and profiles).
C.shareToChat = (ids, text) => {
  ensure(); const me = C.db.meta.meId; let sent = 0;
  [...new Set([].concat(ids || []))].filter(x => x && x !== me && C.user(x)).forEach(id => {
    const key = [me, id].sort().join('|');
    let cv = cvs().find(c => !c.request && c.members.slice().sort().join('|') === key);
    if (!cv) cv = C.insert('conversations', { members:[me, id], folder:'focused', starred:false, archived:false, unread:0, inmail: C.degree(id) > 1, title:null, muted:false });
    if (cv.archived) cv.archived = false;
    if (sendMsg(cv, text) !== false) sent++;
  });
  C.save(); return sent;
};

C.openChat = (idOrIds, opt = {}) => {
  if (opt.prefill && !opt.text) opt.text = opt.prefill;
  ensure(); const me = C.db.meta.meId;
  const ids = [...new Set([].concat(idOrIds || []))].filter(x => x && x !== me && C.user(x));
  if (!ids.length) return null;
  const key = ['me'].concat(ids).sort().join('|');
  let cv = cvs().find(c => !c.request && c.members.slice().sort().join('|') === key);
  if (!cv) {
    const nonConn = ids.length === 1 && C.degree(ids[0]) > 1;
    cv = C.insert('conversations', { members:[me].concat(ids), folder:'focused', starred:false, archived:false, unread:0, inmail: nonConn || !!opt.inmail, title: opt.title || null, muted:false });
    C.audit('conversation.create', cvName(cv));
  }
  if (cv.archived) cv.archived = false;
  if (opt.text) drafts[cv.id] = Object.assign({}, drafts[cv.id], { text: opt.text });
  C.save(); goTo('#/messaging/' + cv.id); return cv;
};

/* routes */
R('/messaging', { title:'Messaging', render: (p, q) => msgPage(null, q), mount: (el, p, q) => msgMount(q) });
R('/messaging/:id', { title: p => { const cv = C.get('conversations', p.id); return cv ? cvName(cv) + ' · Messaging' : 'Messaging'; }, render: (p, q) => msgPage(p.id, q), mount: (el, p, q) => msgMount(q) });
function msgPage(id, q){
  const f = q.f || 'focused'; const cv = id ? C.get('conversations', id) : null;
  if (cv && cv.unread && !cv.request) markRead(cv);
  if (cv && cv.request && cv.unread) { cv.unread = 0; C.save(); }
  return html`<div class="card bm-msg${id ? ' has-thread' : ''}">${listPane(cv && cv.id, f, q.view)}${threadPane(cv, f, id && !cv)}</div>`;
}
function msgMount(q){ const tb = C.qs('#bm-tb'); if (tb) tb.scrollTop = tb.scrollHeight; autosize(); if (q.compose) newMessage({}); }
document.addEventListener('keydown', e => {
  if (e.target && e.target.id === 'bm-input' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); }
});

C.act('b.msg.fmenu', el => { const f = (C.current.query.f) || 'focused';
  C.menu(el, [{ header:'Show' }].concat(Object.entries(EXTRA).map(([v, l]) => ({ label: l, icon: f === v ? 'check' : ({ unread:'mail', starred:'star', archived:'archive', inmail:'crown' })[v], onClick: () => { listQ = ''; C.setQuery({ f: v, view:'' }); } })), EXTRA[f] ? [{ sep:true }, { label:'Clear Filter', icon:'x', onClick: () => C.setQuery({ f:'', view:'' }) }] : [])); });
C.act('b.msg.filter', el => { listQ = ''; C.setQuery({ f: el.dataset.v === 'focused' ? '' : el.dataset.v, view:'' }); });
C.act('b.msg.q', el => { listQ = el.value; paintList(); });
C.act('b.msg.clearq', () => { listQ = ''; C.rerender(); });
C.act('b.msg.draft', el => { const id = el.dataset.id; drafts[id] = Object.assign({}, drafts[id], { text: el.value }); autosize(); const qk = C.qs('.bm-quick'); if (qk) qk.classList.toggle('hide', !!el.value.trim()); });
C.act('b.msg.send', (form, ev, data) => { const cv = C.get('conversations', form.dataset.id); if (!cv) return; const dr = drafts[cv.id] || {};
  if (!sendMsg(cv, data.text, dr.att)) { const t = C.qs('#bm-input'); t && t.focus(); } });
C.act('b.msg.quick', el => { const cv = C.get('conversations', el.dataset.id); cv && sendMsg(cv, el.dataset.v); });
C.act('b.msg.star', el => { const cv = C.get('conversations', el.dataset.id); if (!cv) return; cv.starred = !cv.starred; C.save(); C.toast(cv.starred ? 'Conversation starred' : 'Star removed'); C.rerender(); });
const setReact = (m, k) => { const me = C.db.meta.meId; m.reactions = m.reactions || {}; if (m.reactions[me] === k) delete m.reactions[me]; else m.reactions[me] = k; C.save(); paintThread(m.convo); };
C.act('b.msg.react', el => { const m = C.get('messages', el.dataset.id); if (!m) return; C.menu(el, REACTS.map(([k, l, ic]) => ({ label: l, icon: ic, onClick: () => setReact(m, k) }))); });
C.act('b.msg.rx', el => { const m = C.get('messages', el.dataset.id); m && setReact(m, el.dataset.v); });
C.act('b.msg.attach', el => { const id = el.dataset.id; const add = a => { const d = drafts[id] = Object.assign({}, drafts[id]); d.att = (d.att || []).concat(a); paintFoot(id, true); };
  C.menu(el, [{ header:'Sample files' }, { label:'Attach Document', icon:'doc', onClick: () => add({ name:'Product_Brief_Q3.pdf', size:'1.2 MB', kind:'doc' }) }, { label:'Attach Image', icon:'image', onClick: () => add({ name:'Screenshot_30_Nov.png', size:'640 KB', kind:'image' }) }, { label:'Attach Resume', icon:'briefcase', onClick: () => { const r = C.col('resumes')[0]; add({ name: r ? r.name : 'Resume.pdf', size: r ? r.size : '180 KB', kind:'doc' }); } }]); });
C.act('b.msg.unatt', el => { const d = drafts[el.dataset.id]; if (d && d.att) { d.att.splice(+el.dataset.i, 1); paintFoot(el.dataset.id, true); } });
const fillTpl = (body, cv) => body.replace(/\{firstName\}/g, firstName(others(cv)[0]) || 'there');
C.act('b.msg.tpl', el => { const cv = C.get('conversations', el.dataset.id); if (!cv) return;
  const ins = t => { const d = drafts[cv.id] = Object.assign({}, drafts[cv.id]); const v = fillTpl(t.body, cv); d.text = d.text ? d.text.trimEnd() + '\n' + v : v; paintFoot(cv.id, true); };
  C.menu(el, [{ header:'Saved Replies' }].concat(C.col('msgTemplates').map(t => ({ label: t.title, onClick: () => ins(t) })), [{ sep:true }, { label:'Manage Saved Replies', icon:'settings', onClick: tplManager }])); });

/* M3: Write With AI (deterministic, labelled draft) */
const aiDraft = cv => {
  const me = C.db.meta.meId; const o = others(cv); const u = o[0]; const n = o.length > 1 ? 'everyone' : firstName(u) || 'there';
  const inc = msgsOf(cv.id).filter(m => m.from !== me && m.text).pop(); const t = inc ? inc.text.toLowerCase() : '';
  if (!inc) { const co = u && C.company(u.company);
    return 'Hi ' + n + ', I came across your profile and liked your work' + (u && u.title ? ' as ' + u.title : '') + (co ? ' at ' + co.name : '') + '. I am a ' + (C.me().title || 'professional') + ' working on similar problems and would value your perspective. Would you be open to a 20-minute chat next week?'; }
  if (/role|job|position|opportunit|jd|recruit|fit|hiring/.test(t)) return 'Hi ' + n + ', thank you for thinking of me. The role sounds interesting. Could you share the job description, the team I would work with and the compensation range? Happy to set up a short call after that.';
  if (/call|free|meet|chat|time|week/.test(t)) return 'Hi ' + n + ', thanks for reaching out. I am free on Thursday between 3 and 5 pm IST, or Friday morning. Let me know what suits you and I will send an invite.';
  if (/review|deck|feedback|look|slides/.test(t)) return 'Hi ' + n + ', happy to take a look. Send it over and I will share my comments by tomorrow evening.';
  if (/thank/.test(t)) return 'You are welcome, ' + n + '. Glad it helped. Keep me posted on how it goes.';
  if (/deploy|launch|ship|green|release/.test(t)) return 'Great work, ' + n + '. Thanks for keeping an eye on it. Shall we do a quick retro on Monday?';
  if (/panel|meetup|talk|speak|event/.test(t)) return 'Hi ' + n + ', thanks for the invitation. I would be glad to join the panel. Could you share the date, format and expected audience?';
  return 'Hi ' + n + ', thanks for your message. That makes sense to me. Let me think it through and come back to you with a clear next step by tomorrow.';
};
C.act('b.msg.ai', el => { const cv = C.get('conversations', el.dataset.id); if (!cv) return;
  if (!C.hasPremium()) { premiumPrompt('Write With AI is part of Premium', 'Get a first draft written from the conversation, then edit it in your own words.'); return; }
  const d = drafts[cv.id] = Object.assign({}, drafts[cv.id]); d.prev = d.ai ? d.prev : (d.text || ''); d.text = aiDraft(cv); d.ai = true; paintFoot(cv.id, true); C.announce('Draft added. Review it before sending.'); });
C.act('b.msg.aidiscard', el => { const d = drafts[el.dataset.id]; if (d) { d.text = d.prev || ''; d.ai = false; } paintFoot(el.dataset.id, true); });

const goList = () => goTo('#/messaging' + fq());
const archiveConv = (cv, v) => { cv.archived = v; C.save(); C.audit(v ? 'conversation.archive' : 'conversation.unarchive', cvName(cv)); if (v) goList(); else C.rerender(); toastAfter(v ? 'Conversation archived' : 'Moved to inbox', () => { cv.archived = !v; C.save(); }); };
const deleteConv = cv => { const ms = C.where('messages', m => m.convo === cv.id);
  C.db.conversations = cvs().filter(x => x !== cv); C.db.messages = C.col('messages').filter(m => m.convo !== cv.id); C.save(); C.audit('conversation.delete', cvName(cv));
  goList(); toastAfter('Conversation deleted', () => { C.col('conversations').unshift(cv); C.col('messages').push(...ms); C.save(); }); };
C.act('b.msg.more', el => { const cv = C.get('conversations', el.dataset.id); if (!cv) return;
  C.menu(el, [
    { label: cv.starred ? 'Unstar' : 'Star', icon:'star', onClick: () => { cv.starred = !cv.starred; C.save(); C.rerender(); } },
    { label:'Mark as Unread', icon:'mail', onClick: () => { cv.unread = Math.max(1, cv.unread || 0); C.save(); goList(); toastAfter('Marked as unread'); } },
    { label: cv.muted ? 'Unmute' : 'Mute', icon:'bell', onClick: () => { cv.muted = !cv.muted; C.save(); C.toast(cv.muted ? 'Conversation muted' : 'Conversation unmuted', () => { cv.muted = !cv.muted; C.save(); }); C.rerender(); } },
    { label: cv.folder === 'other' ? 'Move to Focused' : 'Move to Other', icon:'layers', onClick: () => { const was = cv.folder; cv.folder = was === 'other' ? 'focused' : 'other'; C.save(); C.toast(cv.folder === 'other' ? 'Moved to Other' : 'Moved to Focused', () => { cv.folder = was; C.save(); }); C.rerender(); } },
    { label: cv.archived ? 'Move to Inbox' : 'Archive', icon:'archive', onClick: () => archiveConv(cv, !cv.archived) },
    { sep:true },
    { label:'Manage Saved Replies', icon:'doc', onClick: tplManager },
    { sep:true },
    { label:'Delete Conversation', icon:'trash', danger:true, onClick: () => deleteConv(cv) },
  ]); });
C.act('b.msg.listmenu', el => C.menu(el, [
  { label:'New Message', icon:'edit', onClick: () => newMessage({}) },
  { label:'Mark All as Read', icon:'check', onClick: () => { const was = cvs().filter(c => c.unread && !c.request).map(c => [c, c.unread]); was.forEach(([c]) => markRead(c)); C.toast('All conversations marked as read', () => was.forEach(([c, n]) => c.unread = n)); C.rerender(); } },
  { label:'Message Requests', icon:'mail', href:'#/messaging?view=requests' },
  { label:'Manage Saved Replies', icon:'doc', onClick: tplManager },
]));
C.act('b.msg.accept', el => { const cv = C.get('conversations', el.dataset.id); if (!cv) return; cv.request = false; cv.folder = 'focused'; cv.unread = 0; C.save(); C.audit('message_request.accept', cvName(cv)); goTo('#/messaging/' + cv.id); C.rerender(); toastAfter('Request accepted. You can reply now.'); });
C.act('b.msg.decline', el => { const cv = C.get('conversations', el.dataset.id); if (!cv) return; const ms = C.where('messages', m => m.convo === cv.id);
  C.db.conversations = cvs().filter(x => x !== cv); C.db.messages = C.col('messages').filter(m => m.convo !== cv.id); C.save(); C.audit('message_request.decline', cvName(cv));
  goTo('#/messaging?view=requests'); toastAfter('Request declined', () => { C.col('conversations').unshift(cv); C.col('messages').push(...ms); C.save(); }); });
C.act('b.msg.new', () => newMessage({}));

/* New message dialog with multi-recipient picker */
function newMessage(pre){
  const me = C.db.meta.meId; const picked = (pre.ids || []).slice(); let q = '';
  const suggested = () => { const recent = cvs().filter(c => !c.request).sort((a, b) => cvAt(b) - cvAt(a)).flatMap(c => c.members).filter(x => x !== me);
    return [...new Set(recent.concat(C.connsOf(me)))].map(C.user).filter(Boolean); };
  dlg({ title:'New Message', body: html`<div class="stack s16">
      <div class="field"><label for="bm-to">To</label><div class="bm-to" id="bm-to-box"><span id="bm-to-chips" class="bm-to-chips"></span><input id="bm-to" class="bm-to-in" placeholder="Type a name" autocomplete="off" aria-controls="bm-to-res" autofocus></div>
        <div id="bm-to-res" class="bm-to-res" role="listbox" aria-label="People"></div></div>
      <div class="field hide" id="bm-gname-f"><label for="bm-gname">Group Name</label><input id="bm-gname" class="input" placeholder="Optional, for example Launch crew"></div>
      <div id="bm-nm-inm"></div>
      <div class="field"><label for="bm-nm-text">Message</label><textarea id="bm-nm-text" class="textarea" placeholder="Write a message">${pre.text || ''}</textarea></div></div>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" id="bm-nm-send">Send</button>`,
    onMount(root, close){
      const $ = s => C.qs(s, root);
      const paint = () => {
        $('#bm-to-chips').innerHTML = C._v(picked.map(id => { const u = C.user(id); return html`<span class="bm-tochip">${C.avatar(u, 20, { ring:false })}${u.name}<button type="button" class="iconbtn bm-x" data-unpick="${id}" aria-label="Remove ${u.name}">${icon('x', 14)}</button></span>`; }));
        const pool = q.trim() ? C.col('users').filter(u => u.id !== me && matchQ(q, u.name, u.headline)) : suggested();
        const res = pool.filter(u => !picked.includes(u.id)).slice(0, 6);
        $('#bm-to-res').innerHTML = C._v(html`${!q.trim() ? html`<div class="tiny muted bm-to-lbl">Suggested</div>` : ''}${res.length ? res.map(u => html`<button type="button" class="bm-to-opt" role="option" data-pick="${u.id}">${C.avatar(u, 36, { ring:false })}<span class="grow" style="min-width:0"><span class="strong">${u.name}</span> <span class="tiny muted">${C.degreeLabel(u.id)}</span><span class="tiny muted ellipsis" style="display:block">${u.headline}</span></span></button>`) : html`<div class="small muted bm-to-lbl">No people match "${q}".</div>`}`);
        $('#bm-gname-f').classList.toggle('hide', picked.length < 2);
        const nonConn = picked.filter(id => C.degree(id) > 1); let blocked = false; let note = '';
        if (picked.length > 1 && nonConn.length) { blocked = true; note = html`<div class="bm-inm warn">${icon('info', 18)}<div class="small grow">Group conversations can include only your 1st-degree connections. Remove ${nonConn.map(id => C.user(id).name).join(', ')} to continue.</div></div>`; }
        else if (picked.length === 1 && nonConn.length) {
          const existing = cvs().find(c => c.members.length === 2 && c.members.includes(picked[0]) && c.inmailSent);
          if (!existing) { if (credits() <= 0) { blocked = true; note = html`<div class="bm-inm warn">${icon('crown', 18)}<div class="small grow"><span class="strong">You have no InMail credits left.</span> Premium plans include monthly credits.</div><button type="button" class="btn sm tinted" data-close data-act="b.go" data-href="#/premium">See Plans</button></div>`; }
            else note = html`<div class="bm-inm">${icon('mail', 18)}<div class="small grow"><span class="strong">This is an InMail.</span> ${firstName(C.user(picked[0]))} is not a connection, so sending uses 1 of your <span class="num">${C.fmt.plural(credits(), 'credit')}</span>.</div></div>`; }
        }
        $('#bm-nm-inm').innerHTML = C._v(note);
        const b = $('#bm-nm-send'); b.disabled = blocked || !picked.length || !$('#bm-nm-text').value.trim(); b.textContent = picked.length === 1 && nonConn.length ? 'Send InMail' : 'Send';
      };
      $('#bm-to').addEventListener('input', e => { q = e.target.value; paint(); });
      $('#bm-to').addEventListener('keydown', e => { if (e.key === 'Backspace' && !e.target.value && picked.length) { picked.pop(); paint(); } if (e.key === 'Enter') { e.preventDefault(); const f = C.qs('[data-pick]', root); f && f.click(); } });
      $('#bm-nm-text').addEventListener('input', paint);
      root.addEventListener('click', e => {
        const p = e.target.closest('[data-pick]'); if (p) { picked.push(p.dataset.pick); q = ''; $('#bm-to').value = ''; paint(); $('#bm-to').focus(); return; }
        const u = e.target.closest('[data-unpick]'); if (u) { picked.splice(picked.indexOf(u.dataset.unpick), 1); paint(); $('#bm-to').focus(); }
      });
      $('#bm-nm-send').addEventListener('click', () => { const text = $('#bm-nm-text').value; const title = $('#bm-gname').value.trim(); close();
        const cv = C.openChat(picked.length === 1 ? picked[0] : picked, { title: picked.length > 1 ? title || null : null }); if (cv) sendMsg(cv, text); });
      paint();
    } });
}
C.newMessage = newMessage;

/* M3: saved replies manager */
function tplManager(){
  let editing = null;
  dlg({ title:'Saved Replies', body:'', onMount(root){
    const bd = C.qs('.dialog-bd', root);
    const paint = () => { const ts = C.col('msgTemplates'); const e = editing ? C.get('msgTemplates', editing) : null;
      bd.innerHTML = C._v(html`<p class="small muted">Save replies you send often. Write {firstName} to insert the recipient's first name.</p>
        ${ts.length ? html`<ul class="list bm-tpl-list">${ts.map(t => html`<li><div class="grow" style="min-width:0"><div class="strong">${t.title}</div><div class="small muted clamp2">${t.body}</div></div><button type="button" class="btn sm" data-tpl-edit="${t.id}">Edit</button><button type="button" class="iconbtn" data-tpl-del="${t.id}" aria-label="Delete ${t.title}">${icon('trash', 18)}</button></li>`)}</ul>` : html`<div class="bm-tpl-list">${C.ui.empty('doc', 'No saved replies', 'Create your first saved reply below.')}</div>`}
        <form class="stack bm-tpl-form" id="bm-tpl-form"><h3>${e ? 'Edit Reply' : 'New Reply'}</h3>
          <div class="field"><label for="bm-tpl-t">Title</label><input id="bm-tpl-t" class="input" name="title" required maxlength="60" value="${e ? e.title : ''}" placeholder="For example, Schedule a call"></div>
          <div class="field"><label for="bm-tpl-b">Message</label><textarea id="bm-tpl-b" class="textarea" name="body" required maxlength="1000" placeholder="Hi {firstName}, ...">${e ? e.body : ''}</textarea></div>
          <div class="row" style="justify-content:flex-end">${e ? html`<button type="button" class="btn" data-tpl-cancel>Cancel</button>` : ''}<button class="btn prominent" type="submit">${e ? 'Save Changes' : 'Add Reply'}</button></div></form>`); };
    root.addEventListener('click', ev => {
      const ed = ev.target.closest('[data-tpl-edit]'); if (ed) { editing = ed.dataset.tplEdit; paint(); C.qs('#bm-tpl-t', root).focus(); return; }
      if (ev.target.closest('[data-tpl-cancel]')) { editing = null; paint(); return; }
      const del = ev.target.closest('[data-tpl-del]'); if (del) { const t = C.remove('msgTemplates', del.dataset.tplDel); if (editing === t.id) editing = null; C.audit('template.delete', t.title); paint(); C.toast('Saved reply deleted', () => { C.col('msgTemplates').push(t); C.save(); paint(); }); }
    });
    root.addEventListener('submit', ev => { if (ev.target.id !== 'bm-tpl-form') return; ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)); const title = d.title.trim(); const body = d.body.trim(); if (!title || !body) return;
      if (editing) { C.update('msgTemplates', editing, { title, body }); C.audit('template.update', title); C.toast('Saved reply updated'); } else { C.col('msgTemplates').push({ id: C.uid('tp'), title, body, createdAt: Date.now() }); C.save(); C.audit('template.create', title); C.toast('Saved reply added'); }
      editing = null; paint(); });
    paint();
  } });
}
C.tplManager = tplManager;

/* ======================================================================
   S1  SEARCH
   ====================================================================== */
const TYPES = [['all','All'],['people','People'],['posts','Posts'],['jobs','Jobs'],['companies','Companies'],['groups','Groups'],['events','Events'],['courses','Courses']];
const SX = {
  people: q => C.col('users').filter(u => u.id !== C.db.meta.meId && matchQ(q, u.name, u.headline, u.location, (C.company(u.company) || {}).name, (u.skills || []).map(s => s.name).join(' '))),
  posts: q => C.col('posts').filter(p => !p.deleted && matchQ(q, p.text, authorName(p.author), (p.hashtags || []).join(' '), p.article && p.article.title)),
  jobs: q => C.col('jobs').filter(j => j.status !== 'closed' && matchQ(q, j.title, coOf(j).name, j.location, (j.skills || []).join(' '), j.workplace)),
  companies: q => C.col('companies').filter(c => matchQ(q, c.name, c.industry, c.hq, c.tagline, (c.specialties || []).join(' '))),
  groups: q => (C.db.groups || []).filter(g => matchQ(q, g.name, g.title, g.about, g.desc, g.description)),
  events: q => (C.db.events || []).filter(e => matchQ(q, e.title, e.name, e.about, e.desc, e.description, e.location)),
  courses: q => (C.db.courses || []).filter(c => matchQ(q, c.title, c.name, c.author, c.instructor, (c.skills || []).join(' '), c.about, c.desc)),
};
const lev = (a, b) => { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9; const d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
const didYouMean = q => { const vocab = new Set(); C.col('users').forEach(u => u.name.split(' ').forEach(w => vocab.add(w.toLowerCase())));
  C.col('companies').forEach(c => c.name.split(' ').forEach(w => vocab.add(w.toLowerCase()))); C.col('jobs').forEach(j => j.title.split(/[\s,]+/).forEach(w => w && vocab.add(w.toLowerCase())));
  const out = String(q).toLowerCase().split(/\s+/).filter(Boolean).map(w => { if (vocab.has(w)) return w; let best = null, bd = 3; vocab.forEach(v => { if (v.length < 3) return; const d = lev(w, v); if (d < bd) { bd = d; best = v; } }); return best || w; }).join(' ');
  return out !== String(q).toLowerCase().trim() ? out : null; };
const pendingInvite = id => C.col('invitations').some(i => i.from === C.db.meta.meId && i.to === id && i.status === 'pending');
const personAction = u => C.degree(u.id) === 1 ? html`<button class="btn sm" data-act="b.chat" data-id="${u.id}">Message</button>`
  : pendingInvite(u.id) ? html`<button class="btn sm" disabled>Pending</button>` : html`<button class="btn sm tinted" data-act="b.connect" data-id="${u.id}">Connect</button>`;
const personRow = u => { const mut = C.mutuals(u.id);
  return html`<li class="bm-sr">${C.avatar(u, 56)}<div class="grow" style="min-width:0"><div class="row wrap" style="gap:6px"><a class="strong" href="#/in/${u.id}">${u.name}</a><span class="tiny muted">${C.degreeLabel(u.id)}</span>${u.premium ? C.ui.premium() : ''}</div>
    <div class="small clamp2">${u.headline}</div><div class="tiny muted">${u.location}</div>${mut.length ? html`<div class="tiny muted">${firstName(C.user(mut[0]))}${mut.length > 1 ? ' and ' + C.fmt.plural(mut.length - 1, 'other mutual connection') : ' is a mutual connection'}</div>` : ''}</div>${personAction(u)}</li>`; };
const postRow = p => { const a = authorObj(p.author); const n = Object.keys(p.reactions || {}).length + (p.reactCountExtra || 0);
  return html`<li class="bm-sr top">${C.avatar(a, 40, { ring:false })}<div class="grow" style="min-width:0"><div class="small"><a class="strong" href="${String(p.author).startsWith('company:') ? '#/company/' + p.author.slice(8) : '#/in/' + p.author}">${authorName(p.author)}</a> <span class="muted">${agoTxt(p.createdAt)}</span></div>
    <a class="bm-post-snip clamp3" href="#/post/${p.id}">${p.article ? p.article.title + '. ' : ''}${p.text}</a><div class="tiny muted">${C.fmt.plural(n, 'reaction')}${p.reposts ? ' · ' + C.fmt.plural(p.reposts, 'repost') : ''}</div></div></li>`; };
const companyRow = c => { const f = C.follows(c.id);
  return html`<li class="bm-sr">${C.avatar(c, 56)}<div class="grow" style="min-width:0"><a class="strong" href="#/company/${c.id}">${c.name}</a><div class="small">${c.industry} · ${c.hq}</div><div class="tiny muted">${C.fmt.compact(c.followers)} followers${C.col('jobs').some(j => j.company === c.id) ? ' · ' + C.fmt.plural(C.col('jobs').filter(j => j.company === c.id && j.status !== 'closed').length, 'open job') : ''}</div></div>
    <button class="btn sm${f ? '' : ' tinted'}" data-act="b.follow" data-id="${c.id}" aria-pressed="${String(f)}">${f ? 'Following' : 'Follow'}</button></li>`; };
const groupRow = g => html`<li class="bm-sr">${C.avatar({ id: g.id, name: g.name || g.title, kind:'group', color: g.color }, 56)}<div class="grow" style="min-width:0"><a class="strong" href="#/groups/${g.id}">${g.name || g.title}</a><div class="small muted clamp2">${g.about || g.desc || g.description || ''}</div>${g.members ? html`<div class="tiny muted">${C.fmt.compact(Array.isArray(g.members) ? g.members.length : g.members)} members</div>` : ''}</div></li>`;
const eventRow = e => { const t = e.startsAt || e.start || e.date || e.at;
  return html`<li class="bm-sr">${tile('calendar', 56)}<div class="grow" style="min-width:0"><a class="strong" href="#/events/${e.id}">${e.title || e.name}</a><div class="small">${t ? C.fmt.datetime(t) : ''}${e.online || e.mode === 'online' ? ' · Online' : e.location ? ' · ' + e.location : ''}</div>${e.attendees ? html`<div class="tiny muted">${C.fmt.compact(Array.isArray(e.attendees) ? e.attendees.length : e.attendees)} attendees</div>` : ''}</div></li>`; };
const courseRow = c => html`<li class="bm-sr">${tile('play', 56)}<div class="grow" style="min-width:0"><a class="strong" href="#/learning/course/${c.id}">${c.title || c.name}</a><div class="small">${c.author || c.instructor || ''}${c.minutes || c.duration ? ' · ' + (c.minutes ? Math.round(c.minutes) + ' min' : c.duration) : ''}</div>${c.level ? html`<div class="tiny muted">${c.level}</div>` : ''}</div></li>`;
const jobRow = j => html`<li class="bm-sr-job">${C.jobs.card(j)}</li>`;
const ROW = { people: personRow, posts: postRow, jobs: jobRow, companies: companyRow, groups: groupRow, events: eventRow, courses: courseRow };

C.act('b.chat', el => C.openChat(el.dataset.id));
C.act('b.connect', el => { const id = el.dataset.id;
  if (typeof C.connect === 'function') { C.connect(id); return; }
  const inv = C.insert('invitations', { from: C.db.meta.meId, to:id, note:'', status:'pending' }); C.audit('invitation.send', (C.user(id) || {}).name);
  C.toast('Invitation sent to ' + (C.user(id) || {}).name, () => C.remove('invitations', inv.id)); C.rerender(); });
C.act('b.follow', el => { const on = C.toggleFollow(el.dataset.id); const c = C.company(el.dataset.id) || C.user(el.dataset.id) || {}; C.toast(on ? 'Following ' + c.name : 'Unfollowed ' + c.name, () => C.toggleFollow(el.dataset.id)); C.rerender(); });

const peopleFilter = (list, q) => { const deg = csv(q.deg); return list.filter(u => (!deg.length || deg.includes(String(Math.min(C.degree(u.id), 3)))) && (!q.loc || u.location === q.loc) && (!q.co || u.company === q.co)); };

R('/search', { title: (p, q) => q.q ? q.q + ' · Search' : 'Search', render: (p, q) => {
  const s = (q.q || '').trim(); const type = TYPES.some(t => t[0] === q.type) ? q.type : 'all';
  const res = {}; Object.keys(SX).forEach(k => { res[k] = SX[k](s); }); res.people = peopleFilter(res.people, q);
  const total = Object.values(res).reduce((a, r) => a + r.length, 0);
  const tabs = html`<nav class="tabs bm-stabs" aria-label="Result types">${TYPES.map(([v, l]) => { const n = v === 'all' ? total : res[v].length; const href = '#/search?' + new URLSearchParams(Object.assign({}, s ? { q:s } : {}, v === 'all' ? {} : { type:v })).toString();
    return html`<a href="${href}"${type === v ? raw(' aria-current="page"') : ''}>${l}${s && n ? html` <span class="num bm-tcount">${n > 99 ? '99+' : n}</span>` : ''}</a>`; })}</nav>`;
  const head = html`<div class="page-head"><div><div class="eyebrow">Search</div><h1>${s ? html`Results for “${s}”` : type === 'all' ? 'Search Circle' : TYPES.find(t => t[0] === type)[1]}</h1></div></div>`;
  if (!s && type === 'all') {
    const pop = ['Product Manager', 'Northwind Labs', 'Design Systems', 'Remote', 'Payments', 'Machine Learning', 'Bengaluru'];
    return html`<div class="bm-search">${head}${tabs}<div class="card pad bm-s-start"><h2>Find people, jobs, posts and more</h2><p class="small muted">Search by name, title, company, skill or location. Press / anywhere to jump to search.</p>
      <div class="row wrap" style="margin-top:12px">${pop.map(x => html`<a class="chip" href="#/search?q=${encodeURIComponent(x)}">${icon('search', 14)}${x}</a>`)}</div></div></div>`;
  }
  const filters = type === 'people' ? peopleFilters(q) : '';
  const list = type === 'all' ? null : res[type];
  let body;
  if ((type === 'all' && !total) || (list && !list.length)) {
    const dym = s && didYouMean(s); const fil = type === 'people' && (q.deg || q.loc || q.co);
    body = html`<div class="card">${C.ui.empty('search', s ? 'No ' + (type === 'all' ? 'results' : TYPES.find(t => t[0] === type)[1].toLowerCase()) + ' for “' + s + '”' : 'Nothing here yet', fil ? 'No one matches these filters. Try removing a filter.' : 'Check the spelling, use fewer keywords or try a broader term.',
      html`<div class="stack s8" style="align-items:center">${fil ? html`<button class="btn" data-act="b.s.clear">Clear Filters</button>` : ''}${dym ? html`<div class="small">Did you mean <a class="strong" href="#/search?q=${encodeURIComponent(dym)}${type !== 'all' ? '&type=' + type : ''}">${dym}</a>?</div>` : ''}
        ${type !== 'all' && total ? html`<a class="btn tinted" href="#/search?q=${encodeURIComponent(s)}">See All Results</a>` : ''}
        <div class="tiny muted" style="margin-top:8px">Popular searches</div><div class="row wrap" style="justify-content:center">${['Product Manager', 'Remote', 'Design Systems', 'Payments'].map(x => html`<a class="chip" href="#/search?q=${encodeURIComponent(x)}">${x}</a>`)}</div></div>`)}</div>`;
  } else if (type === 'all') {
    const order = ['people', 'jobs', 'posts', 'companies', 'groups', 'events', 'courses'].filter(k => res[k].length);
    body = html`<div class="small muted bm-count">About ${C.fmt.plural(total, 'result')}</div><div class="stack s16">${order.map(k => { const label = TYPES.find(t => t[0] === k)[1];
      return html`<section class="card" aria-labelledby="bm-sec-${k}"><div class="hd"><h2 id="bm-sec-${k}" class="bm-sec-h">${label}</h2></div><ul class="list bm-slist">${res[k].slice(0, 3).map(ROW[k])}</ul>
        ${res[k].length > 3 ? html`<div class="ft"><a class="link-chev" href="#/search?q=${encodeURIComponent(s)}&type=${k}">See All ${C.fmt.num(res[k].length)} ${label} Results</a></div>` : ''}</section>`; })}</div>`;
  } else {
    const page = Math.max(1, +q.page || 1); const per = 20; const slice = list.slice((page - 1) * per, page * per);
    const rich = type === 'posts' && C.feed && C.feed.postCard ? html`<div class="stack s16">${slice.map(p => C.feed.postCard(p))}</div>`
      : type === 'companies' && C.companyCard ? html`<div class="bm-cogrid">${slice.map(c => C.companyCard(c))}</div>`
      : html`<div class="card"><ul class="list bm-slist">${slice.map(ROW[type])}</ul></div>`;
    body = html`<div class="small muted bm-count">${list.length > per ? 'Showing ' + ((page - 1) * per + 1) + '-' + Math.min(page * per, list.length) + ' of ' + C.fmt.num(list.length) : C.fmt.plural(list.length, 'result')}</div>${rich}${pager(page, Math.ceil(list.length / per), 'b.s.page')}`;
  }
  return html`<div class="bm-search">${head}${tabs}${filters}${body}</div>`;
} });
function peopleFilters(q){
  const deg = csv(q.deg); const locs = [...new Set(C.col('users').map(u => u.location))].sort();
  return html`<div class="bm-pf" role="group" aria-label="People filters">${[['1','1st'],['2','2nd'],['3','3rd+']].map(([v, l]) => html`<button class="chip" data-act="b.s.deg" data-v="${v}" aria-pressed="${String(deg.includes(v))}">${l}</button>`)}
    <label class="sr" for="bm-pf-loc">Location</label><select id="bm-pf-loc" class="select bm-pf-sel" data-change="b.s.loc"><option value="">Any Location</option>${locs.map(l => html`<option value="${l}"${sel(q.loc === l)}>${l}</option>`)}</select>
    <label class="sr" for="bm-pf-co">Current Company</label><select id="bm-pf-co" class="select bm-pf-sel" data-change="b.s.co"><option value="">Any Current Company</option>${C.col('companies').map(c => html`<option value="${c.id}"${sel(q.co === c.id)}>${c.name}</option>`)}</select>
    ${q.deg || q.loc || q.co ? html`<button class="btn plain sm" data-act="b.s.clear">Clear Filters</button>` : ''}</div>`;
}
const pager = (page, pages, act) => pages <= 1 ? '' : html`<nav class="bm-pager" aria-label="Pages"><button class="btn sm" data-act="${act}" data-v="${page - 1}"${dis(page <= 1)}>${icon('chevL', 16)}Previous</button><span class="small muted num">Page ${page} of ${pages}</span><button class="btn sm" data-act="${act}" data-v="${page + 1}"${dis(page >= pages)}>Next${icon('chevR', 16)}</button></nav>`;
C.act('b.s.deg', el => { const d = csv(C.current.query.deg); const v = el.dataset.v; C.setQuery({ deg: (d.includes(v) ? d.filter(x => x !== v) : d.concat(v)).join(','), page:'' }); });
C.act('b.s.loc', el => C.setQuery({ loc: el.value, page:'' }));
C.act('b.s.co', el => C.setQuery({ co: el.value, page:'' }));
C.act('b.s.clear', () => C.setQuery({ deg:'', loc:'', co:'', page:'' }));
C.act('b.s.page', el => { C.setQuery({ page: el.dataset.v }); scrollTo(0, 0); });

/* ======================================================================
   J1 / J2  JOBS
   ====================================================================== */
const LEVELS = ['Internship','Entry level','Associate','Mid-Senior level','Director'];
const JTYPES = ['Full-time','Part-time','Contract','Internship'];
const WPS = ['On-site','Hybrid','Remote'];
const DATES = [['','Any Time'],['24h','Past 24 Hours'],['week','Past Week'],['month','Past Month']];
const SALS = [['','Any Salary'],['10','₹10L+'],['20','₹20L+'],['30','₹30L+'],['50','₹50L+']];
const STAGES = [['applied','Applied'],['screening','Screening'],['interview','Interview'],['offer','Offer'],['hired','Hired'],['rejected','Not Selected']];
const RATINGS = [['good','Good Fit','check'],['maybe','Maybe','info'],['not','Not a Fit','x']];

const matchLabel = score => score >= 75 ? 'Strong match' : score >= 50 ? 'Good match' : 'Partial match';
let mcache = new Map(); C.hooks.afterRender.push(() => { mcache = new Map(); });
const mySkills = () => new Set(((C.me() || {}).skills || []).map(s => s.name.toLowerCase()));
const matchFor = (skillsHave, title, loc, j) => {
  const js = j.skills || []; const matched = js.filter(s => skillsHave.has(s.toLowerCase())); const missing = js.filter(s => !skillsHave.has(s.toLowerCase()));
  const tw = String(j.title).toLowerCase().split(/[\s,]+/).filter(w => w.length > 2); const mw = String(title || '').toLowerCase();
  const t = tw.length ? tw.filter(w => mw.includes(w)).length / tw.length : 0;
  const score = Math.round(Math.min(97, 28 + 48 * (js.length ? matched.length / js.length : 0) + 18 * t + (loc && j.location === loc ? 6 : 0)));
  return { score, matched, missing, label: matchLabel(score), cls: score >= 75 ? 'hi' : score >= 50 ? 'mid' : 'lo' };
};
const matchInfo = j => { if (mcache.has(j.id)) return mcache.get(j.id); const me = C.me() || {}; const m = matchFor(mySkills(), me.title, me.location, j); mcache.set(j.id, m); return m; };
const appFor = id => C.col('applications').find(a => a.job === id);
const savedFor = id => C.col('savedJobs').find(s => s.job === id && !s.archived);
const isSaved = id => !!savedFor(id);
const myPosted = () => C.col('jobs').filter(j => j.postedBy === C.db.meta.meId);

C.jobs = {
  card(j, o = {}) {
    if (!j) return ''; const co = coOf(j); const saved = isSaved(j.id); const app = appFor(j.id); const m = o.match ? matchInfo(j) : null;
    return html`<article class="bm-jc${o.active ? ' on' : ''}"${o.active ? raw(' aria-current="true"') : ''}>
      ${C.avatar(co, 48, { square:true })}
      <div class="grow bm-jc-body">
        <h3 class="bm-jc-t"><a href="#/jobs/view/${j.id}"${o.pick ? raw(' data-act="b.jobs.pick" data-id="' + C.esc(j.id) + '"') : ''}>${j.title}</a></h3>
        <div class="small">${co.name}</div>
        <div class="small muted">${j.location} (${j.workplace})</div>
        <div class="bm-jc-meta tiny">${salary(j) ? html`<span class="num">${salary(j)}</span>` : ''}${m ? html`<span class="bm-mp ${m.cls}">${m.score}% match</span>` : ''}${j.easyApply ? html`<span class="bm-ea">${icon('zap', 12)}Easy Apply</span>` : ''}${j.status === 'closed' ? html`<span class="badge">Closed</span>` : ''}</div>
        <div class="tiny muted">${app && app.status !== 'archived' && !o.noApplied ? html`<span class="bm-ok">${icon('check', 12)}Applied ${agoTxt(app.createdAt)}</span>` : j.promoted ? 'Promoted' : cap(agoTxt(j.postedAt))} · ${j.applicants < 10 ? 'Be an early applicant' : C.fmt.plural(j.applicants, 'applicant')}</div>
      </div>
      ${o.noSave ? '' : html`<button class="iconbtn bm-save${saved ? ' is-on' : ''}" data-act="b.job.save" data-id="${j.id}" aria-pressed="${String(saved)}" aria-label="${saved ? 'Unsave' : 'Save'} ${j.title}">${icon('bookmark', 18)}</button>`}
    </article>`;
  },
  matchInfo, matchLabel: s => matchLabel(s), open: id => C.go('#/jobs/view/' + id), apply: id => easyApply(C.get('jobs', id)),
};

const toggleSave = id => { const j = C.get('jobs', id); if (!j) return; const s = savedFor(id);
  if (s) { C.remove('savedJobs', s.id); C.toast('Removed from saved jobs', () => { C.col('savedJobs').unshift(s); C.save(); }); }
  else { const n = C.insert('savedJobs', { job:id }); C.audit('job.save', j.title); C.toast('Saved ' + j.title, () => C.remove('savedJobs', n.id)); }
  C.rerender(); };
C.act('b.job.save', el => toggleSave(el.dataset.id));

/* job alerts */
const alertMatches = (a, j) => matchQ(a.q, j.title, coOf(j).name, (j.skills || []).join(' ')) && (!a.location || (a.location === 'Remote' ? j.workplace === 'Remote' : j.location === a.location || j.workplace === 'Remote'));
const newAlertJobs = a => C.col('jobs').filter(j => j.status !== 'closed' && j.postedBy !== C.db.meta.meId && j.postedAt > (a.seenAt || 0) && alertMatches(a, j));
function alertsDialog(pre){
  dlg({ title:'Job Alerts', body:'', onMount(root){
    const bd = C.qs('.dialog-bd', root);
    const paint = () => { const al = C.col('jobAlerts');
      bd.innerHTML = C._v(html`<p class="small muted">We will notify you when new jobs match these searches.</p>
        ${al.length ? html`<ul class="list bm-tpl-list">${al.map(a => html`<li><div class="grow" style="min-width:0"><a class="strong" href="#/jobs/search?keywords=${encodeURIComponent(a.q)}${a.location ? '&location=' + encodeURIComponent(a.location) : ''}" data-close>${a.q}</a><div class="small muted">${a.location || 'Any location'}</div></div>
          <label class="sr" for="bm-af-${a.id}">Frequency for ${a.q}</label><select id="bm-af-${a.id}" class="select bm-sel-sm" data-alert-freq="${a.id}"><option value="daily"${sel(a.freq === 'daily')}>Daily</option><option value="weekly"${sel(a.freq === 'weekly')}>Weekly</option></select>
          <button type="button" class="iconbtn" data-alert-del="${a.id}" aria-label="Delete alert for ${a.q}">${icon('trash', 18)}</button></li>`)}</ul>` : html`<div class="bm-tpl-list">${C.ui.empty('bell', 'No job alerts', 'Create an alert to hear about new jobs first.')}</div>`}
        <form class="stack bm-tpl-form" id="bm-alert-form"><h3>Create Alert</h3><div class="form-grid">
          <div class="field"><label for="bm-al-q">Keywords</label><input id="bm-al-q" name="q" class="input" required value="${pre.q || ''}" placeholder="Title, skill or company"></div>
          <div class="field"><label for="bm-al-l">Location</label><input id="bm-al-l" name="location" class="input" value="${pre.location || ''}" placeholder="City or Remote"></div>
          <div class="field"><label for="bm-al-f">Frequency</label><select id="bm-al-f" name="freq" class="select"><option value="daily">Daily</option><option value="weekly">Weekly</option></select></div></div>
          <div class="row" style="justify-content:flex-end"><button class="btn prominent" type="submit">Create Alert</button></div></form>`); };
    root.addEventListener('change', e => { const f = e.target.closest('[data-alert-freq]'); if (f) { C.update('jobAlerts', f.dataset.alertFreq, { freq: f.value }); C.toast('Alert frequency updated'); } });
    root.addEventListener('click', e => { const d = e.target.closest('[data-alert-del]'); if (!d) return; const a = C.remove('jobAlerts', d.dataset.alertDel); C.audit('job_alert.delete', a.q); paint(); C.toast('Alert deleted', () => { C.col('jobAlerts').push(a); C.save(); paint(); }); });
    root.addEventListener('submit', e => { if (e.target.id !== 'bm-alert-form') return; e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); if (!d.q.trim()) return;
      C.insert('jobAlerts', { q: d.q.trim(), location: d.location.trim(), freq: d.freq, seenAt: Date.now() }); C.audit('job_alert.create', d.q); C.toast('Alert created for ' + d.q.trim()); pre = {}; paint(); C.rerender(); });
    paint();
  }, onClose: () => C.rerender() });
}
C.act('b.alerts', el => alertsDialog({ q: el.dataset.q || '', location: el.dataset.loc || '' }));

/* jobs home */
const searchForm = (q = {}, big) => html`<form class="bm-jsf${big ? ' big' : ''}" data-submit="b.jobs.search" role="search" aria-label="Search jobs">
  <div class="bm-jsf-f">${icon('search', 18)}<label class="sr" for="bm-kw">Title, skill or company</label><input id="bm-kw" name="keywords" class="input" placeholder="Title, skill or company" value="${q.keywords || ''}"></div>
  <div class="bm-jsf-f">${icon('mappin', 18)}<label class="sr" for="bm-loc">City or Remote</label><input id="bm-loc" name="location" class="input" placeholder="City or Remote" value="${q.location || ''}" list="bm-cities"></div>
  <datalist id="bm-cities">${['Remote', 'Bengaluru, Karnataka', 'Mumbai, Maharashtra', 'Hyderabad, Telangana', 'Pune, Maharashtra', 'Delhi, India', 'Chennai, Tamil Nadu', 'Gurugram, Haryana'].map(c => html`<option value="${c}"></option>`)}</datalist>
  <button class="btn prominent" type="submit">Search</button></form>`;
C.act('b.jobs.search', (form, ev, d) => { const kw = (d.keywords || '').trim(); const loc = (d.location || '').trim();
  if (kw) { const list = C.col('recentJobSearches'); const ex = list.find(r => r.keywords.toLowerCase() === kw.toLowerCase() && (r.location || '') === loc); if (ex) C.remove('recentJobSearches', ex.id); C.insert('recentJobSearches', { keywords:kw, location:loc, at: Date.now() }); C.db.recentJobSearches = C.col('recentJobSearches').slice(0, 6); C.save(); }
  const keep = C.current.path === '/jobs/search' ? Object.assign({}, C.current.query) : {}; delete keep.id; delete keep.page;
  const q = Object.assign(keep, { keywords:kw, location:loc }); Object.keys(q).forEach(k => !q[k] && delete q[k]);
  C.go('#/jobs/search?' + new URLSearchParams(q).toString()); });

R('/jobs', { title:'Jobs', render: () => {
  const all = C.col('jobs').filter(j => j.status !== 'closed' && j.postedBy !== C.db.meta.meId);
  const top = all.slice().sort((a, b) => matchInfo(b).score - matchInfo(a).score).slice(0, 4);
  const rec = all.filter(j => !top.includes(j)).sort((a, b) => b.postedAt - a.postedAt).slice(0, 5);
  const recent = C.col('recentJobSearches').slice(0, 4); const al = C.col('jobAlerts');
  const newCounts = al.map(a => newAlertJobs(a).length);
  const apps = C.col('applications'); const counts = { saved: C.col('savedJobs').filter(s => !s.archived && !appFor(s.job)).length, applied: apps.filter(a => a.status === 'applied').length, interviewing: apps.filter(a => a.status === 'interviewing').length };
  const posted = myPosted();
  setTimeout(() => { let ch = false; al.forEach(a => { if (newAlertJobs(a).length) { a.seenAt = Date.now(); ch = true; } }); if (ch) { C.save(); C.shell.update('/jobs'); } }, 0);
  return html`<div class="l2 bm-jobs">
    <div class="stack s16">
      <section class="card pad bm-jhero"><h1>Find your next role</h1><p class="small muted">Jobs matched to your skills, ${C.fmt.plural(C.col('jobs').filter(j => j.status !== 'closed').length, 'open role')} across India and remote.</p>${searchForm({}, true)}
        ${recent.length ? html`<div class="bm-recent"><div class="tiny muted strong">Recent searches</div><div class="row wrap">${recent.map(r => html`<a class="chip" href="#/jobs/search?keywords=${encodeURIComponent(r.keywords)}${r.location ? '&location=' + encodeURIComponent(r.location) : ''}">${icon('clock', 14)}${r.keywords}${r.location ? html`<span class="muted"> · ${r.location.split(',')[0]}</span>` : ''}</a>`)}</div></div>` : ''}</section>
      <section class="card" aria-labelledby="bm-tp"><div class="hd"><h2 id="bm-tp">Top Job Picks for You</h2><p class="small muted">Based on your profile, skills and searches</p></div>
        <ul class="list bm-jlist">${top.map(j => html`<li>${C.jobs.card(j, { match:true })}</li>`)}</ul><div class="ft"><a class="link-chev" href="#/jobs/search">Show All Jobs</a></div></section>
      <section class="card" aria-labelledby="bm-rc"><div class="hd"><h2 id="bm-rc">Recommended for You</h2><p class="small muted">Recently posted roles you may like</p></div>
        <ul class="list bm-jlist">${rec.map(j => html`<li>${C.jobs.card(j, { match:true })}</li>`)}</ul><div class="ft"><a class="link-chev" href="#/jobs/search?sort=recent">Show All Recent Jobs</a></div></section>
    </div>
    <aside class="stack s16" aria-label="Your jobs">
      <section class="card" aria-labelledby="bm-mj"><div class="hd"><h2 id="bm-mj" class="bm-rail-h">My Jobs</h2></div><ul class="list">
        ${[['saved','Saved Jobs','bookmark'],['applied','Applied','send'],['interviewing','Interviewing','calendar']].map(([k, l, ic]) => html`<li class="link bm-li-link"><a href="#/my-items/jobs?tab=${k}" class="bm-rowlink">${icon(ic, 18)}<span class="grow">${l}</span><span class="num muted">${counts[k]}</span>${icon('chevR', 16, 'chev')}</a></li>`)}</ul></section>
      <section class="card" aria-labelledby="bm-ja"><div class="hd row between"><h2 id="bm-ja" class="bm-rail-h">Job Alerts</h2><button class="btn plain sm" data-act="b.alerts">Manage</button></div>
        ${al.length ? html`<ul class="list">${al.map((a, i) => html`<li class="bm-li-link"><a class="bm-rowlink" href="#/jobs/search?keywords=${encodeURIComponent(a.q)}${a.location ? '&location=' + encodeURIComponent(a.location) : ''}">${icon('bell', 18)}<span class="grow" style="min-width:0"><span class="strong ellipsis" style="display:block">${a.q}</span><span class="tiny muted">${a.location || 'Any location'} · ${a.freq === 'weekly' ? 'Weekly' : 'Daily'}</span></span>${newCounts[i] ? html`<span class="badge blue num">${newCounts[i]} new</span>` : ''}</a></li>`)}</ul>`
          : html`<p class="small muted pad" style="padding-top:8px">No alerts yet.</p>`}
        <div class="ft"><button class="btn sm tinted" data-act="b.alerts">${icon('plus', 16)}Create Alert</button></div></section>
      <section class="card" aria-labelledby="bm-pj"><div class="hd"><h2 id="bm-pj" class="bm-rail-h">Hiring</h2></div>
        ${posted.length ? html`<ul class="list">${posted.map(j => html`<li class="bm-li-link"><a class="bm-rowlink" href="#/jobs/manage/${j.id}">${C.avatar(coOf(j), 32, { square:true })}<span class="grow" style="min-width:0"><span class="strong ellipsis" style="display:block">${j.title}</span><span class="tiny muted">${C.fmt.plural(C.where('jobApplicants', a => a.job === j.id).length, 'applicant')} · ${j.status === 'closed' ? 'Closed' : 'Open'}</span></span>${icon('chevR', 16, 'chev')}</a></li>`)}</ul>` : html`<p class="small muted pad" style="padding-top:8px">Post a job to reach qualified candidates.</p>`}
        <div class="ft"><a class="btn sm" href="#/jobs/post">${icon('pen', 16)}Post a Job</a></div></section>
      ${C.hasPremium() ? '' : html`<section class="card pad bm-prem-cta"><div class="row">${C.ui.premium()}<span class="strong">See how you compare</span></div><p class="small muted">Premium Career shows applicant insights and jobs where you would be a top applicant.</p><a class="btn sm tinted" href="#/premium">Try Premium for ₹0</a></section>`}
    </aside></div>`;
} });

/* jobs search */
const jobPass = (j, q, skip) => {
  if (j.status === 'closed') return false;
  if (q.keywords && !matchQ(q.keywords, j.title, coOf(j).name, (j.skills || []).join(' '))) return false;
  if (q.location) { const L = q.location.toLowerCase(); if (L === 'remote' ? j.workplace !== 'Remote' : !(j.location || '').toLowerCase().includes(L.split(',')[0].trim())) return false; }
  if (q.date && skip !== 'date') { const span = { '24h': D, week: 7 * D, month: 30 * D }[q.date]; if (span && Date.now() - j.postedAt > span) return false; }
  for (const [k, f] of [['level','level'],['company','company'],['jtype','type'],['wp','workplace']]) { if (skip === k) continue; const L = csv(q[k]); if (L.length && !L.includes(j[f])) return false; }
  if (q.easy && skip !== 'easy' && !j.easyApply) return false;
  if (q.u10 && skip !== 'u10' && !(j.applicants < 10)) return false;
  if (q.sal && skip !== 'sal' && !((j.salaryMax || j.salary || 0) >= +q.sal * 1e5)) return false;
  return true;
};
const searchJobs = (q, skip) => { const r = C.col('jobs').filter(j => jobPass(j, q, skip));
  if (q.sort === 'recent') r.sort((a, b) => b.postedAt - a.postedAt); else r.sort((a, b) => matchInfo(b).score - matchInfo(a).score || b.postedAt - a.postedAt); return r; };
const FKEYS = ['date','level','company','jtype','wp','easy','u10','sal','sort'];
const activeCount = q => ['date','level','company','jtype','wp','easy','u10','sal'].reduce((n, k) => n + (k === 'level' || k === 'company' || k === 'jtype' || k === 'wp' ? csv(q[k]).length : q[k] ? 1 : 0), 0);
const FDEF = {
  date: { label:'Date Posted', type:'radio', opts: DATES },
  level: { label:'Experience Level', type:'check', opts: LEVELS.map(l => [l, l]) },
  company: { label:'Company', type:'check', opts: () => C.col('companies').map(c => [c.id, c.name]) },
  jtype: { label:'Job Type', type:'check', opts: JTYPES.map(l => [l, l]) },
  wp: { label:'Workplace', type:'check', opts: WPS.map(l => [l, l]) },
  sal: { label:'Salary', type:'radio', opts: SALS },
};
const chipLabel = (k, q) => { const d = FDEF[k]; const v = csv(q[k]); if (!v.length) return d.label;
  const opts = typeof d.opts === 'function' ? d.opts() : d.opts; const first = (opts.find(o => o[0] === v[0]) || [0, v[0]])[1]; return v.length > 1 ? first + ' +' + (v.length - 1) : first; };

R('/jobs/search', { title: (p, q) => (q.keywords ? q.keywords + ' jobs' : 'Job search'), render: (p, q) => {
  const list = searchJobs(q); const per = 25; const pages = Math.max(1, Math.ceil(list.length / per)); const page = Math.min(Math.max(1, +q.page || 1), pages);
  const slice = list.slice((page - 1) * per, page * per); const cur = (q.id && C.get('jobs', q.id)) || slice[0];
  const title = (q.keywords ? q.keywords + ' jobs' : 'Jobs for you') + (q.location ? ' in ' + q.location.split(',')[0] : '');
  const n = activeCount(q); const alertOn = q.keywords && C.col('jobAlerts').find(a => a.q.toLowerCase() === q.keywords.toLowerCase() && (a.location || '') === (q.location || ''));
  return html`<div class="bm-js">
    <div class="bm-js-top">${searchForm(q)}
      <div class="bm-chips hscroll" role="toolbar" aria-label="Filters">
        <button class="chip" data-act="b.jf.all" aria-pressed="${String(n > 0)}">${icon('filter', 14)}All Filters${n ? html` <span class="num">${n}</span>` : ''}</button>
        ${['date','level','wp','jtype','company','sal'].map(k => html`<button class="chip" data-act="b.jf.pop" data-k="${k}" aria-haspopup="true" aria-pressed="${String(!!q[k])}">${chipLabel(k, q)}${icon('chevD', 14)}</button>`)}
        <button class="chip" data-act="b.jf.toggle" data-k="easy" aria-pressed="${String(!!q.easy)}">${icon('zap', 14)}Easy Apply</button>
        <button class="chip" data-act="b.jf.toggle" data-k="u10" aria-pressed="${String(!!q.u10)}">Under 10 Applicants</button>
        ${n ? html`<button class="btn plain sm" data-act="b.jf.reset">Reset</button>` : ''}
      </div></div>
    <div class="bm-js-grid${list.length ? '' : ' empty'}">
      <section class="card bm-js-list" aria-labelledby="bm-js-h">
        <div class="bm-js-hd"><div class="grow" style="min-width:0"><h1 id="bm-js-h" class="bm-js-h1">${title}</h1><div class="small muted num">${list.length ? 'Showing ' + ((page - 1) * per + 1) + '-' + Math.min(page * per, list.length) + ' of ' + C.fmt.plural(list.length, 'result') : 'No results'}</div></div>
          ${q.keywords ? html`<button class="btn sm${alertOn ? '' : ' tinted'}" data-act="b.jf.alert" aria-pressed="${String(!!alertOn)}">${icon('bell', 16)}${alertOn ? 'Alert On' : 'Set Alert'}</button>` : ''}</div>
        ${list.length ? html`<ul class="list bm-jlist">${slice.map(j => html`<li>${C.jobs.card(j, { pick:true, match:true, active: !narrow() && cur && j.id === cur.id })}</li>`)}</ul>${pager(page, pages, 'b.jf.page')}`
          : C.ui.empty('search', 'No jobs match your search', 'Try removing a filter, widening the location or using a different keyword.', html`<div class="row" style="justify-content:center">${n ? html`<button class="btn prominent" data-act="b.jf.reset">Clear Filters</button>` : ''}${q.keywords || q.location ? html`<a class="btn" href="#/jobs/search">Show All Jobs</a>` : ''}</div>`)}
      </section>
      ${list.length && cur ? html`<section class="card bm-js-detail" aria-label="Job details">${jobDetail(cur, {})}</section>` : ''}
    </div></div>`;
}, mount: () => { const d = C.qs('.bm-js-detail'); if (d) d.scrollTop = 0; } });
C.act('b.jobs.pick', el => { if (narrow()) C.go('#/jobs/view/' + el.dataset.id); else { C.setQuery({ id: el.dataset.id }); const d = C.qs('.bm-js-detail'); if (d) d.scrollTop = 0; } });
C.act('b.jf.toggle', el => C.setQuery({ [el.dataset.k]: C.current.query[el.dataset.k] ? '' : '1', page:'', id:'' }));
C.act('b.jf.reset', () => { const q = C.current.query; C.go('#/jobs/search?' + new URLSearchParams(Object.fromEntries(Object.entries({ keywords: q.keywords, location: q.location }).filter(e => e[1]))).toString()); });
C.act('b.jf.page', el => { C.setQuery({ page: el.dataset.v, id:'' }); const l = C.qs('.bm-js-list'); l && l.scrollIntoView({ block:'start' }); });
C.act('b.jf.alert', () => { const q = C.current.query; const a = C.col('jobAlerts').find(x => x.q.toLowerCase() === q.keywords.toLowerCase() && (x.location || '') === (q.location || ''));
  if (a) { C.remove('jobAlerts', a.id); C.toast('Alert turned off', () => { C.col('jobAlerts').push(a); C.save(); }); }
  else { const n = C.insert('jobAlerts', { q: q.keywords, location: q.location || '', freq:'daily', seenAt: Date.now() }); C.audit('job_alert.create', q.keywords); C.toast('Alert on. We will send new matches daily.', () => C.remove('jobAlerts', n.id)); }
  C.rerender(); });

/* filter popover (apply on change) */
C.act('b.jf.pop', el => {
  C.qsa('.popover').forEach(p => p.remove());
  const k = el.dataset.k; const d = FDEF[k]; const pop = document.createElement('div'); pop.className = 'popover bm-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', d.label);
  const paint = () => { const q = C.current.query; const v = csv(q[k]); const opts = typeof d.opts === 'function' ? d.opts() : d.opts;
    pop.innerHTML = C._v(html`<div class="bm-pop-h">${d.label}</div><div class="bm-pop-b">${opts.map(([val, lbl]) => { const cnt = d.type === 'check' ? searchJobs(Object.assign({}, q, { [k]: val }), '').length : null;
      return html`<label class="bm-opt"><input type="${d.type === 'check' ? 'checkbox' : 'radio'}" class="check" name="bm-pop-${k}" value="${val}"${chk(d.type === 'check' ? v.includes(val) : (q[k] || '') === val)}><span class="grow">${lbl}</span>${cnt != null ? html`<span class="tiny muted num">${cnt}</span>` : ''}</label>`; })}</div>
      <div class="bm-pop-f"><span class="small muted num">${C.fmt.plural(searchJobs(q).length, 'result')}</span><button class="btn sm prominent" data-done>Done</button></div>`); };
  paint(); document.body.appendChild(pop);
  const r = el.getBoundingClientRect(); const pw = pop.offsetWidth; pop.style.left = Math.max(8, Math.min(r.left, innerWidth - pw - 8)) + 'px'; pop.style.top = (r.bottom + 6) + 'px';
  const close = () => { pop.remove(); document.removeEventListener('mousedown', out, true); document.removeEventListener('keydown', key, true); };
  const out = e => { if (!pop.contains(e.target) && !e.target.closest('[data-act="b.jf.pop"]')) close(); };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(); const c = C.qs('[data-act="b.jf.pop"][data-k="' + k + '"]'); c && c.focus(); } };
  setTimeout(() => { document.addEventListener('mousedown', out, true); document.addEventListener('keydown', key, true); });
  pop.addEventListener('change', () => { const vals = C.qsa('input:checked', pop).map(i => i.value).filter(Boolean); C.setQuery({ [k]: vals.join(','), page:'', id:'' }); paint(); });
  pop.addEventListener('click', e => { if (e.target.closest('[data-done]')) close(); });
  const f = C.qs('input', pop); f && f.focus();
});

/* All Filters sheet */
C.act('b.jf.all', () => {
  const st = {}; FKEYS.forEach(k => st[k] = C.current.query[k] || ''); const base = Object.assign({}, C.current.query);
  const sec = (k) => { const d = FDEF[k]; const opts = typeof d.opts === 'function' ? d.opts() : d.opts; const v = csv(st[k]);
    return html`<fieldset class="bm-fs"><legend>${d.label}</legend><div class="bm-fs-opts">${opts.map(([val, lbl]) => html`<label class="bm-opt"><input type="${d.type === 'check' ? 'checkbox' : 'radio'}" class="check" name="${k}" value="${val}"${chk(d.type === 'check' ? v.includes(val) : st[k] === val)}><span>${lbl}</span></label>`)}</div></fieldset>`; };
  dlg({ title:'All Filters', drawer: !narrow(), body: html`<form id="bm-allf" class="stack s16">
      <fieldset class="bm-fs"><legend>Sort By</legend><div class="bm-fs-opts">${[['', 'Most Relevant'], ['recent', 'Most Recent']].map(([v, l]) => html`<label class="bm-opt"><input type="radio" class="check" name="sort" value="${v}"${chk(st.sort === v)}><span>${l}</span></label>`)}</div></fieldset>
      ${sec('date')}${sec('level')}${sec('wp')}${sec('jtype')}
      <ul class="list bm-sw"><li><label class="grow" for="bm-sw-easy">Easy Apply</label><input id="bm-sw-easy" type="checkbox" class="switch" name="easy" value="1"${chk(st.easy)}></li><li><label class="grow" for="bm-sw-u10">Under 10 Applicants</label><input id="bm-sw-u10" type="checkbox" class="switch" name="u10" value="1"${chk(st.u10)}></li></ul>
      ${sec('sal')}${sec('company')}</form>`,
    foot: html`<button class="btn" id="bm-allf-reset">Reset</button><button class="btn prominent" id="bm-allf-go">Show Results</button>`,
    onMount(root, close){
      const form = C.qs('#bm-allf', root); const go = C.qs('#bm-allf-go', root); root.style.maxHeight = '100dvh'; C.qs('.dialog-bd', root).style.minHeight = '0'; /* core drawer body does not shrink: see docs/requests-b.md */
      const read = () => { const fd = new FormData(form); FKEYS.forEach(k => { st[k] = fd.getAll(k).filter(Boolean).join(','); }); };
      const upd = () => { read(); go.textContent = 'Show ' + C.fmt.plural(searchJobs(Object.assign({}, base, st)).length, 'Result'); };
      form.addEventListener('change', upd); upd();
      C.qs('#bm-allf-reset', root).onclick = () => { C.qsa('input', form).forEach(i => { i.checked = (i.type === 'radio' && i.value === ''); }); upd(); };
      go.onclick = () => { read(); close(); const q = Object.assign({}, base, st); delete q.page; delete q.id; Object.keys(q).forEach(k => !q[k] && delete q[k]); C.go('#/jobs/search?' + new URLSearchParams(q).toString()); };
    } });
});

/* job detail */
const ring = (pct, size = 64) => { const r = (size - 8) / 2; const c = 2 * Math.PI * r;
  return html`<span class="bm-ring" style="width:${size}px;height:${size}px" role="img" aria-label="Match score ${pct} percent"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--fill-2)" stroke-width="6"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(c * pct / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><span class="num">${pct}%</span></span>`; };
function applyArea(j){
  const app = appFor(j.id); const saved = isSaved(j.id); const mine = j.postedBy === C.db.meta.meId;
  const main = mine ? html`<a class="btn prominent" href="#/jobs/manage/${j.id}">Manage Applicants</a>`
    : app && app.status !== 'archived' ? html`<span class="bm-applied">${icon('check', 16)}Applied ${agoTxt(app.createdAt)}</span><a class="btn" href="#/my-items/jobs?tab=${app.status === 'interviewing' ? 'interviewing' : 'applied'}">View in My Jobs</a>`
    : j.status === 'closed' ? html`<span class="badge">No longer accepting applications</span>`
    : j.easyApply ? html`<button class="btn prominent" data-act="b.apply" data-id="${j.id}">${icon('zap', 16)}Easy Apply</button>` : html`<button class="btn prominent" data-act="b.applyext" data-id="${j.id}">Apply on Company Site${icon('arrowR', 16)}</button>`;
  return html`<div class="row wrap bm-jd-acts">${main}${mine ? '' : html`<button class="btn${saved ? ' tinted' : ''}" data-act="b.job.save" data-id="${j.id}" aria-pressed="${String(saved)}">${icon('bookmark', 16)}${saved ? 'Saved' : 'Save'}</button>`}<button class="btn icon" data-act="b.job.share" data-id="${j.id}" aria-label="Share Job" aria-haspopup="menu">${icon('send', 18)}</button></div>`;
}
function jobDetail(j, o){
  const co = coOf(j); const m = matchInfo(j); const mine = j.postedBy === C.db.meta.meId;
  const know = C.col('users').filter(u => u.company === j.company && u.id !== C.db.meta.meId && C.degree(u.id) === 1);
  const second = C.col('users').filter(u => u.company === j.company && C.degree(u.id) === 2).length;
  return html`<article class="bm-jd${o.full ? ' full' : ''}">
    <div class="bm-jd-head">
      <div class="row">${C.avatar(co, 32, { square:true })}<a class="strong small" href="#/company/${co.id}">${co.name}</a></div>
      ${o.full ? html`<h1 class="bm-jd-title">${j.title}</h1>` : html`<h2 class="bm-jd-title"><a href="#/jobs/view/${j.id}">${j.title}</a></h2>`}
      <div class="small muted">${j.location} · ${agoTxt(j.postedAt)} · ${C.fmt.plural(j.applicants, 'applicant')}${mine ? ' · ' + C.fmt.num(j.views || 0) + ' views' : ''}</div>
      <div class="row wrap bm-jd-tags"><span class="badge">${icon('briefcase', 12)}${j.workplace}</span><span class="badge">${j.type}</span><span class="badge">${j.level}</span>${salary(j) ? html`<span class="badge green num">${salary(j)}</span>` : ''}${j.easyApply ? html`<span class="badge blue">${icon('zap', 12)}Easy Apply</span>` : ''}</div>
      ${applyArea(j)}
    </div>
    ${mine ? '' : html`<section class="bm-jd-sec bm-match" aria-labelledby="bm-m-${j.id}"><div class="row" style="gap:16px">${ring(m.score)}<div class="grow"><h3 id="bm-m-${j.id}">${m.label}</h3><p class="small muted">Based on skills, seniority and location. You have ${m.matched.length} of ${(j.skills || []).length} skills listed in this job.</p></div></div>
      <div class="bm-skills"><div><div class="tiny strong bm-sk-h">Skills you have</div><div class="row wrap">${m.matched.length ? m.matched.map(s => html`<span class="badge green">${icon('check', 12)}${s}</span>`) : html`<span class="small muted">None yet</span>`}</div></div>
        <div><div class="tiny strong bm-sk-h">Skills to build</div><div class="row wrap">${m.missing.length ? m.missing.map(s => html`<span class="badge">${icon('plus', 12)}${s}</span>`) : html`<span class="small muted">You have every listed skill</span>`}</div></div></div></section>`}
    <section class="bm-jd-sec"><h3>About the Job</h3><p>${j.about}</p>
      ${j.resp ? html`<h4>What you will do</h4><ul class="bm-ul">${j.resp.map(x => html`<li>${x}</li>`)}</ul>` : ''}
      ${j.quals ? html`<h4>What you bring</h4><ul class="bm-ul">${j.quals.map(x => html`<li>${x}</li>`)}</ul>` : ''}</section>
    <section class="bm-jd-sec"><h3>About the Company</h3>
      ${o.full && C.companyCard ? C.companyCard(co) : html`<div class="row" style="gap:12px">${C.avatar(co, 48, { square:true })}<div class="grow" style="min-width:0"><a class="strong" href="#/company/${co.id}">${co.name}</a><div class="small muted">${co.industry}${co.size ? ' · ' + co.size + ' employees' : ''}</div><div class="tiny muted">${C.fmt.compact(co.followers || 0)} followers</div></div>${co.id && C.company(co.id) ? html`<button class="btn sm${C.follows(co.id) ? '' : ' tinted'}" data-act="b.follow" data-id="${co.id}" aria-pressed="${String(C.follows(co.id))}">${C.follows(co.id) ? 'Following' : 'Follow'}</button>` : ''}</div>${co.about ? html`<p class="small" style="margin-top:12px">${co.about}</p>` : ''}`}</section>
    <section class="bm-jd-sec"><h3>People You Know at ${co.name}</h3>
      ${know.length ? html`<ul class="list bm-know">${know.slice(0, o.full ? 5 : 3).map(u => html`<li>${C.avatar(u, 40, { ring:false })}<div class="grow" style="min-width:0"><a class="strong" href="#/in/${u.id}">${u.name}</a><div class="tiny muted ellipsis">${u.headline}</div></div><button class="btn sm" data-act="b.chat" data-id="${u.id}">Message</button></li>`)}</ul>
        <p class="tiny muted">${know.length > 1 ? 'Ask a connection for a referral to stand out.' : 'Ask for a referral to stand out.'}${second ? ' ' + C.fmt.plural(second, '2nd-degree connection') + ' also work here.' : ''}</p>`
        : html`<p class="small muted">No 1st-degree connections work here yet.${second ? ' ' + C.fmt.plural(second, '2nd-degree connection') + ' do.' : ''}</p>`}</section>
  </article>`;
}
C.act('b.applyext', async el => { const j = C.get('jobs', el.dataset.id); if (!j) return;
  if (await C.confirm({ title:'Track this application?', body: coOf(j).name + ' takes applications on its own site. In this sample nothing opens, but you can track the job as applied in My Jobs.', ok:'Track as Applied' })) {
    C.insert('applications', { job:j.id, status:'applied', external:true }); C.audit('job.apply.external', j.title); C.toast('Tracking ' + j.title + ' in My Jobs'); C.rerender(); } });
C.act('b.job.share', el => { const j = C.get('jobs', el.dataset.id); if (!j) return; const url = location.href.split('#')[0] + '#/jobs/view/' + j.id;
  const items = [{ label:'Copy Link', icon:'link', onClick: () => { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => C.toast('Link copied'), () => C.toast('Link copied')); } },
    { label:'Send in a Message', icon:'send', onClick: () => newMessage({ text: 'Thought you might like this role: ' + j.title + ' at ' + coOf(j).name + '. ' + url }) }];
  if (C.feed && C.feed.composer) items.push({ label:'Share in a Post', icon:'edit', onClick: () => C.feed.composer({ prefill: 'Hiring: ' + j.title + ' at ' + coOf(j).name + '. ' + url }) });
  C.menu(el, items); });

R('/jobs/view/:id', { title: p => { const j = C.get('jobs', p.id); return j ? j.title + ' · Jobs' : 'Job'; }, render: p => {
  const j = C.get('jobs', p.id);
  if (!j) return html`<div class="card"><h1 class="sr">Job not found</h1>${C.ui.empty('briefcase', 'This job is no longer available', 'It may have been closed or removed.', html`<a class="btn prominent" href="#/jobs">Browse Jobs</a>`)}</div>`;
  const m = matchInfo(j); const sim = C.col('jobs').filter(x => x.id !== j.id && x.status !== 'closed' && (x.company === j.company || x.title.split(' ').some(w => w.length > 3 && j.title.includes(w)))).slice(0, 4);
  const appl = j.applicants || 0; const seniority = [['Entry level', .18], ['Senior level', .42], ['Manager', .22], ['Director', .08], ['Other', .10]].map(([l, f]) => [l, Math.round(appl * f)]);
  return html`<nav class="bm-crumb small"><a href="#/jobs">Jobs</a> ${icon('chevR', 14, 'chev')} <span class="muted">${j.title}</span></nav>
  <div class="l2 bm-jview"><div class="card pad">${jobDetail(j, { full:true })}</div>
    <aside class="stack s16" aria-label="More about this job">
      ${j.postedBy === C.db.meta.meId ? '' : html`<section class="card pad"><h2 class="bm-rail-h">Applicant Insights</h2>${C.hasPremium() ? html`<p class="small muted">${m.label}: ${m.score}% compared with ${C.fmt.plural(appl, 'other applicant')}. Based on skills, seniority and location.</p><div style="margin-top:12px">${C.ui.barList(seniority)}</div><p class="tiny muted" style="margin-top:8px">Seniority of applicants</p>`
        : html`<p class="small muted">See how you compare with ${C.fmt.plural(appl, 'other applicant')}, their seniority and top skills.</p><a class="btn sm tinted" href="#/premium" style="margin-top:12px">${icon('crown', 16)}Try Premium for ₹0</a>`}</section>`}
      <section class="card pad"><h2 class="bm-rail-h">Job Alert</h2><p class="small muted">Get notified about new ${j.title.split(',')[0]} jobs${j.location ? ' in ' + j.location.split(',')[0] : ''}.</p><button class="btn sm tinted" data-act="b.alerts" data-q="${j.title.split(',')[0]}" data-loc="${j.location}" style="margin-top:12px">${icon('bell', 16)}Create Job Alert</button></section>
      ${sim.length ? html`<section class="card"><div class="hd"><h2 class="bm-rail-h">Similar Jobs</h2></div><ul class="list bm-jlist compact">${sim.map(x => html`<li>${C.jobs.card(x)}</li>`)}</ul></section>` : ''}
    </aside></div>`;
} });

/* ======================================================================
   J3  EASY APPLY
   ====================================================================== */
function easyApply(j){
  if (!j) return; if (appFor(j.id) && appFor(j.id).status !== 'archived') { C.toast('You already applied to this job'); return; }
  const qs = j.questions || []; const steps = ['Contact Info', 'Resume'].concat(qs.length ? ['Screening Questions'] : [], ['Review']);
  const st = { i:0, c: Object.assign({}, C.db.meta.bContact || { name: C.me().name, email:'', code:'+91', phone:'' }), resume: (C.col('resumes')[0] || {}).id, answers: {}, err: {}, done:false, follow:true };
  const co = coOf(j);
  dlg({ title:'Apply to ' + co.name, body:'', foot: html`<span></span>`, size:'', onMount(root, close){
    const bd = C.qs('.dialog-bd', root); const ft = C.qs('.dialog-ft', root);
    const field = (k, label, type, extra = '') => html`<div class="field"><label for="bm-ea-${k}">${label}</label><input id="bm-ea-${k}" class="input" type="${type}" data-c="${k}" value="${st.c[k] || ''}"${st.err[k] ? raw(' aria-invalid="true" aria-describedby="bm-ea-' + k + '-e"') : ''}${raw(extra)}>${st.err[k] ? html`<div class="err" id="bm-ea-${k}-e">${icon('alert', 14)}${st.err[k]}</div>` : ''}</div>`;
    const paint = () => {
      if (st.done) {
        bd.innerHTML = C._v(html`<div class="bm-ea-done"><span class="bm-ea-ok">${icon('check', 28)}</span><h3>Application sent to ${co.name}</h3><p class="small muted">We sent your application for ${j.title}. Track it any time in My Jobs. ${co.name} usually responds within a week.</p></div>`);
        ft.innerHTML = C._v(html`<button class="btn" data-close>Done</button><button class="btn prominent" data-ea="myjobs">View My Jobs</button>`); return; }
      const s = steps[st.i]; const pct = Math.round((st.i + 1) / steps.length * 100);
      let body;
      if (s === 'Contact Info') body = html`<div class="row" style="gap:12px">${C.avatar(C.me(), 48, { ring:false })}<div><div class="strong">${C.me().name}</div><div class="small muted">${C.me().headline}</div></div></div>
        <div class="form-grid">${field('name', 'Full Name', 'text', ' autocomplete="name" autofocus')}${field('email', 'Email Address', 'email', ' autocomplete="email"')}
        <div class="field"><label for="bm-ea-code">Country Code</label><select id="bm-ea-code" class="select" data-c="code">${['+91', '+65', '+44', '+1', '+971'].map(c => html`<option${sel(st.c.code === c)}>${c}</option>`)}</select></div>${field('phone', 'Mobile Number', 'tel', ' autocomplete="tel"')}
        <div class="full">${field('location', 'City', 'text')}</div></div>`;
      else if (s === 'Resume') body = html`<p class="small muted">Choose a resume to send. Only ${co.name} will see it.</p><div class="stack s8" role="radiogroup" aria-label="Resume">${C.col('resumes').map(r => html`<label class="bm-resume${st.resume === r.id ? ' on' : ''}"><input type="radio" class="check" name="bm-resume" value="${r.id}"${chk(st.resume === r.id)}${st.resume === r.id ? raw(' autofocus') : ''}>${tile('doc', 40)}<span class="grow" style="min-width:0"><span class="strong ellipsis" style="display:block">${r.name}</span><span class="tiny muted">${r.size} · Uploaded ${C.fmt.date(r.at)}</span></span></label>`)}</div>
        ${st.err.resume ? html`<div class="err small" style="color:var(--red)">${icon('alert', 14)} ${st.err.resume}</div>` : ''}
        <button type="button" class="btn tinted" data-ea="upload">${icon('upload', 16)}Upload Resume</button><p class="tiny muted">PDF or DOCX, up to 2 MB. In this sample, uploading adds a placeholder file.</p>`;
      else if (s === 'Screening Questions') body = html`<p class="small muted">${co.name} asks every applicant these questions.</p>${qs.map((q, i) => { const e = st.err['q' + i]; const v = st.answers[i] || '';
        return q.type === 'yesno' ? html`<fieldset class="bm-fs"><legend>${q.q}${q.must ? html` <span class="tiny muted">Required qualification</span>` : ''}</legend><div class="row" style="gap:8px">${['Yes', 'No'].map(o => html`<label class="bm-yn${v === o ? ' on' : ''}"><input type="radio" class="check" name="bm-q${i}" value="${o}" data-q="${i}"${chk(v === o)}${i === 0 && o === 'Yes' ? raw(' autofocus') : ''}${e ? raw(' aria-invalid="true"') : ''}>${o}</label>`)}</div>${e ? html`<div class="err">${icon('alert', 14)}${e}</div>` : ''}</fieldset>`
          : html`<div class="field"><label for="bm-q${i}">${q.q}</label><input id="bm-q${i}" class="input bm-num" ${raw(q.type === 'number' ? 'type="number" min="0" max="50" step="1" inputmode="numeric"' : 'type="text"')} data-q="${i}" value="${v}"${i === 0 ? raw(' autofocus') : ''}${e ? raw(' aria-invalid="true" aria-describedby="bm-q' + i + '-e"') : ''}>${e ? html`<div class="err" id="bm-q${i}-e">${icon('alert', 14)}${e}</div>` : html`<div class="hint">${q.type === 'number' ? 'Whole number between 0 and 50' : 'Short answer'}</div>`}</div>`; })}`;
      else { const r = C.get('resumes', st.resume) || {};
        body = html`<dl class="bm-review"><div><dt>Contact</dt><dd>${st.c.name}<br>${st.c.email}<br><span class="num">${st.c.code} ${st.c.phone}</span>${st.c.location ? html`<br>${st.c.location}` : ''}</dd><button type="button" class="btn plain sm" data-ea-go="0">Edit</button></div>
          <div><dt>Resume</dt><dd>${r.name}</dd><button type="button" class="btn plain sm" data-ea-go="1">Edit</button></div>
          ${qs.length ? html`<div><dt>Answers</dt><dd>${qs.map((q, i) => html`<div class="small"><span class="muted">${q.q}</span><br>${st.answers[i]}</div>`)}</dd><button type="button" class="btn plain sm" data-ea-go="2">Edit</button></div>` : ''}</dl>
          <label class="row small" style="margin-top:12px"><input type="checkbox" class="check" data-follow${chk(st.follow)} autofocus> Follow ${co.name} to stay up to date</label>`; }
      bd.innerHTML = C._v(html`<div class="bm-ea-prog"><div class="row between small"><span class="strong">${s}</span><span class="muted num">Step ${st.i + 1} of ${steps.length}</span></div><div class="bar" role="progressbar" aria-label="Application progress" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div></div><div class="stack s16 bm-ea-body">${body}</div>`);
      ft.innerHTML = C._v(html`${st.i > 0 ? html`<button class="btn" data-ea="back">Back</button>` : html`<button class="btn" data-close>Cancel</button>`}<button class="btn prominent" data-ea="next">${s === 'Review' ? 'Submit Application' : 'Next'}</button>`);
    };
    const validate = () => { st.err = {}; const s = steps[st.i];
      if (s === 'Contact Info') { if (!String(st.c.name || '').trim()) st.err.name = 'Enter your full name'; if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(st.c.email || '')) st.err.email = 'Enter a valid email address'; if (String(st.c.phone || '').replace(/\D/g, '').length < 8) st.err.phone = 'Enter a valid mobile number'; }
      if (s === 'Resume' && !st.resume) st.err.resume = 'Choose or upload a resume';
      if (s === 'Screening Questions') qs.forEach((q, i) => { const v = String(st.answers[i] == null ? '' : st.answers[i]).trim();
        if (!v) st.err['q' + i] = q.type === 'yesno' ? 'Choose Yes or No' : 'Enter an answer';
        else if (q.type === 'number' && (!/^\d+$/.test(v) || +v > 50)) st.err['q' + i] = 'Enter a whole number between 0 and 50'; });
      return !Object.keys(st.err).length; };
    const submit = () => {
      const r = C.get('resumes', st.resume) || {};
      C.db.meta.bContact = Object.assign({}, st.c);
      const app = C.insert('applications', { job:j.id, status:'applied', resume: r.name, contact: Object.assign({}, st.c), answers: qs.map((q, i) => st.answers[i]) });
      j.applicants = (j.applicants || 0) + 1;
      if (j.postedBy && j.postedBy !== C.db.meta.meId) {} // external poster
      if (st.follow && co.id && C.company(co.id) && !C.follows(co.id)) C.toggleFollow(co.id);
      C.notify({ type:'job', actor: co.id, text: 'Your application for ' + j.title + ' was sent to ' + co.name + '.', ref: j.id, kind:'jobs' });
      C.audit('job.apply', j.title + ' at ' + co.name);
      if (C.automation && C.automation.fire) { try { C.automation.fire('application.new', { app, user: C.db.meta.meId, summary: C.me().name + ' applied to ' + j.title + ' at ' + co.name, values:{ job: j.title, location: j.location, company: co.name } }); } catch (e) { console.warn(e); } }
      C.save(); st.done = true; paint(); C.announce('Application sent');
    };
    root.addEventListener('input', e => { const c = e.target.dataset.c; if (c) st.c[c] = e.target.value; const q = e.target.dataset.q; if (q != null && e.target.type !== 'radio') st.answers[q] = e.target.value; });
    root.addEventListener('change', e => { const t = e.target; if (t.dataset.c) st.c[t.dataset.c] = t.value; if (t.name === 'bm-resume') { st.resume = t.value; paint(); C.qs('input[name=bm-resume]:checked', root).focus(); }
      if (t.dataset.q != null && t.type === 'radio') { st.answers[t.dataset.q] = t.value; delete st.err['q' + t.dataset.q]; paint(); const f = C.qs('input[name="' + t.name + '"]:checked', root); f && f.focus(); }
      if (t.hasAttribute('data-follow')) st.follow = t.checked; });
    root.addEventListener('click', e => { const b = e.target.closest('[data-ea],[data-ea-go]'); if (!b) return;
      if (b.dataset.eaGo != null) { st.i = +b.dataset.eaGo; paint(); const f = C.qs('.bm-ea-body [autofocus]', root); f && f.focus(); return; }
      const a = b.dataset.ea;
      if (a === 'back') { st.i--; st.err = {}; paint(); const f = C.qs('.bm-ea-body [autofocus]', root); f && f.focus(); }
      if (a === 'next') { if (!validate()) { paint(); const inv = C.qs('[aria-invalid=true]', root); inv && inv.focus(); return; } if (steps[st.i] === 'Review') submit(); else { st.i++; paint(); const f = C.qs('.bm-ea-body [autofocus]', root) || C.qs('.bm-ea-body input, .bm-ea-body select', root); f && f.focus(); } }
      if (a === 'upload') { const d = new Date(); const r = { id: C.uid('rs'), name: 'Aarav_Shah_Resume_' + d.getDate() + '_' + d.toLocaleString('en-IN', { month:'short' }) + '.pdf', size:'176 KB', at: Date.now() }; C.col('resumes').unshift(r); C.save(); st.resume = r.id; delete st.err.resume; paint(); C.toast('Resume uploaded'); }
      if (a === 'myjobs') { close(); C.go('#/my-items/jobs?tab=applied'); }
    });
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input.input')) { e.preventDefault(); C.qs('[data-ea=next]', root).click(); } });
    paint();
  }, onClose: () => C.rerender() });
}
C.act('b.apply', el => easyApply(C.get('jobs', el.dataset.id)));

/* ======================================================================
   J4  MY JOBS
   ====================================================================== */
R('/my-items/jobs', { title:'My Jobs', render: (p, q) => {
  const tab = ['saved', 'applied', 'interviewing', 'archived'].includes(q.tab) ? q.tab : 'saved';
  const apps = C.col('applications'); const sj = C.col('savedJobs');
  const rows = {
    saved: sj.filter(s => !s.archived && !(appFor(s.job) && appFor(s.job).status !== 'archived')).map(s => ({ kind:'saved', rec:s, job: C.get('jobs', s.job), at: s.createdAt })),
    applied: apps.filter(a => a.status === 'applied').map(a => ({ kind:'app', rec:a, job: C.get('jobs', a.job), at: a.createdAt })),
    interviewing: apps.filter(a => a.status === 'interviewing').map(a => ({ kind:'app', rec:a, job: C.get('jobs', a.job), at: a.updatedAt || a.createdAt })),
    archived: sj.filter(s => s.archived).map(s => ({ kind:'saved', rec:s, job: C.get('jobs', s.job), at: s.updatedAt || s.createdAt })).concat(apps.filter(a => a.status === 'archived').map(a => ({ kind:'app', rec:a, job: C.get('jobs', a.job), at: a.updatedAt || a.createdAt }))),
  };
  Object.values(rows).forEach(r => { for (let i = r.length - 1; i >= 0; i--) if (!r[i].job) r.splice(i, 1); r.sort((a, b) => b.at - a.at); });
  const L = rows[tab];
  const status = r => r.kind === 'saved' ? 'Saved ' + agoTxt(r.rec.createdAt) : r.rec.status === 'interviewing' ? 'Interviewing · applied ' + agoTxt(r.rec.createdAt) : r.rec.status === 'archived' ? 'Archived · applied ' + agoTxt(r.rec.createdAt) : (r.rec.external ? 'Applied on company site ' : 'Applied ') + agoTxt(r.rec.createdAt);
  const primary = r => { const j = r.job;
    if (tab === 'saved') return j.easyApply && j.status !== 'closed' ? html`<button class="btn sm prominent" data-act="b.apply" data-id="${j.id}">Easy Apply</button>` : html`<a class="btn sm" href="#/jobs/view/${j.id}">View Job</a>`;
    if (tab === 'applied') return html`<button class="btn sm tinted" data-act="b.mj.move" data-kind="app" data-id="${r.rec.id}" data-v="interviewing">Mark Interviewing</button>`;
    if (tab === 'interviewing') return html`<a class="btn sm" href="#/jobs/view/${j.id}">View Job</a>`;
    return html`<button class="btn sm" data-act="b.mj.move" data-kind="${r.kind}" data-id="${r.rec.id}" data-v="restore">Restore</button>`; };
  const empt = { saved: ['bookmark', 'No saved jobs', 'Save jobs while you browse to come back to them later.'], applied: ['send', 'No active applications', 'Jobs you apply to appear here so you can track them.'], interviewing: ['calendar', 'No interviews yet', 'Move an application here when a company invites you to interview.'], archived: ['archive', 'Nothing archived', 'Archive jobs you no longer want to track.'] }[tab];
  return html`<div class="l1 bm-mj"><div class="page-head"><div><div class="eyebrow">My Items</div><h1>My Jobs</h1></div><a class="btn" href="#/jobs/search">${icon('search', 16)}Find Jobs</a></div>
    <div class="bm-segwrap" style="margin-bottom:16px">${C.ui.segLinks([['saved', 'Saved'], ['applied', 'Applied'], ['interviewing', 'Interviewing'], ['archived', 'Archived']].map(([k, l]) => ['#/my-items/jobs?tab=' + k, l, rows[k].length]), '#/my-items/jobs?tab=' + tab)}</div>
    <div class="card">${L.length ? html`<ul class="list bm-jlist bm-mjlist">${L.map(r => html`<li><div class="bm-mj-row">${C.jobs.card(r.job, { noSave:true, noApplied:true })}<div class="bm-mj-acts"><span class="tiny muted bm-mj-st">${status(r)}</span><div class="row">${primary(r)}<button class="iconbtn" data-act="b.mj.menu" data-kind="${r.kind}" data-id="${r.rec.id}" aria-label="More Actions for ${r.job.title}" aria-haspopup="menu">${icon('more')}</button></div></div></div></li>`)}</ul>`
      : C.ui.empty(empt[0], empt[1], empt[2], html`<a class="btn prominent" href="#/jobs">Browse Jobs</a>`)}</div></div>`;
} });
const moveRec = (kind, id, v) => {
  const col = kind === 'saved' ? 'savedJobs' : 'applications'; const r = C.get(col, id); if (!r) return; const before = Object.assign({}, r); const j = C.get('jobs', r.job) || {};
  const undo = () => { Object.keys(r).forEach(k => delete r[k]); Object.assign(r, before); C.save(); };
  if (v === 'delete') { C.remove(col, id); C.audit(kind === 'saved' ? 'job.unsave' : 'job.application.withdraw', j.title); C.toast(kind === 'saved' ? 'Removed from saved jobs' : 'Application withdrawn', () => { C.col(col).unshift(before); C.save(); }); C.rerender(); return; }
  if (kind === 'saved') C.update(col, id, { archived: v === 'archived' });
  else if (v === 'restore') C.update(col, id, { status: r.prev || 'applied' });
  else C.update(col, id, { status: v, prev: r.status });
  C.audit('job.tracker.move', j.title + ' -> ' + v);
  C.toast(v === 'archived' ? 'Archived' : v === 'restore' ? 'Restored' : 'Moved to ' + (v === 'interviewing' ? 'Interviewing' : 'Applied'), undo); C.rerender();
};
C.act('b.mj.move', el => moveRec(el.dataset.kind, el.dataset.id, el.dataset.v));
C.act('b.mj.menu', el => { const k = el.dataset.kind; const id = el.dataset.id; const r = C.get(k === 'saved' ? 'savedJobs' : 'applications', id); if (!r) return; const items = [{ label:'View Job', icon:'briefcase', href:'#/jobs/view/' + r.job }];
  if (k === 'app' && r.status === 'applied') items.push({ label:'Move to Interviewing', icon:'calendar', onClick: () => moveRec(k, id, 'interviewing') });
  if (k === 'app' && r.status === 'interviewing') items.push({ label:'Move to Applied', icon:'send', onClick: () => moveRec(k, id, 'applied') });
  if ((k === 'saved' && !r.archived) || (k === 'app' && r.status !== 'archived')) items.push({ label:'Archive', icon:'archive', onClick: () => moveRec(k, id, 'archived') });
  else items.push({ label:'Restore', icon:'refresh', onClick: () => moveRec(k, id, 'restore') });
  items.push({ sep:true }, k === 'saved' ? { label:'Unsave Job', icon:'trash', danger:true, onClick: () => moveRec(k, id, 'delete') } : { label:'Withdraw Application', icon:'trash', danger:true, onClick: () => moveRec(k, id, 'delete') });
  C.menu(el, items); });

/* ======================================================================
   J5  POST A JOB + APPLICANT MANAGEMENT
   ====================================================================== */
const PSTEPS = ['Basics', 'Description', 'Screening', 'Budget', 'Review'];
const QPRESETS = [['Years of experience', 'How many years of {skill} experience do you have?', 'number'], ['Work authorisation', 'Are you legally authorised to work in India?', 'yesno'], ['Onsite work', 'Are you comfortable working from our {city} office?', 'yesno'], ['Notice period', 'Can you join within 30 days?', 'yesno'], ['Custom question', '', 'text']];
let perr = {};
const draft = () => C.db.meta.bJobDraft || (C.db.meta.bJobDraft = { title:'', company: (C.me() || {}).company || 'northwind', workplace:'Hybrid', location: (C.me() || {}).location || 'Bengaluru, Karnataka', type:'Full-time', level:'Mid-Senior level', salary:'', salaryMax:'', about:'', skills:[], questions:[{ q:'Are you legally authorised to work in India?', type:'yesno', must:true }], mode:'free', daily:1000, days:30 });
const SUGG = t => { t = String(t || '').toLowerCase(); const map = [['design', ['Figma', 'Design Systems', 'User Research', 'Prototyping']], ['product', ['Product Strategy', 'Roadmapping', 'A/B Testing', 'Stakeholder Management']], ['engineer', ['System Design', 'React', 'TypeScript', 'AWS']], ['data', ['SQL', 'Python', 'Machine Learning', 'Data Analysis']], ['sales', ['B2B Sales', 'Negotiation', 'Communication']], ['market', ['Go-to-Market', 'Analytics', 'Public Speaking']]];
  const out = []; map.forEach(([k, s]) => { if (t.includes(k)) out.push(...s); }); return [...new Set(out.length ? out : ['Communication', 'Leadership', 'Agile', 'Analytics'])]; };
const pvalidate = (i, d) => { const e = {};
  if (i === 0) { if (d.title.trim().length < 3) e.title = 'Enter a job title'; if (!d.location.trim()) e.location = 'Enter a location'; if (d.salary && d.salaryMax && +d.salaryMax < +d.salary) e.salaryMax = 'Maximum must be more than minimum'; }
  if (i === 1) { if (d.about.trim().length < 60) e.about = 'Write at least 60 characters so candidates understand the role (' + d.about.trim().length + ' so far)'; if (!d.skills.length) e.skills = 'Add at least one skill'; }
  if (i === 2) d.questions.forEach((q, k) => { if (!q.q.trim()) e['q' + k] = 'Write the question or remove it'; });
  return e; };
const perrHTML = k => perr[k] ? html`<div class="err" id="bm-pe-${k}">${icon('alert', 14)}${perr[k]}</div>` : '';
const pinv = k => perr[k] ? raw(' aria-invalid="true" aria-describedby="bm-pe-' + k + '"') : '';

R('/jobs/post', { title:'Post a Job', render: (p, q) => {
  const d = draft(); const i = Math.min(Math.max(0, (+q.step || 1) - 1), PSTEPS.length - 1);
  const coSel = html`<select id="bm-p-company" class="select" data-change="b.post.f" data-k="company">${C.col('companies').map(c => html`<option value="${c.id}"${sel(d.company === c.id)}>${c.name}</option>`)}</select>`;
  let body;
  if (i === 0) body = html`<div class="form-grid">
    <div class="field full"><label for="bm-p-title">Job Title</label><input id="bm-p-title" class="input" data-input="b.post.f" data-k="title" value="${d.title}" placeholder="For example, Senior Product Designer" maxlength="80"${pinv('title')}>${perrHTML('title')}</div>
    <div class="field"><label for="bm-p-company">Company</label>${coSel}</div>
    <div class="field"><label for="bm-p-loc">Location</label><input id="bm-p-loc" class="input" data-input="b.post.f" data-k="location" value="${d.location}" list="bm-cities2"${pinv('location')}><datalist id="bm-cities2">${['Bengaluru, Karnataka', 'Mumbai, Maharashtra', 'Hyderabad, Telangana', 'Pune, Maharashtra', 'Delhi, India', 'Chennai, Tamil Nadu', 'Gurugram, Haryana'].map(c => html`<option value="${c}"></option>`)}</datalist>${perrHTML('location')}</div>
    <fieldset class="bm-fs full"><legend>Workplace Type</legend><div class="bm-wp">${[['On-site', 'Employees come to work in person', 'building'], ['Hybrid', 'Employees work on-site and off-site', 'layers'], ['Remote', 'Employees work off-site', 'globe']].map(([v, h, ic]) => html`<label class="bm-wpc${d.workplace === v ? ' on' : ''}"><input type="radio" class="sr" name="bm-wp" value="${v}" data-change="b.post.f" data-k="workplace"${chk(d.workplace === v)}>${icon(ic, 20)}<span class="strong">${v}</span><span class="tiny muted">${h}</span></label>`)}</div></fieldset>
    <div class="field"><label for="bm-p-type">Job Type</label><select id="bm-p-type" class="select" data-change="b.post.f" data-k="type">${JTYPES.map(t => html`<option${sel(d.type === t)}>${t}</option>`)}</select></div>
    <div class="field"><label for="bm-p-level">Experience Level</label><select id="bm-p-level" class="select" data-change="b.post.f" data-k="level">${LEVELS.map(t => html`<option${sel(d.level === t)}>${t}</option>`)}</select></div>
    <div class="field"><label for="bm-p-smin">Salary From (lakh per year)</label><input id="bm-p-smin" class="input" type="number" min="0" max="500" inputmode="decimal" data-input="b.post.f" data-k="salary" value="${d.salary}" placeholder="Optional, for example 30"></div>
    <div class="field"><label for="bm-p-smax">Salary To (lakh per year)</label><input id="bm-p-smax" class="input" type="number" min="0" max="500" inputmode="decimal" data-input="b.post.f" data-k="salaryMax" value="${d.salaryMax}" placeholder="Optional, for example 45"${pinv('salaryMax')}>${perrHTML('salaryMax')}<div class="hint">Jobs that show pay get more applicants.</div></div></div>`;
  else if (i === 1) { const sug = SUGG(d.title).filter(s => !d.skills.includes(s));
    body = html`<div class="field"><label for="bm-p-about">Description</label><textarea id="bm-p-about" class="textarea bm-p-about" data-input="b.post.f" data-k="about" placeholder="Describe the role, the team and what success looks like in the first six months."${pinv('about')}>${d.about}</textarea>${perrHTML('about') || html`<div class="hint">At least 60 characters.</div>`}
      <div><button type="button" class="btn sm tinted" data-act="b.post.aidesc">${icon('sparkle', 16)}Write With AI</button></div></div>
      <div class="field"><label for="bm-p-skill">Skills</label><div class="row wrap">${d.skills.map((s, k) => html`<span class="bm-tochip">${s}<button type="button" class="iconbtn bm-x" data-act="b.post.rmskill" data-i="${k}" aria-label="Remove ${s}">${icon('x', 14)}</button></span>`)}</div>
        <div class="row"><input id="bm-p-skill" class="input" placeholder="Add a skill and press Enter" maxlength="40"${pinv('skills')}><button type="button" class="btn" data-act="b.post.addskill">Add Skill</button></div>${perrHTML('skills') || html`<div class="hint">Up to 10 skills. Candidates see how they match.</div>`}
        ${sug.length && d.skills.length < 10 ? html`<div class="row wrap"><span class="tiny muted">Suggested</span>${sug.map(s => html`<button type="button" class="chip" data-act="b.post.sugskill" data-v="${s}">${icon('plus', 14)}${s}</button>`)}</div>` : ''}</div>`; }
  else if (i === 2) body = html`<p class="small muted">Screening questions help you find qualified applicants faster. Mark a question as required to flag applicants who do not meet it.</p>
    <ul class="list bm-qlist">${d.questions.map((qq, k) => html`<li><div class="stack s8 grow">
      <div class="field"><label for="bm-pq-${k}">Question ${k + 1}</label><input id="bm-pq-${k}" class="input" data-input="b.post.q" data-i="${k}" data-k="q" value="${qq.q}" placeholder="Write your question"${pinv('q' + k)}>${perrHTML('q' + k)}</div>
      <div class="row wrap"><label class="sr" for="bm-pqt-${k}">Answer type</label><select id="bm-pqt-${k}" class="select bm-sel-sm" data-change="b.post.q" data-i="${k}" data-k="type"><option value="yesno"${sel(qq.type === 'yesno')}>Yes or No</option><option value="number"${sel(qq.type === 'number')}>Number</option><option value="text"${sel(qq.type === 'text')}>Short Answer</option></select>
        <label class="row small"><input type="checkbox" class="check" data-change="b.post.q" data-i="${k}" data-k="must"${chk(qq.must)}>Required qualification</label></div></div>
      <button type="button" class="iconbtn" data-act="b.post.rmq" data-i="${k}" aria-label="Remove question ${k + 1}">${icon('trash', 18)}</button></li>`)}</ul>
    ${d.questions.length < 8 ? html`<div class="stack s8"><span class="tiny muted strong">Add a question</span><div class="row wrap">${QPRESETS.map(([l], k) => html`<button type="button" class="chip" data-act="b.post.addq" data-i="${k}">${icon('plus', 14)}${l}</button>`)}</div></div>` : ''}`;
  else if (i === 3) { const total = d.mode === 'promoted' ? d.daily * d.days : 0; const reach = d.mode === 'promoted' ? Math.round(d.daily * 1.8) : 120;
    body = html`<div class="bm-wp two">${[['free', 'Basic', 'Free', 'Shown to people who search for this kind of role.'], ['promoted', 'Promoted', 'Pay per day', 'Featured in search, recommendations and job alerts.']].map(([v, l, pr, h]) => html`<label class="bm-wpc${d.mode === v ? ' on' : ''}"><input type="radio" class="sr" name="bm-mode" value="${v}" data-change="b.post.f" data-k="mode"${chk(d.mode === v)}><span class="strong">${l}</span><span class="small">${pr}</span><span class="tiny muted">${h}</span></label>`)}</div>
      ${d.mode === 'promoted' ? html`<div class="form-grid"><div class="field"><label for="bm-p-daily">Daily Budget</label><select id="bm-p-daily" class="select" data-change="b.post.f" data-k="daily">${[500, 1000, 1500, 2500, 5000].map(v => html`<option value="${v}"${sel(+d.daily === v)}>${C.fmt.inr(v)} per day</option>`)}</select></div>
        <div class="field"><label for="bm-p-days">Duration</label><select id="bm-p-days" class="select" data-change="b.post.f" data-k="days">${[15, 30, 60].map(v => html`<option value="${v}"${sel(+d.days === v)}>${v} days</option>`)}</select></div></div>` : ''}
      <div class="stats"><div class="stat"><div class="lbl">Estimated applicants per week</div><div class="val">${C.fmt.num(Math.round(reach / 4))}-${C.fmt.num(Math.round(reach / 2.5))}</div></div><div class="stat"><div class="lbl">Total budget</div><div class="val">${C.fmt.inr(total)}</div></div></div>
      <p class="tiny muted">${d.mode === 'promoted' ? 'You are charged only for the days the job is open. Close it any time to stop spending.' : 'Basic jobs are free. You can promote this job later.'}</p>`; }
  else { const co = C.company(d.company) || {};
    body = html`<dl class="bm-review">
      <div><dt>Job</dt><dd><span class="strong">${d.title || 'Untitled'}</span><br>${co.name} · ${d.location} (${d.workplace})<br>${d.type} · ${d.level}${d.salary ? html`<br><span class="num">${salary({ salary: d.salary * 1e5, salaryMax: d.salaryMax ? d.salaryMax * 1e5 : 0 })}</span>` : ''}</dd><a class="btn plain sm" href="#/jobs/post?step=1">Edit</a></div>
      <div><dt>Description</dt><dd><p class="small clamp3">${d.about}</p><div class="row wrap" style="margin-top:8px">${d.skills.map(s => html`<span class="badge">${s}</span>`)}</div></dd><a class="btn plain sm" href="#/jobs/post?step=2">Edit</a></div>
      <div><dt>Screening</dt><dd>${d.questions.length ? d.questions.map(qq => html`<div class="small">${qq.q}${qq.must ? html` <span class="tiny muted">(required)</span>` : ''}</div>`) : html`<span class="small muted">No questions</span>`}</dd><a class="btn plain sm" href="#/jobs/post?step=3">Edit</a></div>
      <div><dt>Budget</dt><dd>${d.mode === 'promoted' ? html`Promoted · <span class="num">${C.fmt.inr(d.daily)}</span> per day for ${d.days} days (<span class="num">${C.fmt.inr(d.daily * d.days)}</span> total)` : 'Basic (free)'}</dd><a class="btn plain sm" href="#/jobs/post?step=4">Edit</a></div></dl>`; }
  const preview = { id:'preview', title: d.title || 'Job title', company: d.company, location: d.location || 'Location', workplace: d.workplace, type: d.type, level: d.level, salary: d.salary ? d.salary * 1e5 : 0, salaryMax: d.salaryMax ? d.salaryMax * 1e5 : 0, applicants: 0, easyApply: true, promoted: d.mode === 'promoted', postedAt: Date.now(), skills: d.skills };
  return html`<div class="page-head"><div><div class="eyebrow">Hire</div><h1>Post a Job</h1></div>${myPosted().length ? html`<a class="btn" href="#/jobs/manage/${myPosted()[0].id}">Manage Posted Jobs</a>` : ''}</div>
  <div class="l2 bm-post"><section class="card pad">
    <ol class="bm-steps" aria-label="Steps">${PSTEPS.map((s, k) => html`<li class="${k < i ? 'done' : k === i ? 'cur' : ''}"${k === i ? raw(' aria-current="step"') : ''}><span class="bm-stepn num">${k < i ? icon('check', 14) : k + 1}</span><span class="bm-stepl">${s}</span></li>`)}</ol>
    <h2 class="bm-post-h">${['Tell us about the role', 'Describe the job', 'Screen applicants', 'Set a budget', 'Review and post'][i]}</h2>
    <div class="stack s16">${body}</div>
    <div class="bm-post-ft">${i > 0 ? html`<a class="btn" href="#/jobs/post?step=${i}">Back</a>` : html`<button class="btn" data-act="b.post.discard">Discard Draft</button>`}<span class="grow"></span>${i < PSTEPS.length - 1 ? html`<button class="btn prominent" data-act="b.post.next" data-i="${i}">Next</button>` : html`<button class="btn prominent" data-act="b.post.publish">Post Job</button>`}</div>
  </section>
  <aside class="stack s16" aria-label="Preview"><section class="card"><div class="hd"><h2 class="bm-rail-h">Preview</h2><p class="tiny muted">How your job appears in search</p></div><div class="bm-prev">${C.jobs.card(preview, { noSave:true })}</div></section>
    <section class="card pad"><h2 class="bm-rail-h">Tips</h2><ul class="bm-ul small muted"><li>Use a standard title candidates search for.</li><li>Show a salary range to get up to 30% more applicants.</li><li>Keep screening to the 2 or 3 questions that matter most.</li></ul></section></aside></div>`;
}, mount: () => { const s = C.qs('#bm-p-skill'); if (s) s.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(s.value); } }); } });
C.act('b.post.f', el => { const d = draft(); const k = el.dataset.k; d[k] = el.type === 'checkbox' ? el.checked : el.value; C.save();
  if (perr[k]) { delete perr[k]; const e = C.qs('#bm-pe-' + k); e && e.remove(); el.removeAttribute('aria-invalid'); }
  if (el.tagName === 'SELECT' || el.type === 'radio') C.rerender();
  const pv = C.qs('.bm-prev'); if (pv && el.tagName === 'INPUT' && el.type !== 'radio') { const t = C.qs('.bm-jc-t a', pv); if (k === 'title' && t) t.textContent = el.value || 'Job title'; } });
C.act('b.post.q', el => { const d = draft(); const q = d.questions[+el.dataset.i]; if (!q) return; const k = el.dataset.k; q[k] = el.type === 'checkbox' ? el.checked : el.value; C.save(); if (el.tagName === 'SELECT') C.rerender(); });
const addSkill = v => { v = String(v || '').trim(); const d = draft(); if (!v) return; if (d.skills.length >= 10) { C.toast('You can add up to 10 skills'); return; } if (!d.skills.some(s => s.toLowerCase() === v.toLowerCase())) d.skills.push(v); delete perr.skills; C.save(); C.rerender(); const s = C.qs('#bm-p-skill'); s && s.focus(); };
C.act('b.post.addskill', () => addSkill((C.qs('#bm-p-skill') || {}).value));
C.act('b.post.sugskill', el => addSkill(el.dataset.v));
C.act('b.post.rmskill', el => { draft().skills.splice(+el.dataset.i, 1); C.save(); C.rerender(); });
C.act('b.post.addq', el => { const d = draft(); const [, t, type] = QPRESETS[+el.dataset.i]; d.questions.push({ q: t.replace('{skill}', d.skills[0] || 'relevant').replace('{city}', d.location.split(',')[0] || 'our'), type, must:false }); C.save(); C.rerender(); const ins = C.qsa('[data-act-q], .bm-qlist input.input'); const last = ins[ins.length - 1]; last && last.focus(); });
C.act('b.post.rmq', el => { const d = draft(); const [q] = d.questions.splice(+el.dataset.i, 1); C.save(); C.rerender(); C.toast('Question removed', () => { d.questions.splice(+el.dataset.i, 0, q); C.save(); }); });
C.act('b.post.aidesc', () => { const d = draft(); const co = C.company(d.company) || {}; const t = d.title.trim() || 'this role';
  d.about = co.name + ' is hiring a ' + t + ' to join our team in ' + (d.location.split(',')[0] || 'India') + ' (' + d.workplace.toLowerCase() + '). You will own meaningful outcomes from day one, work closely with ' + (/design/i.test(t) ? 'product managers and engineers' : /engineer/i.test(t) ? 'product, design and platform teams' : 'engineering, design and business leaders') + ', and help shape how we build.\n\nIn your first six months you will ship work customers notice, set clear goals with your manager, and raise the bar for craft on the team.' + (d.skills.length ? '\n\nYou will do well here if you bring strength in ' + d.skills.slice(0, 3).join(', ') + '.' : '');
  C.save(); delete perr.about; C.rerender(); C.toast('Draft added. Edit it to make it yours.'); });
C.act('b.post.next', el => { const i = +el.dataset.i; perr = pvalidate(i, draft()); if (Object.keys(perr).length) { C.rerender(); const f = C.qs('[aria-invalid=true]'); f && f.focus(); return; } C.go('#/jobs/post?step=' + (i + 2)); });
C.act('b.post.discard', async () => { if (await C.confirm({ title:'Discard this draft?', body:'Your job details will be cleared.', ok:'Discard Draft', danger:true })) { delete C.db.meta.bJobDraft; perr = {}; C.save(); C.rerender(); } });
C.act('b.post.publish', () => { const d = draft(); for (let i = 0; i < 3; i++) { perr = pvalidate(i, d); if (Object.keys(perr).length) { goTo('#/jobs/post?step=' + (i + 1)); toastAfter('Some details need attention'); return; } }
  const j = C.insert('jobs', { title: d.title.trim(), company: d.company, location: d.location.trim(), workplace: d.workplace, type: d.type, level: d.level, salary: d.salary ? +d.salary * 1e5 : 0, salaryMax: d.salaryMax ? +d.salaryMax * 1e5 : 0,
    applicants:0, easyApply:true, promoted: d.mode === 'promoted', postedAt: Date.now(), poster: C.db.meta.meId, postedBy: C.db.meta.meId, status:'open', views:0, skills: d.skills.slice(), about: d.about.trim(),
    questions: d.questions.filter(q => q.q.trim()).map(q => Object.assign({}, q)), budget:{ mode: d.mode, daily: +d.daily, days: +d.days } });
  delete C.db.meta.bJobDraft; perr = {}; C.save(); C.audit('job.post', j.title + ' (' + (d.mode === 'promoted' ? 'promoted, ' + C.fmt.inr(d.daily * d.days) : 'basic') + ')');
  C.notify({ type:'job', actor: j.company, text:'Your job post ' + j.title + ' is live.', ref: j.id, kind:'jobs' }); goTo('#/jobs/manage/' + j.id); toastAfter('Your job is live'); });

R('/jobs/manage/:id', { title: p => { const j = C.get('jobs', p.id); return j ? 'Applicants for ' + j.title : 'Manage job'; }, render: (p, q) => {
  const j = C.get('jobs', p.id);
  if (!j || j.postedBy !== C.db.meta.meId) return html`<div class="card"><h1 class="sr">Manage job</h1>${C.ui.empty('lock', j ? 'You do not manage this job' : 'Job not found', j ? 'Only the person who posted a job can see its applicants.' : 'It may have been removed.', html`<a class="btn prominent" href="#/jobs/post">Post a Job</a>`)}</div>`;
  const co = coOf(j); const all = C.where('jobApplicants', a => a.job === j.id).sort((a, b) => b.createdAt - a.createdAt);
  const rf = q.rating || 'all'; const sf = q.stage || '';
  const list = all.filter(a => (rf === 'all' || (rf === 'unrated' ? !a.rating : a.rating === rf)) && (!sf || a.stage === sf));
  const cnt = k => all.filter(a => k === 'unrated' ? !a.rating : a.rating === k).length;
  const qs = j.questions || [];
  const meets = a => { const must = qs.map((qq, i) => [qq, i]).filter(([qq]) => qq.must); const ok = must.filter(([qq, i]) => qq.type === 'number' ? +a.answers[i] >= (+qq.ideal || 0) : qq.type === 'yesno' ? a.answers[i] === (qq.ideal || 'Yes') : !!a.answers[i]).length; return [ok, must.length]; };
  return html`<nav class="bm-crumb small"><a href="#/jobs">Jobs</a> ${icon('chevR', 14, 'chev')} <span class="muted">Manage</span></nav>
  <section class="card pad bm-mg-head"><div class="row top" style="gap:16px">${C.avatar(co, 56, { square:true })}<div class="grow" style="min-width:0"><h1 class="bm-mg-h1">${j.title}</h1><div class="small muted">${co.name} · ${j.location} (${j.workplace}) · Posted ${agoTxt(j.postedAt)}</div>
    <div class="row wrap" style="margin-top:8px"><span class="badge ${j.status === 'closed' ? '' : 'green'}">${j.status === 'closed' ? 'Closed' : 'Open'}</span>${j.promoted ? html`<span class="badge blue">Promoted</span>` : html`<span class="badge">Basic</span>`}</div></div>
    <div class="row wrap bm-mg-acts"><a class="btn" href="#/jobs/view/${j.id}">View Job</a><button class="btn icon" data-act="b.job.share" data-id="${j.id}" aria-label="Share Job" aria-haspopup="menu">${icon('send', 18)}</button><button class="btn ${j.status === 'closed' ? 'prominent' : 'tinted'}" data-act="b.mg.close" data-id="${j.id}">${j.status === 'closed' ? 'Reopen Job' : 'Close Job'}</button></div></div>
    <div class="stats bm-mg-stats">${C.ui.stat('Applicants', C.fmt.num(all.length))}${C.ui.stat('Good fit', C.fmt.num(cnt('good')))}${C.ui.stat('In interview', C.fmt.num(all.filter(a => a.stage === 'interview' || a.stage === 'offer').length))}${C.ui.stat('Job views', C.fmt.num(j.views || 0))}</div></section>
  <div class="bm-mg-bar"><div class="bm-segwrap">${C.ui.seg([['all', 'All', all.length], ['good', 'Good Fit', cnt('good')], ['maybe', 'Maybe', cnt('maybe')], ['not', 'Not a Fit', cnt('not')], ['unrated', 'Unrated', cnt('unrated')]], rf, 'b.mg.rf')}</div>
    <label class="sr" for="bm-mg-stage">Filter by stage</label><select id="bm-mg-stage" class="select bm-sel-sm" data-change="b.mg.sf"><option value="">All Stages</option>${STAGES.map(([v, l]) => html`<option value="${v}"${sel(sf === v)}>${l}</option>`)}</select></div>
  <div class="card">${list.length ? html`<ul class="list bm-apl">${list.map(a => { const u = C.user(a.user); if (!u) return ''; const m = matchFor(new Set((u.skills || []).map(s => s.name.toLowerCase())), u.title, u.location, j); const [ok, of] = meets(a);
    return html`<li><div class="bm-apl-row">
      <div class="row top grow" style="gap:12px;min-width:0">${C.avatar(u, 48)}<div class="grow" style="min-width:0"><div class="row wrap" style="gap:6px"><a class="strong" href="#/in/${u.id}">${u.name}</a><span class="tiny muted">${C.degreeLabel(u.id)}</span></div><div class="small clamp2">${u.headline}</div>
        <div class="tiny muted">${u.location} · Applied ${agoTxt(a.createdAt)}</div>
        <div class="row wrap bm-apl-tags"><span class="bm-mp ${m.cls}">${m.score}% skills match</span>${of ? html`<span class="badge ${ok === of ? 'green' : 'orange'}">${icon(ok === of ? 'check' : 'alert', 12)}Meets ${ok} of ${of} required</span>` : ''}</div>
        ${qs.length ? html`<details class="bm-ans"><summary class="small">Screening answers and resume</summary><dl>${qs.map((qq, i) => html`<div><dt class="tiny muted">${qq.q}</dt><dd class="small">${a.answers[i] || 'No answer'}</dd></div>`)}<div><dt class="tiny muted">Resume</dt><dd class="small">${icon('doc', 14)} ${a.resume}</dd></div></dl></details>` : ''}</div></div>
      <div class="bm-apl-side"><div class="bm-rate" role="group" aria-label="Rate ${u.name}">${RATINGS.map(([v, l, ic]) => html`<button class="bm-rate-b ${v}" data-act="b.mg.rate" data-id="${a.id}" data-v="${v}" aria-pressed="${String(a.rating === v)}">${icon(ic, 14)}${l}</button>`)}</div>
        <div class="row"><label class="sr" for="bm-st-${a.id}">Stage for ${u.name}</label><select id="bm-st-${a.id}" class="select bm-sel-sm" data-change="b.mg.stage" data-id="${a.id}">${STAGES.map(([v, l]) => html`<option value="${v}"${sel(a.stage === v)}>${l}</option>`)}</select><button class="btn sm" data-act="b.chat" data-id="${u.id}">Message</button></div></div>
    </div></li>`; })}</ul>`
    : all.length ? C.ui.empty('filter', 'No applicants match', 'Try a different rating or stage.', html`<button class="btn" data-act="b.mg.clear">Clear Filters</button>`)
    : C.ui.empty('users', 'No applicants yet', 'New jobs usually get their first applicants within a day. Share the job to reach more people.', html`<button class="btn prominent" data-act="b.job.share" data-id="${j.id}">Share Job</button>`)}</div>`;
} });
C.act('b.mg.rf', el => C.setQuery({ rating: el.dataset.v === 'all' ? '' : el.dataset.v }));
C.act('b.mg.sf', el => C.setQuery({ stage: el.value }));
C.act('b.mg.clear', () => C.setQuery({ rating:'', stage:'' }));
C.act('b.mg.rate', el => { const a = C.get('jobApplicants', el.dataset.id); if (!a) return; const was = a.rating; const v = a.rating === el.dataset.v ? null : el.dataset.v; C.update('jobApplicants', a.id, { rating: v });
  const u = C.user(a.user) || {}; C.audit('applicant.rate', u.name + ': ' + (v || 'unrated')); C.toast(v ? u.name + ' rated ' + RATINGS.find(r => r[0] === v)[1] : 'Rating cleared', () => { a.rating = was; C.save(); }); C.rerender(); });
C.act('b.mg.stage', el => { const a = C.get('jobApplicants', el.dataset.id); if (!a) return; const was = a.stage; C.update('jobApplicants', a.id, { stage: el.value }); const u = C.user(a.user) || {};
  C.audit('applicant.stage', u.name + ': ' + was + ' -> ' + el.value); C.toast(u.name + ' moved to ' + STAGES.find(s => s[0] === el.value)[1], () => { a.stage = was; C.save(); }); C.rerender(); });
C.act('b.mg.close', el => { const j = C.get('jobs', el.dataset.id); if (!j) return; const was = j.status; C.update('jobs', j.id, { status: was === 'closed' ? 'open' : 'closed' }); C.audit(was === 'closed' ? 'job.reopen' : 'job.close', j.title);
  C.toast(was === 'closed' ? 'Job reopened' : 'Job closed. It no longer accepts applications.', () => { j.status = was; C.save(); }); C.rerender(); });

/* ======================================================================
   PR1  PREMIUM
   ====================================================================== */
const PLANS = [
  { key:'career', rank:1, name:'Career', tag:'Get hired and get ahead', m:2499, y:1749, credits:5, icon:'briefcase', feats:['5 InMail credits a month','See who viewed your profile in the last 365 days','Applicant insights and top applicant jobs','Write With AI for messages and profile','Learning courses'] },
  { key:'business', rank:2, name:'Business', tag:'Grow and nurture your network', m:3999, y:2999, credits:15, icon:'chart', feats:['15 InMail credits a month','Everything in Career','Business insights on company pages','Unlimited people browsing','Saved replies and templates'] },
  { key:'salesnav', rank:3, name:'Sales Navigator Core', tag:'Find leads and close deals', m:6999, y:5499, credits:50, icon:'target', feats:['50 InMail credits a month','Advanced lead and account search','Lead recommendations and alerts','Lead and account lists','Notes and tags'] },
  { key:'recruiter', rank:3, name:'Recruiter Lite', tag:'Find and hire talent', m:10499, y:8499, credits:30, icon:'users', feats:['30 InMail credits a month','Advanced candidate search','Hiring projects and pipeline','Recruiter templates and tracking','Applicant ranking for your jobs'] },
  { key:'salesnavplus', rank:4, contact:true, seat:'salesnav', href:'#/sales', name:'Sales Navigator Advanced Plus', tag:'For sales teams that run on CRM', icon:'target', feats:['Everything in Sales Navigator Core','TeamLink to see warm paths through colleagues','Buyer intent and relationship maps','Smart Links and Message Assist','CRM sync with Salesforce and Dynamics'] },
  { key:'recruitercorp', rank:4, contact:true, seat:'recruiter', href:'#/recruiter', name:'Recruiter Corporate', tag:'For in-house talent teams', icon:'users', feats:['Everything in Recruiter Lite','Hiring Assistant with sourced shortlists','Custom pipeline stages and projects','InMail sequences and response tracking','Recruiter reports and team collaboration'] },
];
const CMP = [['InMail credits per month', ['5', '15', '50', '30', '50', '150']], ['Who viewed your profile (365 days)', [1, 1, 1, 1, 1, 1]], ['Write With AI', [1, 1, 1, 1, 1, 1]], ['Applicant insights', [1, 1, 0, 0, 0, 0]], ['Business insights', [0, 1, 1, 0, 1, 0]], ['Unlimited people browsing', [0, 1, 1, 1, 1, 1]], ['Advanced lead and account search', [0, 0, 1, 0, 1, 0]], ['TeamLink and buyer intent', [0, 0, 0, 0, 1, 0]], ['CRM integration', [0, 0, 1, 0, 1, 0]], ['Advanced candidate search', [0, 0, 0, 1, 0, 1]], ['Hiring Assistant', [0, 0, 0, 0, 0, 1]], ['Hiring projects and pipeline', [0, 0, 0, 1, 0, 1]], ['Learning courses', [1, 1, 0, 0, 0, 1]]];
const orgSeat = seat => { const m = C.col('orgMembers').find(x => x.user === C.db.meta.meId && x.status !== 'deactivated'); return !!(m && m.seats && m.seats[seat]); };
const planOf = k => PLANS.find(p => p.key === k);
function startPlan(p, bill){
  const cp = planOf(C.plan()); const trial = !C.db.meta.bTrialUsed && !(cp && p.rank <= cp.rank); const price = bill === 'y' ? p.y : p.m;
  dlg({ title: trial ? 'Start your free month of ' + p.name : 'Switch to ' + p.name, size:'narrow', body: html`<div class="stack s16">
      <div class="row" style="gap:12px"><span class="bm-plan-ic">${icon(p.icon, 22)}</span><div><div class="strong">Premium ${p.name}</div><div class="small muted">${p.tag}</div></div></div>
      <dl class="bm-bill"><div><dt>Due today</dt><dd class="num strong">${trial ? C.fmt.inr(0) : C.fmt.inr(bill === 'y' ? price * 12 : price)}</dd></div>
        <div><dt>${trial ? 'From ' + C.fmt.date(Date.now() + 30 * D) : 'Then'}</dt><dd class="num">${C.fmt.inr(price)}/month${bill === 'y' ? ', billed ' + C.fmt.inr(price * 12) + ' yearly' : ''}</dd></div></dl>
      <div class="field"><label for="bm-pay">Payment Method</label><select id="bm-pay" class="select"><option>UPI: aarav@okbank</option><option>Card ending 4242</option><option>Net banking</option></select><div class="hint">Sample only. No payment is taken.</div></div>
      <p class="tiny muted">${trial ? 'We will remind you 7 days before your trial ends. Cancel any time in Premium settings.' : 'Your plan changes today and your InMail credits reset to ' + p.credits + '.'} Prices include GST.</p></div>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" data-ok>${trial ? 'Start Free Trial' : 'Switch Plan'}</button>`,
    onMount(root, close){ C.qs('[data-ok]', root).onclick = () => {
      const prev = { plan: C.db.meta.plan, credits: C.db.meta.inmailCredits, trialEnds: C.db.meta.bTrialEnds, trialUsed: C.db.meta.bTrialUsed };
      C.db.meta.plan = p.key; C.db.meta.inmailCredits = p.credits; C.db.meta.bBill = bill; if (trial) { C.db.meta.bTrialEnds = Date.now() + 30 * D; C.db.meta.bTrialUsed = true; } else C.db.meta.bTrialEnds = null;
      C.save(); C.audit(trial ? 'premium.trial.start' : 'premium.plan.change', p.name); C.notify({ type:'premium', actor: C.db.meta.meId, text: trial ? 'Your free month of Premium ' + p.name + ' has started.' : 'You switched to Premium ' + p.name + '.', kind:'all' });
      close(); C.toast(trial ? 'Your free month of ' + p.name + ' has started' : 'You are now on ' + p.name, () => { C.db.meta.plan = prev.plan; C.db.meta.inmailCredits = prev.credits; C.db.meta.bTrialEnds = prev.trialEnds; C.db.meta.bTrialUsed = prev.trialUsed; C.save(); }); C.rerender(); }; } });
}
R('/premium', { title:'Premium', render: (p, q) => {
  const bill = q.bill === 'm' ? 'm' : 'y'; const cur = planOf(C.plan()); const trial = !C.db.meta.bTrialUsed; const te = C.db.meta.bTrialEnds;
  const viewers = Array.from({ length: 12 }, (_, i) => 18 + Math.round(10 * Math.sin(i / 1.7) + i * 2.2 + (C.hash('pv' + i) % 7)));
  const labels = viewers.map((_, i) => { const d = new Date(Date.now() - (11 - i) * 7 * D); return d.getDate() + ' ' + d.toLocaleString('en-IN', { month:'short' }); });
  const topJobs = C.col('jobs').filter(j => j.status !== 'closed' && j.postedBy !== C.db.meta.meId && !appFor(j.id)).sort((a, b) => matchInfo(b).score - matchInfo(a).score).slice(0, 3);
  return html`<div class="bm-prem">
    <div class="page-head"><div><div class="eyebrow row" style="gap:6px">${C.ui.premium()} Premium</div><h1>${cur ? 'Your Premium' : 'Find the right plan for you'}</h1><p class="small muted" style="margin-top:4px">${cur ? 'Compare plans, see your insights and manage your subscription.' : 'Every plan starts with a free month. Cancel any time.'}</p></div>
      ${C.ui.seg([['m', 'Monthly'], ['y', 'Yearly, save 25%']], bill, 'b.prem.bill')}</div>
    ${cur ? html`<section class="card pad bm-cur"><span class="bm-plan-ic">${icon(cur.icon, 22)}</span><div class="grow"><div class="strong">You are on Premium ${cur.name}${te && te > Date.now() ? ' (free trial)' : ''}</div><div class="small muted">${te && te > Date.now() ? 'Trial ends ' + C.fmt.date(te) + '. Then ' + C.fmt.inr(C.db.meta.bBill === 'm' ? cur.m : cur.y) + '/month.' : 'Renews on ' + C.fmt.date(Date.now() + 18 * D) + '.'} <span class="num">${C.fmt.plural(credits(), 'InMail credit')}</span> left this month.</div></div><button class="btn" data-act="b.prem.cancel">Cancel Plan</button></section>` : ''}
    <div class="bm-plans">${PLANS.map(pl => { const isCur = cur && cur.key === pl.key; const price = bill === 'y' ? pl.y : pl.m;
      return html`<article class="card bm-plan${isCur ? ' cur' : ''}" aria-labelledby="bm-pl-${pl.key}"><div class="row between"><span class="bm-plan-ic">${icon(pl.icon, 22)}</span>${isCur ? html`<span class="badge blue">Current Plan</span>` : pl.contact && orgSeat(pl.seat) ? html`<span class="badge green">${icon('check', 12)}Included in your organisation</span>` : pl.key === 'career' && !cur ? html`<span class="badge gold">Most Popular</span>` : ''}</div>
        <h2 id="bm-pl-${pl.key}">${pl.name}</h2><p class="small muted">${pl.tag}</p>
        ${pl.contact ? html`<div class="bm-price"><span class="bm-custom">Custom pricing</span></div><div class="tiny muted">Billed yearly per seat · incl. GST</div>`
          : html`<div class="bm-price"><span class="num">${C.fmt.inr(price)}</span><span class="small muted">/month</span></div><div class="tiny muted">${bill === 'y' ? 'Billed ' + C.fmt.inr(price * 12) + ' yearly' : 'Billed monthly'} · incl. GST</div>`}
        <ul class="bm-feats">${pl.feats.map(f => html`<li>${icon('check', 16)}<span>${f}</span></li>`)}</ul>
        ${pl.contact ? (orgSeat(pl.seat) ? html`<a class="btn tinted" href="${pl.href}">Open ${pl.seat === 'salesnav' ? 'Sales Navigator' : 'Recruiter'}</a>` : html`<button class="btn" data-act="b.prem.sales" data-k="${pl.key}">Contact Sales</button>`)
          : isCur ? html`<button class="btn" disabled>Current Plan</button>`
          : cur && pl.rank <= cur.rank ? html`<button class="btn" data-act="b.prem.start" data-k="${pl.key}">Switch to ${pl.name.split(' ')[0]}</button>`
          : html`<button class="btn ${!cur && pl.key === 'career' ? 'prominent' : 'tinted'}" data-act="b.prem.start" data-k="${pl.key}">${trial ? 'Start Free Trial' : 'Upgrade to ' + pl.name.split(' ')[0]}</button>`}</article>`; })}</div>
    <section class="card" aria-labelledby="bm-cmp"><div class="hd"><h2 id="bm-cmp">Compare Plans</h2></div><div class="table-wrap"><table class="tbl bm-cmp"><thead><tr><th scope="col">Feature</th>${PLANS.map(pl => html`<th scope="col" class="c">${pl.name}</th>`)}</tr></thead>
      <tbody>${CMP.map(([f, v]) => html`<tr><th scope="row">${f}</th>${v.map(x => html`<td class="c">${typeof x === 'string' ? html`<span class="num strong">${x}</span>` : x ? html`<span class="bm-yes" role="img" aria-label="Included">${icon('check', 18)}</span>` : html`<span class="bm-no" role="img" aria-label="Not included">-</span>`}</td>`)}</tr>`)}
        <tr><th scope="row">Price per month</th>${PLANS.map(pl => html`<td class="c num">${pl.contact ? 'Custom' : C.fmt.inr(bill === 'y' ? pl.y : pl.m)}</td>`)}</tr></tbody></table></div></section>
    <section aria-labelledby="bm-ins"><div class="row between" style="margin:8px 0 12px"><h2 id="bm-ins">Premium Insights</h2>${cur ? '' : html`<span class="badge">${icon('lock', 12)}Premium</span>`}</div>
      ${cur ? html`<div class="stats">${C.ui.stat('Profile viewers, 90 days', C.fmt.num(viewers.slice(-13).reduce((a, b) => a + b, 0)), 18)}${C.ui.stat('Search appearances', C.fmt.num(412), 9)}${C.ui.stat('InMail credits left', C.fmt.num(credits()))}${C.ui.stat('InMail response rate', C.fmt.pct(46))}</div>
        <div class="l2 bm-ins" style="margin-top:12px"><section class="card pad"><h3>Profile viewers per week</h3><p class="tiny muted">Last 12 weeks</p>${C.ui.lineChart([{ values: viewers }], labels, { h:200, label:'Profile viewers per week, last 12 weeks' })}</section>
          <section class="card"><div class="hd"><h3>Jobs Where You Would Be a Top Applicant</h3></div><ul class="list bm-jlist compact">${topJobs.map(j => html`<li>${C.jobs.card(j, { match:true })}</li>`)}</ul></section></div>`
        : html`<div class="card">${C.ui.empty('lock', 'Unlock your insights', 'See who viewed your profile, how you rank against other applicants and how your InMail performs.', html`<button class="btn prominent" data-act="b.prem.start" data-k="career">Start Free Trial</button>`)}</div>`}</section>
  </div>`;
} });
C.act('b.prem.bill', el => C.setQuery({ bill: el.dataset.v === 'y' ? '' : 'm' }));
C.act('b.prem.start', el => { const p = planOf(el.dataset.k); if (p) startPlan(p, C.current.query.bill === 'm' ? 'm' : 'y'); });
C.act('b.prem.sales', el => { const p = planOf(el.dataset.k); if (!p) return; const me = C.me(); const co = C.company(me.company) || {};
  dlg({ title:'Contact Sales', size:'narrow', body: html`<form id="bm-sales" class="stack s16"><p class="small muted">Tell us about your team and a ${p.name} specialist will reach out within one business day.</p>
      <div class="field"><label for="bm-cs-n">Name</label><input id="bm-cs-n" name="name" class="input" required value="${me.name}" autofocus></div>
      <div class="field"><label for="bm-cs-e">Work Email</label><input id="bm-cs-e" name="email" type="email" class="input" required value="${(C.db.meta.bContact || {}).email || ''}"></div>
      <div class="field"><label for="bm-cs-c">Company</label><input id="bm-cs-c" name="company" class="input" required value="${co.name || ''}"></div>
      <div class="field"><label for="bm-cs-s">Seats Needed</label><select id="bm-cs-s" name="seats" class="select"><option>2-10</option><option>11-50</option><option>51-200</option><option>201+</option></select></div></form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" data-ok>Send Request</button>`,
    onMount(root, close){ C.qs('[data-ok]', root).onclick = () => { const f = C.qs('#bm-sales', root); if (!f.reportValidity()) return; const d = Object.fromEntries(new FormData(f));
      C.audit('premium.sales.contact', p.name + ' (' + d.seats + ' seats)'); close(); C.toast('Request sent. Our sales team will be in touch.'); }; } }); });
C.act('b.prem.cancel', () => { const prev = { plan: C.db.meta.plan, credits: C.db.meta.inmailCredits, te: C.db.meta.bTrialEnds }; const name = (planOf(prev.plan) || {}).name;
  C.db.meta.plan = 'free'; C.db.meta.inmailCredits = 0; C.db.meta.bTrialEnds = null; C.save(); C.audit('premium.cancel', name);
  C.toast('Premium ' + name + ' cancelled', () => { C.db.meta.plan = prev.plan; C.db.meta.inmailCredits = prev.credits; C.db.meta.bTrialEnds = prev.te; C.save(); }); C.rerender(); });

/* ================= registrations ================= */
C.badge('messages', () => { ensure(); return unreadConvos(); });
C.badge('jobs', () => { ensure(); return C.col('jobAlerts').reduce((n, a) => n + newAlertJobs(a).length, 0); });
C.tool({ label:'Post a Job', icon:'briefcase', href:'#/jobs/post', desc:'Reach qualified candidates and manage applicants.', group:'Hire' });
C.tool({ label:'Premium', icon:'crown', href:'#/premium', desc:'Compare plans, start a free trial and see your insights.', group:'Manage' });
C.checkRoutes.push(
  '#/messaging', '#/messaging/cv0', '#/messaging/cvg', '#/messaging/cv3', '#/messaging/cvr1', '#/messaging?f=unread', '#/messaging?f=archived', '#/messaging?view=requests', '#/messaging/nope',
  '#/search', '#/search?q=product', '#/search?q=product&type=people', '#/search?q=product&type=people&deg=1', '#/search?q=product&type=posts', '#/search?q=product&type=jobs', '#/search?q=northwind&type=companies',
  '#/search?q=design&type=groups', '#/search?q=product&type=events', '#/search?q=product&type=courses', '#/search?q=prodct%20manger',
  '#/jobs', '#/jobs/search', '#/jobs/search?keywords=Product%20Manager&location=Bengaluru%2C%20Karnataka', '#/jobs/search?wp=Remote&easy=1', '#/jobs/search?keywords=zzqx',
  '#/jobs/view/j0', '#/jobs/view/jp1', '#/jobs/view/nope',
  '#/my-items/jobs', '#/my-items/jobs?tab=applied', '#/my-items/jobs?tab=interviewing', '#/my-items/jobs?tab=archived',
  '#/jobs/post', '#/jobs/post?step=2', '#/jobs/post?step=3', '#/jobs/post?step=4', '#/jobs/post?step=5', '#/jobs/manage/jp1', '#/jobs/manage/jp1?rating=good',
  '#/premium', '#/premium?bill=m');
})();
