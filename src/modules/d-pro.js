/* Circle - Engineer D: Recruiter, Sales Navigator, Campaign Manager, Settings, Admin centre + automation rules */
(function(){
'use strict';
const { html, icon } = C;
const F = C.fmt, raw = C.raw;
const D = 864e5, H = 36e5;

/* ================= derived attributes ================= */
const seniorityOf = t => /Founder|CEO|Chief|CTO/.test(t) ? 'CXO' : /Director|Head|VP/.test(t) ? 'Director' : /Manager|Lead/.test(t) ? 'Manager' : /Senior|Staff/.test(t) ? 'Senior' : 'Entry';
const functionOf = t => /Engineer|DevOps|CTO|Technology/.test(t) ? 'Engineering' : /Product/.test(t) ? 'Product' : /Design|UX/.test(t) ? 'Design' : /Data|Analyst/.test(t) ? 'Data' : /Sales|Account Exec/.test(t) ? 'Sales' : /Marketing|Growth/.test(t) ? 'Marketing' : /Talent|HR/.test(t) ? 'Human Resources' : /Customer/.test(t) ? 'Customer Success' : /Founder/.test(t) ? 'Entrepreneurship' : 'Operations';
const SENIORITIES = ['CXO','Director','Manager','Senior','Entry'];
const FUNCTIONS = ['Engineering','Product','Design','Data','Sales','Marketing','Human Resources','Customer Success','Entrepreneurship','Operations'];
const HEADCOUNTS = ['51-200','201-500','501-1,000','1,001-5,000','5,001-10,000','10,001+'];
const city = loc => String(loc || '').split(',')[0];
const yearsOf = u => u.yearsExp || (u.id === 'me' ? 7 : 3);
const skillsOf = u => (u.skills || []).map(s => s.name);
const compName = id => C.company(id)?.name || '';
const first = u => String(u?.name || '').split(' ')[0];
const emailOf = u => u ? (u.name.toLowerCase().replace(/[^a-z ]/g, '').split(' ').join('.') + '@' + (u.company || 'circle') + '.example.com') : '';
const changedJobs = u => C.hash(u.id + 'cj') % 5 === 0;
const posted30 = u => C.col('posts').some(p => p.author === u.id && p.createdAt > Date.now() - 30 * D);
const teamLink = u => C.degree(u.id) > 1 && C.mutuals(u.id).length > 0;
const intentOf = cid => 22 + C.hash(cid + 'intent') % 76;
const intentLabel = s => s >= 70 ? 'High' : s >= 45 ? 'Medium' : 'Low';
const IST = new Intl.DateTimeFormat('en-IN', { dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Kolkata' });
const ist = t => IST.format(new Date(t)) + ' IST';
const dayLbl = new Intl.DateTimeFormat('en-IN', { day:'numeric', month:'short' });
const STATE = () => { let s = C.get('dState', 'state'); if (!s) s = C.insert('dState', { id:'state', seenApps:[] }); return s; };
const prefs = () => C.get('dPrefs', 'prefs') || C.insert('dPrefs', defaultPrefs());

/* ================= small UI helpers ================= */
const head = (eyebrow, title, actions, sub) => html`<div class="page-head dp-head"><div class="stack s4">${eyebrow ? html`<div class="eyebrow">${eyebrow}</div>` : ''}<h1>${title}</h1>${sub ? html`<p class="muted small">${sub}</p>` : ''}</div>${actions ? html`<div class="row wrap dp-actions">${actions}</div>` : ''}</div>`;
const pill = (status) => {
  const m = { active:['green','Active'], paused:['orange','Paused'], draft:['', 'Draft'], completed:['blue','Completed'], invited:['blue','Invited'], deactivated:['','Deactivated'], accepted:['green','Accepted'], declined:['red','Declined'], sent:['blue','Sent'], pending:['', 'Awaiting Reply'], synced:['green','Synced to CRM'], syncing:['orange','Sync Pending'], none:['', 'Not in CRM'], succeeded:['green','Succeeded'], failed:['red','Failed'], approved:['green','Approved'], rejected:['red','Rejected'], ready:['green','Ready'], preparing:['orange','Preparing'] }[status] || ['', status];
  return html`<span class="badge dp-pill ${m[0]}"><span class="dp-dot" aria-hidden="true"></span>${m[1]}</span>`;
};
const stars = (n, act, id) => html`<span class="dp-stars" role="group" aria-label="Rating, ${n} of 5">${[1,2,3,4,5].map(i => act
  ? html`<button type="button" class="dp-star${i <= n ? ' on' : ''}" data-act="${act}" data-id="${id}" data-v="${i}" aria-label="Rate ${i} star${i > 1 ? 's' : ''}" aria-pressed="${String(i === n)}">${icon('star', 16)}</button>`
  : html`<span class="dp-star sm${i <= n ? ' on' : ''}" aria-hidden="true">${icon('star', 12)}</span>`)}</span>`;
const sw = (act, on, label, extra='') => html`<input type="checkbox" class="switch" role="switch" data-change="${act}" ${on ? raw('checked') : ''} aria-label="${label}" ${raw(extra)}>`;
const opt = (v, l, cur) => html`<option value="${v}" ${String(v) === String(cur) ? raw('selected') : ''}>${l}</option>`;
const fieldSel = (name, opts, cur, label, act) => html`<select class="select" name="${name}" aria-label="${label}" ${act ? raw(`data-change="${act}"`) : ''}>${opts.map(o => Array.isArray(o) ? opt(o[0], o[1], cur) : opt(o, o, cur))}</select>`;
const download = (name, text, type='text/csv') => C.download(name, text, type);
const csv = rows => rows.map(r => r.map(c => { const s = String(c == null ? '' : c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
const pct = (a, b) => b ? a / b * 100 : 0;
const sum = (arr, f) => arr.reduce((s, x) => s + (f ? f(x) : x), 0);
const avg = arr => arr.length ? sum(arr) / arr.length : 0;
const onRoute = prefix => location.hash.startsWith('#' + prefix);
// re-render and put focus back on the control that triggered it
const rr = () => {
  const a = document.activeElement; let sel = null;
  if (a && a !== document.body && C.qs('#main').contains(a)) {
    const parts = [a.tagName.toLowerCase()];
    ['data-act','data-change','data-v','data-id','name','id','data-k'].forEach(k => { const v = a.getAttribute(k); if (v != null) parts.push(`[${k}="${CSS.escape(v)}"]`); });
    sel = parts.join('');
  }
  C.rerender();
  if (sel) { const e = C.qs('#main ' + sel); e && e.focus({ preventScroll:true }); }
};
const inputVal = (root, name) => (C.qs(`[name="${name}"]`, root) || {}).value || '';

// line chart with room for longer y labels (core lineChart pads 28px, which clips values like 18.8K)
const chart = (values, labels, { h=200, label='Chart', fmt=F.compact }={}) => {
  const w = 640, padL = 48, padR = 8; const max = Math.max(...values, 1);
  const nice = m => { const e = Math.pow(10, Math.floor(Math.log10(m))); const f = m / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
  const top = nice(max); const n = labels.length; const x = i => padL + i * (w - padL - padR) / Math.max(n - 1, 1); const y = v => h - 22 - v / top * (h - 36);
  const grid = [0, .25, .5, .75, 1].map(f => `<line x1="${padL}" x2="${w - padR}" y1="${y(top * f)}" y2="${y(top * f)}" stroke="var(--sep)"/><text x="${padL - 8}" y="${y(top * f) + 4}" text-anchor="end" font-size="10" fill="var(--label-2)">${C.esc(fmt(top * f))}</text>`).join('');
  const pts = values.map((v, i) => x(i) + ',' + y(v)).join(' ');
  const area = `<polygon fill="var(--accent-tint)" points="${x(0)},${y(0)} ${pts} ${x(n - 1)},${y(0)}"/>`;
  const xl = labels.map((l, i) => (i % Math.ceil(n / 7) === 0) ? `<text x="${x(i)}" y="${h - 4}" text-anchor="middle" font-size="10" fill="var(--label-2)">${C.esc(l)}</text>` : '').join('');
  return raw(`<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${C.esc(label)}" style="display:block">${grid}${area}<polyline fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" points="${pts}"/>${xl}</svg>`);
};

/* ================= tool layout ================= */
const TOOLS = {
  recruiter: { name:'Recruiter', icon:'users', items:[['#/recruiter','Projects','kanban'],['#/recruiter/search','Search','search'],['#/recruiter/assistant','Hiring Assistant','sparkle'],['#/recruiter/inbox','InMail','mail'],['#/recruiter/reports','Reports','chart']] },
  sales: { name:'Sales Navigator', icon:'target', items:[['#/sales','Home','home'],['#/sales/search?type=leads','Lead Search','user'],['#/sales/search?type=accounts','Account Search','building'],['#/sales/lists','Lists','list'],['#/sales/inbox','Inbox','message']] },
  ads: { name:'Campaign Manager', icon:'megaphone', items:[['#/ads','Campaigns','layers'],['#/ads/new','Create Campaign','plus'],['#/ads/forms','Lead Gen Forms','doc']] },
  settings: { name:'Settings', icon:'settings', items:[['#/settings?s=account','Account Preferences','user'],['#/settings?s=security','Sign In and Security','lock'],['#/settings?s=visibility','Visibility','eye'],['#/settings?s=privacy','Data Privacy','shield'],['#/settings?s=ads','Advertising Data','megaphone'],['#/settings?s=notifications','Notifications','bell'],['#/settings?s=subscriptions','Subscriptions','crown']] },
  admin: { name:'Admin Centre', icon:'shield', items:[['#/admin?tab=members','Members','users'],['#/admin?tab=roles','Roles and Permissions','lock'],['#/admin?tab=audit','Audit Log','clock'],['#/admin?tab=automation','Automation Rules','zap'],['#/admin?tab=export','Data Export','download']] },
};
const layout = (key, cur, body) => {
  const T = TOOLS[key];
  return html`<div class="l2l dp dp-${key}">
    <aside class="dp-side" aria-label="${T.name}">
      <div class="card dp-nav sticky">
        <div class="dp-tool"><span class="dp-ticon">${icon(T.icon, 18)}</span><span class="strong">${T.name}</span></div>
        <nav aria-label="${T.name} sections"><ul class="dp-navl">${T.items.map(([h, l, ic]) => html`<li><a href="${h}" ${h === cur ? raw('aria-current="page"') : ''}>${icon(ic, 18)}<span>${l}</span></a></li>`)}</ul></nav>
      </div>
    </aside>
    <div class="dp-main">
      <div class="dp-mnav" aria-label="${T.name}">${C.ui.segLinks(T.items.map(([h, l]) => [h, l]), cur)}</div>
      ${body}
    </div>
  </div>`;
};

/* ================= seed ================= */
const PERMS = [
  ['cand.view','View candidates and projects'],['cand.edit','Move candidates and edit pipelines'],['inmail.send','Send InMail and sequences'],
  ['sales.use','Use Sales Navigator search and lists'],['sales.crm','Sync leads to CRM'],['ads.manage','Create and edit campaigns'],['ads.budget','Approve budgets over 1 lakh'],
  ['members.manage','Invite and manage members'],['audit.view','View the audit log'],['auto.manage','Manage automation rules'],['data.export','Export organisation data'],
];
const FIELD_PERMS = [['notes','Candidate notes'],['salary','Salary expectations'],['budget','Campaign budgets']];
function defaultPrefs(){
  const cats = ['Searching for a job','Hiring someone','Connecting with others','Network catch-up','Posting and commenting','Messages','Groups','Events','News and reports'];
  return { id:'prefs', lang:'en-IN', contentLang:'English', autoplay:true, sounds:false, photos:'all', twoStep:false, twoStepMethod:'', viewMode:'full', showConns:true, emailVis:'conns', activeStatus:'conns', discoverEmail:true, mentions:true,
    ads:{ profile:true, interests:true, conns:true, companies:true, demographics:false, thirdParty:false, audience:true },
    notif: Object.fromEntries(cats.map((c, i) => [c, { push: i !== 8, email: i < 3 || i === 5 }])), email:'aarav.shah@northwind.example.com', phone:'+91 98450 12345', digest:'weekly' };
}
C.seedExtra.push((db, rnd, h) => {
  const { pick, pickN, now, users } = h;
  const U = users.filter(u => u.id !== 'me');
  /* --- Recruiter --- */
  const sources = ['Recruiter Search','Hiring Assistant','Job Application','Referral','Talent Pool','InMail Reply'];
  const tagPool = ['Strong Communicator','Payments','Open to Relocate','Notice 30 Days','Notice 90 Days','Ex-Founder','Referral','Silver Medallist'];
  const noteTexts = ['Great call. Clear on scope, wants ownership of a roadmap. Expects 32-36 LPA.','Strong system design answers. Follow up on team leadership examples.','Prefers hybrid in Bengaluru. Available after a 60-day notice period.','Portfolio is excellent, especially the checkout redesign case study.'];
  const defs = [['rp1','j1',['Uncontacted','Contacted','Replied','Phone Screen','Hiring Manager Review','Onsite Interview','Offer','Hired'],14],
    ['rp2','j5',['Sourced','Contacted','Replied','Technical Screen','System Design','Offer','Hired'],12],
    ['rp3','j7',['Uncontacted','Contacted','Portfolio Review','Design Exercise','Final Interview','Hired'],10]];
  db.rProjects = defs.map(([id, jobId, names, n], pi) => {
    const job = db.jobs.find(j => j.id === jobId);
    const stages = names.map((nm, i) => ({ id: id + 's' + i, name: nm }));
    const candidates = pickN(U, n).map((u, k) => {
      let si = Math.min(stages.length - 1, Math.floor(Math.pow(rnd(), 1.5) * stages.length));
      if (k === 0 && pi < 2) si = stages.length - 1;
      if (k === 1) si = stages.length - 2;
      const added = now - (18 + Math.floor(rnd() * 40)) * D;
      const history = []; for (let s = 0; s <= si; s++) history.push({ stage: stages[s].id, at: Math.round(added + (now - added) * (s / (si + 1)) * (0.85 + rnd() * 0.1)) });
      return { id: id + 'c' + k, user: u.id, stage: stages[si].id, rating: Math.floor(rnd() * 6), tags: rnd() < .5 ? pickN(tagPool, 1 + Math.floor(rnd() * 2)) : [],
        notes: rnd() < .4 ? [{ id: 'nt' + id + k, text: pick(noteTexts), by: 'me', at: history[history.length - 1].at + H }] : [], source: pick(sources), addedAt: added, history, activity: [] };
    });
    return { id, name: job.title, job: jobId, location: job.location, owner:'me', hiringManager: pick(U).id, status:'Active', createdAt: now - (45 - pi * 6) * D, stages, candidates };
  });
  db.rSavedSearches = [
    { id:'rs1', name:'Product leaders in Bengaluru', q:'"product manager" OR "product strategy"', f:{ loc:'Bengaluru' }, alert:true, newCount:3, createdAt: now - 9 * D },
    { id:'rs2', name:'Backend engineers, 5+ years', q:'(Go OR Java OR "Node.js") AND NOT intern', f:{ yMin:'5' }, alert:true, newCount:2, createdAt: now - 6 * D },
    { id:'rs3', name:'Designers open to work', q:'Figma OR "design systems"', f:{ otw:'1' }, alert:false, newCount:0, createdAt: now - 3 * D },
  ];
  db.rTemplates = [
    { id:'rt1', name:'First Outreach', subject:'{jobTitle} at {company}', body:'Hi {firstName},\n\nI lead hiring for the {jobTitle} role at {company}. Your work with {topSkill} stood out, and I think the team would be a strong match for what you want next.\n\nOpen to a 20-minute call this week?\n\n{senderName}', createdAt: now - 30 * D },
    { id:'rt2', name:'Gentle Follow-up', subject:'Following up on {jobTitle}', body:'Hi {firstName},\n\nFollowing up on my note about the {jobTitle} role. Happy to share the scope and compensation range before you decide whether to talk.\n\n{senderName}', createdAt: now - 28 * D },
    { id:'rt3', name:'Interview Invitation', subject:'Next step for {jobTitle}', body:'Hi {firstName},\n\nThe team enjoyed the conversation. We would like to invite you to the next round for {jobTitle} at {company}. Share two slots that work for you next week.\n\n{senderName}', createdAt: now - 20 * D },
  ];
  db.rSequences = [
    { id:'rq1', name:'Senior PM outreach', project:'rp1', steps:[{ template:'rt1', day:0 }, { template:'rt2', day:4 }], active:true, createdAt: now - 14 * D },
    { id:'rq2', name:'Backend talent pool', project:'rp2', steps:[{ template:'rt1', day:0 }, { template:'rt2', day:5 }, { template:'rt2', day:12 }], active:true, createdAt: now - 10 * D },
  ];
  const inm = [];
  db.rProjects.forEach((p, pi) => p.candidates.slice(0, 7).forEach((c, k) => {
    const st = ['accepted','accepted','declined','sent','accepted','sent','declined'][(k + pi) % 7];
    const at = c.addedAt + D;
    inm.push({ id:'im' + p.id + k, user: c.user, project: p.id, seq: pi < 2 && k < 5 ? db.rSequences[pi].id : null, subject: p.name + ' at ' + (db.companies.find(x => x.id === db.jobs.find(j => j.id === p.job).company)?.name || ''), body:'Hi, sharing a role that looks like a strong fit.', status: st, sentAt: at, respondedAt: st === 'sent' ? null : at + (1 + k) * H * 9 });
  }));
  db.rInmails = inm;
  db.rAssist = [];
  /* --- Sales Navigator --- */
  const leadIds = ['u1','u7','u8','u12','u16','u19','u22','u31'];
  db.snLeads = leadIds.map((u, i) => ({ id: u, user: u, savedAt: now - (i * 3 + 1) * D, crm: ['synced','synced','syncing','none'][i % 4], tags: i % 3 === 0 ? ['Champion'] : [],
    notes: i % 2 === 0 ? [{ id:'sn' + i, text: ['Met at SaaSBoomi. Evaluating vendors in Q1.','Owns the payments budget. Prefers email over calls.','Introduced by Rohan. Warm.','Asked for a security whitepaper.'][i % 4], at: now - (i + 2) * D }] : [] }));
  db.snLeadLists = [
    { id:'ll1', name:'Q1 Fintech Champions', leads:['u1','u7','u19'], createdAt: now - 20 * D },
    { id:'ll2', name:'Bengaluru Engineering Leaders', leads:['u8','u12','u16','u22'], createdAt: now - 12 * D },
    { id:'ll3', name:'Event Follow-ups', leads:['u31'], createdAt: now - 4 * D },
  ];
  db.snAccountLists = [
    { id:'al1', name:'Strategic Accounts FY27', accounts:['kestrel','tidewater','banyan'], createdAt: now - 25 * D },
    { id:'al2', name:'Expansion Targets', accounts:['lumen','quanta','orbit'], createdAt: now - 8 * D },
  ];
  const roles = ['Decision maker','Champion','Influencer','Influencer'];
  db.snAccounts = ['kestrel','tidewater','banyan','lumen','quanta','orbit'].map((cid, i) => {
    const emp = users.filter(u => u.company === cid).map(u => u.id);
    return { id: cid, crm: ['synced','syncing','synced','none','synced','none'][i], notes: i < 3 ? [{ id:'an' + i, text: ['Renewal in March. Budget owner is the CFO.','Running a vendor consolidation project.','Pilot with the network planning team went well.'][i], at: now - (i + 3) * D }] : [],
      roles: Object.fromEntries(emp.slice(0, 3).map((u, k) => [u, roles[k]])), createdAt: now - 20 * D };
  });
  const al = [['job-change','u7','started a new role as Sales Director',2],['post','u1','shared a post about payments reconciliation',5],['intent','kestrel','buyer intent rose to High this week',8],
    ['hiring','tidewater','is hiring 6 engineering roles related to your product',20],['viewed','u12','viewed your profile',26],['funding','banyan','announced a Series E funding round',40],
    ['post','u22','shared a post about platform migration',52],['job-change','u31','was promoted to Engineering Manager',70],['intent','lumen','3 employees viewed your company page',90],['mention','quanta','was mentioned in the news: EV exports up 40%',120]];
  db.snAlerts = al.map(([type, ref, text, hrs], i) => ({ id:'sa' + i, type, ref, text, at: now - hrs * H, read: i > 4 }));
  db.snSearches = [
    { id:'ss1', name:'Fintech directors in Mumbai', type:'leads', f:{ sen:'Director,CXO', geo:'Mumbai' }, createdAt: now - 7 * D },
    { id:'ss2', name:'High-intent accounts', type:'accounts', f:{ intent:'High' }, createdAt: now - 3 * D },
  ];
  db.snSmartLinks = [
    { id:'sl1', account:'kestrel', name:'Kestrel Pay - Platform overview', items:['Platform Overview.pdf','Case Study - Tidewater Bank.pdf'], slug:'k7f2qa', createdAt: now - 6 * D,
      views:[{ id:'v1', who:'u1', at: now - 5 * D, secs: 312, item:'Platform Overview.pdf' }, { id:'v2', who:'u13', at: now - 4 * D, secs: 145, item:'Case Study - Tidewater Bank.pdf' }, { id:'v3', who:'u1', at: now - 20 * H, secs: 88, item:'Platform Overview.pdf' }] },
    { id:'sl2', account:'tidewater', name:'Tidewater Bank - Security pack', items:['Security Whitepaper.pdf'], slug:'t2mx9p', createdAt: now - 2 * D, views:[{ id:'v4', who:'u7', at: now - 30 * H, secs: 420, item:'Security Whitepaper.pdf' }] },
  ];
  db.snThreads = [
    { id:'th1', user:'u1', messages:[{ from:'me', text:'Hi, congratulations on the launch. We help payments teams cut reconciliation time. Worth a chat?', at: now - 4 * D }, { from:'u1', text:'Thanks. Send me a short overview and I will take a look.', at: now - 3 * D }] },
    { id:'th2', user:'u7', messages:[{ from:'me', text:'Congratulations on the new role.', at: now - 2 * D }] },
    { id:'th3', user:'u12', messages:[] },
  ];
  /* --- Campaign Manager --- */
  db.campaignGroups = [
    { id:'cg1', name:'Always-on Employer Brand', status:'active', createdAt: now - 60 * D },
    { id:'cg2', name:'Q4 Demand Generation', status:'active', createdAt: now - 40 * D },
    { id:'cg3', name:'Northwind Deploy Launch', status:'active', createdAt: now - 20 * D },
  ];
  const mkSeries = (daily, ctr, lr, stopDays=0, days=28) => Array.from({ length: days }, (_, i) => {
    const d = now - (days - i) * D; if (i >= days - stopDays) return { d, spend:0, imp:0, clk:0, leads:0 };
    const spend = Math.round(daily * (0.78 + rnd() * 0.22)); const imp = Math.round(spend / (380 + rnd() * 160) * 1000); const clk = Math.round(imp * ctr * (0.8 + rnd() * 0.4));
    return { d, spend, imp, clk, leads: Math.round(clk * lr * (0.7 + rnd() * 0.6)) };
  });
  const cdefs = [
    ['ca1','cg1','Engineering Employer Brand','Brand awareness','active','daily',4000,'Single image',{ loc:['Bengaluru','Hyderabad','Pune'], fn:['Engineering'], sen:['Senior','Manager'] }, mkSeries(4000, .005, 0)],
    ['ca2','cg1','Talent Attract - Job Applicants','Job applicants','paused','daily',2500,'Carousel',{ loc:['India'], fn:['Product','Design'] }, mkSeries(2500, .008, .02, 9)],
    ['ca3','cg2','CFO Lead Gen - Mumbai','Lead generation','active','lifetime',250000,'Single image',{ loc:['Mumbai'], sen:['CXO','Director'], fn:['Operations'], ind:['Banking','Financial Services'] }, mkSeries(7400, .009, .12)],
    ['ca4','cg2','Website Visits - Retargeting','Website visits','active','daily',3000,'Carousel',{ loc:['India'], size:['1,001-5,000','5,001-10,000','10,001+'] }, mkSeries(3000, .011, .01)],
    ['ca5','cg3','Launch Video - Developers','Video views','active','daily',5000,'Video',{ loc:['Bengaluru','Pune','Hyderabad','Chennai'], fn:['Engineering'], skills:['Kubernetes','AWS'] }, mkSeries(5000, .006, 0)],
    ['ca6','cg3','Launch Message - CTOs','Lead generation','draft','daily',2000,'Message',{ loc:['India'], sen:['CXO'], fn:['Engineering'] }, []],
  ];
  db.campaigns = cdefs.map(([id, group, name, objective, status, budgetType, budget, format, audience, series], i) => ({ id, group, name, objective, status, budgetType, budget, format, audience: Object.assign({ loc:[], ind:[], sen:[], fn:[], size:[], skills:[] }, audience), expand: i % 2 === 0,
    bid:'Maximum delivery', start: now - 28 * D, end: budgetType === 'lifetime' ? now + 10 * D : null, form: objective === 'Lead generation' ? 'lf1' : null,
    creative:{ intro: ['Build what is next with Northwind Labs.','Grow your product career with us.','The CFO guide to real-time treasury.','See how teams ship 10x faster.','Deploy in 11 minutes. Watch how.','A note for CTOs on platform consolidation.'][i], headline: ['Life at Northwind','We are hiring PMs and designers','Download the CFO Guide 2027','Northwind Deploy','Northwind Deploy in 60 seconds','Talk to our platform team'][i], cta: ['Learn More','Apply','Download','Visit Website','Learn More','Request Demo'][i] },
    series, alerted80: false, createdAt: now - (30 - i) * D }));
  // CFO lead gen sits just under 80% of its lifetime budget, so the next delivery refresh trips the budget guardrail rule
  { const c3 = db.campaigns.find(c => c.id === 'ca3'); const tot = c3.series.reduce((s, x) => s + x.spend, 0); const k = 0.785 * c3.budget / tot;
    c3.series.forEach(x => { x.spend = Math.round(x.spend * k); x.imp = Math.round(x.imp * k); x.clk = Math.round(x.clk * k); x.leads = Math.round(x.leads * k); }); }
  db.leadForms = [
    { id:'lf1', name:'CFO Guide Download', headline:'Get the CFO Guide 2027', privacy:'https://northwind.example.com/privacy', thanks:'Thanks. Your guide is on its way.', createdAt: now - 30 * D,
      fields:[{ id:'f1', label:'First name', type:'First name', crm:'FirstName', req:true }, { id:'f2', label:'Last name', type:'Last name', crm:'LastName', req:true }, { id:'f3', label:'Work email', type:'Email', crm:'Email', req:true }, { id:'f4', label:'Company name', type:'Company', crm:'Company', req:true }, { id:'f5', label:'Job title', type:'Job title', crm:'Title', req:false }, { id:'f6', label:'Phone number', type:'Phone', crm:'Phone', req:false }],
      hidden:[{ id:'h1', name:'utm_source', value:'circle', crm:'LeadSource' }, { id:'h2', name:'campaign_id', value:'ca3', crm:'CampaignId' }],
      subs:[{ id:'sb1', at: now - 2 * D, campaign:'ca3', values:{ f1:'Neha', f2:'Joshi', f3:'neha.joshi@tidewater.example.com', f4:'Tidewater Bank', f5:'Finance Director', f6:'' }, crm:'synced' },
        { id:'sb2', at: now - 30 * H, campaign:'ca3', values:{ f1:'Kabir', f2:'Rao', f3:'kabir.rao@kestrel.example.com', f4:'Kestrel Pay', f5:'CFO', f6:'+91 98200 44112' }, crm:'synced' }] },
    { id:'lf2', name:'Platform Demo Request', headline:'Book a 30-minute demo', privacy:'https://northwind.example.com/privacy', thanks:'Thanks. Our team will reach out within one business day.', createdAt: now - 12 * D,
      fields:[{ id:'g1', label:'Full name', type:'Full name', crm:'FullName', req:true }, { id:'g2', label:'Work email', type:'Email', crm:'Email', req:true }, { id:'g3', label:'Company size', type:'Company size', crm:'Employees', req:false }],
      hidden:[{ id:'h3', name:'utm_source', value:'circle', crm:'LeadSource' }], subs:[] },
  ];
  /* --- Organisation --- */
  db.orgSeats = [{ id:'recruiter', label:'Recruiter', total:10 }, { id:'salesnav', label:'Sales Navigator', total:8 }, { id:'learning', label:'Learning', total:25 }];
  const all = Object.fromEntries(PERMS.map(p => [p[0], true]));
  const P = (...keys) => Object.fromEntries(PERMS.map(p => [p[0], keys.includes(p[0])]));
  db.orgRoles = [
    { id:'ro1', name:'Super Admin', system:true, perms: all, fields:{ notes:'edit', salary:'edit', budget:'edit' } },
    { id:'ro2', name:'Recruiter Admin', perms: P('cand.view','cand.edit','inmail.send','audit.view','auto.manage','data.export'), fields:{ notes:'edit', salary:'edit', budget:'hidden' } },
    { id:'ro3', name:'Recruiter', perms: P('cand.view','cand.edit','inmail.send'), fields:{ notes:'edit', salary:'view', budget:'hidden' } },
    { id:'ro4', name:'Sales Rep', perms: P('sales.use','sales.crm'), fields:{ notes:'hidden', salary:'hidden', budget:'hidden' } },
    { id:'ro5', name:'Marketer', perms: P('ads.manage'), fields:{ notes:'hidden', salary:'hidden', budget:'edit' } },
    { id:'ro6', name:'Viewer', perms: P('cand.view'), fields:{ notes:'view', salary:'hidden', budget:'view' } },
  ];
  const mroles = ['ro2','ro3','ro3','ro4','ro4','ro5','ro3','ro4','ro6','ro5','ro3','ro4','ro2','ro6'];
  db.orgMembers = [{ id:'om_me', user:'me', email:'aarav.shah@northwind.example.com', role:'ro1', seats:{ recruiter:true, salesnav:true, learning:true }, status:'active', lastActive: now }]
    .concat(U.slice(0, 14).map((u, i) => ({ id:'om' + i, user: u.id, email: emailOf(u), role: mroles[i], seats:{ recruiter: ['ro2','ro3'].includes(mroles[i]), salesnav: mroles[i] === 'ro4', learning: i % 2 === 0 }, status: i === 13 ? 'deactivated' : 'active', lastActive: now - (i + 1) * 7 * H, createdAt: now - (90 - i) * D })))
    .concat([{ id:'om_inv', user:null, name:'Ritika Sen', email:'ritika.sen@northwind.example.com', role:'ro3', seats:{ recruiter:true, salesnav:false, learning:true }, status:'invited', lastActive:null, createdAt: now - 2 * D }]);
  db.automations = [
    { id:'au1', name:'Tag finalists', trigger:'candidate.stage', join:'AND', conds:[{ field:'toStage', op:'contains', value:'Interview' }], actions:[{ type:'tag', value:'Finalist' }, { type:'notify', value:'me' }], enabled:true, createdAt: now - 30 * D },
    { id:'au2', name:'Interview invite on phone screen', trigger:'candidate.stage', join:'AND', conds:[{ field:'toStage', op:'is', value:'Phone Screen' }], actions:[{ type:'template', value:'rt3' }], enabled:true, createdAt: now - 25 * D },
    { id:'au3', name:'Budget guardrail', trigger:'campaign.budget80', join:'AND', conds:[], actions:[{ type:'notify', value:'me' }, { type:'pause', value:'' }], enabled:true, createdAt: now - 20 * D },
    { id:'au4', name:'Executive lead follow-up', trigger:'lead.saved', join:'OR', conds:[{ field:'seniority', op:'is', value:'CXO' }, { field:'seniority', op:'is', value:'Director' }], actions:[{ type:'tag', value:'Executive' }, { type:'notify', value:'me' }], enabled:true, createdAt: now - 15 * D },
    { id:'au5', name:'Auto-reply to new applicants', trigger:'application.new', join:'AND', conds:[], actions:[{ type:'template', value:'rt1' }], enabled:false, createdAt: now - 5 * D },
  ];
  const p1 = db.rProjects[0], cnd = p1.candidates[1], cu = users.find(u => u.id === cnd.user);
  db.automationRuns = [
    { id:'ar1', rule:'au1', ruleName:'Tag finalists', trigger:'candidate.stage', at: now - 2 * D, event: cu.name + ' moved to Onsite Interview in ' + p1.name, results:['Added tag Finalist to ' + cu.name, 'Notified Aarav Shah'], status:'succeeded' },
    { id:'ar2', rule:'au2', ruleName:'Interview invite on phone screen', trigger:'candidate.stage', at: now - 3 * D, event: users[9].name + ' moved to Phone Screen in ' + p1.name, results:['Sent template Interview Invitation to ' + users[9].name], status:'succeeded' },
    { id:'ar3', rule:'au4', ruleName:'Executive lead follow-up', trigger:'lead.saved', at: now - 4 * D, event:'Saved lead ' + users[8].name, results:['Added tag Executive to ' + users[8].name, 'Notified Aarav Shah'], status:'succeeded' },
    { id:'ar4', rule:'au2', ruleName:'Interview invite on phone screen', trigger:'candidate.stage', at: now - 6 * D, event: users[20].name + ' moved to Phone Screen in ' + p1.name, results:['Template could not be sent: InMail credits exhausted'], status:'failed' },
  ];
  /* --- Settings --- */
  db.dPrefs = [defaultPrefs()];
  db.sessions = [
    { id:'se1', device:'Chrome on macOS', loc:'Bengaluru, Karnataka', at: now, current:true },
    { id:'se2', device:'Safari on iPhone', loc:'Bengaluru, Karnataka', at: now - 2 * H },
    { id:'se3', device:'Circle app on iPad', loc:'Mumbai, Maharashtra', at: now - 3 * D },
    { id:'se4', device:'Edge on Windows', loc:'Pune, Maharashtra', at: now - 9 * D },
  ];
  db.passkeys = [{ id:'pk1', name:'MacBook Pro (Touch ID)', createdAt: now - 60 * D, lastUsed: now - H }];
  db.dataRequests = []; db.dExports = [];
  db.dState = [{ id:'state', seenApps: (db.applications || []).map(a => a.id) }];
  /* --- Audit seed (newest first) --- */
  const A = [['admin.member.role','u0','Changed the role of ' + users[3].name + ' from Viewer to Recruiter',3],['recruiter.stage','u1','Moved ' + users[9].name + ' from Replied to Phone Screen in ' + p1.name,9],
    ['ads.campaign.budget','u5','Changed the daily budget of Website Visits - Retargeting from ' + F.inr(2500) + ' to ' + F.inr(3000),20],['admin.seat','me','Assigned a Sales Navigator seat to ' + users[8].name,30],
    ['sales.list.create','u3','Created the lead list Event Follow-ups',96],['admin.automation.create','me','Created the automation rule Auto-reply to new applicants',120],
    ['ads.campaign.status','u5','Paused Talent Attract - Job Applicants (was Active)',216],['admin.member.invite','me','Invited ritika.sen@northwind.example.com as Recruiter',48],
    ['settings.security','me','Signed out of the session on Edge on Windows in Pune',150],['recruiter.project.create','u0','Created the project Product Designer',240]];
  db.audit = (db.audit || []).concat(A.map(([action, actor, detail, hrs], i) => ({ id:'au_s' + i, action, actor, detail, at: now - hrs * H, createdAt: now - hrs * H }))).sort((a, b) => b.at - a.at);
});

/* ================= automation engine ================= */
const TRIGGERS = {
  'candidate.stage': { label:'Candidate stage changed', sentence:'When a candidate moves stage', fields:[['toStage','To stage','the new stage'],['fromStage','From stage','the previous stage'],['project','Project','the project'],['rating','Rating','the rating'],['source','Source','the source']] },
  'lead.saved': { label:'Lead saved', sentence:'When a lead is saved', fields:[['seniority','Seniority','the seniority'],['function','Function','the function'],['industry','Industry','the industry'],['geography','Geography','the location'],['title','Job title','the job title']] },
  'campaign.budget80': { label:'Campaign budget 80% spent', sentence:'When a campaign spends 80% of its budget', fields:[['spentPct','Percent spent','the percent spent'],['objective','Objective','the objective'],['campaign','Campaign name','the campaign name'],['group','Campaign group','the campaign group']] },
  'application.new': { label:'New application', sentence:'When a new application arrives', fields:[['job','Job title','the job title'],['location','Location','the location'],['company','Company','the company']] },
};
const OPS = [['is','is'],['not','is not'],['contains','contains'],['gt','is greater than'],['lt','is less than']];
const ACTIONS = [['tag','Add tag'],['template','Send template'],['notify','Notify user'],['pause','Pause campaign']];
const evalCond = (c, vals) => {
  const v = vals[c.field]; const a = String(v == null ? '' : v).toLowerCase(), b = String(c.value || '').toLowerCase();
  if (c.op === 'is') return a === b; if (c.op === 'not') return a !== b; if (c.op === 'contains') return a.includes(b);
  if (c.op === 'gt') return parseFloat(v) > parseFloat(c.value); if (c.op === 'lt') return parseFloat(v) < parseFloat(c.value); return false;
};
const ruleMatches = (r, vals) => !r.conds.length || (r.join === 'OR' ? r.conds.some(c => evalCond(c, vals)) : r.conds.every(c => evalCond(c, vals)));
const doAction = (a, ctx) => {
  const who = ctx.user ? C.user(ctx.user) : null;
  if (a.type === 'tag') {
    if (ctx.cand) { if (!ctx.cand.tags.includes(a.value)) ctx.cand.tags.push(a.value); return 'Added tag ' + a.value + ' to ' + (who?.name || 'candidate'); }
    if (ctx.lead) { ctx.lead.tags = ctx.lead.tags || []; if (!ctx.lead.tags.includes(a.value)) ctx.lead.tags.push(a.value); return 'Added tag ' + a.value + ' to ' + (who?.name || 'lead'); }
    if (ctx.app) { ctx.app.tags = ctx.app.tags || []; ctx.app.tags.push(a.value); return 'Added tag ' + a.value + ' to the application'; }
    return 'Skipped tag: nothing to tag for this trigger';
  }
  if (a.type === 'template') {
    const t = C.get('rTemplates', a.value); if (!t) return 'Skipped: template not found';
    if (!who) return 'Skipped: no recipient for this trigger';
    C.insert('rInmails', { user: who.id, project: ctx.project?.id || null, subject: fillVars(t.subject, who, ctx.project), body: fillVars(t.body, who, ctx.project), status:'sent', sentAt: Date.now(), auto: true });
    return 'Sent template ' + t.name + ' to ' + who.name;
  }
  if (a.type === 'notify') {
    const target = C.user(a.value) || C.me();
    if (target.id === C.db.meta.meId) C.notify({ type:'automation', actor:'me', text:'Automation: ' + ctx.summary, kind:'all' });
    return 'Notified ' + target.name;
  }
  if (a.type === 'pause') {
    if (!ctx.campaign) return 'Skipped pause: no campaign for this trigger';
    ctx.campaign.status = 'paused'; return 'Paused ' + ctx.campaign.name;
  }
  return 'Unknown action';
};
// fire(trigger, ctx) - ctx: { values:{field:value}, summary, cand?, lead?, campaign?, project?, user?, app? }
const fire = (trigger, ctx, onlyRule) => {
  const ran = [];
  if (trigger === 'application.new' && ctx.app?.id && !onlyRule) { const st = STATE(); st.firedApps = st.firedApps || []; if (st.firedApps.includes(ctx.app.id)) return ran; st.firedApps.push(ctx.app.id); st.seenApps = [...new Set((st.seenApps || []).concat(ctx.app.id))]; C.save(); }
  C.col('automations').filter(r => (onlyRule ? r.id === onlyRule.id : r.enabled) && r.trigger === trigger).forEach(r => {
    if (!onlyRule && !ruleMatches(r, ctx.values)) return;
    let results, status = 'succeeded';
    try { results = r.actions.map(a => doAction(a, ctx)); } catch (e) { results = ['Error: ' + e.message]; status = 'failed'; }
    C.insert('automationRuns', { rule: r.id, ruleName: r.name, trigger, at: Date.now(), event: ctx.summary + (onlyRule ? ' (test run)' : ''), results, status });
    ran.push(r);
  });
  if (ran.length) C.save();
  if (ran.length && !ctx.silent) { C.toast(ran.length === 1 ? 'Automation ran: ' + ran[0].name : ran.length + ' automations ran'); }
  return ran;
};
C.automation = { fire, triggers: TRIGGERS };
// detect new applications created anywhere in the app (B owns Easy Apply)
C.hooks.afterRender.push(() => {
  try {
    const st = STATE(); const seen = new Set(st.seenApps || []); const fresh = C.col('applications').filter(a => !seen.has(a.id));
    if (!fresh.length) return;
    st.seenApps = C.col('applications').map(a => a.id); C.save();
    fresh.forEach(app => { const j = C.get('jobs', app.job) || {};
      fire('application.new', { app, user: app.user || null, summary: 'New application for ' + (j.title || 'a job'), values:{ job: j.title, location: j.location, company: compName(j.company) } }); });
  } catch (e) { console.error(e); }
});

/* ================= templates ================= */
function fillVars(s, u, project){
  const job = project ? C.get('jobs', project.job) : null;
  return String(s || '').replace(/\{firstName\}/g, first(u) || 'there').replace(/\{jobTitle\}/g, job?.title || project?.name || 'this role')
    .replace(/\{company\}/g, compName(job?.company) || compName(C.me().company)).replace(/\{topSkill\}/g, skillsOf(u || {})[0] || 'your craft').replace(/\{senderName\}/g, C.me().name);
}
const VARS = ['{firstName}','{jobTitle}','{company}','{topSkill}','{senderName}'];

/* ================= launcher ================= */
C.tool({ label:'Recruiter', icon:'users', href:'#/recruiter', desc:'Projects, pipelines, search and InMail for hiring teams.', group:'Hire' });
C.tool({ label:'Hiring Assistant', icon:'sparkle', href:'#/recruiter/assistant', desc:'Turn a role brief into a qualified shortlist.', group:'Hire' });
C.tool({ label:'Sales Navigator', icon:'target', href:'#/sales', desc:'Find leads and accounts, track buyer intent.', group:'Sell' });
C.tool({ label:'Campaign Manager', icon:'megaphone', href:'#/ads', desc:'Create and measure ad campaigns in INR.', group:'Market' });
C.tool({ label:'Lead Gen Forms', icon:'doc', href:'#/ads/forms', desc:'Build forms and map fields to your CRM.', group:'Market' });
C.tool({ label:'Admin Centre', icon:'shield', href:'#/admin', desc:'Members, seats, roles, audit log and automation.', group:'Manage' });
C.tool({ label:'Settings', icon:'settings', href:'#/settings', desc:'Account, security, privacy and notifications.', group:'Manage' });

/* ======================================================================
   RECRUITER (R1-R4)
   ====================================================================== */
const proj = id => C.get('rProjects', id);
const stageName = (p, sid) => p.stages.find(s => s.id === sid)?.name || 'Unknown';
const candOf = (p, cid) => p.candidates.find(c => c.id === cid);
const stageAt = c => c.history.length ? c.history[c.history.length - 1].at : c.addedAt;
const daysIn = c => Math.max(0, Math.round((Date.now() - stageAt(c)) / D));
const jobCompany = p => compName(C.get('jobs', p.job)?.company) || compName(C.me().company);
const keepFocus = (root, fn) => {
  const a = document.activeElement; let sel = null;
  if (a && root.contains(a)) { const parts = [a.tagName.toLowerCase()]; ['data-act','data-change','data-v','data-id','name'].forEach(k => { const v = a.getAttribute(k); if (v != null) parts.push(`[${k}="${CSS.escape(v)}"]`); }); sel = parts.join(''); }
  fn(); if (sel) { const e = C.qs(sel, root); e && e.focus({ preventScroll:true }); }
};

/* ---------- candidate drawer ---------- */
let drawer = null;
const candActivity = (p, c) => {
  const ev = c.history.map((h, i) => ({ at: h.at, icon: i ? 'arrowR' : 'plus', text: i ? 'Moved to ' + stageName(p, h.stage) : 'Added to project in ' + stageName(p, h.stage) + ' from ' + c.source }));
  c.notes.forEach(n => ev.push({ at: n.at, icon:'pen', text:'Note added by ' + (C.user(n.by)?.name || 'you') }));
  C.where('rInmails', i => i.user === c.user && i.project === p.id).forEach(i => { ev.push({ at: i.sentAt, icon:'mail', text:'InMail sent: ' + i.subject + (i.auto ? ' (automation)' : '') }); if (i.respondedAt) ev.push({ at: i.respondedAt, icon: i.status === 'accepted' ? 'check' : 'x', text:'InMail ' + i.status }); });
  (c.activity || []).forEach(a => ev.push({ at: a.at, icon:'info', text: a.text }));
  return ev.sort((a, b) => b.at - a.at);
};
const candBody = (p, c) => {
  const u = C.user(c.user); const notesPerm = myFieldPerm('notes');
  return html`<div class="stack s24 dp-cand">
    <div class="row top" style="gap:14px">${C.avatar(u, 56)}
      <div class="grow stack s4"><a class="strong" href="#/in/${u.id}">${u.name}</a><div class="small">${u.headline}</div>
        <div class="tiny muted">${u.location} · ${F.plural(yearsOf(u), 'year')} experience · ${C.degreeLabel(u.id)}</div>
        <div class="row wrap" style="margin-top:6px">${u.openToWork ? html`<span class="badge green">Open to Work</span>` : ''}<span class="badge">${c.source}</span></div></div></div>
    <div class="row wrap">
      <button class="btn prominent" data-act="d.r.inmail" data-id="${u.id}" data-v="${p.id}">${icon('mail', 16)}Send InMail</button>
      <label class="sr" for="dstage">Stage</label>
      <select id="dstage" class="select dp-inline-sel" data-change="d.r.dstage" data-id="${c.id}" data-v="${p.id}">${p.stages.map(s => opt(s.id, s.name, c.stage))}</select>
    </div>
    <section class="stack s8"><h3 class="dp-h3">Rating</h3>${stars(c.rating, 'd.r.rate', c.id)}</section>
    <section class="stack s8"><h3 class="dp-h3">Tags</h3>
      <div class="row wrap">${c.tags.map(t => html`<span class="chip dp-tag">${t}<button type="button" class="dp-x" data-act="d.r.untag" data-id="${c.id}" data-v="${t}" aria-label="Remove tag ${t}">${icon('x', 14)}</button></span>`)}${c.tags.length ? '' : html`<span class="small muted">No tags yet</span>`}</div>
      <form class="row" data-submit="d.r.tag" data-id="${c.id}"><label class="sr" for="tagin">New tag</label><input id="tagin" class="input" name="tag" placeholder="Add a tag" maxlength="32"><button class="btn">Add Tag</button></form></section>
    <section class="stack s8"><h3 class="dp-h3">Profile summary</h3>
      <dl class="kv"><dt>Current role</dt><dd>${u.title} at ${compName(u.company)}</dd><dt>Location</dt><dd>${u.location}</dd><dt>Experience</dt><dd>${F.plural(yearsOf(u), 'year')}</dd>
      <dt>Education</dt><dd>${(u.edu || []).map(e => e.school).join(', ') || 'Not listed'}</dd>${myFieldPerm('salary') !== 'hidden' ? html`<dt>Expected salary</dt><dd class="num">${F.inr(1e5 * (12 + yearsOf(u) * 3))} per year</dd>` : ''}</dl>
      <div class="row wrap">${skillsOf(u).map(s => html`<span class="badge">${s}</span>`)}</div></section>
    <section class="stack s8"><h3 class="dp-h3">Notes</h3>
      ${notesPerm === 'hidden' ? html`<p class="small muted">Your role cannot see candidate notes.</p>` : html`
      ${notesPerm === 'edit' ? html`<form class="stack s8" data-submit="d.r.note" data-id="${c.id}"><label class="sr" for="notein">Note</label><textarea id="notein" class="textarea" name="note" placeholder="Add a private note for your hiring team" required></textarea><div><button class="btn">Add Note</button></div></form>` : ''}
      ${c.notes.length ? html`<ul class="list dp-notes">${c.notes.slice().sort((a, b) => b.at - a.at).map(n => html`<li><div class="stack s4 grow"><div class="small">${n.text}</div><div class="tiny muted">${C.user(n.by)?.name || 'You'} · ${F.datetime(n.at)}</div></div></li>`)}</ul>` : html`<p class="small muted">No notes yet.</p>`}`}</section>
    <section class="stack s8"><h3 class="dp-h3">Activity</h3>
      <ol class="dp-timeline">${candActivity(p, c).map(a => html`<li><span class="dp-tl-ic">${icon(a.icon, 14)}</span><div><div class="small">${a.text}</div><div class="tiny muted">${F.datetime(a.at)}</div></div></li>`)}</ol></section>
  </div>`;
};
const openCand = (pid, cid) => {
  const p = proj(pid), c = candOf(p, cid); if (!c) return;
  const d = C.dialog({ title:'Candidate', drawer:true, body: candBody(p, c), onClose: () => { drawer = null; } });
  drawer = { pid, cid, root: d.root };
};
const refreshDrawer = () => {
  if (!drawer || !document.body.contains(drawer.root)) return;
  const p = proj(drawer.pid), c = p && candOf(p, drawer.cid); if (!c) return;
  const bd = C.qs('.dialog-bd', drawer.root); const y = bd.scrollTop;
  keepFocus(drawer.root, () => { bd.innerHTML = C._v(candBody(p, c)); }); bd.scrollTop = y;
};
const myFieldPerm = (f) => { const m = C.col('orgMembers').find(x => x.user === C.db.meta.meId); const r = m && C.get('orgRoles', m.role); return r?.fields?.[f] || 'edit'; };

/* ---------- moving candidates ---------- */
const moveCand = (p, c, sid) => {
  if (!c || c.stage === sid) return;
  const u = C.user(c.user), fromName = stageName(p, c.stage), toName = stageName(p, sid), prev = c.stage;
  c.stage = sid; c.history.push({ stage: sid, at: Date.now() }); C.save();
  C.audit('recruiter.stage', `Moved ${u.name} from ${fromName} to ${toName} in ${p.name}`);
  const ran = fire('candidate.stage', { silent:true, cand:c, project:p, user:c.user, summary: `${u.name} moved to ${toName} in ${p.name}`, values:{ toStage: toName, fromStage: fromName, project: p.name, rating: c.rating, source: c.source } });
  C.toast(`Moved ${u.name} to ${toName}` + (ran.length ? '. ' + F.plural(ran.length, 'automation') + ' ran.' : ''), () => {
    c.stage = prev; c.history.pop(); C.save(); C.audit('recruiter.stage', `Moved ${u.name} back from ${toName} to ${fromName} in ${p.name}`); refreshDrawer();
  });
  rr(); refreshDrawer();
  setTimeout(() => { const b = C.qs(`#main [data-act="d.r.move"][data-id="${c.id}"]`); if (b && !drawer) b.focus({ preventScroll:true }); }, 0);
};
C.act('d.r.move', el => {
  const p = proj(el.dataset.v), c = candOf(p, el.dataset.id);
  C.menu(el, [{ header:'Move to stage' }].concat(p.stages.map(s => ({ label: s.name + (s.id === c.stage ? ' (current)' : ''), icon: s.id === c.stage ? 'check' : 'arrowR', onClick: () => moveCand(p, c, s.id) }))));
});
C.act('d.r.dstage', el => { const p = proj(el.dataset.v); moveCand(p, candOf(p, el.dataset.id), el.value); });
C.act('d.r.lstage', el => { const p = proj(el.dataset.v); moveCand(p, candOf(p, el.dataset.id), el.value); });
C.act('d.r.open', el => openCand(el.dataset.v, el.dataset.id));
const curCand = id => { for (const p of C.col('rProjects')) { const c = candOf(p, id); if (c) return [p, c]; } return []; };
C.act('d.r.rate', el => { const [p, c] = curCand(el.dataset.id); const v = +el.dataset.v; c.rating = c.rating === v ? 0 : v; c.activity = c.activity || []; c.activity.push({ at: Date.now(), text:'Rated ' + c.rating + ' of 5' }); C.save(); refreshDrawer(); C.rerender(); C.announce('Rated ' + c.rating + ' of 5'); });
C.act('d.r.tag', (form, ev, data) => { const [p, c] = curCand(form.dataset.id); const t = (data.tag || '').trim(); if (!t) return; if (!c.tags.includes(t)) c.tags.push(t); C.save(); C.audit('recruiter.tag', `Tagged ${C.user(c.user).name} as ${t} in ${p.name}`); refreshDrawer(); C.rerender(); C.qs('#tagin')?.focus(); C.announce('Tag added'); });
C.act('d.r.untag', el => { const [p, c] = curCand(el.dataset.id); const t = el.dataset.v; c.tags = c.tags.filter(x => x !== t); C.save(); refreshDrawer(); C.rerender(); C.toast('Removed tag ' + t, () => { c.tags.push(t); C.save(); refreshDrawer(); }); });
C.act('d.r.note', (form, ev, data) => { const [p, c] = curCand(form.dataset.id); const t = (data.note || '').trim(); if (!t) return; c.notes.push({ id: C.uid('nt'), text: t, by: C.db.meta.meId, at: Date.now() }); C.save(); C.audit('recruiter.note', `Added a note on ${C.user(c.user).name} in ${p.name}`); refreshDrawer(); C.rerender(); C.toast('Note added'); });

/* ---------- InMail compose ---------- */
const composeInmail = (uid, pid, preset) => {
  const u = C.user(uid), p = pid ? proj(pid) : null; const needsCredit = !C.isConn(C.db.meta.meId, uid);
  const credits = C.db.meta.inmailCredits || 0; const blocked = needsCredit && credits < 1;
  const tpls = C.col('rTemplates');
  C.dialog({ title:'Send InMail', body: html`<form id="imform" class="stack s16" data-submit="d.r.sendinmail" data-id="${uid}" data-v="${pid || ''}">
      <div class="row">${C.avatar(u, 40)}<div class="grow"><div class="strong">${u.name}</div><div class="tiny muted ellipsis">${u.headline}</div></div></div>
      <div class="field"><label for="imtpl">Template</label><select id="imtpl" class="select" name="tpl" data-change="d.r.imtpl" data-id="${uid}" data-v="${pid || ''}"><option value="">No template</option>${tpls.map(t => opt(t.id, t.name, ''))}</select></div>
      <div class="field"><label for="imsub">Subject</label><input id="imsub" class="input" name="subject" required maxlength="120" value="${preset?.subject || (p ? p.name + ' at ' + jobCompany(p) : '')}"></div>
      <div class="field"><label for="imbody">Message</label><textarea id="imbody" class="textarea" name="body" required rows="7">${preset?.body || ''}</textarea><span class="hint">Variables like {firstName} are filled in when you pick a template.</span></div>
      <p class="small ${blocked ? 'dp-warn' : 'muted'}">${needsCredit ? (blocked ? 'You have no InMail credits left. Credits renew on the 1st of next month.' : `Uses 1 InMail credit. ${credits} left this month.`) : `${first(u)} is a 1st-degree connection, so this InMail is free.`}</p>
    </form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="imform" ${blocked ? raw('disabled') : ''}>Send InMail</button>` });
};
C.act('d.r.inmail', el => composeInmail(el.dataset.id, el.dataset.v || null));
C.act('d.r.imtpl', el => { const t = C.get('rTemplates', el.value); if (!t) return; const u = C.user(el.dataset.id), p = el.dataset.v ? proj(el.dataset.v) : null; const f = el.form; f.subject.value = fillVars(t.subject, u, p); f.body.value = fillVars(t.body, u, p); });
C.act('d.r.sendinmail', (form, ev, data) => {
  const uid = form.dataset.id, pid = form.dataset.v || null, u = C.user(uid);
  if (!C.isConn(C.db.meta.meId, uid)) C.db.meta.inmailCredits = Math.max(0, (C.db.meta.inmailCredits || 0) - 1);
  C.insert('rInmails', { user: uid, project: pid, subject: data.subject, body: data.body, template: data.tpl || null, status:'sent', sentAt: Date.now() });
  C.audit('recruiter.inmail', `Sent an InMail to ${u.name}: "${data.subject}"`);
  form.closest('.scrim')?.querySelector('[data-close]')?.click();
  C.toast('InMail sent to ' + u.name); refreshDrawer(); C.rerender();
});

/* ---------- R1 home ---------- */
const stageBar = (p) => { const n = p.candidates.length || 1; return html`<div class="dp-sbar" role="img" aria-label="${p.stages.map(s => s.name + ' ' + p.candidates.filter(c => c.stage === s.id).length).join(', ')}">${p.stages.map((s, i) => { const k = p.candidates.filter(c => c.stage === s.id).length; return k ? html`<span style="width:${k / n * 100}%;opacity:${(0.3 + 0.7 * i / Math.max(1, p.stages.length - 1)).toFixed(2)}"></span>` : ''; })}</div>`; };
C.route('/recruiter', { title:'Recruiter', render: () => {
  const ps = C.col('rProjects'); const all = ps.flatMap(p => p.candidates); const inm = C.col('rInmails');
  const acc = inm.filter(i => i.status === 'accepted').length;
  const ssAlerts = C.where('rSavedSearches', s => s.alert && s.newCount > 0);
  const replies = inm.filter(i => i.respondedAt).sort((a, b) => b.respondedAt - a.respondedAt).slice(0, 4);
  const body = html`${head('Recruiter', 'Projects', html`<a class="btn" href="#/recruiter/search">${icon('search', 16)}Search Candidates</a><button class="btn prominent" data-act="d.r.newproj">${icon('plus', 16)}Create Project</button>`)}
    <div class="stats dp-stats">${C.ui.stat('Open projects', ps.length)}${C.ui.stat('Candidates in pipeline', F.num(all.length))}${C.ui.stat('InMails sent', F.num(inm.length))}${C.ui.stat('InMail acceptance', F.pct(pct(acc, inm.length)))}</div>
    <div class="dp-cols">
      <div class="stack s16">${ps.length ? ps.map(p => { const hired = p.candidates.filter(c => c.stage === p.stages[p.stages.length - 1].id).length; const fresh = p.candidates.filter(c => c.addedAt > Date.now() - 7 * D).length;
        return html`<a class="card pad dp-pcard" href="#/recruiter/project/${p.id}">
          <div class="row between top"><div class="stack s4 grow"><h2 class="dp-h2">${p.name}</h2><div class="small muted">${jobCompany(p)} · ${p.location} · Created ${F.date(p.createdAt)}</div></div><span class="chev">${icon('chevR', 18)}</span></div>
          ${stageBar(p)}
          <div class="row wrap dp-pmeta small"><span><span class="strong num">${p.candidates.length}</span> <span class="muted">candidates</span></span><span><span class="strong num">${p.stages.length}</span> <span class="muted">stages</span></span><span><span class="strong num">${hired}</span> <span class="muted">hired</span></span>${fresh ? html`<span class="badge blue">${fresh} added this week</span>` : ''}</div>
        </a>`; }) : html`<div class="card">${C.ui.empty('kanban', 'No projects yet', 'Create a project to track candidates for a role.', html`<button class="btn prominent" data-act="d.r.newproj">Create Project</button>`)}</div>`}</div>
      <aside class="stack s16">
        <div class="card"><div class="hd"><h2 class="dp-h2">Alerts</h2></div>
          ${ssAlerts.length ? html`<ul class="list">${ssAlerts.map(s => html`<li><span class="dp-lic">${icon('bell', 16)}</span><div class="grow small"><span class="strong">${F.plural(s.newCount, 'new result')}</span> for ${s.name}</div><a class="btn sm tinted" href="${ssHref(s)}" data-act="d.r.runss" data-id="${s.id}">View</a></li>`)}</ul>` : html`<p class="pad small muted">No new search alerts.</p>`}</div>
        <div class="card"><div class="hd"><h2 class="dp-h2">InMail responses</h2></div>
          <ul class="list">${replies.map(i => { const u = C.user(i.user); return html`<li>${C.avatar(u, 32)}<div class="grow small"><a href="#/in/${u.id}" class="strong">${u.name}</a> ${i.status} your InMail<div class="tiny muted">${F.ago(i.respondedAt)} ago</div></div>${pill(i.status)}</li>`; })}</ul>
          <div class="ft"><a class="link-chev" href="#/recruiter/inbox?tab=sent">See All InMail</a></div></div>
      </aside>
    </div>`;
  return layout('recruiter', '#/recruiter', body);
} });
const STAGE_TPL = { Standard:['Uncontacted','Contacted','Replied','Phone Screen','Interview','Offer','Hired'], Engineering:['Sourced','Contacted','Technical Screen','System Design','Team Match','Offer','Hired'], Design:['Uncontacted','Contacted','Portfolio Review','Design Exercise','Final Interview','Hired'] };
C.act('d.r.newproj', () => {
  C.dialog({ title:'Create project', body: html`<form id="npform" class="stack s16" data-submit="d.r.createproj">
    <div class="field"><label for="npname">Project name</label><input id="npname" class="input" name="name" required maxlength="80" placeholder="For example, Senior Data Scientist" autofocus></div>
    <div class="field"><label for="npjob">Linked job</label><select id="npjob" class="select" name="job"><option value="">No linked job</option>${C.col('jobs').slice(0, 20).map(j => opt(j.id, j.title + ' · ' + compName(j.company), ''))}</select></div>
    <div class="field"><label for="nptpl">Pipeline stages</label><select id="nptpl" class="select" name="tpl">${Object.keys(STAGE_TPL).map(k => opt(k, k + ': ' + STAGE_TPL[k].join(', '), 'Standard'))}</select><span class="hint">You can rename, reorder and add stages later.</span></div></form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="npform">Create Project</button>` });
});
C.act('d.r.createproj', (form, ev, data) => {
  const job = C.get('jobs', data.job); const id = C.uid('rp');
  const p = C.insert('rProjects', { id, name: data.name.trim(), job: data.job || null, location: job?.location || C.me().location, owner:'me', status:'Active', stages: STAGE_TPL[data.tpl].map((n, i) => ({ id: id + 's' + i, name: n })), candidates: [] });
  C.audit('recruiter.project.create', 'Created the project ' + p.name);
  form.closest('.scrim').querySelector('[data-close]').click(); C.toast('Project created'); C.go('#/recruiter/project/' + p.id);
});

/* ---------- R1 project ---------- */
C.route('/recruiter/project/:id', { title: p => proj(p.id)?.name || 'Project', render: (params, q) => {
  const p = proj(params.id);
  if (!p) return layout('recruiter', '#/recruiter', html`<h1 class="sr">Project not found</h1><div class="card">${C.ui.empty('kanban', 'Project not found', 'It may have been deleted.', html`<a class="btn prominent" href="#/recruiter">Go to Projects</a>`)}</div>`);
  const view = q.view === 'list' ? 'list' : 'pipeline';
  const ql = (q.q || '').toLowerCase();
  const cands = p.candidates.filter(c => !ql || C.user(c.user).name.toLowerCase().includes(ql));
  const card = c => { const u = C.user(c.user); return html`<div class="kcard dp-kcard" draggable="true" tabindex="0" data-cand="${c.id}" aria-label="${u.name}, ${stageName(p, c.stage)}. Press Enter to open, or Shift and an arrow key to move.">
      <div class="row top">${C.avatar(u, 32, { ring:false })}<div class="grow stack s4"><button type="button" class="dp-namebtn" data-act="d.r.open" data-id="${c.id}" data-v="${p.id}">${u.name}</button><div class="tiny muted clamp2">${u.title} at ${compName(u.company)}</div></div></div>
      ${c.tags.length ? html`<div class="row wrap dp-ktags">${c.tags.slice(0, 2).map(t => html`<span class="badge">${t}</span>`)}${c.tags.length > 2 ? html`<span class="badge">+${c.tags.length - 2}</span>` : ''}</div>` : ''}
      <div class="row between dp-kfoot">${stars(c.rating)}<span class="tiny muted">${daysIn(c)}d</span><button type="button" class="btn sm" data-act="d.r.move" data-id="${c.id}" data-v="${p.id}" aria-label="Move ${u.name} to another stage">Move</button></div>
    </div>`; };
  const body = html`${head(html`<a href="#/recruiter">Projects</a>`, p.name, html`${C.ui.seg([['pipeline','Pipeline'],['list','List']], view, 'd.r.view')}<button class="btn" data-act="d.r.stages" data-id="${p.id}">${icon('edit', 16)}Edit Stages</button><a class="btn tinted" href="#/recruiter/search?project=${p.id}">${icon('plus', 16)}Add Candidates</a><button class="btn icon" data-act="d.r.projmenu" data-id="${p.id}" aria-label="More project actions">${icon('more', 18)}</button>`, `${jobCompany(p)} · ${p.location} · ${F.plural(p.candidates.length, 'candidate')}`)}
    <div class="row between wrap dp-toolbar"><form class="dp-filter" data-submit="d.r.pfilter" role="search"><label class="sr" for="pf">Filter candidates</label><span class="ic">${icon('search', 16)}</span><input id="pf" class="input" name="q" type="search" placeholder="Filter by name" value="${q.q || ''}"></form>
      <p class="tiny muted">${view === 'pipeline' ? 'Drag cards between stages, or use Move. With a card focused, press Shift and Left or Right Arrow.' : 'Change a stage from the menu in each row.'}</p></div>
    ${!cands.length && ql ? html`<div class="card">${C.ui.empty('search', 'No candidates match', 'Try another name.', html`<button class="btn" data-act="d.r.pclear">Clear Filter</button>`)}</div>` :
      view === 'pipeline' ? html`<nav class="dp-stagenav hscroll" aria-label="Jump to stage">${p.stages.map(s => html`<button type="button" class="chip" data-act="d.r.jump" data-v="${s.id}">${s.name} <span class="num muted">${cands.filter(c => c.stage === s.id).length}</span></button>`)}</nav><div class="kanban dp-kanban" data-p="${p.id}">${p.stages.map(s => { const cs = cands.filter(c => c.stage === s.id); return html`<section class="kcol" data-stage="${s.id}" aria-label="${s.name}, ${cs.length} candidates">
        <div class="kcol-hd"><span>${s.name}</span><span class="badge num">${cs.length}</span></div>${cs.map(card)}${cs.length ? '' : html`<p class="tiny muted dp-kempty">Drop candidates here</p>`}</section>`; })}</div>`
      : html`<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Candidate</th><th scope="col">Stage</th><th scope="col">Rating</th><th scope="col">Tags</th><th scope="col">Source</th><th scope="col" class="n">Days in stage</th><th scope="col" class="n">Added</th></tr></thead>
        <tbody>${cands.map(c => { const u = C.user(c.user); return html`<tr><td><div class="row">${C.avatar(u, 32, { ring:false })}<div><button type="button" class="dp-namebtn" data-act="d.r.open" data-id="${c.id}" data-v="${p.id}">${u.name}</button><div class="tiny muted">${u.title}</div></div></div></td>
          <td><label class="sr" for="ls${c.id}">Stage for ${u.name}</label><select id="ls${c.id}" class="select dp-inline-sel" data-change="d.r.lstage" data-id="${c.id}" data-v="${p.id}">${p.stages.map(s => opt(s.id, s.name, c.stage))}</select></td>
          <td>${stars(c.rating)}</td><td>${c.tags.join(', ') || html`<span class="muted">None</span>`}</td><td>${c.source}</td><td class="n">${daysIn(c)}</td><td class="n">${F.date(c.addedAt)}</td></tr>`; })}</tbody></table></div></div>`}`;
  return layout('recruiter', '#/recruiter', body);
}, mount: (el, params) => {
  const kb = C.qs('.dp-kanban', el); if (!kb) return; const p = proj(params.id);
  kb.addEventListener('dragstart', e => { const card = e.target.closest('.kcard'); if (!card) return; e.dataTransfer.setData('text/plain', card.dataset.cand); e.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); });
  kb.addEventListener('dragend', e => { e.target.closest?.('.kcard')?.classList.remove('dragging'); C.qsa('.kcol.over', kb).forEach(c => c.classList.remove('over')); });
  kb.addEventListener('dragover', e => { const col = e.target.closest('.kcol'); if (!col) return; e.preventDefault(); C.qsa('.kcol.over', kb).forEach(c => c !== col && c.classList.remove('over')); col.classList.add('over'); });
  kb.addEventListener('drop', e => { const col = e.target.closest('.kcol'); if (!col) return; e.preventDefault(); col.classList.remove('over'); const cid = e.dataTransfer.getData('text/plain'); moveCand(p, candOf(p, cid), col.dataset.stage); });
  kb.addEventListener('click', e => { if (e.target.closest('button,a,select,input')) return; const card = e.target.closest('.kcard'); if (card) openCand(p.id, card.dataset.cand); });
  kb.addEventListener('keydown', e => {
    const card0 = e.target.closest('.kcard'); if (card0 && e.target === card0 && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCand(p.id, card0.dataset.cand); return; }
    const card = e.target.closest('.kcard'); if (!card || !e.shiftKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault(); const c = candOf(p, card.dataset.cand); const i = p.stages.findIndex(s => s.id === c.stage); const j = C.clamp(i + (e.key === 'ArrowRight' ? 1 : -1), 0, p.stages.length - 1);
    if (j === i) return; moveCand(p, c, p.stages[j].id); setTimeout(() => C.qs(`.kcard[data-cand="${c.id}"]`)?.focus(), 0);
  });
} });
C.act('d.r.jump', el => { const col = C.qs(`.kcol[data-stage="${el.dataset.v}"]`); if (!col) return; col.scrollIntoView({ behavior:'smooth', inline:'start', block:'nearest' }); (col.querySelector('.kcard') || col).focus?.({ preventScroll:true }); });
C.act('d.r.view', el => C.setQuery({ view: el.dataset.v === 'list' ? 'list' : '' }));
C.act('d.r.pfilter', (f, e, d) => C.setQuery({ q: d.q }));
C.act('d.r.pclear', () => C.setQuery({ q: '' }));
C.act('d.r.projmenu', el => { const p = proj(el.dataset.id); C.menu(el, [
  { label:'Rename Project', icon:'edit', onClick: () => C.dialog({ title:'Rename project', size:'narrow', body: html`<form id="rnform" data-submit="d.r.rename" data-id="${p.id}"><label class="sr" for="rnin">Project name</label><input id="rnin" class="input" name="name" value="${p.name}" required autofocus></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="rnform">Save</button>` }) },
  { label:'View Report', icon:'chart', href:'#/recruiter/reports?p=' + p.id },
  { sep:true },
  { label:'Delete Project', icon:'trash', danger:true, onClick: async () => { if (await C.confirm({ title:'Delete this project?', body:`${p.name} and its ${F.plural(p.candidates.length, 'candidate')} in the pipeline will be removed. This cannot be undone.`, ok:'Delete Project', danger:true })) { C.remove('rProjects', p.id); C.audit('recruiter.project.delete', 'Deleted the project ' + p.name); C.toast('Project deleted'); C.go('#/recruiter'); } } },
]); });
C.act('d.r.rename', (f, e, d) => { const p = proj(f.dataset.id); const old = p.name; p.name = d.name.trim() || old; C.save(); C.audit('recruiter.project.update', `Renamed the project ${old} to ${p.name}`); f.closest('.scrim').querySelector('[data-close]').click(); C.rerender(); });

/* ---------- stages editor ---------- */
C.act('d.r.stages', el => {
  const p = proj(el.dataset.id); let work = p.stages.map(s => ({ ...s }));
  const bodyFn = () => html`<p class="small muted" style="margin-bottom:12px">Rename, reorder, add or delete stages. Candidates in a deleted stage move to the first stage.</p>
    <ol class="dp-stagelist">${work.map((s, i) => html`<li class="row"><span class="tiny muted num dp-sn">${i + 1}</span><label class="sr" for="sg${i}">Stage ${i + 1} name</label><input id="sg${i}" class="input" data-k="${i}" value="${s.name}" maxlength="40">
      <button type="button" class="btn icon sm" data-sg="up" data-k="${i}" aria-label="Move ${s.name} up" ${i === 0 ? raw('disabled') : ''}>${icon('arrowUp', 16)}</button>
      <button type="button" class="btn icon sm" data-sg="down" data-k="${i}" aria-label="Move ${s.name} down" ${i === work.length - 1 ? raw('disabled') : ''}>${icon('arrowDown', 16)}</button>
      <button type="button" class="btn icon sm danger" data-sg="del" data-k="${i}" aria-label="Delete ${s.name}" ${work.length < 2 ? raw('disabled') : ''}>${icon('trash', 16)}</button></li>`)}</ol>
    <button type="button" class="btn" data-sg="add" style="margin-top:12px">${icon('plus', 16)}Add Stage</button>`;
  C.dialog({ title:'Edit stages', body: bodyFn(), foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" data-sg="save">Save Stages</button>`, onMount: (root, close) => {
    const bd = C.qs('.dialog-bd', root);
    const sync = () => C.qsa('input[data-k]', root).forEach(i => { work[+i.dataset.k].name = i.value; });
    const redraw = (focusSel) => { bd.innerHTML = C._v(bodyFn()); const f = focusSel && C.qs(focusSel, root); f && f.focus(); };
    root.addEventListener('click', async e => {
      const b = e.target.closest('[data-sg]'); if (!b) return; sync(); const i = +b.dataset.k; const a = b.dataset.sg;
      if (a === 'up') { [work[i - 1], work[i]] = [work[i], work[i - 1]]; redraw(`[data-sg="up"][data-k="${Math.max(1, i - 1)}"]`); C.announce('Moved up'); }
      if (a === 'down') { [work[i + 1], work[i]] = [work[i], work[i + 1]]; redraw(`[data-sg="down"][data-k="${Math.min(work.length - 2, i + 1)}"]`); C.announce('Moved down'); }
      if (a === 'del') { work.splice(i, 1); redraw('[data-sg="add"]'); C.announce('Stage removed'); }
      if (a === 'add') { work.push({ id: C.uid(p.id + 's'), name:'New Stage' }); redraw(`input[data-k="${work.length - 1}"]`); C.qs(`input[data-k="${work.length - 1}"]`, root)?.select(); }
      if (a === 'save') {
        work = work.map(s => ({ ...s, name: s.name.trim() || 'Untitled Stage' }));
        const keep = new Set(work.map(s => s.id)); const removed = p.stages.filter(s => !keep.has(s.id)); const affected = p.candidates.filter(c => !keep.has(c.stage));
        if (removed.length && affected.length && !(await C.confirm({ title:`Delete ${F.plural(removed.length, 'stage')}?`, body:`${F.plural(affected.length, 'candidate')} will move to ${work[0].name}. This cannot be undone.`, ok:'Delete Stages', danger:true }))) return;
        affected.forEach(c => { c.stage = work[0].id; c.history.push({ stage: work[0].id, at: Date.now() }); });
        const before = p.stages.map(s => s.name).join(', '); p.stages = work; C.save();
        C.audit('recruiter.stages', `Changed the stages of ${p.name} from "${before}" to "${work.map(s => s.name).join(', ')}"`);
        close(); C.toast('Stages saved'); C.rerender();
      }
    });
  } });
});

/* ---------- R2 search ---------- */
const tokenize = s => { const out = []; const re = /\s*("([^"]*)"?|\(|\)|[^\s()"]+)/g; let m; while ((m = re.exec(s)) && m[0]) { const t = m[1]; if (t === '(' || t === ')') out.push({ t }); else if (m[2] != null) out.push({ t:'term', v: m[2].toLowerCase() }); else if (/^(AND|OR|NOT)$/.test(t)) out.push({ t }); else out.push({ t:'term', v: t.toLowerCase() }); } return out; };
const parseBool = s => {
  const toks = tokenize(s || ''); let i = 0; const peek = () => toks[i];
  const primary = () => { const k = toks[i]; if (!k) return () => true; i++;
    if (k.t === 'NOT') { const e = primary(); return x => !e(x); }
    if (k.t === '(') { const e = orE(); if (peek()?.t === ')') i++; return e; }
    if (k.t === 'term') return x => x.includes(k.v); return () => true; };
  const andE = () => { let l = primary(); while (peek() && ['AND','term','NOT','('].includes(peek().t)) { if (peek().t === 'AND') i++; const r = primary(), L = l; l = x => L(x) && r(x); } return l; };
  const orE = () => { let l = andE(); while (peek() && peek().t === 'OR') { i++; const r = andE(), L = l; l = x => L(x) || r(x); } return l; };
  return toks.length ? orE() : () => true;
};
const hay = u => [u.name, u.headline, u.title, u.about, skillsOf(u).join(' '), compName(u.company), u.location].join(' ').toLowerCase();
const SPOTS = [['otw','Open to Work', u => u.openToWork], ['engaged','More Likely to Respond', u => u.premium || u.online], ['company','Have Company Connections', u => C.connsOf(u.id).some(x => C.user(x)?.company === C.me().company)], ['network','In Your Network', u => C.degree(u.id) <= 2]];
const CITIES = ['Bengaluru','Mumbai','Hyderabad','Pune','Delhi','Chennai','Gurugram','Singapore','London','San Francisco'];
const rSearch = q => {
  const m = parseBool(q.q); const skills = (q.skills || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean); const sp = SPOTS.find(s => s[0] === q.spot);
  return C.where('users', u => u.id !== C.db.meta.meId).filter(u => m(hay(u)) && (!q.title || u.title.toLowerCase().includes(q.title.toLowerCase())) && skills.every(s => skillsOf(u).some(x => x.toLowerCase().includes(s)))
    && (!q.loc || u.location.startsWith(q.loc)) && (!q.yMin || yearsOf(u) >= +q.yMin) && (!q.yMax || yearsOf(u) <= +q.yMax) && (!q.company || u.company === q.company) && (!q.otw || u.openToWork) && (!sp || sp[2](u)));
};
const ssHref = s => '#/recruiter/search?' + new URLSearchParams(Object.assign({ q: s.q }, s.f)).toString();
C.route('/recruiter/search', { title:'Recruiter Search', render: (_, q) => {
  const res = rSearch(q); const target = q.project ? proj(q.project) : null; const ps = C.col('rProjects');
  const inProj = (u, p) => p.candidates.some(c => c.user === u.id);
  const filtered = ['q','title','skills','loc','yMin','yMax','company','otw','spot'].some(k => q[k]);
  const sorted = q.sort === 'years' ? res.slice().sort((a, b) => yearsOf(b) - yearsOf(a)) : res;
  const ss = C.col('rSavedSearches');
  const body = html`${head('Recruiter', 'Search candidates', html`<button class="btn" data-act="d.r.savesearch" ${filtered ? '' : raw('disabled')}>${icon('bookmark', 16)}Save Search</button>`, target ? html`Adding to <a href="#/recruiter/project/${target.id}">${target.name}</a>` : '')}
    <form class="card pad stack s16 dp-sform" data-submit="d.r.search">
      <div class="field"><label for="bq">Keywords</label><div class="row dp-bq"><input id="bq" class="input mono" name="q" value="${q.q || ''}" placeholder='"product manager" AND (payments OR fintech) NOT intern' aria-describedby="bqh"><button class="btn prominent">Search</button><button type="button" class="btn dp-allf" data-act="d.r.allf">${icon('filter', 16)}Filters${['title','skills','loc','yMin','company','otw'].filter(k => q[k]).length ? html` <span class="num">(${['title','skills','loc','yMin','company','otw'].filter(k => q[k]).length})</span>` : ''}</button></div>
        <span id="bqh" class="hint">Boolean search: AND, OR, NOT, "exact phrases" and parentheses.</span></div>
      ${rFilterGrid(q)}
      <input type="hidden" name="project" value="${q.project || ''}"><input type="hidden" name="spot" value="${q.spot || ''}">
    </form>
    <div class="dp-spots" role="group" aria-label="Spotlights">${[['', 'All', rSearch(Object.assign({}, q, { spot:'' })).length]].concat(SPOTS.map(s => [s[0], s[1], rSearch(Object.assign({}, q, { spot: s[0] })).length])).map(([v, l, n]) => html`<button type="button" class="chip" aria-pressed="${String((q.spot || '') === v)}" data-act="d.r.spot" data-v="${v}">${l} <span class="num">${n}</span></button>`)}</div>
    <div class="dp-cols">
      <section class="card" aria-label="Results">
        <div class="row between dp-rhead"><h2 class="dp-h2">${F.plural(res.length, 'candidate')}</h2>${C.ui.seg([['relevance','Relevance'],['years','Most Experienced']], q.sort === 'years' ? 'years' : 'relevance', 'd.r.sort')}</div>
        ${sorted.length ? html`<ul class="list">${sorted.slice(0, 30).map(u => { const sk = skillsOf(u); const want = (q.skills || '').toLowerCase();
          return html`<li class="dp-res"><a href="#/in/${u.id}" aria-label="${u.name} profile" class="dp-avl">${C.avatar(u, 48)}</a><div class="grow stack s4"><div class="row wrap"><a class="strong" href="#/in/${u.id}">${u.name}</a><span class="tiny muted">${C.degreeLabel(u.id)}</span>${u.openToWork ? html`<span class="badge green">Open to Work</span>` : ''}</div>
            <div class="small clamp2">${u.headline}</div><div class="tiny muted">${u.location} · ${F.plural(yearsOf(u), 'year')} experience</div>
            <div class="row wrap dp-skl">${sk.slice(0, 5).map(s => html`<span class="badge ${want && want.split(',').some(w => w.trim() && s.toLowerCase().includes(w.trim())) ? 'blue' : ''}">${s}</span>`)}</div></div>
            <div class="stack s8 dp-ract">${target ? (inProj(u, target) ? html`<span class="badge green">${icon('check', 12)}In Project</span>` : html`<button class="btn sm tinted" data-act="d.r.addto" data-id="${u.id}" data-v="${target.id}">Add to Project</button>`)
              : html`<button class="btn sm tinted" data-act="d.r.addmenu" data-id="${u.id}">Add to Project</button>`}<button class="btn sm" data-act="d.r.inmail" data-id="${u.id}" data-v="${target?.id || ''}">InMail</button></div></li>`; })}</ul>${sorted.length > 30 ? html`<p class="pad tiny muted">Showing 30 of ${sorted.length}. Narrow your search to see more.</p>` : ''}`
        : C.ui.empty('search', 'No candidates match', 'Loosen a filter or simplify your keywords.', html`<a class="btn" href="#/recruiter/search${q.project ? '?project=' + q.project : ''}">Clear Filters</a>`)}
      </section>
      <aside class="card dp-ss"><div class="hd"><h2 class="dp-h2">Saved searches</h2></div>
        ${ss.length ? html`<ul class="list">${ss.map(s => html`<li><div class="grow stack s4"><a class="strong small" href="${ssHref(s)}" data-act="d.r.runss" data-id="${s.id}">${s.name}</a><div class="tiny muted mono ellipsis">${s.q}</div>${s.newCount ? html`<span class="badge blue" style="align-self:flex-start">${s.newCount} new</span>` : ''}</div>
          ${sw('d.r.ssalert', s.alert, 'Alerts for ' + s.name, `data-id="${s.id}"`)}<button class="iconbtn" data-act="d.r.ssdel" data-id="${s.id}" aria-label="Delete ${s.name}">${icon('trash', 16)}</button></li>`)}</ul>` : html`<p class="pad small muted">Save a search to get alerts when new candidates match.</p>`}
        <p class="pad tiny muted">Switch on alerts to hear about new matches daily.</p></aside>
    </div>`;
  return layout('recruiter', '#/recruiter/search', body);
} });
const rFilterGrid = (q, idp='') => html`<div class="dp-fgrid">
        <div class="field"><label for="${idp}ft">Job title</label><input id="${idp}ft" class="input" name="title" value="${q.title || ''}" placeholder="Any title"></div>
        <div class="field"><label for="${idp}fs">Skills</label><input id="${idp}fs" class="input" name="skills" value="${q.skills || ''}" placeholder="SQL, Figma"></div>
        <div class="field"><label for="${idp}fl">Location</label><select id="${idp}fl" class="select" name="loc" data-change="d.r.searchc"><option value="">Anywhere</option>${CITIES.map(c => opt(c, c, q.loc))}</select></div>
        <div class="field"><label for="${idp}fy">Years of experience</label><select id="${idp}fy" class="select" name="yMin" data-change="d.r.searchc">${[['','Any'],['2','2+ years'],['5','5+ years'],['8','8+ years'],['10','10+ years']].map(([v, l]) => opt(v, l, q.yMin || ''))}</select></div>
        <div class="field"><label for="${idp}fc">Current company</label><select id="${idp}fc" class="select" name="company" data-change="d.r.searchc"><option value="">Any company</option>${C.col('companies').map(c => opt(c.id, c.name, q.company))}</select></div>
        <label class="row dp-check"><input type="checkbox" class="check" name="otw" value="1" data-change="d.r.searchc" ${q.otw ? raw('checked') : ''}><span class="small">Open to Work only</span></label>
      </div>`;
const searchFromForm = form => { const fd = new FormData(form); const o = {}; ['q','title','skills','loc','yMin','company','project','spot'].forEach(k => o[k] = (fd.get(k) || '').trim()); o.otw = fd.get('otw') ? '1' : ''; return o; };
C.act('d.r.search', form => { const sc = form.closest('.scrim'); C.setQuery(searchFromForm(form)); if (sc) sc.querySelector('[data-close]').click(); });
C.act('d.r.searchc', el => { if (el.closest('.scrim')) return; C.setQuery(searchFromForm(el.form)); });
C.act('d.r.allf', () => { const q = C.current.query;
  C.dialog({ title:'Filters', drawer:true, body: html`<form id="drform" class="stack s16 dp-drawerf" data-submit="d.r.search"><input type="hidden" name="q" value="${q.q || ''}"><input type="hidden" name="project" value="${q.project || ''}"><input type="hidden" name="spot" value="${q.spot || ''}">${rFilterGrid(q, 'd')}</form>`,
    foot: html`<button class="btn" data-act="d.r.clearf">Clear Filters</button><button class="btn prominent" form="drform">Show Results</button>` }); });
C.act('d.r.clearf', el => { el.closest('.scrim')?.querySelector('[data-close]')?.click(); const q = C.current.query; C.setQuery({ title:'', skills:'', loc:'', yMin:'', company:'', otw:'' }); });
C.act('d.r.spot', el => C.setQuery({ spot: el.dataset.v }));
C.act('d.r.sort', el => C.setQuery({ sort: el.dataset.v === 'years' ? 'years' : '' }));
C.act('d.r.runss', el => { const s = C.get('rSavedSearches', el.dataset.id); s.newCount = 0; C.save(); C.go(ssHref(s)); });
C.act('d.r.ssalert', el => { const s = C.get('rSavedSearches', el.dataset.id); s.alert = el.checked; C.save(); C.toast(s.alert ? 'Alerts on for ' + s.name : 'Alerts off for ' + s.name); });
C.act('d.r.ssdel', el => { const s = C.remove('rSavedSearches', el.dataset.id); rr(); C.toast('Deleted saved search', () => { C.col('rSavedSearches').push(s); C.save(); }); });
C.act('d.r.savesearch', () => {
  const q = C.current.query;
  C.dialog({ title:'Save search', size:'narrow', body: html`<form id="ssform" class="stack s16" data-submit="d.r.savess"><div class="field"><label for="ssn">Name</label><input id="ssn" class="input" name="name" required autofocus value="${q.title || q.q || 'My search'}"></div>
    <div class="card dp-inset"><ul class="list"><li><span class="grow small">Get alerts for new matches</span><input type="checkbox" class="switch" role="switch" name="alert" checked aria-label="Get alerts for new matches"></li></ul></div></form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="ssform">Save Search</button>` });
});
C.act('d.r.savess', (form, e, d) => {
  const q = Object.assign({}, C.current.query); const f = {}; ['title','skills','loc','yMin','company','otw','spot'].forEach(k => { if (q[k]) f[k] = q[k]; });
  C.insert('rSavedSearches', { name: d.name.trim(), q: q.q || '', f, alert: !!d.alert, newCount: 0 }); C.audit('recruiter.search.save', 'Saved the search ' + d.name.trim());
  form.closest('.scrim').querySelector('[data-close]').click(); C.toast('Search saved'); C.rerender();
});
const addToProject = (uid, pid, source='Recruiter Search') => {
  const p = proj(pid); if (p.candidates.some(c => c.user === uid)) { C.toast(C.user(uid).name + ' is already in ' + p.name); return null; }
  const c = { id: C.uid('ca'), user: uid, stage: p.stages[0].id, rating: 0, tags: [], notes: [], source, addedAt: Date.now(), history:[{ stage: p.stages[0].id, at: Date.now() }], activity: [] };
  p.candidates.push(c); C.save(); C.audit('recruiter.candidate.add', `Added ${C.user(uid).name} to ${p.name}`); return c;
};
C.act('d.r.addto', el => { const c = addToProject(el.dataset.id, el.dataset.v); if (!c) return; const p = proj(el.dataset.v); rr(); C.toast('Added ' + C.user(c.user).name + ' to ' + p.name, () => { p.candidates = p.candidates.filter(x => x.id !== c.id); C.save(); }); });
C.act('d.r.addmenu', el => C.menu(el, [{ header:'Add to project' }].concat(C.col('rProjects').map(p => ({ label: p.name, icon:'kanban', onClick: () => { const c = addToProject(el.dataset.id, p.id); if (c) C.toast('Added ' + C.user(c.user).name + ' to ' + p.name, () => { p.candidates = p.candidates.filter(x => x.id !== c.id); C.save(); }); } })))));

/* ---------- R3 Hiring Assistant ---------- */
let asst = { running:false, step:0, timer:null };
const ASTEPS = ['Reading your brief','Searching member profiles','Checking skills, experience and location','Ranking and writing qualification summaries'];
const allSkills = () => [...new Set(C.col('users').flatMap(skillsOf))];
const trimWords = (s, n) => { s = s.trim(); if (s.length <= n) return s; const cut = s.slice(0, n); return cut.slice(0, cut.lastIndexOf(' ') > 20 ? cut.lastIndexOf(' ') : n).trim(); };
const parseBrief = (text, job) => {
  const t = (text || '').toLowerCase();
  const skills = [...new Set([...(job?.skills || []).slice(0, 3), ...allSkills().filter(s => new RegExp('(^|[^a-z])' + s.toLowerCase().replace(/[.+]/g, '\\$&') + '([^a-z]|$)').test(t))])].slice(0, 6);
  const ym = t.match(/(\d+)\s*\+?\s*(?:years|yrs)/); const years = ym ? +ym[1] : (job ? parseInt(job.quals?.[0]) || 3 : 3);
  const loc = CITIES.find(c => t.includes(c.toLowerCase())) || (job ? city(job.location) : '');
  const raw0 = (text || '').replace(/^(we need|we are hiring|hiring|looking for|find me)\s+(an?\s+)?/i, '').split(/[\n.,]|\s+(?:in|with|at|for|who)\s+/i)[0];
  const title = job?.title || trimWords(raw0, 60) || 'Candidate';
  return { title, skills, years, loc, remote: /remote/.test(t) };
};
const FAMILIES = [['design', /design|\bux\b|researcher/], ['marketing', /marketing|growth/], ['data', /data|analyst|scientist|machine learning/], ['engineering', /engineer|developer|devops|backend|frontend|\bcto\b|technology/], ['sales', /sales|account exec/], ['people', /talent|\bhr\b|recruit|people/], ['customer', /customer success|support/], ['product', /product|\bpm\b|program/]];
const familyOf = s => (FAMILIES.find(([, re]) => re.test(String(s).toLowerCase())) || [null])[0];
const SENIOR_WORDS = /^(senior|staff|lead|principal|associate|junior|head|group|manager|director|the|and)$/;
const titleScore = (u, title) => {
  const fb = familyOf(title), fu = familyOf(u.title);
  const words = title.toLowerCase().split(/\W+/).filter(w => w.length > 2 && !SENIOR_WORDS.test(w));
  const overlap = words.length ? words.filter(w => u.title.toLowerCase().includes(w)).length / words.length : 0;
  return fb && fb === fu ? 0.6 + 0.4 * overlap : overlap * 0.5;
};
const qualify = (u, cr) => {
  const sk = skillsOf(u).map(s => s.toLowerCase()); const matched = [], missing = [];
  const hit = cr.skills.filter(s => sk.includes(s.toLowerCase()));
  cr.skills.forEach(s => sk.includes(s.toLowerCase()) ? matched.push('Has ' + s) : missing.push(s + ' not on profile'));
  const ts = titleScore(u, cr.title);
  if (ts >= 0.6) matched.push('Works in a similar role: ' + u.title); else missing.push(`Current role is ${u.title}, a different function`);
  const y = yearsOf(u); (y >= cr.years ? matched : missing).push(`${F.plural(y, 'year')} of experience (brief asks for ${cr.years}+)`);
  if (cr.loc) { const inLoc = u.location.startsWith(cr.loc); (inLoc ? matched : missing).push(inLoc ? 'Based in ' + cr.loc : `Based in ${city(u.location)}, not ${cr.loc}${cr.remote ? ' (remote is fine)' : ''}`); }
  if (u.openToWork) matched.push('Open to Work');
  const raw0 = (cr.skills.length ? hit.length / cr.skills.length : 1) * 35 + ts * 30 + Math.min(1, y / Math.max(1, cr.years)) * 20 + (cr.loc ? (u.location.startsWith(cr.loc) ? 10 : cr.remote ? 5 : 0) : 10) + (u.openToWork ? 5 : 0);
  // a different job function caps the match: skills alone should not rank a marketer first for a PM brief
  const score = Math.round(Math.min(100, ts >= 0.6 ? raw0 : raw0 * 0.65));
  return { score, matched, missing, ts: Math.round(ts * 100) / 100 };
};
const draftFor = (u, cr, tone=0) => {
  const q = qualify(u, cr); const sk = skillsOf(u).filter(s => cr.skills.map(x => x.toLowerCase()).includes(s.toLowerCase()));
  const opener = ['Hi ' + first(u) + ',', 'Hello ' + first(u) + ',', first(u) + ','][tone % 3];
  const mid = [`I am hiring a ${cr.title}${cr.loc ? ' in ' + cr.loc : ''} at ${compName(C.me().company)}. Your ${F.plural(yearsOf(u), 'year')} of experience${sk.length ? ' and your work with ' + sk.slice(0, 2).join(' and ') : ''} at ${compName(u.company)} stood out.`,
    `Your background as ${u.title} at ${compName(u.company)} maps closely to a ${cr.title} role on my team${sk.length ? ', especially ' + sk[0] : ''}.`,
    `Quick note: we have a ${cr.title} opening${cr.loc ? ' in ' + cr.loc : ''} and your profile is a strong fit.`][tone % 3];
  const close = ['Would you be open to a 20-minute conversation this week?', 'Could we find 20 minutes to talk about what you want next?', 'Open to a short call?'][tone % 3];
  return `${opener}\n\n${mid}${q.missing.length && tone % 3 !== 2 ? ' I would also love to hear how you think about ' + (cr.skills.find(s => !skillsOf(u).includes(s)) || 'the problems we work on') + '.' : ''}\n\n${close}\n\n${C.me().name}`;
};
const runAssistant = (brief, jobId, pid) => {
  const job = C.get('jobs', jobId); const cr = parseBrief(brief, job);
  asst = { running:true, step:0, brief, jobId, pid, cr };
  const tick = () => {
    if (asst.step < ASTEPS.length - 1) { asst.step++; if (onRoute('/recruiter/assistant')) rr(); asst.timer = setTimeout(tick, 650); return; }
    const results = C.where('users', u => u.id !== C.db.meta.meId).map(u => ({ user: u.id, ...qualify(u, cr) })).sort((a, b) => b.score - a.score).slice(0, 8).map(r => ({ ...r, status:'pending' }));
    const run = C.insert('rAssist', { brief, job: jobId || null, project: pid || null, criteria: cr, results });
    C.audit('recruiter.assistant', `Ran Hiring Assistant for ${cr.title} and got ${F.plural(results.length, 'candidate')}`);
    asst = { running:false, step:0 }; if (onRoute('/recruiter/assistant')) { C.setQuery({ run: run.id, f:'' }); C.announce('Shortlist ready with ' + results.length + ' candidates'); }
  };
  asst.timer = setTimeout(tick, 650); C.rerender(); C.announce('Hiring Assistant is working');
};
C.route('/recruiter/assistant', { title:'Hiring Assistant', render: (_, q) => {
  const runs = C.col('rAssist'); const run = (q.run && C.get('rAssist', q.run)) || runs[0];
  const f = q.f || 'all'; const ps = C.col('rProjects');
  const def = 'Senior Product Manager in Bengaluru with 5+ years of experience. Must have Product Strategy, SQL and Stakeholder Management. Payments experience is a plus.';
  const list = run ? run.results.filter(r => f === 'all' || r.status === f) : [];
  const label = (s, ts) => s >= 75 && ts > 0 ? 'Strong match' : s >= 55 ? 'Good match' : 'Partial match';
  const body = html`${head('Recruiter', html`Hiring Assistant <span class="badge purple dp-ai">AI</span>`, '', 'Describe the role. The assistant sources members, checks them against your brief and explains every match.')}
    <form class="card pad stack s16" data-submit="d.r.runasst">
      <div class="dp-fgrid two">
        <div class="field"><label for="aj">Start from a job</label><select id="aj" class="select" name="job" data-change="d.r.asjob"><option value="">No job, use my brief</option>${C.col('jobs').slice(0, 20).map(j => opt(j.id, j.title + ' · ' + compName(j.company), run && !asst.running ? '' : ''))}</select></div>
        <div class="field"><label for="ap">Add approved candidates to</label><select id="ap" class="select" name="project"><option value="">Do not add to a project</option>${ps.map(p => opt(p.id, p.name, run?.project || ps[0]?.id))}</select></div>
      </div>
      <div class="field"><label for="ab">Role brief</label><textarea id="ab" class="textarea" name="brief" rows="3" required>${asst.brief || run?.brief || def}</textarea><span class="hint">Mention the title, must-have skills, years of experience and location.</span></div>
      <div class="row"><button class="btn prominent" ${asst.running ? raw('disabled') : ''}>${icon('sparkle', 16)}${asst.running ? 'Working' : 'Find Candidates'}</button></div>
    </form>
    ${asst.running ? html`<div class="card pad" aria-live="polite"><h2 class="dp-h2" style="margin-bottom:12px">Building your shortlist</h2><ol class="dp-steps">${ASTEPS.map((s, i) => html`<li class="${i < asst.step ? 'done' : i === asst.step ? 'cur' : ''}"><span class="dp-stepic">${i < asst.step ? icon('check', 14) : i === asst.step ? raw('<span class="dp-spin" aria-hidden="true"></span>') : ''}</span><span class="small">${s}${i === 1 ? ' (' + (C.col('users').length - 1) + ')' : ''}</span><span class="sr">${i < asst.step ? 'done' : i === asst.step ? 'in progress' : 'waiting'}</span></li>`)}</ol></div>` : ''}
    ${run && !asst.running ? html`<section class="stack s16">
      <div class="card pad stack s8"><div class="row between wrap"><h2 class="dp-h2">Shortlist for ${run.criteria.title}</h2><span class="tiny muted">${F.datetime(run.createdAt)}</span></div>
        <div class="row wrap">${run.criteria.skills.map(s => html`<span class="badge blue">${s}</span>`)}<span class="badge">${run.criteria.years}+ years</span>${run.criteria.loc ? html`<span class="badge">${icon('mappin', 12)}${run.criteria.loc}</span>` : ''}</div>
        <p class="tiny muted">Qualification summaries are generated by AI from profile data. Review each one before you reach out.</p></div>
      <div class="row between wrap">${C.ui.seg([['all','All', run.results.length], ['pending','To Review', run.results.filter(r => r.status === 'pending').length], ['approved','Approved', run.results.filter(r => r.status === 'approved').length], ['rejected','Rejected', run.results.filter(r => r.status === 'rejected').length]], f, 'd.r.asf')}</div>
      ${list.length ? html`<div class="dp-shortlist">${list.map(r => { const u = C.user(r.user); return html`<article class="card pad stack s16 dp-sl ${r.status}">
        <div class="row top">${C.avatar(u, 48)}<div class="grow stack s4"><div class="row wrap"><a class="strong" href="#/in/${u.id}">${u.name}</a>${r.status !== 'pending' ? pill(r.status) : ''}</div><div class="small clamp2">${u.headline}</div><div class="tiny muted">${u.location}</div></div>
          <div class="dp-score" aria-label="${label(r.score, r.ts)}, ${r.score} out of 100"><span class="num">${r.score}</span><span class="tiny muted">${label(r.score, r.ts)}</span></div></div>
        <div class="dp-qual"><div><h3 class="tiny strong muted">Matches</h3><ul>${r.matched.map(m => html`<li class="small"><span class="dp-ok">${icon('check', 14)}</span>${m}</li>`)}</ul></div>
          ${r.missing.length ? html`<div><h3 class="tiny strong muted">Gaps</h3><ul>${r.missing.map(m => html`<li class="small"><span class="dp-no">${icon('x', 14)}</span>${m}</li>`)}</ul></div>` : ''}</div>
        <div class="row wrap">${r.status === 'pending' ? html`<button class="btn sm tinted" data-act="d.r.asdec" data-id="${run.id}" data-v="${u.id}" data-k="approved">${icon('check', 14)}Approve</button><button class="btn sm" data-act="d.r.asdec" data-id="${run.id}" data-v="${u.id}" data-k="rejected">Reject</button>`
          : html`<button class="btn sm" data-act="d.r.asdec" data-id="${run.id}" data-v="${u.id}" data-k="pending">Undo Decision</button>`}<button class="btn sm" data-act="d.r.draft" data-id="${run.id}" data-v="${u.id}">${icon('sparkle', 14)}Draft Outreach</button></div>
      </article>`; })}</div>` : html`<div class="card">${C.ui.empty('users', 'Nothing here', 'No candidates in this view.', html`<button class="btn" data-act="d.r.asf" data-v="all">Show All</button>`)}</div>`}
      ${runs.length > 1 ? html`<div class="card"><div class="hd"><h2 class="dp-h2">Earlier runs</h2></div><ul class="list">${runs.slice(0, 6).map(x => html`<li class="${x.id === run.id ? 'dp-cur' : ''}"><div class="grow small"><a href="#/recruiter/assistant?run=${x.id}">${x.criteria.title}</a><div class="tiny muted">${F.datetime(x.createdAt)} · ${x.results.filter(r => r.status === 'approved').length} approved</div></div></li>`)}</ul></div>` : ''}
    </section>` : ''}
    ${!run && !asst.running ? html`<div class="card">${C.ui.empty('sparkle', 'No shortlists yet', 'Write a brief and select Find Candidates.')}</div>` : ''}`;
  return layout('recruiter', '#/recruiter/assistant', body);
} });
C.act('d.r.asjob', el => { const j = C.get('jobs', el.value); if (!j) return; C.qs('#ab').value = `${j.title} in ${city(j.location)} with ${parseInt(j.quals[0]) || 3}+ years of experience. Must have ${j.skills.slice(0, 3).join(', ')}.`; });
C.act('d.r.runasst', (form, e, d) => { if (asst.running) return; runAssistant(d.brief, d.job, d.project); });
C.act('d.r.asf', el => C.setQuery({ f: el.dataset.v === 'all' ? '' : el.dataset.v }));
C.act('d.r.asdec', el => {
  const run = C.get('rAssist', el.dataset.id); const r = run.results.find(x => x.user === el.dataset.v); const prev = r.status; r.status = el.dataset.k; C.save();
  const u = C.user(r.user); let msg = r.status === 'approved' ? 'Approved ' + u.name : r.status === 'rejected' ? 'Rejected ' + u.name : 'Moved ' + u.name + ' back to review';
  if (r.status === 'approved' && run.project && proj(run.project)) { const c = addToProject(r.user, run.project, 'Hiring Assistant'); if (c) msg += ' and added to ' + proj(run.project).name; }
  rr(); C.toast(msg);
});
C.act('d.r.draft', el => {
  const run = C.get('rAssist', el.dataset.id), u = C.user(el.dataset.v); let tone = 0;
  C.dialog({ title:'Outreach draft', body: html`<div class="stack s16"><div class="row"><span class="badge purple">${icon('sparkle', 12)}AI draft</span><span class="tiny muted">Written from ${first(u)}'s profile and your brief. Edit before sending.</span></div>
    <div class="field"><label for="drs">Subject</label><input id="drs" class="input" value="${run.criteria.title} at ${compName(C.me().company)}"></div>
    <div class="field"><label for="drb">Message</label><textarea id="drb" class="textarea" rows="9">${draftFor(u, run.criteria, 0)}</textarea></div></div>`,
    foot: html`<button class="btn" data-dr="regen">${icon('refresh', 16)}Regenerate</button><button class="btn" data-close>Cancel</button><button class="btn prominent" data-dr="send">Review and Send</button>`,
    onMount: (root, close) => root.addEventListener('click', e => { const b = e.target.closest('[data-dr]'); if (!b) return;
      if (b.dataset.dr === 'regen') { tone++; C.qs('#drb', root).value = draftFor(u, run.criteria, tone); C.announce('New draft'); }
      if (b.dataset.dr === 'send') { const s = C.qs('#drs', root).value, t = C.qs('#drb', root).value; close(); composeInmail(u.id, run.project, { subject: s, body: t }); } }) });
});

/* ---------- R4 InMail: sequences, templates, sent ---------- */
C.route('/recruiter/inbox', { title:'Recruiter InMail', render: (_, q) => {
  const tab = ['sequences','templates','sent'].includes(q.tab) ? q.tab : 'sequences';
  const inm = C.col('rInmails'); const n = s => inm.filter(i => i.status === s).length;
  let content;
  if (tab === 'sequences') {
    const seqs = C.col('rSequences');
    content = seqs.length ? html`<div class="stack s16">${seqs.map(s => { const rec = inm.filter(i => i.seq === s.id); const acc = rec.filter(i => i.status === 'accepted').length; const p = proj(s.project);
      return html`<article class="card"><div class="pad stack s16"><div class="row between top wrap"><div class="stack s4"><h2 class="dp-h2">${s.name}</h2><div class="small muted">${p ? p.name : 'No project'} · ${F.plural(rec.length, 'recipient')}</div></div>
          <div class="row">${pill(s.active ? 'active' : 'paused')}<button class="btn sm" data-act="d.r.seqtoggle" data-id="${s.id}">${s.active ? 'Pause Sequence' : 'Resume Sequence'}</button></div></div>
        <ol class="dp-seqsteps">${s.steps.map((st, i) => html`<li><span class="dp-day num">Day ${st.day}</span><span class="small">${C.get('rTemplates', st.template)?.name || 'Deleted template'}</span>${i < s.steps.length - 1 ? html`<span class="muted">${icon('arrowR', 14)}</span>` : ''}</li>`)}</ol>
        <div class="dp-mini-stats">${[['Sent', rec.length], ['Accepted', acc], ['Declined', rec.filter(i => i.status === 'declined').length], ['Awaiting', rec.filter(i => i.status === 'sent').length], ['Acceptance', F.pct(pct(acc, rec.length))]].map(([l, v]) => html`<div><div class="tiny muted">${l}</div><div class="strong num">${v}</div></div>`)}</div></div></article>`; })}</div>`
      : html`<div class="card">${C.ui.empty('mail', 'No sequences yet', 'Sequences send a series of InMails and stop when a candidate replies.')}</div>`;
  } else if (tab === 'templates') {
    const ts = C.col('rTemplates'); const t = C.get('rTemplates', q.t) || ts[0]; const sample = C.user('u3');
    content = html`<div class="dp-split"><div class="card"><ul class="list">${ts.map(x => html`<li class="${t && x.id === t.id ? 'dp-cur' : ''}"><a class="grow dp-rowlink" href="#/recruiter/inbox?tab=templates&t=${x.id}" ${t && x.id === t.id ? raw('aria-current="true"') : ''}><span class="strong small">${x.name}</span><span class="tiny muted ellipsis" style="display:block">${x.subject}</span></a></li>`)}</ul>
        <div class="ft"><button class="btn sm" data-act="d.r.tplnew">${icon('plus', 14)}New Template</button></div></div>
      ${t ? html`<form class="card pad stack s16" data-submit="d.r.tplsave" data-id="${t.id}">
        <div class="field"><label for="tn">Template name</label><input id="tn" class="input" name="name" value="${t.name}" required></div>
        <div class="field"><label for="tsub">Subject</label><input id="tsub" class="input" name="subject" value="${t.subject}" required data-input="d.r.tplprev"></div>
        <div class="field"><label for="tbody">Message</label><textarea id="tbody" class="textarea" name="body" rows="8" required data-input="d.r.tplprev">${t.body}</textarea>
          <div class="row wrap" role="group" aria-label="Insert variable"><span class="tiny muted">Insert:</span>${VARS.map(v => html`<button type="button" class="btn sm" data-act="d.r.var" data-v="${v}">${v}</button>`)}</div></div>
        <div class="dp-preview"><div class="tiny strong muted">Preview for ${sample.name}</div><div class="strong small" id="tpvs">${fillVars(t.subject, sample, proj('rp1'))}</div><div class="small dp-pre" id="tpvb">${fillVars(t.body, sample, proj('rp1'))}</div></div>
        <div class="row between wrap"><button type="button" class="btn danger" data-act="d.r.tpldel" data-id="${t.id}">Delete Template</button><div class="row"><button type="button" class="btn" data-act="d.r.tpldup" data-id="${t.id}">Duplicate</button><button class="btn prominent">Save Template</button></div></div>
      </form>` : html`<div class="card">${C.ui.empty('doc', 'No templates', 'Create a template to reuse your best outreach.')}</div>`}</div>`;
  } else {
    const rows = inm.slice().sort((a, b) => b.sentAt - a.sentAt);
    content = html`<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Candidate</th><th scope="col">Subject</th><th scope="col">Project</th><th scope="col">Sent</th><th scope="col">Status</th><th scope="col"><span class="sr">Actions</span></th></tr></thead>
      <tbody>${rows.map(i => { const u = C.user(i.user); return html`<tr><td><div class="row">${C.avatar(u, 28, { ring:false })}<a href="#/in/${u.id}">${u.name}</a></div></td><td class="dp-td-wide">${i.subject}${i.seq ? html`<div class="tiny muted">${C.get('rSequences', i.seq)?.name || ''}</div>` : ''}</td><td>${proj(i.project)?.name || html`<span class="muted">None</span>`}</td><td class="num">${F.date(i.sentAt)}</td><td>${pill(i.status === 'sent' ? 'pending' : i.status)}</td>
        <td>${i.status === 'sent' ? html`<button class="btn sm" data-act="d.r.resp" data-id="${i.id}">Record Reply</button>` : ''}</td></tr>`; })}</tbody></table></div></div>`;
  }
  const body = html`${head('Recruiter', 'InMail', html`${tab === 'sequences' ? html`<button class="btn prominent" data-act="d.r.seqnew">${icon('plus', 16)}Create Sequence</button>` : ''}`)}
    <div class="stats dp-stats">${C.ui.stat('Sent', F.num(inm.length))}${C.ui.stat('Accepted', F.num(n('accepted')))}${C.ui.stat('Declined', F.num(n('declined')))}${C.ui.stat('Acceptance rate', F.pct(pct(n('accepted'), inm.length)))}${C.ui.stat('Credits left', F.num(C.db.meta.inmailCredits || 0))}</div>
    <div class="dp-tabrow">${C.ui.segLinks([['#/recruiter/inbox?tab=sequences','Sequences'],['#/recruiter/inbox?tab=templates','Templates'],['#/recruiter/inbox?tab=sent','Sent', inm.length]], '#/recruiter/inbox?tab=' + tab)}</div>
    ${content}`;
  return layout('recruiter', '#/recruiter/inbox', body);
} });
C.act('d.r.tplprev', el => { const f = el.form; const s = C.user('u3'); C.qs('#tpvs').textContent = fillVars(f.subject.value, s, proj('rp1')); C.qs('#tpvb').textContent = fillVars(f.body.value, s, proj('rp1')); });
C.act('d.r.var', el => { const ta = C.qs('#tbody'); const a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? a; ta.value = ta.value.slice(0, a) + el.dataset.v + ta.value.slice(b); ta.focus(); ta.setSelectionRange(a + el.dataset.v.length, a + el.dataset.v.length); ta.dispatchEvent(new Event('input', { bubbles:true })); });
C.act('d.r.tplsave', (f, e, d) => { const t = C.get('rTemplates', f.dataset.id); C.update('rTemplates', t.id, { name: d.name.trim(), subject: d.subject, body: d.body }); C.audit('recruiter.template.update', 'Updated the InMail template ' + d.name.trim()); C.toast('Template saved'); rr(); });
C.act('d.r.tplnew', () => { const t = C.insert('rTemplates', { name:'Untitled Template', subject:'{jobTitle} at {company}', body:'Hi {firstName},\n\n\n\n{senderName}' }); C.audit('recruiter.template.create', 'Created an InMail template'); C.go('#/recruiter/inbox?tab=templates&t=' + t.id); });
C.act('d.r.tpldup', el => { const s = C.get('rTemplates', el.dataset.id); const t = C.insert('rTemplates', { name: s.name + ' Copy', subject: s.subject, body: s.body }); C.go('#/recruiter/inbox?tab=templates&t=' + t.id); C.toast('Template duplicated'); });
C.act('d.r.tpldel', el => { const t = C.remove('rTemplates', el.dataset.id); C.audit('recruiter.template.delete', 'Deleted the InMail template ' + t.name); C.go('#/recruiter/inbox?tab=templates'); C.toast('Template deleted', () => { C.col('rTemplates').push(t); C.save(); }); });
C.act('d.r.resp', el => { const i = C.get('rInmails', el.dataset.id); C.menu(el, [{ header:'Record reply' }, { label:'Accepted', icon:'check', onClick: () => setResp(i, 'accepted') }, { label:'Declined', icon:'x', onClick: () => setResp(i, 'declined') }]); });
const setResp = (i, s) => { i.status = s; i.respondedAt = Date.now(); C.save(); C.audit('recruiter.inmail.reply', `Recorded that ${C.user(i.user).name} ${s} the InMail "${i.subject}"`); rr(); C.toast('Marked as ' + s, () => { i.status = 'sent'; i.respondedAt = null; C.save(); }); };
C.act('d.r.seqtoggle', el => { const s = C.get('rSequences', el.dataset.id); s.active = !s.active; C.save(); C.audit('recruiter.sequence.update', `${s.active ? 'Resumed' : 'Paused'} the sequence ${s.name}`); rr(); C.toast(s.active ? 'Sequence resumed' : 'Sequence paused'); });
C.act('d.r.seqnew', () => {
  const ps = C.col('rProjects'), ts = C.col('rTemplates');
  const stepRow = (i, tpl, day) => html`<li class="row dp-steprow"><label class="sr" for="sqt${i}">Step ${i + 1} template</label><select id="sqt${i}" class="select" name="tpl${i}">${ts.map(t => opt(t.id, t.name, tpl))}</select><label class="sr" for="sqd${i}">Step ${i + 1} day</label><span class="tiny muted">Day</span><input id="sqd${i}" class="input dp-num" type="number" min="0" max="60" name="day${i}" value="${day}"></li>`;
  C.dialog({ title:'Create sequence', body: html`<form id="sqform" class="stack s16" data-submit="d.r.seqcreate">
    <div class="field"><label for="sqn">Sequence name</label><input id="sqn" class="input" name="name" required autofocus placeholder="For example, Data science outreach"></div>
    <div class="field"><label for="sqp">Project</label><select id="sqp" class="select" name="project">${ps.map(p => opt(p.id, p.name + ' (' + p.candidates.filter(c => c.stage === p.stages[0].id).length + ' in ' + p.stages[0].name + ')', ps[0]?.id))}</select></div>
    <div class="field"><span class="lbl">Steps</span><ol class="stack s8 dp-steps-in">${stepRow(0, ts[0]?.id, 0)}${stepRow(1, ts[1]?.id, 4)}${stepRow(2, ts[1]?.id, 9)}</ol><span class="hint">The sequence stops for anyone who replies.</span></div>
    <label class="row"><input type="checkbox" class="check" name="enrol" checked><span class="small">Enrol everyone in the first stage and send step 1 now</span></label></form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="sqform">Create Sequence</button>` });
});
C.act('d.r.seqcreate', (f, e, d) => {
  const steps = [0, 1, 2].map(i => ({ template: d['tpl' + i], day: +d['day' + i] || 0 })).sort((a, b) => a.day - b.day);
  const s = C.insert('rSequences', { name: d.name.trim(), project: d.project, steps, active: true });
  const p = proj(d.project); let n = 0; const t = C.get('rTemplates', steps[0].template);
  if (d.enrol && p) p.candidates.filter(c => c.stage === p.stages[0].id).forEach(c => { const u = C.user(c.user); C.insert('rInmails', { user: u.id, project: p.id, seq: s.id, subject: fillVars(t.subject, u, p), body: fillVars(t.body, u, p), status:'sent', sentAt: Date.now() }); n++; });
  C.audit('recruiter.sequence.create', `Created the sequence ${s.name} and enrolled ${F.plural(n, 'candidate')}`);
  f.closest('.scrim').querySelector('[data-close]').click(); C.toast(`Sequence created. ${F.plural(n, 'InMail')} sent.`); C.rerender();
});

/* ---------- R4 reports ---------- */
C.route('/recruiter/reports', { title:'Recruiter Reports', render: (_, q) => {
  const ps = C.col('rProjects'); const p = proj(q.p) || ps[0];
  if (!p) return layout('recruiter', '#/recruiter/reports', html`${head('Recruiter', 'Reports')}<div class="card">${C.ui.empty('chart', 'No data yet', 'Create a project to see reports.')}</div>`);
  const idx = c => Math.max(...c.history.map(h => p.stages.findIndex(s => s.id === h.stage)), p.stages.findIndex(s => s.id === c.stage));
  const reached = p.stages.map((s, i) => p.candidates.filter(c => idx(c) >= i).length);
  const last = p.stages[p.stages.length - 1].id; const hired = p.candidates.filter(c => c.stage === last);
  const tis = p.stages.map(s => { const ds = []; p.candidates.forEach(c => c.history.forEach((h, k) => { if (h.stage !== s.id) return; const end = c.history[k + 1]?.at || Date.now(); ds.push((end - h.at) / D); })); return [s.name, avg(ds), p.candidates.filter(c => c.stage === s.id).length]; });
  const inm = C.where('rInmails', i => i.project === p.id); const acc = inm.filter(i => i.status === 'accepted').length;
  const srcRows = Object.entries((hired.length ? hired : p.candidates).reduce((m, c) => (m[c.source] = (m[c.source] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]);
  const tth = hired.map(c => (stageAt(c) - c.addedAt) / D);
  const body = html`${head('Recruiter', 'Reports', html`<button class="btn" data-act="d.r.repcsv" data-id="${p.id}">${icon('download', 16)}Export CSV</button>`)}
    <div class="dp-tabrow">${C.ui.segLinks(ps.map(x => ['#/recruiter/reports?p=' + x.id, x.name]), '#/recruiter/reports?p=' + p.id)}</div>
    <div class="stats dp-stats">${C.ui.stat('Candidates', F.num(p.candidates.length))}${C.ui.stat('Hired', F.num(hired.length))}${C.ui.stat('InMail acceptance', F.pct(pct(acc, inm.length)))}${C.ui.stat('Avg days to hire', tth.length ? Math.round(avg(tth)) : 'None yet')}</div>
    <div class="dp-grid2">
      <section class="card pad stack s16"><h2 class="dp-h2">Pipeline funnel</h2>
        <ol class="dp-funnel">${p.stages.map((s, i) => html`<li><div class="row between small"><span>${s.name}</span><span class="num"><span class="strong">${reached[i]}</span>${i ? html` <span class="muted">${F.pct(pct(reached[i], reached[i - 1]))} of previous</span>` : ''}</span></div><div class="bar"><span style="width:${pct(reached[i], reached[0] || 1).toFixed(1)}%"></span></div></li>`)}</ol></section>
      <section class="card stack s8"><div class="hd"><h2 class="dp-h2">Time in stage</h2></div><div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Stage</th><th scope="col" class="n">Avg days</th><th scope="col" class="n">Now in stage</th></tr></thead>
        <tbody>${tis.map(([n, a, k]) => html`<tr><td>${n}</td><td class="n">${a ? a.toFixed(1) : '0.0'}</td><td class="n">${k}</td></tr>`)}</tbody></table></div></section>
      <section class="card pad stack s16"><h2 class="dp-h2">${hired.length ? 'Source of Hire' : 'Source of Candidates'}</h2>${C.ui.barList(srcRows)}${hired.length ? '' : html`<p class="tiny muted">No hires yet, so this shows where all candidates came from.</p>`}</section>
      <section class="card pad stack s16"><h2 class="dp-h2">InMail responses</h2>${C.ui.barList([['Accepted', acc], ['Declined', inm.filter(i => i.status === 'declined').length], ['Awaiting reply', inm.filter(i => i.status === 'sent').length]])}
        <p class="small muted">${F.pct(pct(acc, inm.length))} of ${F.plural(inm.length, 'InMail')} accepted for this project.</p></section>
    </div>`;
  return layout('recruiter', '#/recruiter/reports', body);
} });
C.act('d.r.repcsv', el => { const p = proj(el.dataset.id); download(p.name.replace(/\W+/g, '-') + '-pipeline.csv', csv([['Candidate','Stage','Rating','Source','Added','Days in stage']].concat(p.candidates.map(c => [C.user(c.user).name, stageName(p, c.stage), c.rating, c.source, F.date(c.addedAt), daysIn(c)])))); C.audit('recruiter.export', 'Exported the pipeline report for ' + p.name); C.toast('Report downloaded'); });

C.checkRoutes.push('#/recruiter', '#/recruiter/project/rp1', '#/recruiter/project/rp1?view=list', '#/recruiter/project/rp2', '#/recruiter/project/rp3', '#/recruiter/search', '#/recruiter/search?q=%22product%20manager%22%20OR%20Figma&loc=Bengaluru', '#/recruiter/search?project=rp1&spot=otw', '#/recruiter/search?q=zzzzqqq',
  '#/recruiter/assistant', '#/recruiter/inbox', '#/recruiter/inbox?tab=templates', '#/recruiter/inbox?tab=sent', '#/recruiter/reports', '#/recruiter/reports?p=rp3');

/* ======================================================================
   SALES NAVIGATOR (SN1-SN3)
   ====================================================================== */
const lead = uid => C.get('snLeads', uid);
const acct = cid => C.get('snAccounts', cid);
const ensureAcct = cid => acct(cid) || C.insert('snAccounts', { id: cid, crm:'none', notes:[], roles:{} });
const crmPill = s => pill(s || 'none');
const saveLead = (uid, listId) => {
  let l = lead(uid); const isNew = !l; const u = C.user(uid);
  if (!l) l = C.insert('snLeads', { id: uid, user: uid, savedAt: Date.now(), crm:'none', notes: [], tags: [] });
  let msg = isNew ? 'Saved ' + u.name + ' as a lead' : '';
  if (listId) { const L = C.get('snLeadLists', listId); if (!L.leads.includes(uid)) { L.leads.push(uid); msg = 'Saved ' + u.name + ' to ' + L.name; } else if (!isNew) msg = u.name + ' is already in ' + L.name; }
  C.save();
  if (isNew) {
    C.audit('sales.lead.save', 'Saved ' + u.name + ' as a lead' + (listId ? ' in ' + C.get('snLeadLists', listId).name : ''));
    const ran = fire('lead.saved', { silent:true, lead: l, user: uid, summary: 'Saved lead ' + u.name, values:{ seniority: seniorityOf(u.title), function: functionOf(u.title), industry: C.company(u.company)?.industry, geography: u.location, title: u.title } });
    if (ran.length) msg += '. ' + F.plural(ran.length, 'automation') + ' ran.';
  }
  return { l, isNew, msg };
};
const saveMenu = (el, uid) => {
  const items = [{ header:'Save to lead list' }].concat(C.col('snLeadLists').map(L => ({ label: L.name + (L.leads.includes(uid) ? ' (saved)' : ''), icon: L.leads.includes(uid) ? 'check' : 'list', onClick: () => { const r = saveLead(uid, L.id); rr(); C.toast(r.msg); } })));
  items.push({ sep:true }, { label:'Save Without a List', icon:'bookmark', onClick: () => { const r = saveLead(uid); rr(); C.toast(r.msg || C.user(uid).name + ' is already saved'); } }, { label:'New List', icon:'plus', onClick: () => newListDialog('lead', uid) });
  C.menu(el, items);
};
const acctMenu = (el, cid) => {
  const items = [{ header:'Save to account list' }].concat(C.col('snAccountLists').map(L => ({ label: L.name + (L.accounts.includes(cid) ? ' (saved)' : ''), icon: L.accounts.includes(cid) ? 'check' : 'list', onClick: () => { ensureAcct(cid); if (!L.accounts.includes(cid)) { L.accounts.push(cid); C.save(); C.audit('sales.account.save', `Saved ${compName(cid)} to ${L.name}`); } rr(); C.toast('Saved ' + compName(cid) + ' to ' + L.name); } })));
  items.push({ sep:true }, { label:'New List', icon:'plus', onClick: () => newListDialog('account', cid) });
  C.menu(el, items);
};
const newListDialog = (kind, addId) => C.dialog({ title: kind === 'lead' ? 'New Lead List' : 'New Account List', size:'narrow', body: html`<form id="nlform" class="stack s16" data-submit="d.s.newlist" data-k="${kind}" data-id="${addId || ''}"><div class="field"><label for="nln">List name</label><input id="nln" class="input" name="name" required autofocus maxlength="60"></div></form>`,
  foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="nlform">Create List</button>` });
C.act('d.s.newlist', (f, e, d) => {
  const kind = f.dataset.k, id = f.dataset.id; const name = d.name.trim();
  const L = kind === 'lead' ? C.insert('snLeadLists', { name, leads: [] }) : C.insert('snAccountLists', { name, accounts: [] });
  C.audit('sales.list.create', `Created the ${kind} list ${name}`);
  f.closest('.scrim').querySelector('[data-close]').click();
  if (id) { if (kind === 'lead') { const r = saveLead(id, L.id); C.toast(r.msg); } else { ensureAcct(id); L.accounts.push(id); C.save(); C.toast('Saved ' + compName(id) + ' to ' + name); } } else C.toast('List created');
  C.rerender();
});
C.act('d.s.save', el => saveMenu(el, el.dataset.id));
C.act('d.s.saveacct', el => acctMenu(el, el.dataset.id));

/* ---------- SN1 home ---------- */
const alertIcon = { 'job-change':'briefcase', post:'pen', intent:'zap', hiring:'users', viewed:'eye', funding:'wallet', mention:'globe' };
const alertRef = a => C.company(a.ref) ? { href:'#/sales/account/' + a.ref, name: compName(a.ref), av: C.avatar(C.company(a.ref), 40) } : { href:'#/sales/lead/' + a.ref, name: C.user(a.ref)?.name, av: C.avatar(C.user(a.ref), 40, { ring:false }) };
C.route('/sales', { title:'Sales Navigator', render: (_, q) => {
  const f = q.f || 'all'; const al = C.col('snAlerts').slice().sort((a, b) => b.at - a.at).filter(a => f === 'all' || (f === 'leads' ? !C.company(a.ref) : !!C.company(a.ref)));
  const unread = C.where('snAlerts', a => !a.read).length;
  const intents = C.col('companies').map(c => [c, intentOf(c.id)]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const recs = C.where('users', u => u.id !== C.db.meta.meId && !lead(u.id) && /CXO|Director|Manager/.test(seniorityOf(u.title))).sort((a, b) => C.mutuals(b.id).length - C.mutuals(a.id).length).slice(0, 5);
  const body = html`${head('Sales Navigator', 'Home', html`<a class="btn" href="#/sales/search?type=accounts">${icon('building', 16)}Find Accounts</a><a class="btn prominent" href="#/sales/search?type=leads">${icon('search', 16)}Find Leads</a>`)}
    <div class="stats dp-stats">${C.ui.stat('Saved leads', F.num(C.col('snLeads').length))}${C.ui.stat('Saved accounts', F.num(new Set(C.col('snAccountLists').flatMap(l => l.accounts)).size))}${C.ui.stat('Unread alerts', F.num(unread))}${C.ui.stat('Synced to CRM', F.num(C.where('snLeads', l => l.crm === 'synced').length))}</div>
    <div class="dp-cols">
      <section class="card"><div class="hd row between wrap"><h2 class="dp-h2">Alerts</h2><div class="row">${C.ui.seg([['all','All'],['leads','Leads'],['accounts','Accounts']], f, 'd.s.af')}${unread ? html`<button class="btn sm plain" data-act="d.s.readall">Mark All Read</button>` : ''}</div></div>
        ${al.length ? html`<ul class="list dp-alerts">${al.map(a => { const r = alertRef(a); return html`<li class="${a.read ? '' : 'unread'}"><span class="dp-udot" aria-hidden="true"></span>${r.av}<div class="grow stack s4"><div class="small"><a class="strong" href="${r.href}" data-act="d.s.alertgo" data-id="${a.id}">${r.name}</a> ${a.text}</div><div class="row tiny muted">${icon(alertIcon[a.type] || 'bell', 12)}<span>${F.ago(a.at)} ago</span>${a.read ? '' : html`<span class="strong dp-new">New</span>`}</div></div>
          ${!C.company(a.ref) ? (lead(a.ref) ? html`<span class="badge">${icon('check', 12)}Saved lead</span>` : html`<button class="btn sm tinted" data-act="d.s.save" data-id="${a.ref}" aria-haspopup="menu">Save Lead</button>`) : ''}</li>`; })}</ul>` : C.ui.empty('bell', 'No alerts', 'Save leads and accounts to get alerts.')}</section>
      <aside class="stack s16">
        <div class="card"><div class="hd"><h2 class="dp-h2">Buyer intent</h2><p class="tiny muted">Accounts showing the most interest in your company</p></div><ul class="list">${intents.map(([c, s]) => html`<li>${C.avatar(c, 32)}<div class="grow stack s4"><a class="small strong" href="#/sales/account/${c.id}">${c.name}</a><div class="bar dp-intent"><span style="width:${s}%"></span></div></div><span class="small num strong">${s}</span><span class="badge ${s >= 70 ? 'green' : s >= 45 ? 'orange' : ''}">${intentLabel(s)}</span></li>`)}</ul></div>
        <div class="card"><div class="hd"><h2 class="dp-h2">Recommended leads</h2></div><ul class="list">${recs.map(u => html`<li>${C.avatar(u, 36, { ring:false })}<div class="grow stack s4"><a class="small strong" href="#/sales/lead/${u.id}">${u.name}</a><div class="tiny muted ellipsis">${u.title}, ${compName(u.company)}</div>${C.mutuals(u.id).length ? html`<div class="tiny muted">${F.plural(C.mutuals(u.id).length, 'shared connection')}</div>` : ''}</div><button class="btn sm tinted" data-act="d.s.save" data-id="${u.id}" aria-haspopup="menu">Save Lead</button></li>`)}</ul></div>
      </aside></div>`;
  return layout('sales', '#/sales', body);
} });
C.act('d.s.af', el => C.setQuery({ f: el.dataset.v === 'all' ? '' : el.dataset.v }));
C.act('d.s.readall', () => { C.col('snAlerts').forEach(a => a.read = true); C.save(); rr(); C.toast('All alerts marked as read'); });
C.act('d.s.alertgo', el => { const a = C.get('snAlerts', el.dataset.id); a.read = true; C.save(); C.go(el.getAttribute('href')); });

/* ---------- SN1 search: 34 lead filters, 21 account filters, grouped ---------- */
const multi = v => (v || '').split(',').filter(Boolean);
const hsh = (id, salt, n) => C.hash(id + salt) % n;
const BANDS = { '0-1':[0, 1], '1-2':[1, 3], '3-5':[3, 6], '6-99':[6, 99] };
const BAND_OPTS = [['', 'Any'], ['0-1', 'Less than 1 year'], ['1-2', '1 to 2 years'], ['3-5', '3 to 5 years'], ['6-99', 'More than 5 years']];
const inBand = (v, b) => !b || !BANDS[b] || (v >= BANDS[b][0] && v < BANDS[b][1]);
const yearsAtCo = u => { const s = u.exp?.[0]?.start; return s ? Math.max(0, (Date.now() - s) / (365 * D)) : 1; };
const yearsInPos = u => Math.max(0, yearsAtCo(u) - hsh(u.id, 'pos', 3) * .5);
const COTYPES = ['Public company','Privately held','Non-profit','Partnership'];
const coType = c => COTYPES[hsh(c.id, 'ct', 4)];
const SN_GROUPS = ['Product Leaders India','SaaSBoomi Community','Fintech Forum','Women in Tech India','DevOps India'];
const PLANGS = ['English','Hindi','Tamil','Marathi'];
const plang = u => hsh(u.id, 'pl', 5) < 3 ? 'English' : PLANGS[1 + hsh(u.id, 'pl2', 3)];
const PERSONAS = ['Economic buyer','Technical buyer','Champion','End user'];
const persona = u => { const s = seniorityOf(u.title); return s === 'CXO' || s === 'Director' ? PERSONAS[0] : /Engineering|Data/.test(functionOf(u.title)) ? PERSONAS[1] : s === 'Manager' ? PERSONAS[2] : PERSONAS[3]; };
const followsMyCo = u => hsh(u.id, 'fol', 3) === 0;
const pastCustomer = cid => hsh(cid, 'pc', 4) === 0;
const promoted = u => hsh(u.id, 'pr', 6) === 0;
const interacted = u => C.col('snThreads').some(t => t.user === u.id && t.messages.length) || C.col('conversations').some(c => (c.members || []).includes(u.id));
const REVENUE = ['Less than ₹10 Cr','₹10 Cr to ₹100 Cr','₹100 Cr to ₹1,000 Cr','More than ₹1,000 Cr'];
const revenueOf = c => REVENUE[[0, 1, 1, 2, 3, 3][Math.max(0, HEADCOUNTS.indexOf(c.size))]];
const sizeMid = c => [120, 350, 750, 3000, 7500, 15000][Math.max(0, HEADCOUNTS.indexOf(c.size))];
const TECH = ['AWS','Azure','Google Cloud','Salesforce','SAP','Kubernetes','Snowflake'];
const techOf = c => TECH.filter(t => hsh(c.id, t, 3) === 0);
const growthOf = c => C.hash(c.id + 'g') % 30 - 5;
const deptOf = (c, fn) => Math.round(sizeMid(c) * (0.03 + hsh(c.id, fn, 10) / 100));
const deptGrowth = (c, fn) => hsh(c.id, fn + 'dg', 35) - 8;
const ACTIVITIES = ['Funding round','Leadership change','Senior hires','Expansion'];
const activitiesOf = c => ACTIVITIES.filter(a => hsh(c.id, a, 3) === 0 || C.col('snAlerts').some(x => x.ref === c.id && ((a === 'Funding round' && x.type === 'funding') || (a === 'Senior hires' && x.type === 'hiring'))));
const leadResults = q => {
  const kw = parseBool(q.q); const sen = multi(q.sen), fn = multi(q.fn), hc = multi(q.hc), ind = multi(q.ind), deg = multi(q.deg), per = multi(q.persona), ct = multi(q.ctype);
  const has = (s, t) => !s || String(t || '').toLowerCase().includes(s.toLowerCase());
  return C.where('users', u => u.id !== C.db.meta.meId).filter(u => { const c = C.company(u.company) || {}; const [fnm, ...ln] = u.name.split(' ');
    return kw(hay(u)) && (!sen.length || sen.includes(seniorityOf(u.title))) && (!fn.length || fn.includes(functionOf(u.title))) && (!per.length || per.includes(persona(u)))
      && (!hc.length || hc.includes(c.size)) && (!ind.length || ind.includes(c.industry)) && (!ct.length || ct.includes(coType(c)))
      && (!q.geo || u.location.startsWith(q.geo)) && (!deg.length || deg.includes(C.degreeLabel(u.id))) && (!q.yrs || yearsOf(u) >= +q.yrs) && (!q.school || (u.edu || []).some(e => e.school === q.school))
      && has(q.title, u.title) && (!q.comp || u.company === q.comp) && (!q.pastco || (u.exp || []).slice(1).some(e => e.company === q.pastco))
      && inBand(yearsAtCo(u), q.yrsco) && inBand(yearsInPos(u), q.yrspos) && has(q.fname, fnm) && has(q.lname, ln.join(' ')) && (!q.plang || plang(u) === q.plang) && (!q.group || hsh(u.id, q.group, 3) === 0)
      && (!q.intent || intentOf(u.company) >= 70) && (!q.followers || followsMyCo(u)) && (!q.pastcust || pastCustomer(u.company))
      && (!q.changed || changedJobs(u)) && (!q.promoted || promoted(u)) && (!q.posted || posted30(u)) && (!q.pkw || C.col('posts').some(p => p.author === u.id && p.text.toLowerCase().includes(q.pkw.toLowerCase())))
      && (!q.teamlink || teamLink(u)) && (!q.viewed || C.col('profileViews').some(v => v.viewer === u.id))
      && (!q.inlist || (C.get('snLeadLists', q.inlist)?.leads || []).includes(u.id)) && (!q.acctlist || (C.get('snAccountLists', q.acctlist)?.accounts || []).includes(u.company))
      && (!q.crm || lead(u.id)?.crm === 'synced') && (!q.interacted || interacted(u)) && (!q.unsaved || !lead(u.id)); });
};
const acctResults = q => {
  const kw = parseBool(q.q); const hc = multi(q.hc), ind = multi(q.ind), intent = multi(q.intent), rev = multi(q.revenue), tech = multi(q.tech), act = multi(q.activity);
  const dfn = q.dept || 'Engineering';
  return C.col('companies').filter(c => kw([c.name, c.industry, c.about, (c.specialties || []).join(' '), c.hq].join(' ').toLowerCase()) && (!hc.length || hc.includes(c.size)) && (!ind.length || ind.includes(c.industry))
    && (!rev.length || rev.includes(revenueOf(c))) && (!tech.length || tech.some(t => techOf(c).includes(t))) && (!act.length || act.some(a => activitiesOf(c).includes(a)))
    && (!q.geo || c.hq.startsWith(q.geo)) && (!intent.length || intent.includes(intentLabel(intentOf(c.id)))) && (!q.hiring || C.where('jobs', j => j.company === c.id).length > 0)
    && (!q.growth || growthOf(c) >= +q.growth) && (!q.deptmin || deptOf(c, dfn) >= +q.deptmin) && (!q.dgrowth || deptGrowth(c, dfn) >= +q.dgrowth)
    && (!q.fortune || ['10,001+','5,001-10,000'].includes(c.size)) && (!q.followers || c.followers >= +q.followers)
    && (!q.teamlink || C.where('users', u => u.company === c.id).some(u => C.mutuals(u.id).length)) && (!q.conn || C.where('users', u => u.company === c.id).some(u => C.isConn(C.db.meta.meId, u.id)))
    && (!q.crm || acct(c.id)?.crm === 'synced') && (!q.saved || C.col('snAccountLists').some(l => l.accounts.includes(c.id))) && (!q.acctlist || (C.get('snAccountLists', q.acctlist)?.accounts || []).includes(c.id)));
};
const fid = (idp, n) => `${idp}sn-${n}`;
const fSel = (idp, name, label, opts, cur) => html`<div class="field"><label for="${fid(idp, name)}">${label}</label><select id="${fid(idp, name)}" class="select" name="${name}">${opts.map(o => Array.isArray(o) ? opt(o[0], o[1], cur || '') : opt(o, o, cur || ''))}</select></div>`;
const fText = (idp, name, label, cur, ph='') => html`<div class="field"><label for="${fid(idp, name)}">${label}</label><input id="${fid(idp, name)}" class="input" name="${name}" value="${cur || ''}" placeholder="${ph}"></div>`;
const checks = (name, legend, vals, cur) => { const set = multi(cur); return html`<fieldset class="dp-fs"><legend class="small strong">${legend}</legend>${vals.map(v => html`<label class="row dp-check"><input type="checkbox" class="check" name="${name}" value="${v}" ${set.includes(v) ? raw('checked') : ''}><span class="small">${v}</span></label>`)}</fieldset>`; };
const toggle = (name, label, cur) => html`<label class="row dp-check"><input type="checkbox" class="check" name="${name}" value="1" ${cur ? raw('checked') : ''}><span class="small">${label}</span></label>`;
const LEAD_KEYS = ['changed','promoted','posted','teamlink','viewed','title','sen','fn','persona','yrs','yrspos','comp','pastco','hc','ind','ctype','yrsco','fname','lname','geo','deg','school','plang','group','intent','followers','pastcust','pkw','inlist','acctlist','crm','interacted','unsaved'];
const filterGroups = (type, q, idp) => {
  const cos = C.col('companies'); const inds = [...new Set(cos.map(c => c.industry))].sort(); const coOpts = [['', 'Any company']].concat(cos.map(c => [c.id, c.name]));
  if (type === 'leads') return [
    ['Spotlights', ['changed','promoted','posted','teamlink','viewed'], html`${toggle('changed','Changed jobs in last 90 days', q.changed)}${toggle('promoted','Recently promoted', q.promoted)}${toggle('posted','Posted on Circle in last 30 days', q.posted)}${toggle('viewed','Viewed your profile recently', q.viewed)}`],
    ['Role', ['title','sen','fn','persona','yrs','yrspos'], html`${fText(idp, 'title', 'Current job title', q.title)}${checks('sen', 'Seniority level', SENIORITIES, q.sen)}${checks('fn', 'Function', FUNCTIONS, q.fn)}${checks('persona', 'Persona', PERSONAS, q.persona)}
      ${fSel(idp, 'yrs', 'Years of experience', [['','Any'],['3','3+ years'],['5','5+ years'],['10','10+ years']], q.yrs)}${fSel(idp, 'yrspos', 'Years in current position', BAND_OPTS, q.yrspos)}`],
    ['Company', ['comp','pastco','hc','ind','ctype','yrsco'], html`${fSel(idp, 'comp', 'Current company', coOpts, q.comp)}${fSel(idp, 'pastco', 'Past company', coOpts, q.pastco)}${fSel(idp, 'yrsco', 'Years in current company', BAND_OPTS, q.yrsco)}
      ${checks('hc', 'Company headcount', HEADCOUNTS, q.hc)}${checks('ctype', 'Company type', COTYPES, q.ctype)}${checks('ind', 'Industry', inds, q.ind)}`],
    ['Personal', ['fname','lname','geo','deg','school','plang','group'], html`${fText(idp, 'fname', 'First name', q.fname)}${fText(idp, 'lname', 'Last name', q.lname)}${fSel(idp, 'geo', 'Geography', [['', 'Anywhere']].concat(CITIES), q.geo)}
      ${checks('deg', 'Connection degree', ['1st','2nd','3rd+'], q.deg)}${fSel(idp, 'school', 'School', [['', 'Any school']].concat([...new Set(C.col('users').flatMap(u => (u.edu || []).map(e => e.school)))].sort()), q.school)}
      ${fSel(idp, 'plang', 'Profile language', [['', 'Any language']].concat(PLANGS), q.plang)}${fSel(idp, 'group', 'Groups', [['', 'Any group']].concat(SN_GROUPS), q.group)}`],
    ['Buyer intent', ['intent','followers','pastcust'], html`${toggle('intent','Account has high buyer intent', q.intent)}${toggle('followers','Follows your company', q.followers)}${toggle('pastcust','Works at a past customer', q.pastcust)}`],
    ['Best path in', ['teamlink'], html`${toggle('teamlink','TeamLink connections', q.teamlink)}`],
    ['Recent updates', ['pkw'], fText(idp, 'pkw', 'Posted content keywords', q.pkw, 'For example, payments')],
    ['Workflow', ['inlist','acctlist','crm','interacted','unsaved'], html`${fSel(idp, 'inlist', 'Lead lists', [['', 'Any lead list']].concat(C.col('snLeadLists').map(l => [l.id, l.name])), q.inlist)}${fSel(idp, 'acctlist', 'Account lists', [['', 'Any account list']].concat(C.col('snAccountLists').map(l => [l.id, l.name])), q.acctlist)}
      ${toggle('crm','People in CRM', q.crm)}${toggle('interacted','People you interacted with', q.interacted)}${toggle('unsaved','Exclude saved leads', q.unsaved)}`],
  ];
  return [
    ['Spotlights', ['hiring','activity'], html`${toggle('hiring','Job opportunities on Circle', q.hiring)}${checks('activity', 'Recent activities', ACTIVITIES, q.activity)}`],
    ['Buyer intent', ['intent'], checks('intent', 'Intent level', ['High','Medium','Low'], q.intent)],
    ['Company attributes', ['hc','revenue','ind','fortune','followers','tech'], html`${checks('hc', 'Company headcount', HEADCOUNTS, q.hc)}${checks('revenue', 'Annual revenue', REVENUE, q.revenue)}${checks('ind', 'Industry', inds, q.ind)}
      ${toggle('fortune','Fortune India 500', q.fortune)}${fSel(idp, 'followers', 'Number of followers', [['','Any'],['50000','50K+'],['100000','1L+'],['250000','2.5L+']], q.followers)}${checks('tech', 'Technologies used', TECH, q.tech)}`],
    ['Growth', ['growth','dept','deptmin','dgrowth'], html`${fSel(idp, 'growth', 'Headcount growth', [['','Any'],['0','Growing'],['10','10%+ growth'],['20','20%+ growth']], q.growth)}${fSel(idp, 'dept', 'Department', [['', 'Engineering (default)']].concat(FUNCTIONS.slice(1)), q.dept)}
      ${fSel(idp, 'deptmin', 'Department headcount', [['','Any'],['10','10+'],['50','50+'],['200','200+'],['1000','1,000+']], q.deptmin)}${fSel(idp, 'dgrowth', 'Department headcount growth', [['','Any'],['0','Growing'],['10','10%+ growth'],['20','20%+ growth']], q.dgrowth)}`],
    ['Location', ['geo'], fSel(idp, 'geo', 'Headquarters', [['', 'Anywhere']].concat(CITIES), q.geo)],
    ['Best path in', ['teamlink','conn'], html`${toggle('conn','1st-degree connections work here', q.conn)}${toggle('teamlink','TeamLink connections', q.teamlink)}`],
    ['Workflow', ['saved','acctlist','crm'], html`${toggle('saved','Saved accounts', q.saved)}${fSel(idp, 'acctlist', 'Account lists', [['', 'Any account list']].concat(C.col('snAccountLists').map(l => [l.id, l.name])), q.acctlist)}${toggle('crm','Companies in CRM', q.crm)}`],
  ];
};
const snFilterForm = (type, q, idp, nf) => {
  const ss = C.where('snSearches', s => s.type === type);
  return html`<form id="${idp}snform" class="${idp ? 'stack s16' : 'card pad stack s16 dp-filters'}" data-submit="d.s.search" data-change="d.s.searchc" aria-label="Filters">
    <input type="hidden" name="type" value="${type}">
    <div class="field"><label for="${fid(idp, 'q')}">Keywords</label><div class="row"><input id="${fid(idp, 'q')}" class="input" type="search" name="q" value="${q.q || ''}" placeholder="${type === 'leads' ? 'Name, title or skill' : 'Company or industry'}"><button class="btn icon" aria-label="Search">${icon('search', 16)}</button></div></div>
    ${filterGroups(type, q, idp).map(([t, keys, body], i) => { const n = keys.filter(k => q[k]).length; return html`<details class="dp-det" ${i === 0 || n ? raw('open') : ''}><summary class="small strong">${t}${n ? html` <span class="badge blue num">${n}</span>` : ''}</summary>${body}</details>`; })}
    ${idp ? '' : html`<div class="row between"><span class="tiny muted">${nf ? F.plural(nf, 'filter') + ' applied' : 'No filters applied'}</span>${nf ? html`<a class="btn sm plain" href="#/sales/search?type=${type}">Clear Filters</a>` : ''}</div>`}
    ${ss.length && !idp ? html`<div class="stack s8"><div class="small strong">Saved searches</div>${ss.map(s => html`<div class="row"><a class="small grow ellipsis" href="#/sales/search?${new URLSearchParams(Object.assign({ type }, s.f))}">${s.name}</a><button type="button" class="iconbtn" data-act="d.s.ssdel" data-id="${s.id}" aria-label="Delete ${s.name}">${icon('trash', 14)}</button></div>`)}</div>` : ''}
  </form>`;
};
C.route('/sales/search', { title: (_, q) => q.type === 'accounts' ? 'Account Search' : 'Lead Search', render: (_, q) => {
  const type = q.type === 'accounts' ? 'accounts' : 'leads';
  const res = type === 'leads' ? leadResults(q) : acctResults(q);
  const nf = Object.keys(q).filter(k => k !== 'type' && q[k]).length;
  const leadRow = u => { const c = C.company(u.company); const tl = teamLink(u); const sv = lead(u.id); return html`<li class="dp-res">${C.avatar(u, 48, { ring:false })}<div class="grow stack s4"><div class="row wrap"><a class="strong" href="#/sales/lead/${u.id}">${u.name}</a><span class="tiny muted">${C.degreeLabel(u.id)}</span></div>
    <div class="small"><span>${u.title} at <a href="#/sales/account/${u.company}">${c?.name}</a></span></div><div class="tiny muted">${u.location} · ${seniorityOf(u.title)} · ${functionOf(u.title)}</div>
    <div class="row wrap">${changedJobs(u) ? html`<span class="badge blue">Changed jobs</span>` : ''}${promoted(u) ? html`<span class="badge blue">Promoted</span>` : ''}${posted30(u) ? html`<span class="badge">Posted recently</span>` : ''}${tl ? html`<span class="badge purple">TeamLink</span>` : ''}</div></div>
    <div class="stack s8 dp-ract"><button class="btn sm ${sv ? '' : 'tinted'}" data-act="d.s.save" data-id="${u.id}" aria-haspopup="menu">${sv ? html`${icon('check', 14)}Saved` : 'Save Lead'}</button><a class="btn sm" href="#/sales/inbox?u=${u.id}">Message</a></div></li>`; };
  const acctRow = c => { const s = intentOf(c.id); const saved = C.col('snAccountLists').some(l => l.accounts.includes(c.id)); return html`<li class="dp-res">${C.avatar(c, 48)}<div class="grow stack s4"><div class="row wrap"><a class="strong" href="#/sales/account/${c.id}">${c.name}</a></div>
    <div class="small">${c.industry} · ${c.size} employees · ${revenueOf(c)}</div><div class="tiny muted">${c.hq} · ${F.plural(C.where('jobs', j => j.company === c.id).length, 'open job')} · ${growthOf(c) >= 0 ? '+' : ''}${growthOf(c)}% headcount</div>
    <div class="row"><span class="tiny muted">Buyer intent</span><span class="badge ${s >= 70 ? 'green' : s >= 45 ? 'orange' : ''}">${intentLabel(s)} ${s}</span></div></div>
    <div class="stack s8 dp-ract"><button class="btn sm ${saved ? '' : 'tinted'}" data-act="d.s.saveacct" data-id="${c.id}" aria-haspopup="menu">${saved ? html`${icon('check', 14)}Saved` : 'Save Account'}</button><a class="btn sm" href="#/sales/search?type=leads&comp=${c.id}">View Leads</a></div></li>`; };
  const body = html`${head('Sales Navigator', type === 'leads' ? 'Lead search' : 'Account search', html`<button class="btn" data-act="d.s.savesearch" ${nf ? '' : raw('disabled')}>${icon('bookmark', 16)}Save Search</button>`)}
    <div class="row between wrap"><div class="dp-tabrow">${C.ui.segLinks([['#/sales/search?type=leads','Leads'],['#/sales/search?type=accounts','Accounts']], '#/sales/search?type=' + type)}</div>
      <button class="btn dp-allf" data-act="d.s.allf" data-v="${type}">${icon('filter', 16)}All Filters${nf ? html` <span class="num">(${nf})</span>` : ''}</button></div>
    <div class="dp-snsearch">
      ${snFilterForm(type, q, '', nf)}
      <section class="card" aria-label="Results"><div class="row between dp-rhead"><h2 class="dp-h2">${F.plural(res.length, type === 'leads' ? 'lead' : 'account')}</h2>${nf ? html`<a class="btn sm plain dp-allf" href="#/sales/search?type=${type}">Clear Filters</a>` : ''}</div>
        ${res.length ? html`<ul class="list">${res.slice(0, 25).map(type === 'leads' ? leadRow : acctRow)}</ul>` : C.ui.empty('search', 'No results', 'Remove a filter to widen your search.', html`<a class="btn" href="#/sales/search?type=${type}">Clear Filters</a>`)}</section>
    </div>`;
  return layout('sales', '#/sales/search?type=' + type, body);
} });
const snQuery = form => { const fd = new FormData(form); const o = {}; [...new Set(fd.keys())].forEach(k => { const v = fd.getAll(k).map(x => String(x).trim()).filter(Boolean).join(','); if (v) o[k] = v; }); o.type = fd.get('type') || 'leads'; return o; };
const snApply = form => { C.go('#/sales/search?' + new URLSearchParams(snQuery(form)).toString(), true); C.render({ keepScroll:true }); };
C.act('d.s.search', form => { const inDrawer = form.closest('.scrim'); snApply(form); if (inDrawer) inDrawer.querySelector('[data-close]').click(); });
C.act('d.s.searchc', (form, ev) => { if (ev.target.type === 'search' || ev.target.type === 'text') return; const f = form.closest('form'); const inDrawer = f.closest('.scrim'); snApply(f); if (inDrawer) return;
  const t = ev.target; setTimeout(() => { const e = C.qs(`#main [name="${t.name}"]${t.type === 'checkbox' ? `[value="${CSS.escape(t.value)}"]` : ''}`); e && e.focus({ preventScroll:true }); }, 0); });
C.act('d.s.allf', el => { const type = el.dataset.v; const q = C.current.query;
  C.dialog({ title:'All filters', drawer:true, body: snFilterForm(type, q, 'd', 0), foot: html`<button class="btn" data-act="d.s.clearf" data-v="${type}">Clear Filters</button><button class="btn prominent" form="dsnform">Show Results</button>` }); });
C.act('d.s.clearf', el => { el.closest('.scrim')?.querySelector('[data-close]')?.click(); C.go('#/sales/search?type=' + el.dataset.v); });
C.act('d.s.savesearch', () => C.dialog({ title:'Save search', size:'narrow', body: html`<form id="snss" class="stack s16" data-submit="d.s.savess"><div class="field"><label for="snssn">Name</label><input id="snssn" class="input" name="name" required autofocus></div><p class="small muted">You will get alerts when new results match.</p></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="snss">Save Search</button>` }));
C.act('d.s.savess', (f, e, d) => { const q = Object.assign({}, C.current.query); const type = q.type === 'accounts' ? 'accounts' : 'leads'; delete q.type; C.insert('snSearches', { name: d.name.trim(), type, f: q }); C.audit('sales.search.save', 'Saved the ' + type.slice(0, -1) + ' search ' + d.name.trim()); f.closest('.scrim').querySelector('[data-close]').click(); C.toast('Search saved'); C.rerender(); });
C.act('d.s.ssdel', el => { const s = C.remove('snSearches', el.dataset.id); rr(); C.toast('Saved search deleted', () => { C.col('snSearches').push(s); C.save(); }); });

/* ---------- SN1 lists ---------- */
C.route('/sales/lists', { title:'Lists', render: (_, q) => {
  const tab = q.tab === 'accounts' ? 'accounts' : 'leads';
  const lists = tab === 'leads' ? C.col('snLeadLists') : C.col('snAccountLists');
  const L = lists.find(l => l.id === q.l) || lists[0];
  const items = L ? (tab === 'leads' ? L.leads : L.accounts) : [];
  const body = html`${head('Sales Navigator', 'Lists', html`<button class="btn prominent" data-act="d.s.newlistbtn" data-k="${tab === 'leads' ? 'lead' : 'account'}">${icon('plus', 16)}Create List</button>`)}
    <div class="dp-tabrow">${C.ui.segLinks([['#/sales/lists?tab=leads','Lead Lists', C.col('snLeadLists').length],['#/sales/lists?tab=accounts','Account Lists', C.col('snAccountLists').length]], '#/sales/lists?tab=' + tab)}</div>
    ${lists.length ? html`<div class="dp-split">
      <nav class="card" aria-label="Lists"><ul class="list">${lists.map(x => html`<li class="${x.id === L.id ? 'dp-cur' : ''}"><a class="grow dp-rowlink" href="#/sales/lists?tab=${tab}&l=${x.id}" ${x.id === L.id ? raw('aria-current="true"') : ''}><span class="strong small">${x.name}</span><span class="tiny muted" style="display:block">${F.plural((x.leads || x.accounts).length, tab === 'leads' ? 'lead' : 'account')}</span></a></li>`)}</ul></nav>
      <section class="card"><div class="hd row between wrap"><div><h2 class="dp-h2">${L.name}</h2><p class="tiny muted">Created ${F.date(L.createdAt)}</p></div><div class="row"><button class="btn sm" data-act="d.s.renlist" data-id="${L.id}" data-k="${tab}">Rename</button><button class="btn sm danger" data-act="d.s.dellist" data-id="${L.id}" data-k="${tab}">Delete List</button></div></div>
        ${items.length ? html`<div class="table-wrap"><table class="tbl" style="margin-top:12px"><thead>${tab === 'leads' ? html`<tr><th scope="col">Name</th><th scope="col">Account</th><th scope="col">Geography</th><th scope="col">CRM</th><th scope="col" class="n">Saved</th><th scope="col"><span class="sr">Actions</span></th></tr>` : html`<tr><th scope="col">Account</th><th scope="col">Industry</th><th scope="col">Headcount</th><th scope="col" class="n">Intent</th><th scope="col">CRM</th><th scope="col"><span class="sr">Actions</span></th></tr>`}</thead>
          <tbody>${tab === 'leads' ? items.map(id => { const u = C.user(id), l = lead(id); return html`<tr><td><div class="row">${C.avatar(u, 28, { ring:false })}<div><a href="#/sales/lead/${u.id}">${u.name}</a><div class="tiny muted">${u.title}</div></div></div></td><td><a href="#/sales/account/${u.company}">${compName(u.company)}</a></td><td>${city(u.location)}</td><td>${crmPill(l?.crm)}</td><td class="n">${l ? F.date(l.savedAt) : ''}</td><td><button class="btn sm" data-act="d.s.rmitem" data-id="${L.id}" data-v="${id}" data-k="leads" aria-label="Remove ${u.name} from list">Remove</button></td></tr>`; })
            : items.map(id => { const c = C.company(id), a = acct(id); return html`<tr><td><div class="row">${C.avatar(c, 28)}<a href="#/sales/account/${c.id}">${c.name}</a></div></td><td>${c.industry}</td><td>${c.size}</td><td class="n">${intentOf(c.id)}</td><td>${crmPill(a?.crm)}</td><td><button class="btn sm" data-act="d.s.rmitem" data-id="${L.id}" data-v="${id}" data-k="accounts" aria-label="Remove ${c.name} from list">Remove</button></td></tr>`; })}</tbody></table></div>`
          : C.ui.empty('list', 'This list is empty', 'Save ' + tab + ' from search to add them here.', html`<a class="btn tinted" href="#/sales/search?type=${tab}">Search ${tab === 'leads' ? 'Leads' : 'Accounts'}</a>`)}</section></div>`
    : html`<div class="card">${C.ui.empty('list', 'No lists yet', 'Lists keep your leads and accounts organised.', html`<button class="btn prominent" data-act="d.s.newlistbtn" data-k="${tab === 'leads' ? 'lead' : 'account'}">Create List</button>`)}</div>`}`;
  return layout('sales', '#/sales/lists', body);
} });
C.act('d.s.newlistbtn', el => newListDialog(el.dataset.k));
C.act('d.s.rmitem', el => { const col = el.dataset.k === 'leads' ? 'snLeadLists' : 'snAccountLists'; const L = C.get(col, el.dataset.id); const key = el.dataset.k; const i = L[key].indexOf(el.dataset.v); L[key].splice(i, 1); C.save(); rr(); C.toast('Removed from ' + L.name, () => { L[key].splice(i, 0, el.dataset.v); C.save(); }); });
C.act('d.s.dellist', el => { const col = el.dataset.k === 'leads' ? 'snLeadLists' : 'snAccountLists'; const arr = C.col(col); const i = arr.findIndex(x => x.id === el.dataset.id); const L = arr.splice(i, 1)[0]; C.save(); C.audit('sales.list.delete', 'Deleted the list ' + L.name); C.go('#/sales/lists?tab=' + el.dataset.k); C.toast('Deleted ' + L.name, () => { arr.splice(i, 0, L); C.save(); }); });
C.act('d.s.renlist', el => { const col = el.dataset.k === 'leads' ? 'snLeadLists' : 'snAccountLists'; const L = C.get(col, el.dataset.id); C.dialog({ title:'Rename list', size:'narrow', body: html`<form id="rlf" data-submit="d.s.renlistsave" data-id="${L.id}" data-k="${col}"><label class="sr" for="rln">List name</label><input id="rln" class="input" name="name" value="${L.name}" required autofocus></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="rlf">Save</button>` }); });
C.act('d.s.renlistsave', (f, e, d) => { const L = C.get(f.dataset.k, f.dataset.id); const old = L.name; L.name = d.name.trim() || old; C.save(); C.audit('sales.list.update', `Renamed the list ${old} to ${L.name}`); f.closest('.scrim').querySelector('[data-close]').click(); C.rerender(); });

/* ---------- SN2 lead page ---------- */
const notesBlock = (notes, act, id) => html`<form class="stack s8" data-submit="${act}" data-id="${id}"><label class="sr" for="nt-${id}">Note</label><textarea id="nt-${id}" class="textarea" name="note" rows="3" placeholder="Add a note only your team can see" required></textarea><div><button class="btn">Add Note</button></div></form>
  ${notes.length ? html`<ul class="list dp-notes">${notes.slice().sort((a, b) => b.at - a.at).map(n => html`<li><div class="grow stack s4"><div class="small">${n.text}</div><div class="tiny muted">${F.datetime(n.at)}</div></div></li>`)}</ul>` : html`<p class="small muted">No notes yet.</p>`}`;
const crmBlock = (rec, kind, id) => html`<div class="row between wrap"><div class="row">${crmPill(rec?.crm)}<span class="tiny muted">${rec?.crm === 'synced' ? 'Salesforce · last synced ' + F.ago(rec.syncedAt || Date.now() - 3 * H) + ' ago' : rec?.crm === 'syncing' ? 'Waiting for Salesforce' : 'Not linked to a CRM record'}</span></div>${rec ? html`<button class="btn sm" data-act="d.s.sync" data-k="${kind}" data-id="${id}">${icon('refresh', 14)}${rec.crm === 'none' ? 'Add to CRM' : 'Sync Now'}</button>` : ''}</div>`;
C.route('/sales/lead/:id', { title: p => C.user(p.id)?.name || 'Lead', render: (params) => {
  const u = C.user(params.id); if (!u || u.id === C.db.meta.meId) return layout('sales', '#/sales', html`<h1 class="sr">Lead not found</h1><div class="card">${C.ui.empty('user', 'Lead not found', 'This member is not available.')}</div>`);
  const l = lead(u.id); const c = C.company(u.company); const muts = C.mutuals(u.id).map(C.user).filter(Boolean);
  const als = C.where('snAlerts', a => a.ref === u.id); const posts = C.where('posts', p => p.author === u.id).slice(0, 3);
  const lists = C.where('snLeadLists', L => L.leads.includes(u.id));
  const body = html`<div class="card pad dp-lhead"><div class="row top wrap" style="gap:16px">${C.avatar(u, 72, { ring:false })}
      <div class="grow stack s4"><div class="eyebrow">Lead</div><h1>${u.name}</h1><div><span>${u.title} at <a href="#/sales/account/${u.company}">${c?.name}</a></span></div><div class="small muted">${u.location} · ${C.degreeLabel(u.id)} · ${F.plural(yearsOf(u), 'year')} experience</div>
        <div class="row wrap" style="margin-top:6px">${(l?.tags || []).map(t => html`<span class="badge purple">${t}</span>`)}${lists.map(L => html`<span class="badge">${icon('list', 12)}${L.name}</span>`)}</div></div>
      <div class="row wrap dp-actions"><a class="btn" href="#/sales/inbox?u=${u.id}">${icon('message', 16)}Message</a><button class="btn ${l ? '' : 'prominent'}" data-act="d.s.save" data-id="${u.id}" aria-haspopup="menu">${l ? html`${icon('check', 14)}Saved` : 'Save Lead'}</button><button class="btn icon" data-act="d.s.leadmenu" data-id="${u.id}" aria-label="More lead actions">${icon('more', 18)}</button></div></div>
    <div class="dp-crm">${l ? crmBlock(l, 'lead', u.id) : html`<p class="small muted">Save this lead to add notes, alerts and CRM sync.</p>`}</div></div>
    <div class="dp-cols">
      <div class="stack s16">
        <section class="card pad stack s16"><h2 class="dp-h2">About</h2><p class="small">${u.about}</p><dl class="kv"><dt>Seniority</dt><dd>${seniorityOf(u.title)}</dd><dt>Function</dt><dd>${functionOf(u.title)}</dd><dt>Company size</dt><dd>${c?.size} employees</dd><dt>Industry</dt><dd>${c?.industry}</dd><dt>Email</dt><dd>${emailOf(u)}</dd></dl></section>
        <section class="card pad stack s16"><h2 class="dp-h2">Notes</h2>${l ? notesBlock(l.notes, 'd.s.lnote', u.id) : html`<p class="small muted">Save the lead to add notes.</p>`}</section>
        <section class="card pad stack s16"><h2 class="dp-h2">Recent activity</h2>${posts.length ? html`<ul class="list dp-flat">${posts.map(p => html`<li><div class="grow stack s4"><p class="small clamp2">${p.text}</p><a class="tiny" href="#/post/${p.id}">Posted ${F.ago(p.createdAt)} ago</a></div></li>`)}</ul>` : html`<p class="small muted">No posts in the last 30 days.</p>`}</section>
      </div>
      <aside class="stack s16">
        <section class="card"><div class="hd"><h2 class="dp-h2">Who can introduce you</h2><p class="tiny muted">TeamLink and shared connections</p></div>${muts.length ? html`<ul class="list">${muts.slice(0, 5).map(m => html`<li>${C.avatar(m, 32, { ring:false })}<div class="grow small"><a class="strong" href="#/in/${m.id}">${m.name}</a><div class="tiny muted ellipsis">${m.title}</div></div><button class="btn sm" data-act="d.s.intro" data-id="${m.id}" data-v="${u.id}">Ask for Intro</button></li>`)}</ul>` : html`<p class="pad small muted">No shared connections yet.</p>`}</section>
        <section class="card"><div class="hd"><h2 class="dp-h2">Alerts</h2></div>${als.length ? html`<ul class="list">${als.map(a => html`<li><span class="dp-lic">${icon(alertIcon[a.type] || 'bell', 16)}</span><div class="grow small"><span><a class="strong" href="#/sales/lead/${u.id}">${u.name}</a> ${a.text}</span><div class="tiny muted">${F.ago(a.at)} ago</div></div></li>`)}</ul>` : html`<p class="pad small muted">No recent alerts.</p>`}</section>
      </aside></div>`;
  return layout('sales', '#/sales/search?type=leads', body);
} });
C.act('d.s.lnote', (f, e, d) => { const l = lead(f.dataset.id); l.notes.push({ id: C.uid('sn'), text: d.note.trim(), at: Date.now() }); C.save(); C.audit('sales.note', 'Added a note on the lead ' + C.user(l.user).name); rr(); C.toast('Note added'); });
C.act('d.s.anote', (f, e, d) => { const a = ensureAcct(f.dataset.id); a.notes.push({ id: C.uid('an'), text: d.note.trim(), at: Date.now() }); C.save(); C.audit('sales.note', 'Added a note on the account ' + compName(a.id)); rr(); C.toast('Note added'); });
C.act('d.s.sync', el => { const rec = el.dataset.k === 'lead' ? lead(el.dataset.id) : ensureAcct(el.dataset.id); rec.crm = 'syncing'; C.save(); rr(); C.announce('Syncing with CRM');
  setTimeout(() => { rec.crm = 'synced'; rec.syncedAt = Date.now(); C.save(); C.audit('sales.crm', 'Synced ' + (el.dataset.k === 'lead' ? C.user(el.dataset.id).name : compName(el.dataset.id)) + ' to Salesforce'); if (onRoute('/sales')) rr(); C.toast('Synced to CRM'); }, 1200); });
C.act('d.s.intro', el => { const m = C.user(el.dataset.id), u = C.user(el.dataset.v); C.audit('sales.intro', `Asked ${m.name} for an introduction to ${u.name}`); if (C.openChat) { C.openChat(m.id); } else C.toast('Intro request sent to ' + m.name); });
C.act('d.s.leadmenu', el => { const u = C.user(el.dataset.id), l = lead(u.id); C.menu(el, [{ label:'View Profile', icon:'user', href:'#/in/' + u.id }, { label:'View Account', icon:'building', href:'#/sales/account/' + u.company }].concat(l ? [{ sep:true }, { label:'Unsave Lead', icon:'trash', danger:true, onClick: () => { C.remove('snLeads', u.id); const ins = C.where('snLeadLists', L => L.leads.includes(u.id)); ins.forEach(L => L.leads = L.leads.filter(x => x !== u.id)); C.save(); C.audit('sales.lead.unsave', 'Unsaved the lead ' + u.name); rr(); C.toast('Unsaved ' + u.name, () => { C.col('snLeads').unshift(l); ins.forEach(L => L.leads.push(u.id)); C.save(); }); } }] : [])); });

/* ---------- SN2 account page + SN3 smart links ---------- */
const ROLES = ['Decision maker','Champion','Influencer','Unknown'];
C.route('/sales/account/:id', { title: p => compName(p.id) || 'Account', render: (params) => {
  const c = C.company(params.id); if (!c) return layout('sales', '#/sales', html`<h1 class="sr">Account not found</h1><div class="card">${C.ui.empty('building', 'Account not found', 'Check the link.')}</div>`);
  const a = acct(c.id); const s = intentOf(c.id); const saved = C.col('snAccountLists').filter(l => l.accounts.includes(c.id));
  const emp = C.where('users', u => u.company === c.id); const roles = a?.roles || {};
  const series = Array.from({ length: 12 }, (_, i) => Math.max(5, Math.min(100, s - 25 + (C.hash(c.id + i) % 30) + i * 2)));
  const signals = [[`${2 + C.hash(c.id) % 6} employees viewed your company page`, 'eye'], [`Hiring for ${C.where('jobs', j => j.company === c.id).length || 1} roles related to your product`, 'briefcase'], [`${1 + C.hash(c.id + 'x') % 4} decision makers engaged with your posts`, 'thumb'], [`Researching ${['payments','cloud','analytics','developer tools'][C.hash(c.id) % 4]} on Circle`, 'search']];
  const links = C.where('snSmartLinks', l => l.account === c.id);
  const als = C.where('snAlerts', x => x.ref === c.id || emp.some(u => u.id === x.ref));
  const body = html`<div class="card pad dp-lhead"><div class="row top wrap" style="gap:16px">${C.avatar(c, 72)}
      <div class="grow stack s4"><div class="eyebrow">Account</div><h1>${c.name}</h1><div class="small">${c.industry} · ${c.size} employees · ${c.hq}</div><a class="small" href="${c.website}" rel="noopener">${c.website.replace('https://', '')}</a>
        <div class="row wrap" style="margin-top:6px">${saved.map(L => html`<span class="badge">${icon('list', 12)}${L.name}</span>`)}</div></div>
      <div class="row wrap dp-actions"><button class="btn" data-act="d.s.smartlink" data-id="${c.id}">${icon('link', 16)}Share Smart Link</button><button class="btn ${saved.length ? '' : 'prominent'}" data-act="d.s.saveacct" data-id="${c.id}" aria-haspopup="menu">${saved.length ? html`${icon('check', 14)}Saved` : 'Save Account'}</button></div></div>
    <div class="dp-crm">${crmBlock(a || { crm:'none' }, 'account', c.id)}</div></div>
    <div class="dp-cols">
      <div class="stack s16">
        <section class="card pad stack s16"><div class="row between wrap"><h2 class="dp-h2">Buyer intent</h2><span class="badge ${s >= 70 ? 'green' : s >= 45 ? 'orange' : ''}">${intentLabel(s)} intent</span></div>
          <div class="row wrap dp-intentrow"><div class="stack s4"><div class="dp-big num">${s}</div><div class="tiny muted">Score out of 100</div></div><div class="grow dp-spark">${C.ui.spark(series, 320, 56)}<div class="tiny muted">Last 12 weeks</div></div></div>
          <ul class="list dp-flat">${signals.map(([t, ic]) => html`<li><span class="dp-lic">${icon(ic, 16)}</span><span class="small">${t}</span></li>`)}</ul></section>
        <section class="card pad stack s16"><div class="row between wrap"><h2 class="dp-h2">Relationship map</h2><span class="tiny muted">${F.plural(Object.keys(roles).length, 'person', 'people')} mapped</span></div>
          <div class="dp-rmap">${ROLES.slice(0, 3).map(r => { const ppl = Object.entries(roles).filter(([, v]) => v === r).map(([k]) => C.user(k)).filter(Boolean); return html`<div class="dp-rcol"><div class="tiny strong muted">${r}</div>${ppl.length ? ppl.map(u => html`<div class="dp-rperson">${C.avatar(u, 36, { ring:false })}<div class="grow"><a class="small strong" href="#/sales/lead/${u.id}">${u.name}</a><div class="tiny muted ellipsis">${u.title}</div></div></div>`) : html`<div class="tiny muted dp-rempty">No one yet</div>`}</div>`; })}</div>
          <div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Person</th><th scope="col">Title</th><th scope="col">Role in deal</th><th scope="col"><span class="sr">Save</span></th></tr></thead>
            <tbody>${emp.map(u => html`<tr><td><div class="row">${C.avatar(u, 28, { ring:false })}<a href="#/sales/lead/${u.id}">${u.name}</a></div></td><td>${u.title}</td><td><label class="sr" for="rr${u.id}">Role for ${u.name}</label><select id="rr${u.id}" class="select dp-inline-sel" data-change="d.s.role" data-id="${c.id}" data-v="${u.id}">${ROLES.map(r => opt(r, r, roles[u.id] || 'Unknown'))}</select></td><td><button class="btn sm ${lead(u.id) ? '' : 'tinted'}" data-act="d.s.save" data-id="${u.id}" aria-haspopup="menu" aria-label="${lead(u.id) ? 'Saved, ' : 'Save '}${u.name}">${lead(u.id) ? html`${icon('check', 14)}Saved` : 'Save Lead'}</button></td></tr>`)}</tbody></table></div></section>
        <section class="card pad stack s16"><div class="row between wrap"><h2 class="dp-h2">Smart Links</h2><button class="btn sm" data-act="d.s.smartlink" data-id="${c.id}">${icon('plus', 14)}Create Smart Link</button></div>
          ${links.length ? links.map(l => html`<div class="stack s8 dp-sl-item"><div class="row between wrap"><div><div class="strong small">${l.name}</div><div class="tiny muted mono">circle.example/sl/${l.slug}</div></div><div class="row"><span class="small"><span class="strong num">${l.views.length}</span> <span class="muted">views</span></span><span class="small"><span class="strong num">${Math.round(sum(l.views, v => v.secs) / 60)}</span> <span class="muted">min viewed</span></span><button class="btn sm" data-act="d.s.copylink" data-v="${l.slug}">Copy Link</button></div></div>
            ${l.views.length ? html`<div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Viewer</th><th scope="col">Content</th><th scope="col" class="n">Time spent</th><th scope="col" class="n">When</th></tr></thead><tbody>${l.views.slice().sort((a, b) => b.at - a.at).map(v => { const w = C.user(v.who); return html`<tr><td>${w ? html`<a href="#/sales/lead/${w.id}">${w.name}</a>` : 'Anonymous viewer'}</td><td>${v.item}</td><td class="n">${Math.floor(v.secs / 60)}m ${v.secs % 60}s</td><td class="n">${F.ago(v.at)} ago</td></tr>`; })}</tbody></table></div>` : html`<p class="tiny muted">No views yet.</p>`}</div>`) : html`<p class="small muted">Share content with a trackable link and see who views it.</p>`}</section>
      </div>
      <aside class="stack s16">
        <section class="card pad stack s16"><h2 class="dp-h2">Notes</h2>${notesBlock(a?.notes || [], 'd.s.anote', c.id)}</section>
        <section class="card"><div class="hd"><h2 class="dp-h2">TeamLink</h2><p class="tiny muted">Colleagues and connections who know people here</p></div>${(() => { const ins = emp.filter(u => C.isConn(C.db.meta.meId, u.id) || C.mutuals(u.id).length); return ins.length ? html`<ul class="list">${ins.slice(0, 5).map(u => html`<li>${C.avatar(u, 32, { ring:false })}<div class="grow small"><a class="strong" href="#/sales/lead/${u.id}">${u.name}</a><div class="tiny muted">${C.isConn(C.db.meta.meId, u.id) ? 'Your 1st-degree connection' : F.plural(C.mutuals(u.id).length, 'shared connection')}</div></div></li>`)}</ul>` : html`<p class="pad small muted">No warm paths yet.</p>`; })()}</section>
        <section class="card"><div class="hd"><h2 class="dp-h2">Alerts</h2></div>${als.length ? html`<ul class="list">${als.map(x => html`<li><span class="dp-lic">${icon(alertIcon[x.type] || 'bell', 16)}</span><div class="grow small">${C.company(x.ref) ? '' : C.user(x.ref).name + ' '}${x.text}<div class="tiny muted">${F.ago(x.at)} ago</div></div></li>`)}</ul>` : html`<p class="pad small muted">No recent alerts.</p>`}</section>
      </aside></div>`;
  return layout('sales', '#/sales/search?type=accounts', body);
} });
C.act('d.s.role', el => { const a = ensureAcct(el.dataset.id); const prev = a.roles[el.dataset.v] || 'Unknown'; if (el.value === 'Unknown') delete a.roles[el.dataset.v]; else a.roles[el.dataset.v] = el.value; C.save(); C.audit('sales.relationship', `Changed ${C.user(el.dataset.v).name} at ${compName(a.id)} from ${prev} to ${el.value}`); rr(); C.toast(C.user(el.dataset.v).name + ' set as ' + el.value); });
const copy = t => { try { navigator.clipboard?.writeText(t); } catch (e) {} };
C.act('d.s.copylink', el => { copy('https://circle.example/sl/' + el.dataset.v); C.toast('Link copied'); });
const CONTENT = ['Platform Overview.pdf','Case Study - Tidewater Bank.pdf','Pricing Sheet 2027.pdf','Security Whitepaper.pdf','Product Demo (video)'];
C.act('d.s.smartlink', el => {
  const c = C.company(el.dataset.id);
  C.dialog({ title:'Share Smart Link', body: html`<form id="slf" class="stack s16" data-submit="d.s.mklink" data-id="${c.id}"><p class="small muted">Bundle content into one trackable link. You will see who opened it, what they viewed and for how long.</p>
    <div class="field"><label for="sln">Link name</label><input id="sln" class="input" name="name" required value="${c.name} - Overview" autofocus></div>
    <fieldset class="dp-fs"><legend class="small strong">Content</legend>${CONTENT.map((x, i) => html`<label class="row dp-check"><input type="checkbox" class="check" name="item" value="${x}" ${i === 0 ? raw('checked') : ''}><span class="small">${x}</span></label>`)}</fieldset>
    <div class="card dp-inset"><ul class="list"><li><span class="grow small">Notify me when someone views</span><input type="checkbox" class="switch" role="switch" name="notify" checked aria-label="Notify me when someone views"></li></ul></div></form>
    <div id="slout"></div>`, foot: html`<button class="btn" data-close>Done</button><button class="btn prominent" form="slf">Create Link</button>` });
});
C.act('d.s.mklink', (f) => {
  const fd = new FormData(f); const items = fd.getAll('item'); if (!items.length) { C.toast('Pick at least one item'); return; }
  const slug = Math.random().toString(36).slice(2, 8); const l = C.insert('snSmartLinks', { account: f.dataset.id, name: fd.get('name'), items, slug, views: [] });
  C.audit('sales.smartlink', `Created the Smart Link ${l.name} with ${F.plural(items.length, 'item')}`);
  const out = C.qs('#slout'); out.innerHTML = C._v(html`<div class="dp-preview stack s8" style="margin-top:16px"><div class="tiny strong muted">Your link is ready</div><div class="row"><input class="input mono" readonly value="https://circle.example/sl/${slug}" aria-label="Smart Link URL"><button type="button" class="btn" data-act="d.s.copylink" data-v="${slug}">Copy</button></div><p class="tiny muted">Views will appear on the account page.</p></div>`);
  f.querySelector('button')?.focus(); C.rerender(); C.announce('Smart Link created');
});

/* ---------- SN3 inbox with Message Assist ---------- */
C.route('/sales/inbox', { title:'Sales Inbox', render: (_, q) => {
  if (q.u && !C.where('snThreads', t => t.user === q.u).length && C.user(q.u)) C.col('snThreads').unshift({ id: C.uid('th'), user: q.u, messages: [] });
  const ths = C.col('snThreads'); const t = ths.find(x => x.user === q.u) || ths.find(x => x.id === q.t) || ths[0];
  const u = t && C.user(t.user);
  const body = html`${head('Sales Navigator', 'Inbox')}
    ${t ? html`<div class="dp-split dp-inbox">
      <nav class="card" aria-label="Conversations"><ul class="list">${ths.map(x => { const w = C.user(x.user); const lm = x.messages[x.messages.length - 1]; return html`<li class="${x.id === t.id ? 'dp-cur' : ''}"><a class="grow row dp-rowlink" href="#/sales/inbox?t=${x.id}" ${x.id === t.id ? raw('aria-current="true"') : ''}>${C.avatar(w, 36, { ring:false })}<span class="grow" style="min-width:0"><span class="strong small" style="display:block">${w.name}</span><span class="tiny muted ellipsis" style="display:block">${lm ? lm.text : 'New conversation'}</span></span></a></li>`; })}</ul></nav>
      <section class="card dp-thread"><div class="hd row">${C.avatar(u, 40, { ring:false })}<div class="grow"><a class="strong" href="#/sales/lead/${u.id}">${u.name}</a><div class="tiny muted">${u.title} at ${compName(u.company)}</div></div>${crmPill(lead(u.id)?.crm)}</div>
        <div class="dp-msgs">${t.messages.length ? t.messages.map(m => html`<div class="dp-msg ${m.from === 'me' ? 'me' : ''}"><div class="small">${m.text}</div><div class="tiny muted">${F.datetime(m.at)}</div></div>`) : html`<p class="small muted pad">Start the conversation. Message Assist can write a first draft from ${first(u)}'s profile.</p>`}</div>
        <form class="dp-compose stack s8" data-submit="d.s.send" data-id="${t.id}">
          <div class="row between wrap"><div class="row wrap">${C.ui.seg([['0','Friendly'],['1','Formal'],['2','Brief']], q.tone || '0', 'd.s.tone')}</div><button type="button" class="btn sm tinted" data-act="d.s.assist" data-id="${t.id}">${icon('sparkle', 14)}Message Assist</button></div>
          <div id="assist-note" class="tiny muted hide"><span class="badge purple">AI draft</span> Written from ${first(u)}'s profile and activity. Review before sending.</div>
          <label class="sr" for="smsg">Message</label><textarea id="smsg" class="textarea" name="text" rows="4" required placeholder="Write a message"></textarea>
          <div class="row" style="justify-content:flex-end"><button class="btn prominent">${icon('send', 16)}Send</button></div></form></section></div>`
    : html`<div class="card">${C.ui.empty('message', 'No conversations', 'Message a lead from search or their lead page.', html`<a class="btn tinted" href="#/sales/search?type=leads">Find Leads</a>`)}</div>`}`;
  return layout('sales', '#/sales/inbox', body);
} });
C.act('d.s.tone', el => C.setQuery({ tone: el.dataset.v === '0' ? '' : el.dataset.v }));
const assistDraft = (u, tone) => {
  const c = C.company(u.company); const p = C.where('posts', x => x.author === u.id)[0]; const hook = changedJobs(u) ? `congratulations on the new role at ${c.name}` : p ? 'I enjoyed your recent post on ' + (p.hashtags?.[0] || 'your work') : `I have been following ${c.name}'s work in ${c.industry.toLowerCase()}`;
  if (tone === 2) return `Hi ${first(u)}, ${hook}. We help ${functionOf(u.title).toLowerCase()} teams like yours move faster. Open to a 15-minute call next week?`;
  if (tone === 1) return `Dear ${first(u)},\n\n${hook[0].toUpperCase() + hook.slice(1)}. Teams at companies of ${c.size} employees use ${compName(C.me().company)} to cut time spent on ${['manual reporting','infrastructure work','reconciliation','onboarding'][C.hash(u.id) % 4]}.\n\nWould you be available for a 20-minute conversation next week?\n\nRegards,\n${C.me().name}`;
  return `Hi ${first(u)},\n\n${hook[0].toUpperCase() + hook.slice(1)}. I work with ${functionOf(u.title).toLowerCase()} leaders at companies like ${c.name}, and a few of them told me ${['manual reporting','infrastructure work','reconciliation','onboarding'][C.hash(u.id) % 4]} takes more time than it should.\n\nWould it be useful to compare notes over a quick call?\n\n${first(C.me())}`;
};
C.act('d.s.assist', el => { const t = C.get('snThreads', el.dataset.id); const ta = C.qs('#smsg'); ta.value = assistDraft(C.user(t.user), +(C.current.query.tone || 0)); C.qs('#assist-note').classList.remove('hide'); ta.focus(); C.announce('Draft ready'); });
C.act('d.s.send', (f, e, d) => { const t = C.get('snThreads', f.dataset.id); t.messages.push({ from:'me', text: d.text.trim(), at: Date.now() }); C.save(); C.audit('sales.message', 'Sent a message to ' + C.user(t.user).name); C.go('#/sales/inbox?t=' + t.id, true); C.render({ keepScroll:true }); C.toast('Message sent'); });

C.checkRoutes.push('#/sales', '#/sales?f=accounts', '#/sales/search?type=leads', '#/sales/search?type=leads&sen=Director,CXO&teamlink=1', '#/sales/search?type=accounts', '#/sales/search?type=accounts&intent=High', '#/sales/search?type=leads&q=zzzqqq',
  '#/sales/lists', '#/sales/lists?tab=accounts', '#/sales/lead/u1', '#/sales/lead/u5', '#/sales/account/kestrel', '#/sales/account/saffron', '#/sales/inbox', '#/sales/inbox?t=th3');

/* ======================================================================
   CAMPAIGN MANAGER (AD1, AD2)
   ====================================================================== */
const OBJECTIVES = [['Brand awareness','eye','Show your ads to as many people as possible.'],['Website visits','globe','Send people to your website or landing page.'],['Engagement','thumb','Get more reactions, comments and follows.'],['Video views','play','Get more people to watch your video.'],['Lead generation','doc','Collect leads with a pre-filled form.'],['Website conversions','target','Drive purchases, sign-ups and downloads.'],['Job applicants','briefcase','Promote jobs to qualified candidates.']];
const FORMATS = [['Single image','image','One image with a headline and button.'],['Carousel','layers','Two to ten swipeable cards.'],['Video','video','A video that plays in the feed.'],['Text','doc','A short text ad in the right rail.'],['Message','mail','A message delivered to the inbox.']];
const CTAS = ['Learn More','Apply','Download','Register','Request Demo','Sign Up','Visit Website','Subscribe'];
const LOCS = { 'India':1, 'Bengaluru':.12, 'Mumbai':.13, 'Delhi':.14, 'Hyderabad':.08, 'Pune':.07, 'Chennai':.07, 'Gurugram':.05, 'Singapore':.05, 'United Kingdom':.3, 'United States':.9 };
const AD_INDS = ['Software Development','Financial Services','Banking','IT Services and IT Consulting','Hospitals and Health Care','Retail','E-Learning Providers','Transportation and Logistics','Motor Vehicle Manufacturing','Media Production'];
const AD_SKILLS = ['Product Strategy','SQL','Python','React','Kubernetes','AWS','Machine Learning','B2B Sales','Recruiting','Data Analysis'];
const camp = id => C.get('campaigns', id);
const totals = c => { const s = c.series || []; const t = { spend: sum(s, x => x.spend), imp: sum(s, x => x.imp), clk: sum(s, x => x.clk), leads: sum(s, x => x.leads) }; t.ctr = pct(t.clk, t.imp); t.cpc = t.clk ? t.spend / t.clk : 0; return t; };
const audienceSize = a => {
  const base = 9.4e7 * (a.loc.length ? Math.min(1.3, sum(a.loc, l => LOCS[l] || .05)) : 0);
  const f = (arr, share, cap=1) => arr.length ? Math.min(cap, arr.length * share) : 1;
  return Math.round(base * f(a.ind, .07) * f(a.sen, .18) * f(a.fn, .1) * f(a.size, .16) * f(a.skills, .09) * (a.expand ? 1.35 : 1));
};
const sizeLabel = n => n < 5e4 ? ['Too narrow', 'red'] : n < 3e5 ? ['Specific', 'orange'] : n < 5e6 ? ['Good fit', 'green'] : ['Broad', 'blue'];
const METRICS = [['spend','Spend', v => F.inr(v)], ['imp','Impressions', v => F.compact(v)], ['clk','Clicks', v => F.num(v)], ['ctr','CTR', v => F.pct(v, 2)], ['leads','Leads', v => F.num(v)]];
const dailySeries = (cs, metric) => {
  const days = Math.max(0, ...cs.map(c => c.series.length)); const out = [], prev = [];
  for (let i = 0; i < days; i++) { const rows = cs.map(c => c.series[c.series.length - days + i]).filter(Boolean);
    const v = k => sum(rows, r => r[k]); out.push(metric === 'ctr' ? pct(v('clk'), v('imp')) : v(metric)); }
  return out;
};
const dayLabels = cs => { const c = cs.find(x => x.series.length) || { series:[] }; return c.series.map(s => dayLbl.format(new Date(s.d))); };
let adSel = new Set();
const setStatus = (ids, status) => {
  const changed = []; ids.forEach(id => { const c = camp(id); if (!c || c.status === status || c.status === 'draft' || c.status === 'completed') return; changed.push([c, c.status]); c.status = status; });
  if (!changed.length) { C.toast('Nothing to change'); return; }
  C.save(); changed.forEach(([c, was]) => C.audit('ads.campaign.status', `${status === 'paused' ? 'Paused' : 'Resumed'} ${c.name} (was ${was === 'active' ? 'Active' : 'Paused'})`));
  C.toast(`${status === 'paused' ? 'Paused' : 'Resumed'} ${F.plural(changed.length, 'campaign')}`, () => { changed.forEach(([c, was]) => c.status = was); C.save(); });
  rr();
};
const checkBudgets = () => {
  C.col('campaigns').forEach(c => { if (c.budgetType !== 'lifetime' || c.alerted80) return; const t = totals(c); const p = pct(t.spend, c.budget);
    if (p >= 80) { c.alerted80 = true; C.save(); fire('campaign.budget80', { campaign: c, summary: `${c.name} has spent ${F.pct(p)} of its ${F.inr(c.budget)} budget`, values:{ spentPct: p.toFixed(1), objective: c.objective, campaign: c.name, group: C.get('campaignGroups', c.group)?.name } }); } });
};
C.route('/ads', { title:'Campaign Manager', render: (_, q) => {
  const view = q.view === 'groups' ? 'groups' : 'campaigns';
  const metric = METRICS.find(m => m[0] === q.metric) || METRICS[0];
  const groups = C.col('campaignGroups');
  const cs = C.col('campaigns').filter(c => !q.group || c.group === q.group);
  const st = q.status || '';
  const rows = cs.filter(c => !st || c.status === st).map(c => ({ c, t: totals(c) }));
  const sk = q.sort || 'spend', dir = q.dir === 'asc' ? 1 : -1;
  const val = r => sk === 'name' ? r.c.name : sk === 'status' ? r.c.status : sk === 'budget' ? r.c.budget : r.t[sk] || 0;
  rows.sort((a, b) => (val(a) > val(b) ? dir : val(a) < val(b) ? -dir : 0));
  const T = totals({ series: [].concat(...cs.map(c => c.series)) });
  const series = dailySeries(cs, metric[0]);
  const th = (k, l, n) => html`<th scope="col" class="${n ? 'n' : ''}" aria-sort="${sk === k ? (dir === 1 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="dp-sort" data-act="d.a.sort" data-v="${k}">${l}${sk === k ? icon(dir === 1 ? 'arrowUp' : 'arrowDown', 12) : ''}</button></th>`;
  const selIds = [...adSel].filter(id => rows.some(r => r.c.id === id));
  const body = html`${head('Campaign Manager', 'Campaigns', html`<button class="btn" data-act="d.a.refresh">${icon('refresh', 16)}Refresh Delivery</button><a class="btn prominent" href="#/ads/new">${icon('plus', 16)}Create Campaign</a>`, 'Northwind Labs ad account · Last 28 days · Amounts in INR')}
    <div class="stats dp-stats">${C.ui.stat('Spend', F.inr(T.spend))}${C.ui.stat('Impressions', F.compact(T.imp))}${C.ui.stat('Clicks', F.num(T.clk))}${C.ui.stat('CTR', F.pct(T.ctr, 2))}${C.ui.stat('Leads', F.num(T.leads))}</div>
    <section class="card pad stack s16"><div class="row between wrap"><h2 class="dp-h2">Performance</h2>${C.ui.seg(METRICS.map(m => [m[0], m[1]]), metric[0], 'd.a.metric')}</div>
      ${series.length ? chart(series, dayLabels(cs), { h: 200, label: metric[1] + ' per day, last 28 days', fmt: metric[0] === 'ctr' ? v => v.toFixed(1) + '%' : F.compact }) : html`<p class="small muted">No delivery yet.</p>`}
      <p class="tiny muted">${metric[1]} per day across ${F.plural(cs.length, 'campaign')}${q.group ? ' in ' + (C.get('campaignGroups', q.group)?.name || '') : ''}.</p></section>
    <div class="row between wrap dp-toolbar">${C.ui.segLinks([['#/ads','Campaigns', C.col('campaigns').length],['#/ads?view=groups','Campaign Groups', groups.length]], view === 'groups' ? '#/ads?view=groups' : '#/ads')}
      ${view === 'campaigns' ? html`<div class="row wrap"><label class="sr" for="agf">Campaign group</label><select id="agf" class="select dp-inline-sel" data-change="d.a.group"><option value="">All groups</option>${groups.map(g => opt(g.id, g.name, q.group))}</select>
        <label class="sr" for="asf">Status</label><select id="asf" class="select dp-inline-sel" data-change="d.a.status">${[['','Any status'],['active','Active'],['paused','Paused'],['draft','Draft'],['completed','Completed']].map(([v, l]) => opt(v, l, st))}</select></div>` : html`<button class="btn" data-act="d.a.newgroup">${icon('plus', 16)}Create Group</button>`}</div>
    ${view === 'groups' ? html`<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Campaign group</th><th scope="col">Status</th><th scope="col" class="n">Campaigns</th><th scope="col" class="n">Spend</th><th scope="col" class="n">Impressions</th><th scope="col" class="n">Leads</th></tr></thead>
        <tbody>${groups.map(g => { const gc = C.where('campaigns', c => c.group === g.id); const gt = totals({ series: [].concat(...gc.map(c => c.series)) }); return html`<tr><td><a href="#/ads?group=${g.id}">${g.name}</a></td><td>${pill(g.status)}</td><td class="n">${gc.length}</td><td class="n">${F.inr(gt.spend)}</td><td class="n">${F.num(gt.imp)}</td><td class="n">${F.num(gt.leads)}</td></tr>`; })}</tbody></table></div></div>`
    : html`<div class="card">
      ${selIds.length ? html`<div class="dp-bulk row between wrap" role="region" aria-label="Bulk actions"><span class="small strong">${F.plural(selIds.length, 'campaign')} selected</span><div class="row"><button class="btn sm" data-act="d.a.bulk" data-v="paused">${icon('pause', 14)}Pause</button><button class="btn sm" data-act="d.a.bulk" data-v="active">${icon('play', 14)}Resume</button><button class="btn sm plain" data-act="d.a.clearsel">Clear Selection</button></div></div>` : ''}
      ${rows.length ? html`<div class="table-wrap"><table class="tbl dp-ctable"><thead><tr><th scope="col" class="dp-cb"><input type="checkbox" class="check" data-change="d.a.selall" aria-label="Select all campaigns" ${selIds.length === rows.length ? raw('checked') : ''}></th>${th('name','Campaign')}${th('status','Status')}${th('budget','Budget', 1)}${th('spend','Spend', 1)}${th('imp','Impressions', 1)}${th('ctr','CTR', 1)}${th('cpc','CPC', 1)}${th('leads','Leads', 1)}</tr></thead>
        <tbody>${rows.map(({ c, t }) => html`<tr><td class="dp-cb"><input type="checkbox" class="check" data-change="d.a.sel" data-id="${c.id}" aria-label="Select ${c.name}" ${adSel.has(c.id) ? raw('checked') : ''}></td>
          <td class="dp-td-wide"><a class="strong" href="#/ads/campaign/${c.id}">${c.name}</a><div class="tiny muted">${c.objective} · ${C.get('campaignGroups', c.group)?.name || 'No group'}</div></td><td>${pill(c.status)}</td>
          <td class="n">${F.inr(c.budget)}<div class="tiny muted">${c.budgetType === 'daily' ? 'per day' : 'lifetime'}</div></td><td class="n">${F.inr(t.spend)}</td><td class="n">${F.num(t.imp)}</td><td class="n">${F.pct(t.ctr, 2)}</td><td class="n">${t.clk ? F.inr(t.cpc) : 'None'}</td><td class="n">${F.num(t.leads)}</td></tr>`)}</tbody></table></div>`
      : C.ui.empty('layers', 'No campaigns match', 'Change the group or status filter.', html`<a class="btn" href="#/ads">Clear Filters</a>`)}</div>`}`;
  return layout('ads', '#/ads', body);
} });
C.act('d.a.metric', el => C.setQuery({ metric: el.dataset.v === 'spend' ? '' : el.dataset.v }));
C.act('d.a.group', el => C.setQuery({ group: el.value }));
C.act('d.a.status', el => C.setQuery({ status: el.value }));
C.act('d.a.sort', el => { const q = C.current.query; const k = el.dataset.v; C.setQuery({ sort: k, dir: (q.sort || 'spend') === k && q.dir !== 'asc' ? 'asc' : '' }); setTimeout(() => C.qs(`[data-act="d.a.sort"][data-v="${k}"]`)?.focus(), 0); });
C.act('d.a.sel', el => { el.checked ? adSel.add(el.dataset.id) : adSel.delete(el.dataset.id); rr(); });
C.act('d.a.selall', el => { const rows = C.qsa('[data-change="d.a.sel"]'); rows.forEach(r => el.checked ? adSel.add(r.dataset.id) : adSel.delete(r.dataset.id)); rr(); });
C.act('d.a.clearsel', () => { adSel.clear(); rr(); });
C.act('d.a.bulk', el => { const ids = [...adSel]; adSel.clear(); setStatus(ids, el.dataset.v); });
C.act('d.a.refresh', () => {
  let n = 0; C.col('campaigns').filter(c => c.status === 'active').forEach(c => { const last = c.series[c.series.length - 1]; const daily = c.budgetType === 'daily' ? c.budget : (last?.spend || 5000);
    const spend = Math.round(daily * (0.85 + Math.random() * 0.15)); const imp = Math.round(spend / 450 * 1000); const clk = Math.round(imp * (last && last.imp ? last.clk / last.imp : .006));
    c.series.push({ d: Date.now(), spend, imp, clk, leads: Math.round(clk * (last && last.clk ? last.leads / last.clk : 0)) }); n++; });
  C.save(); checkBudgets(); rr(); C.toast(`Delivery updated for ${F.plural(n, 'campaign')}`);
});
C.act('d.a.newgroup', () => C.dialog({ title:'Create campaign group', size:'narrow', body: html`<form id="cgf" class="stack s16" data-submit="d.a.creategroup"><div class="field"><label for="cgn">Group name</label><input id="cgn" class="input" name="name" required autofocus></div></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="cgf">Create Group</button>` }));
C.act('d.a.creategroup', (f, e, d) => { C.insert('campaignGroups', { name: d.name.trim(), status:'active' }); C.audit('ads.group.create', 'Created the campaign group ' + d.name.trim()); f.closest('.scrim').querySelector('[data-close]').click(); C.toast('Group created'); C.rerender(); });

/* ---------- campaign detail ---------- */
const audSummary = a => [['Locations', a.loc], ['Industries', a.ind], ['Seniority', a.sen], ['Job functions', a.fn], ['Company size', a.size], ['Skills', a.skills]].filter(([, v]) => v.length);
const adPreview = (c) => { const co = C.company(C.me().company); const cr = c.creative || {}; return html`<div class="dp-adprev" aria-label="Ad preview">
  <div class="row">${C.avatar(co, 36)}<div><div class="small strong">${co.name}</div><div class="tiny muted">Promoted</div></div></div>
  <p class="small" data-prev="intro">${cr.intro || 'Your introductory text appears here.'}</p>
  ${c.format === 'Text' ? '' : c.format === 'Message' ? html`<div class="dp-adbox small">${cr.intro || ''}</div>` : html`<div class="dp-admedia ${c.format === 'Carousel' ? 'car' : ''}">${c.format === 'Video' ? icon('play', 28) : c.format === 'Carousel' ? html`<span></span><span></span><span></span>` : icon('image', 28)}</div>`}
  <div class="row between dp-adfoot"><span class="small strong" data-prev="headline">${cr.headline || 'Headline'}</span><span class="btn sm tinted" data-prev="cta">${cr.cta || 'Learn More'}</span></div></div>`; };
C.route('/ads/campaign/:id', { title: p => camp(p.id)?.name || 'Campaign', render: (params, q) => {
  const c = camp(params.id); if (!c) return layout('ads', '#/ads', html`<h1 class="sr">Campaign not found</h1><div class="card">${C.ui.empty('layers', 'Campaign not found', 'It may have been deleted.', html`<a class="btn prominent" href="#/ads">Go to Campaigns</a>`)}</div>`);
  const t = totals(c); const metric = METRICS.find(m => m[0] === q.metric) || METRICS[0]; const series = dailySeries([c], metric[0]);
  const g = C.get('campaignGroups', c.group); const est = audienceSize(c.audience); const spent = c.budgetType === 'lifetime' ? pct(t.spend, c.budget) : null;
  const sen = SENIORITIES.map((s, i) => [s, Math.round(t.imp * [.08, .14, .31, .29, .18][i])]); const fnr = (c.audience.fn.length ? c.audience.fn : FUNCTIONS.slice(0, 4)).map((f, i) => [f, Math.round(t.clk / (i + 1.4))]);
  const body = html`${head(html`<a href="#/ads">Campaigns</a> · ${g?.name || 'No group'}`, c.name, html`${pill(c.status)}${c.status === 'active' ? html`<button class="btn" data-act="d.a.one" data-id="${c.id}" data-v="paused">${icon('pause', 16)}Pause</button>` : c.status === 'paused' ? html`<button class="btn" data-act="d.a.one" data-id="${c.id}" data-v="active">${icon('play', 16)}Resume</button>` : c.status === 'draft' ? html`<button class="btn prominent" data-act="d.a.launch" data-id="${c.id}">Launch Campaign</button>` : ''}
      <button class="btn" data-act="d.a.budget" data-id="${c.id}">${icon('wallet', 16)}Edit Budget</button><button class="btn icon" data-act="d.a.cmenu" data-id="${c.id}" aria-label="More campaign actions">${icon('more', 18)}</button>`, `${c.objective} · ${c.format} · Started ${F.date(c.start)}`)}
    <div class="stats dp-stats">${C.ui.stat('Spend', F.inr(t.spend))}${C.ui.stat('Impressions', F.compact(t.imp))}${C.ui.stat('Clicks', F.num(t.clk))}${C.ui.stat('CTR', F.pct(t.ctr, 2))}${C.ui.stat('Avg CPC', t.clk ? F.inr(t.cpc) : 'None')}${C.ui.stat('Leads', F.num(t.leads))}</div>
    ${spent != null ? html`<div class="card pad stack s8"><div class="row between small"><span class="strong">Lifetime budget</span><span class="num">${F.inr(t.spend)} of ${F.inr(c.budget)} spent (${F.pct(spent)})</span></div><div class="bar dp-budgetbar ${spent >= 80 ? 'warn' : ''}"><span style="width:${Math.min(100, spent).toFixed(1)}%"></span></div>${spent >= 80 ? html`<p class="tiny dp-warn">${icon('alert', 12)} Over 80% of the budget is spent.</p>` : ''}</div>` : ''}
    <section class="card pad stack s16"><div class="row between wrap"><h2 class="dp-h2">Performance</h2>${C.ui.seg(METRICS.map(m => [m[0], m[1]]), metric[0], 'd.a.metric')}</div>
      ${c.series.length ? chart(series, dayLabels([c]), { h: 200, label: metric[1] + ' per day', fmt: metric[0] === 'ctr' ? v => v.toFixed(1) + '%' : F.compact }) : C.ui.empty('chart', 'No delivery yet', 'Data appears once the campaign launches.')}</section>
    <div class="dp-grid2">
      <section class="card pad stack s16"><h2 class="dp-h2">Ad preview</h2>${adPreview(c)}</section>
      <section class="card pad stack s16"><h2 class="dp-h2">Settings</h2><dl class="kv"><dt>Objective</dt><dd>${c.objective}</dd><dt>Format</dt><dd>${c.format}</dd><dt>Budget</dt><dd>${F.inr(c.budget)} ${c.budgetType === 'daily' ? 'per day' : 'lifetime'}</dd><dt>Bidding</dt><dd>${c.bid}</dd><dt>Schedule</dt><dd>${F.date(c.start)} to ${c.end ? F.date(c.end) : 'no end date'}</dd>${c.form ? html`<dt>Lead form</dt><dd><a href="#/ads/forms?f=${c.form}">${C.get('leadForms', c.form)?.name}</a></dd>` : ''}<dt>Audience</dt><dd>${F.compact(est)} members${c.expand ? ', expansion on' : ''}</dd></dl>
        <div class="stack s8">${audSummary(c.audience).map(([l, v]) => html`<div class="small"><span class="muted">${l}: </span>${v.join(', ')}</div>`)}</div></section>
      <section class="card pad stack s16"><h2 class="dp-h2">Impressions by seniority</h2>${C.ui.barList(sen, { fmt: F.compact })}</section>
      <section class="card pad stack s16"><h2 class="dp-h2">Clicks by job function</h2>${C.ui.barList(fnr)}</section>
    </div>`;
  return layout('ads', '#/ads', body);
} });
C.act('d.a.one', el => setStatus([el.dataset.id], el.dataset.v));
C.act('d.a.launch', el => { const c = camp(el.dataset.id); c.status = 'active'; c.start = Date.now(); C.save(); C.audit('ads.campaign.launch', 'Launched the campaign ' + c.name); rr(); C.toast('Campaign launched'); });
C.act('d.a.cmenu', el => { const c = camp(el.dataset.id); C.menu(el, [
  { label:'Duplicate Campaign', icon:'layers', onClick: () => { const n = C.insert('campaigns', Object.assign(JSON.parse(JSON.stringify(c)), { id: undefined, name: c.name + ' Copy', status:'draft', series: [], alerted80:false, createdAt: undefined })); C.audit('ads.campaign.create', `Duplicated ${c.name} as ${n.name}`); C.toast('Draft copy created'); C.go('#/ads/campaign/' + n.id); } },
  { label:'Export Performance CSV', icon:'download', onClick: () => { download(c.name.replace(/\W+/g, '-') + '.csv', csv([['Date','Spend (INR)','Impressions','Clicks','Leads']].concat(c.series.map(s => [F.date(s.d), s.spend, s.imp, s.clk, s.leads])))); C.toast('CSV downloaded'); } },
  { sep:true },
  { label:'Delete Campaign', icon:'trash', danger:true, onClick: async () => { if (await C.confirm({ title:'Delete this campaign?', body: c.name + ' and its reporting history will be removed. This cannot be undone.', ok:'Delete Campaign', danger:true })) { C.remove('campaigns', c.id); C.audit('ads.campaign.delete', 'Deleted the campaign ' + c.name); C.toast('Campaign deleted'); C.go('#/ads'); } } },
]); });
C.act('d.a.budget', el => { const c = camp(el.dataset.id); C.dialog({ title:'Edit budget', size:'narrow', body: html`<form id="bdf" class="stack s16" data-submit="d.a.savebudget" data-id="${c.id}"><div class="field"><label for="bdt">Budget type</label>${fieldSel('type', [['daily','Daily budget'],['lifetime','Lifetime budget']], c.budgetType, 'Budget type')}</div><div class="field"><label for="bda">Amount in INR</label><input id="bda" class="input num" type="number" name="amount" min="500" step="100" value="${c.budget}" required><span class="hint">Minimum ${F.inr(500)} per day.</span></div></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="bdf">Save Budget</button>` }); });
C.act('d.a.savebudget', (f, e, d) => { const c = camp(f.dataset.id); const before = F.inr(c.budget) + (c.budgetType === 'daily' ? ' per day' : ' lifetime'); c.budget = Math.max(500, +d.amount); c.budgetType = d.type; if (c.budgetType === 'lifetime' && pct(totals(c).spend, c.budget) < 80) c.alerted80 = false; C.save();
  C.audit('ads.campaign.budget', `Changed the budget of ${c.name} from ${before} to ${F.inr(c.budget)}${c.budgetType === 'daily' ? ' per day' : ' lifetime'}`); f.closest('.scrim').querySelector('[data-close]').click(); checkBudgets(); rr(); C.toast('Budget updated'); });

/* ---------- wizard ---------- */
const WSTEPS = ['Objective','Audience','Ad Format','Budget and Schedule','Review'];
const newDraft = () => ({ id:'draft', name:'', group: C.col('campaignGroups')[0]?.id || '', objective:'Website visits', audience:{ loc:['India'], ind:[], sen:[], fn:[], size:[], skills:[] }, expand:true, format:'Single image', creative:{ intro:'', headline:'', cta:'Learn More' }, form:'', budgetType:'daily', budget:3000, bid:'Maximum delivery', start: new Date().toISOString().slice(0, 10), end:'' });
const draft = () => C.get('adDraft', 'draft') || C.insert('adDraft', newDraft());
const chipGroup = (key, vals, cur, label) => html`<fieldset class="dp-fs"><legend class="small strong">${label}</legend><div class="row wrap">${vals.map(v => html`<button type="button" class="chip" aria-pressed="${String(cur.includes(v))}" data-act="d.w.aud" data-k="${key}" data-v="${v}">${v}</button>`)}</div></fieldset>`;
const estCard = d => { const n = audienceSize(Object.assign({ expand: d.expand }, d.audience)); const [l, col] = sizeLabel(n); const fill = Math.min(100, Math.log10(Math.max(n, 10)) / 8 * 100);
  const daily = d.budgetType === 'daily' ? d.budget : d.budget / 14; const imp = Math.round(daily / 450 * 1000);
  return html`<div class="card pad stack s16 dp-est sticky" aria-live="polite"><div class="tiny strong muted">Estimated audience</div><div class="dp-big num">${n ? F.compact(n) : '0'}</div><span class="badge ${col}" style="align-self:flex-start">${l}</span><div class="bar dp-meter"><span style="width:${fill.toFixed(0)}%"></span></div>
    <p class="tiny muted">${n < 5e4 ? 'Add locations or remove attributes to reach more people.' : 'Members who match your targeting and were active in the last 30 days.'}</p>
    <div class="divider"></div><div class="stack s4"><div class="tiny strong muted">Forecast per day</div><div class="small num">${F.compact(Math.round(imp * .8))} to ${F.compact(imp)} impressions</div><div class="small num">${F.inr(daily)} spend</div></div></div>`; };
C.route('/ads/new', { title:'Create Campaign', render: (_, q) => {
  const d = draft(); const step = C.clamp(parseInt(q.step) || 1, 1, 5);
  const a = d.audience;
  let content;
  if (step === 1) content = html`<section class="card pad stack s16"><h2 class="dp-h2">What is your objective?</h2>
      <div class="dp-opts" role="radiogroup" aria-label="Objective">${OBJECTIVES.map(([o, ic, desc]) => html`<button type="button" role="radio" aria-checked="${String(d.objective === o)}" class="dp-optcard" data-act="d.w.set" data-k="objective" data-v="${o}"><span class="dp-optic">${icon(ic, 20)}</span><span class="stack s4"><span class="strong small">${o}</span><span class="tiny muted">${desc}</span></span></button>`)}</div>
      <div class="dp-fgrid two"><div class="field"><label for="wn">Campaign name</label><input id="wn" class="input" data-input="d.w.text" data-k="name" value="${d.name}" placeholder="For example, Q1 Developer Leads" maxlength="80" ${finv(d, 'name', 1)}>${ferr(d, 'name', 1)}</div>
        <div class="field"><label for="wg">Campaign group</label><select id="wg" class="select" data-change="d.w.sel" data-k="group">${C.col('campaignGroups').map(g => opt(g.id, g.name, d.group))}</select></div></div></section>`;
  if (step === 2) content = html`<section class="card pad stack s24"><div><h2 class="dp-h2">Who is your target audience?</h2><p class="small muted">The estimate updates as you add attributes.</p></div>
      ${chipGroup('loc', Object.keys(LOCS), a.loc, 'Locations (required)')}${ferr(d, 'loc', 2)}${chipGroup('ind', AD_INDS, a.ind, 'Industries')}${chipGroup('sen', SENIORITIES, a.sen, 'Seniority')}${chipGroup('fn', FUNCTIONS, a.fn, 'Job functions')}${chipGroup('size', HEADCOUNTS, a.size, 'Company size')}${chipGroup('skills', AD_SKILLS, a.skills, 'Member skills')}
      <div class="card dp-inset"><ul class="list"><li><div class="grow"><div class="small strong">Audience expansion</div><div class="tiny muted">Reach members similar to your targeting</div></div>${sw('d.w.expand', d.expand, 'Audience expansion')}</li></ul></div></section>`;
  if (step === 3) content = html`<section class="card pad stack s16"><h2 class="dp-h2">Choose an ad format</h2>
      <div class="dp-opts" role="radiogroup" aria-label="Ad format">${FORMATS.map(([o, ic, desc]) => html`<button type="button" role="radio" aria-checked="${String(d.format === o)}" class="dp-optcard" data-act="d.w.set" data-k="format" data-v="${o}"><span class="dp-optic">${icon(ic, 20)}</span><span class="stack s4"><span class="strong small">${o}</span><span class="tiny muted">${desc}</span></span></button>`)}</div></section>
    <section class="card pad stack s16"><h2 class="dp-h2">Ad content</h2><div class="dp-grid2 flat"><div class="stack s16">
      <div class="field"><label for="wi">Introductory text</label><textarea id="wi" class="textarea" rows="3" maxlength="600" data-input="d.w.cr" data-k="intro">${d.creative.intro}</textarea></div>
      <div class="field"><label for="wh">Headline</label><input id="wh" class="input" maxlength="70" data-input="d.w.cr" data-k="headline" value="${d.creative.headline}"></div>
      <div class="field"><label for="wc">Call to action</label><select id="wc" class="select" data-change="d.w.crsel" data-k="cta">${CTAS.map(x => opt(x, x, d.creative.cta))}</select></div>
      ${d.objective === 'Lead generation' ? html`<div class="field"><label for="wf">Lead gen form</label><select id="wf" class="select" ${finv(d, 'form', 3)} data-change="d.w.sel" data-k="form"><option value="">Choose a form</option>${C.col('leadForms').map(f => opt(f.id, f.name, d.form))}</select>${ferr(d, 'form', 3)}<a class="tiny" href="#/ads/forms">Manage forms</a></div>` : ''}
    </div><div class="stack s8"><div class="tiny strong muted">Preview</div>${adPreview(d)}</div></div></section>`;
  if (step === 4) content = html`<section class="card pad stack s16"><h2 class="dp-h2">Budget and schedule</h2>
      <div class="field"><span class="lbl">Budget type</span>${C.ui.seg([['daily','Daily'],['lifetime','Lifetime']], d.budgetType, 'd.w.btype')}</div>
      <div class="dp-fgrid two"><div class="field"><label for="wb">Budget in INR</label><input id="wb" class="input num" type="number" min="500" step="100" data-input="d.w.num" data-k="budget" value="${d.budget}" ${finv(d, 'budget', 4)}>${ferr(d, 'budget', 4)}<span class="hint">${d.budgetType === 'daily' ? 'Minimum ' + F.inr(500) + ' per day.' : 'Spread across the schedule.'}</span></div>
        <div class="field"><label for="wbid">Bidding</label><select id="wbid" class="select" data-change="d.w.sel" data-k="bid">${['Maximum delivery','Cost cap','Manual bidding'].map(x => opt(x, x, d.bid))}</select></div>
        <div class="field"><label for="ws">Start date</label><input id="ws" class="input" type="date" data-change="d.w.sel" data-k="start" value="${d.start}"></div>
        <div class="field"><label for="we">End date</label><input id="we" class="input" type="date" data-change="d.w.sel" data-k="end" value="${d.end}" ${finv(d, 'end', 4)}>${ferr(d, 'end', 4)}<span class="hint">${d.budgetType === 'lifetime' ? 'Required for lifetime budgets.' : 'Optional.'}</span></div></div>
      <p class="small muted">Times are in IST. You are only charged for delivered ${d.objective === 'Brand awareness' || d.objective === 'Video views' ? 'impressions' : 'clicks'}.</p></section>`;
  if (step === 5) { const n = audienceSize(Object.assign({ expand: d.expand }, a));
    content = html`<section class="card pad stack s16"><h2 class="dp-h2">Review and launch</h2>
      <dl class="kv"><dt>Name</dt><dd>${d.name || html`<span class="dp-warn">Add a name in step 1</span>`}</dd><dt>Group</dt><dd>${C.get('campaignGroups', d.group)?.name}</dd><dt>Objective</dt><dd>${d.objective}</dd><dt>Audience</dt><dd>${F.compact(n)} members</dd>${audSummary(a).map(([l, v]) => html`<dt>${l}</dt><dd>${v.join(', ')}</dd>`)}<dt>Format</dt><dd>${d.format}</dd><dt>Headline</dt><dd>${d.creative.headline || html`<span class="muted">None</span>`}</dd>${d.objective === 'Lead generation' ? html`<dt>Lead form</dt><dd>${C.get('leadForms', d.form)?.name || html`<span class="dp-warn">Choose a form in step 3</span>`}</dd>` : ''}<dt>Budget</dt><dd>${F.inr(d.budget)} ${d.budgetType === 'daily' ? 'per day' : 'lifetime'}</dd><dt>Bidding</dt><dd>${d.bid}</dd><dt>Schedule</dt><dd>${d.start ? F.date(d.start) : 'Today'} to ${d.end ? F.date(d.end) : 'no end date'}</dd></dl>
      ${wizErrors(d).length ? html`<div class="dp-errbox small" role="alert">${Object.entries(wizErrMap(d)).map(([k, e]) => html`<div class="row">${icon('alert', 14)}<span class="grow">${e}</span><a class="dp-fixlink" href="#/ads/new?step=${WIZ_FIELDS[k][0]}">Fix in ${WIZ_STEPS_LBL[WIZ_FIELDS[k][0] - 1]}</a></div>`)}</div>` : ''}</section>`; }
  const body = html`${head('Campaign Manager', 'Create campaign', html`<button class="btn" data-act="d.w.reset">Start Over</button>`)}
    <ol class="dp-wsteps" aria-label="Steps">${WSTEPS.map((s, i) => html`<li class="${i + 1 === step ? 'cur' : i + 1 < step ? 'done' : ''}"><a href="#/ads/new?step=${i + 1}" ${i + 1 === step ? raw('aria-current="step"') : ''}><span class="dp-wn num">${i + 1 < step ? icon('check', 12) : i + 1}</span><span class="dp-wl">${s}</span></a></li>`)}</ol>
    <div class="dp-wiz"><div class="stack s16">${content}
      <div class="row between dp-wnav">${step > 1 ? html`<a class="btn" href="#/ads/new?step=${step - 1}">${icon('chevL', 16)}Back</a>` : html`<a class="btn" href="#/ads">Cancel</a>`}
        <div class="row">${step === 5 ? html`<button class="btn" data-act="d.w.savedraft">Save as Draft</button><button class="btn prominent" data-act="d.w.launch">Launch Campaign</button>` : html`<button class="btn prominent" data-act="d.w.next" data-v="${step + 1}">Next${icon('chevR', 16)}</button>`}</div></div></div>
      <aside>${estCard(d)}</aside></div>`;
  return layout('ads', '#/ads/new', body);
} });
// errors keyed by field; each has the step it belongs to and the input to focus
const WIZ_STEPS_LBL = ['Objective','Audience','Ad Format','Budget and Schedule','Review'];
const WIZ_FIELDS = { name:[1, '#wn'], loc:[2, '[data-k="loc"]'], form:[3, '#wf'], budget:[4, '#wb'], end:[4, '#we'] };
const wizErrMap = d => { const e = {}; if (!d.name.trim()) e.name = 'Enter a campaign name'; if (!d.audience.loc.length) e.loc = 'Pick at least one location'; if (!(d.budget >= 500)) e.budget = 'Enter a budget of at least ' + F.inr(500);
  if (d.budgetType === 'lifetime' && !d.end) e.end = 'Add an end date for a lifetime budget'; if (d.objective === 'Lead generation' && !d.form) e.form = 'Choose a lead gen form'; return e; };
const wizErrors = d => Object.values(wizErrMap(d));
const stepErrors = (d, s) => Object.entries(wizErrMap(d)).filter(([k]) => WIZ_FIELDS[k][0] === s);
let wizShow = {};
const ferr = (d, k, step) => { const m = wizShow[step] && wizErrMap(d)[k]; return m ? html`<span class="err" id="err-${k}">${icon('alert', 12)}${m}</span>` : ''; };
const finv = (d, k, step) => wizShow[step] && wizErrMap(d)[k] ? raw(`aria-invalid="true" aria-describedby="err-${k}"`) : '';
C.act('d.w.set', el => { const d = draft(); d[el.dataset.k] = el.dataset.v; C.save(); rr(); });
C.act('d.w.sel', el => { const d = draft(); d[el.dataset.k] = el.value; C.save(); if (el.dataset.k === 'form' || el.dataset.k === 'end') return; rr(); });
C.act('d.w.text', el => { draft()[el.dataset.k] = el.value; C.save(); if (el.value.trim() && el.getAttribute('aria-invalid')) { el.removeAttribute('aria-invalid'); C.qs('#err-' + el.dataset.k)?.remove(); } });
C.act('d.w.num', el => { draft()[el.dataset.k] = +el.value; C.save(); const est = C.qs('.dp-est'); if (est) est.outerHTML = C._v(estCard(draft())); });
C.act('d.w.cr', el => { const d = draft(); d.creative[el.dataset.k] = el.value; C.save(); const p = C.qs(`[data-prev="${el.dataset.k}"]`); if (p) p.textContent = el.value || (el.dataset.k === 'intro' ? 'Your introductory text appears here.' : 'Headline'); });
C.act('d.w.crsel', el => { const d = draft(); d.creative[el.dataset.k] = el.value; C.save(); const p = C.qs(`[data-prev="${el.dataset.k}"]`); if (p) p.textContent = el.value; });
C.act('d.w.aud', el => { const d = draft(); const arr = d.audience[el.dataset.k]; const i = arr.indexOf(el.dataset.v); i > -1 ? arr.splice(i, 1) : arr.push(el.dataset.v); C.save(); rr(); C.announce('Estimated audience ' + F.compact(audienceSize(Object.assign({ expand: d.expand }, d.audience)))); });
C.act('d.w.expand', el => { draft().expand = el.checked; C.save(); rr(); });
C.act('d.w.btype', el => { draft().budgetType = el.dataset.v; C.save(); rr(); });
C.act('d.w.next', el => { const d = draft(); const cur = +el.dataset.v - 1; const errs = stepErrors(d, cur);
  if (errs.length) { wizShow[cur] = true; C.rerender(); C.announce(errs[0][1]); const f = C.qs('#main ' + WIZ_FIELDS[errs[0][0]][1]); f && f.focus(); return; }
  wizShow[cur] = false; C.go('#/ads/new?step=' + el.dataset.v); });
C.act('d.w.reset', () => { const old = C.remove('adDraft', 'draft'); C.insert('adDraft', newDraft()); C.go('#/ads/new?step=1'); C.rerender(); C.toast('Started a new campaign', () => { C.remove('adDraft', 'draft'); C.col('adDraft').unshift(old); C.save(); }); });
const fromDraft = (d, status) => {
  const c = C.insert('campaigns', { group: d.group, name: d.name.trim() || 'Untitled Campaign', objective: d.objective, status, budgetType: d.budgetType, budget: d.budget, format: d.format, audience: JSON.parse(JSON.stringify(d.audience)), expand: d.expand, bid: d.bid,
    start: d.start ? new Date(d.start).getTime() : Date.now(), end: d.end ? new Date(d.end).getTime() : null, form: d.form || null, creative: Object.assign({}, d.creative), series: [], alerted80: false });
  C.remove('adDraft', 'draft'); return c;
};
C.act('d.w.launch', () => { const d = draft(); const e = wizErrors(d); if (e.length) { wizShow[5] = true; C.rerender(); C.toast(e.length === 1 ? e[0] : F.plural(e.length, 'step') + ' need attention'); C.qs('#main .dp-errbox a')?.focus(); return; } const c = fromDraft(d, 'active'); C.audit('ads.campaign.launch', `Launched the campaign ${c.name} with a budget of ${F.inr(c.budget)}${c.budgetType === 'daily' ? ' per day' : ' lifetime'}`); C.toast('Campaign launched. Ads go into review and usually start within a few hours.'); C.go('#/ads/campaign/' + c.id); });
C.act('d.w.savedraft', () => { const c = fromDraft(draft(), 'draft'); C.audit('ads.campaign.create', 'Saved the draft campaign ' + c.name); C.toast('Saved as draft'); C.go('#/ads/campaign/' + c.id); });

/* ---------- AD2 lead gen forms ---------- */
const CRM_FIELDS = [['', 'Do not map'], ['FirstName','First Name'], ['LastName','Last Name'], ['FullName','Full Name'], ['Email','Email'], ['Phone','Phone'], ['Company','Company'], ['Title','Title'], ['City','City'], ['Country','Country'], ['Employees','Number of Employees'], ['LeadSource','Lead Source'], ['CampaignId','Campaign ID'], ['Description','Description']];
const FIELD_TYPES = { 'First name':['FirstName', u => first(u)], 'Last name':['LastName', u => u.name.split(' ').slice(1).join(' ')], 'Full name':['FullName', u => u.name], 'Email':['Email', u => emailOf(u)], 'Phone':['Phone', () => C.get('dPrefs','prefs')?.phone || ''], 'Company':['Company', u => compName(u.company)], 'Job title':['Title', u => u.title], 'City':['City', u => city(u.location)], 'Country':['Country', () => 'India'], 'Company size':['Employees', u => C.company(u.company)?.size || ''], 'Custom question':['Description', () => ''] };
const lform = id => C.get('leadForms', id);
C.route('/ads/forms', { title:'Lead Gen Forms', render: (_, q) => {
  const forms = C.col('leadForms'); const f = lform(q.f) || forms[0];
  const unmapped = f ? f.fields.filter(x => !x.crm).length : 0;
  const body = html`${head('Campaign Manager', 'Lead gen forms', html`<button class="btn prominent" data-act="d.f.new">${icon('plus', 16)}Create Form</button>`)}
    ${f ? html`<div class="dp-split">
      <nav class="card" aria-label="Forms"><ul class="list">${forms.map(x => html`<li class="${x.id === f.id ? 'dp-cur' : ''}"><a class="grow dp-rowlink" href="#/ads/forms?f=${x.id}" ${x.id === f.id ? raw('aria-current="true"') : ''}><span class="strong small" style="display:block">${x.name}</span><span class="tiny muted">${F.plural(x.subs.length, 'lead')} · ${F.plural(x.fields.length, 'field')}</span></a></li>`)}</ul></nav>
      <div class="stack s16">
        <section class="card pad stack s16"><div class="row between wrap"><h2 class="dp-h2">Form details</h2><button class="btn tinted" data-act="d.f.test" data-id="${f.id}">${icon('send', 16)}Send Test Submission</button></div>
          <div class="dp-fgrid two"><div class="field"><label for="ffn">Form name</label><input id="ffn" class="input" value="${f.name}" data-change="d.f.prop" data-id="${f.id}" data-k="name"></div><div class="field"><label for="ffh">Headline</label><input id="ffh" class="input" value="${f.headline}" data-change="d.f.prop" data-id="${f.id}" data-k="headline"></div>
            <div class="field"><label for="ffp">Privacy policy URL</label><input id="ffp" class="input" type="url" value="${f.privacy}" data-change="d.f.prop" data-id="${f.id}" data-k="privacy"></div><div class="field"><label for="fft">Thank-you message</label><input id="fft" class="input" value="${f.thanks}" data-change="d.f.prop" data-id="${f.id}" data-k="thanks"></div></div></section>
        <section class="card"><div class="hd row between wrap"><div><h2 class="dp-h2">Field mapping</h2><p class="tiny muted">Map each form field to a CRM field. ${unmapped ? html`<span class="dp-warn">${F.plural(unmapped, 'field')} not mapped.</span>` : 'All fields are mapped.'}</p></div><button class="btn sm" data-act="d.f.addfield" data-id="${f.id}" aria-haspopup="menu">${icon('plus', 14)}Add Field</button></div>
          <div class="table-wrap"><table class="tbl" style="margin-top:12px"><thead><tr><th scope="col">Form field</th><th scope="col">CRM field</th><th scope="col">Required</th><th scope="col"><span class="sr">Order and remove</span></th></tr></thead>
            <tbody>${f.fields.map((x, i) => html`<tr><td><label class="sr" for="fl${x.id}">Label for field ${i + 1}</label><input id="fl${x.id}" class="input dp-tin" value="${x.label}" data-change="d.f.field" data-id="${f.id}" data-v="${x.id}" data-k="label"><div class="tiny muted dp-ftype">${x.type}</div></td>
              <td><label class="sr" for="fc${x.id}">CRM field for ${x.label}</label><select id="fc${x.id}" class="select dp-inline-sel" data-change="d.f.field" data-id="${f.id}" data-v="${x.id}" data-k="crm">${CRM_FIELDS.map(([v, l]) => opt(v, l, x.crm))}</select></td>
              <td><input type="checkbox" class="check" data-change="d.f.field" data-id="${f.id}" data-v="${x.id}" data-k="req" ${x.req ? raw('checked') : ''} aria-label="${x.label} is required"></td>
              <td><div class="row dp-rowbtns"><button class="btn icon sm" data-act="d.f.mv" data-id="${f.id}" data-v="${x.id}" data-k="-1" aria-label="Move ${x.label} up" ${i === 0 ? raw('disabled') : ''}>${icon('arrowUp', 14)}</button><button class="btn icon sm" data-act="d.f.mv" data-id="${f.id}" data-v="${x.id}" data-k="1" aria-label="Move ${x.label} down" ${i === f.fields.length - 1 ? raw('disabled') : ''}>${icon('arrowDown', 14)}</button><button class="btn icon sm" data-act="d.f.rm" data-id="${f.id}" data-v="${x.id}" aria-label="Remove ${x.label}">${icon('trash', 14)}</button></div></td></tr>`)}</tbody></table></div></section>
        <section class="card"><div class="hd row between wrap"><div><h2 class="dp-h2">Hidden fields</h2><p class="tiny muted">Sent with every lead for tracking. Members never see these.</p></div><button class="btn sm" data-act="d.f.addhidden" data-id="${f.id}">${icon('plus', 14)}Add Hidden Field</button></div>
          ${f.hidden.length ? html`<div class="table-wrap"><table class="tbl" style="margin-top:12px"><thead><tr><th scope="col">Name</th><th scope="col">Value</th><th scope="col">CRM field</th><th scope="col"><span class="sr">Remove</span></th></tr></thead><tbody>${f.hidden.map(h => html`<tr><td><label class="sr" for="hn${h.id}">Hidden field name</label><input id="hn${h.id}" class="input dp-tin mono" value="${h.name}" data-change="d.f.hid" data-id="${f.id}" data-v="${h.id}" data-k="name"></td><td><label class="sr" for="hv${h.id}">Value for ${h.name}</label><input id="hv${h.id}" class="input dp-tin mono" value="${h.value}" data-change="d.f.hid" data-id="${f.id}" data-v="${h.id}" data-k="value"></td>
            <td><label class="sr" for="hc${h.id}">CRM field for ${h.name}</label><select id="hc${h.id}" class="select dp-inline-sel" data-change="d.f.hid" data-id="${f.id}" data-v="${h.id}" data-k="crm">${CRM_FIELDS.map(([v, l]) => opt(v, l, h.crm))}</select></td><td><button class="btn icon sm" data-act="d.f.rmhid" data-id="${f.id}" data-v="${h.id}" aria-label="Remove ${h.name}">${icon('trash', 14)}</button></td></tr>`)}</tbody></table></div>` : html`<p class="pad small muted">No hidden fields.</p>`}</section>
        <section class="card"><div class="hd row between wrap"><h2 class="dp-h2">Leads</h2>${f.subs.length ? html`<button class="btn sm" data-act="d.f.csv" data-id="${f.id}">${icon('download', 14)}Download CSV</button>` : ''}</div>
          ${f.subs.length ? html`<div class="table-wrap"><table class="tbl" style="margin-top:12px"><thead><tr><th scope="col">Submitted</th>${f.fields.slice(0, 4).map(x => html`<th scope="col">${x.label}</th>`)}<th scope="col">Source</th><th scope="col">CRM</th></tr></thead><tbody>${f.subs.slice().sort((a, b) => b.at - a.at).map(s => html`<tr><td class="num">${F.datetime(s.at)}</td>${f.fields.slice(0, 4).map(x => html`<td>${s.values[x.id] || html`<span class="muted">None</span>`}</td>`)}<td>${s.test ? html`<span class="badge">Test</span>` : camp(s.campaign)?.name || 'Campaign'}</td><td>${pill(s.crm)}</td></tr>`)}</tbody></table></div>` : C.ui.empty('doc', 'No leads yet', 'Send a test submission to check your mapping.')}</section>
      </div></div>` : html`<div class="card">${C.ui.empty('doc', 'No forms yet', 'Lead gen forms collect pre-filled details from members.', html`<button class="btn prominent" data-act="d.f.new">Create Form</button>`)}</div>`}`;
  return layout('ads', '#/ads/forms', body);
} });
C.act('d.f.new', () => { const f = C.insert('leadForms', { name:'Untitled Form', headline:'Tell us about yourself', privacy:'https://northwind.example.com/privacy', thanks:'Thanks for your interest.', fields:[{ id: C.uid('f'), label:'First name', type:'First name', crm:'FirstName', req:true }, { id: C.uid('f'), label:'Last name', type:'Last name', crm:'LastName', req:true }, { id: C.uid('f'), label:'Work email', type:'Email', crm:'Email', req:true }], hidden:[], subs:[] }); C.audit('ads.form.create', 'Created a lead gen form'); C.go('#/ads/forms?f=' + f.id); C.toast('Form created'); });
C.act('d.f.prop', el => { const f = lform(el.dataset.id); const before = f[el.dataset.k]; f[el.dataset.k] = el.value; C.save(); C.audit('ads.form.update', `Changed the ${el.dataset.k} of the form ${f.name} from "${before}" to "${el.value}"`); if (el.dataset.k === 'name') rr(); C.announce('Saved'); });
C.act('d.f.field', el => { const f = lform(el.dataset.id); const x = f.fields.find(y => y.id === el.dataset.v); const k = el.dataset.k; const before = x[k]; x[k] = el.type === 'checkbox' ? el.checked : el.value; C.save();
  if (k === 'crm') { C.audit('ads.form.mapping', `Mapped ${x.label} in ${f.name} to ${CRM_FIELDS.find(c => c[0] === x.crm)?.[1] || 'nothing'} (was ${CRM_FIELDS.find(c => c[0] === before)?.[1] || 'not mapped'})`); rr(); } C.announce('Saved'); });
C.act('d.f.hid', el => { const f = lform(el.dataset.id); const h = f.hidden.find(y => y.id === el.dataset.v); h[el.dataset.k] = el.value; C.save(); C.announce('Saved'); });
C.act('d.f.mv', el => { const f = lform(el.dataset.id); const i = f.fields.findIndex(y => y.id === el.dataset.v); const j = i + +el.dataset.k; [f.fields[i], f.fields[j]] = [f.fields[j], f.fields[i]]; C.save(); rr(); C.announce('Moved'); });
C.act('d.f.rm', el => { const f = lform(el.dataset.id); const i = f.fields.findIndex(y => y.id === el.dataset.v); const x = f.fields.splice(i, 1)[0]; C.save(); rr(); C.toast('Removed ' + x.label, () => { f.fields.splice(i, 0, x); C.save(); }); });
C.act('d.f.rmhid', el => { const f = lform(el.dataset.id); const i = f.hidden.findIndex(y => y.id === el.dataset.v); const x = f.hidden.splice(i, 1)[0]; C.save(); rr(); C.toast('Removed ' + x.name, () => { f.hidden.splice(i, 0, x); C.save(); }); });
C.act('d.f.addhidden', el => { const f = lform(el.dataset.id); f.hidden.push({ id: C.uid('h'), name:'utm_campaign', value:'', crm:'' }); C.save(); rr(); });
C.act('d.f.addfield', el => { const f = lform(el.dataset.id); C.menu(el, [{ header:'Add field' }].concat(Object.keys(FIELD_TYPES).map(t => ({ label: t, onClick: () => { f.fields.push({ id: C.uid('f'), label: t === 'Custom question' ? 'What are you looking for?' : t, type: t, crm: FIELD_TYPES[t][0], req: false }); C.save(); C.audit('ads.form.update', `Added the field ${t} to ${f.name}`); rr(); C.toast('Added ' + t); } })))); });
C.act('d.f.csv', el => { const f = lform(el.dataset.id); download(f.name.replace(/\W+/g, '-') + '-leads.csv', csv([['Submitted'].concat(f.fields.map(x => x.label), f.hidden.map(h => h.name))].concat(f.subs.map(s => [F.datetime(s.at)].concat(f.fields.map(x => s.values[x.id] || ''), f.hidden.map(h => h.value)))))); C.toast('CSV downloaded'); });
C.act('d.f.test', el => {
  const f = lform(el.dataset.id); const me = C.me();
  C.dialog({ title:'Test submission', body: html`<form id="tsf" class="stack s16" data-submit="d.f.submit" data-id="${f.id}"><div class="dp-preview stack s4"><div class="strong">${f.headline}</div><div class="tiny muted">Pre-filled from the member's profile. Edit any value.</div></div>
    ${f.fields.map(x => html`<div class="field"><label for="ts${x.id}">${x.label}${x.req ? '' : ' (optional)'}</label><input id="ts${x.id}" class="input" name="${x.id}" ${x.req ? raw('required') : ''} value="${(FIELD_TYPES[x.type] || [0, () => ''])[1](me)}"></div>`)}
    <p class="tiny muted">By submitting, the member agrees to the <a href="${f.privacy}" rel="noopener">privacy policy</a>.</p></form><div id="tsout"></div>`,
    foot: html`<button class="btn" data-close>Close</button><button class="btn prominent" form="tsf">Submit Test Lead</button>` });
});
C.act('d.f.submit', (form, e, d) => {
  const f = lform(form.dataset.id); const s = { id: C.uid('sb'), at: Date.now(), campaign: null, values: d, crm:'synced', test: true }; f.subs.push(s); C.save();
  C.audit('ads.form.test', 'Sent a test submission to ' + f.name);
  const rows = f.fields.map(x => [x.label, d[x.id] || '', CRM_FIELDS.find(c => c[0] === x.crm)?.[1] || 'Not mapped']).concat(f.hidden.map(h => [h.name + ' (hidden)', h.value, CRM_FIELDS.find(c => c[0] === h.crm)?.[1] || 'Not mapped']));
  C.qs('#tsout').innerHTML = C._v(html`<div class="stack s8" style="margin-top:16px" role="status"><div class="row">${pill('succeeded')}<span class="small">Lead delivered. This is what your CRM received:</span></div><div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Form field</th><th scope="col">Value</th><th scope="col">CRM field</th></tr></thead><tbody>${rows.map(r => html`<tr><td>${r[0]}</td><td>${r[1] || html`<span class="muted">Empty</span>`}</td><td class="${r[2] === 'Not mapped' ? 'dp-warn' : ''}">${r[2]}</td></tr>`)}</tbody></table></div></div>`);
  form.classList.add('hide'); C.qs('button[form="tsf"]').classList.add('hide'); C.rerender(); C.announce('Test lead delivered');
});

C.checkRoutes.push('#/ads', '#/ads?view=groups', '#/ads?metric=clk&sort=name&dir=asc', '#/ads?status=draft&group=cg1', '#/ads/campaign/ca3', '#/ads/campaign/ca6', '#/ads/new?step=1', '#/ads/new?step=2', '#/ads/new?step=3', '#/ads/new?step=4', '#/ads/new?step=5', '#/ads/forms', '#/ads/forms?f=lf2');

/* ======================================================================
   SETTINGS (ST1)
   ====================================================================== */
const PLAN_LABEL = { free:'Circle Basic', career:'Premium Career', business:'Premium Business', salesnav:'Sales Navigator Core', recruiter:'Recruiter Lite' };
const LANGS = [['en-IN','English (India)'],['en-GB','English (UK)'],['hi-IN','Hindi'],['ta-IN','Tamil'],['te-IN','Telugu'],['mr-IN','Marathi'],['bn-IN','Bengali'],['kn-IN','Kannada']];
const row = (title, sub, ctrl) => html`<li><div class="grow stack s4"><div class="small strong">${title}</div>${sub ? html`<div class="tiny muted">${sub}</div>` : ''}</div>${ctrl}</li>`;
const group = (title, items, foot) => html`<section class="stack s8"><h2 class="section-title">${title}</h2><div class="card"><ul class="list">${items}</ul></div>${foot ? html`<p class="tiny muted dp-gfoot">${foot}</p>` : ''}</section>`;
const setPref = (path, v, msg) => { const p = prefs(); const ks = path.split('.'); let o = p; ks.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); const before = o[ks[ks.length - 1]]; o[ks[ks.length - 1]] = v; C.save(); C.audit('settings.update', `Changed ${msg || path} from ${before === true ? 'on' : before === false ? 'off' : before} to ${v === true ? 'on' : v === false ? 'off' : v}`); };
C.route('/settings', { title:'Settings', render: (_, q) => {
  const s = ['account','security','visibility','privacy','ads','notifications','subscriptions'].includes(q.s) ? q.s : 'account';
  const p = prefs(); const titles = { account:'Account preferences', security:'Sign in and security', visibility:'Visibility', privacy:'Data privacy', ads:'Advertising data', notifications:'Notifications', subscriptions:'Subscriptions' };
  let c;
  if (s === 'account') c = html`
    ${group('Display', html`${row('Appearance', 'Automatic follows your device setting', C.ui.seg([['light','Light'],['dark','Dark'],['system','Automatic']], C.theme(), 'd.st.theme'))}
      ${row('Showing profile photos', 'Choose whose photos you see', html`<label class="sr" for="sph">Showing profile photos</label><select id="sph" class="select dp-inline-sel" data-change="d.st.sel" data-k="photos">${[['all','All members'],['network','My network'],['conns','My connections'],['none','No one']].map(([v, l]) => opt(v, l, p.photos))}</select>`)}`)}
    ${group('General preferences', html`${row('Language', 'The language Circle is shown in', html`<label class="sr" for="slang">Language</label><select id="slang" class="select dp-inline-sel" data-change="d.st.sel" data-k="lang">${LANGS.map(([v, l]) => opt(v, l, p.lang))}</select>`)}
      ${row('Content language', 'Posts in this language are shown first', html`<label class="sr" for="sclang">Content language</label><select id="sclang" class="select dp-inline-sel" data-change="d.st.sel" data-k="contentLang">${['English','Hindi','Tamil','Telugu','Marathi','Bengali'].map(l => opt(l, l, p.contentLang))}</select>`)}
      ${row('Autoplay videos', 'Videos play without sound until you tap them', sw('d.st.sw', p.autoplay, 'Autoplay videos', 'data-k="autoplay"'))}
      ${row('Sound effects', 'Play sounds for messages and reactions', sw('d.st.sw', p.sounds, 'Sound effects', 'data-k="sounds"'))}`, 'Dates and numbers use Indian formatting, for example ' + F.date(Date.now()) + ' and ' + F.inr(1250000) + '.')}
    ${group('Profile', html`<li class="link"><a class="grow row dp-rowlink" href="#/in/me"><span class="grow small strong">Name, location and headline</span><span class="chev">${icon('chevR', 16)}</span></a></li><li class="link"><a class="grow row dp-rowlink" href="#/premium"><span class="grow small strong">Premium features</span><span class="chev">${icon('chevR', 16)}</span></a></li>`)}`;
  if (s === 'security') { const ss = C.col('sessions'); const pk = C.col('passkeys');
    c = html`${group('Account access', html`${row('Email address', p.email, html`<button class="btn sm" data-act="d.st.email">Change</button>`)}${row('Phone number', p.phone, html`<button class="btn sm" data-act="d.st.phone">Change</button>`)}${row('Password', 'Last changed ' + F.date(Date.now() - 120 * D), html`<button class="btn sm" data-act="d.st.password">Change Password</button>`)}`)}
    ${group('Two-step verification', row('Two-step verification', p.twoStep ? 'On, using ' + (p.twoStepMethod === 'sms' ? 'text message to ' + p.phone : 'an authenticator app') : 'Add a second step when you sign in on a new device', sw('d.st.2fa', p.twoStep, 'Two-step verification')))}
    <section class="stack s8"><div class="row between"><h2 class="section-title">Passkeys</h2></div><div class="card"><ul class="list">${pk.map(k => row(k.name, 'Added ' + F.date(k.createdAt) + ' · Last used ' + F.ago(k.lastUsed) + ' ago', html`<button class="btn sm danger" data-act="d.st.pkdel" data-id="${k.id}" aria-label="Remove passkey ${k.name}">Remove</button>`))}${pk.length ? '' : html`<li><span class="small muted">No passkeys yet.</span></li>`}<li><button class="btn sm tinted" data-act="d.st.pkadd">${icon('plus', 14)}Add Passkey</button></li></ul></div><p class="tiny muted dp-gfoot">Passkeys let you sign in with Face ID, Touch ID or your device PIN.</p></section>
    <section class="stack s8"><div class="row between wrap"><h2 class="section-title">Where you are signed in</h2>${ss.length > 1 ? html`<button class="btn sm danger" data-act="d.st.signoutall">Sign Out of All Sessions</button>` : ''}</div>
      <div class="card"><ul class="list">${ss.map(x => row(html`${x.device}${x.current ? html` <span class="badge green">This device</span>` : ''}`, x.loc + ' · ' + (x.current ? 'Active now' : 'Last active ' + F.ago(x.at) + ' ago'), x.current ? '' : html`<button class="btn sm" data-act="d.st.signout" data-id="${x.id}" aria-label="Sign out of ${x.device}">Sign Out</button>`))}</ul></div></section>`; }
  if (s === 'visibility') c = html`
    <section class="stack s8"><h2 class="section-title">Profile viewing options</h2><div class="card"><ul class="list" role="radiogroup" aria-label="Profile viewing mode">${[['full','Your name and headline','Others see that you viewed their profile.'],['semi','Private profile characteristics','Shown as, for example, "Someone at Northwind Labs".'],['private','Private mode','Fully private. You will not see who viewed your profile either.']].map(([v, l, d]) => html`<li><label class="row grow dp-radio"><input type="radio" class="check" name="viewMode" value="${v}" data-change="d.st.radio" data-k="viewMode" ${p.viewMode === v ? raw('checked') : ''}><span class="stack s4"><span class="small strong">${l}</span><span class="tiny muted">${d}</span></span></label></li>`)}</ul></div></section>
    ${group('Your network', html`${row('Connections visible to your connections', 'When off, only you can see your connections list', sw('d.st.sw', p.showConns, 'Connections visible to your connections', 'data-k="showConns"'))}
      ${row('Who can see your email address', '', html`<label class="sr" for="sev">Who can see your email address</label><select id="sev" class="select dp-inline-sel" data-change="d.st.sel" data-k="emailVis">${[['me','Only you'],['conns','1st-degree connections'],['network','1st and 2nd degree'],['all','Anyone on Circle']].map(([v, l]) => opt(v, l, p.emailVis))}</select>`)}
      ${row('Show active status', 'Let others see when you are online', html`<label class="sr" for="sas">Show active status</label><select id="sas" class="select dp-inline-sel" data-change="d.st.sel" data-k="activeStatus">${[['conns','Your connections'],['all','All members'],['none','No one']].map(([v, l]) => opt(v, l, p.activeStatus))}</select>`)}
      ${row('Discover me by email', 'People with your email can find your profile', sw('d.st.sw', p.discoverEmail, 'Discover me by email', 'data-k="discoverEmail"'))}
      ${row('Mentions by others', 'Allow members to mention you in posts', sw('d.st.sw', p.mentions, 'Mentions by others', 'data-k="mentions"'))}`)}
    ${group('Creator mode', html`${row('Make Follow your primary button', 'Visitors who are not connected see Follow first. Manage topics on your profile.', sw('d.st.creator', !!C.me().creator, 'Make Follow your primary button'))}`)}`;
  if (s === 'privacy') { const reqs = C.col('dataRequests');
    c = html`<section class="stack s8"><h2 class="section-title">Download your data</h2><div class="card pad stack s16"><p class="small">Get a copy of your profile, connections, messages, posts and activity. Larger archives take longer to prepare.</p>
      <form class="stack s16" data-submit="d.st.dlreq"><fieldset class="dp-fs"><legend class="small strong">What to include</legend>
        <label class="row dp-check"><input type="radio" class="check" name="scope" value="all" checked><span class="small">The full archive</span></label>
        <label class="row dp-check"><input type="radio" class="check" name="scope" value="pick"><span class="small">Only these files:</span></label>
        <div class="row wrap dp-indent">${['Profile','Connections','Messages','Posts and comments','Job applications','Learning','Ads data'].map(x => html`<label class="row dp-check"><input type="checkbox" class="check" name="files" value="${x}" checked><span class="small">${x}</span></label>`)}</div></fieldset>
        <div><button class="btn prominent">Request Archive</button></div></form></div></section>
      ${reqs.length ? html`<section class="stack s8"><h2 class="section-title">Your requests</h2><div class="card"><ul class="list">${reqs.map(r => row(r.scope === 'all' ? 'Full archive' : r.files.join(', '), 'Requested ' + F.datetime(r.createdAt), html`${pill(r.status)}${r.status === 'ready' ? html`<button class="btn sm tinted" data-act="d.st.dl" data-id="${r.id}">Download</button>` : ''}`))}</ul></div></section>` : ''}
      ${group('Other privacy controls', html`${row('Share job search activity with recruiters', 'Recruiters on Circle can see you are open to opportunities', sw('d.st.sw', !!p.otwShare, 'Share job search activity with recruiters', 'data-k="otwShare"'))}${row('Data for generative AI improvement', 'Allow Circle to use your content to improve AI features', sw('d.st.sw', !!p.aiTrain, 'Data for generative AI improvement', 'data-k="aiTrain"'))}`)}`; }
  if (s === 'ads') c = html`${group('Profile data for ad personalisation', html`${[['profile','Profile information','Location, job title, company and skills'],['interests','Interests and traits','Topics inferred from your activity'],['conns','Connections','Ads based on your network'],['companies','Companies you follow','Ads from and about companies you follow'],['demographics','Demographics','Age range and gender, if you added them']].map(([k, l, d]) => row(l, d, sw('d.st.sw', p.ads[k], l, `data-k="ads.${k}"`)))}`, 'Turning these off does not reduce the number of ads you see. It makes them less relevant.')}
    ${group('Third-party data', html`${row('Ads beyond Circle', 'Show you relevant ads on partner apps and sites', sw('d.st.sw', p.ads.thirdParty, 'Ads beyond Circle', 'data-k="ads.thirdParty"'))}${row('Audience insights for advertisers', 'Include you in aggregated audience reports', sw('d.st.sw', p.ads.audience, 'Audience insights for advertisers', 'data-k="ads.audience"'))}`)}`;
  if (s === 'notifications') { const cats = Object.keys(p.notif);
    c = html`${group('Push and in-app', html`${cats.map(k => row(k, '', sw('d.st.sw', p.notif[k].push, k + ' push notifications', `data-k="notif.${k}.push"`)))}`)}
      ${group('Email', html`${cats.map(k => row(k, '', sw('d.st.sw', p.notif[k].email, k + ' emails', `data-k="notif.${k}.email"`)))}${row('Email digest', 'A summary of what you missed', html`<label class="sr" for="sdg">Email digest</label><select id="sdg" class="select dp-inline-sel" data-change="d.st.sel" data-k="digest">${[['daily','Daily'],['weekly','Weekly'],['off','Off']].map(([v, l]) => opt(v, l, p.digest))}</select>`)}`)}`; }
  if (s === 'subscriptions') { const plan = C.plan(); const m = C.col('orgMembers').find(x => x.user === C.db.meta.meId);
    c = html`<section class="stack s8"><h2 class="section-title">Your plan</h2><div class="card pad stack s16"><div class="row between wrap"><div class="row">${plan !== 'free' ? C.ui.premium() : ''}<div><div class="strong">${PLAN_LABEL[plan] || plan}</div><div class="tiny muted">${plan === 'free' ? 'Free forever' : 'Renews on ' + F.date(Date.now() + 18 * D) + ' · ' + F.inr({ career: 1999, business: 3999, salesnav: 6499, recruiter: 8999 }[plan] || 0) + ' per month'}</div></div></div><a class="btn ${plan === 'free' ? 'prominent' : ''}" href="#/premium">${plan === 'free' ? 'Try Premium' : 'Manage Plan'}</a></div>
      <dl class="kv"><dt>InMail credits</dt><dd class="num">${C.db.meta.inmailCredits || 0} left this month</dd><dt>Payment method</dt><dd>UPI AutoPay (aarav@okbank)</dd><dt>Billing email</dt><dd>${p.email}</dd></dl></div></section>
      ${group('Seats from your organisation', html`${C.col('orgSeats').map(st => row(st.label, m?.seats?.[st.id] ? 'Assigned by Northwind Labs' : 'Not assigned', m?.seats?.[st.id] ? html`<span class="badge green">${icon('check', 12)}Active</span>` : html`<span class="badge">None</span>`))}`, 'Your admin manages these seats in the Admin Centre.')}
      ${group('Billing history', html`${[1, 2, 3].map(i => row(F.date(Date.now() - (i * 30 - 12) * D), PLAN_LABEL[plan] + ' · Paid', html`<span class="small num">${F.inr({ career: 1999, business: 3999, salesnav: 6499, recruiter: 8999 }[plan] || 0)}</span>`))}`)}`; }
  return layout('settings', '#/settings?s=' + s, html`${head('Settings', titles[s])}<div class="stack s24 dp-settings">${c}</div>`);
} });
C.act('d.st.theme', el => { const before = C.theme(); C.setTheme(el.dataset.v); C.audit('settings.appearance', `Changed appearance from ${before} to ${el.dataset.v}`); rr(); C.announce('Appearance ' + el.dataset.v); });
C.act('d.st.sel', el => { setPref(el.dataset.k, el.value, el.closest('li')?.querySelector('.strong')?.textContent); if (el.dataset.k === 'lang') document.documentElement.lang = el.value; C.toast('Saved'); });
C.act('d.st.radio', el => { setPref(el.dataset.k, el.value, 'profile viewing mode'); C.toast('Profile viewing mode updated'); });
C.act('d.st.creator', el => { const u = C.me(); u.creator = !!el.checked; C.save(); C.audit('settings.creator', 'Creator mode ' + (u.creator ? 'on' : 'off')); C.toast('Creator mode ' + (u.creator ? 'on' : 'off'), () => { u.creator = !u.creator; C.save(); }); });
C.act('d.st.sw', el => { setPref(el.dataset.k, el.checked, el.getAttribute('aria-label')); C.announce(el.getAttribute('aria-label') + (el.checked ? ' on' : ' off')); });
C.act('d.st.2fa', el => {
  const p = prefs();
  if (!el.checked) { p.twoStep = false; p.twoStepMethod = ''; C.save(); C.audit('settings.security', 'Turned off two-step verification'); rr(); C.toast('Two-step verification is off', () => { p.twoStep = true; p.twoStepMethod = 'app'; C.save(); }); return; }
  el.checked = false;
  C.dialog({ title:'Turn on two-step verification', body: html`<form id="tfa" class="stack s16" data-submit="d.st.2faon"><fieldset class="dp-fs"><legend class="small strong">Verification method</legend><label class="row dp-check"><input type="radio" class="check" name="m" value="app" checked><span class="small">Authenticator app</span></label><label class="row dp-check"><input type="radio" class="check" name="m" value="sms"><span class="small">Text message to ${p.phone}</span></label></fieldset>
    <div class="dp-preview small">Scan the code in your authenticator app, or enter the setup key <span class="mono">CRCL 4K2P 9QXM 7T3B</span>.</div>
    <div class="field"><label for="tfc">6-digit code</label><input id="tfc" class="input mono" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required placeholder="123456" autofocus><span class="hint">Any 6 digits work in this sample.</span></div></form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="tfa">Turn On</button>` });
});
C.act('d.st.2faon', (f, e, d) => { const p = prefs(); p.twoStep = true; p.twoStepMethod = d.m; C.save(); C.audit('settings.security', 'Turned on two-step verification with ' + (d.m === 'sms' ? 'text message' : 'an authenticator app')); f.closest('.scrim').querySelector('[data-close]').click(); C.toast('Two-step verification is on'); C.rerender(); });
C.act('d.st.pkadd', () => C.dialog({ title:'Add passkey', size:'narrow', body: html`<form id="pkf" class="stack s16" data-submit="d.st.pksave"><p class="small muted">Your device will ask for Face ID, Touch ID or your PIN.</p><div class="field"><label for="pkn">Passkey name</label><input id="pkn" class="input" name="name" required value="iPhone (Face ID)" autofocus></div></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="pkf">Create Passkey</button>` }));
C.act('d.st.pksave', (f, e, d) => { C.insert('passkeys', { name: d.name.trim(), lastUsed: Date.now() }); C.audit('settings.security', 'Added the passkey ' + d.name.trim()); f.closest('.scrim').querySelector('[data-close]').click(); C.toast('Passkey added'); C.rerender(); });
C.act('d.st.pkdel', async el => { const k = C.get('passkeys', el.dataset.id); if (!(await C.confirm({ title:'Remove this passkey?', body: k.name + ' will no longer sign you in. You can add it again later.', ok:'Remove Passkey', danger:true }))) return; C.remove('passkeys', k.id); C.audit('settings.security', 'Removed the passkey ' + k.name); C.toast('Passkey removed'); C.rerender(); });
C.act('d.st.signout', el => { const s = C.remove('sessions', el.dataset.id); C.audit('settings.security', `Signed out of ${s.device} in ${city(s.loc)}`); rr(); C.toast('Signed out of ' + s.device); });
C.act('d.st.signoutall', async () => { const others = C.where('sessions', s => !s.current); if (!(await C.confirm({ title:`Sign out of ${F.plural(others.length, 'session')}?`, body:'Every device except this one will need to sign in again.', ok:'Sign Out of All', danger:true }))) return;
  others.forEach(s => C.remove('sessions', s.id)); C.audit('settings.security', `Signed out of ${F.plural(others.length, 'other session')}`); C.toast('Signed out of all other sessions'); C.rerender(); });
const simpleEdit = (title, label, key, type='text') => C.dialog({ title, size:'narrow', body: html`<form id="sef" class="stack s16" data-submit="d.st.simplesave" data-k="${key}"><div class="field"><label for="sei">${label}</label><input id="sei" class="input" type="${type}" name="v" value="${prefs()[key] || ''}" required autofocus></div><p class="tiny muted">We will send a verification code to confirm the change.</p></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="sef">Save</button>` });
C.act('d.st.email', () => simpleEdit('Change Email', 'Email address', 'email', 'email'));
C.act('d.st.phone', () => simpleEdit('Change Phone Number', 'Phone number', 'phone', 'tel'));
C.act('d.st.simplesave', (f, e, d) => { setPref(f.dataset.k, d.v.trim(), f.dataset.k === 'email' ? 'email address' : 'phone number'); f.closest('.scrim').querySelector('[data-close]').click(); C.toast('Saved'); C.rerender(); });
C.act('d.st.password', () => C.dialog({ title:'Change password', size:'narrow', body: html`<form id="pwf" class="stack s16" data-submit="d.st.pwsave"><div class="field"><label for="pw0">Current password</label><input id="pw0" class="input" type="password" name="cur" required autocomplete="current-password" autofocus></div><div class="field"><label for="pw1">New password</label><input id="pw1" class="input" type="password" name="n1" required minlength="8" autocomplete="new-password"><span class="hint">At least 8 characters.</span></div><div class="field"><label for="pw2">Confirm new password</label><input id="pw2" class="input" type="password" name="n2" required minlength="8" autocomplete="new-password"></div>
  <label class="row dp-check"><input type="checkbox" class="check" name="all" checked><span class="small">Sign out of all other sessions</span></label><p id="pwerr" class="small dp-warn hide" role="alert"></p></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="pwf">Change Password</button>` }));
C.act('d.st.pwsave', (f, e, d) => { if (d.n1 !== d.n2) { const er = C.qs('#pwerr'); er.textContent = 'The new passwords do not match.'; er.classList.remove('hide'); C.qs('#pw2').setAttribute('aria-invalid', 'true'); C.qs('#pw2').focus(); return; }
  if (d.all) C.where('sessions', s => !s.current).forEach(s => C.remove('sessions', s.id)); C.audit('settings.security', 'Changed the account password' + (d.all ? ' and signed out of other sessions' : '')); f.closest('.scrim').querySelector('[data-close]').click(); C.toast('Password changed'); C.rerender(); });
C.act('d.st.dlreq', (f) => { const fd = new FormData(f); const r = C.insert('dataRequests', { scope: fd.get('scope'), files: fd.getAll('files'), status:'preparing' }); C.audit('settings.privacy', 'Requested a data archive (' + (r.scope === 'all' ? 'full archive' : r.files.join(', ')) + ')'); C.toast('Archive requested. We will tell you when it is ready.'); C.rerender();
  setTimeout(() => { r.status = 'ready'; C.save(); C.notify({ type:'data', actor:'me', text:'Your data archive is ready to download', kind:'all' }); if (onRoute('/settings')) C.rerender(); C.toast('Your data archive is ready'); }, 2500); });
C.act('d.st.dl', el => { const r = C.get('dataRequests', el.dataset.id); const me = C.me(); const pick = n => r.scope === 'all' || r.files.includes(n);
  const out = { exportedAt: new Date().toISOString(), profile: pick('Profile') ? me : undefined, connections: pick('Connections') ? C.connsOf(me.id).map(id => C.user(id)?.name) : undefined, posts: pick('Posts and comments') ? C.where('posts', p => p.author === me.id) : undefined, messages: pick('Messages') ? C.where('messages', m => m.from === me.id).length + ' messages' : undefined, applications: pick('Job applications') ? C.col('applications') : undefined };
  download('circle-data-archive.json', JSON.stringify(out, null, 2), 'application/json'); C.audit('settings.privacy', 'Downloaded the data archive'); C.toast('Download started'); });

/* ======================================================================
   ADMIN CENTRE (ADM1, ADM2)
   ====================================================================== */
const roleName = id => C.get('orgRoles', id)?.name || 'No role';
const memberName = m => m.user ? C.user(m.user)?.name : m.name || m.email;
const seatUsed = sid => C.where('orgMembers', m => m.status !== 'deactivated' && m.seats[sid]).length;
const actorName = id => C.user(id)?.name || (C.company(String(id).replace('company:', ''))?.name) || 'System';
const humanAction = a => { const s = String(a || ''); const map = { recruiter:'Recruiter', sales:'Sales Navigator', ads:'Campaign Manager', admin:'Admin', settings:'Settings', a:'Social', b:'Jobs and Messaging', c:'Pages and Learning', d:'Pro Tools' }; const seg = s.split('.'); return (map[seg[0]] || seg[0].replace(/^\w/, x => x.toUpperCase())) + (seg[1] ? ': ' + seg.slice(1).join(' ').replace(/-/g, ' ') : ''); };
const auditCat = a => String(a || '').split('.')[0];
const auditRows = q => {
  const from = q.from ? new Date(q.from + 'T00:00:00+05:30').getTime() : 0, to = q.to ? new Date(q.to + 'T23:59:59+05:30').getTime() : Infinity;
  return C.col('audit').slice().sort((a, b) => (b.at || b.createdAt) - (a.at || a.createdAt)).filter(e => (!q.actor || e.actor === q.actor) && (!q.cat || auditCat(e.action) === q.cat) && (e.at || e.createdAt) >= from && (e.at || e.createdAt) <= to && (!q.aq || (e.detail + ' ' + e.action).toLowerCase().includes(q.aq.toLowerCase())));
};
const ruleSentence = r => { const t = TRIGGERS[r.trigger] || { sentence:'When this happens', fields:[] }; const fl = k => t.fields.find(f => f[0] === k)?.[2] || k;
  const cs = r.conds.filter(c => String(c.value || '').trim()); const missingCond = cs.length < r.conds.length;
  const conds = cs.map(c => `${fl(c.field)} ${OPS.find(o => o[0] === c.op)?.[1]} ${c.field === 'spentPct' ? c.value + '%' : c.value}`).join(r.join === 'OR' ? ' or ' : ' and ');
  const as = r.actions.filter(a => a.type === 'pause' || a.type === 'notify' || String(a.value || '').trim());
  const acts = as.map(a => a.type === 'tag' ? 'add the tag ' + a.value : a.type === 'template' ? 'send the ' + (C.get('rTemplates', a.value)?.name || 'chosen') + ' template' : a.type === 'notify' ? 'notify ' + (C.user(a.value)?.name || 'me') : 'pause the campaign').join(', then ');
  return `${t.sentence}${conds ? ' and ' + conds : ''}, ${acts || 'choose an action'}.${missingCond ? ' Choose a value for each condition.' : ''}`; };
C.route('/admin', { title:'Admin Centre', render: (_, q) => {
  const tab = ['members','roles','audit','automation','export'].includes(q.tab) ? q.tab : 'members';
  const titles = { members:'Members', roles:'Roles and permissions', audit:'Audit log', automation:'Automation rules', export:'Data export' };
  let c, actions = '';
  if (tab === 'members') {
    const ms = C.col('orgMembers').filter(m => (!q.mq || (memberName(m) + ' ' + m.email).toLowerCase().includes(q.mq.toLowerCase())) && (!q.ms || m.status === q.ms));
    const roles = C.col('orgRoles');
    actions = html`<button class="btn prominent" data-act="d.ad.invite">${icon('plus', 16)}Invite Members</button>`;
    c = html`<div class="stats dp-stats">${C.col('orgSeats').map(s => html`<div class="stat"><div class="lbl">${s.label} seats</div><div class="val">${seatUsed(s.id)}<span class="dp-of"> of ${s.total}</span></div><div class="bar" style="margin-top:8px"><span style="width:${pct(seatUsed(s.id), s.total).toFixed(0)}%"></span></div></div>`)}</div>
      <div class="row between wrap dp-toolbar"><form class="dp-filter" data-submit="d.ad.mfilter" role="search"><label class="sr" for="mq">Search members</label><span class="ic">${icon('search', 16)}</span><input id="mq" class="input" type="search" name="mq" value="${q.mq || ''}" placeholder="Search by name or email"></form>
        <label class="sr" for="msf">Status</label><select id="msf" class="select dp-inline-sel" data-change="d.ad.mstatus">${[['','All statuses'],['active','Active'],['invited','Invited'],['deactivated','Deactivated']].map(([v, l]) => opt(v, l, q.ms || ''))}</select></div>
      <div class="card">${ms.length ? html`<div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">Member</th><th scope="col">Role</th>${C.col('orgSeats').map(s => html`<th scope="col" class="dp-mc">${s.id === 'salesnav' ? 'Sales Nav' : s.label}</th>`)}<th scope="col">Status</th><th scope="col"><span class="sr">Actions</span></th></tr></thead>
        <tbody>${ms.map(m => { const u = C.user(m.user); const me = m.user === C.db.meta.meId; return html`<tr class="${m.status === 'deactivated' ? 'dp-dim' : ''}"><td><div class="row">${u ? C.avatar(u, 32, { ring:false }) : html`<span class="av" style="width:32px;height:32px;background:var(--fill-2);color:var(--label-2)" aria-hidden="true">${icon('mail', 14)}</span>`}<div><div class="small strong">${memberName(m)}${me ? ' (you)' : ''}</div><div class="tiny muted">${m.email}</div></div></div></td>
          <td><label class="sr" for="mr${m.id}">Role for ${memberName(m)}</label><select id="mr${m.id}" class="select dp-inline-sel" data-change="d.ad.role" data-id="${m.id}" ${me ? raw('disabled') : ''}>${roles.map(r => opt(r.id, r.name, m.role))}</select></td>
          ${C.col('orgSeats').map(s => html`<td class="dp-mc"><input type="checkbox" class="check" data-change="d.ad.seat" data-id="${m.id}" data-v="${s.id}" ${m.seats[s.id] ? raw('checked') : ''} ${m.status === 'deactivated' ? raw('disabled') : ''} aria-label="${s.label} seat for ${memberName(m)}"></td>`)}
          <td><div class="stack s4" style="align-items:flex-start">${pill(m.status)}<span class="tiny muted dp-nowrap">${m.lastActive ? 'Active ' + F.ago(m.lastActive) + ' ago' : 'Not signed in yet'}</span></div></td><td>${me ? '' : html`<button class="btn icon sm" data-act="d.ad.mmenu" data-id="${m.id}" aria-label="Actions for ${memberName(m)}">${icon('more', 16)}</button>`}</td></tr>`; })}</tbody></table></div>`
        : C.ui.empty('users', 'No members match', 'Try another name or status.', html`<a class="btn" href="#/admin?tab=members">Clear Filters</a>`)}</div>`;
  }
  if (tab === 'roles') { const roles = C.col('orgRoles');
    actions = html`<button class="btn prominent" data-act="d.ad.newrole">${icon('plus', 16)}Create Role</button>`;
    c = html`<section class="card"><div class="hd"><h2 class="dp-h2">Permissions</h2><p class="tiny muted">Super Admin always has every permission.</p></div><div class="table-wrap"><table class="tbl dp-matrix" style="margin-top:12px"><thead><tr><th scope="col">Action</th>${roles.map(r => html`<th scope="col" class="dp-mc">${r.name}<div class="tiny muted">${F.plural(C.where('orgMembers', m => m.role === r.id).length, 'member')}</div></th>`)}</tr></thead>
        <tbody>${PERMS.map(([k, l]) => html`<tr><th scope="row" class="dp-rowh">${l}</th>${roles.map(r => html`<td class="dp-mc"><input type="checkbox" class="check" data-change="d.ad.perm" data-id="${r.id}" data-v="${k}" ${r.perms[k] ? raw('checked') : ''} ${r.system ? raw('disabled') : ''} aria-label="${r.name}: ${l}"></td>`)}</tr>`)}</tbody></table></div></section>
      <section class="card"><div class="hd"><h2 class="dp-h2">Field-level access</h2><p class="tiny muted">Controls who can see or edit sensitive fields on candidates and campaigns.</p></div><div class="table-wrap"><table class="tbl dp-matrix" style="margin-top:12px"><thead><tr><th scope="col">Field</th>${roles.map(r => html`<th scope="col" class="dp-mc">${r.name}</th>`)}</tr></thead>
        <tbody>${FIELD_PERMS.map(([k, l]) => html`<tr><th scope="row" class="dp-rowh">${l}</th>${roles.map(r => html`<td class="dp-mc"><label class="sr" for="fp${r.id}${k}">${r.name}: ${l}</label><select id="fp${r.id}${k}" class="select dp-inline-sel" data-change="d.ad.fperm" data-id="${r.id}" data-v="${k}" ${r.system ? raw('disabled') : ''}>${[['edit','Edit'],['view','View'],['hidden','Hidden']].map(([v, x]) => opt(v, x, r.fields[k]))}</select></td>`)}</tr>`)}</tbody></table></div></section>`; }
  if (tab === 'audit') { const rows = auditRows(q); const actors = [...new Set(C.col('audit').map(e => e.actor))]; const cats = [...new Set(C.col('audit').map(e => auditCat(e.action)))].sort();
    actions = html`<button class="btn" data-act="d.ad.auditcsv">${icon('download', 16)}Export CSV</button>`;
    c = html`<form class="card pad dp-fgrid dp-auditf" data-submit="d.ad.afilter" data-change="d.ad.afilterc"><div class="field"><label for="aq">Search</label><input id="aq" class="input" type="search" name="aq" value="${q.aq || ''}" placeholder="Name, campaign, rule"></div>
        <div class="field"><label for="aa">Actor</label><select id="aa" class="select" name="actor"><option value="">Anyone</option>${actors.map(a => opt(a, actorName(a), q.actor))}</select></div>
        <div class="field"><label for="ac">Area</label><select id="ac" class="select" name="cat"><option value="">All areas</option>${cats.map(a => opt(a, humanAction(a), q.cat))}</select></div>
        <div class="field dp-range"><span class="lbl" id="arl">Date range</span><div class="row wrap">${C.ui.seg([['all','All'],['7','7 Days'],['30','30 Days'],['90','90 Days'],['custom','Custom']], q.range || (q.from || q.to ? 'custom' : 'all'), 'd.ad.range')}${q.range === 'custom' || (!q.range && (q.from || q.to)) ? html`<span class="small muted">${q.from ? F.date(q.from) : 'Start'} to ${q.to ? F.date(q.to) : 'today'}</span>` : ''}</div></div>
        <input type="hidden" name="from" value="${q.from || ''}"><input type="hidden" name="to" value="${q.to || ''}"><input type="hidden" name="range" value="${q.range || ''}"></form>
      <div class="card"><div class="hd row between"><h2 class="dp-h2">${F.plural(rows.length, 'event')}</h2>${['actor','cat','from','to','aq','range'].some(k => q[k]) ? html`<a class="btn sm plain" href="#/admin?tab=audit">Clear Filters</a>` : ''}</div>
        ${rows.length ? html`<ol class="list dp-audit">${rows.slice(0, 80).map(e => { const u = C.user(e.actor); return html`<li>${u ? C.avatar(u, 32, { ring:false }) : html`<span class="dp-lic">${icon('zap', 16)}</span>`}<div class="grow stack s4"><div class="small"><span class="strong">${actorName(e.actor)}</span> ${String(e.detail || '').replace(/^\w/, x => x.toLowerCase())}</div><div class="row wrap tiny muted"><span>${ist(e.at || e.createdAt)}</span><span class="badge">${humanAction(e.action)}</span></div></div></li>`; })}</ol>${rows.length > 80 ? html`<p class="pad tiny muted">Showing the latest 80. Export CSV to see all ${rows.length}.</p>` : ''}`
        : C.ui.empty('clock', 'No events match', 'Change the filters to see more.', html`<a class="btn" href="#/admin?tab=audit">Clear Filters</a>`)}</div>`; }
  if (tab === 'automation') { const rules = C.col('automations'); const runs = C.col('automationRuns').slice().sort((a, b) => b.at - a.at);
    actions = html`<button class="btn prominent" data-act="d.ad.rule" data-id="">${icon('plus', 16)}Create Rule</button>`;
    c = html`<section class="stack s8"><h2 class="section-title">Rules</h2><div class="card">${rules.length ? html`<ul class="list dp-rules">${rules.map(r => { const n = runs.filter(x => x.rule === r.id); return html`<li><span class="dp-lic">${icon('zap', 16)}</span><div class="grow stack s4"><div class="small strong">${r.name}</div><div class="small muted">${ruleSentence(r)}</div><div class="tiny muted">${F.plural(n.length, 'run')}${n[0] ? ' · last run ' + F.ago(n[0].at) + ' ago' : ''}</div></div>
        <div class="row dp-rulebtns"><button class="btn sm" data-act="d.ad.rule" data-id="${r.id}">Edit</button><button class="btn icon sm" data-act="d.ad.rulemenu" data-id="${r.id}" aria-label="More actions for ${r.name}">${icon('more', 16)}</button></div>${sw('d.ad.ruleon', r.enabled, (r.enabled ? 'Disable ' : 'Enable ') + r.name, `data-id="${r.id}"`)}</li>`; })}</ul>`
        : C.ui.empty('zap', 'No rules yet', 'Automate repetitive work across Recruiter, Sales Navigator and Campaign Manager.', html`<button class="btn prominent" data-act="d.ad.rule" data-id="">Create Rule</button>`)}</div></section>
      <section class="stack s8"><h2 class="section-title">Run history</h2><div class="card">${runs.length ? html`<div class="table-wrap"><table class="tbl"><thead><tr><th scope="col">When</th><th scope="col">Rule</th><th scope="col">Event</th><th scope="col">Result</th><th scope="col">Status</th></tr></thead>
        <tbody>${runs.slice(0, 40).map(x => html`<tr><td class="num small dp-nowrap">${ist(x.at)}</td><td class="small">${x.ruleName}</td><td class="small dp-td-wide">${x.event}</td><td class="small dp-td-wide">${x.results.join('. ')}</td><td>${pill(x.status)}</td></tr>`)}</tbody></table></div>` : html`<p class="pad small muted">Rules have not run yet.</p>`}</div></section>`; }
  if (tab === 'export') { const ex = C.col('dExports');
    c = html`<form class="card pad stack s16" data-submit="d.ad.export"><p class="small">Export organisation data for backup, compliance or analysis. Exports are logged in the audit log.</p>
      <fieldset class="dp-fs"><legend class="small strong">Datasets</legend><div class="dp-fgrid">${[['members','Members and seats'],['audit','Audit log'],['candidates','Recruiter candidates'],['leads','Sales Navigator leads'],['campaigns','Campaign performance'],['automationRuns','Automation run history']].map(([v, l], i) => html`<label class="row dp-check"><input type="checkbox" class="check" name="ds" value="${v}" ${i < 2 ? raw('checked') : ''}><span class="small">${l}</span></label>`)}</div></fieldset>
      <div class="field"><span class="lbl">Format</span><div class="row"><label class="row dp-check"><input type="radio" class="check" name="fmt" value="csv" checked><span class="small">CSV</span></label><label class="row dp-check"><input type="radio" class="check" name="fmt" value="json"><span class="small">JSON</span></label></div></div>
      <div><button class="btn prominent">${icon('download', 16)}Export Data</button></div></form>
      ${ex.length ? html`<section class="stack s8"><h2 class="section-title">Recent exports</h2><div class="card"><ul class="list">${ex.map(x => row(x.ds.join(', '), ist(x.createdAt) + ' · ' + x.fmt.toUpperCase() + ' · ' + F.plural(x.rows, 'row'), html`<span class="badge green">Downloaded</span>`))}</ul></div></section>` : ''}`; }
  return layout('admin', '#/admin?tab=' + tab, html`${head('Admin Centre', titles[tab], actions, tab === 'members' ? 'Northwind Labs · ' + F.plural(C.col('orgMembers').length, 'member') : '')}<div class="stack s16">${c}</div>`);
} });
/* members */
C.act('d.ad.mfilter', (f, e, d) => C.setQuery({ mq: d.mq }));
C.act('d.ad.mstatus', el => C.setQuery({ ms: el.value }));
C.act('d.ad.role', el => { const m = C.get('orgMembers', el.dataset.id); const before = roleName(m.role); m.role = el.value; C.save(); C.audit('admin.member.role', `Changed the role of ${memberName(m)} from ${before} to ${roleName(m.role)}`); rr(); C.toast(`${memberName(m)} is now ${roleName(m.role)}`, () => { m.role = C.col('orgRoles').find(r => r.name === before)?.id || m.role; C.save(); }); });
C.act('d.ad.seat', el => { const m = C.get('orgMembers', el.dataset.id); const s = C.get('orgSeats', el.dataset.v);
  if (el.checked && seatUsed(s.id) >= s.total) { el.checked = false; C.toast(`No ${s.label} seats left. Unassign one or buy more seats.`); return; }
  m.seats[s.id] = el.checked; C.save(); C.audit('admin.seat', `${el.checked ? 'Assigned' : 'Removed'} a ${s.label} seat ${el.checked ? 'to' : 'from'} ${memberName(m)}`); rr(); C.announce(`${s.label} seat ${el.checked ? 'assigned' : 'removed'}`); });
C.act('d.ad.mmenu', el => { const m = C.get('orgMembers', el.dataset.id); C.menu(el, [
  ...(m.status === 'invited' ? [{ label:'Resend Invitation', icon:'mail', onClick: () => { C.audit('admin.member.invite', 'Resent the invitation to ' + m.email); C.toast('Invitation resent'); } }] : []),
  m.status === 'deactivated' ? { label:'Reactivate Member', icon:'refresh', onClick: () => { m.status = 'active'; C.save(); C.audit('admin.member.status', `Reactivated ${memberName(m)} (was Deactivated)`); rr(); C.toast('Reactivated ' + memberName(m)); } }
    : { label: m.status === 'invited' ? 'Revoke Invitation' : 'Deactivate Member', icon:'x', danger:true, onClick: () => { const prev = { status: m.status, seats: { ...m.seats } }; m.status = 'deactivated'; Object.keys(m.seats).forEach(k => m.seats[k] = false); C.save(); C.audit('admin.member.status', `Deactivated ${memberName(m)} and released their seats (was ${prev.status === 'active' ? 'Active' : 'Invited'})`); rr(); C.toast('Deactivated ' + memberName(m) + '. Seats released.', () => { m.status = prev.status; m.seats = prev.seats; C.save(); C.audit('admin.member.status', 'Restored ' + memberName(m)); }); } },
]); });
C.act('d.ad.invite', () => C.dialog({ title:'Invite members', body: html`<form id="invf" class="stack s16" data-submit="d.ad.sendinvite"><div class="field"><label for="ive">Email addresses</label><textarea id="ive" class="textarea" name="emails" rows="3" required placeholder="name@northwind.example.com, another@northwind.example.com" autofocus></textarea><span class="hint">Separate addresses with commas or new lines.</span></div>
  <div class="field"><label for="ivr">Role</label><select id="ivr" class="select" name="role">${C.col('orgRoles').filter(r => !r.system).map(r => opt(r.id, r.name, 'ro3'))}</select></div>
  <fieldset class="dp-fs"><legend class="small strong">Seats</legend>${C.col('orgSeats').map(s => html`<label class="row dp-check"><input type="checkbox" class="check" name="seat" value="${s.id}" ${s.id === 'learning' ? raw('checked') : ''}><span class="small">${s.label} <span class="muted">(${s.total - seatUsed(s.id)} available)</span></span></label>`)}</fieldset></form>`,
  foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="invf">Send Invitations</button>` }));
C.act('d.ad.sendinvite', (f) => { const fd = new FormData(f); const emails = String(fd.get('emails')).split(/[\s,;]+/).map(s => s.trim()).filter(s => /.+@.+\..+/.test(s)); if (!emails.length) { C.toast('Enter at least one valid email address'); return; }
  const seats = fd.getAll('seat'); emails.forEach(e => { const st = {}; C.col('orgSeats').forEach(s => st[s.id] = seats.includes(s.id) && seatUsed(s.id) < s.total); C.insert('orgMembers', { user:null, name: e.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, x => x.toUpperCase()), email: e, role: fd.get('role'), seats: st, status:'invited', lastActive:null }); C.audit('admin.member.invite', `Invited ${e} as ${roleName(fd.get('role'))}`); });
  f.closest('.scrim').querySelector('[data-close]').click(); C.toast(`Sent ${F.plural(emails.length, 'invitation')}`); C.rerender(); });
/* roles */
C.act('d.ad.perm', el => { const r = C.get('orgRoles', el.dataset.id); r.perms[el.dataset.v] = el.checked; C.save(); C.audit('admin.role.permission', `${el.checked ? 'Granted' : 'Removed'} "${PERMS.find(p => p[0] === el.dataset.v)[1]}" ${el.checked ? 'to' : 'from'} the ${r.name} role`); C.announce('Permission ' + (el.checked ? 'granted' : 'removed')); });
C.act('d.ad.fperm', el => { const r = C.get('orgRoles', el.dataset.id); const before = r.fields[el.dataset.v]; r.fields[el.dataset.v] = el.value; C.save(); C.audit('admin.role.field', `Changed ${FIELD_PERMS.find(p => p[0] === el.dataset.v)[1].toLowerCase()} access for ${r.name} from ${before} to ${el.value}`); C.toast('Field access updated'); });
C.act('d.ad.newrole', () => C.dialog({ title:'Create role', size:'narrow', body: html`<form id="nrf" class="stack s16" data-submit="d.ad.createrole"><div class="field"><label for="nrn">Role name</label><input id="nrn" class="input" name="name" required autofocus></div><div class="field"><label for="nrc">Start from</label><select id="nrc" class="select" name="from">${C.col('orgRoles').map(r => opt(r.id, r.name, 'ro6'))}</select></div></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="nrf">Create Role</button>` }));
C.act('d.ad.createrole', (f, e, d) => { const src = C.get('orgRoles', d.from); const r = { name: d.name.trim(), perms: { ...src.perms }, fields: { ...src.fields } }; C.col('orgRoles').push(Object.assign(r, { id: C.uid('ro'), createdAt: Date.now() })); C.save(); C.audit('admin.role.create', `Created the role ${r.name} based on ${src.name}`); f.closest('.scrim').querySelector('[data-close]').click(); C.toast('Role created'); C.rerender(); });
/* audit */
const auditQ = form => { const fd = new FormData(form); return { aq: fd.get('aq') || '', actor: fd.get('actor') || '', cat: fd.get('cat') || '', from: fd.get('from') || '', to: fd.get('to') || '', range: fd.get('range') || '' }; };
const isoDay = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
C.act('d.ad.range', el => { const v = el.dataset.v;
  if (v === 'custom') { const q = C.current.query; const today = new Date(); const months = Array.from({ length: 12 }, (_, i) => [i + 1, new Intl.DateTimeFormat('en-IN', { month:'long' }).format(new Date(2026, i, 1))]);
    const dsel = (pfx, iso, label) => { const d = iso ? new Date(iso) : today; return html`<fieldset class="dp-fs"><legend class="small strong">${label}</legend><div class="row">
      <label class="sr" for="${pfx}d">${label} day</label><select id="${pfx}d" class="select" name="${pfx}d">${Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, d.getDate()))}</select>
      <label class="sr" for="${pfx}m">${label} month</label><select id="${pfx}m" class="select" name="${pfx}m">${months.map(([v, l]) => opt(v, l, d.getMonth() + 1))}</select>
      <label class="sr" for="${pfx}y">${label} year</label><select id="${pfx}y" class="select" name="${pfx}y">${[2025, 2026, 2027].map(y => opt(y, y, d.getFullYear()))}</select></div></fieldset>`; };
    C.dialog({ title:'Custom date range', size:'narrow', body: html`<form id="crf" class="stack s16" data-submit="d.ad.customrange">${dsel('f', q.from || isoDay(Date.now() - 30 * D), 'From')}${dsel('t', q.to, 'To')}<p class="tiny muted">Dates are in IST.</p></form>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" form="crf">Apply Range</button>` });
    return; }
  C.setQuery({ range: v === 'all' ? '' : v, from: v === 'all' ? '' : isoDay(Date.now() - (+v - 1) * D), to: '' }); setTimeout(() => C.qs(`#main [data-act="d.ad.range"][data-v="${v}"]`)?.focus({ preventScroll:true }), 0); });
C.act('d.ad.customrange', (f, e, d) => { const mk = p => `${d[p + 'y']}-${String(d[p + 'm']).padStart(2, '0')}-${String(d[p + 'd']).padStart(2, '0')}`; let from = mk('f'), to = mk('t'); if (from > to) [from, to] = [to, from];
  f.closest('.scrim').querySelector('[data-close]').click(); C.setQuery({ range:'custom', from, to }); });
C.act('d.ad.afilter', f => C.setQuery(auditQ(f)));
C.act('d.ad.afilterc', (f, ev) => { if (ev.target.type === 'search') return; const n = ev.target.name; C.setQuery(auditQ(f)); setTimeout(() => C.qs(`#main [name="${n}"]`)?.focus({ preventScroll:true }), 0); });
C.act('d.ad.auditcsv', () => { const rows = auditRows(C.current.query); download('circle-audit-log.csv', csv([['When (IST)','Actor','Area','Action','Detail']].concat(rows.map(e => [ist(e.at || e.createdAt), actorName(e.actor), humanAction(e.action), e.action, e.detail])))); C.audit('admin.export', `Exported ${F.plural(rows.length, 'audit event')} to CSV`); C.toast('Audit log downloaded'); C.rerender(); });
/* export */
C.act('d.ad.export', f => { const fd = new FormData(f); const ds = fd.getAll('ds'); const fmt = fd.get('fmt'); if (!ds.length) { C.toast('Pick at least one dataset'); return; }
  const data = { members: C.col('orgMembers').map(m => ({ name: memberName(m), email: m.email, role: roleName(m.role), status: m.status, recruiter: !!m.seats.recruiter, salesNavigator: !!m.seats.salesnav, learning: !!m.seats.learning })),
    audit: C.col('audit').map(e => ({ when: ist(e.at || e.createdAt), actor: actorName(e.actor), action: e.action, detail: e.detail })),
    candidates: C.col('rProjects').flatMap(p => p.candidates.map(c => ({ project: p.name, candidate: C.user(c.user)?.name, stage: stageName(p, c.stage), rating: c.rating, source: c.source }))),
    leads: C.col('snLeads').map(l => ({ lead: C.user(l.user)?.name, company: compName(C.user(l.user)?.company), crm: l.crm, saved: F.date(l.savedAt) })),
    campaigns: C.col('campaigns').map(c => { const t = totals(c); return { campaign: c.name, status: c.status, objective: c.objective, budgetINR: c.budget, spendINR: t.spend, impressions: t.imp, clicks: t.clk, leads: t.leads }; }),
    automationRuns: C.col('automationRuns').map(r => ({ when: ist(r.at), rule: r.ruleName, event: r.event, result: r.results.join('. '), status: r.status })) };
  let rows = 0; ds.forEach(k => rows += data[k].length);
  if (fmt === 'json') download('circle-export.json', JSON.stringify(Object.fromEntries(ds.map(k => [k, data[k]])), null, 2), 'application/json');
  else ds.forEach(k => { const arr = data[k]; download('circle-' + k + '.csv', csv([Object.keys(arr[0] || { empty: '' })].concat(arr.map(o => Object.values(o))))); });
  C.insert('dExports', { ds, fmt, rows }); C.audit('admin.export', `Exported ${ds.join(', ')} as ${fmt.toUpperCase()} (${F.plural(rows, 'row')})`); C.toast('Export downloaded'); C.rerender(); });
/* automation rules */
C.act('d.ad.ruleon', el => { const r = C.get('automations', el.dataset.id); r.enabled = el.checked; C.save(); C.audit('admin.automation.update', `${r.enabled ? 'Enabled' : 'Disabled'} the automation rule ${r.name}`); C.toast(r.name + (r.enabled ? ' enabled' : ' disabled')); rr(); });
C.act('d.ad.rulemenu', el => { const id = el.dataset.id; C.menu(el, [{ label:'Test Run', icon:'play', onClick: () => runTest(id) }, { sep:true }, { label:'Delete Rule', icon:'trash', danger:true, onClick: () => delRule(id) }]); });
const delRule = id => { const arr = C.col('automations'); const i = arr.findIndex(r => r.id === id); const r = arr.splice(i, 1)[0]; C.save(); C.audit('admin.automation.delete', 'Deleted the automation rule ' + r.name); rr(); C.toast('Deleted ' + r.name, () => { arr.splice(i, 0, r); C.save(); }); };
C.act('d.ad.ruledel', el => { const arr = C.col('automations'); const i = arr.findIndex(r => r.id === el.dataset.id); const r = arr.splice(i, 1)[0]; C.save(); C.audit('admin.automation.delete', 'Deleted the automation rule ' + r.name); rr(); C.toast('Deleted ' + r.name, () => { arr.splice(i, 0, r); C.save(); }); });
const sampleCtx = r => {
  if (r.trigger === 'candidate.stage') { const p = C.col('rProjects')[0]; const c = p?.candidates[0]; if (!c) return null; const u = C.user(c.user); return { cand: c, project: p, user: c.user, summary: `${u.name} moved to ${stageName(p, c.stage)} in ${p.name}`, values:{ toStage: stageName(p, c.stage), fromStage: '', project: p.name, rating: c.rating, source: c.source } }; }
  if (r.trigger === 'lead.saved') { const l = C.col('snLeads')[0]; if (!l) return null; const u = C.user(l.user); return { lead: l, user: l.user, summary: 'Saved lead ' + u.name, values:{ seniority: seniorityOf(u.title), function: functionOf(u.title), industry: C.company(u.company)?.industry, geography: u.location, title: u.title } }; }
  if (r.trigger === 'campaign.budget80') { const c = C.col('campaigns').find(x => x.budgetType === 'lifetime') || C.col('campaigns')[0]; return { campaign: Object.assign({}, c, { name: c.name }), summary: `${c.name} budget check`, values:{ spentPct: pct(totals(c).spend, c.budget).toFixed(1), objective: c.objective, campaign: c.name } }; }
  const j = C.col('jobs')[0]; return { summary: 'New application for ' + j.title, user: 'u3', values:{ job: j.title, location: j.location, company: compName(j.company) } };
};
const runTest = id => { const r = C.get('automations', id); const ctx = sampleCtx(r); if (!ctx) { C.toast('No sample data for this trigger'); return; } const ok = ruleMatches(r, ctx.values);
  if (r.trigger === 'campaign.budget80') ctx.campaign = { name: ctx.campaign.name, status: ctx.campaign.status }; // test runs never pause real campaigns
  fire(r.trigger, Object.assign(ctx, { silent:true }), r); rr(); C.toast(`Test run logged. Conditions ${ok ? 'matched' : 'did not match'} the sample event`); };
C.act('d.ad.test', el => runTest(el.dataset.id));
C.act('d.ad.rule', el => {
  const src = el.dataset.id ? C.get('automations', el.dataset.id) : null;
  const w = src ? JSON.parse(JSON.stringify(src)) : { name:'', trigger:'candidate.stage', join:'AND', conds:[{ field:'toStage', op:'is', value:'' }], actions:[{ type:'tag', value:'' }], enabled:true };
  const valInput = (c, i) => { const p = C.col('rProjects')[0];
    if (w.trigger === 'candidate.stage' && (c.field === 'toStage' || c.field === 'fromStage')) { const names = [...new Set(C.col('rProjects').flatMap(x => x.stages.map(s => s.name)))]; return html`<select class="select" data-rb="cv" data-k="${i}" aria-label="Condition ${i + 1} value"><option value="">Choose a stage</option>${names.map(n => opt(n, n, c.value))}</select>`; }
    if (c.field === 'seniority') return html`<select class="select" data-rb="cv" data-k="${i}" aria-label="Condition ${i + 1} value">${SENIORITIES.map(n => opt(n, n, c.value))}</select>`;
    if (c.field === 'objective') return html`<select class="select" data-rb="cv" data-k="${i}" aria-label="Condition ${i + 1} value">${OBJECTIVES.map(o => opt(o[0], o[0], c.value))}</select>`;
    return html`<input class="input" data-rb="cv" data-k="${i}" value="${c.value}" aria-label="Condition ${i + 1} value" placeholder="Value">`; };
  const actVal = (a, i) => a.type === 'tag' ? html`<input class="input" data-rb="av" data-k="${i}" value="${a.value}" placeholder="Tag name" aria-label="Tag for action ${i + 1}">`
    : a.type === 'template' ? html`<select class="select" data-rb="av" data-k="${i}" aria-label="Template for action ${i + 1}"><option value="">Choose a template</option>${C.col('rTemplates').map(t => opt(t.id, t.name, a.value))}</select>`
    : a.type === 'notify' ? html`<select class="select" data-rb="av" data-k="${i}" aria-label="Person to notify for action ${i + 1}">${C.where('orgMembers', m => m.user && m.status === 'active').map(m => opt(m.user, memberName(m), a.value || 'me'))}</select>`
    : html`<span class="small muted dp-pausenote">Pauses the campaign that triggered the rule</span>`;
  const bodyFn = () => { const t = TRIGGERS[w.trigger]; return html`<div class="stack s16">
    <div class="field"><label for="rbn">Rule name</label><input id="rbn" class="input" data-rb="name" value="${w.name}" placeholder="For example, Tag finalists" required></div>
    <div class="field"><label for="rbt">When this happens</label><select id="rbt" class="select" data-rb="trigger">${Object.entries(TRIGGERS).map(([k, v]) => opt(k, v.label, w.trigger))}</select></div>
    <div class="field"><div class="row between"><span class="lbl">Only if</span>${w.conds.length > 1 ? C.ui.seg([['AND','All conditions'],['OR','Any condition']], w.join, 'd.ad.rbjoin') : ''}</div>
      <ol class="stack s8 dp-conds">${w.conds.map((c, i) => html`<li class="dp-cond"><span class="tiny strong muted dp-join">${i ? (w.join === 'OR' ? 'Or' : 'And') : 'If'}</span><select class="select" data-rb="cf" data-k="${i}" aria-label="Condition ${i + 1} field">${t.fields.map(([k, l]) => opt(k, l, c.field))}</select><select class="select" data-rb="co" data-k="${i}" aria-label="Condition ${i + 1} operator">${OPS.map(([k, l]) => opt(k, l, c.op))}</select>${valInput(c, i)}<button type="button" class="btn icon sm" data-rb="cdel" data-k="${i}" aria-label="Remove condition ${i + 1}">${icon('x', 14)}</button></li>`)}</ol>
      <div><button type="button" class="btn sm" data-rb="cadd">${icon('plus', 14)}Add Condition</button></div>${w.conds.length ? '' : html`<span class="hint">No conditions: the rule runs on every event.</span>`}</div>
    <div class="field"><span class="lbl">Do this</span><ol class="stack s8 dp-conds">${w.actions.map((a, i) => html`<li class="dp-cond act"><span class="tiny strong muted dp-join">${i ? 'Then' : 'Do'}</span><select class="select" data-rb="at" data-k="${i}" aria-label="Action ${i + 1}">${ACTIONS.filter(([k]) => k !== 'pause' || w.trigger === 'campaign.budget80').map(([k, l]) => opt(k, l, a.type))}</select>${actVal(a, i)}<button type="button" class="btn icon sm" data-rb="adel" data-k="${i}" aria-label="Remove action ${i + 1}" ${w.actions.length < 2 ? raw('disabled') : ''}>${icon('x', 14)}</button></li>`)}</ol>
      <div><button type="button" class="btn sm" data-rb="aadd">${icon('plus', 14)}Add Action</button></div></div>
    <div class="dp-preview small" aria-live="polite"><span class="tiny strong muted">Summary</span><div>${ruleSentence(w)}</div></div>
    <p id="rberr" class="small dp-warn hide" role="alert"></p></div>`; };
  C.dialog({ title: src ? 'Edit Rule' : 'Create Rule', size:'wide', body: bodyFn(), foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" data-rb="save">${src ? 'Save Rule' : 'Create Rule'}</button>`, onMount: (root, close) => {
    const bd = C.qs('.dialog-bd', root);
    const redraw = () => keepFocus(root, () => { bd.innerHTML = C._v(bodyFn()); });
    const read = e => { const el = e.target.closest('[data-rb]'); if (!el) return null; const k = +el.dataset.k; const v = el.value; const a = el.dataset.rb;
      if (a === 'name') w.name = v; if (a === 'trigger') { w.trigger = v; w.conds = []; w.actions = w.actions.filter(x => x.type !== 'pause'); if (!w.actions.length) w.actions = [{ type:'notify', value:'me' }]; }
      if (a === 'cf') { w.conds[k].field = v; w.conds[k].value = ''; } if (a === 'co') w.conds[k].op = v; if (a === 'cv') w.conds[k].value = v;
      if (a === 'at') { w.actions[k].type = v; w.actions[k].value = v === 'notify' ? 'me' : ''; } if (a === 'av') w.actions[k].value = v; return a; };
    root.addEventListener('change', e => { const a = read(e); if (a && a !== 'name' && a !== 'cv' && a !== 'av') redraw(); else if (a) C.qs('.dp-preview div', root).textContent = ruleSentence(w); });
    root.addEventListener('rbjoin', e => { w.join = e.detail; redraw(); });
    root.addEventListener('input', e => { const a = read(e); if (a) C.qs('.dp-preview div', root).textContent = ruleSentence(w); });
    root.addEventListener('click', e => { const b = e.target.closest('button[data-rb]'); if (!b) return; const k = +b.dataset.k; const a = b.dataset.rb;
      if (a === 'cadd') { w.conds.push({ field: TRIGGERS[w.trigger].fields[0][0], op:'is', value:'' }); redraw(); C.qsa('[data-rb="cf"]', root).pop()?.focus(); }
      if (a === 'cdel') { w.conds.splice(k, 1); redraw(); C.qs('[data-rb="cadd"]', root).focus(); }
      if (a === 'aadd') { w.actions.push({ type:'notify', value:'me' }); redraw(); C.qsa('[data-rb="at"]', root).pop()?.focus(); }
      if (a === 'adel') { w.actions.splice(k, 1); redraw(); C.qs('[data-rb="aadd"]', root).focus(); }
      if (a === 'save') { const err = !w.name.trim() ? 'Give the rule a name.' : w.conds.some(c => !String(c.value).trim()) ? 'Fill in a value for every condition.' : w.actions.some(x => (x.type === 'tag' || x.type === 'template') && !x.value) ? 'Complete every action.' : '';
        if (err) { const er = C.qs('#rberr', root); er.textContent = err; er.classList.remove('hide'); return; }
        if (src) { Object.assign(src, w, { updatedAt: Date.now() }); C.save(); C.audit('admin.automation.update', `Updated the automation rule ${w.name}: ${ruleSentence(w)}`); }
        else { C.insert('automations', w); C.audit('admin.automation.create', `Created the automation rule ${w.name}: ${ruleSentence(w)}`); }
        close(); C.toast(src ? 'Rule saved' : 'Rule created'); C.rerender(); } });
  } });
});
C.act('d.ad.rbjoin', el => { /* handled inside rule dialog via seg buttons */ const root = el.closest('.dialog'); if (!root) return; root.dispatchEvent(new CustomEvent('rbjoin', { detail: el.dataset.v })); });

C.checkRoutes.push('#/settings', '#/settings?s=security', '#/settings?s=visibility', '#/settings?s=privacy', '#/settings?s=ads', '#/settings?s=notifications', '#/settings?s=subscriptions',
  '#/admin', '#/admin?tab=roles', '#/admin?tab=audit', '#/admin?tab=audit&cat=recruiter', '#/admin?tab=automation', '#/admin?tab=export', '#/admin?tab=members&mq=zzzz');
})();
