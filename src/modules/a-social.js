/* Circle - Engineer A: feed, posts, profile, network, notifications, hashtags, saved. OWNER: Engineer A */
(function(){
'use strict';
const { html, icon } = C;
const D = 864e5, H = 36e5;
const meId = () => C.db.meta.meId;
const A = () => { const m = C.db.meta; m.a = m.a || {}; const a = m.a;
  a.mutedTypes = a.mutedTypes || []; a.unfollowed = a.unfollowed || []; a.cLikes = a.cLikes || {}; a.dismissed = a.dismissed || []; return a; };
const plural = C.fmt.plural;
const months = new Intl.DateTimeFormat('en-IN', { month:'short', year:'numeric' });
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const myDialogs = new Set();
const dialog = (o) => { const d = C.dialog(Object.assign({}, o, { onClose: (r) => { myDialogs.delete(d); o.onClose && o.onClose(r); } })); d._t = performance.now(); myDialogs.add(d); return d; };
window.addEventListener('hashchange', (ev) => { [...myDialogs].forEach(d => { if (d._t >= ev.timeStamp) return; try { d.close(); } catch (e) {} myDialogs.delete(d); }); C.qsa('.a-pop').forEach(p => p.remove()); });
const copy = (t) => { try { navigator.clipboard && navigator.clipboard.writeText(t).catch(() => {}); } catch (e) {} };
const linkOf = h => location.href.split('#')[0] + h;
const openChat = (ids, opt) => { if (C.openChat) C.openChat(ids, opt || {}); else C.go('#/messaging'); };

/* ---------- seed (also applied lazily to older stores) ---------- */
function seedA(db, rnd){
  const now = Date.now(); const users = db.users; const pick = a => a[Math.floor(rnd() * a.length)];
  const recTexts = [
    'Aarav is the rare PM who writes the clearest problem statements I have read. He made our platform team faster by saying no to the right things.',
    'I worked with Aarav on the onboarding rewrite. He listens first, frames the bet, and then gets out of the way. Any team would be lucky to have him.',
    'Aarav brought calm and structure to a launch that had neither. Data-driven, kind and relentlessly focused on customers.',
    'A thoughtful partner across design and engineering. Ships with craft and gives credit generously.',
  ];
  const rel = ['managed Aarav directly','worked with Aarav on the same team','was senior to Aarav but did not manage directly','worked with Aarav but on different teams'];
  db.recommendations = [
    ...['u2','u5','u9'].map((f, i) => ({ id:'rec' + i, from:f, to:'me', relation: rel[i], text: recTexts[i], createdAt: now - (40 + i * 90) * D, hidden:false })),
    { id:'rec_g1', from:'me', to:'u3', relation:'worked with Ananya on the same team', text:'Ananya turns ambiguous operations problems into systems that run themselves. A superb planner and a generous teammate.', createdAt: now - 70 * D, hidden:false },
    ...users.slice(1, 20).map((u, i) => ({ id:'recx' + i, from: users[1 + ((i * 3 + 5) % 40)].id, to:u.id, relation:'worked with ' + u.name.split(' ')[0] + ' on the same team', text: recTexts[(i + 3) % recTexts.length].replace(/Aarav/g, u.name.split(' ')[0]).replace(/\bhim\b/g, 'them').replace(/\bHe\b/g, 'They').replace(/\bhe\b/g, 'they'), createdAt: now - (20 + i * 11) * D, hidden:false })),
  ];
  db.endorsements = db.endorsements || []; db.blocks = db.blocks || []; db.reports = db.reports || []; db.recRequests = db.recRequests || [];
  db.follows = db.follows || [];
  users.slice(8, 22).forEach((u, i) => db.follows.push({ id:'fme' + i, from:u.id, to:'me', createdAt: now - i * 3 * D }));
  ['#productmanagement', '#ai'].forEach((t, i) => db.follows.push({ id:'fh' + i, from:'me', to:t, createdAt: now - 30 * D }));
  const cos = db.companies.map(c => c.id);
  for (let i = 0; i < 150; i++) { const day = 9 + Math.pow(rnd(), 1.4) * 356; const u = pick(users.slice(1));
    db.profileViews.push({ id:'pva' + i, viewer: u.id, at: now - day * D, anon: rnd() < .12, anonCompany: pick(cos) }); }
  db.profileViews.slice(0, 24).forEach((v, i) => { if (i % 9 === 4) { v.anon = true; v.anonCompany = pick(cos); } });
  db.meta.a = Object.assign(db.meta.a || {}, { seeded: 1 });
}
C.seedExtra.push((db, rnd) => seedA(db, rnd));
const ensure = () => { if (!C.db.meta.a || !C.db.meta.a.seeded) { let s = 7; seedA(C.db, () => (s = (s * 16807) % 2147483647) / 2147483647); C.save(); } publishDue(); };
const publishDue = () => { const now = Date.now(); C.col('posts').forEach(p => { if (p.scheduledAt && p.scheduledAt <= now) { p.createdAt = p.scheduledAt; delete p.scheduledAt; C.save(); } }); };

/* ---------- people helpers ---------- */
const isBlocked = id => C.col('blocks').some(b => b.user === id);
const pendingOut = id => C.col('invitations').find(i => i.from === meId() && i.to === id && i.status === 'pending');
const pendingIn = id => C.col('invitations').find(i => i.to === meId() && i.from === id && i.status === 'pending');
const followingUser = id => C.follows(id) || (C.isConn(meId(), id) && !A().unfollowed.includes(id));
const setFollow = (id, on) => {
  const f = C.col('follows').find(f => f.from === meId() && f.to === id);
  const un = A().unfollowed;
  if (on) { if (!f) C.insert('follows', { from: meId(), to: id }); const k = un.indexOf(id); if (k > -1) un.splice(k, 1); }
  else { if (f) C.remove('follows', f.id); if (!un.includes(id)) un.push(id); }
  C.save();
};
const firstName = u => (u?.name || '').split(' ')[0];
const author = p => {
  if (!p) return null; const a = p.author || '';
  if (a.startsWith('company:')) { const c = C.company(a.slice(8)); return c && Object.assign({}, c, { href:'#/company/' + c.id, sub: C.fmt.compact(c.followers) + ' followers', isCo:true, key:c.id }); }
  const u = C.user(a); return u && Object.assign({}, u, { href:'#/in/' + u.id, sub: u.headline, key: u.id });
};
const isMine = p => p.author === meId();
const connCount = id => C.connsOf(id).length;
const connLabel = n => n > 500 ? '500+ connections' : plural(n, 'connection');
const mutualLine = (id, max=1) => { const m = C.mutuals(id); if (!m.length) return ''; const n = C.user(m[0]);
  return m.length === 1 ? n.name + ' is a mutual connection' : n.name + ' and ' + plural(m.length - 1, 'other mutual connection'); };

/* ---------- rich text: #hashtags, @[Name](id) mentions, links ---------- */
const TOK = /(#[A-Za-z][\w]*|@\[[^\]]+\]\([\w:]+\)|https?:\/\/[^\s]+)/g;
const richText = t => C.raw(String(t || '').split(TOK).map((s, i) => {
  if (i % 2 === 0) return C.esc(s);
  if (s[0] === '#') return `<a href="#/hashtag/${encodeURIComponent(s.slice(1).toLowerCase())}">${C.esc(s)}</a>`;
  if (s[0] === '@') { const m = s.match(/^@\[([^\]]+)\]\(([\w:]+)\)$/); const href = m[2].startsWith('company:') ? '#/company/' + m[2].slice(8) : '#/in/' + m[2]; return `<a class="a-mention" href="${href}">${C.esc(m[1])}</a>`; }
  return `<a href="${C.esc(s)}" target="_blank" rel="noopener noreferrer">${C.esc(s.replace(/^https?:\/\//, ''))}</a>`;
}).join(''));
const plainText = t => String(t || '').replace(/@\[([^\]]+)\]\([\w:]+\)/g, '$1');
const tagsOf = t => [...new Set((String(t || '').match(/#[A-Za-z]\w*/g) || []).map(s => s.slice(1).toLowerCase()))];
const postTags = p => [...new Set([...(p.hashtags || []), ...tagsOf(p.text)])];

/* ---------- mention autocomplete for any textarea[data-mention] ---------- */
let mPop = null, mIdx = 0, mEl = null, mList = [];
const mClose = () => { mPop && mPop.remove(); mPop = null; mEl && mEl.setAttribute('aria-expanded', 'false'); };
const mCandidates = q => { q = q.toLowerCase(); const conns = new Set(C.connsOf(meId()));
  return C.col('users').filter(u => u.id !== meId() && !isBlocked(u.id) && u.name.toLowerCase().split(' ').some(w => w.startsWith(q)))
    .sort((a, b) => (conns.has(b.id) - conns.has(a.id)) || a.name.localeCompare(b.name)).slice(0, 6); };
const mDraw = () => {
  if (!mPop) { mPop = document.createElement('div'); mPop.className = 'popover a-pop a-mpop'; mPop.setAttribute('role', 'listbox'); mPop.id = 'a-mpop'; document.body.appendChild(mPop);
    mPop.addEventListener('mousedown', e => { const b = e.target.closest('[data-u]'); if (b) { e.preventDefault(); mPick(+b.dataset.u); } }); }
  mPop.innerHTML = C._v(mList.map((u, i) => html`<div class="mi" role="option" id="a-mo${i}" data-u="${i}" aria-selected="${String(i === mIdx)}">${C.avatar(u, 24, { ring:false })}<span class="grow ellipsis"><span class="strong">${u.name}</span> <span class="tiny muted">${C.degreeLabel(u.id)}</span></span></div>`));
  const r = mEl.getBoundingClientRect(); const pw = Math.min(300, innerWidth - 16);
  mPop.style.width = pw + 'px'; mPop.style.left = Math.max(8, Math.min(r.left, innerWidth - pw - 8)) + 'px';
  const ph = mPop.offsetHeight; mPop.style.top = (r.bottom + 6 + ph > innerHeight ? Math.max(8, r.top - ph - 6) : r.bottom + 6) + 'px';
  mEl.setAttribute('aria-expanded', 'true'); mEl.setAttribute('aria-controls', 'a-mpop'); mEl.setAttribute('aria-activedescendant', 'a-mo' + mIdx);
};
const mPick = i => { const u = mList[i]; if (!u || !mEl) return; const pos = mEl.selectionStart; const before = mEl.value.slice(0, pos).replace(/@([\w]*)$/, '@' + u.name + ' ');
  mEl.value = before + mEl.value.slice(pos); mEl._mentions = Object.assign(mEl._mentions || {}, { [u.name]: u.id }); mEl.setSelectionRange(before.length, before.length); mClose(); mEl.focus(); mEl.dispatchEvent(new Event('input', { bubbles:true })); };
document.addEventListener('input', e => { const el = e.target; if (!el.matches || !el.matches('textarea[data-mention]')) return;
  const m = el.value.slice(0, el.selectionStart).match(/(?:^|\s)@([\w]{0,20})$/);
  if (!m) { if (mEl === el) mClose(); return; } mEl = el; mList = mCandidates(m[1]); mIdx = 0; if (!mList.length) return mClose(); mDraw(); });
document.addEventListener('keydown', e => { if (!mPop || e.target !== mEl) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mIdx = (mIdx + (e.key === 'ArrowDown' ? 1 : -1) + mList.length) % mList.length; mDraw(); }
  else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); mPick(mIdx); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); mClose(); } }, true);
document.addEventListener('focusout', e => { if (e.target === mEl) setTimeout(() => { if (document.activeElement !== mEl) mClose(); }, 120); });
const encodeMentions = (el) => { let t = el.value; const m = el._mentions || {}; Object.keys(m).sort((a, b) => b.length - a.length).forEach(n => { t = t.split('@' + n).join('@[' + n + '](' + m[n] + ')'); }); return t.trim(); };

/* ---------- reactions ---------- */
const RX = [['like','Like','thumb','var(--accent)'],['celebrate','Celebrate','party','var(--green-fill)'],['support','Support','hands','var(--purple)'],['love','Love','heart','var(--red-fill)'],['insightful','Insightful','bulb','var(--orange-fill)'],['funny','Funny','smile','var(--teal)']];
const RXM = Object.fromEntries(RX.map(r => [r[0], r]));
const rxBadge = (t, s=18) => { const r = RXM[t] || RX[0]; return html`<span class="a-rx" style="background:${r[3]};width:${s}px;height:${s}px" aria-hidden="true">${icon(r[2], Math.round(s * .62))}</span>`; };
const rxTotal = p => Object.keys(p.reactions || {}).length + (p.reactCountExtra || 0);
const rxCounts = p => { const c = {}; Object.values(p.reactions || {}).forEach(t => c[t] = (c[t] || 0) + 1); if (p.reactCountExtra) c.like = (c.like || 0) + Math.round(p.reactCountExtra * .7), RX.slice(1).forEach(([t], i) => { const share = Math.round(p.reactCountExtra * [.12, .08, .04, .04, .02][i]); if (share) c[t] = (c[t] || 0) + share; }); return c; };
const setReaction = (p, t) => { p.reactions = p.reactions || {}; const prev = p.reactions[meId()];
  if (t) p.reactions[meId()] = t; else delete p.reactions[meId()]; C.save(); return prev; };

/* ---------- counts ---------- */
const cmtsOf = id => C.where('comments', c => c.post === id && !isBlocked(c.author));
const repostsOf = p => (p.reposts || 0);

/* ---------- media blocks ---------- */
const mediaBlock = p => {
  const m = p.media;
  if (m && m.kind === 'image') return html`<div class="a-img" style="--h:${m.hue || 210}" role="img" aria-label="${m.caption || 'Photo'}"><span class="a-img-ic">${icon('image', 28)}</span><span class="a-img-cap small">${m.caption || 'Photo'}</span></div>`;
  if (m && m.kind === 'doc') return html`<button type="button" class="a-doc" data-act="a.doc.open" data-id="${p.id}"><span class="a-doc-pg">${icon('doc', 30)}</span><span class="a-doc-meta"><span class="strong ellipsis">${m.title}</span><span class="small muted">${plural(m.pages || 1, 'page')} · PDF</span></span><span class="btn sm tinted">View Document</span></button>`;
  if (p.poll) return pollBlock(p);
  if (p.article) return html`<div class="a-art"><span class="a-art-art" style="--h:${C.hash(p.article.title) % 360}">${icon('book', 26)}</span><div class="pad stack s4"><span class="strong">${p.article.title}</span><span class="small muted">${p.article.minutes || 5} min read · Article</span></div></div>`;
  if (p.celebrate) return html`<div class="a-cel"><span class="a-cel-ic">${icon('party', 30)}</span><span class="strong">${p.celebrate.label}</span></div>`;
  if (p.event) return html`<a class="a-evt" href="${p.event.id ? '#/events/' + p.event.id : '#/events'}"><span class="a-evt-cal"><span class="tiny strong">${p.event.date ? MONTHS[new Date(p.event.date).getMonth()] : 'Event'}</span><span class="a-evt-d num">${p.event.date ? new Date(p.event.date).getDate() : ''}</span></span><span class="stack s4 grow"><span class="strong">${p.event.name}</span><span class="small muted">${p.event.date ? C.fmt.datetime(p.event.date) : 'Online event'}</span></span><span class="btn sm tinted">View Event</span></a>`;
  return '';
};
const pollBlock = p => {
  const pl = p.poll; const tot = pl.options.reduce((s, o) => s + o.v, 0); const ended = pl.endsAt < Date.now(); const show = pl.voted != null || ended || isMine(p);
  const left = ended ? 'Poll closed' : C.fmt.ago(pl.endsAt).replace('in ', '') + ' left';
  return html`<div class="a-poll" role="group" aria-label="Poll: ${pl.q}"><div class="strong">${pl.q}</div><div class="tiny muted">The author can see how you vote.</div>
    <div class="stack s8" style="margin-top:12px">${pl.options.map((o, i) => show
      ? html`<div class="a-pres ${pl.voted === i ? 'mine' : ''}"><span class="a-pbar" style="width:${tot ? (o.v / tot * 100).toFixed(1) : 0}%"></span><span class="a-plbl">${o.t}${pl.voted === i ? html` ${icon('check', 16)}<span class="sr">Your vote</span>` : ''}</span><span class="a-ppct num">${tot ? Math.round(o.v / tot * 100) : 0}%</span></div>`
      : html`<button type="button" class="a-popt" data-act="a.poll.vote" data-id="${p.id}" data-i="${i}">${o.t}</button>`)}</div>
    <div class="row small muted" style="margin-top:10px"><span class="num">${plural(tot, 'vote')}</span><span aria-hidden="true">·</span><span>${left}</span>${pl.voted != null && !ended ? html`<button type="button" class="a-lnk" data-act="a.poll.undo" data-id="${p.id}">Undo Vote</button>` : ''}</div></div>`;
};
const quoteBlock = (q) => { if (!q) return html`<div class="a-quote muted small">This post is no longer available.</div>`; const au = author(q);
  return html`<a class="a-quote" href="#/post/${q.id}"><span class="row">${C.avatar(au, 24, { ring:false })}<span class="strong small ellipsis">${au?.name}</span><span class="tiny muted">${C.fmt.ago(q.createdAt)}</span></span><span class="small clamp3 a-qtext">${plainText(q.text)}</span></a>`; };

/* ---------- post card ---------- */
const openC = new Set();
const feedContext = p => { if (isMine(p) || C.isConn(meId(), p.author)) return '';
  const r = Object.entries(p.reactions || {}).find(([u]) => u !== meId() && C.isConn(meId(), u)); if (r) { const u = C.user(r[0]); return u ? u.name + ' ' + ({ like:'likes', celebrate:'celebrates', support:'supports', love:'loves', insightful:'finds this insightful', funny:'finds this funny' })[r[1]] + (['like','celebrate','support','love'].includes(r[1]) ? ' this' : '') : ''; }
  const t = postTags(p).find(t => C.follows('#' + t)); if (t) return 'Because you follow #' + t; return ''; };

function postCard(p, o={}){
  if (!p) return '';
  if (p.kind === 'repost' && p.repostOf) { const orig = C.get('posts', p.repostOf); const by = author(p);
    if (!orig) return ''; return postCard(orig, Object.assign({}, o, { repostBy: p })); }
  const au = author(p); if (!au) return '';
  const my = (p.reactions || {})[meId()]; const detail = !!o.detail; const open = detail || openC.has(p.id);
  const ctx = o.ctx != null ? o.ctx : (o.repostBy ? '' : feedContext(p));
  const total = rxTotal(p); const nc = cmtsOf(p.id).length; const nr = repostsOf(p);
  const counts = rxCounts(p); const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  const long = !detail && (plainText(p.text).length > 280 || (p.text || '').split('\n').length > 4);
  const showFollow = !isMine(p) && !(au.isCo ? C.follows(au.id) : followingUser(au.id)) && !o.repostBy;
  const r = RXM[my] || RX[0]; const rb = o.repostBy; const rbA = rb && author(rb);
  const group = p.group && C.get('groups', p.group);
  return html`<article class="card a-post" data-post="${p.id}" ${detail ? C.raw('data-detail="1"') : ''} ${ctx ? C.raw('data-ctx="' + C.esc(ctx) + '"') : ''} aria-labelledby="ph-${p.id}${rb ? '-' + rb.id : ''}">
    ${rb ? html`<div class="a-ctx row">${C.avatar(rbA, 24, { ring:false })}<span class="small grow ellipsis"><a class="strong" href="${rbA.href}">${rb.author === meId() ? 'You' : rbA.name}</a> <span class="muted">reposted this · ${C.fmt.ago(rb.createdAt)}</span></span>${rb.author === meId() ? html`<button class="iconbtn a-sm" data-act="a.repost.undo" data-id="${rb.id}" aria-label="Undo repost">${icon('x', 16)}</button>` : ''}</div>` : ''}
    ${ctx ? html`<div class="a-ctx small muted">${ctx}</div>` : ''}
    ${group ? html`<div class="a-ctx small muted">Posted in <a href="#/groups/${group.id}">${group.name}</a></div>` : ''}
    <header class="a-ph">
      <a href="${au.href}" class="a-ph-av" tabindex="-1" aria-hidden="true">${C.avatar(au, 48, { square: au.isCo })}</a>
      <div class="grow a-ph-meta">
        <div class="a-ph-name"><a id="ph-${p.id}${rb ? '-' + rb.id : ''}" class="strong" href="${au.href}">${au.name}</a>${!au.isCo && au.id !== meId() ? html`<span class="tiny muted"> · ${C.degreeLabel(au.id)}</span>` : ''}${au.premium && !au.isCo ? html` ${C.ui.premium()}` : ''}</div>
        <div class="tiny muted ellipsis">${au.sub}</div>
        <div class="tiny muted row a-ph-time">${p.scheduledAt ? html`${icon('clock', 12)} Scheduled for ${C.fmt.datetime(p.scheduledAt)}` : C.fmt.agoLong(p.createdAt)}${p.editedAt ? ' · Edited' : ''} <span aria-hidden="true">·</span> ${icon(p.audience === 'connections' ? 'users' : 'globe', 12)}<span class="sr">${p.audience === 'connections' ? 'Visible to connections' : 'Visible to anyone'}</span></div>
      </div>
      ${showFollow ? html`<button class="btn plain sm" data-act="a.post.follow" data-id="${p.id}">${icon('plus', 16)}Follow</button>` : ''}
      <button class="iconbtn" data-act="a.post.more" data-id="${p.id}" aria-haspopup="menu" aria-label="More actions for post by ${au.name}">${icon('more')}</button>
    </header>
    ${p.text ? html`<p class="a-text ${long ? 'clamp3' : ''}">${richText(p.text)}</p>${long ? html`<button type="button" class="a-more" data-act="a.post.expand">Show More</button>` : ''}` : ''}
    ${mediaBlock(p)}
    ${p.quoteOf ? quoteBlock(C.get('posts', p.quoteOf)) : ''}
    ${total || nc || nr ? html`<div class="a-counts">
      ${total ? html`<button type="button" class="a-rxsum" data-act="a.rx.list" data-id="${p.id}" aria-label="${C.fmt.num(total)} reactions. Show who reacted"><span class="a-rxstack">${top.map(t => rxBadge(t, 18))}</span><span class="num">${my ? (total > 1 ? 'You and ' + plural(total - 1, 'other') : 'You') : C.fmt.num(total)}</span></button>` : html`<span></span>`}
      <span class="row a-cnt-r">${nc ? html`<button type="button" class="a-lnk muted" data-act="a.cmt.toggle" data-id="${p.id}">${plural(nc, 'comment')}</button>` : ''}${nr ? html`<span class="tiny muted num">${plural(nr, 'repost')}</span>` : ''}</span>
    </div>` : ''}
    <div class="a-actions" role="group" aria-label="Post actions">
      <button type="button" class="a-act a-react ${my ? 'on' : ''}" style="--rx:${my ? r[3] : 'var(--label-2)'}" data-act="a.react" data-id="${p.id}" aria-pressed="${String(!!my)}" aria-describedby="a-rx-hint" aria-keyshortcuts="ArrowUp">${icon(my ? r[2] : 'thumb', 20)}<span>${my ? r[1] : 'Like'}</span></button>
      <button type="button" class="a-act" data-act="a.cmt.toggle" data-id="${p.id}" aria-expanded="${String(open)}">${icon('comment', 20)}<span>Comment</span></button>
      <button type="button" class="a-act" data-act="a.repost" data-id="${p.id}" aria-haspopup="menu">${icon('repost', 20)}<span>Repost</span></button>
      <button type="button" class="a-act" data-act="a.send" data-id="${p.id}">${icon('send', 20)}<span>Send</span></button>
    </div>
    ${open ? commentsBlock(p, detail) : ''}
  </article>`;
}

/* ---------- comments ---------- */
const cmtForm = (pid, parent, prefill='') => html`<form class="a-cform" data-submit="a.cmt.add" data-post="${pid}" ${parent ? C.raw('data-parent="' + C.esc(parent) + '"') : ''}>
  ${C.avatar(C.me(), parent ? 24 : 32, { ring:false })}
  <label class="sr" for="cf-${pid}-${parent || 'top'}">${parent ? 'Write a reply' : 'Add a comment'}</label>
  <textarea id="cf-${pid}-${parent || 'top'}" class="a-cta" name="text" rows="1" maxlength="1250" placeholder="${parent ? 'Add a reply' : 'Add a comment'}" data-mention data-input="a.autogrow" role="combobox" aria-autocomplete="list" aria-expanded="false">${prefill}</textarea>
  <button class="btn sm tinted" type="submit">${parent ? 'Reply' : 'Post'}</button></form>`;
const cmtItem = (c, all) => {
  const u = C.user(c.author); if (!u) return '';
  const liked = !!A().cLikes[c.id]; const replies = c.parent ? [] : all.filter(r => r.parent === c.id).sort(C.by('createdAt'));
  return html`<div class="a-cm ${c.parent ? 'reply' : ''}" id="cm-${c.id}">
    <a href="#/in/${u.id}" tabindex="-1" aria-hidden="true">${C.avatar(u, c.parent ? 24 : 32, { ring:false })}</a>
    <div class="grow" style="min-width:0">
      <div class="a-bubble">
        <div class="row top"><div class="grow" style="min-width:0"><span><a class="strong small" href="#/in/${u.id}">${u.name}</a></span>${u.id !== meId() ? html`<span class="tiny muted"> · ${C.degreeLabel(u.id)}</span>` : html` <span class="badge" style="height:18px">You</span>`}<div class="tiny muted ellipsis">${u.headline}</div></div>
          <span class="tiny muted">${C.fmt.ago(c.createdAt)}</span><button type="button" class="iconbtn a-sm" data-act="a.cmt.more" data-id="${c.id}" aria-haspopup="menu" aria-label="More actions for comment by ${u.name}">${icon('more', 16)}</button></div>
        <p class="a-ctext small">${richText(c.text)}</p>
      </div>
      <div class="row a-cacts"><button type="button" class="a-lnk ${liked ? 'on' : ''}" data-act="a.cmt.like" data-id="${c.id}" aria-pressed="${String(liked)}">Like</button>${c.likes ? html`<span class="tiny muted num">${rxBadge('like', 14)} ${c.likes}</span>` : ''}<span class="a-sepdot" aria-hidden="true"></span><button type="button" class="a-lnk" data-act="a.cmt.reply" data-id="${c.id}">Reply</button>${replies.length ? html`<span class="tiny muted">${plural(replies.length, 'reply', 'replies')}</span>` : ''}</div>
      ${replies.length ? html`<div class="stack s8 a-replies">${replies.map(r => cmtItem(r, all))}</div>` : ''}
      <div class="a-replybox" data-replyfor="${c.id}"></div>
    </div></div>`;
};
const cmtLimit = {};
function commentsBlock(p, detail){
  const all = cmtsOf(p.id); const tops = all.filter(c => !c.parent).sort((a, b) => b.createdAt - a.createdAt);
  const lim = detail ? 1e9 : (cmtLimit[p.id] || 3);
  return html`<section class="a-cmts" aria-label="Comments">
    ${cmtForm(p.id, null)}
    ${tops.length ? html`<div class="stack s16 a-cmlist">${tops.slice(0, lim).map(c => cmtItem(c, all))}</div>` : ''}
    ${tops.length > lim ? html`<button type="button" class="btn sm" data-act="a.cmt.moreList" data-id="${p.id}">Load More Comments</button>` : ''}
  </section>`;
}

/* ---------- partial refresh of every card showing a post ---------- */
const refresh = pid => {
  const ae = document.activeElement; const key = ae && ae.closest && ae.closest('[data-post]') ? (ae.dataset.act || '') + '|' + (ae.dataset.id || '') : null;
  C.qsa(`[data-post="${pid}"]`).forEach(el => {
    const p = C.get('posts', pid); if (!p) { el.remove(); return; }
    const wrap = document.createElement('div');
    const rbId = el.querySelector('[data-act="a.repost.undo"]')?.dataset.id;
    const rb = rbId ? C.get('posts', rbId) : null;
    wrap.innerHTML = C._v(postCard(p, { detail: el.dataset.detail === '1', ctx: el.dataset.ctx || '', repostBy: rb }));
    const nu = wrap.firstElementChild; if (nu) el.replaceWith(nu); else el.remove();
  });
  if (key) { const [act, id] = key.split('|'); const t = C.qs(`[data-post="${pid}"] [data-act="${act}"][data-id="${id}"]`); t && t.focus(); }
};

/* ---------- post actions ---------- */
const postOf = el => C.get('posts', el.dataset.id);
let suppressClick = 0;
C.act('a.react', (el) => {
  if (Date.now() < suppressClick) return;
  const p = postOf(el); if (!p) return; const cur = (p.reactions || {})[meId()];
  setReaction(p, cur ? null : 'like'); refresh(p.id); C.announce(cur ? 'Reaction removed' : 'Liked');
});
/* picker: hover (mouse), long-press (touch), ArrowUp (keyboard) */
let pick = null, hoverT = null, leaveT = null, pressT = null;
const closePicker = (refocus) => { if (!pick) return; const b = pick._btn; pick.remove(); pick = null; if (refocus && b && document.body.contains(b)) b.focus(); };
const openPicker = (btn, focus) => {
  closePicker(); const p = C.get('posts', btn.dataset.id); if (!p) return; const cur = (p.reactions || {})[meId()];
  pick = document.createElement('div'); pick.className = 'popover a-pop a-picker'; pick.setAttribute('role', 'toolbar'); pick.setAttribute('aria-label', 'Reactions'); pick._btn = btn;
  pick.innerHTML = C._v(RX.map(([t, l, ic, col], i) => html`<button type="button" class="a-pk ${cur === t ? 'on' : ''}" data-t="${t}" aria-label="${l}" aria-pressed="${String(cur === t)}" tabindex="${i === 0 ? '0' : '-1'}"><span class="a-pk-ic" style="background:${col}">${icon(ic, 22)}</span><span class="a-pk-l tiny">${l}</span></button>`));
  document.body.appendChild(pick);
  const r = btn.getBoundingClientRect(); const w = pick.offsetWidth, h = pick.offsetHeight;
  pick.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; pick.style.top = (r.top - h - 8 < 60 ? r.bottom + 8 : r.top - h - 8) + 'px';
  pick.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; const p2 = C.get('posts', btn.dataset.id);
    setReaction(p2, (p2.reactions || {})[meId()] === t ? null : t); const pid = p2.id; closePicker(); refresh(pid); C.qs(`[data-post="${pid}"] .a-react`)?.focus(); C.announce(RXM[t][1]); });
  pick.addEventListener('keydown', e => { const bs = C.qsa('.a-pk', pick); const i = bs.indexOf(document.activeElement);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; bs.forEach(b => b.tabIndex = -1); n.tabIndex = 0; n.focus(); }
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closePicker(true); } });
  pick.addEventListener('mouseenter', () => clearTimeout(leaveT)); pick.addEventListener('mouseleave', () => { leaveT = setTimeout(() => closePicker(), 350); });
  if (focus) C.qs('.a-pk', pick).focus();
};
document.addEventListener('mouseover', e => { const b = e.target.closest && e.target.closest('.a-react'); if (!b) return; clearTimeout(leaveT); if (pick && pick._btn === b) return; clearTimeout(hoverT); hoverT = setTimeout(() => openPicker(b), 650); });
document.addEventListener('mouseout', e => { const b = e.target.closest && e.target.closest('.a-react'); if (!b || b.contains(e.relatedTarget)) return; clearTimeout(hoverT); if (pick) leaveT = setTimeout(() => closePicker(), 350); });
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('.a-react'); if (pick && !e.target.closest('.a-picker') && !b) closePicker(); if (!b || e.pointerType === 'mouse') return; pressT = setTimeout(() => { suppressClick = Date.now() + 700; openPicker(b); }, 450); });
['pointerup','pointercancel','pointerleave'].forEach(t => document.addEventListener(t, () => clearTimeout(pressT)));
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.a-react') && Date.now() < suppressClick) e.preventDefault(); });
document.addEventListener('keydown', e => { const b = e.target.closest && e.target.closest('.a-react'); if (b && e.key === 'ArrowUp') { e.preventDefault(); openPicker(b, true); } });
document.addEventListener('scroll', () => { if (pick && !pick.contains(document.activeElement)) closePicker(); }, { passive:true });

C.act('a.rx.list', el => {
  const p = postOf(el); if (!p) return; const counts = rxCounts(p); const total = rxTotal(p);
  const people = Object.entries(p.reactions || {}).map(([u, t]) => [C.user(u), t]).filter(x => x[0]);
  const tabs = [['all', 'All', total], ...RX.filter(([t]) => counts[t]).map(([t, l]) => [t, l, counts[t]])];
  let cur = 'all';
  const body = () => { const list = people.filter(([, t]) => cur === 'all' || t === cur); const known = list.length; const n = cur === 'all' ? total : counts[cur];
    return html`<div class="tabs a-rxtabs" role="tablist" aria-label="Reaction types">${tabs.map(([t, l, n]) => html`<button role="tab" type="button" data-rt="${t}" aria-selected="${String(t === cur)}">${t !== 'all' ? rxBadge(t, 18) : ''}<span>${t === 'all' ? 'All' : ''}<span class="${t === 'all' ? '' : 'sr'}">${t === 'all' ? '' : l}</span> <span class="num">${C.fmt.compact(n)}</span></span></button>`)}</div>
    <ul class="list a-rxlist" role="tabpanel">${list.map(([u, t]) => html`<li><span class="av-wrap">${C.avatar(u, 44, { ring:false })}<span class="a-rxpin">${rxBadge(t, 18)}</span></span><div class="grow" style="min-width:0"><a class="strong" href="#/in/${u.id}">${u.id === meId() ? 'You' : u.name}</a>${u.id !== meId() ? html`<span class="tiny muted"> · ${C.degreeLabel(u.id)}</span>` : ''}<div class="small muted ellipsis">${u.headline}</div></div>${u.id !== meId() && C.degree(u.id) > 1 && !pendingOut(u.id) ? html`<button class="btn sm outline" data-act="a.connect" data-id="${u.id}">Connect</button>` : ''}</li>`)}</ul>
    ${n > known ? html`<p class="small muted a-rxmore">And ${plural(n - known, 'other person', 'other people')} who reacted.</p>` : ''}`; };
  dialog({ title: 'Reactions', body: html`<div id="a-rxb">${body()}</div>`, onMount(root){ root.addEventListener('click', e => { const t = e.target.closest('[data-rt]'); if (t) { cur = t.dataset.rt; C.qs('#a-rxb', root).innerHTML = C._v(body()); C.qs(`[data-rt="${cur}"]`, root).focus(); } }); } });
});
C.act('a.post.expand', el => { const t = el.previousElementSibling; t && t.classList.remove('clamp3'); el.remove(); });
C.act('a.autogrow', el => { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 240) + 'px'; });
C.act('a.cmt.toggle', el => { const id = el.dataset.id; const card = el.closest('[data-post]'); if (card && card.dataset.detail === '1') { C.qs('.a-cta', card)?.focus(); return; }
  openC.has(id) ? openC.delete(id) : openC.add(id); refresh(id); if (openC.has(id)) C.qs(`[data-post="${id}"] .a-cta`)?.focus(); });
C.act('a.cmt.moreList', el => { cmtLimit[el.dataset.id] = (cmtLimit[el.dataset.id] || 3) + 10; refresh(el.dataset.id); });
C.act('a.cmt.add', (form) => {
  const ta = C.qs('textarea', form); const text = encodeMentions(ta); if (!text) { ta.focus(); return; }
  const pid = form.dataset.post; let parent = form.dataset.parent || null;
  if (parent) { const pc = C.get('comments', parent); if (pc && pc.parent) parent = pc.parent; }
  const c = C.insert('comments', { post: pid, author: meId(), parent, text, likes:0, createdAt: Date.now() });
  openC.add(pid); C.audit('comment.create', pid); refresh(pid);
  C.toast(parent ? 'Reply posted' : 'Comment posted', () => C.remove('comments', c.id));
});
C.act('a.cmt.like', el => { const c = C.get('comments', el.dataset.id); if (!c) return; const a = A().cLikes;
  if (a[c.id]) { delete a[c.id]; c.likes = Math.max(0, (c.likes || 0) - 1); } else { a[c.id] = 1; c.likes = (c.likes || 0) + 1; } C.save(); refresh(c.post); });
C.act('a.cmt.reply', el => { const c = C.get('comments', el.dataset.id); if (!c) return; const box = C.qs(`[data-replyfor="${c.parent || c.id}"]`, el.closest('[data-post]'));
  if (!box) return; const u = C.user(c.author); const pre = u && u.id !== meId() ? '@' + u.name + ' ' : '';
  box.innerHTML = C._v(cmtForm(c.post, c.parent || c.id, pre)); const ta = C.qs('textarea', box); if (u && pre) ta._mentions = { [u.name]: u.id }; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
C.act('a.cmt.more', el => { const c = C.get('comments', el.dataset.id); if (!c) return;
  const items = [{ label:'Copy Link to Comment', icon:'link', onClick: () => { copy(linkOf('#/post/' + c.post)); C.toast('Link copied'); } }];
  if (c.author === meId()) items.push({ label:'Delete Comment', icon:'trash', danger:true, onClick: () => { const kids = C.where('comments', x => x.parent === c.id); C.remove('comments', c.id); kids.forEach(k => C.remove('comments', k.id)); refresh(c.post);
    C.toast('Comment deleted', () => { C.col('comments').push(c, ...kids); C.save(); refresh(c.post); }); C.audit('comment.delete', c.post); } });
  else items.push({ label:'Report Comment', icon:'flag', onClick: () => reportDialog('comment', c.id) });
  C.menu(el, items); });

C.act('a.post.follow', el => { const p = postOf(el); const au = author(p); if (!au) return; if (au.isCo) C.toggleFollow(au.id); else setFollow(au.id, true);
  C.toast('Following ' + au.name, () => au.isCo ? C.toggleFollow(au.id) : setFollow(au.id, false)); C.qsa(`[data-post] [data-act="a.post.follow"]`).forEach(b => { const q = C.get('posts', b.dataset.id); if (q && author(q)?.key === au.key) refresh(q.id); }); });
C.act('a.repost', el => { const p = postOf(el); if (!p) return;
  C.menu(el, [
    { label:'Repost', icon:'repost', onClick: () => { const r = C.insert('posts', { author: meId(), kind:'repost', repostOf: p.id, text:'', audience:'anyone', reactions:{}, reposts:0, impressions:0, hashtags:[], createdAt: Date.now() });
      p.reposts = (p.reposts || 0) + 1; C.save(); C.audit('post.repost', p.id); refresh(p.id); C.toast('Reposted to your network', () => { C.remove('posts', r.id); p.reposts--; C.save(); }); } },
    { label:'Repost With Your Thoughts', icon:'pen', onClick: () => composer({ quote: p.id }) },
  ]); });
C.act('a.repost.undo', el => { const r = C.get('posts', el.dataset.id); if (!r) return; const o = C.get('posts', r.repostOf); C.remove('posts', r.id); if (o) { o.reposts = Math.max(0, (o.reposts || 1) - 1); C.save(); }
  C.rerender(); C.toast('Repost removed', () => { C.col('posts').unshift(r); if (o) o.reposts++; C.save(); }); });
C.act('a.send', el => { const p = postOf(el); if (p) sendDialog('#/post/' + p.id, plainText(p.text).slice(0, 80)); });
const sendDialog = (href, label) => {
  const conns = C.connsOf(meId()).map(C.user).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)); const sel = new Set();
  const list = q => conns.filter(u => !q || u.name.toLowerCase().includes(q.toLowerCase())).slice(0, 40);
  const rows = q => { const l = list(q); return l.length ? C._v(l.map(u => html`<li><label class="row grow a-pick-row">${C.avatar(u, 40, { ring:false })}<span class="grow" style="min-width:0"><span class="strong">${u.name}</span><span class="small muted ellipsis" style="display:block">${u.headline}</span></span><input type="checkbox" class="check" value="${u.id}" ${sel.has(u.id) ? 'checked' : ''} aria-label="Send to ${u.name}"></label></li>`)) : C._v(html`<li class="small muted">No connections match.</li>`); };
  dialog({ title:'Send Post', body: html`<div class="stack"><label class="sr" for="a-snd-q">Search connections</label><input id="a-snd-q" class="input" type="search" placeholder="Search connections" autofocus>
    <ul class="list a-snd-list" id="a-snd-l">${C.raw(rows(''))}</ul><label class="sr" for="a-snd-m">Message</label><textarea id="a-snd-m" class="textarea" rows="2" placeholder="Write a message (optional)" style="min-height:64px"></textarea></div>`,
    foot: html`<span class="small muted grow" id="a-snd-n">No one selected</span><button class="btn" data-close>Cancel</button><button class="btn prominent" id="a-snd-go" disabled>Send</button>`,
    onMount(root, close){ const q = C.qs('#a-snd-q', root), l = C.qs('#a-snd-l', root), go = C.qs('#a-snd-go', root), n = C.qs('#a-snd-n', root);
      q.addEventListener('input', () => { l.innerHTML = rows(q.value); });
      l.addEventListener('change', e => { const v = e.target.value; e.target.checked ? sel.add(v) : sel.delete(v); go.disabled = !sel.size; n.textContent = sel.size ? plural(sel.size, 'person', 'people') + ' selected' : 'No one selected'; });
      go.onclick = () => { const ids = [...sel]; const msg = (C.qs('#a-snd-m', root).value.trim() + ' ' + linkOf(href)).trim(); close();
        if (C.shareToChat) { C.shareToChat(ids, msg); C.toast('Sent to ' + plural(ids.length, 'person', 'people')); }
        else if (C.openChat) { C.openChat(ids.length > 1 ? ids : ids[0], { prefill: msg }); }
        else C.toast('Sent to ' + plural(ids.length, 'person', 'people')); }; } });
};
C.act('a.doc.open', el => { const p = postOf(el); if (!p?.media) return; let pg = 1; const n = p.media.pages || 1;
  const view = () => html`<div class="a-docview" role="img" aria-label="Page ${pg} of ${n}"><span class="strong">${p.media.title}</span><span class="muted small">Page ${pg}</span></div>`;
  dialog({ title: p.media.title, size:'wide', body: html`<div id="a-dv">${view()}</div>`, foot: html`<span class="small muted grow num" id="a-dvn">${pg} of ${n}</span><button class="btn icon" data-dv="-1" aria-label="Previous page">${icon('chevL')}</button><button class="btn icon" data-dv="1" aria-label="Next page">${icon('chevR')}</button>`,
    onMount(root){ root.addEventListener('click', e => { const b = e.target.closest('[data-dv]'); if (!b) return; pg = C.clamp(pg + +b.dataset.dv, 1, n); C.qs('#a-dv', root).innerHTML = C._v(view()); C.qs('#a-dvn', root).textContent = pg + ' of ' + n; }); } }); });
C.act('a.poll.vote', el => { const p = postOf(el); if (!p?.poll || p.poll.voted != null) return; const i = +el.dataset.i; p.poll.voted = i; p.poll.options[i].v++; C.save(); refresh(p.id); C.announce('Vote recorded'); });
C.act('a.poll.undo', el => { const p = postOf(el); if (!p?.poll || p.poll.voted == null) return; p.poll.options[p.poll.voted].v--; p.poll.voted = null; C.save(); refresh(p.id); });

const savedRec = id => C.col('saved').find(s => s.post === id);
const toggleSave = p => { const s = savedRec(p.id); if (s) { C.remove('saved', s.id); C.toast('Removed from saved items', () => C.insert('saved', { post:p.id, kind:'post' })); }
  else { C.insert('saved', { post:p.id, kind:'post' }); C.toast('Saved. Find it in Saved items.', () => { const x = savedRec(p.id); x && C.remove('saved', x.id); }); } };
const hidePost = p => { C.insert('hiddenPosts', { post:p.id }); C.rerender(); C.toast('Post hidden from your feed', () => { const h = C.col('hiddenPosts').find(h => h.post === p.id); h && C.remove('hiddenPosts', h.id); }); };
const isHidden = id => C.col('hiddenPosts').some(h => h.post === id || h.id === id);
function reportDialog(kind, id){
  const reasons = ['Harassment or bullying','Fraud or scam','Spam','Misinformation','Hateful speech','Threats or violence','Graphic content','Something else'];
  dialog({ title: kind === 'comment' ? 'Report Comment' : 'Report Post', size:'narrow', body: html`<form id="a-rep" class="stack s8"><p class="small muted">Why are you reporting this? Your report is anonymous.</p>${reasons.map((r, i) => html`<label class="row a-radio"><input type="radio" class="check" name="reason" value="${r}" ${i === 0 ? 'checked' : ''}><span>${r}</span></label>`)}</form>`,
    foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" data-ok>Submit Report</button>`,
    onMount(root, close){ C.qs('[data-ok]', root).onclick = () => { const reason = new FormData(C.qs('#a-rep', root)).get('reason'); C.insert('reports', { kind, ref:id, reason }); C.audit('report.' + kind, reason);
      close(); if (kind === 'post') { C.insert('hiddenPosts', { post:id }); C.rerender(); } C.toast('Thanks. We will review this ' + kind + '.'); }; } });
}
C.act('a.post.more', el => { const p = postOf(el); if (!p) return; const au = author(p); const saved = !!savedRec(p.id); const items = [];
  items.push({ label: saved ? 'Unsave' : 'Save', icon:'bookmark', onClick: () => { toggleSave(p); refresh(p.id); } });
  items.push({ label:'Copy Link to Post', icon:'link', onClick: () => { copy(linkOf('#/post/' + p.id)); C.toast('Link copied'); } });
  if (isMine(p)) {
    const me = C.me(); const feat = (me.featured || []).includes(p.id);
    items.push({ label: feat ? 'Remove From Featured' : 'Feature on Top of Profile', icon:'star', onClick: () => { me.featured = feat ? me.featured.filter(x => x !== p.id) : [p.id, ...(me.featured || [])]; C.save(); C.toast(feat ? 'Removed from Featured' : 'Added to Featured'); } });
    items.push({ label:'Edit Post', icon:'edit', onClick: () => composer({ edit: p.id }) });
    items.push({ label: p.audience === 'connections' ? 'Show to Anyone' : 'Show to Connections Only', icon: p.audience === 'connections' ? 'globe' : 'users', onClick: () => { p.audience = p.audience === 'connections' ? 'anyone' : 'connections'; C.save(); refresh(p.id); C.toast('Audience updated'); } });
    items.push({ sep:true }, { label:'Delete Post', icon:'trash', danger:true, onClick: async () => { if (await C.confirm({ title:'Delete post?', body:'This removes the post, its comments and reactions. This cannot be undone.', ok:'Delete Post', danger:true })) {
      C.remove('posts', p.id); C.where('comments', c => c.post === p.id).forEach(c => C.remove('comments', c.id)); C.audit('post.delete', p.id); C.toast('Post deleted'); if (C.current?.path === '/post/' + p.id) C.go('#/feed'); else C.rerender(); } } });
  } else {
    items.push({ label:'Hide Post', icon:'hide', onClick: () => hidePost(p) });
    if (au && !au.isCo && followingUser(au.id)) items.push({ label:'Unfollow ' + au.name, icon:'x', onClick: () => { setFollow(au.id, false); C.rerender(); C.toast('You will no longer see posts from ' + au.name, () => setFollow(au.id, true)); } });
    if (au && au.isCo && C.follows(au.id)) items.push({ label:'Unfollow ' + au.name, icon:'x', onClick: () => { C.toggleFollow(au.id); C.rerender(); C.toast('Unfollowed ' + au.name, () => C.toggleFollow(au.id)); } });
    items.push({ sep:true }, { label:'Report Post', icon:'flag', danger:true, onClick: () => reportDialog('post', p.id) });
  }
  C.menu(el, items); });

/* ---------- composer (F2) ---------- */
const OCCASIONS = [['position','Starting a new position'],['anniversary','Celebrating a work anniversary'],['cert','Earned a certification'],['grad','Graduated'],['kudos','Giving kudos to a teammate'],['launch','Launched a project']];
function composer(opts={}){
  ensure();
  const editing = opts.edit ? C.get('posts', opts.edit) : null;
  const co = opts.asCompany ? C.company(opts.asCompany) : null; const grp = opts.group ? C.get('groups', opts.group) : null;
  const who = co || C.me();
  const st = { text: editing ? plainText(editing.text) : (opts.prefill != null ? opts.prefill : (!opts.quote && A().draft) || ''), audience: editing ? editing.audience : (grp ? 'group' : 'anyone'), attach: null, scheduledAt: null, quote: opts.quote || null, posted:false };
  if (opts.attach) st.attach = newAttach(opts.attach);
  const attachHtml = () => { const a = st.attach; if (!a) return '';
    const rm = html`<button type="button" class="iconbtn a-att-x" data-cmp="rm" aria-label="Remove attachment">${icon('x', 18)}</button>`;
    if (a.type === 'image') return html`<div class="a-att">${rm}<div class="a-img" style="--h:${a.hue}" role="img" aria-label="Photo placeholder"><span class="a-img-ic">${icon('image', 28)}</span><span class="a-img-cap small">Photo</span></div><div class="field" style="margin-top:8px"><label for="cmp-cap">Alt text and caption</label><input id="cmp-cap" class="input" data-k="caption" value="${a.caption}" maxlength="120" placeholder="Describe the photo"></div></div>`;
    if (a.type === 'poll') return html`<div class="a-att a-att-poll">${rm}<div class="stack s8"><div class="field"><label for="cmp-pq">Your question</label><input id="cmp-pq" class="input" data-k="q" value="${a.q}" maxlength="140" placeholder="For example, how do you commute to work?"></div>
      ${a.options.map((o, i) => html`<div class="field"><label for="cmp-po${i}">Option ${i + 1}${i > 1 ? ' (optional)' : ''}</label><div class="row"><input id="cmp-po${i}" class="input" data-opt="${i}" value="${o}" maxlength="30" placeholder="${['For example, Public transport','For example, Drive myself','Add option','Add option'][i]}">${i > 1 ? html`<button type="button" class="iconbtn" data-cmp="delopt" data-i="${i}" aria-label="Remove option ${i + 1}">${icon('trash', 18)}</button>` : ''}</div></div>`)}
      ${a.options.length < 4 ? html`<button type="button" class="btn sm tinted" data-cmp="addopt" style="align-self:flex-start">${icon('plus', 16)}Add Option</button>` : ''}
      <div class="field"><label for="cmp-pd">Poll duration</label><select id="cmp-pd" class="select" data-k="days">${[[1,'1 day'],[3,'3 days'],[7,'1 week'],[14,'2 weeks']].map(([v, l]) => html`<option value="${v}" ${+a.days === v ? 'selected' : ''}>${l}</option>`)}</select></div></div></div>`;
    if (a.type === 'doc') return html`<div class="a-att">${rm}<div class="a-doc a-doc-static"><span class="a-doc-pg">${icon('doc', 30)}</span><span class="a-doc-meta"><span class="strong">${a.title || 'Untitled document'}</span><span class="small muted">${plural(a.pages, 'page')} · PDF</span></span></div><div class="field" style="margin-top:8px"><label for="cmp-dt">Document title</label><input id="cmp-dt" class="input" data-k="title" value="${a.title}" maxlength="80" placeholder="Give your document a title"></div></div>`;
    if (a.type === 'celebrate') return html`<div class="a-att">${rm}<div class="lbl strong small" style="margin-bottom:8px">What are you celebrating?</div><div class="a-occ" role="radiogroup" aria-label="Occasion">${OCCASIONS.map(([k, l]) => html`<button type="button" role="radio" class="a-occ-b" data-cmp="occ" data-v="${k}" aria-checked="${String(a.occasion === k)}">${icon(k === 'cert' ? 'award' : k === 'grad' ? 'school' : k === 'position' ? 'briefcase' : 'party', 20)}<span class="small">${l}</span></button>`)}</div></div>`;
    if (a.type === 'event') { const evs = C.col('events').filter(e => (e.start || e.at || e.date || 0) > Date.now() - D).slice(0, 8);
      return html`<div class="a-att">${rm}<div class="stack s8">${evs.length ? html`<div class="field"><label for="cmp-ev">Event</label><select id="cmp-ev" class="select" data-k="eventId"><option value="">Create a new event link</option>${evs.map(e => html`<option value="${e.id}" ${a.eventId === e.id ? 'selected' : ''}>${e.name || e.title}</option>`)}</select></div>` : ''}
        ${!a.eventId ? html`<div class="form-grid"><div class="field full"><label for="cmp-en">Event name</label><input id="cmp-en" class="input" data-k="name" value="${a.name}" maxlength="75" placeholder="For example, Product Breakfast Bengaluru"></div><div class="field"><label for="cmp-ed">Date</label><input id="cmp-ed" class="input" type="date" data-k="date" value="${a.date}"></div><div class="field"><label for="cmp-et">Time (IST)</label><input id="cmp-et" class="input" type="time" data-k="time" value="${a.time}"></div></div>` : ''}</div></div>`; }
    if (a.type === 'article') return html`<div class="a-att">${rm}<div class="field"><label for="cmp-at">Article headline</label><input id="cmp-at" class="input" data-k="title" value="${a.title}" maxlength="100" placeholder="Headline"></div><p class="tiny muted" style="margin-top:6px">Your text above becomes the article body. Reading time is estimated from its length.</p></div>`;
    return '';
  };
  const valid = () => { const a = st.attach; const t = st.text.trim();
    if (a?.type === 'poll') return a.q.trim() && a.options.filter(o => o.trim()).length >= 2;
    if (a?.type === 'celebrate') return !!a.occasion; if (a?.type === 'article') return a.title.trim() && t;
    if (a?.type === 'event') return a.eventId || (a.name.trim() && a.date);
    return t || a || st.quote; };
  const audLabel = () => st.audience === 'connections' ? 'Connections only' : st.audience === 'group' ? (grp?.name || 'Group') : 'Anyone';
  const qp = st.quote && C.get('posts', st.quote);
  const d = dialog({ title: editing ? 'Edit Post' : co ? 'Post as ' + co.name : 'Create a Post', size:'wide',
    body: html`<div class="a-comp">
      <div class="row a-comp-who">${C.avatar(who, 48, { ring:false, square: !!co })}<div class="stack s4"><span class="strong">${who.name}</span>
        ${grp ? html`<span class="small muted">Posting in ${grp.name}</span>` : html`<button type="button" class="btn sm a-aud" data-cmp="aud" aria-haspopup="menu" aria-label="Audience: ${audLabel()}. Change">${icon(st.audience === 'connections' ? 'users' : 'globe', 16)}<span id="cmp-aud">${audLabel()}</span>${icon('chevD', 14)}</button>`}</div></div>
      <label class="sr" for="cmp-text">Post text</label>
      <textarea id="cmp-text" class="a-comp-ta" maxlength="3000" placeholder="What do you want to talk about?" data-mention role="combobox" aria-autocomplete="list" aria-expanded="false" aria-describedby="cmp-count" autofocus>${st.text}</textarea>
      <div id="cmp-attach">${attachHtml()}</div>
      ${qp ? quoteBlock(qp) : ''}
      ${editing ? '' : html`<div class="row a-comp-tools" role="toolbar" aria-label="Add to your post">
        ${[['image','image','Add a Photo'],['event','calendar','Add an Event'],['celebrate','party','Celebrate an Occasion'],['poll','poll','Create a Poll'],['doc','doc','Add a Document'],['article','book','Write an Article']].map(([k, ic, l]) => html`<button type="button" class="iconbtn a-tool" data-cmp="att" data-v="${k}" aria-label="${l}" title="${l}">${icon(ic, 22)}</button>`)}
      </div>`}
    </div>`,
    foot: html`<div class="row grow a-comp-left">${editing ? '' : html`<button type="button" class="iconbtn" data-cmp="sched" aria-label="Schedule Post" title="Schedule Post">${icon('clock', 20)}</button>`}<span id="cmp-sched" class="small muted ellipsis"></span></div><span id="cmp-count" class="tiny muted num" aria-live="polite"></span><button class="btn prominent" id="cmp-post" disabled>${editing ? 'Save' : 'Post'}</button>`,
    onClose(){ if (!st.posted && !editing && !st.quote) { if (st.text.trim()) { A().draft = st.text; C.save(); C.toast('Draft saved', () => { delete A().draft; C.save(); }); } else if (A().draft) { delete A().draft; C.save(); } } },
    onMount(root, close){
      const ta = C.qs('#cmp-text', root), cnt = C.qs('#cmp-count', root), go = C.qs('#cmp-post', root), att = C.qs('#cmp-attach', root), sch = C.qs('#cmp-sched', root);
      if (editing && editing.text) { const m = {}; (editing.text.match(/@\[([^\]]+)\]\(([\w:]+)\)/g) || []).forEach(s => { const x = s.match(/@\[([^\]]+)\]\(([\w:]+)\)/); m[x[1]] = x[2]; }); ta._mentions = m; }
      const sync = () => { st.text = ta.value; const n = ta.value.length; cnt.textContent = n > 2500 ? C.fmt.num(3000 - n) + ' characters left' : n ? C.fmt.num(n) + '/3,000' : '';
        cnt.classList.toggle('a-warn', n > 2900); go.disabled = !valid();
        sch.innerHTML = st.scheduledAt ? C._v(html`Scheduled for ${C.fmt.datetime(st.scheduledAt)} <button type="button" class="a-lnk" data-cmp="unsched">Clear</button>`) : '';
        go.textContent = editing ? 'Save' : st.scheduledAt ? 'Schedule' : 'Post'; ta.style.height = 'auto'; ta.style.height = Math.max(140, Math.min(ta.scrollHeight, 360)) + 'px'; };
      const drawAtt = () => { att.innerHTML = C._v(attachHtml()); sync(); };
      ta.addEventListener('input', sync);
      att.addEventListener('input', e => { const a = st.attach; if (!a) return; const k = e.target.dataset.k; if (k) a[k] = e.target.value; if (e.target.dataset.opt != null) a.options[+e.target.dataset.opt] = e.target.value; sync(); });
      att.addEventListener('change', e => { if (e.target.dataset.k === 'eventId') { st.attach.eventId = e.target.value; drawAtt(); } });
      root.addEventListener('click', e => { const b = e.target.closest('[data-cmp]'); if (!b) return; const k = b.dataset.cmp; const a = st.attach;
        if (k === 'att') { st.attach = newAttach(b.dataset.v); drawAtt(); C.qs('input,select,button.a-occ-b', att)?.focus(); }
        if (k === 'rm') { st.attach = null; drawAtt(); ta.focus(); }
        if (k === 'addopt' && a.options.length < 4) { a.options.push(''); drawAtt(); C.qs('#cmp-po' + (a.options.length - 1), root)?.focus(); }
        if (k === 'delopt') { a.options.splice(+b.dataset.i, 1); drawAtt(); }
        if (k === 'occ') { a.occasion = b.dataset.v; drawAtt(); C.qs(`[data-v="${a.occasion}"]`, att)?.focus(); }
        if (k === 'aud') C.menu(b, [{ header:'Who can see your post?' }, { label:'Anyone on or off Circle', icon:'globe', onClick: () => { st.audience = 'anyone'; C.qs('#cmp-aud', root).textContent = audLabel(); } }, { label:'Connections Only', icon:'users', onClick: () => { st.audience = 'connections'; C.qs('#cmp-aud', root).textContent = audLabel(); } }]);
        if (k === 'sched') scheduleDialog(st, sync);
        if (k === 'unsched') { st.scheduledAt = null; sync(); } });
      go.onclick = () => { if (!valid()) return; const text = encodeMentions(ta); st.posted = true;
        if (editing) { Object.assign(editing, { text, audience: st.audience, editedAt: Date.now(), hashtags: [...new Set([...(editing.hashtags || []).filter(t => tagsOf(text).includes(t) || !tagsOf(editing.text).includes(t)), ...tagsOf(text)])] }); C.save(); C.audit('post.update', editing.id); close(); refresh(editing.id); C.toast('Post updated'); return; }
        const p = buildPost(st, text, co, grp); C.insert('posts', p); delete A().draft; C.save(); C.audit(st.scheduledAt ? 'post.schedule' : 'post.create', p.id); close();
        if (st.quote) { const q = C.get('posts', st.quote); if (q) { q.reposts = (q.reposts || 0) + 1; C.save(); } }
        C.rerender(); C.toast(st.scheduledAt ? 'Post scheduled for ' + C.fmt.datetime(st.scheduledAt) : 'Your post is live', () => { C.remove('posts', p.id); }); };
      root.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !go.disabled) go.click(); });
      sync(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.scrollTop = ta.scrollHeight;
    } });
  return d;
}
function newAttach(t){
  if (t === 'image') return { type:'image', hue: Math.floor(Math.random() * 360), caption:'' };
  if (t === 'poll') return { type:'poll', q:'', options:['',''], days:3 };
  if (t === 'doc') return { type:'doc', title:'', pages: 4 + Math.floor(Math.random() * 20) };
  if (t === 'celebrate') return { type:'celebrate', occasion:'' };
  if (t === 'event') { const dt = new Date(Date.now() + 7 * D); return { type:'event', eventId:'', name:'', date: dt.toISOString().slice(0, 10), time:'18:00' }; }
  if (t === 'article') return { type:'article', title:'' };
  return null;
}
function buildPost(st, text, co, grp){
  const a = st.attach; const now = Date.now();
  const p = { author: co ? 'company:' + co.id : meId(), text, kind:'text', createdAt: st.scheduledAt || now, audience: st.audience === 'connections' ? 'connections' : 'anyone', reactions:{}, reposts:0, impressions:0, hashtags: tagsOf(text), reactCountExtra:0 };
  if (st.scheduledAt) p.scheduledAt = st.scheduledAt;
  if (grp) p.group = grp.id;
  if (st.quote) p.quoteOf = st.quote;
  if (a?.type === 'image') Object.assign(p, { kind:'image', media:{ kind:'image', hue:a.hue, caption: a.caption.trim() || 'Photo' } });
  if (a?.type === 'doc') Object.assign(p, { kind:'doc', media:{ kind:'doc', title: a.title.trim() || 'Document', pages: a.pages } });
  if (a?.type === 'poll') Object.assign(p, { kind:'poll', poll:{ q: a.q.trim(), options: a.options.filter(o => o.trim()).map(t => ({ t: t.trim(), v:0 })), voted:null, endsAt: (st.scheduledAt || now) + a.days * D } });
  if (a?.type === 'celebrate') { const l = (OCCASIONS.find(o => o[0] === a.occasion) || [, 'Celebrating'])[1]; Object.assign(p, { kind:'celebrate', celebrate:{ kind:a.occasion, label:l } }); }
  if (a?.type === 'event') { const ev = a.eventId && C.get('events', a.eventId); Object.assign(p, { kind:'event', event: ev ? { id:ev.id, name: ev.name || ev.title, date: ev.start || ev.at || ev.date } : { name:a.name.trim(), date: new Date(a.date + 'T' + (a.time || '18:00') + ':00+05:30').getTime() } }); }
  if (a?.type === 'article') Object.assign(p, { kind:'article', article:{ title:a.title.trim(), minutes: Math.max(1, Math.round(text.split(/\s+/).length / 220)) } });
  return p;
}
function scheduleDialog(st, sync){
  const t = new Date(st.scheduledAt || (Date.now() + D)); if (!st.scheduledAt) { t.setHours(9, 0, 0, 0); }
  const pad = n => String(n).padStart(2, '0'); const ds = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); const ts = pad(t.getHours()) + ':' + pad(t.getMinutes());
  const today = new Date(); const min = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
  dialog({ title:'Schedule Post', size:'narrow', body: html`<div class="stack"><p class="small muted">Pick when your post goes live. Times are in your local time zone.</p>
    <div class="form-grid"><div class="field"><label for="a-sd">Date</label><input id="a-sd" class="input" type="date" value="${ds}" min="${min}"></div><div class="field"><label for="a-st">Time</label><input id="a-st" class="input" type="time" value="${ts}"></div></div>
    <p class="err small hide" id="a-se" role="alert">${icon('alert', 14)} Choose a time at least 10 minutes from now.</p>
    <button type="button" class="link-chev a-lnk" data-act="a.sched.list" style="align-self:flex-start">View All Scheduled Posts</button></div>`,
    foot: html`<button class="btn" data-close>Back</button><button class="btn prominent" data-ok>Next</button>`,
    onMount(root, close){ C.qs('[data-ok]', root).onclick = () => { const v = new Date(C.qs('#a-sd', root).value + 'T' + C.qs('#a-st', root).value).getTime();
      if (!(v > Date.now() + 9 * 60e3)) { C.qs('#a-se', root).classList.remove('hide'); return; } st.scheduledAt = v; close(); sync(); }; } });
}
C.act('a.sched.list', () => scheduledList());
function scheduledList(){
  const rows = () => { const ps = C.where('posts', p => p.scheduledAt && p.author === meId()).sort(C.by('scheduledAt'));
    return ps.length ? html`<ul class="list">${ps.map(p => html`<li><span class="a-ic-tile">${icon('clock', 18)}</span><div class="grow" style="min-width:0"><div class="strong small">${C.fmt.datetime(p.scheduledAt)}</div><div class="small muted ellipsis">${plainText(p.text) || (p.poll ? 'Poll: ' + p.poll.q : 'Post with attachment')}</div></div><button class="btn sm tinted" data-sp="now" data-id="${p.id}">Post Now</button><button class="iconbtn" data-sp="del" data-id="${p.id}" aria-label="Delete scheduled post">${icon('trash', 18)}</button></li>`)}</ul>`
      : C.ui.empty('clock', 'No scheduled posts', 'Posts you schedule appear here until they go live.'); };
  dialog({ title:'Scheduled Posts', body: html`<div id="a-spl">${rows()}</div>`, onMount(root){ root.addEventListener('click', e => { const b = e.target.closest('[data-sp]'); if (!b) return; const p = C.get('posts', b.dataset.id); if (!p) return;
    if (b.dataset.sp === 'now') { delete p.scheduledAt; p.createdAt = Date.now(); C.save(); C.toast('Your post is live'); } else { C.remove('posts', p.id); C.toast('Scheduled post deleted', () => { C.col('posts').unshift(p); C.save(); }); }
    C.qs('#a-spl', root).innerHTML = C._v(rows()); C.rerender(); }); } });
}

/* ---------- feed (F1) ---------- */
const visible = p => {
  if (!p || p.scheduledAt || isHidden(p.id)) return false;
  const au = p.author; if (isBlocked(au)) return false;
  if (p.audience === 'connections' && au !== meId() && !C.isConn(meId(), au)) return false;
  return true;
};
const inFeed = p => { if (!visible(p) || p.group) return false; const a = p.author;
  if (a === meId()) return true; if (a.startsWith('company:')) return true; return !A().unfollowed.includes(a); };
const score = p => { const ageH = (Date.now() - p.createdAt) / H; const eng = Math.log10(1 + rxTotal(p) + 3 * cmtsOf(p.id).length + 2 * (p.reposts || 0));
  const a = p.author; const rel = (a === meId() && ageH < 6 ? 4 : 0) + (C.isConn(meId(), a) ? 1.6 : 0) + (C.follows(a) || C.follows(a.replace('company:', '')) ? 1.2 : 0) + (postTags(p).some(t => C.follows('#' + t)) ? .8 : 0);
  return eng * 1.4 + rel - Math.log2(1 + ageH) * 0.9; };
const feedPosts = (q) => {
  let ps = C.col('posts').filter(inFeed);
  const f = q.filter; const me = meId();
  if (f === 'connections') ps = ps.filter(p => C.isConn(me, p.author) || p.author === me);
  if (f === 'following') ps = ps.filter(p => p.author.startsWith('company:') ? C.follows(p.author.slice(8)) : followingUser(p.author) || p.author === me);
  if (f === 'companies') ps = ps.filter(p => p.author.startsWith('company:'));
  // a repost and its original: keep one
  const seen = new Set(); ps = ps.filter(p => { const k = p.kind === 'repost' ? p.repostOf : p.id; if (seen.has(k)) return false; seen.add(k); return true; });
  const fresh = p => p.author === me && Date.now() - p.createdAt < 10 * 60e3;
  const pinned = ps.filter(fresh).sort((a, b) => b.createdAt - a.createdAt); ps = ps.filter(p => !fresh(p));
  return [...pinned, ...(q.sort === 'recent' ? ps.sort((a, b) => b.createdAt - a.createdAt) : ps.map(p => [score(p), p]).sort((a, b) => b[0] - a[0]).map(x => x[1]))];
};
const viewsIn = days => C.col('profileViews').filter(v => v.at > Date.now() - days * D).length;
const myImpressions = () => C.where('posts', p => p.author === meId() && !p.scheduledAt && p.createdAt > Date.now() - 365 * D).reduce((s, p) => s + (p.impressions || 0), 0);
const coverStyle = o => C.raw(`--tint:${o.coverColor || o.color || C.tint(o.id || o.name)}`);
const miniProfile = () => { const me = C.me();
  return html`<section class="card a-mini" aria-label="Your profile">
    <div class="a-mini-cover" style="${coverStyle(me)}"></div>
    <div class="a-mini-body"><a href="#/in/me" class="a-mini-av" tabindex="-1" aria-hidden="true">${C.avatar(me, 64)}</a>
      <h3 class="a-mini-name"><a href="#/in/me">${me.name}</a></h3><p class="small muted clamp2">${me.headline}</p><p class="tiny muted">${me.location}</p></div>
    <ul class="list a-mini-stats">
      <li class="link"><a class="row between grow a-stretch" href="#/me/profile-views"><span class="small muted">Profile viewers</span><span class="small strong num a-accent">${C.fmt.num(viewsIn(90))}</span></a></li>
      <li class="link"><a class="row between grow a-stretch" href="#/analytics"><span class="small muted">Post impressions</span><span class="small strong num a-accent">${C.fmt.compact(myImpressions())}</span></a></li>
    </ul>
    <div class="a-mini-prem"><a class="a-stretch row" href="#/premium">${C.ui.premium()}<span class="small"><span class="muted">${C.hasPremium() ? 'Your Premium tools and insights' : 'Grow your career with Premium'}</span><br><span class="strong">${C.hasPremium() ? 'Premium ' + C.plan()[0].toUpperCase() + C.plan().slice(1) : 'Try Premium for ' + C.fmt.inr(0)}</span></span></a></div>
    <ul class="list a-mini-links">${[['#/saved','bookmark','Saved items'],['#/groups','group','Groups'],['#/events','calendar','Events'],['#/newsletters','doc','Newsletters']].map(([h, ic, l]) => html`<li class="link"><a class="row grow a-stretch" href="${h}">${icon(ic, 18)}<span class="small strong">${l}</span></a></li>`)}</ul>
  </section>`; };
const suggestions = (n=3) => { const me = meId(); const dis = A().dismissed;
  const cos = C.col('companies').filter(c => !C.follows(c.id) && !dis.includes(c.id)).map(c => ({ o:c, isCo:true, s: c.followers / 1e5 }));
  const us = C.col('users').filter(u => u.id !== me && !followingUser(u.id) && !isBlocked(u.id) && !dis.includes(u.id) && (u.creator || u.followers > 15000)).map(u => ({ o:u, isCo:false, s: u.followers / 1e4 + C.mutuals(u.id).length }));
  return [...us, ...cos].sort((a, b) => b.s - a.s).slice(0, n); };
const followRow = ({ o, isCo }) => html`<li><a href="${isCo ? '#/company/' + o.id : '#/in/' + o.id}" tabindex="-1" aria-hidden="true">${C.avatar(o, 44, { ring:false, square:isCo })}</a><div class="grow" style="min-width:0"><a class="strong small" href="${isCo ? '#/company/' + o.id : '#/in/' + o.id}">${o.name}</a><div class="tiny muted clamp2">${isCo ? 'Company · ' + o.industry : o.headline}</div>
  <button class="btn sm outline a-fbtn" data-act="a.follow" data-id="${o.id}" data-co="${isCo ? 1 : ''}">${icon('plus', 16)}Follow</button></div></li>`;
const NEWS = { productmanagement:'Product roles see a hiring rebound', hiring:'Tech hiring picks up across Bengaluru', design:'Design teams rethink AI-first workflows', ai:'AI features move from demos to defaults', payments:'UPI crosses a new monthly record', leadership:'Managers rethink the four-day week', learning:'Upskilling budgets grow for 2027', careers:'Mid-career switches are on the rise', startups:'Seed funding steadies in Q4', engineering:'Platform teams double down on reliability', developerexperience:'Developer onboarding gets a rethink', ml:'Smaller models win on cost' };
const trending = (n=5) => { const c = {}; C.col('posts').filter(visible).forEach(p => postTags(p).forEach(t => { c[t] = (c[t] || 0) + 1 + rxTotal(p) / 400; }));
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n).map(([t, v]) => ({ tag:t, title: NEWS[t] || ('Conversations on #' + t), readers: Math.round(800 + (C.hash(t) % 9000) + v * 120), posts: C.col('posts').filter(p => visible(p) && postTags(p).includes(t)).length })); };
const newsCard = () => html`<section class="card" aria-labelledby="a-news-h"><div class="hd"><h2 id="a-news-h" class="a-rail-h">Today on Circle</h2><p class="tiny muted">Top stories from the hashtags you follow and trending topics</p></div>
  <ul class="list a-news">${trending(5).map((t, i) => html`<li class="link"><a class="a-stretch stack s4" href="#/hashtag/${t.tag}"><span class="small strong clamp2">${t.title}</span><span class="tiny muted">${i < 2 ? 'Top story · ' : ''}#${t.tag} · ${C.fmt.num(t.readers)} readers</span></a></li>`)}</ul></section>`;
const startPost = () => { const me = C.me();
  return html`<section class="card a-start" aria-label="Create a post"><div class="row a-start-top"><a href="#/in/me" tabindex="-1" aria-hidden="true">${C.avatar(me, 48, { ring:false })}</a><button type="button" class="a-start-btn" data-act="a.compose">${A().draft ? 'Continue your draft' : 'Start a Post'}</button></div>
    <div class="row a-start-tools">${[['image','image','Photo'],['poll','poll','Poll'],['celebrate','party','Celebrate'],['article','book','Article']].map(([k, ic, l]) => html`<button type="button" class="btn plain a-start-t" data-act="a.compose" data-v="${k}"><span class="a-start-ic">${icon(ic, 20)}</span>${l}</button>`)}</div></section>`; };
C.act('a.compose', el => composer(el.dataset.v ? { attach: el.dataset.v } : {}));
C.act('a.follow', el => { const id = el.dataset.id; const co = !!el.dataset.co; const o = co ? C.company(id) : C.user(id);
  if (co) C.toggleFollow(id); else setFollow(id, !followingUser(id)); const on = co ? C.follows(id) : followingUser(id);
  C.rerender(); C.toast(on ? 'Following ' + o.name : 'Unfollowed ' + o.name, () => { if (co) C.toggleFollow(id); else setFollow(id, !on); }); });

C.route('/feed', { title: (p, q) => q.sort === 'recent' ? 'Feed: Most recent' : 'Feed',
  render(params, q){ ensure(); const ps = feedPosts(q); const lim = +q.n || 12;
    const filters = [['', 'All'], ['connections', 'Connections'], ['following', 'Following'], ['companies', 'Companies']];
    return html`<h1 class="sr">Home feed</h1><div class="l3">
      <aside class="rail-l"><div class="sticky stack">${miniProfile()}</div></aside>
      <div class="stack a-feed">
        ${startPost()}
        <div class="row between a-feedbar"><div class="seg" role="tablist" aria-label="Filter feed">${filters.map(([v, l]) => html`<button role="tab" type="button" aria-selected="${String((q.filter || '') === v)}" data-act="a.feed.filter" data-v="${v}">${l}</button>`)}</div>
          <button type="button" class="btn plain sm" data-act="a.feed.sort" aria-haspopup="menu"><span class="muted">Sort by:</span> ${q.sort === 'recent' ? 'Recent' : 'Top'} ${icon('chevD', 14)}</button></div>
        ${ps.length ? ps.slice(0, lim).map(p => postCard(p)) : html`<div class="card">${C.ui.empty('filter', q.filter ? 'No posts match this filter' : 'Your feed is quiet', q.filter ? 'Try another filter, or see everything.' : 'Follow people, companies and hashtags to fill your feed.', q.filter ? html`<button class="btn" data-act="a.feed.filter" data-v="">Clear Filters</button>` : html`<a class="btn prominent" href="#/mynetwork">Grow Your Network</a>`)}</div>`}
        ${ps.length > lim ? html`<button type="button" class="btn a-loadmore" data-act="a.feed.more" data-n="${lim + 12}">Show More Posts</button>` : ps.length ? html`<p class="small muted a-end">You are all caught up.</p>` : ''}
      </div>
      <aside class="rail-r"><div class="sticky stack">
        <section class="card" aria-labelledby="a-add-h"><div class="hd"><h2 id="a-add-h" class="a-rail-h">Add to your feed</h2></div><ul class="list a-follows">${suggestions(3).map(followRow)}</ul><div class="ft"><a class="link-chev a-lc" href="#/mynetwork/following">View All Recommendations</a></div></section>
        ${newsCard()}
      </div></aside></div>`; },
  mount(el, p, q){ if (q.compose) { const h = '#/feed' + (q.sort ? '?sort=' + q.sort : ''); history.replaceState(null, '', h); composer(); } } });
C.act('a.feed.filter', el => C.setQuery({ filter: el.dataset.v, n:'' }));
C.act('a.feed.more', el => C.setQuery({ n: el.dataset.n }));
C.act('a.feed.sort', el => C.menu(el, [{ label:'Top', icon:'star', onClick: () => C.setQuery({ sort:'' }) }, { label:'Recent', icon:'clock', onClick: () => C.setQuery({ sort:'recent' }) }]));

/* ---------- post detail ---------- */
C.route('/post/:id', { title: () => 'Post', render({ id }){ ensure(); const p = C.get('posts', id);
  if (!p || !visible(p)) return html`<h1 class="sr">Post</h1><div class="l1"><div class="card">${C.ui.empty('doc', 'This post is not available', 'It may have been deleted, hidden or shared with a smaller audience.', html`<a class="btn prominent" href="#/feed">Go to Feed</a>`)}</div></div>`;
  const real = p.kind === 'repost' ? C.get('posts', p.repostOf) || p : p; const au = author(real);
  const more = C.where('posts', x => x.author === real.author && x.id !== real.id && visible(x) && x.kind !== 'repost').sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  return html`<h1 class="sr">Post by ${au?.name}</h1><div class="l2"><div class="stack">${postCard(p, { detail:true, ctx:'' })}</div>
    <aside class="stack">${au && !au.isCo ? html`<section class="card a-authcard">${profileCardInner(C.user(real.author), { wide:true })}</section>` : ''}
      ${more.length ? html`<section class="card" aria-labelledby="a-more-h"><div class="hd"><h2 id="a-more-h" class="a-rail-h">More from ${au.name}</h2></div><ul class="list">${more.map(x => html`<li class="link"><a class="a-stretch stack s4" href="#/post/${x.id}"><span class="small clamp2">${plainText(x.text) || (x.poll ? 'Poll: ' + x.poll.q : 'Post')}</span><span class="tiny muted num">${C.fmt.num(rxTotal(x))} reactions · ${C.fmt.ago(x.createdAt)}</span></a></li>`)}</ul></section>` : ''}
    </aside></div>`; } });

/* ---------- saved ---------- */
C.route('/saved', { title:'Saved items', render(){ ensure(); const ss = C.col('saved').filter(s => s.post).map(s => C.get('posts', s.post)).filter(p => p && visible(p));
  return html`<div class="l1"><div class="page-head"><div><div class="eyebrow">My items</div><h1>Saved posts</h1></div>${C.ui.segLinks([['#/saved', 'Posts', ss.length], ['#/my-items/jobs?tab=saved', 'Jobs']], '#/saved')}</div>
    <div class="stack">${ss.length ? ss.map(p => postCard(p, { ctx:'' })) : html`<div class="card">${C.ui.empty('bookmark', 'No saved posts yet', 'Save posts from your feed to read them later. Only you can see what you save.', html`<a class="btn prominent" href="#/feed">Browse Your Feed</a>`)}</div>`}</div></div>`; } });

/* ---------- hashtags (F6) ---------- */
C.route('/hashtag/:tag', { title: ({ tag }) => '#' + tag, render({ tag }, q){ ensure(); tag = tag.toLowerCase().replace(/^#/, '');
  let ps = C.col('posts').filter(p => visible(p) && p.kind !== 'repost' && postTags(p).includes(tag));
  ps = q.sort === 'recent' ? ps.sort((a, b) => b.createdAt - a.createdAt) : ps.sort((a, b) => score(b) - score(a));
  const on = C.follows('#' + tag); const followers = 4000 + C.hash(tag) % 180000 + (on ? 1 : 0);
  const others = trending(8).filter(t => t.tag !== tag).slice(0, 5);
  return html`<div class="l2"><div class="stack">
      <section class="card pad a-taghead"><div class="row top"><span class="a-tagic">${icon('hash', 28)}</span><div class="grow"><h1>#${tag}</h1><p class="small muted num">${C.fmt.num(followers)} followers · ${plural(ps.length, 'post')}</p></div>
        <button class="btn ${on ? '' : 'prominent'}" data-act="a.tag.follow" data-tag="${tag}" aria-pressed="${String(on)}">${on ? html`${icon('check', 16)}Following` : html`${icon('plus', 16)}Follow`}</button></div>
        ${NEWS[tag] ? html`<p class="small" style="margin-top:12px">${NEWS[tag]}. Follow to see more posts like these in your feed.</p>` : ''}</section>
      <div class="row between"><h2 class="section-title" style="padding:0 4px">Posts</h2>${C.ui.seg([['top', 'Top'], ['recent', 'Recent']], q.sort === 'recent' ? 'recent' : 'top', 'a.tag.sort')}</div>
      ${ps.length ? ps.map(p => postCard(p, { ctx:'' })) : html`<div class="card">${C.ui.empty('hash', 'No posts with #' + tag + ' yet', 'Start the conversation. Posts that use this hashtag show up here.', html`<button class="btn prominent" data-act="a.tag.post" data-tag="${tag}">Create a Post</button>`)}</div>`}
    </div>
    <aside class="stack"><section class="card" aria-labelledby="a-tt-h"><div class="hd"><h2 id="a-tt-h" class="a-rail-h">Trending hashtags</h2></div><ul class="list">${others.map(t => html`<li class="link"><a class="a-stretch row" href="#/hashtag/${t.tag}"><span class="a-ic-tile">${icon('hash', 18)}</span><span class="grow"><span class="strong small">#${t.tag}</span><span class="tiny muted" style="display:block">${plural(t.posts, 'post')}</span></span>${C.follows('#' + t.tag) ? html`<span class="badge">Following</span>` : ''}</a></li>`)}</ul></section></aside></div>`; } });
C.act('a.tag.follow', el => { const t = '#' + el.dataset.tag; const on = C.toggleFollow(t); C.rerender(); C.toast(on ? 'Following ' + t : 'Unfollowed ' + t, () => C.toggleFollow(t)); });
C.act('a.tag.sort', el => C.setQuery({ sort: el.dataset.v === 'recent' ? 'recent' : '' }));
C.act('a.tag.post', el => composer({ prefill: '\n\n#' + el.dataset.tag }));

/* ---------- person card + relationship buttons ---------- */
const relBtn = (u, cls='') => { if (!u || u.id === meId()) return '';
  if (C.isConn(meId(), u.id)) return html`<button class="btn ${cls} tinted" data-act="a.msg" data-id="${u.id}">${icon('send', 16)}Message</button>`;
  if (pendingIn(u.id)) return html`<button class="btn ${cls} prominent" data-act="a.inv.accept" data-id="${pendingIn(u.id).id}">Accept</button>`;
  if (pendingOut(u.id)) return html`<button class="btn ${cls}" data-act="a.inv.withdrawFor" data-id="${u.id}" aria-label="Pending. Withdraw invitation to ${u.name}">${icon('clock', 16)}Pending</button>`;
  if (u.creator && !followingUser(u.id)) return html`<button class="btn ${cls} outline" data-act="a.follow" data-id="${u.id}">${icon('plus', 16)}Follow</button>`;
  return html`<button class="btn ${cls} outline" data-act="a.connect" data-id="${u.id}">${icon('plus', 16)}Connect</button>`; };
function profileCardInner(u, o={}){ if (!u) return ''; const m = C.mutuals(u.id);
  return html`<div class="a-pc-cover" style="${coverStyle(u)}"></div>${o.dismiss ? html`<button class="iconbtn a-pc-x" data-act="a.pymk.dismiss" data-id="${u.id}" aria-label="Dismiss ${u.name}">${icon('x', 18)}</button>` : ''}
    <div class="a-pc-body"><a href="#/in/${u.id}" class="a-pc-av" tabindex="-1" aria-hidden="true">${C.avatar(u, 72)}</a>
      <h3 class="a-pc-name"><a href="#/in/${u.id}">${u.name}</a></h3><p class="small muted clamp2 a-pc-hl">${u.headline}</p>
      <p class="tiny muted a-pc-mut">${o.reason && !m.length ? o.reason : m.length ? html`<span class="a-mutav" aria-hidden="true">${m.slice(0, 2).map(x => C.avatar(C.user(x), 18, { ring:false }))}</span>${plural(m.length, 'mutual connection')}` : u.creator ? C.fmt.compact(u.followers) + ' followers' : u.location}</p>
      <div class="a-pc-act">${relBtn(u, 'sm')}</div></div>`; }
C.profileCard = (u, o={}) => { u = typeof u === 'string' ? C.user(u) : u; if (!u) return ''; return html`<div class="card a-pc">${profileCardInner(u, o)}</div>`; };
C.act('a.msg', el => openChat(el.dataset.id));
C.act('a.pymk.dismiss', el => { const id = el.dataset.id; A().dismissed.push(id); C.save(); C.rerender(); C.toast('We will not suggest this person again', () => { const d = A().dismissed; d.splice(d.indexOf(id), 1); C.save(); }); });

/* ---------- connect with note (N2) ---------- */
C.connect = (uid) => { ensure(); const u = C.user(uid); if (!u || uid === meId()) return;
  if (C.isConn(meId(), uid)) { C.toast('You are already connected with ' + u.name); return; }
  if (pendingOut(uid)) { C.toast('Invitation to ' + u.name + ' is pending'); return; }
  if (pendingIn(uid)) { acceptInv(pendingIn(uid)); return; }
  const send = (note) => { const inv = C.insert('invitations', { from: meId(), to: uid, note: note || '', status:'pending' }); setFollow(uid, true); C.audit('invite.send', uid); C.rerender();
    C.toast('Invitation sent to ' + u.name, () => { C.remove('invitations', inv.id); }); };
  dialog({ title:'Add a note to your invitation?', size:'narrow', body: html`<div class="stack"><div class="row">${C.avatar(u, 48, { ring:false })}<div class="grow" style="min-width:0"><div class="strong">${u.name}</div><div class="small muted clamp2">${u.headline}</div></div></div>
      <p class="small muted">Personalise your invitation to ${firstName(u)}. Members are more likely to accept invitations that include a note.</p>
      <div class="field hide" id="a-note-f"><label for="a-note">Your note</label><textarea id="a-note" class="textarea" maxlength="300" placeholder="For example, we met at the Product Summit in Bengaluru." aria-describedby="a-note-c"></textarea><span class="hint num" id="a-note-c">0/300</span></div></div>`,
    foot: html`<button class="btn" id="a-nn">Send Without a Note</button><button class="btn prominent" id="a-an">Add a Note</button>`,
    onMount(root, close){ const f = C.qs('#a-note-f', root), ta = C.qs('#a-note', root), an = C.qs('#a-an', root), nn = C.qs('#a-nn', root), c = C.qs('#a-note-c', root); let noteMode = false;
      ta.addEventListener('input', () => { c.textContent = ta.value.length + '/300'; an.disabled = noteMode && !ta.value.trim(); });
      nn.onclick = () => { close(); send(''); };
      an.onclick = () => { if (!noteMode) { noteMode = true; f.classList.remove('hide'); an.textContent = 'Send'; an.disabled = true; nn.textContent = 'Cancel'; nn.onclick = () => close(); ta.focus(); return; } close(); send(ta.value.trim()); }; } });
};
C.act('a.connect', el => C.connect(el.dataset.id));
const acceptInv = (inv) => { const u = C.user(inv.from); inv.status = 'accepted'; const c = C.insert('connections', { a: meId(), b: inv.from }); C.save(); C.audit('invite.accept', inv.from); C.rerender();
  C.toast((u ? u.name : 'They') + ' is now a connection', () => { inv.status = 'pending'; C.remove('connections', c.id); }); };
C.act('a.inv.accept', el => { const inv = C.get('invitations', el.dataset.id); inv && acceptInv(inv); });
C.act('a.inv.ignore', el => { const inv = C.get('invitations', el.dataset.id); if (!inv) return; inv.status = 'ignored'; C.save(); C.rerender(); C.toast('Invitation ignored', () => { inv.status = 'pending'; C.save(); }); });
const withdraw = async inv => { const u = C.user(inv.to); if (await C.confirm({ title:'Withdraw invitation?', body:'If you withdraw now, you will not be able to resend an invitation to ' + (u ? u.name : 'this member') + ' for up to 3 weeks.', ok:'Withdraw', danger:true })) {
  C.remove('invitations', inv.id); C.audit('invite.withdraw', inv.to); C.rerender(); C.toast('Invitation withdrawn'); } };
C.act('a.inv.withdraw', el => { const inv = C.get('invitations', el.dataset.id); inv && withdraw(inv); });
C.act('a.inv.withdrawFor', el => { const inv = pendingOut(el.dataset.id); inv && withdraw(inv); });
const removeConn = async uid => { const u = C.user(uid); if (await C.confirm({ title:'Remove connection?', body:'This removes ' + u.name + ' from your connections. They will not be notified. You can send a new invitation later.', ok:'Remove Connection', danger:true })) {
  C.where('connections', c => (c.a === meId() && c.b === uid) || (c.b === meId() && c.a === uid)).forEach(c => C.remove('connections', c.id)); C.audit('connection.remove', uid); C.rerender(); C.toast('Removed ' + u.name + ' from your connections'); } };
const blockUser = async uid => { const u = C.user(uid); if (await C.confirm({ title:'Block ' + u.name + '?', body:'You will not be able to see or message each other, and any connection between you will be removed. They will not be notified.', ok:'Block', danger:true })) {
  C.where('connections', c => (c.a === meId() && c.b === uid) || (c.b === meId() && c.a === uid)).forEach(c => C.remove('connections', c.id));
  C.where('invitations', i => (i.from === uid && i.to === meId()) || (i.to === uid && i.from === meId())).forEach(i => C.remove('invitations', i.id));
  setFollow(uid, false); C.insert('blocks', { user: uid }); C.audit('member.block', uid); C.rerender(); C.toast('You blocked ' + u.name); } };
C.act('a.unblock', el => { const b = C.col('blocks').find(b => b.user === el.dataset.id); if (b) { C.remove('blocks', b.id); C.audit('member.unblock', el.dataset.id); C.rerender(); C.toast('Unblocked'); } });

/* ---------- profile (P1/P2) ---------- */
const topicsOf = u => u.topics && u.topics.length ? u.topics : u.creator ? [...new Set(C.where('posts', p => p.author === u.id).flatMap(postTags))].slice(0, 5).concat(['leadership','careers','startups','ai','design'].filter((t, i) => (C.hash(u.id) >> i) & 1)).slice(0, 3) : [];
const followFirst = u => u.creator && !C.isConn(meId(), u.id) && !pendingIn(u.id);
const pid = id => id === 'me' ? meId() : id;
const isMe = u => u && u.id === meId();
const ym = t => months.format(new Date(t));
const dur = (s, e) => { const a = new Date(s), b = e ? new Date(e) : new Date(); let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1; m = Math.max(1, m);
  const y = Math.floor(m / 12), mo = m % 12; return [y ? y + (y === 1 ? ' yr' : ' yrs') : '', mo ? mo + (mo === 1 ? ' mo' : ' mos') : ''].filter(Boolean).join(' '); };
const coName = e => C.company(e.company)?.name || e.companyName || e.company || '';
const recsTo = id => C.where('recommendations', r => r.to === id);
const recsFrom = id => C.where('recommendations', r => r.from === id);
const strength = u => { const items = [
  ['headline', 'Write a headline', !!(u.headline && u.headline.length > 10), 'intro'], ['about', 'Add a summary in About', (u.about || '').length >= 40, 'about'],
  ['location', 'Add your location', !!u.location, 'intro'], ['exp', 'Add a position', (u.exp || []).length > 0, 'exp'], ['edu', 'Add education', (u.edu || []).length > 0, 'edu'],
  ['skills', 'Add at least 5 skills', (u.skills || []).length >= 5, 'skills'], ['certs', 'Add a licence or certification', (u.certs || []).length > 0, 'cert'],
  ['langs', 'Add a language', (u.langs || []).length > 0, 'lang'], ['featured', 'Feature a post', (u.featured || []).length > 0, 'featured'],
  ['recs', 'Get a recommendation', recsTo(u.id).length > 0, 'askrec'], ['otw', 'Tell recruiters you are open to work', !!u.openToWork || !!u.hiring, 'otw'] ];
  const done = items.filter(i => i[2]).length; const pct = Math.round(done / items.length * 100);
  return { items, pct, level: pct >= 100 ? 'All-Star' : pct >= 70 ? 'Advanced' : pct >= 40 ? 'Intermediate' : 'Beginner' }; };
const secHead = (id, title, u, addAct, editAct) => html`<div class="row between a-sh"><h2 id="sec-${id}">${title}</h2>${isMe(u) ? html`<span class="row">${addAct ? html`<button class="iconbtn" data-act="a.ed" data-k="${addAct}" aria-label="Add ${title.toLowerCase()}">${icon('plus')}</button>` : ''}${editAct ? html`<button class="iconbtn" data-act="a.ed" data-k="${editAct}" aria-label="Edit ${title.toLowerCase()}">${icon('pen', 18)}</button>` : ''}</span>` : ''}</div>`;
const endorsed = (uid, skill) => C.col('endorsements').some(e => e.from === meId() && e.to === uid && e.skill === skill);
const endorsers = (u, s) => { const conns = C.connsOf(u.id).map(C.user).filter(Boolean); const n = Math.min(conns.length, s.endorsements || 0); if (!n) return []; const st = C.hash(u.id + s.name) % conns.length; return [...conns.slice(st), ...conns.slice(0, st)].slice(0, Math.min(n, 2)); };

function activityItems(u, type, lim){
  if (type === 'comments') { const cs = C.where('comments', c => c.author === u.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, lim);
    return cs.length ? html`<ul class="list a-actlist">${cs.map(c => { const p = C.get('posts', c.post); const au = author(p); return html`<li class="link"><a class="a-stretch stack s4" href="#/post/${c.post}"><span class="tiny muted">${u.id === meId() ? 'You' : firstName(u)} commented on ${au ? au.name + "'s" : 'a'} post · ${C.fmt.ago(c.createdAt)}</span><span class="small clamp2">${plainText(c.text)}</span>${p ? html`<span class="tiny muted clamp2 a-actsrc">${plainText(p.text) || 'Post'}</span>` : ''}</a></li>`; })}</ul>` : null; }
  const ps = type === 'reactions' ? C.where('posts', p => visible(p) && (p.reactions || {})[u.id] && p.author !== u.id) : C.where('posts', p => visible(p) && p.author === u.id);
  const sorted = ps.sort((a, b) => b.createdAt - a.createdAt).slice(0, lim); if (!sorted.length) return null;
  return lim <= 3 ? html`<div class="a-actgrid">${sorted.map(p => { const real = p.kind === 'repost' ? C.get('posts', p.repostOf) : p; if (!real) return ''; const r = (p.reactions || {})[u.id];
      return html`<a class="a-acttile" href="#/post/${real.id}"><span class="tiny muted">${type === 'reactions' ? (isMe(u) ? 'You' : firstName(u)) + ' reacted ' + RXM[r][1].toLowerCase() : p.kind === 'repost' ? 'Reposted' : 'Posted'} · ${C.fmt.ago(p.createdAt)}</span>${real.media?.kind === 'image' ? html`<span class="a-thumb" style="--h:${real.media.hue}"></span>` : ''}<span class="small clamp3">${plainText(real.text) || (real.poll ? 'Poll: ' + real.poll.q : 'Post')}</span><span class="row tiny muted a-tile-ft">${rxBadge('like', 14)}<span class="num">${C.fmt.num(rxTotal(real))}</span><span class="grow"></span><span class="num">${plural(cmtsOf(real.id).length, 'comment')}</span></span></a>`; })}</div>`
    : html`<div class="stack">${sorted.map(p => postCard(p, { ctx: type === 'reactions' ? (isMe(u) ? 'You' : u.name) + ' reacted to this' : '' }))}</div>`;
}

C.route('/in/:id', { title: ({ id }) => C.user(pid(id))?.name || 'Profile', render({ id }, q){ ensure(); const u = C.user(pid(id));
  if (!u) return html`<h1 class="sr">Profile</h1><div class="l1"><div class="card">${C.ui.empty('user', 'This profile is not available', 'The member may have left Circle or changed their link.', html`<a class="btn prominent" href="#/mynetwork">Find People</a>`)}</div></div>`;
  if (isBlocked(u.id)) return html`<div class="l1"><div class="card pad stack" style="align-items:center;text-align:center"><span class="empty"><span class="ic-lg">${icon('shield', 26)}</span></span><h1 style="font-size:22px">You blocked ${u.name}</h1><p class="small muted">You cannot see each other's profiles, posts or messages.</p><button class="btn" data-act="a.unblock" data-id="${u.id}">Unblock</button></div></div>`;
  const me = isMe(u); const nConn = connCount(u.id); const m = C.mutuals(u.id); const st = me && strength(u);
  const ringOff = u.otw && u.otw.visibility === 'recruiters';
  const exps = (u.exp || []).slice().sort((a, b) => (b.end == null) - (a.end == null) || b.start - a.start);
  const skillsAll = q.skills === 'all'; const skills = (u.skills || []).slice().sort((a, b) => b.endorsements - a.endorsements);
  const recTab = q.rec === 'given' ? 'given' : 'received'; const recs = (recTab === 'given' ? recsFrom(u.id) : recsTo(u.id)).filter(r => me || !r.hidden);
  const feat = (u.featured || []).map(x => C.get('posts', x)).filter(Boolean);
  const actType = ['comments','reactions'].includes(q.act) ? q.act : 'posts';
  const also = C.col('users').filter(x => x.id !== u.id && x.id !== meId() && !isBlocked(x.id) && (x.company === u.company || x.title === u.title)).slice(0, 5);
  const also2 = also.length < 5 ? C.col('users').filter(x => x.id !== u.id && x.id !== meId() && !also.includes(x)).sort((a, b) => C.hash(u.id + a.id) - C.hash(u.id + b.id)).slice(0, 5 - also.length) : [];
  const cur = exps.find(e => e.end == null); const school = (u.edu || [])[0];
  const views = me ? viewsIn(90) : 0;
  return html`<div class="l2 a-prof"><div class="stack">
    <section class="card a-phead" aria-labelledby="a-pname">
      <div class="a-cover" style="${coverStyle(u)}">${C.raw('<svg class="a-cover-art" viewBox="0 0 800 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="640" cy="40" r="60"/><circle cx="640" cy="40" r="110"/><circle cx="640" cy="40" r="160"/><circle cx="640" cy="40" r="210"/><circle cx="90" cy="230" r="80"/><circle cx="90" cy="230" r="130"/></g></svg>')}
        ${me ? html`<button class="iconbtn a-cover-edit" data-act="a.ed" data-k="cover" aria-label="Change cover colour">${icon('pen', 18)}</button>` : ''}</div>
      <div class="a-phead-in">
        <div class="row between top a-pav-row"><div class="a-pav">${C.avatar(u, 136, { ring: !ringOff })}</div>${me ? html`<button class="iconbtn a-pedit" data-act="a.ed" data-k="intro" aria-label="Edit intro">${icon('pen', 20)}</button>` : ''}</div>
        <div class="a-pgrid2"><div class="grow" style="min-width:0">
          <div class="row wrap a-pnrow"><h1 id="a-pname">${u.name}</h1>${u.premium ? C.ui.premium() : ''}${u.pronouns ? html`<span class="small muted">${u.pronouns}</span>` : ''}${!me ? html`<span class="small muted">· ${C.degreeLabel(u.id)}</span>` : ''}</div>
          <p class="a-hl">${u.headline}</p>
          ${topicsOf(u).length ? html`<p class="small a-talks"><span class="muted">Talks about </span>${topicsOf(u).map((t, i) => html`${i ? ', ' : ''}<a href="#/hashtag/${t}">#${t}</a>`)}</p>` : ''}
          <div class="row wrap a-badges">${u.openToWork ? html`<span class="badge green">${icon('briefcase', 14)}Open to work</span>` : ''}${u.hiring ? html`<span class="badge purple">${icon('users', 14)}Hiring</span>` : ''}${u.creator ? html`<span class="badge">${icon('pen', 14)}Creator</span>` : ''}</div>
          <p class="small muted a-loc">${u.location} <span aria-hidden="true">·</span> <button class="a-lnk" data-act="a.contact" data-id="${u.id}">Contact Info</button></p>
          <p class="small a-cc"><a class="strong" href="${me ? '#/mynetwork/connections' : '#/in/' + u.id}">${connLabel(nConn)}</a> <span class="muted">· ${C.fmt.num(u.followers || 0)} followers</span></p>
          ${!me && m.length ? html`<p class="small muted row a-mut"><span class="a-mutav" aria-hidden="true">${m.slice(0, 3).map(x => C.avatar(C.user(x), 22, { ring:false }))}</span><span>${mutualLine(u.id)}</span></p>` : ''}
        </div>
        <ul class="a-pside">${cur ? html`<li><a class="row" href="#/company/${cur.company}">${C.avatar(C.company(cur.company) || { name: coName(cur), id:'x' }, 32, { square:true })}<span class="small strong clamp2">${coName(cur)}</span></a></li>` : ''}${school ? html`<li class="row">${C.avatar({ name: school.school, id: school.school }, 32, { square:true })}<span class="small strong clamp2">${school.school}</span></li>` : ''}</ul></div>
        <div class="row wrap a-pacts">${me ? html`
            <button class="btn prominent" data-act="a.opento" aria-haspopup="menu">Share Availability</button>
            <button class="btn tinted" data-act="a.addsec" aria-haspopup="menu">Add Profile Section</button>
            <button class="btn" data-act="a.ed" data-k="enhance">Enhance Profile</button>`
          : followFirst(u) ? html`<button class="btn prominent" data-act="a.pfollow" data-id="${u.id}" aria-pressed="${String(followingUser(u.id))}">${followingUser(u.id) ? html`${icon('check', 16)}Following` : html`${icon('plus', 16)}Follow`}</button><button class="btn tinted" data-act="a.msg" data-id="${u.id}">Message</button>${pendingOut(u.id) ? html`<button class="btn" data-act="a.inv.withdrawFor" data-id="${u.id}">${icon('clock', 16)}Pending</button>` : ''}<button class="btn icon" data-act="a.pmore" data-id="${u.id}" aria-haspopup="menu" aria-label="More actions for ${u.name}">${icon('more')}</button>`
          : html`${C.isConn(meId(), u.id) ? html`<button class="btn prominent" data-act="a.msg" data-id="${u.id}">${icon('send', 16)}Message</button>` : pendingIn(u.id) ? html`<button class="btn prominent" data-act="a.inv.accept" data-id="${pendingIn(u.id).id}">Accept Invitation</button>` : pendingOut(u.id) ? html`<button class="btn" data-act="a.inv.withdrawFor" data-id="${u.id}">${icon('clock', 16)}Pending</button>` : html`<button class="btn prominent" data-act="a.connect" data-id="${u.id}">${icon('plus', 16)}Connect</button>`}
            ${!C.isConn(meId(), u.id) ? html`<button class="btn tinted" data-act="a.msg" data-id="${u.id}">Message</button>` : ''}
            <button class="btn" data-act="a.pfollow" data-id="${u.id}" aria-pressed="${String(followingUser(u.id))}">${followingUser(u.id) ? html`${icon('check', 16)}Following` : html`${icon('plus', 16)}Follow`}</button>
            <button class="btn icon" data-act="a.pmore" data-id="${u.id}" aria-haspopup="menu" aria-label="More actions for ${u.name}">${icon('more')}</button>`}</div>
        ${u.openToWork && u.otw ? html`<div class="a-otw"><div class="grow"><div class="strong small">Open to work</div><div class="small clamp2">${(u.otw.titles || []).join(', ')}${u.otw.locations?.length ? ' · ' + u.otw.locations.join(', ') : ''}</div>${me ? html`<div class="tiny muted">${u.otw.visibility === 'recruiters' ? 'Visible to recruiters only' : 'Visible to all Circle members'}</div>` : ''}</div>${me ? html`<button class="iconbtn" data-act="a.otw" aria-label="Edit open to work preferences">${icon('pen', 18)}</button>` : ''}</div>` : ''}
      </div></section>

    ${me ? html`<section class="card pad a-strength" aria-labelledby="sec-str"><div class="row between"><h2 id="sec-str">Profile strength</h2><span class="badge ${st.pct >= 100 ? 'green' : 'blue'}">${st.level}</span></div>
      <div class="a-meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${st.pct}" aria-label="Profile strength ${st.pct}%"><span style="width:${st.pct}%"></span></div>
      <p class="small muted num">${st.pct}% complete. ${st.pct < 100 ? 'Profiles with more sections get up to 5 times more views.' : 'Your profile is complete.'}</p>
      ${st.items.filter(i => !i[2]).slice(0, 2).map(i => html`<div class="row a-strow"><span class="a-ic-tile">${icon('sparkle', 18)}</span><span class="small grow">${i[1]}</span><button class="btn sm tinted" data-act="a.ed" data-k="${i[3]}">${({ intro:'Edit Intro', about:'Add About', exp:'Add Position', edu:'Add Education', skills:'Add Skills', cert:'Add Licence', lang:'Add Language', featured:'Add Featured', askrec:'Ask Now', otw:'Get Started' })[i[3]]}</button></div>`)}</section>
      <section class="card pad" aria-labelledby="sec-an"><div class="row between"><h2 id="sec-an">Analytics</h2><span class="tiny muted row">${icon('eye', 14)}Private to you</span></div>
        <div class="a-an">
          <a class="a-anbox" href="#/me/profile-views">${icon('users', 22)}<span><span class="strong num">${C.fmt.num(views)} profile views</span><span class="tiny muted" style="display:block">Discover who viewed your profile</span></span></a>
          <a class="a-anbox" href="#/analytics">${icon('chart', 22)}<span><span class="strong num">${C.fmt.compact(myImpressions())} post impressions</span><span class="tiny muted" style="display:block">Check out who is engaging with your posts</span></span></a>
          <a class="a-anbox" href="#/me/profile-views?tab=search">${icon('search', 22)}<span><span class="strong num">${C.fmt.num(40 + C.hash(u.id) % 80)} search appearances</span><span class="tiny muted" style="display:block">See how often you appear in search</span></span></a>
        </div></section>` : ''}

    ${me ? html`<section class="card pad" aria-labelledby="sec-creator"><div class="row between a-sh"><h2 id="sec-creator">Creator mode</h2><button class="iconbtn" data-act="a.ed" data-k="creator" aria-label="Edit creator mode">${icon('pen', 18)}</button></div>
      <ul class="list a-crlist"><li><span class="grow"><span class="strong small">Make Follow your primary button</span><span class="tiny muted" style="display:block">${u.creator ? 'On. Visitors see Follow first; Connect moves to More.' : 'Off. Visitors see Connect first.'}</span></span><input type="checkbox" class="switch" role="switch" data-change="a.creator.toggle" ${u.creator ? 'checked' : ''} aria-label="Make Follow your primary button"></li>
      <li><span class="grow"><span class="strong small">Topics you talk about</span><span class="small muted" style="display:block">${topicsOf(u).length ? topicsOf(u).map(t => '#' + t).join(', ') : 'Add up to five hashtags'}</span></span><button class="btn sm tinted" data-act="a.ed" data-k="creator">${topicsOf(u).length ? 'Edit Topics' : 'Add Topics'}</button></li>
      <li class="link"><a class="a-stretch row" href="#/analytics"><span class="grow strong small">Creator analytics</span><span class="tiny muted">Impressions, followers and top posts</span>${icon('chevR', 16)}</a></li></ul></section>` : ''}
    ${u.about || me ? html`<section class="card pad" aria-labelledby="sec-about">${secHead('about', 'About', u, null, 'about')}${u.about ? html`<p class="a-about">${u.about}</p>` : html`<p class="small muted">Tell people about your work, interests and what you are looking for.</p>`}
      ${u.topSkills?.length || skills.length ? html`<div class="a-topskills"><div class="strong small">Top skills</div><div class="small muted">${skills.slice(0, 5).map(s => s.name).join(' · ')}</div></div>` : ''}</section>` : ''}

    ${feat.length || me ? html`<section class="card pad" aria-labelledby="sec-featured">${secHead('featured', 'Featured', u, 'featured')}
      ${feat.length ? html`<div class="a-feat hscroll">${feat.map(p => html`<a class="a-ftile" href="#/post/${p.id}"><span class="tiny muted">Post</span><span class="small clamp3">${plainText(p.text)}</span><span class="row tiny muted a-tile-ft">${rxBadge('like', 14)}<span class="num">${C.fmt.num(rxTotal(p))}</span><span class="grow"></span><span class="num">${plural(cmtsOf(p.id).length, 'comment')}</span></span></a>`)}</div>` : html`<p class="small muted">Showcase posts you are proud of. Use Feature on Top of Profile from any of your posts.</p>`}</section>` : ''}

    <section class="card a-actsec" id="activity" aria-labelledby="sec-activity"><div class="pad" style="padding-bottom:0"><div class="row between a-sh"><div><h2 id="sec-activity">Activity</h2><p class="small muted a-follow-n num">${C.fmt.num(u.followers || 0)} followers</p></div>${me ? html`<button class="btn sm outline" data-act="a.compose">Create a Post</button>` : ''}</div>
      ${C.ui.seg([['posts', 'Posts'], ['comments', 'Comments'], ['reactions', 'Reactions']], actType, 'a.actseg')}</div>
      <div class="pad">${activityItems(u, actType, 3) || html`<p class="small muted">${isMe(u) ? 'You have' : firstName(u) + ' has'} no recent ${actType} to show.</p>`}</div>
      <div class="ft a-ftlink"><a class="link-chev a-lc" href="#/in/${me ? 'me' : u.id}/activity?type=${actType}">Show All Activity</a></div></section>

    <section class="card pad" aria-labelledby="sec-exp">${secHead('exp', 'Experience', u, 'exp')}
      ${exps.length ? html`<ul class="a-items">${exps.map(e => { const c = C.company(e.company); return html`<li class="a-item">${c ? html`<a href="#/company/${c.id}" tabindex="-1" aria-hidden="true">${C.avatar(c, 48, { square:true })}</a>` : C.avatar({ name: coName(e), id: coName(e) }, 48, { square:true })}
        <div class="grow" style="min-width:0"><div class="strong">${e.title}</div><div class="small">${c ? html`<a href="#/company/${c.id}">${c.name}</a>` : coName(e)} · ${e.type || 'Full-time'}</div><div class="small muted num">${ym(e.start)} - ${e.end ? ym(e.end) : 'Present'} · ${dur(e.start, e.end)}</div><div class="small muted">${e.location || ''}</div>${e.desc ? html`<p class="small a-desc">${e.desc}</p>` : ''}</div>
        ${me ? html`<button class="iconbtn" data-act="a.ed" data-k="exp" data-id="${e.id}" aria-label="Edit ${e.title} at ${coName(e)}">${icon('pen', 18)}</button>` : ''}</li>`; })}</ul>` : html`<p class="small muted">No positions added yet.</p>`}</section>

    <section class="card pad" aria-labelledby="sec-edu">${secHead('edu', 'Education', u, 'edu')}
      ${(u.edu || []).length ? html`<ul class="a-items">${u.edu.map(e => html`<li class="a-item">${C.avatar({ name: e.school, id: e.school }, 48, { square:true })}<div class="grow"><div class="strong">${e.school}</div><div class="small">${e.degree}</div><div class="small muted num">${e.start} - ${e.end}</div></div>${me ? html`<button class="iconbtn" data-act="a.ed" data-k="edu" data-id="${e.id}" aria-label="Edit ${e.school}">${icon('pen', 18)}</button>` : ''}</li>`)}</ul>` : html`<p class="small muted">No education added yet.</p>`}</section>

    ${(u.certs || []).length || me ? html`<section class="card pad" aria-labelledby="sec-cert">${secHead('cert', 'Licences and certifications', u, 'cert')}
      ${(u.certs || []).length ? html`<ul class="a-items">${u.certs.map(c => html`<li class="a-item"><span class="a-ic-tile lg">${icon('award', 22)}</span><div class="grow"><div class="strong">${c.name}</div><div class="small">${c.org}</div><div class="small muted num">Issued ${c.year}</div></div>${me ? html`<button class="iconbtn" data-act="a.ed" data-k="cert" data-id="${c.id}" aria-label="Edit ${c.name}">${icon('pen', 18)}</button>` : ''}</li>`)}</ul>` : html`<p class="small muted">Add licences and certifications to stand out to recruiters.</p>`}</section>` : ''}

    <section class="card" aria-labelledby="sec-skills"><div class="pad" style="padding-bottom:8px">${secHead('skills', 'Skills', u, 'skills', 'skills')}</div>
      ${skills.length ? html`<ul class="list a-skills">${(skillsAll ? skills : skills.slice(0, 3)).map(s => { const en = endorsed(u.id, s.name); const ppl = endorsers(u, s);
        return html`<li><div class="grow" style="min-width:0"><div class="strong">${s.name}</div>${s.endorsements ? html`<div class="small muted row a-endr">${ppl.length ? html`<span class="a-mutav" aria-hidden="true">${ppl.map(x => C.avatar(x, 18, { ring:false }))}</span>` : ''}<span class="num">${ppl.length ? 'Endorsed by ' + ppl[0].name + (s.endorsements > 1 ? ' and ' + plural(s.endorsements - 1, 'other') : '') : plural(s.endorsements, 'endorsement')}</span></div>` : html`<div class="small muted">No endorsements yet</div>`}</div>
          ${!me && C.isConn(meId(), u.id) ? html`<button class="btn sm ${en ? 'tinted' : 'outline'}" data-act="a.endorse" data-id="${u.id}" data-skill="${s.name}" aria-pressed="${String(en)}">${en ? html`${icon('check', 16)}Endorsed` : 'Endorse'}</button>` : ''}</li>`; })}</ul>` : html`<p class="small muted pad" style="padding-top:0">No skills added yet.</p>`}
      ${skills.length > 3 ? html`<div class="ft a-ftlink"><button class="a-lnk link-chev" data-act="a.skills.all">${skillsAll ? 'Show Fewer Skills' : 'Show All ' + skills.length + ' Skills'}</button></div>` : ''}</section>

    <section class="card pad" aria-labelledby="sec-recs"><div class="row between a-sh"><h2 id="sec-recs">Recommendations</h2>${me ? html`<button class="btn sm outline" data-act="a.ed" data-k="askrec">Ask for a Recommendation</button>` : C.isConn(meId(), u.id) ? html`<button class="btn sm outline" data-act="a.rec.write" data-id="${u.id}">Recommend ${firstName(u)}</button>` : ''}</div>
      <div style="margin:4px 0 12px">${C.ui.seg([['received', 'Received', recsTo(u.id).filter(r => me || !r.hidden).length], ['given', 'Given', recsFrom(u.id).length]], recTab, 'a.recseg')}</div>
      ${recs.length ? html`<ul class="a-items">${recs.sort((a, b) => b.createdAt - a.createdAt).map(r => { const o = C.user(recTab === 'given' ? r.to : r.from); if (!o) return ''; return html`<li class="a-item ${r.hidden ? 'a-dim' : ''}"><a href="#/in/${o.id}" tabindex="-1" aria-hidden="true">${C.avatar(o, 48, { ring:false })}</a><div class="grow" style="min-width:0"><a class="strong" href="#/in/${o.id}">${o.name}</a><div class="small muted clamp2">${o.headline}</div><div class="tiny muted">${C.fmt.date(r.createdAt)} · ${r.from === meId() ? 'You' : firstName(C.user(r.from))} ${r.relation}</div><p class="small a-rec">${r.text}</p>${r.hidden ? html`<span class="badge">Hidden from your profile</span>` : ''}</div>
        ${me && recTab === 'received' ? html`<button class="iconbtn" data-act="a.rec.more" data-id="${r.id}" aria-haspopup="menu" aria-label="More actions for recommendation from ${o.name}">${icon('more')}</button>` : ''}</li>`; })}</ul>` : html`<p class="small muted">${recTab === 'given' ? (me ? 'You have' : firstName(u) + ' has') + ' not written any recommendations yet.' : (me ? 'You have' : firstName(u) + ' has') + ' not received any recommendations yet.'}</p>`}</section>

    ${(u.langs || []).length || me ? html`<section class="card pad" aria-labelledby="sec-lang">${secHead('lang', 'Languages', u, 'lang')}
      ${(u.langs || []).length ? html`<ul class="a-items">${u.langs.map((l, i) => html`<li class="a-item"><div class="grow"><div class="strong">${l[0]}</div><div class="small muted">${l[1]} proficiency</div></div>${me ? html`<button class="iconbtn" data-act="a.ed" data-k="lang" data-i="${i}" aria-label="Edit ${l[0]}">${icon('pen', 18)}</button>` : ''}</li>`)}</ul>` : html`<p class="small muted">Add languages you speak.</p>`}</section>` : ''}
  </div>
  <aside class="stack">
    <section class="card" aria-labelledby="a-pav-h"><div class="hd"><h2 id="a-pav-h" class="a-rail-h">People also viewed</h2></div><ul class="list a-plist">${[...also, ...also2].map(x => html`<li><a href="#/in/${x.id}" tabindex="-1" aria-hidden="true">${C.avatar(x, 44)}</a><div class="grow" style="min-width:0"><a class="strong small" href="#/in/${x.id}">${x.name}</a><span class="tiny muted"> · ${C.degreeLabel(x.id)}</span><div class="tiny muted clamp2">${x.headline}</div><div class="a-plist-b">${relBtn(x, 'sm')}</div></div></li>`)}</ul></section>
    ${pymkList(4, u.id).length ? html`<section class="card" aria-labelledby="a-pym-h"><div class="hd"><h2 id="a-pym-h" class="a-rail-h">People you may know</h2></div><ul class="list a-plist">${pymkList(4, u.id).map(x => html`<li><a href="#/in/${x.id}" tabindex="-1" aria-hidden="true">${C.avatar(x, 44)}</a><div class="grow" style="min-width:0"><a class="strong small" href="#/in/${x.id}">${x.name}</a><div class="tiny muted clamp2">${x.headline}</div><div class="a-plist-b">${relBtn(x, 'sm')}</div></div></li>`)}</ul><div class="ft"><a class="link-chev a-lc" href="#/mynetwork">Show All</a></div></section>` : ''}
  </aside></div>`; },
  mount(el, p, q){ if (q.tab === 'activity') { const s = C.qs('#activity', el); s && setTimeout(() => s.scrollIntoView({ block:'start' }), 0); } } });
C.act('a.actseg', el => C.setQuery({ act: el.dataset.v === 'posts' ? '' : el.dataset.v }));
C.act('a.recseg', el => C.setQuery({ rec: el.dataset.v === 'given' ? 'given' : '' }));
C.act('a.skills.all', () => C.setQuery({ skills: C.parse().query.skills === 'all' ? '' : 'all' }));
C.act('a.pfollow', el => { const id = el.dataset.id; const on = !followingUser(id); setFollow(id, on); C.rerender(); C.toast(on ? 'Following ' + C.user(id).name : 'Unfollowed ' + C.user(id).name, () => setFollow(id, !on)); });
C.act('a.pmore', el => { const u = C.user(el.dataset.id); if (!u) return; const items = [
  { label:'Send Profile in a Message', icon:'send', onClick: () => sendDialog('#/in/' + u.id, u.name) },
  { label:'Copy Link to Profile', icon:'link', onClick: () => { copy(linkOf('#/in/' + u.id)); C.toast('Profile link copied'); } } ];
  if (followFirst(u) && !pendingOut(u.id)) items.unshift({ label:'Connect', icon:'plus', onClick: () => C.connect(u.id) });
  if (C.isConn(meId(), u.id)) items.push({ label:'Recommend ' + firstName(u), icon:'star', onClick: () => recWrite(u) }, { label:'Remove Connection', icon:'x', onClick: () => removeConn(u.id) });
  items.push({ sep:true }, { label:'Report or Block', icon:'flag', danger:true, onClick: () => blockUser(u.id) });
  C.menu(el, items); });
C.act('a.contact', el => { const u = C.user(el.dataset.id); const me = isMe(u); const conn = C.isConn(meId(), u.id); const c = C.col('connections').find(c => (c.a === meId() && c.b === u.id) || (c.b === meId() && c.a === u.id));
  const slug = u.name.toLowerCase().replace(/[^a-z]+/g, '-');
  dialog({ title: u.name, size:'narrow', body: html`<div class="stack s16 a-contact"><h3>Contact info</h3>
    <div class="row top">${icon('user', 20)}<div><div class="strong small">Your profile</div><a class="small" href="#/in/${me ? 'me' : u.id}">circle.example/in/${slug}</a></div></div>
    ${u.website || me ? html`<div class="row top">${icon('globe', 20)}<div><div class="strong small">Website</div><span class="small">${u.website ? html`<a href="${u.website}" target="_blank" rel="noopener noreferrer">${u.website.replace(/^https?:\/\//, '')}</a>` : 'Not added'}</span></div></div>` : ''}
    ${me || conn ? html`<div class="row top">${icon('mail', 20)}<div><div class="strong small">Email</div><span class="small">${slug.replace(/-/g, '.')}@example.com</span></div></div>` : html`<p class="small muted">Connect with ${firstName(u)} to see their email address.</p>`}
    ${conn && c ? html`<div class="row top">${icon('users', 20)}<div><div class="strong small">Connected</div><span class="small">${C.fmt.date(c.createdAt)}</span></div></div>` : ''}</div>`,
    foot: me ? html`<button class="btn" data-close>Close</button><button class="btn prominent" data-act="a.ed" data-k="intro">Edit Contact Info</button>` : null }); });
C.act('a.endorse', el => { const u = C.user(el.dataset.id); const sk = (u.skills || []).find(s => s.name === el.dataset.skill); if (!sk) return; const e = C.col('endorsements').find(e => e.from === meId() && e.to === u.id && e.skill === sk.name);
  if (e) { C.remove('endorsements', e.id); sk.endorsements = Math.max(0, sk.endorsements - 1); } else { C.insert('endorsements', { from: meId(), to: u.id, skill: sk.name }); sk.endorsements++; C.audit('skill.endorse', u.id + ':' + sk.name); }
  C.save(); C.rerender(); C.announce(e ? 'Endorsement removed' : 'Endorsed ' + sk.name); });
C.act('a.rec.more', el => { const r = C.get('recommendations', el.dataset.id); if (!r) return; C.menu(el, [{ label: r.hidden ? 'Show on Profile' : 'Hide From Profile', icon: r.hidden ? 'eye' : 'hide', onClick: () => { r.hidden = !r.hidden; C.save(); C.rerender(); C.toast(r.hidden ? 'Recommendation hidden' : 'Recommendation shown on your profile', () => { r.hidden = !r.hidden; C.save(); }); } }]); });
const REL = ['managed {n} directly','reported directly to {n}','worked with {n} on the same team','worked with {n} but on different teams','was a client of {n}','studied with {n}'];
const recWrite = u => dialog({ title:'Recommend ' + u.name, body: html`<form id="a-rw" class="stack"><div class="field"><label for="a-rwr">How do you know ${firstName(u)}?</label><select id="a-rwr" name="rel" class="select">${REL.map(r => html`<option value="${r.replace('{n}', firstName(u))}">You ${r.replace('{n}', firstName(u))}</option>`)}</select></div>
  <div class="field"><label for="a-rwt">Your recommendation</label><textarea id="a-rwt" name="text" class="textarea" maxlength="3000" rows="6" placeholder="What makes ${firstName(u)} great to work with?"></textarea><span class="err hide" id="a-rwe">${icon('alert', 14)} Write at least a sentence.</span></div></form>`,
  foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" data-ok>Send Recommendation</button>`,
  onMount(root, close){ C.qs('[data-ok]', root).onclick = () => { const d = Object.fromEntries(new FormData(C.qs('#a-rw', root))); if ((d.text || '').trim().length < 10) { C.qs('#a-rwe', root).classList.remove('hide'); C.qs('#a-rwt', root).setAttribute('aria-invalid', 'true'); return; }
    C.insert('recommendations', { from: meId(), to: u.id, relation: d.rel, text: d.text.trim(), hidden:false }); C.audit('recommendation.give', u.id); close(); C.rerender(); C.toast('Recommendation sent to ' + u.name); }; } });
C.act('a.rec.write', el => recWrite(C.user(el.dataset.id)));

/* ---------- profile edit dialogs (P2) ---------- */
const YEARS = (() => { const y = new Date().getFullYear(); const a = []; for (let i = y + 6; i >= 1970; i--) a.push(i); return a; })();
const opt = (v, l, cur) => html`<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
const fErr = (root, name, msg) => { const i = C.qs(`[name="${name}"]`, root); if (i) { i.setAttribute('aria-invalid', 'true'); const e = document.createElement('span'); e.className = 'err'; e.id = 'err-' + name; e.textContent = msg; i.setAttribute('aria-describedby', e.id); i.closest('.field').appendChild(e); } };
const clearErr = root => { C.qsa('.err', root).forEach(e => e.remove()); C.qsa('[aria-invalid]', root).forEach(i => i.removeAttribute('aria-invalid')); };
function formDialog({ title, body, save, del, delLabel, size, okLabel }){
  return dialog({ title, size, body: html`<form class="a-edform" novalidate><p class="tiny muted" style="margin-bottom:12px">* Indicates required</p>${body}</form>`,
    foot: html`${del ? html`<button type="button" class="btn danger" data-del>${delLabel || 'Delete'}</button><span class="grow"></span>` : ''}<button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn prominent" data-ok>${okLabel || 'Save'}</button>`,
    onMount(root, close){ const f = C.qs('form', root);
      const go = () => { clearErr(root); const data = Object.fromEntries(new FormData(f)); C.qsa('input[type=checkbox]', f).forEach(c => { if (c.name) data[c.name] = c.checked; });
        const errs = save(data, f); if (errs && Object.keys(errs).length) { Object.entries(errs).forEach(([k, m]) => fErr(root, k, m)); C.qs('[aria-invalid]', root)?.focus(); return; } close(); C.rerender(); };
      C.qs('[data-ok]', root).onclick = go; f.addEventListener('submit', e => { e.preventDefault(); go(); });
      if (del) C.qs('[data-del]', root).onclick = () => { close(); del(); C.rerender(); }; } });
}
const fld = (label, name, input, cls='') => html`<div class="field ${cls}"><label for="ed-${name}">${label}</label>${input}</div>`;
const inp = (name, val, extra='') => C.raw(`<input id="ed-${name}" name="${name}" class="input" value="${C.esc(val == null ? '' : val)}" ${extra}>`);
const EMP = ['Full-time','Part-time','Self-employed','Freelance','Contract','Internship','Apprenticeship'];
const PROF = ['Elementary','Limited working','Professional working','Full professional','Native or bilingual'];
const edit = {
  intro(u){ formDialog({ title:'Edit Intro', body: html`<div class="form-grid">
      ${fld('Full name*', 'name', inp('name', u.name, 'maxlength="60" required autocomplete="name"'))}
      ${fld('Pronouns', 'pronouns', html`<select id="ed-pronouns" name="pronouns" class="select">${['', 'she/her', 'he/him', 'they/them'].map(p => opt(p, p || 'Prefer not to say', u.pronouns || ''))}</select>`)}
      ${fld('Headline*', 'headline', C.raw(`<textarea id="ed-headline" name="headline" class="textarea" maxlength="220" rows="2" style="min-height:64px">${C.esc(u.headline)}</textarea>`), 'full')}
      ${fld('Current company', 'company', html`<select id="ed-company" name="company" class="select">${opt('', 'None')}${C.col('companies').map(c => opt(c.id, c.name, u.company))}</select>`)}
      ${fld('Location*', 'location', html`${inp('location', u.location, 'list="a-cities" maxlength="80"')}<datalist id="a-cities">${['Bengaluru, Karnataka','Mumbai, Maharashtra','Hyderabad, Telangana','Pune, Maharashtra','Delhi, India','Chennai, Tamil Nadu','Gurugram, Haryana','Kolkata, West Bengal','Ahmedabad, Gujarat','Kochi, Kerala'].map(c => html`<option value="${c}">`)}</datalist>`)}
      ${fld('Website', 'website', inp('website', u.website, 'type="url" placeholder="https://"'), 'full')}</div>`,
    save(d){ const e = {}; if (!d.name.trim()) e.name = 'Enter your name.'; if (!d.headline.trim()) e.headline = 'Enter a headline.'; if (!d.location.trim()) e.location = 'Enter a location.';
      if (d.website && !/^https?:\/\/\S+\.\S+/.test(d.website)) e.website = 'Enter a full link, starting with https://'; if (Object.keys(e).length) return e;
      Object.assign(u, { name: d.name.trim(), pronouns: d.pronouns, headline: d.headline.trim(), company: d.company || u.company, location: d.location.trim(), website: d.website.trim() }); C.save(); C.audit('profile.update', 'intro'); C.toast('Intro updated'); } }); },
  about(u){ formDialog({ title:'Edit About', body: html`<p class="small muted" style="margin-bottom:12px">Write about your years of experience, industry or skills. People also talk about their achievements or previous job experiences.</p>
      ${fld('About', 'about', C.raw(`<textarea id="ed-about" name="about" class="textarea" maxlength="2600" rows="8" data-input="a.cnt" data-max="2600">${C.esc(u.about || '')}</textarea>`))}<p class="hint tiny muted num" style="text-align:right" id="cnt-about">${C.fmt.num((u.about || '').length)}/2,600</p>`,
    save(d){ u.about = d.about.trim(); C.save(); C.audit('profile.update', 'about'); C.toast('About updated'); } }); },
  exp(u, id){ const e = (u.exp || []).find(x => x.id === id); const s = e ? new Date(e.start) : new Date(); const en = e && e.end ? new Date(e.end) : null; const cur = e ? e.end == null : true;
    const known = !e || C.company(e.company);
    formDialog({ title: e ? 'Edit Experience' : 'Add Experience', size:'wide', body: html`<div class="form-grid">
      ${fld('Title*', 'title', inp('title', e?.title, 'maxlength="100" placeholder="For example, Retail Sales Manager"'), 'full')}
      ${fld('Employment type', 'type', html`<select id="ed-type" name="type" class="select">${EMP.map(t => opt(t, t, e?.type || 'Full-time'))}</select>`)}
      ${fld('Company*', 'company', html`<select id="ed-company" name="company" class="select" data-change="a.coOther">${C.col('companies').map(c => opt(c.id, c.name, e ? e.company : u.company))}${opt('__other', 'Other company', known ? '' : '__other')}</select>`)}
      ${fld('Company name*', 'companyName', inp('companyName', known ? '' : (e.companyName || e.company), 'maxlength="100"'), 'full' + (known ? ' hide' : ''))}
      ${fld('Location', 'location', inp('location', e?.location, 'maxlength="80" placeholder="For example, Bengaluru, Karnataka"'), 'full')}
      <label class="row full a-chk"><input type="checkbox" class="check" name="current" ${cur ? 'checked' : ''} data-change="a.curToggle"> I am currently working in this role</label>
      <fieldset class="a-fs"><legend class="strong small">Start date*</legend><div class="row"><label class="sr" for="ed-sm">Start month</label><select id="ed-sm" name="sm" class="select">${MONTHS.map((m, i) => opt(i, m, s.getMonth()))}</select><label class="sr" for="ed-sy">Start year</label><select id="ed-sy" name="sy" class="select">${YEARS.map(y => opt(y, y, s.getFullYear()))}</select></div></fieldset>
      <fieldset class="a-fs ${cur ? 'a-off' : ''}" id="ed-endfs" ${cur ? 'disabled' : ''}><legend class="strong small">End date${cur ? '' : '*'}</legend><div class="row"><label class="sr" for="ed-em">End month</label><select id="ed-em" name="em" class="select">${MONTHS.map((m, i) => opt(i, m, (en || new Date()).getMonth()))}</select><label class="sr" for="ed-ey">End year</label><select id="ed-ey" name="ey" class="select">${YEARS.map(y => opt(y, y, (en || new Date()).getFullYear()))}</select></div></fieldset>
      ${fld('Description', 'desc', C.raw(`<textarea id="ed-desc" name="desc" class="textarea" maxlength="2000" rows="4">${C.esc(e?.desc || '')}</textarea>`), 'full')}</div>`,
    del: e ? () => { const i = u.exp.indexOf(e); u.exp.splice(i, 1); C.save(); C.audit('profile.update', 'experience.delete'); C.toast('Position deleted', () => { u.exp.splice(i, 0, e); C.save(); }); } : null, delLabel:'Delete Experience',
    save(d){ const er = {}; if (!d.title.trim()) er.title = 'Enter a title.'; if (d.company === '__other' && !d.companyName.trim()) er.companyName = 'Enter a company name.';
      const start = new Date(+d.sy, +d.sm, 1).getTime(); const end = d.current ? null : new Date(+d.ey, +d.em, 1).getTime();
      if (start > Date.now()) er.sy = 'Start date cannot be in the future.'; if (end != null && end < start) er.ey = 'End date must be after the start date.'; if (Object.keys(er).length) return er;
      const rec = { title: d.title.trim(), type: d.type, company: d.company === '__other' ? null : d.company, companyName: d.company === '__other' ? d.companyName.trim() : '', location: d.location.trim(), start, end, desc: d.desc.trim() };
      if (e) Object.assign(e, rec); else { u.exp = u.exp || []; u.exp.unshift(Object.assign({ id: C.uid('ex') }, rec)); }
      if (!end && rec.company) { u.company = rec.company; } C.save(); C.audit('profile.update', 'experience'); C.toast(e ? 'Experience updated' : 'Position added'); } }); },
  edu(u, id){ const e = (u.edu || []).find(x => x.id === id);
    formDialog({ title: e ? 'Edit Education' : 'Add Education', body: html`<div class="form-grid">
      ${fld('School*', 'school', html`${inp('school', e?.school, 'list="a-schools" maxlength="100" placeholder="For example, IIT Bombay"')}<datalist id="a-schools">${['IIT Bombay','IIT Madras','IIT Delhi','BITS Pilani','IIM Ahmedabad','IIM Bangalore','IIM Ranchi','NIT Trichy','Delhi University','Christ University','VIT Vellore','ISB Hyderabad','Anna University'].map(s => html`<option value="${s}">`)}</datalist>`, 'full')}
      ${fld('Degree and field of study', 'degree', inp('degree', e?.degree, 'maxlength="100" placeholder="For example, B.Tech, Computer Science"'), 'full')}
      ${fld('Start year', 'start', html`<select id="ed-start" name="start" class="select">${YEARS.map(y => opt(y, y, e?.start || new Date().getFullYear() - 4))}</select>`)}
      ${fld('End year (or expected)', 'end', html`<select id="ed-end" name="end" class="select">${YEARS.map(y => opt(y, y, e?.end || new Date().getFullYear()))}</select>`)}</div>`,
    del: e ? () => { const i = u.edu.indexOf(e); u.edu.splice(i, 1); C.save(); C.toast('Education deleted', () => { u.edu.splice(i, 0, e); C.save(); }); } : null, delLabel:'Delete Education',
    save(d){ const er = {}; if (!d.school.trim()) er.school = 'Enter a school.'; if (+d.end < +d.start) er.end = 'End year must be after the start year.'; if (Object.keys(er).length) return er;
      const rec = { school: d.school.trim(), degree: d.degree.trim(), start: +d.start, end: +d.end }; if (e) Object.assign(e, rec); else { u.edu = u.edu || []; u.edu.unshift(Object.assign({ id: C.uid('ed') }, rec)); } C.save(); C.audit('profile.update', 'education'); C.toast(e ? 'Education updated' : 'Education added'); } }); },
  cert(u, id){ const c = (u.certs || []).find(x => x.id === id);
    formDialog({ title: c ? 'Edit Licence or Certification' : 'Add Licence or Certification', body: html`<div class="form-grid">
      ${fld('Name*', 'name', inp('name', c?.name, 'maxlength="100" placeholder="For example, Certified Scrum Master"'), 'full')}
      ${fld('Issuing organisation*', 'org', inp('org', c?.org, 'maxlength="100" placeholder="For example, Scrum Alliance"'))}
      ${fld('Issue year', 'year', html`<select id="ed-year" name="year" class="select">${YEARS.map(y => opt(y, y, c?.year || new Date().getFullYear()))}</select>`)}</div>`,
    del: c ? () => { const i = u.certs.indexOf(c); u.certs.splice(i, 1); C.save(); C.toast('Certification deleted', () => { u.certs.splice(i, 0, c); C.save(); }); } : null, delLabel:'Delete',
    save(d){ const er = {}; if (!d.name.trim()) er.name = 'Enter a name.'; if (!d.org.trim()) er.org = 'Enter the issuing organisation.'; if (Object.keys(er).length) return er;
      const rec = { name: d.name.trim(), org: d.org.trim(), year: +d.year }; if (c) Object.assign(c, rec); else { u.certs = u.certs || []; u.certs.unshift(Object.assign({ id: C.uid('ce') }, rec)); } C.save(); C.audit('profile.update', 'certification'); C.toast(c ? 'Certification updated' : 'Certification added'); } }); },
  lang(u, i){ const l = i != null && i !== '' ? (u.langs || [])[+i] : null;
    formDialog({ title: l ? 'Edit Language' : 'Add Language', size:'narrow', body: html`<div class="stack">${fld('Language*', 'lname', inp('lname', l?.[0], 'list="a-langs" maxlength="40"'))}<datalist id="a-langs">${['English','Hindi','Kannada','Tamil','Telugu','Marathi','Bengali','Gujarati','Malayalam','Punjabi','Urdu','French','German','Japanese','Arabic'].map(x => html`<option value="${x}">`)}</datalist>
      ${fld('Proficiency', 'level', html`<select id="ed-level" name="level" class="select">${PROF.map(p => opt(p, p, l?.[1] || 'Professional working'))}</select>`)}</div>`,
    del: l ? () => { const k = u.langs.indexOf(l); u.langs.splice(k, 1); C.save(); C.toast('Language deleted', () => { u.langs.splice(k, 0, l); C.save(); }); } : null, delLabel:'Delete',
    save(d){ if (!d.lname.trim()) return { lname:'Enter a language.' }; if (!l && (u.langs || []).some(x => x[0].toLowerCase() === d.lname.trim().toLowerCase())) return { lname:'You already added this language.' };
      if (l) { l[0] = d.lname.trim(); l[1] = d.level; } else { u.langs = u.langs || []; u.langs.push([d.lname.trim(), d.level]); } C.save(); C.toast(l ? 'Language updated' : 'Language added'); } }); },
  skills(u){ const list = (u.skills || []).map(s => Object.assign({}, s)); const pool = ['Product Strategy','Roadmapping','SQL','Python','React','TypeScript','Node.js','System Design','Figma','User Research','A/B Testing','Data Analysis','Machine Learning','Go-to-Market','Stakeholder Management','Agile','Kubernetes','AWS','Recruiting','Negotiation','B2B Sales','Leadership','Communication','Analytics','Design Systems','Java','Go','Prompt Engineering','Excel','Public Speaking','OKRs','Pricing','Product Analytics','Jira'];
    const rows = () => C._v(list.length ? list.map((s, i) => html`<li><span class="grow strong small">${s.name}</span><span class="tiny muted num">${plural(s.endorsements, 'endorsement')}</span><button type="button" class="iconbtn" data-rm="${i}" aria-label="Remove ${s.name}">${icon('trash', 18)}</button></li>`) : html`<li class="small muted">No skills yet.</li>`);
    dialog({ title:'Skills', body: html`<div class="stack"><div class="field"><label for="ed-sk">Add a skill</label><div class="row"><input id="ed-sk" class="input" list="a-sk" maxlength="80" placeholder="For example, Product Analytics"><datalist id="a-sk">${pool.map(p => html`<option value="${p}">`)}</datalist><button type="button" class="btn tinted" id="ed-skadd">Add</button></div><span class="hint" id="ed-skh">You can add up to 50 skills.</span></div>
      <ul class="list a-sklist" id="ed-skl">${C.raw(rows())}</ul></div>`, foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" data-ok>Save</button>`,
      onMount(root, close){ const i = C.qs('#ed-sk', root), l = C.qs('#ed-skl', root), h = C.qs('#ed-skh', root);
        const add = () => { const v = i.value.trim(); if (!v) return; if (list.some(s => s.name.toLowerCase() === v.toLowerCase())) { h.textContent = v + ' is already in your skills.'; return; } if (list.length >= 50) { h.textContent = 'You have reached 50 skills.'; return; }
          list.unshift({ name: v, endorsements: 0 }); i.value = ''; h.textContent = 'Added ' + v + '.'; l.innerHTML = rows(); i.focus(); };
        C.qs('#ed-skadd', root).onclick = add; i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
        l.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; const s = list.splice(+b.dataset.rm, 1)[0]; h.textContent = 'Removed ' + s.name + '.'; l.innerHTML = rows(); i.focus(); });
        C.qs('[data-ok]', root).onclick = () => { u.skills = list; C.save(); C.audit('profile.update', 'skills'); close(); C.rerender(); C.toast('Skills updated'); }; } }); },
  featured(u){ const mine = C.where('posts', p => p.author === u.id && p.kind !== 'repost' && !p.scheduledAt).sort((a, b) => b.createdAt - a.createdAt).slice(0, 20); const sel = new Set(u.featured || []);
    dialog({ title:'Featured', body: mine.length ? html`<p class="small muted" style="margin-bottom:8px">Choose posts to show at the top of your profile.</p><ul class="list">${mine.map(p => html`<li><label class="row grow a-pick-row"><span class="grow" style="min-width:0"><span class="small clamp2">${plainText(p.text) || 'Post'}</span><span class="tiny muted num">${C.fmt.date(p.createdAt)} · ${C.fmt.num(rxTotal(p))} reactions</span></span><input type="checkbox" class="check" value="${p.id}" ${sel.has(p.id) ? 'checked' : ''} aria-label="Feature this post"></label></li>`)}</ul>` : C.ui.empty('star', 'No posts yet', 'Share a post first, then feature it here.'),
      foot: html`<button class="btn" data-close>Cancel</button><button class="btn prominent" data-ok>Save</button>`,
      onMount(root, close){ root.addEventListener('change', e => { if (e.target.value) e.target.checked ? sel.add(e.target.value) : sel.delete(e.target.value); });
        C.qs('[data-ok]', root).onclick = () => { u.featured = [...sel]; C.save(); close(); C.rerender(); C.toast('Featured updated'); }; } }); },
  askrec(u){ const conns = C.connsOf(u.id).map(C.user).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
    formDialog({ title:'Ask for a Recommendation', okLabel:'Send Request', body: html`<div class="stack">
      ${fld('Who do you want to ask?*', 'who', html`<select id="ed-who" name="who" class="select">${opt('', 'Choose a connection')}${conns.map(c => opt(c.id, c.name + ' · ' + c.title, ''))}</select>`)}
      ${fld('Relationship', 'rel', html`<select id="ed-rel" name="rel" class="select">${['They managed you directly','You managed them directly','You worked on the same team','You worked on different teams','They were your client','You studied together'].map(r => opt(r, r, ''))}</select>`)}
      ${fld('Message', 'msg', C.raw(`<textarea id="ed-msg" name="msg" class="textarea" maxlength="500" rows="4">Hi, would you be willing to write a short recommendation about our work together? Thank you.</textarea>`))}</div>`,
    save(d){ if (!d.who) return { who:'Choose a connection.' }; C.insert('recRequests', { from: u.id, to: d.who, relation: d.rel, msg: d.msg }); C.audit('recommendation.request', d.who); C.toast('Request sent to ' + C.user(d.who).name); } }); },
  otw(u){ const o = u.otw || { titles:[u.title || ''], locations:[u.location || ''], workplaces:['Hybrid'], start:'flexible', types:['Full-time'], visibility:'all' };
    formDialog({ title:'Open to Work', okLabel: u.openToWork ? 'Save' : 'Add to Profile', del: u.openToWork ? () => { u.openToWork = false; C.save(); C.audit('profile.otw', 'off'); C.toast('Open to work removed', () => { u.openToWork = true; C.save(); }); } : null, delLabel:'Turn Off',
      body: html`<div class="stack s16">
        ${fld('Job titles*', 'titles', inp('titles', o.titles.join(', '), 'maxlength="200" placeholder="For example, Product Manager, Group Product Manager"'))}<p class="hint tiny muted" style="margin-top:-10px">Separate titles with commas. Add up to 5.</p>
        ${fld('Locations', 'locations', inp('locations', o.locations.join(', '), 'maxlength="200" placeholder="For example, Bengaluru, Remote"'))}
        <fieldset class="a-fs"><legend class="strong small">Workplace</legend><div class="row wrap">${['On-site','Hybrid','Remote'].map(w => html`<label class="row a-chk"><input type="checkbox" class="check" name="wp_${w}" ${o.workplaces.includes(w) ? 'checked' : ''}> ${w}</label>`)}</div></fieldset>
        <fieldset class="a-fs"><legend class="strong small">Employment types</legend><div class="row wrap">${['Full-time','Part-time','Contract','Internship','Temporary'].map(w => html`<label class="row a-chk"><input type="checkbox" class="check" name="et_${w}" ${o.types.includes(w) ? 'checked' : ''}> ${w}</label>`)}</div></fieldset>
        <fieldset class="a-fs"><legend class="strong small">Start date</legend><div class="row wrap">${[['now','Immediately, I am actively applying'],['flexible','Flexible, I am casually browsing']].map(([v, l]) => html`<label class="row a-chk"><input type="radio" class="check" name="start" value="${v}" ${o.start === v ? 'checked' : ''}> ${l}</label>`)}</div></fieldset>
        <fieldset class="a-fs"><legend class="strong small">Choose who sees you are open</legend><div class="stack s8">${[['all','All Circle members','Also adds the green Open to work frame to your photo.'],['recruiters','Recruiters only','Only people using Circle Recruiter see this. We take steps not to show it to recruiters at your company.']].map(([v, l, h]) => html`<label class="row top a-chk"><input type="radio" class="check" name="visibility" value="${v}" ${o.visibility === v ? 'checked' : ''}><span><span class="strong small">${l}</span><span class="tiny muted" style="display:block">${h}</span></span></label>`)}</div></fieldset></div>`,
      save(d, f){ const titles = d.titles.split(',').map(s => s.trim()).filter(Boolean).slice(0, 5); if (!titles.length) return { titles:'Add at least one job title.' };
        const fd = new FormData(f); u.otw = { titles, locations: d.locations.split(',').map(s => s.trim()).filter(Boolean), workplaces: ['On-site','Hybrid','Remote'].filter(w => fd.get('wp_' + w)), types: ['Full-time','Part-time','Contract','Internship','Temporary'].filter(w => fd.get('et_' + w)), start: d.start || 'flexible', visibility: d.visibility || 'all' };
        const was = u.openToWork; u.openToWork = true; C.save(); C.audit('profile.otw', 'on'); C.toast(was ? 'Preferences saved' : 'You are now open to work'); } }); },
  hiring(u){ const jobs = C.where('jobs', j => j.company === u.company);
    formDialog({ title:'Share That You Are Hiring', okLabel: u.hiring ? 'Save' : 'Add to Profile', del: u.hiring ? () => { u.hiring = false; C.save(); C.toast('Hiring frame removed', () => { u.hiring = true; C.save(); }); } : null, delLabel:'Turn Off',
      body: html`<div class="stack"><p class="small muted">Add a purple Hiring frame to your photo and show your open roles on your profile.</p>${fld('Role you are hiring for*', 'job', html`<select id="ed-job" name="job" class="select">${opt('', 'Choose a role')}${jobs.map(j => opt(j.id, j.title, u.hiringJob || ''))}${opt('other', 'Another role', '')}</select>`)}</div>`,
      save(d){ if (!d.job) return { job:'Choose a role.' }; u.hiring = true; u.hiringJob = d.job; C.save(); C.audit('profile.hiring', 'on'); C.toast('Your profile shows that you are hiring'); } }); },
  cover(u){ const sw = ['#0A84FF','#5E5CE6','#30B0C7','#34C759','#FF9F0A','#FF6482','#BF5AF2','#AC8E68','#8E8E93'];
    dialog({ title:'Cover Colour', size:'narrow', body: html`<div class="a-swatches" role="radiogroup" aria-label="Cover colour">${sw.map(c => html`<button type="button" role="radio" class="a-sw" data-c="${c}" style="background:${c}" aria-checked="${String((u.coverColor || '') === c)}" aria-label="Colour ${c}"></button>`)}</div>`,
      onMount(root, close){ root.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; u.coverColor = b.dataset.c; C.save(); close(); C.rerender(); C.toast('Cover updated'); }); } }); },
  creator(u){ formDialog({ title:'Creator Mode', okLabel:'Save', body: html`<div class="stack s16"><label class="row a-chk between"><span class="grow"><span class="strong small">Make Follow your primary button</span><span class="tiny muted" style="display:block">People who are not connected see Follow first. Connect stays in the More menu.</span></span><input type="checkbox" class="switch" role="switch" name="creator" ${u.creator ? 'checked' : ''}></label>
      ${fld('Topics you talk about', 'topics', inp('topics', (u.topics || topicsOf(u)).map(t => '#' + t).join(', '), 'maxlength="160" placeholder="#productmanagement, #ai"'))}<p class="hint tiny muted" style="margin-top:-10px">Separate hashtags with commas. Up to five appear under your headline.</p></div>`,
    save(d){ const t = d.topics.split(/[,\s]+/).map(x => x.replace(/^#/, '').toLowerCase().replace(/[^a-z0-9_]/g, '')).filter(Boolean);
      if (t.length > 5) return { topics:'Choose up to five topics.' }; u.creator = !!d.creator; u.topics = [...new Set(t)]; C.save(); C.audit('profile.update', 'creator'); C.toast(u.creator ? 'Creator mode is on' : 'Creator mode saved'); } }); },
  enhance(u){ const st = strength(u);
    dialog({ title:'Enhance Your Profile', body: html`<div class="stack"><div class="a-meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${st.pct}" aria-label="Profile strength"><span style="width:${st.pct}%"></span></div><p class="small muted num">${st.level} · ${st.pct}% complete</p>
      <ul class="list">${st.items.map(i => html`<li><span class="a-ic-tile ${i[2] ? 'ok' : ''}">${icon(i[2] ? 'check' : 'plus', 18)}</span><span class="small grow">${i[1]}<span class="sr">${i[2] ? ', done' : ', to do'}</span></span>${i[2] ? html`<span class="tiny muted">Done</span>` : html`<button class="btn sm tinted" data-act="a.ed" data-k="${i[3]}">Add</button>`}</li>`)}</ul></div>` }); },
};
C.act('a.cnt', el => { const c = C.qs('#cnt-' + el.name); if (c) c.textContent = C.fmt.num(el.value.length) + '/' + C.fmt.num(+el.dataset.max); });
C.act('a.coOther', el => { const f = el.form.querySelector('[name="companyName"]').closest('.field'); f.classList.toggle('hide', el.value !== '__other'); });
C.act('a.curToggle', el => { const fs = el.form.querySelector('#ed-endfs'); fs.disabled = el.checked; fs.classList.toggle('a-off', el.checked); fs.querySelector('legend').textContent = el.checked ? 'End date' : 'End date*'; });
C.act('a.ed', el => { const k = el.dataset.k; const u = C.me(); [...myDialogs].forEach(d => { if (d.root.contains(el)) d.close(); }); (edit[k] || (() => {}))(u, el.dataset.id || el.dataset.i); });
C.act('a.otw', () => edit.otw(C.me()));
C.act('a.creator.toggle', el => { const u = C.me(); u.creator = el.checked; C.save(); C.audit('profile.update', 'creator'); C.rerender(); C.toast(u.creator ? 'Follow is now your primary button' : 'Connect is now your primary button', () => { u.creator = !u.creator; C.save(); }); });
C.act('a.opento', el => C.menu(el, [{ header:'Open to' }, { label:'Finding a New Job', icon:'briefcase', onClick: () => edit.otw(C.me()) }, { label:'Hiring', icon:'users', onClick: () => edit.hiring(C.me()) }]));
C.act('a.addsec', el => C.menu(el, [{ header:'Core' }, { label:'Add About', icon:'doc', onClick: () => edit.about(C.me()) }, { label:'Add Position', icon:'briefcase', onClick: () => edit.exp(C.me()) }, { label:'Add Education', icon:'school', onClick: () => edit.edu(C.me()) }, { label:'Add Skills', icon:'star', onClick: () => edit.skills(C.me()) },
  { sep:true }, { header:'Recommended' }, { label:'Add Featured', icon:'sparkle', onClick: () => edit.featured(C.me()) }, { label:'Add Licence or Certification', icon:'award', onClick: () => edit.cert(C.me()) }, { label:'Request a Recommendation', icon:'message', onClick: () => edit.askrec(C.me()) }, { label:'Set Up Creator Mode', icon:'pen', onClick: () => edit.creator(C.me()) },
  { sep:true }, { header:'Additional' }, { label:'Add Language', icon:'globe', onClick: () => edit.lang(C.me()) }]));

/* ---------- activity page ---------- */
C.route('/in/:id/activity', { title: ({ id }) => (C.user(pid(id))?.name || 'Member') + ': Activity', render({ id }, q){ ensure(); const u = C.user(pid(id)); if (!u || isBlocked(u.id)) return html`<h1 class="sr">Activity</h1><div class="card">${C.ui.empty('user', 'This profile is not available', 'The member may have left Circle.')}</div>`;
  const t = ['comments','reactions'].includes(q.type) ? q.type : 'posts';
  return html`<div class="l2"><div class="stack"><div class="card pad"><div class="row"><a href="#/in/${isMe(u) ? 'me' : u.id}" tabindex="-1" aria-hidden="true">${C.avatar(u, 48)}</a><div class="grow"><p class="small muted"><a href="#/in/${isMe(u) ? 'me' : u.id}">${u.name}</a></p><h1 style="font-size:24px">All activity</h1></div></div>
      <div style="margin-top:16px">${C.ui.seg([['posts', 'Posts'], ['comments', 'Comments'], ['reactions', 'Reactions']], t, 'a.act.type')}</div></div>
      ${activityItems(u, t, 50) || html`<div class="card">${C.ui.empty(t === 'comments' ? 'comment' : t === 'reactions' ? 'thumb' : 'doc', 'Nothing to see for now', (isMe(u) ? 'Your ' : firstName(u) + "'s ") + t + ' will appear here.', isMe(u) && t === 'posts' ? html`<button class="btn prominent" data-act="a.compose">Create a Post</button>` : '')}</div>`}</div>
    <aside class="stack"><section class="card a-authcard">${profileCardInner(u)}</section></aside></div>`; } });
C.act('a.act.type', el => C.setQuery({ type: el.dataset.v === 'posts' ? '' : el.dataset.v }));

/* ---------- who viewed your profile (P3) ---------- */
const isRecruiter = u => /Talent|HR |Recruit/.test(u?.title || '') || /Talent|Recruit/.test(u?.headline || '');
C.route('/me/profile-views', { title:'Who viewed your profile', render(p, q){ ensure(); const me = C.me(); const prem = C.hasPremium();
  const range = [7, 30, 90, 365].includes(+q.range) ? +q.range : 90; const gated = range === 365 && !prem; const tab = q.tab === 'search' ? 'search' : 'viewers';
  const now = Date.now(); const vs = C.col('profileViews').filter(v => v.at > now - range * D && C.user(v.viewer)).sort((a, b) => b.at - a.at);
  const prev = C.col('profileViews').filter(v => v.at <= now - range * D && v.at > now - 2 * range * D).length;
  const delta = prev ? Math.round((vs.length - prev) / prev * 100) : null;
  const daily = range <= 30; const buckets = daily ? range : Math.ceil(range / 7); const step = daily ? D : 7 * D;
  const series = Array.from({ length: buckets }, (_, i) => { const end = now - (buckets - 1 - i) * step; return vs.filter(v => v.at > end - step && v.at <= end).length; });
  const labels = Array.from({ length: buckets }, (_, i) => { const d = new Date(now - (buckets - 1 - i) * step); return d.getDate() + ' ' + MONTHS[d.getMonth()]; });
  const sa = Array.from({ length: buckets }, (_, i) => 3 + (C.hash('s' + i + range) % 14));
  let list = vs; if (q.f === 'recruiters') list = vs.filter(v => !v.anon && isRecruiter(C.user(v.viewer))); if (q.f === 'company') list = vs.filter(v => !v.anon && C.user(v.viewer).company === me.company);
  const shown = prem ? list.slice(0, +q.n || 25) : list.slice(0, 3);
  const comps = {}; vs.forEach(v => { const c = v.anon ? v.anonCompany : C.user(v.viewer).company; comps[c] = (comps[c] || 0) + 1; });
  const titles = {}; vs.filter(v => !v.anon).forEach(v => { const t = C.user(v.viewer).title; titles[t] = (titles[t] || 0) + 1; });
  return html`<div class="l2"><div class="stack">
    <div class="page-head" style="margin-bottom:0"><div><div class="eyebrow row">${icon('lock', 14)}Private to you</div><h1>Who viewed your profile</h1></div>${C.ui.seg([['viewers', 'Viewers'], ['search', 'Search Appearances']], tab, 'a.pv.tab')}</div>
    <div class="row between wrap"><div class="seg" role="tablist" aria-label="Time range">${[7, 30, 90, 365].map(r => html`<button role="tab" type="button" aria-selected="${String(r === range)}" data-act="a.pv.range" data-v="${r}">${r} days${r === 365 && !prem ? html` ${icon('lock', 12)}<span class="sr">Premium</span>` : ''}</button>`)}</div></div>
    ${gated ? html`<section class="card pad a-gate"><span class="a-gate-ic">${icon('crown', 26)}</span><div class="grow"><h2>See a full year of profile viewers</h2><p class="small muted">Premium shows every viewer from the past 365 days, with trends and how they found you. Your free plan covers the last 90 days.</p></div><a class="btn prominent" href="#/premium">Try Premium for ${C.fmt.inr(0)}</a></section>` : html`
    <div class="stats a-pvstats">${(() => { const d = tab === 'search' ? 12 : delta; return html`<div class="stat"><div class="lbl">${tab === 'search' ? 'Search appearances' : 'Profile viewers'}</div><div class="val">${C.fmt.num(tab === 'search' ? sa.reduce((a, b) => a + b, 0) : vs.length)}</div>${d != null ? html`<div class="delta ${d >= 0 ? 'up' : 'down'}">${icon(d >= 0 ? 'arrowUp' : 'arrowDown', 12)} ${Math.abs(d)}% vs prior ${range} days</div>` : ''}</div>`; })()}${C.ui.stat('Recruiters', C.fmt.num(vs.filter(v => !v.anon && isRecruiter(C.user(v.viewer))).length))}${C.ui.stat('From your company', C.fmt.num(vs.filter(v => !v.anon && C.user(v.viewer).company === me.company).length))}</div>
    <section class="card pad" aria-labelledby="a-pvc-h"><div class="row between"><h2 id="a-pvc-h" class="a-rail-h" style="padding:0">${tab === 'search' ? 'Search appearances' : 'Profile views'} · ${daily ? 'by day' : 'by week'}</h2><span class="tiny muted">Last ${range} days</span></div>
      <div style="margin-top:12px">${C.ui.lineChart([{ values: tab === 'search' ? sa : series }], labels, { label: (tab === 'search' ? 'Search appearances' : 'Profile views') + ' over the last ' + range + ' days' })}</div>
      <table class="sr"><caption>${tab === 'search' ? 'Search appearances' : 'Profile views'}</caption><tr><th>Period ending</th><th>Count</th></tr>${labels.map((l, i) => html`<tr><td>${l}</td><td>${(tab === 'search' ? sa : series)[i]}</td></tr>`)}</table></section>
    ${tab === 'search' ? html`<section class="card pad" aria-labelledby="a-sw-h"><h2 id="a-sw-h" class="a-rail-h" style="padding:0 0 12px">Where your searchers work</h2>${C.ui.barList(Object.entries(comps).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => [C.company(c)?.name || c, n]))}</section>
      <section class="card pad" aria-labelledby="a-st-h"><h2 id="a-st-h" class="a-rail-h" style="padding:0 0 12px">What your searchers do</h2>${C.ui.barList(Object.entries(titles).sort((a, b) => b[1] - a[1]).slice(0, 5))}</section>` : html`
    <section class="card" aria-labelledby="a-vl-h"><div class="hd row between wrap"><h2 id="a-vl-h" class="a-rail-h" style="padding:0">${plural(list.length, 'viewer')}</h2>
      <div class="row wrap a-chips" role="group" aria-label="Filter viewers">${[['', 'All'], ['recruiters', 'Recruiters'], ['company', 'Your company']].map(([v, l]) => html`<button type="button" class="chip" aria-pressed="${String((q.f || '') === v)}" data-act="a.pv.f" data-v="${v}">${l}</button>`)}</div></div>
      ${shown.length ? html`<ul class="list inset a-vlist">${shown.map(v => { const u = C.user(v.viewer); if (v.anon) { const c = C.company(v.anonCompany); return html`<li><span class="av a-anon" style="width:48px;height:48px" aria-hidden="true">${icon('user', 22)}</span><div class="grow"><div class="strong">Someone at ${c ? c.name : 'a company'}</div><div class="small muted">${c ? c.industry : ''}</div><div class="tiny muted">Viewed ${C.fmt.ago(v.at)} ago · Private mode</div></div></li>`; }
        return html`<li><a href="#/in/${u.id}" tabindex="-1" aria-hidden="true">${C.avatar(u, 48)}</a><div class="grow" style="min-width:0"><a class="strong" href="#/in/${u.id}">${u.name}</a><span class="tiny muted"> · ${C.degreeLabel(u.id)}</span><div class="small muted ellipsis">${u.headline}</div><div class="tiny muted">Viewed ${C.fmt.ago(v.at)} ago${isRecruiter(u) ? ' · Recruiter' : ''}</div></div><div class="a-vbtn">${relBtn(u, 'sm')}</div></li>`; })}</ul>`
        : html`${C.ui.empty('eye', 'No viewers match', 'Try another filter or a longer time range.', html`<button class="btn" data-act="a.pv.f" data-v="">Clear Filters</button>`)}`}
      ${!prem && list.length > 3 ? html`<div class="ft row a-gate-row">${C.ui.premium()}<span class="small grow">See all ${C.fmt.num(list.length)} viewers with Premium</span><a class="btn sm prominent" href="#/premium">Try Premium</a></div>` : prem && list.length > shown.length ? html`<div class="ft"><button class="btn sm" data-act="a.pv.more" data-n="${shown.length + 25}">Show More Viewers</button></div>` : ''}</section>`}`}
    </div><aside class="stack"><section class="card pad stack s8"><h2 class="a-rail-h" style="padding:0">Get more views</h2><p class="small muted">Members with a complete profile get more profile views. Yours is ${strength(me).pct}% complete.</p><div class="a-meter"><span style="width:${strength(me).pct}%"></span></div><a class="link-chev a-lc" href="#/in/me">Improve Your Profile</a></section>
      <section class="card pad stack s8"><h2 class="a-rail-h" style="padding:0">Your profile visibility</h2><p class="small muted">Choose whether you are seen with your name or in private mode when you view profiles.</p><a class="link-chev a-lc" href="#/settings?s=visibility">Visibility Settings</a></section></aside></div>`; } });
C.act('a.pv.range', el => C.setQuery({ range: el.dataset.v === '90' ? '' : el.dataset.v, n:'' }));
C.act('a.pv.tab', el => C.setQuery({ tab: el.dataset.v === 'search' ? 'search' : '' }));
C.act('a.pv.f', el => C.setQuery({ f: el.dataset.v, n:'' }));
C.act('a.pv.more', el => C.setQuery({ n: el.dataset.n }));

/* ---------- My Network (N1) ---------- */
function pymkList(n, exclude){ const me = meId(); const dis = A().dismissed;
  return C.col('users').filter(u => u.id !== me && u.id !== exclude && !C.isConn(me, u.id) && !pendingOut(u.id) && !pendingIn(u.id) && !isBlocked(u.id) && !dis.includes(u.id))
    .map(u => [C.mutuals(u.id).length + (u.company === C.me().company ? 3 : 0), u]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]); }
const recvInv = () => C.where('invitations', i => i.to === meId() && i.status === 'pending' && C.user(i.from) && !isBlocked(i.from)).sort((a, b) => b.createdAt - a.createdAt);
const sentInv = () => C.where('invitations', i => i.from === meId() && i.status === 'pending' && C.user(i.to)).sort((a, b) => b.createdAt - a.createdAt);
const followingList = () => C.where('follows', f => f.from === meId());
const followersList = () => C.where('follows', f => f.to === meId()).map(f => C.user(f.from)).filter(u => u && !isBlocked(u.id));
const manageCard = (cur) => html`<section class="card" aria-labelledby="a-mn-h"><div class="hd"><h2 id="a-mn-h" class="a-rail-h">Manage my network</h2></div>
  <ul class="list a-mlist">${[['#/mynetwork/connections','users','Connections', connCount(meId())],['#/mynetwork/following','user','Following and followers', followingList().length],['#/mynetwork/invitations','mail','Invitations', recvInv().length],['#/groups','group','Groups'],['#/events','calendar','Events'],['#/pages','building','Pages'],['#/newsletters','doc','Newsletters'],['#/mynetwork/following?type=hashtags','hash','Hashtags', followingList().filter(f => f.to[0] === '#').length]].map(([h, ic, l, n]) => html`<li class="link ${cur === h ? 'a-cur' : ''}"><a class="a-stretch row" href="${h}" ${cur === h ? C.raw('aria-current="page"') : ''}>${icon(ic, 20)}<span class="grow small strong">${l}</span>${n != null ? html`<span class="small muted num">${C.fmt.num(n)}</span>` : ''}</a></li>`)}</ul></section>`;
const invRow = (inv, sent) => { const u = C.user(sent ? inv.to : inv.from); const m = C.mutuals(u.id);
  return html`<li class="a-inv"><a href="#/in/${u.id}" tabindex="-1" aria-hidden="true">${C.avatar(u, 56)}</a><div class="grow" style="min-width:0"><a class="strong" href="#/in/${u.id}">${u.name}</a><div class="small muted clamp2">${u.headline}</div>
      <div class="tiny muted">${sent ? 'Sent ' + C.fmt.ago(inv.createdAt) + ' ago' : (m.length ? plural(m.length, 'mutual connection') + ' · ' : '') + C.fmt.ago(inv.createdAt) + ' ago'}</div>
      ${inv.note ? html`<p class="small a-note">${inv.note}</p>` : ''}</div>
    <div class="row a-invb">${sent ? html`<button class="btn sm" data-act="a.inv.withdraw" data-id="${inv.id}">Withdraw</button>` : html`<button class="btn sm plain" data-act="a.inv.ignore" data-id="${inv.id}" aria-label="Ignore invitation from ${u.name}">Ignore</button><button class="btn sm tinted" data-act="a.inv.accept" data-id="${inv.id}" aria-label="Accept invitation from ${u.name}">Accept</button>`}</div></li>`; };

const pymkReason = u => { const me = C.me(); const ms = (me.edu || []).map(e => e.school); const sch = (u.edu || []).find(e => ms.includes(e.school));
  if (u.company === me.company) return 'From ' + (C.company(me.company)?.name || 'your company'); if (sch) return 'Also studied at ' + sch.school; return ''; };
C.route('/mynetwork', { title:'My Network', render(p, q){ ensure(); const inv = recvInv();
  const all = pymkList(200); const lim = q.all === 'pymk' ? 60 : 8; const people = all.filter(u => !u.creator || C.mutuals(u.id).length);
  const creators = C.col('users').filter(u => u.creator && u.id !== meId() && !followingUser(u.id) && !isBlocked(u.id) && !A().dismissed.includes(u.id) && !C.isConn(meId(), u.id)).sort((a, b) => b.followers - a.followers).slice(0, 4);
  return html`<h1 class="sr">My Network</h1><div class="l2l"><aside class="stack">${manageCard('#/mynetwork')}</aside><div class="stack">
    <section class="card" aria-labelledby="a-inv-h"><div class="hd row between"><h2 id="a-inv-h" class="a-rail-h">Invitations <span class="muted num">(${inv.length})</span></h2>${inv.length ? html`<a class="link-chev a-lc" href="#/mynetwork/invitations">Show All</a>` : html`<a class="link-chev a-lc" href="#/mynetwork/invitations?tab=sent">Manage Sent</a>`}</div>
      ${inv.length ? html`<ul class="list a-invlist">${inv.slice(0, 3).map(i => invRow(i))}</ul>` : html`<p class="small muted pad">No pending invitations.</p>`}</section>
    <section class="card pad" aria-labelledby="a-pk-h"><div class="row between"><div><h2 id="a-pk-h" class="a-rail-h">People you may know</h2><p class="small muted">Based on your company, school and mutual connections</p></div>${people.length > 8 ? html`<button class="a-lnk link-chev" data-act="a.pymk.all" data-k="pymk">${q.all === 'pymk' ? 'Show Less' : 'Show All'}</button>` : ''}</div>
      ${people.length ? html`<div class="a-pgrid">${people.slice(0, lim).map(u => C.profileCard(u, { dismiss:true, reason: pymkReason(u) }))}</div>` : C.ui.empty('users', 'No suggestions right now', 'You have reviewed everyone we can suggest. Check back after your network grows.')}</section>
    ${creators.length ? html`<section class="card pad" aria-labelledby="a-cr-h"><h2 id="a-cr-h" class="a-rail-h">Creators to follow</h2><p class="small muted">Popular voices in product, design and engineering</p><div class="a-pgrid">${creators.map(u => C.profileCard(u, { dismiss:true }))}</div></section>` : ''}
  </div></div>`; } });
C.act('a.pymk.all', el => C.setQuery({ all: C.parse().query.all === el.dataset.k ? '' : el.dataset.k }));

C.route('/mynetwork/invitations', { title:'Invitations', render(p, q){ ensure(); const sent = q.tab === 'sent'; const l = sent ? sentInv() : recvInv();
  return html`<div class="l2l"><aside class="stack">${manageCard('#/mynetwork/invitations')}</aside><div class="stack">
    <div class="page-head" style="margin-bottom:0"><h1>Invitations</h1>${C.ui.segLinks([['#/mynetwork/invitations', 'Received', recvInv().length], ['#/mynetwork/invitations?tab=sent', 'Sent', sentInv().length]], sent ? '#/mynetwork/invitations?tab=sent' : '#/mynetwork/invitations')}</div>
    <section class="card">${l.length ? html`<ul class="list a-invlist">${l.map(i => invRow(i, sent))}</ul>` : C.ui.empty('mail', sent ? 'No sent invitations' : 'No pending invitations', sent ? 'Invitations you send appear here until they are accepted.' : 'When people invite you to connect, you will see them here.', html`<a class="btn prominent" href="#/mynetwork">Find People You Know</a>`)}</section></div></div>`; } });

let connRefocus = false;
C.route('/mynetwork/connections', { title:'Connections', render(p, q){ ensure();
  const all = C.col('connections').filter(c => c.a === meId() || c.b === meId()).map(c => ({ u: C.user(c.a === meId() ? c.b : c.a), at: c.createdAt })).filter(x => x.u && !isBlocked(x.u.id));
  const term = (q.q || '').trim().toLowerCase(); let l = term ? all.filter(x => (x.u.name + ' ' + x.u.headline).toLowerCase().includes(term)) : all.slice();
  const sort = ['first', 'last'].includes(q.sort) ? q.sort : 'recent'; const lastN = u => u.name.split(' ').slice(-1)[0];
  l.sort(sort === 'first' ? (a, b) => a.u.name.localeCompare(b.u.name) : sort === 'last' ? (a, b) => lastN(a.u).localeCompare(lastN(b.u)) : (a, b) => b.at - a.at);
  return html`<div class="l2l"><aside class="stack">${manageCard('#/mynetwork/connections')}</aside><div class="stack">
    <section class="card"><div class="pad a-chead"><h1>${plural(all.length, 'connection')}</h1>
      <div class="row wrap a-ctools"><div class="field grow" style="min-width:200px"><label class="sr" for="a-cq">Search connections</label><input id="a-cq" class="input" type="search" placeholder="Search by name or headline" value="${q.q || ''}" data-input="a.conn.q"></div>
        <div class="field"><label class="sr" for="a-cs">Sort by</label><select id="a-cs" class="select" data-change="a.conn.sort">${[['recent', 'Recently added'], ['first', 'First name'], ['last', 'Last name']].map(([v, t]) => opt(v, 'Sort by: ' + t, sort))}</select></div></div></div>
      ${l.length ? html`<ul class="list inset a-connlist">${l.map(({ u, at }) => html`<li><a href="#/in/${u.id}" tabindex="-1" aria-hidden="true">${C.avatar(u, 56)}</a><div class="grow" style="min-width:0"><a class="strong" href="#/in/${u.id}">${u.name}</a><div class="small muted ellipsis">${u.headline}</div><div class="tiny muted">Connected on ${C.fmt.date(at)}</div></div>
        <button class="btn sm outline a-hide-xs" data-act="a.msg" data-id="${u.id}">Message</button><button class="iconbtn" data-act="a.conn.more" data-id="${u.id}" aria-haspopup="menu" aria-label="More actions for ${u.name}">${icon('more')}</button></li>`)}</ul>`
        : term ? C.ui.empty('search', 'No connections match "' + q.q + '"', 'Check the spelling or try a different name.', html`<button class="btn" data-act="a.conn.clear">Clear Filters</button>`) : C.ui.empty('users', 'No connections yet', 'Connect with people you know to see their updates.', html`<a class="btn prominent" href="#/mynetwork">Find People You Know</a>`)}
    </section></div></div>`; },
  mount(el){ if (connRefocus) { connRefocus = false; const i = C.qs('#a-cq', el); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } } });
const connQ = C.debounce(v => { connRefocus = true; C.setQuery({ q: v }); }, 220);
C.act('a.conn.q', el => connQ(el.value));
C.act('a.conn.sort', el => C.setQuery({ sort: el.value === 'recent' ? '' : el.value }));
C.act('a.conn.clear', () => C.setQuery({ q:'' }));
C.act('a.conn.more', el => { const u = C.user(el.dataset.id); C.menu(el, [{ label:'Send Message', icon:'send', onClick: () => openChat(u.id) }, { label:'View Profile', icon:'user', href:'#/in/' + u.id }, { sep:true }, { label:'Remove Connection', icon:'x', danger:true, onClick: () => removeConn(u.id) }]); });

C.route('/mynetwork/following', { title:'Following and followers', render(p, q){ ensure(); const tab = q.tab === 'followers' ? 'followers' : 'following';
  const fl = followingList(); const type = ['people', 'companies', 'hashtags'].includes(q.type) ? q.type : '';
  const ents = fl.map(f => f.to[0] === '#' ? { kind:'hashtags', id:f.to, name:f.to, sub: plural(C.col('posts').filter(p => visible(p) && postTags(p).includes(f.to.slice(1))).length, 'post'), href:'#/hashtag/' + f.to.slice(1) }
    : C.company(f.to) ? { kind:'companies', id:f.to, o:C.company(f.to), name:C.company(f.to).name, sub:'Company · ' + C.company(f.to).industry, href:'#/company/' + f.to }
    : C.user(f.to) ? { kind:'people', id:f.to, o:C.user(f.to), name:C.user(f.to).name, sub:C.user(f.to).headline, href:'#/in/' + f.to } : null).filter(Boolean);
  const shown = type ? ents.filter(e => e.kind === type) : ents; const fol = followersList();
  return html`<div class="l2l"><aside class="stack">${manageCard('#/mynetwork/following')}</aside><div class="stack">
    <div class="page-head" style="margin-bottom:0"><h1>${tab === 'followers' ? 'Followers' : 'Following'}</h1>${C.ui.segLinks([['#/mynetwork/following', 'Following', ents.length], ['#/mynetwork/following?tab=followers', 'Followers', fol.length]], tab === 'followers' ? '#/mynetwork/following?tab=followers' : '#/mynetwork/following')}</div>
    <section class="card">${tab === 'following' ? html`<div class="pad row wrap a-chips" role="group" aria-label="Filter following">${[['', 'All'], ['people', 'People'], ['companies', 'Companies'], ['hashtags', 'Hashtags']].map(([v, l]) => html`<button type="button" class="chip" aria-pressed="${String(type === v)}" data-act="a.fol.type" data-v="${v}">${l}</button>`)}</div>
      ${shown.length ? html`<ul class="list inset">${shown.map(e => html`<li>${e.kind === 'hashtags' ? html`<span class="a-ic-tile lg">${icon('hash', 22)}</span>` : html`<a href="${e.href}" tabindex="-1" aria-hidden="true">${C.avatar(e.o, 48, { ring:false, square: e.kind === 'companies' })}</a>`}<div class="grow" style="min-width:0"><a class="strong" href="${e.href}">${e.name}</a><div class="small muted ellipsis">${e.sub}</div></div><button class="btn sm" data-act="a.fol.un" data-id="${e.id}" aria-label="Unfollow ${e.name}">${icon('check', 16)}Following</button></li>`)}</ul>`
        : C.ui.empty('user', type ? 'Nothing to show for this filter' : 'You are not following anyone yet', type ? 'Try another filter.' : 'Follow people, companies and hashtags to see their posts in your feed.', type ? html`<button class="btn" data-act="a.fol.type" data-v="">Clear Filters</button>` : html`<a class="btn prominent" href="#/feed">Discover in Your Feed</a>`)}`
      : fol.length ? html`<ul class="list inset">${fol.map(u => html`<li><a href="#/in/${u.id}" tabindex="-1" aria-hidden="true">${C.avatar(u, 48)}</a><div class="grow" style="min-width:0"><a class="strong" href="#/in/${u.id}">${u.name}</a><div class="small muted ellipsis">${u.headline}</div></div>${followingUser(u.id) ? html`<button class="btn sm" data-act="a.pfollow" data-id="${u.id}" aria-label="Unfollow ${u.name}">${icon('check', 16)}Following</button>` : html`<button class="btn sm tinted" data-act="a.pfollow" data-id="${u.id}">${icon('plus', 16)}Follow Back</button>`}</li>`)}</ul>`
      : C.ui.empty('users', 'No followers yet', 'Post regularly and people interested in your work will follow you.')}</section></div></div>`; } });
C.act('a.fol.type', el => C.setQuery({ type: el.dataset.v }));
C.act('a.fol.un', el => { const id = el.dataset.id; const f = C.col('follows').find(f => f.from === meId() && f.to === id); if (!f) return; C.remove('follows', f.id); if (C.user(id) && !A().unfollowed.includes(id)) A().unfollowed.push(id); C.save(); C.rerender();
  C.toast('Unfollowed ' + (C.user(id)?.name || C.company(id)?.name || id), () => { C.col('follows').unshift(f); const k = A().unfollowed.indexOf(id); if (k > -1) A().unfollowed.splice(k, 1); C.save(); }); });

/* ---------- notifications (NT1) ---------- */
const NT_TYPES = { reaction:'Reactions to your posts', comment:'Comments on your posts', view:'Profile views', job:'Job alerts and recommendations', mention:'Mentions', birthday:'Birthdays', anniversary:'Work anniversaries', connection:'Accepted invitations', search:'Search appearances', post:'Posts from your network', invite:'Invitations' };
const PREFIX = ['reaction','comment','view','mention','connection','post','invite'];
const notifs = () => C.col('notifications').filter(n => !A().mutedTypes.includes(n.type) && !isBlocked(n.actor));
const ntHref = n => n.ref && ['reaction','comment','mention','post'].includes(n.type) ? '#/post/' + n.ref : n.type === 'job' ? (n.ref ? '#/jobs/view/' + n.ref : '#/jobs') : ['view','search'].includes(n.type) ? '#/me/profile-views' + (n.type === 'search' ? '?tab=search' : '') : C.user(n.actor) && n.actor !== meId() ? '#/in/' + n.actor : '#/notifications';
let ntSnap = null;
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/notifications')) ntSnap = null; });
C.route('/notifications', { title:'Notifications', render(p, q){ ensure(); const f = ['jobs', 'posts', 'mentions'].includes(q.filter) ? q.filter : '';
  const all = notifs().sort((a, b) => b.at - a.at); if (!ntSnap) ntSnap = new Set(all.filter(n => !n.read).map(n => n.id));
  const l = f ? all.filter(n => n.kind === f) : all; const muted = A().mutedTypes;
  return html`<div class="l3 a-nt"><aside class="rail-l"><div class="sticky stack"><section class="card pad stack s8"><h2 class="a-rail-h" style="padding:0">Manage your notifications</h2><p class="small muted">Choose what you hear about and how.</p><a class="link-chev a-lc" href="#/settings?s=notifications">View Settings</a></section></div></aside>
    <div class="stack"><div class="page-head" style="margin-bottom:0"><h1>Notifications</h1></div>
      <div class="seg" role="tablist" aria-label="Filter notifications">${[['', 'All'], ['jobs', 'Jobs'], ['posts', 'My Posts'], ['mentions', 'Mentions']].map(([v, lb]) => html`<button role="tab" type="button" aria-selected="${String(f === v)}" data-act="a.nt.f" data-v="${v}">${lb}</button>`)}</div>
      <section class="card">${l.length ? html`<ul class="list a-ntlist">${l.map(n => { const u = C.user(n.actor) || null; const co = !u && C.company(n.actor); const actor = u && u.id !== meId() ? u : co; const unread = ntSnap.has(n.id) || !n.read;
        return html`<li class="a-ntrow ${unread ? 'unread' : ''}"><a class="a-ntmain row top" href="${ntHref(n)}">${actor ? C.avatar(actor, 48, { ring:false, square: !!co }) : html`<span class="av a-anon" style="width:48px;height:48px" aria-hidden="true">${icon(n.type === 'search' ? 'search' : 'bell', 22)}</span>`}
          <span class="grow" style="min-width:0"><span class="small a-nttext">${unread ? html`<span class="sr">Unread. </span>` : ''}${actor && u && PREFIX.includes(n.type) ? html`<span class="strong">${actor.name}</span> ` : ''}${n.text}</span>${n.ref && C.get('posts', n.ref) && ['reaction','comment','mention'].includes(n.type) ? html`<span class="tiny muted clamp2 a-ntsrc">${plainText(C.get('posts', n.ref).text)}</span>` : ''}</span></a>
          <div class="a-ntside"><span class="tiny muted">${C.fmt.ago(n.at)}</span><button class="iconbtn" data-act="a.nt.more" data-id="${n.id}" aria-haspopup="menu" aria-label="Notification options">${icon('more')}</button></div>
          ${['birthday', 'anniversary', 'connection'].includes(n.type) && u ? html`<div class="a-ntq"><button class="btn sm outline" data-act="a.msg" data-id="${u.id}">${n.type === 'birthday' ? 'Send Wishes' : n.type === 'anniversary' ? 'Say Congrats' : 'Send Message'}</button></div>` : ''}</li>`; })}</ul>`
        : C.ui.empty('bell', f ? 'No notifications in this view' : 'You are all caught up', f ? 'Nothing new here yet. Check the other filters.' : 'New notifications appear here.', f ? html`<button class="btn" data-act="a.nt.f" data-v="">Clear Filters</button>` : '')}</section></div>
    <aside class="rail-r"><div class="sticky stack"><section class="card" aria-labelledby="a-ntm-h"><div class="hd"><h2 id="a-ntm-h" class="a-rail-h">Turned off</h2></div>${muted.length ? html`<ul class="list">${muted.map(t => html`<li><span class="small grow">${NT_TYPES[t] || t}</span><button class="btn sm tinted" data-act="a.nt.unmute" data-t="${t}">Turn On</button></li>`)}</ul>` : html`<p class="small muted pad">Notification types you turn off are listed here.</p>`}</section></div></aside></div>`; },
  mount(){ let ch = false; notifs().forEach(n => { if (!n.read) { n.read = true; ch = true; } }); if (ch) { C.save(); C.shell.update(C.parse().path); } } });
C.act('a.nt.f', el => C.setQuery({ filter: el.dataset.v }));
C.act('a.nt.more', el => { const n = C.get('notifications', el.dataset.id); if (!n) return; C.menu(el, [
  { label: n.read && !ntSnap?.has(n.id) ? 'Mark as Unread' : 'Mark as Read', icon:'check', onClick: () => { const toUnread = n.read && !ntSnap?.has(n.id); n.read = !toUnread; if (toUnread) ntSnap?.add(n.id); else ntSnap?.delete(n.id); C.save(); C.rerender(); } },
  { label:'Delete Notification', icon:'trash', onClick: () => { const i = C.col('notifications').indexOf(n); C.remove('notifications', n.id); C.rerender(); C.toast('Notification deleted', () => { C.col('notifications').splice(i, 0, n); C.save(); }); } },
  { label:'Turn Off Notifications Like This', icon:'hide', onClick: () => { A().mutedTypes.push(n.type); C.save(); C.audit('notifications.mute', n.type); C.rerender(); C.toast('You will not get ' + (NT_TYPES[n.type] || 'these').toLowerCase() + ' notifications', () => { const m = A().mutedTypes; m.splice(m.indexOf(n.type), 1); C.save(); }); } }]); });
C.act('a.nt.unmute', el => { const m = A().mutedTypes; const i = m.indexOf(el.dataset.t); if (i > -1) m.splice(i, 1); C.save(); C.rerender(); C.toast('Notifications turned on'); });

/* ---------- badges, contracts, QA routes ---------- */
C.badge('network', () => recvInv().length);
C.badge('notifications', () => notifs().filter(n => !n.read).length);
C.feed = Object.assign(C.feed || {}, { postCard: (p, o) => postCard(typeof p === 'string' ? C.get('posts', p) : p, o || {}), composer: (o) => composer(o || {}), richText });
C.hooks.afterRender.push(() => { if (!C.qs('#a-rx-hint')) { const s = document.createElement('span'); s.id = 'a-rx-hint'; s.className = 'sr'; s.textContent = 'Press Up Arrow for more reactions'; document.body.appendChild(s); } });
C.checkRoutes.push('#/feed?sort=recent', '#/feed?filter=companies', '#/feed?compose=1', '#/post/p0', '#/post/p4', '#/post/p_feat', '#/saved',
  '#/hashtag/ai', '#/hashtag/productmanagement?sort=recent', '#/hashtag/nothinghere',
  '#/in/me', '#/in/u3', '#/in/u30', '#/in/u40', '#/in/u5?tab=activity', '#/in/me?skills=all&rec=given', '#/in/me/activity', '#/in/u0/activity?type=comments', '#/in/me/activity?type=reactions',
  '#/me/profile-views', '#/me/profile-views?range=7', '#/me/profile-views?range=365', '#/me/profile-views?tab=search', '#/me/profile-views?f=recruiters',
  '#/mynetwork', '#/mynetwork/invitations', '#/mynetwork/invitations?tab=sent', '#/mynetwork/connections', '#/mynetwork/connections?sort=last&q=zzz', '#/mynetwork/following', '#/mynetwork/following?tab=followers',
  '#/notifications', '#/notifications?filter=jobs', '#/notifications?filter=posts', '#/notifications?filter=mentions');
})();
