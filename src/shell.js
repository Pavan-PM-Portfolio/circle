/* Circle shell - OWNER: Lead. Top glass bar, search typeahead, Me menu, For Business launcher, mobile tab bar. */
(function(){
'use strict';
const { html, icon } = C;
const PRIMARY = [
  ['#/feed','Home','home','feed'],
  ['#/mynetwork','My Network','users','network'],
  ['#/jobs','Jobs','briefcase','jobs'],
  ['#/messaging','Messaging','message','messages'],
  ['#/notifications','Notifications','bell','notifications'],
];
const count = name => { try { return C.badges[name] ? C.badges[name]() : 0; } catch (e) { return 0; } };
const dot = n => n ? html`<span class="dot num" aria-hidden="true">${n > 99 ? '99+' : n}</span>` : '';
const isCur = (href, path) => path === href.slice(1) || path.startsWith(href.slice(1) + '/');

C.shell = {
  mount(){
    document.body.innerHTML = `
      <a class="skip" href="#main" onclick="event.preventDefault();document.getElementById('main').focus()">Skip to content</a>
      <header class="topbar" role="banner"><div class="topbar-in" id="topbar"></div></header>
      <main id="main" tabindex="-1"></main>
      <nav class="tabbar" id="tabbar" aria-label="Primary"></nav>
      <div class="toasts" id="toasts" aria-live="polite"></div>
      <div id="live" class="sr" aria-live="polite" role="status"></div>`;
    this.update(C.parse().path);
  },
  update(path){
    const me = C.me();
    const tb = C.qs('#topbar');
    const keepQ = C.qs('#gsearch')?.value || '';
    const focused = document.activeElement?.id === 'gsearch';
    tb.innerHTML = C._v(html`
      <a class="brand" href="#/feed" aria-label="Circle home"><span class="brand-mark"><span></span></span><span class="brand-name">Circle</span></a>
      <form class="search" role="search" data-submit="shell.search" autocomplete="off">
        <span class="ic">${icon('search', 18)}</span>
        <label class="sr" for="gsearch">Search</label>
        <input id="gsearch" name="q" type="search" placeholder="Search" value="${keepQ}" role="combobox" aria-expanded="false" aria-controls="typeahead" aria-autocomplete="list" data-input="shell.type">
        <div id="typeahead" class="typeahead hide" role="listbox"></div>
      </form>
      <nav class="nav" aria-label="Primary">
        ${PRIMARY.map(([href, label, ic, b]) => html`<a class="desk" href="${href}" ${isCur(href, path) ? C.raw('aria-current="page"') : ''} aria-label="${label}${count(b) ? ', ' + count(b) + ' new' : ''}">${icon(ic, 22)}<span class="lbl">${label}</span>${dot(count(b))}</a>`)}
        <a class="mobile-only" href="#/messaging" aria-label="Messaging">${icon('message', 22)}${dot(count('messages'))}</a>
        <button type="button" data-act="shell.me" aria-haspopup="menu" aria-label="Me">${C.avatar(me, 24, { ring:false })}<span class="lbl">Me ${C.raw('&#x25BE;')}</span></button>
        <span class="sep desk" aria-hidden="true"></span>
        <button type="button" class="desk-biz" data-act="shell.biz" aria-haspopup="menu" aria-label="For Business">${icon('grid', 22)}<span class="lbl">For Business</span></button>
      </nav>`);
    if (focused) { const i = C.qs('#gsearch'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    C.qs('#tabbar').innerHTML = C._v(html`
      ${[PRIMARY[0], PRIMARY[1], ['#/post','Post','plus','none'], PRIMARY[4], PRIMARY[2]].map(([href, label, ic, b]) => html`<a href="${href === '#/post' ? '#/feed?compose=1' : href}" ${isCur(href, path) ? C.raw('aria-current="page"') : ''}>${icon(ic, 22)}<span>${label}</span>${b !== 'none' ? dot(count(b)) : ''}</a>`)}`);
  },
};

/* search typeahead */
let taIdx = -1;
const results = q => {
  q = q.trim().toLowerCase(); if (!q) return [];
  const ppl = C.col('users').filter(u => u.id !== 'me' && (u.name.toLowerCase().includes(q) || (u.headline || '').toLowerCase().includes(q))).slice(0, 4)
    .map(u => ({ href:'#/in/' + u.id, title:u.name, sub:u.headline, av:C.avatar(u, 32, { ring:false }) }));
  const cos = C.col('companies').filter(c => c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)).slice(0, 2)
    .map(c => ({ href:'#/company/' + c.id, title:c.name, sub:'Company | ' + c.industry, av:C.avatar(c, 32) }));
  const js = C.col('jobs').filter(j => j.title.toLowerCase().includes(q)).slice(0, 2)
    .map(j => ({ href:'#/jobs/view/' + j.id, title:j.title, sub:'Job | ' + (C.company(j.company)?.name || ''), av:C.raw(`<span class="av sq" style="width:32px;height:32px;background:var(--fill-2);color:var(--label-2)">${C.icon('briefcase', 16)}</span>`) }));
  return [...ppl, ...cos, ...js];
};
C.act('shell.type', (el) => {
  const box = C.qs('#typeahead'); const r = results(el.value); taIdx = -1;
  if (!el.value.trim()) { box.classList.add('hide'); el.setAttribute('aria-expanded', 'false'); return; }
  box.innerHTML = C._v(html`${r.map((x, i) => html`<a id="ta${i}" role="option" href="${x.href}">${x.av}<span class="grow"><span class="strong ellipsis" style="display:block">${x.title}</span><span class="tiny muted ellipsis" style="display:block">${x.sub}</span></span></a>`)}
    <a role="option" id="ta${r.length}" href="#/search?q=${encodeURIComponent(el.value)}">${icon('search', 18)}<span class="strong">See all results for "${el.value}"</span></a>`);
  box.classList.remove('hide'); el.setAttribute('aria-expanded', 'true');
  C.announce(r.length + ' suggestions');
});
document.addEventListener('keydown', e => {
  if (e.target.id !== 'gsearch') return;
  const box = C.qs('#typeahead'); const opts = C.qsa('[role=option]', box);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!opts.length) return; e.preventDefault(); taIdx = (taIdx + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; opts.forEach((o, i) => o.setAttribute('aria-selected', String(i === taIdx))); e.target.setAttribute('aria-activedescendant', opts[taIdx].id); }
  if (e.key === 'Enter' && taIdx > -1 && opts[taIdx]) { e.preventDefault(); location.hash = opts[taIdx].getAttribute('href'); box.classList.add('hide'); e.target.blur(); }
  if (e.key === 'Escape') { box.classList.add('hide'); }
});
document.addEventListener('mousedown', e => { if (!e.target.closest('.search')) C.qs('#typeahead')?.classList.add('hide'); });
C.act('shell.search', (form, ev, data) => { C.qs('#typeahead').classList.add('hide'); C.go('#/search?q=' + encodeURIComponent(data.q || '')); });
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); C.qs('#gsearch')?.focus(); } if (e.key === '/' && !e.target.closest('input,textarea,[contenteditable]')) { e.preventDefault(); C.qs('#gsearch')?.focus(); } });

/* Me menu */
C.act('shell.me', el => {
  const t = C.theme();
  C.menu(el, [
    { header: C.me().name },
    { label:'View profile', icon:'user', href:'#/in/me' },
    { label:'Premium', icon:'crown', href:'#/premium' },
    { sep:true },
    { label:'Settings and privacy', icon:'settings', href:'#/settings' },
    { label:'Analytics', icon:'chart', href:'#/analytics' },
    { label:'Saved items', icon:'bookmark', href:'#/saved' },
    { label:'My jobs', icon:'briefcase', href:'#/my-items/jobs' },
    { sep:true },
    { label: t === 'dark' ? 'Light appearance' : 'Dark appearance', icon: t === 'dark' ? 'sun' : 'moon', onClick: () => C.setTheme(t === 'dark' ? 'light' : 'dark') },
    { label:'Reset sample data', icon:'refresh', onClick: async () => { if (await C.confirm({ title:'Reset sample data?', body:'Your posts, messages and changes in this browser will be replaced with fresh sample data.', ok:'Reset data', danger:true })) C.reset(); } },
  ]);
});

/* For Business launcher */
C.act('shell.biz', el => {
  const groups = {};
  C.tools.forEach(t => (groups[t.group || 'Tools'] = groups[t.group || 'Tools'] || []).push(t));
  const items = [];
  Object.entries(groups).forEach(([g, ts], i) => { if (i) items.push({ sep:true }); items.push({ header:g }); ts.forEach(t => items.push({ label:t.label, icon:t.icon, href:t.href })); });
  items.push({ sep:true }, { label:'All business tools', icon:'grid', href:'#/business' });
  C.menu(el, items);
});
C.route('/business', { title:'For Business', render: () => {
  const groups = {}; C.tools.forEach(t => (groups[t.group || 'Tools'] = groups[t.group || 'Tools'] || []).push(t));
  return html`<div class="page-head"><div><div class="eyebrow">Circle for Business</div><h1>Tools for hiring, selling, marketing and learning</h1></div></div>
  <div class="stack s24">${Object.entries(groups).map(([g, ts]) => html`<section><h2 class="section-title">${g}</h2>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px">${ts.map(t => html`<a class="card pad" href="${t.href}" style="text-decoration:none;color:inherit;display:flex;gap:14px;align-items:flex-start">
      <span class="av sq" style="width:44px;height:44px;background:var(--accent-tint);color:var(--accent-text)">${icon(t.icon, 22)}</span>
      <span class="stack s4"><span class="strong">${t.label}</span><span class="small muted">${t.desc || ''}</span></span></a>`)}</div></section>`)}</div>`;
} });

C.route('/404', { title:'Page not found', render: () => html`<h1 class="sr">Page not found</h1><div class="card">${C.ui.empty('search', 'This page does not exist', 'Check the link, or head back to your feed.', html`<a class="btn prominent" href="#/feed">Go to feed</a>`)}</div>` });
addEventListener('resize', C.debounce(() => C.shell.update(C.parse().path), 150));
})();
