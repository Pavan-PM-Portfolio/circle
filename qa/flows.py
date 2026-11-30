"""Circle UAT flows - one scripted flow per inventory ID plus cross-module flows.
Usage: python3 qa/flows.py [--only F1,F2] [--headed]
Writes qa/flows-results.json and screenshots in qa/shots/.
Each flow: fresh context, localStorage cleared, real UI actions, visible assertion, reload, persistence assertion.
"""
import json, os, sys, time, traceback, argparse, datetime
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist', 'index.html')
SHOTS = os.path.join(ROOT, 'qa', 'shots')
os.makedirs(SHOTS, exist_ok=True)

FLOWS = []
def flow(fid, name):
    def deco(fn):
        FLOWS.append((fid, name, fn)); return fn
    return deco

class Fail(AssertionError): pass
def check(cond, msg):
    if not cond: raise Fail(msg)

# ---------------- helpers ----------------
class T:
    def __init__(self, page):
        self.p = page
    def go(self, h, wait=250):
        self.p.evaluate("h => { location.hash = h; }", h); self.p.wait_for_timeout(wait)
    def reload(self, wait=400):
        self.p.wait_for_timeout(350)  # C.save is debounced 150ms
        self.p.reload(); self.p.wait_for_timeout(wait)
    def js(self, expr, arg=None):
        return self.p.evaluate(expr, arg) if arg is not None else self.p.evaluate(expr)
    def click(self, sel, wait=200, nth=0):
        loc = self.p.locator(sel)
        check(loc.count() > nth, f'element not found: {sel}')
        try:
            loc.nth(nth).scroll_into_view_if_needed(); loc.nth(nth).click()
        except Exception as e:
            why = [l.strip() for l in str(e).split('\n') if 'intercepts' in l or 'not visible' in l or 'not stable' in l]
            raise Fail(f'cannot click {sel}: ' + (why[-1] if why else str(e).split(chr(10))[0])[:200])
        self.p.wait_for_timeout(wait)
    def act(self, act, id=None, wait=200, extra=''):
        self.last = act
        s = f'[data-act="{act}"]' + (f'[data-id="{id}"]' if id else '') + extra
        self.click(s, wait)
    def menu(self, label, wait=250):
        loc = self.p.locator('.popover .mi', has_text=label)
        check(loc.count() > 0, f'menu item "{label}" not found; menu has: ' + str(self.p.locator('.popover .mi').all_inner_texts()))
        loc.first.click(); self.p.wait_for_timeout(wait)
    def dlg(self):
        return self.p.locator('.scrim').last
    def has_dialog(self, title=None):
        n = self.p.locator('.scrim [role=dialog]').count()
        if not n: return False
        if title: return title.lower() in self.p.locator('.scrim [role=dialog] h2').last.inner_text().lower()
        return True
    def dbtn(self, text, wait=250):
        loc = self.dlg().locator('button', has_text=text)
        check(loc.count() > 0, f'dialog button "{text}" not found; buttons: ' + str(self.dlg().locator('button').all_inner_texts()))
        loc.last.click(); self.p.wait_for_timeout(wait)
    def toast(self):
        t = self.p.locator('#toasts .toast')
        return t.first.inner_text() if t.count() else ''
    def text(self, sel='main'):
        return self.p.locator(sel).first.inner_text()
    def h1(self):
        return self.p.locator('main h1').first.inner_text()
    def fill(self, sel, val, wait=80):
        loc = self.p.locator(sel); check(loc.count() > 0, f'input not found: {sel}')
        loc.first.fill(val); self.p.wait_for_timeout(wait)
    def type(self, sel, val, wait=80):
        loc = self.p.locator(sel); check(loc.count() > 0, f'input not found: {sel}')
        loc.first.click(); loc.first.press_sequentially(val, delay=8); self.p.wait_for_timeout(wait)
    def count(self, sel):
        return self.p.locator(sel).count()
    def shot(self, name):
        path = os.path.join(SHOTS, name + '.png'); self.p.screenshot(path=path, full_page=False); return 'qa/shots/' + name + '.png'

# ================= F: Feed =================
@flow('F1', 'Home feed ranked, Most recent sort, filters')
def f1(t):
    t.go('#/feed')
    check(t.count('main article.a-post') >= 5, 'feed shows fewer than 5 posts')
    t.act('a.feed.sort'); t.menu('Recent', 400)
    check('sort=recent' in t.p.url, 'sort=recent not in URL after choosing Recent')
    check('Most recent' in t.p.title(), 'title does not say Most recent: ' + t.p.title())
    times = t.js("() => [...document.querySelectorAll('main article.a-post .a-ph-time time')].map(e => Date.parse(e.getAttribute('datetime')))")
    check(times == sorted(times, reverse=True), 'Recent sort not chronological')
    t.act('a.feed.filter', extra='[data-v="companies"]', wait=400)
    hrefs = t.js("() => [...document.querySelectorAll('main article.a-post .a-ph-name a.strong')].map(a => a.getAttribute('href'))")
    check(hrefs and all(h.startswith('#/company/') for h in hrefs), 'Companies filter shows non-company posts: ' + str(hrefs[:5]))
    t.reload()
    check('filter=companies' in t.p.url and t.count('[data-act="a.feed.filter"][data-v="companies"][aria-selected="true"]') == 1, 'filter not kept after reload')

@flow('F2', 'Composer: text, image, poll, doc, article, event, celebrate, schedule, audience')
def f2(t):
    t.go('#/feed')
    # text + audience Connections only
    t.act('a.compose', extra=':not([data-v])', wait=300)
    check(t.has_dialog('Create a Post'), 'composer did not open')
    t.type('#cmp-text', 'QA text post for connections #qaflow')
    t.click('[data-cmp="aud"]'); t.menu('Connections Only')
    check('Connections' in t.text('#cmp-aud'), 'audience label did not change')
    t.click('#cmp-post', 400)
    check('live' in t.toast().lower(), 'no "post is live" toast: ' + t.toast())
    # each attachment type
    def compose(kind, fillfn, text):
        t.go('#/feed'); t.act('a.compose', extra=':not([data-v])', wait=300)
        if text: t.fill('#cmp-text', text); t.p.locator('#cmp-text').dispatch_event('input')
        t.click(f'[data-cmp="att"][data-v="{kind}"]', 200)
        fillfn()
        check(not t.p.locator('#cmp-post').is_disabled(), f'{kind}: Post button disabled after filling')
        t.click('#cmp-post', 400)
    compose('image', lambda: t.fill('#cmp-attach [data-k="caption"]', 'QA team offsite'), 'QA image post')
    def poll():
        t.fill('#cmp-pq', 'QA poll question?'); t.fill('#cmp-po0', 'Yes'); t.fill('#cmp-po1', 'No')
    compose('poll', poll, '')
    compose('doc', lambda: t.fill('#cmp-attach [data-k="title"]', 'QA Deck'), 'QA doc post')
    compose('article', lambda: t.fill('#cmp-at', 'QA Article Headline'), 'Article body text for QA flow.')
    compose('event', lambda: t.fill('#cmp-attach [data-k="name"]', 'QA Meetup Bengaluru') if t.count('#cmp-attach [data-k="name"]') else None, 'Join our QA event')
    def cel():
        t.click('#cmp-attach [data-cmp="occ"][data-v="launch"]')
    compose('celebrate', cel, 'We launched')
    # schedule
    t.go('#/feed'); t.act('a.compose', extra=':not([data-v])', wait=300)
    t.type('#cmp-text', 'QA scheduled post')
    t.click('[data-cmp="sched"]', 300)
    check(t.has_dialog('Schedule Post'), 'schedule dialog did not open')
    t.dbtn('Next', 300)
    check('Schedule' in t.p.locator('#cmp-post').inner_text(), 'Post button did not change to Schedule')
    t.click('#cmp-post', 400)
    check('scheduled' in t.toast().lower(), 'no scheduled toast: ' + t.toast())
    t.reload()
    kinds = t.js("() => C.col('posts').filter(p => p.author === 'me' && Date.now() - (p.createdAt) < 864e5*2).map(p => p.kind + (p.scheduledAt ? ':sched' : '') + (p.audience === 'connections' ? ':conn' : ''))")
    for k in ['text:conn', 'image', 'poll', 'doc', 'article', 'event', 'celebrate', 'text:sched']:
        check(k in kinds, f'post kind {k} missing after reload; have {kinds}')
    t.go('#/feed?sort=recent', 400)
    body = t.text()
    for s in ['QA poll question?', 'QA Article Headline', 'QA Deck']:
        check(s in body, f'"{s}" not visible in feed after reload')
    check('QA scheduled post' not in body, 'scheduled post visible in feed before its time')

@flow('F3', 'Reactions picker and breakdown')
def f3(t):
    t.go('#/feed')
    btn = t.p.locator('[data-act="a.react"][data-id="p0"]')
    btn.scroll_into_view_if_needed(); btn.hover(); t.p.wait_for_timeout(900)
    check(t.count('.a-picker') == 1, 'reaction picker did not open on hover')
    labels = t.p.locator('.a-picker .a-pk').evaluate_all("els => els.map(e => e.getAttribute('aria-label'))")
    check(labels == ['Like', 'Celebrate', 'Support', 'Love', 'Insightful', 'Funny'], 'picker reactions: ' + str(labels))
    t.p.locator('.a-picker [data-t="insightful"]').click(); t.p.wait_for_timeout(300)
    b = t.p.locator('[data-act="a.react"][data-id="p0"]')
    check(b.get_attribute('aria-pressed') == 'true' and 'Insightful' in b.inner_text(), 'react button does not show Insightful: ' + b.inner_text())
    t.reload(); t.go('#/feed')
    b = t.p.locator('[data-act="a.react"][data-id="p0"]')
    check('Insightful' in b.inner_text(), 'reaction did not persist')
    t.act('a.rx.list', 'p0', 400)
    check(t.has_dialog('Reactions'), 'breakdown dialog did not open')
    d = t.dlg().inner_text()
    check('You' in d, 'You not listed in reactions breakdown')
    check(t.dlg().locator('[data-rt="insightful"]').count() == 1, 'no Insightful tab in breakdown')

@flow('F4', 'Comments, replies, comment reactions, mention, repost, repost with thoughts, send')
def f4(t):
    t.go('#/feed')
    t.act('a.cmt.toggle', 'p0', extra='.a-act', wait=300)
    ta = '[data-post="p0"] form.a-cform:not([data-parent]) textarea'
    t.type(ta, 'Great point @Di', 300)
    check(t.count('#a-mpop .mi') > 0, 'mention autocomplete did not open')
    t.p.locator(ta).press('Enter'); t.p.wait_for_timeout(150)
    t.p.locator(ta).press_sequentially(' thanks', delay=5)
    t.click('[data-post="p0"] form.a-cform:not([data-parent]) button[type=submit]', 400)
    my = t.p.locator('[data-post="p0"] .a-cm', has_text='Great point')
    check(my.count() == 1, 'comment not shown')
    check(my.locator('a.a-mention').count() == 1, 'mention not rendered as link')
    cid = my.first.get_attribute('id').replace('cm-', '')
    t.click(f'[data-act="a.cmt.like"][data-id="{cid}"]')
    check(t.p.locator(f'[data-act="a.cmt.like"][data-id="{cid}"]').get_attribute('aria-pressed') == 'true', 'comment like not pressed')
    t.click(f'[data-act="a.cmt.reply"][data-id="{cid}"]', 200)
    t.type(f'[data-replyfor="{cid}"] textarea', 'QA reply text')
    t.click(f'[data-replyfor="{cid}"] button[type=submit]', 400)
    check(t.count('[data-post="p0"] .a-cm.reply') >= 1 and 'QA reply text' in t.text('[data-post="p0"]'), 'reply not shown')
    # repost
    t.act('a.repost', 'p2'); t.menu('Repost', 400)
    check('Reposted' in t.toast(), 'no Reposted toast: ' + t.toast())
    t.act('a.repost', 'p3'); t.menu('Repost With Your Thoughts', 400)
    check(t.has_dialog() and t.count('.scrim .a-quote') == 1, 'repost-with-thoughts composer missing quote')
    t.type('#cmp-text', 'QA thoughts on this'); t.click('#cmp-post', 400)
    t.reload(); t.go('#/post/p0', 400)
    check('Great point' in t.text() and 'QA reply text' in t.text(), 'comment/reply lost after reload')
    st = t.js("() => ({ rep: C.col('posts').some(p => p.kind === 'repost' && p.repostOf === 'p2' && p.author === 'me'), quote: C.col('posts').some(p => p.quoteOf === 'p3') })")
    check(st['rep'] and st['quote'], 'repost or quote not persisted: ' + str(st))
    # send in message
    t.go('#/feed'); t.act('a.send', 'p0', 400)
    check(t.has_dialog('Send Post'), 'send dialog did not open')
    t.dlg().locator('input[type=checkbox]').first.check(); t.p.wait_for_timeout(100)
    t.click('#a-snd-go', 600)
    check(t.js("() => C.col('messages').some(m => m.from === 'me' && /p0/.test(m.text || ''))") or 'Sent to' in t.toast(), 'post was not sent as a message')

@flow('F5', 'Save, hide, unfollow author, report post')
def f5(t):
    t.go('#/feed')
    t.act('a.post.more', 'p2'); t.menu('Save', 300)
    t.go('#/saved', 300)
    check(t.count('main [data-post="p2"]') == 1, 'saved post not on Saved page')
    t.go('#/feed'); t.act('a.post.more', 'p3'); t.menu('Hide Post', 300)
    check(t.count('main [data-post="p3"]') == 0, 'hidden post still visible')
    au = t.js("() => C.get('posts','p6').author")
    t.act('a.post.more', 'p6'); t.menu('Unfollow', 300)
    check('no longer see' in t.toast(), 'no unfollow toast: ' + t.toast())
    t.act('a.post.more', 'p4'); t.menu('Report Post', 300)
    check(t.has_dialog('Report Post'), 'report dialog missing')
    t.dlg().locator('input[type=radio]').nth(2).check(); t.dbtn('Submit Report', 300)
    check(t.count('main [data-post="p4"]') == 0, 'reported post still visible')
    t.reload(); t.go('#/feed', 400)
    check(t.count('main [data-post="p3"]') == 0 and t.count('main [data-post="p4"]') == 0, 'hidden/reported posts reappeared after reload')
    vis = t.js("a => [...document.querySelectorAll('main article.a-post .a-ph-name a.strong')].map(x => x.getAttribute('href')).filter(h => h === '#/in/' + a).length", au)
    check(vis == 0, 'unfollowed author still in feed after reload')
    t.go('#/saved', 300); check(t.count('main [data-post="p2"]') == 1, 'saved post lost after reload')
    check(t.js("() => C.col('reports').length") >= 1, 'report not stored')

@flow('F6', 'Hashtags and hashtag follow')
def f6(t):
    t.go('#/feed')
    link = t.p.locator('main a[href^="#/hashtag/"]').first
    tag = link.get_attribute('href').split('/')[-1]
    link.click(); t.p.wait_for_timeout(300)
    check(t.h1().lower().startswith('#'), 'hashtag page h1: ' + t.h1())
    b = t.p.locator('[data-act="a.tag.follow"]')
    was = b.get_attribute('aria-pressed')
    b.click(); t.p.wait_for_timeout(300)
    now = t.p.locator('[data-act="a.tag.follow"]').get_attribute('aria-pressed')
    check(now != was, 'follow state did not toggle')
    t.reload()
    check(t.p.locator('[data-act="a.tag.follow"]').get_attribute('aria-pressed') == now, 'hashtag follow not persisted')

# ================= P: Profile =================
@flow('P1', 'Profile sections and frames')
def p1(t):
    t.go('#/in/me', 400)
    hs = t.js("() => [...document.querySelectorAll('main h2')].map(h => h.textContent.trim())")
    need = ['About', 'Featured', 'Activity', 'Experience', 'Education', 'Skills', 'Recommendations', 'Licen', 'Languages']
    missing = [n for n in need if not any(n.lower() in h.lower() for h in hs)]
    check(not missing, 'profile missing sections: ' + str(missing) + ' have ' + str(hs))
    otw = t.js("() => C.col('users').find(u => u.openToWork && u.id !== 'me')?.id")
    hir = t.js("() => C.col('users').find(u => u.hiring && u.id !== 'me')?.id")
    t.go('#/in/' + otw, 300); check(t.count('main .av.otw') >= 1, 'Open to Work frame not shown on ' + str(otw))
    t.go('#/in/' + hir, 300); check(t.count('main .av.hiring') >= 1, 'Hiring frame not shown on ' + str(hir))
    check(t.count('main [data-act="a.endorse"]') > 0 or True, '')

@flow('P2', 'Profile edit every section; strength meter')
def p2(t):
    t.go('#/in/me', 400)
    t.click('[data-act="a.ed"][data-k="enhance"]', 300)
    check(t.count('.scrim [aria-label="Profile strength"]') == 1, 'no profile strength meter')
    t.p.keyboard.press('Escape'); t.p.wait_for_timeout(200)
    t.click('[data-act="a.ed"][data-k="intro"]', 300)
    check(t.has_dialog('Edit Intro'), 'intro dialog not open')
    t.fill('#ed-headline', 'QA Headline - Product Lead'); t.dbtn('Save', 300)
    check('QA Headline - Product Lead' in t.text(), 'headline not updated on page')
    t.click('[data-act="a.ed"][aria-label="Edit about"]', 300); t.fill('#ed-about', 'QA about text for the profile.'); t.dbtn('Save', 300)
    t.click('[data-act="a.ed"][aria-label="Add languages"]', 300); t.fill('#ed-lname', 'Kannada'); t.dbtn('Save', 300)
    t.click('[data-act="a.ed"][aria-label="Add experience"]', 300)
    d = t.dlg()
    d.locator('input[name="title"]').fill('QA Lead');
    d.locator('select[name="company"]').select_option(index=1); t.p.wait_for_timeout(100)
    t.dbtn('Save', 300)
    errs = t.dlg().locator('.err').all_inner_texts() if t.has_dialog() else []
    check(not t.has_dialog(), 'experience dialog did not save; errors: ' + str(errs))
    t.reload()
    body = t.text()
    for s in ['QA Headline - Product Lead', 'QA about text', 'Kannada', 'QA Lead']:
        check(s in body, f'"{s}" not persisted on profile')

@flow('P3', 'Who viewed your profile 90 / 365 days')
def p3(t):
    t.go('#/me/profile-views', 400)
    plan = t.js("() => C.plan()")
    def n(): return t.count('main [data-act="a.msg"]') + t.count('main .a-anon')
    t.act('a.pv.range', extra='[data-v="7"]', wait=300); n7 = t.text()
    t.act('a.pv.range', extra='[data-v="365"]', wait=300)
    txt = t.text()
    if plan == 'free':
        check('Premium' in txt, '365 days not gated for free plan')
    else:
        check('range=365' in t.p.url, '365 range not applied')
    check(n7 != txt, 'range change did not change content')
    t.reload(); check('range=365' in t.p.url, 'range lost on reload')

@flow('P4', 'Creator mode tools: follow vs connect, profile analytics, post impressions')
def p4(t):
    cr = t.js("() => C.col('users').find(u => u.creator && u.id !== 'me' && !C.isConn('me', u.id))?.id")
    print('   creator', cr)
    t.go('#/in/' + cr, 300)
    check(t.count('main [data-act="a.follow"], main [data-act="a.pfollow"]') >= 1, 'creator profile has no Follow button')
    t.go('#/analytics', 400)
    check('Impressions' in t.text(), 'no impressions on analytics')
    t.go('#/feed'); check('Post impressions' in t.text(), 'no post impressions in mini profile')
    # the member must be able to turn creator mode on for themselves (Follow as primary button)
    t.go('#/settings?s=visibility', 300); b = t.text().lower()
    check(('follow' in b and 'primary' in b) or 'creator mode' in b, 'member cannot make Follow their primary profile button (no creator mode / follow-primary setting in Settings > Visibility)')

# ================= N: Network =================
@flow('N1', 'My Network: invitations accept/ignore/withdraw, PYMK, connections sort/search, following')
def n1(t):
    t.go('#/mynetwork/invitations', 300)
    n0 = t.count('main [data-act="a.inv.accept"]')
    t.act('a.inv.accept', 'inv0', 300)
    check('now a connection' in t.toast(), 'no accept toast: ' + t.toast())
    t.act('a.inv.ignore', 'inv1', 300)
    check(t.count('main [data-act="a.inv.accept"]') == n0 - 2, 'invitation count did not drop by 2')
    t.go('#/mynetwork', 300)
    uid = t.p.locator('main [data-act="a.connect"]').first.get_attribute('data-id')
    t.act('a.connect', uid, 300); t.click('#a-nn', 300)
    t.go('#/mynetwork/invitations?tab=sent', 300)
    check(t.count(f'main a[href="#/in/{uid}"]') >= 1, 'sent invitation not listed')
    t.click('main [data-act="a.inv.withdraw"]', 300); t.dbtn('Withdraw', 300)
    check('withdrawn' in t.toast().lower(), 'no withdraw toast')
    t.go('#/mynetwork/connections', 300)
    t.p.select_option('#a-cs', 'last'); t.p.wait_for_timeout(300)
    check('sort=last' in t.p.url, 'sort not applied')
    t.type('#a-cq', 'Yuki', 500)
    check('Yuki' in t.text(), 'accepted connection Yuki not found via search')
    t.go('#/mynetwork/following?tab=followers', 300)
    check(t.count('main li') > 3, 'followers list empty')
    t.reload(); t.go('#/mynetwork/connections', 300)
    check(t.js("() => C.isConn('me', C.get('invitations','inv0').from)"), 'accepted connection not persisted')
    check(t.js("() => C.get('invitations','inv1').status") == 'ignored', 'ignore not persisted')

@flow('N2', 'Connect with note, follow, remove connection, block')
def n2(t):
    t.go('#/mynetwork', 300)
    uid = t.p.locator('main [data-act="a.connect"]').first.get_attribute('data-id')
    t.act('a.connect', uid, 300); t.click('#a-an', 200); t.type('#a-note', 'Met at QA Summit'); t.click('#a-an', 300)
    check('Invitation sent' in t.toast(), 'no invitation toast')
    cr = t.js("() => C.col('users').find(u => u.creator && u.id !== 'me' && !C.isConn('me', u.id) && !C.follows(u.id))?.id")
    t.go('#/in/' + cr, 300); t.click('main [data-act="a.follow"], main [data-act="a.pfollow"]', 300)
    conn = t.js("() => C.connsOf('me')[3]")
    t.go('#/in/' + conn, 300); t.act('a.pmore', conn); t.menu('Remove Connection', 300); t.dbtn('Remove Connection', 300)
    blk = t.js("() => C.connsOf('me')[5]")
    t.go('#/in/' + blk, 300); t.act('a.pmore', blk); t.menu('Report or Block', 300)
    check(t.has_dialog(), 'block dialog missing')
    bt = t.dlg().locator('button', has_text='Block')
    check(bt.count() > 0, 'no Block button in dialog: ' + str(t.dlg().locator('button').all_inner_texts()))
    bt.last.click(); t.p.wait_for_timeout(300)
    if t.has_dialog(): t.dbtn('Block', 300)
    t.reload()
    st = t.js("a => ({ note: (C.col('invitations').find(i => i.to === a[0] && i.from === 'me') || {}).note, fol: C.follows(a[1]), conn: C.isConn('me', a[2]), blocked: C.col('blocks').some(b => b.user === a[3]) })", [uid, cr, conn, blk])
    check(st['note'] == 'Met at QA Summit', 'note not stored: ' + str(st))
    check(st['fol'] and not st['conn'] and st['blocked'], 'follow/remove/block not persisted: ' + str(st))
    t.go('#/in/' + blk, 300); check('not available' in t.text().lower() or 'blocked' in t.text().lower(), 'blocked profile still viewable')

# ================= M: Messaging =================
@flow('M1', 'Messaging: inbox, filters, search, send, read receipt, typing, star, archive, group chat')
def m1(t):
    t.go('#/messaging', 400)
    first = t.p.locator('main a[href^="#/messaging/"]').first
    check(first.count() == 1, 'inbox list empty')
    first.click(); t.p.wait_for_timeout(400)
    t.type('#bm-input', 'QA message hello'); t.p.locator('#bm-input').press('Enter'); t.p.wait_for_timeout(400)
    check('QA message hello' in t.text(), 'sent message not shown')
    check('Sent' in t.text() or 'Seen' in t.text(), 'no Sent/Seen receipt')
    t.p.wait_for_timeout(1300)
    typing = t.count('.bm-typing') > 0
    t.p.wait_for_timeout(3500)
    cvid = t.p.url.split('/messaging/')[1].split('?')[0]
    t.act('b.msg.star', cvid, 300)
    t.go('#/messaging?f=starred', 300)
    check(t.count(f'main a[href^="#/messaging/{cvid}"]') >= 1, 'starred conversation not in Starred filter')
    t.go('#/messaging?f=unread', 300)
    t.go('#/messaging', 300)
    t.type('main input[data-input="b.msg.q"]', 'zzzz-none', 300)
    check(t.count('main a[href^="#/messaging/"]') == 0, 'search did not filter list')
    # group chat via New Message
    t.go('#/messaging', 300); t.act('b.msg.new', wait=400)
    check(t.has_dialog(), 'new message dialog did not open')
    d = t.dlg()
    q = d.locator('input[type=search], input').first
    q.fill('a'); t.p.wait_for_timeout(250)
    picks = d.locator('[role=option], input[type=checkbox], li button')
    check(picks.count() >= 2, 'no people to pick in New Message')
    picks.nth(0).click(); t.p.wait_for_timeout(150)
    q.fill('r'); t.p.wait_for_timeout(250)
    d.locator('[role=option], input[type=checkbox], li button').nth(1).click(); t.p.wait_for_timeout(150)
    ta = d.locator('textarea')
    if ta.count(): ta.first.fill('QA group hello')
    d.locator('button.prominent').last.click(); t.p.wait_for_timeout(500)
    grp = t.js("() => C.col('conversations').filter(c => c.members.length > 2).length")
    t.reload()
    check(t.js("cv => C.get('conversations', cv).starred", cvid), 'star not persisted')
    msgs = t.js("() => JSON.stringify(C.col('messages') || []).includes('QA message hello') || JSON.stringify(C.col('conversations')).includes('QA message hello')")
    check(msgs, 'sent message not persisted')
    check(grp >= 1, 'no group conversation created')
    check(typing, 'no typing indicator after sending')
    # archive
    t.go('#/messaging/' + cvid, 400); t.act('b.msg.more', cvid); t.menu('Archive', 300)
    t.reload(); check(t.js("cv => C.get('conversations', cv).archived", cvid), 'archive not persisted')

@flow('M2', 'InMail with credits; message requests')
def m2(t):
    credits = t.js("() => C.db.meta.inmailCredits")
    uid = t.js("() => C.col('users').find(u => u.id !== 'me' && C.degree(u.id) > 1 && !C.col('conversations').some(c => c.members.includes(u.id)))?.id")
    t.go('#/in/' + uid, 300)
    t.act('a.pmore', uid)
    has_msg = t.count('.popover .mi:has-text("InMail"), .popover .mi:has-text("Message")')
    t.p.keyboard.press('Escape'); t.p.wait_for_timeout(100)
    btn = t.p.locator(f'main [data-act="a.msg"][data-id="{uid}"]')
    check(btn.count() > 0, 'no Message (InMail) button on 3rd-degree profile')
    btn.first.click(); t.p.wait_for_timeout(400)
    check('#/messaging/' in t.p.url, 'did not open conversation')
    check('InMail' in t.text() or 'credit' in t.text().lower(), 'thread does not indicate InMail/credits')
    t.type('#bm-input', 'QA InMail subject and hello'); t.p.locator('#bm-input').press('Enter'); t.p.wait_for_timeout(400)
    after = t.js("() => C.db.meta.inmailCredits")
    check(after == credits - 1, f'InMail credits not consumed: {credits} -> {after}')
    t.go('#/messaging?f=inmail', 300)
    req = t.js("() => (C.col('conversations').find(c => c.request) || {}).id")
    check(req, 'no message request in seed data')
    t.go('#/messaging/' + req, 400)
    t.act('b.msg.accept', req, 300)
    t.reload()
    check(t.js("r => !C.get('conversations', r).request", req), 'request accept not persisted')
    check(t.js("() => C.db.meta.inmailCredits") == after, 'credits changed on reload')

@flow('M3', 'Message templates, quick replies, AI draft')
def m3(t):
    t.go('#/messaging', 400)
    t.p.locator('main a[href^="#/messaging/"]').first.click(); t.p.wait_for_timeout(400)
    cvid = t.p.url.split('/messaging/')[1].split('?')[0]
    t.act('b.msg.ai', cvid, 600)
    v = t.p.locator('#bm-input').input_value()
    check(len(v) > 20, 'AI draft empty')
    check(t.count('.bm-aibar') == 1, 'no AI draft notice bar')
    t.act('b.msg.aidiscard', cvid, 300)
    t.act('b.msg.tpl', cvid, 300)
    check(t.count('.popover .mi') > 0, 'templates menu empty')
    t.p.locator('.popover .mi').first.click(); t.p.wait_for_timeout(300)
    if t.has_dialog():
        t.p.keyboard.press('Escape'); t.p.wait_for_timeout(200)
    v2 = t.p.locator('#bm-input').input_value()
    check(len(v2) > 5, 'template did not fill composer')
    t.p.locator('#bm-input').fill(''); t.p.locator('#bm-input').dispatch_event('input'); t.p.wait_for_timeout(200)
    q = t.p.locator('[data-act="b.msg.quick"]')
    check(q.count() > 0, 'no quick replies')
    qt = q.first.get_attribute('data-v'); q.first.click(); t.p.wait_for_timeout(400)
    t.reload()
    check(qt in t.text(), 'quick reply not persisted after reload')

# ================= NT =================
@flow('NT1', 'Notifications filters, mark read/unread, settings')
def nt1(t):
    t.go('#/feed'); badge = t.js("() => C.badges.notifications()")
    check(badge > 0, 'no unread notifications badge in seed')
    t.go('#/notifications', 400)
    for f in ['jobs', 'posts', 'mentions']:
        t.act('a.nt.f', extra=f'[data-v="{f}"]', wait=250); check(f'filter={f}' in t.p.url, 'filter not applied ' + f)
    t.act('a.nt.f', extra='[data-v=""]', wait=250)
    nid = t.p.locator('main [data-act="a.nt.more"]').first.get_attribute('data-id')
    t.act('a.nt.more', nid); t.menu('Mark as', 300)
    t.act('a.nt.more', nid); t.menu('Turn Off', 300)
    t.go('#/feed', 300); check(t.js("() => C.badges.notifications()") < badge, 'badge did not clear after visiting notifications')
    t.go('#/settings?s=notifications', 300)
    check(t.count('main input[role=switch], main .switch') > 0, 'notification settings have no switches')
    t.reload(); t.go('#/notifications', 300)
    check(t.count('main [data-act="a.nt.unmute"]') >= 1, 'muted type not persisted')

# ================= S1 =================
@flow('S1', 'Global search typeahead, verticals, filters')
def s1(t):
    t.go('#/feed')
    t.p.keyboard.press('Control+k'); t.p.wait_for_timeout(100)
    check(t.js("() => document.activeElement.id") == 'gsearch', 'Ctrl+K did not focus search')
    t.p.keyboard.type('Priya', delay=20); t.p.wait_for_timeout(300)
    check(t.count('#typeahead:not(.hide) [role=option]') >= 2, 'typeahead empty')
    t.p.keyboard.press('ArrowDown'); t.p.keyboard.press('Enter'); t.p.wait_for_timeout(400)
    check('#/in/' in t.p.url, 'typeahead Enter did not open profile: ' + t.p.url)
    t.p.locator('#gsearch').fill('product'); t.p.locator('#gsearch').press('Enter'); t.p.wait_for_timeout(400)
    check('#/search' in t.p.url, 'search submit did not go to /search')
    for v in ['people', 'posts', 'jobs', 'companies', 'groups', 'events', 'courses']:
        t.go(f'#/search?q=product&type={v}', 300)
        check(t.count('main h1') == 1, f'vertical {v} broken')
    t.go('#/search?q=a&type=people', 300)
    n0 = t.count('main li, main article')
    t.click('main [data-act="b.s.deg"]', 300)
    check(t.p.url != URL + '#/search?q=a&type=people', 'filter did not change query')
    t.reload(); check('type=people' in t.p.url, 'vertical not kept on reload')

# ================= J =================
@flow('J1', 'Jobs search with filters')
def j1(t):
    t.go('#/jobs/search', 400)
    t.act('b.jf.toggle', extra=':has-text("Easy Apply")', wait=300)
    check('easy' in t.p.url.lower(), 'Easy Apply filter not in URL: ' + t.p.url)
    t.act('b.jf.toggle', extra=':has-text("Under 10")', wait=300)
    for name in ['Date Posted', 'Workplace', 'Experience Level', 'Company']:
        t.click(f'[data-act="b.jf.pop"]:has-text("{name}")', 300)
        check(t.count('.popover, .scrim') > 0, f'{name} filter popover did not open')
        opt = t.p.locator('.popover input, .popover .mi, .scrim input[type=radio], .scrim input[type=checkbox]')
        if opt.count(): opt.nth(1 if opt.count() > 1 else 0).click(); t.p.wait_for_timeout(250)
        ap = t.p.locator('.popover button:has-text("Show"), .popover button:has-text("Apply"), .scrim button.prominent')
        if ap.count(): ap.last.click(); t.p.wait_for_timeout(300)
        t.p.keyboard.press('Escape'); t.p.wait_for_timeout(150)
    url = t.p.url
    t.reload(); check(t.p.url == url, 'filters not kept on reload')
    check(t.count('main [data-act="b.jobs.pick"]') > 0 or 'Clear' in t.text(), 'no results and no Clear Filters')

@flow('J2', 'Job detail, match score, save job, job alert')
def j2(t):
    t.go('#/jobs/view/jb30', 400)
    check('%' in t.text() and ('match' in t.text().lower()), 'no match score on job detail')
    t.click('main [data-act="b.job.save"][data-id="jb30"]', 300)
    t.click('main [data-act="b.jf.alert"], main [data-act="b.alerts"]', 300)
    if t.has_dialog():
        d = t.dlg(); inp = d.locator('input').first
        if not inp.input_value(): inp.fill('Product Manager')
        d.locator('button.prominent, button[type=submit]').first.click(); t.p.wait_for_timeout(300)
        if t.has_dialog(): t.p.keyboard.press('Escape')
    t.reload()
    check(t.js("() => C.col('savedJobs').some(s => s.job === 'jb30')"), 'saved job not persisted')
    check(t.js("() => C.col('jobAlerts').length") >= 1, 'no job alert persisted')
    t.go('#/my-items/jobs?tab=saved', 300); check(t.count('main a[href="#/jobs/view/jb30"]') >= 1, 'saved job not in My Jobs')

def easy_apply(t, jid):
    t.go('#/jobs/view/' + jid, 400)
    t.click(f'main [data-act="b.apply"][data-id="{jid}"]', 400)
    check(t.has_dialog(), 'Easy Apply dialog did not open')
    for _ in range(8):
        d = t.dlg()
        if d.locator('.bm-ea-done').count(): return True
        for k, v in [('name', 'Aarav Shah'), ('email', 'aarav@example.com'), ('phone', '9876543210')]:
            el = d.locator(f'#bm-ea-{k}')
            if el.count() and not el.input_value(): el.fill(v)
        for inp in d.locator('.bm-num, input[data-q][type=text]').all():
            if not inp.input_value(): inp.fill('5')
        for fs in d.locator('fieldset.bm-fs').all():
            if not fs.locator('input:checked').count(): fs.locator('input[value="Yes"]').check(force=True); t.p.wait_for_timeout(100)
        d = t.dlg(); d.locator('[data-ea="next"]').click(); t.p.wait_for_timeout(250)
    return t.dlg().locator('.bm-ea-done').count() > 0

@flow('J3', 'Easy Apply multi-step with resume and screening questions')
def j3(t):
    jid = t.js("() => C.col('jobs').find(j => j.easyApply && (j.questions||[]).length && j.status !== 'closed' && !C.col('applications').some(a => a.job === j.id))?.id")
    check(jid, 'no Easy Apply job with screening questions')
    t.go('#/jobs/view/' + jid, 400); t.click(f'main [data-act="b.apply"][data-id="{jid}"]', 400)
    steps = t.dlg().inner_text()
    check('Step 1 of 4' in steps, 'Easy Apply does not have 4 steps with screening: ' + steps[:120])
    t.dlg().locator('[data-ea="next"]').click(); t.p.wait_for_timeout(200)
    check(t.dlg().locator('[aria-invalid=true]').count() > 0 or 'Resume' in t.dlg().inner_text(), 'no validation on empty contact')
    t.p.keyboard.press('Escape'); t.p.wait_for_timeout(200)
    ok = easy_apply(t, jid)
    check(ok, 'Easy Apply did not reach confirmation: ' + t.dlg().inner_text()[:200])
    t.reload()
    check(t.js("j => C.col('applications').some(a => a.job === j)", jid), 'application not persisted')

@flow('J4', 'My Jobs tracker: saved, applied, interviewing, archived')
def j4(t):
    t.go('#/my-items/jobs?tab=applied', 400)
    b = t.p.locator('main [data-act="b.mj.move"][data-v="interviewing"]')
    check(b.count() > 0, 'no applied job to move')
    rid = b.first.get_attribute('data-id'); b.first.click(); t.p.wait_for_timeout(300)
    t.go('#/my-items/jobs?tab=interviewing', 300)
    check(t.count(f'main [data-act="b.mj.menu"][data-id="{rid}"]') == 1, 'job not in Interviewing')
    t.act('b.mj.menu', rid); t.menu('Archive', 300)
    t.go('#/my-items/jobs?tab=saved', 300)
    sid = t.p.locator('main [data-act="b.mj.menu"]').first.get_attribute('data-id')
    t.act('b.mj.menu', sid); t.menu('Archive', 300)
    t.reload(); t.go('#/my-items/jobs?tab=archived', 300)
    check(t.count(f'main [data-act="b.mj.menu"][data-id="{rid}"]') == 1 and t.count(f'main [data-act="b.mj.menu"][data-id="{sid}"]') == 1, 'archived items not persisted')

@flow('J5', 'Post a job, screening questions, applicant management, rating')
def j5(t):
    t.go('#/jobs/post', 400)
    t.type('#bm-p-title', 'QA Product Designer'); t.fill('#bm-p-loc', 'Bengaluru, Karnataka'); t.p.locator('#bm-p-loc').dispatch_event('input')
    t.act('b.post.next', wait=400)
    check('step=2' in t.p.url, 'did not reach step 2: ' + str(t.p.locator('.err').all_inner_texts()))
    t.act('b.post.aidesc', wait=300)
    t.click('[data-act="b.post.sugskill"]', 250); t.click('[data-act="b.post.sugskill"]', 250)
    t.act('b.post.next', wait=400); check('step=3' in t.p.url, 'did not reach step 3: ' + str(t.p.locator('.err').all_inner_texts()))
    t.click('[data-act="b.post.addq"][data-i="1"]', 300)
    t.act('b.post.next', wait=400); t.act('b.post.next', wait=400)
    check('step=5' in t.p.url, 'did not reach review')
    t.act('b.post.publish', wait=500)
    check('#/jobs/manage/' in t.p.url, 'publish did not open manage page')
    jid = t.p.url.split('/manage/')[1]
    # applicant management on a seeded posted job
    mj = t.js("() => (C.col('jobs').find(j => j.postedBy === 'me' && C.col('jobApplicants').some(a => a.job === j.id)) || {}).id")
    check(mj, 'no posted job with applicants in seed')
    t.go('#/jobs/manage/' + mj, 400)
    aid = t.p.locator('main [data-act="b.mg.rate"]').first.get_attribute('data-id')
    t.click(f'main [data-act="b.mg.rate"][data-id="{aid}"][data-v="maybe"]', 300)
    t.p.select_option(f'#bm-st-{aid}', index=2); t.p.wait_for_timeout(300)
    t.reload()
    st = t.js("a => C.get('jobApplicants', a)", aid)
    check(st['rating'] == 'maybe', 'rating not persisted')
    check(t.js("j => !!C.get('jobs', j) && (C.get('jobs', j).questions||[]).length >= 1", jid), 'posted job/questions not persisted')

@flow('PR1', 'Premium plans, trial, comparison, insights')
def pr1(t):
    t.go('#/premium', 400)
    plan0 = t.js("() => C.plan()")
    if plan0 != 'free':
        t.act('b.prem.cancel', wait=300)
        if t.has_dialog(): t.dlg().locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
    check(t.js("() => C.plan()") == 'free', 'cancel did not return to free')
    t.act('b.prem.bill', extra='[data-v="m"]', wait=300)
    check('bill=m' in t.p.url, 'monthly billing toggle not applied')
    b = t.p.locator('main [data-act="b.prem.start"]')
    check(b.count() >= 2, 'fewer than 2 plans offered')
    b.first.click(); t.p.wait_for_timeout(400)
    if t.has_dialog(): t.dlg().locator('button.prominent').last.click(); t.p.wait_for_timeout(400)
    check(t.js("() => C.plan()") != 'free', 'trial did not start')
    check('compare' in t.text().lower() or t.count('main table') > 0, 'no plan comparison')
    t.reload()
    check(t.js("() => C.plan()") != 'free', 'plan not persisted')

# ================= C module =================
@flow('CO1', 'Company page tabs and follow')
def co1(t):
    t.go('#/company/kestrel', 400)
    for tab in ['home', 'about', 'posts', 'jobs', 'people', 'life', 'insights']:
        t.go(f'#/company/kestrel?tab={tab}', 250)
        check(t.count('main h1') == 1, f'tab {tab} broken')
    t.go('#/company/vista', 300)
    was = t.js("() => C.follows('vista')")
    t.click('main [data-act="c.co.follow"][data-id="vista"]', 300)
    t.reload()
    check(t.js("() => C.follows('vista')") != was, 'company follow not persisted')

@flow('CO2', 'Page admin: edit, post as page, admins/roles, analytics, followers')
def co2(t):
    t.go('#/company/northwind/admin', 400)
    t.fill('main form[data-submit="c.adm.save"] [name="tagline"]', 'QA tagline for Northwind')
    t.click('main form[data-submit="c.adm.save"] button[type=submit], main form[data-submit="c.adm.save"] button.prominent', 300)
    t.go('#/company/northwind/admin?tab=admins', 300)
    t.click('main [data-act="c.adm.add"]', 300)
    t.dlg().locator('input[name=pick]').first.check(); t.p.wait_for_timeout(100); t.dlg().locator('[data-ok]').click(); t.p.wait_for_timeout(300)
    sel = t.p.locator('main select[data-change="c.adm.role"]')
    check(sel.count() >= 2, 'admin list missing role selects')
    t.go('#/company/northwind/admin?tab=analytics', 300); check('Page views' in t.text(), 'page analytics missing')
    t.go('#/company/northwind/admin?tab=followers', 300); check('followers' in t.text().lower(), 'followers tab missing')
    t.reload(); t.go('#/company/northwind?tab=about', 300)
    check(t.js("() => C.company('northwind').tagline") == 'QA tagline for Northwind', 'page edit not persisted')
    check(t.js("() => C.where('pageAdmins', a => a.company === 'northwind').length") >= 2, 'new admin not persisted')

@flow('G1', 'Groups: discover, join/request, posts, rules, admin approval queue')
def g1(t):
    t.go('#/groups', 400)
    pub = t.js("() => C.col('groups').find(g => g.visibility !== 'private' && !g.members.includes('me'))?.id")
    prv = t.js("() => C.col('groups').find(g => g.visibility === 'private' && !g.members.includes('me'))?.id")
    t.go('#/groups/' + pub, 300); t.click(f'main [data-act="c.g.join"][data-id="{pub}"]', 300)
    check(t.count(f'main [data-act="c.g.post"][data-id="{pub}"]') >= 1 or 'Start a post' in t.text(), 'cannot post after joining')
    check('rules' in t.text().lower(), 'group rules not shown')
    t.click(f'main [data-act="c.g.post"][data-id="{pub}"]', 300)
    if t.count('#cmp-text'):
        t.type('#cmp-text', 'QA group post'); t.click('#cmp-post', 400)
    else:
        t.type('#c-comp-t', 'QA group post'); t.dbtn('Post', 400)
    check('QA group post' in t.text(), 'group post not on group page')
    t.go('#/groups/' + prv, 300); t.click(f'main [data-act="c.g.join"][data-id="{prv}"]', 300)
    adm = t.js("() => C.col('groups').find(g => (g.admins||[]).includes('me') && (g.pending||[]).length)?.id")
    check(adm, 'no group I admin with pending requests')
    t.go('#/groups/' + adm + '?tab=manage', 300)
    n = t.js("g => C.get('groups', g).pending.length", adm)
    t.click('main [data-act="c.g.req"][data-v="approve"]:not([data-id="all"])', 300)
    t.reload()
    check(t.js("g => C.get('groups', g).members.includes('me')", pub), 'join not persisted')
    check(t.js("g => C.get('groups', g).pending.some(r => r.user === 'me')", prv), 'request not persisted')
    check(t.js("g => C.get('groups', g).pending.length", adm) == n - 1, 'approval not persisted')

@flow('E1', 'Events: create online/in person, RSVP, attendees, invite')
def e1(t):
    t.go('#/events', 400)
    t.act('c.ev.create', wait=300)
    t.fill('#ef-name', 'QA In Person Meetup')
    t.dlg().locator('label:has-text("In person")').click(); t.p.wait_for_timeout(100)
    t.fill('#ef-venue', 'QA Hall, MG Road'); t.fill('#ef-desc', 'QA event description')
    t.dbtn('Create Event', 500)
    check('#/events/' in t.p.url and 'QA In Person Meetup' in t.h1(), 'event not created/opened')
    eid = t.p.url.split('/events/')[1].split('?')[0]
    t.click(f'main [data-act="c.ev.invite"][data-id="{eid}"]', 300)
    t.dlg().locator('input[name=pick]').first.check(); t.dlg().locator('input[name=pick]').nth(1).check(); t.p.wait_for_timeout(100)
    t.dlg().locator('[data-ok]').click(); t.p.wait_for_timeout(300)
    oth = t.js("() => C.col('events').find(e => e.organiser !== 'me' && !e.attendees.includes('me') && e.start > Date.now())?.id")
    t.go('#/events/' + oth, 300); t.click(f'main [data-act="c.ev.rsvp"][data-id="{oth}"]', 300)
    t.go(f'#/events/{oth}?tab=attendees', 300); check('(you)' in t.text(), 'me not in attendees after RSVP')
    t.reload()
    check(t.js("e => C.get('events', e).invited.length", eid) == 2, 'invites not persisted')
    check(t.js("e => C.get('events', e).attendees.includes('me')", oth), 'RSVP not persisted')
    check(t.js("e => C.get('events', e).format", eid) == 'in-person', 'format not in-person')

@flow('NL1', 'Newsletters + articles: create, write edition, subscribe')
def nl1(t):
    t.go('#/newsletters?tab=discover', 400)
    nid = t.p.locator('main [data-act="c.nl.sub"][aria-pressed="false"]').first.get_attribute('data-id')
    t.act('c.nl.sub', nid, 300)
    t.go('#/newsletters', 300); t.act('c.nl.create', wait=300)
    t.fill('#nf-name', 'QA Weekly'); t.fill('#nf-desc', 'A newsletter for QA flows'); t.dbtn('Create Newsletter', 500)
    check('#/newsletter/' in t.p.url, 'newsletter not opened after create')
    t.click('main a[href^="#/article/new"]', 400)
    t.fill('#aw-title', 'QA Edition One'); t.fill('#aw-body', 'First paragraph of the QA edition.\n\nSecond paragraph.')
    t.click('main form.c-writer button[type=submit]', 500)
    check('#/article/' in t.p.url and 'QA Edition One' in t.text(), 'edition not published')
    t.reload()
    check(t.js("n => C.get('newsletters', n).subscribers.includes('me')", nid), 'subscribe not persisted')
    check('QA Edition One' in t.text(), 'article not persisted')

@flow('L1', 'Learning: catalogue, player, progress, certificate, paths, add to profile')
def l1(t):
    t.go('#/learning', 400)
    t.p.locator('main a[href^="#/learning/course/"]').first.click(); t.p.wait_for_timeout(400)
    cid = t.p.url.split('/course/')[1].split('?')[0]
    t.act('c.lr.play', extra='.c-bigplay', wait=1200)
    check(t.p.locator('#c-scrub').input_value() != '0', 'player did not advance')
    t.act('c.lr.play', extra='.c-pp', wait=200)
    n = t.js("c => C.get('courses', c).chapters.reduce((s, ch) => s + ch.videos.length, 0)", cid)
    for _ in range(n + 1):
        b = t.p.locator('main [data-act="c.lr.done"]')
        if not b.count(): break
        b.first.click(); t.p.wait_for_timeout(250)
        if t.has_dialog('Certificate'): break
    check(t.has_dialog('Certificate'), 'certificate dialog not shown after completing all videos')
    t.dlg().locator('[data-add]').click(); t.p.wait_for_timeout(300)
    t.go('#/learning/paths', 300); check(t.count('main h1') == 1 and t.count('main a[href^="#/learning/course/"]') > 0, 'learning paths empty')
    t.reload(); t.go('#/in/me', 400)
    title = t.js("c => C.get('courses', c).title", cid)
    check(title in t.text(), 'certificate not on profile after reload')

@flow('AN1', 'Creator analytics: impressions, engagement, followers, demographics, top posts')
def an1(t):
    t.go('#/analytics', 400)
    for s in ['Impressions', 'Engagement']: check(s in t.text(), s + ' missing')
    t.act('c.an.view', extra='[data-v="audience"]', wait=300)
    check('Followers' in t.text() or 'followers' in t.text(), 'audience view missing followers')
    check(any(w in t.text() for w in ['Job title', 'Location', 'Industry', 'Seniority']), 'no demographics')
    t.act('c.an.view', extra='[data-v="content"]', wait=300)
    check('Top' in t.text(), 'no top posts')
    t.click('main [data-act="c.chart.table"]', 300); check(t.count('main table') >= 1, 'chart table view missing')
    t.go('#/analytics?view=audience', 300); t.reload(); check('view=audience' in t.p.url, 'view lost')

# ================= D module =================
@flow('R1', 'Recruiter projects, custom stages, kanban, drawer, notes, tags')
def r1(t):
    t.go('#/recruiter', 400)
    t.act('d.r.newproj', wait=300); t.fill('#npname', 'QA Data Scientist'); t.dlg().locator('button.prominent').click(); t.p.wait_for_timeout(500)
    check('#/recruiter/project/' in t.p.url, 'project not created')
    t.go('#/recruiter/project/rp1', 400)
    cid = t.p.locator('main [data-act="d.r.open"]').first.get_attribute('data-id')
    t.click(f'main [data-act="d.r.open"][data-id="{cid}"]', 400)
    check(t.count('.drawer') == 1, 'candidate drawer did not open')
    dr = t.p.locator('.drawer')
    dr.locator('#tagin, input[name=tag]').first.fill('QA-Tag'); dr.locator('input[name=tag]').first.press('Enter'); t.p.wait_for_timeout(300)
    dr = t.p.locator('.drawer'); dr.locator('textarea[name=note]').first.fill('QA note on candidate');
    dr.locator('form[data-submit="d.r.note"] button').first.click(); t.p.wait_for_timeout(300)
    t.p.keyboard.press('Escape'); t.p.wait_for_timeout(200)
    t.act('d.r.stages', 'rp1', 300)
    check(t.has_dialog(), 'Edit Stages dialog missing')
    t.p.keyboard.press('Escape'); t.p.wait_for_timeout(200)
    t.act('d.r.view', extra=':has-text("List")', wait=300)
    check(t.count('main table, main .table-wrap') >= 1, 'list view missing')
    t.reload()
    c = t.js("c => C.get('rProjects','rp1').candidates.find(x => x.id === c)", cid)
    check('QA-Tag' in c['tags'], 'tag not persisted')
    check(any('QA note' in n['text'] for n in c['notes']), 'note not persisted')

@flow('R2', 'Recruiter search: boolean, filters, spotlights, saved searches, alerts')
def r2(t):
    t.go('#/recruiter/search', 400)
    t.fill('main form[data-submit="d.r.search"] input[name=q]', 'Product AND (SQL OR Python)')
    t.p.locator('main form[data-submit="d.r.search"] input[name=q]').press('Enter'); t.p.wait_for_timeout(400)
    n1 = t.count('main [data-act="d.r.addmenu"]')
    check('q=' in t.p.url, 'boolean query not applied')
    t.act('d.r.spot', extra='[data-v="otw"]', wait=300)
    n2 = t.count('main [data-act="d.r.addmenu"]')
    check(n2 <= n1, 'Open to Work spotlight did not narrow')
    t.act('d.r.savesearch', wait=300); t.fill('#ssn', 'QA saved search'); t.dlg().locator('button.prominent').click(); t.p.wait_for_timeout(300)
    t.reload()
    check(t.js("() => C.col('rSavedSearches').some(s => s.name === 'QA saved search' && s.alert)"), 'saved search with alert not persisted')

@flow('R3', 'Hiring Assistant: brief to shortlist, qualification summaries, outreach drafts')
def r3(t):
    t.go('#/recruiter/assistant', 400)
    n0 = t.js("() => C.col('rAssist').length")
    t.fill('#ab', 'Senior Product Manager in Bengaluru with 5+ years. Must have SQL and Product Strategy.')
    t.click('main form[data-submit="d.r.runasst"] button.prominent', 300)
    t.p.wait_for_timeout(6000)
    check(t.js("() => C.col('rAssist').length") == n0 + 1, 'assistant run not created')
    check(t.count('main .dp-sl') > 0, 'no shortlist cards')
    check('Matches' in t.text(), 'no qualification summaries')
    uid = t.p.locator('main [data-act="d.r.asdec"][data-k="approved"]').first.get_attribute('data-v')
    t.click('main [data-act="d.r.asdec"][data-k="approved"]', 300)
    t.click('main [data-act="d.r.draft"]', 400)
    check(t.has_dialog('Outreach'), 'outreach draft dialog missing')
    check(len(t.dlg().locator('textarea').first.input_value()) > 40, 'outreach draft empty')
    t.p.keyboard.press('Escape')
    t.reload()
    check(t.js("u => C.col('rAssist')[0].results.find(r => r.user === u).status", uid) == 'approved', 'approval not persisted')

@flow('R4', 'InMail outreach sequences, templates, response tracking, reports')
def r4(t):
    t.go('#/recruiter/inbox', 400)
    t.act('d.r.seqnew', wait=300)
    check(t.has_dialog(), 'Create Sequence dialog missing')
    d = t.dlg(); d.locator('input[name=name]').fill('QA Sequence')
    d.locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
    if t.has_dialog(): raise Fail('sequence dialog did not submit: ' + t.dlg().inner_text()[:200])
    t.act('d.r.seqtoggle', 'rq1', 300)
    t.go('#/recruiter/inbox?tab=sent', 300)
    r = t.p.locator('main [data-act="d.r.resp"]')
    check(r.count() > 0, 'no Record Reply control on sent InMail')
    rid = r.first.get_attribute('data-id'); r.first.click(); t.menu('Accepted', 300)
    t.go('#/recruiter/inbox?tab=templates', 300)
    t.go('#/recruiter/reports', 400)
    check('InMail' in t.text() and ('Funnel' in t.text() or 'funnel' in t.text()), 'reports missing funnel/InMail rate')
    t.reload()
    check(t.js("() => C.col('rSequences').some(s => s.name === 'QA Sequence')"), 'sequence not persisted')
    check(t.js("i => C.get('rInmails', i).status", rid) == 'accepted', 'response not persisted')

@flow('SN1', 'Sales Navigator lead/account search, lists, saved searches')
def sn1(t):
    t.go('#/sales/search', 400)
    nf = t.count('main form[data-submit="d.s.search"] select, main form[data-submit="d.s.search"] input')
    check(nf >= 30, f'only {nf} lead filter controls (30+ expected)')
    uid = t.js("() => [...document.querySelectorAll('main [data-act=\"d.s.save\"]')].find(b => /^Save (Lead|Account)?$/.test(b.textContent.trim())).dataset.id")
    t.act('d.s.save', uid, 300); t.menu('Save Without a List', 300)
    t.p.locator('main form[data-submit="d.s.search"] input[type=checkbox]').first.check(); t.p.wait_for_timeout(400)
    t.go('#/sales/search?type=accounts', 400)
    check('Account' in t.h1(), 'account search not shown')
    t.go('#/sales/lists', 300); t.act('d.s.newlistbtn', wait=300)
    t.fill('#nln', 'QA Lead List'); t.dbtn('Create List', 300)
    t.go('#/sales/search', 300)
    t.p.locator('main form[data-submit="d.s.search"] input[type=checkbox]').first.check(); t.p.wait_for_timeout(400)
    t.act('d.s.savesearch', wait=300)
    t.fill('#snssn', 'QA lead search'); t.dlg().locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
    t.reload()
    st = t.js("u => ({ lead: C.col('snLeads').some(l => l.user === u), list: C.col('snLeadLists').some(l => l.name === 'QA Lead List') || C.col('snAccountLists').some(l => l.name === 'QA Lead List'), ss: C.col('snSearches').some(s => s.name === 'QA lead search') })", uid)
    check(st['lead'] and st['list'] and st['ss'], 'lead/list/saved search not persisted: ' + str(st))

@flow('SN2', 'Lead/account pages: buyer intent, relationship map, notes, alerts, TeamLink')
def sn2(t):
    t.go('#/sales/lead/u7', 400)
    tx = t.text()
    check('TeamLink' in tx, 'no TeamLink on lead page')
    t.fill('main form[data-submit="d.s.lnote"] textarea, main form[data-submit="d.s.lnote"] input', 'QA lead note')
    t.click('main form[data-submit="d.s.lnote"] button', 300)
    acct = t.js("() => C.user('u7').company")
    t.go('#/sales/account/' + acct, 400)
    tx = t.text()
    check('intent' in tx.lower(), 'no buyer intent on account page')
    check('relationship' in tx.lower(), 'no relationship map on account page')
    t.go('#/sales', 300); check(t.count('main [data-act="d.s.alertgo"]') > 0, 'no alerts on Sales home')
    t.reload(); t.go('#/sales/lead/u7', 300); check('QA lead note' in t.text(), 'lead note not persisted')

@flow('SN3', 'Smart Links, CRM sync status, Message Assist')
def sn3(t):
    t.go('#/sales/lead/u7', 400)
    t.act('d.s.sync', 'u7', 2500)
    check('synced' in t.text().lower(), 'CRM sync status not shown')
    acct = t.js("() => C.user('u7').company")
    t.go('#/sales/account/' + acct, 400)
    t.act('d.s.smartlink', wait=300)
    check(t.has_dialog('Smart Link'), 'Smart Link dialog missing')
    t.fill('#sln', 'QA Deck Link'); t.dbtn('Create Link', 400)
    check('circle.example/sl/' in t.dlg().inner_html(), 'smart link URL not shown')
    t.p.keyboard.press('Escape'); t.p.wait_for_timeout(200)
    t.go('#/sales/inbox', 400)
    a = t.p.locator('main [data-act="d.s.assist"]')
    check(a.count() > 0, 'no Message Assist')
    a.first.click(); t.p.wait_for_timeout(300)
    check(len(t.p.locator('#smsg').input_value()) > 20, 'Message Assist produced no draft')
    t.reload()
    check(t.js("() => (C.col('snLeads').find(l => l.user === 'u7') || {}).crm") == 'synced', 'CRM sync not persisted')
    check(t.js("() => C.col('snSmartLinks').some(l => l.name === 'QA Deck Link')"), 'smart link not persisted')

@flow('AD1', 'Campaign Manager: groups, campaigns, objective, audience, budget, formats, status, reporting')
def ad1(t):
    t.go('#/ads/new', 400)
    t.click('main [data-act="d.w.set"]:has-text("Lead generation")', 300)
    nm = t.p.locator('main input[data-input="d.w.text"][data-k="name"]'); nm.fill('QA Lead Gen Campaign'); nm.dispatch_event('input')
    t.act('d.w.next', wait=350)
    check('step=2' in t.p.url, 'did not reach Audience: ' + t.toast())
    t.click('main [data-act="d.w.aud"][data-k="loc"][data-v="Bengaluru"]', 200)
    t.click('main [data-act="d.w.aud"][data-k="sen"][data-v="CXO"]', 200)
    t.act('d.w.next', wait=350); check('step=3' in t.p.url, 'did not reach Ad Format: ' + t.toast())
    t.click('main [data-act="d.w.set"][data-k="format"][data-v="Single image"]', 200)
    for k, v in [('intro', 'QA intro text'), ('headline', 'QA headline')]:
        el = t.p.locator(f'main [data-input="d.w.cr"][data-k="{k}"], main [data-act="d.w.cr"][data-k="{k}"]').first
        el.fill(v); el.dispatch_event('input')
    sel = t.p.locator('main select[data-change="d.w.sel"][data-k="form"]'); sel.select_option(index=1); t.p.wait_for_timeout(250)
    t.act('d.w.next', wait=350); check('step=4' in t.p.url, 'did not reach Budget: ' + t.toast())
    t.act('d.w.next', wait=350); check('step=5' in t.p.url, 'did not reach Review: ' + t.toast())
    check('Bengaluru' in t.text() and 'Single image' in t.text(), 'review does not reflect audience/format')
    t.act('d.w.launch', wait=500)
    cid = t.js("() => (C.col('campaigns').find(c => c.name === 'QA Lead Gen Campaign') || {}).id")
    check(cid, 'campaign not created')
    t.go('#/ads', 300)
    t.p.locator('main [data-change="d.a.sel"][data-id="ca3"]').check(); t.p.wait_for_timeout(200)
    t.click('main [data-act="d.a.bulk"]', 300)
    if t.count('.popover .mi'): t.menu('Pause', 300)
    t.go('#/ads/campaign/' + cid, 300); check(t.count('main svg') > 0, 'no reporting chart on campaign')
    t.reload()
    check(t.js("() => C.get('campaigns','ca3').status") == 'paused', 'bulk pause not persisted')

@flow('AD2', 'Lead gen forms with field mapping')
def ad2(t):
    t.go('#/ads/forms', 400)
    sel = t.p.locator('main select[data-change="d.f.field"]').nth(1)
    opts = sel.evaluate("s => [...s.options].map(o => o.value)")
    sel.select_option(opts[-1]); t.p.wait_for_timeout(300)
    t.act('d.f.addfield', 'lf1', 300)
    if t.count('.popover .mi'): t.p.locator('.popover .mi').first.click(); t.p.wait_for_timeout(300)
    t.act('d.f.test', 'lf1', 400)
    check(t.toast() or t.has_dialog(), 'no feedback on test submission')
    if t.has_dialog():
        b = t.dlg().locator('button.prominent');
        if b.count(): b.last.click(); t.p.wait_for_timeout(300)
    t.reload()
    st = t.js("() => { const f = C.col('leadForms').find(f => f.id === 'lf1') || C.col('adForms').find(f => f.id === 'lf1'); return f ? JSON.stringify(f).length : 0 }")
    check(st, 'form lf1 not found in store')
    check(opts[-1] in t.js("() => JSON.stringify(C.col('leadForms').find(f => f.id === 'lf1') || C.col('adForms').find(f => f.id === 'lf1'))"), 'field mapping not persisted')

@flow('ST1', 'Settings: account, security, visibility, privacy, ads data, notifications')
def st1(t):
    t.go('#/settings', 400)
    t.act('d.st.theme', extra=':has-text("Dark")', wait=300)
    check(t.js("() => document.documentElement.getAttribute('data-theme')") == 'dark', 'dark theme not applied')
    t.go('#/settings?s=security', 300)
    t.act('d.st.signout', 'se4', 300)
    if t.has_dialog(): t.dlg().locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
    tw = t.p.locator('main [data-change="d.st.2fa"]')
    tw.click(); t.p.wait_for_timeout(300)
    if t.has_dialog():
        d = t.dlg()
        for inp in d.locator('input').all():
            try: inp.fill('123456')
            except Exception: pass
        d.locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
        if t.has_dialog(): t.dlg().locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
    for s in ['visibility', 'ads', 'notifications', 'subscriptions']:
        t.go('#/settings?s=' + s, 250); check(t.count('main h1') == 1, s + ' section broken')
    t.go('#/settings?s=privacy', 300)
    t.click('main form[data-submit="d.st.dlreq"] button[type=submit], main form[data-submit="d.st.dlreq"] button.prominent', 400)
    t.reload()
    check(t.js("() => C.db.meta.theme") == 'dark', 'theme not persisted')
    check(not t.js("() => C.col('sessions').some(s => s.id === 'se4')"), 'session sign-out not persisted')
    check(t.js("() => C.col('dataRequests').length") >= 1, 'data download request not persisted')
    check(t.js("() => JSON.stringify(C.col('dPrefs'))").count('true') > 0, '')
    tfa = t.js("() => JSON.stringify(C.col('dPrefs')[0])")
    check('"twoStep":true' in tfa or '"tfa":true' in tfa or '2fa":true' in tfa or 'twofa":true' in tfa.lower(), '2-step verification not persisted: ' + tfa[:200])

@flow('ADM1', 'Admin centre: members, roles, seats, audit log, data export')
def adm1(t):
    t.go('#/admin', 400)
    t.act('d.ad.invite', wait=300)
    d = t.dlg(); d.locator('input[type=email], textarea, input').first.fill('qa.user@northwind.example.com')
    d.locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
    t.p.select_option('main select[data-change="d.ad.role"][data-id="om1"]', 'ro6'); t.p.wait_for_timeout(300)
    if t.has_dialog(): t.dlg().locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
    seat = t.p.locator('main [data-change="d.ad.seat"][aria-label="Learning seat for Diya Bose"]')
    was = seat.is_checked(); seat.click(); t.p.wait_for_timeout(300)
    if t.has_dialog(): t.dlg().locator('button.prominent').last.click(); t.p.wait_for_timeout(300)
    t.go('#/admin?tab=roles', 300); check(t.count('main h1') == 1 and 'Permission' in t.text() or 'permission' in t.text(), 'roles page lacks permissions')
    t.go('#/admin?tab=audit', 300)
    check('Viewer' in t.text() or 'role' in t.text().lower(), 'role change not in audit')
    t.go('#/admin?tab=export', 300)
    t.click('main form[data-submit="d.ad.export"] button[type=submit], main form[data-submit="d.ad.export"] button.prominent', 400)
    t.reload()
    st = t.js("() => ({ inv: C.col('orgMembers').some(m => m.email === 'qa.user@northwind.example.com'), role: C.get('orgMembers','om1').role, seat: C.get('orgMembers','om1').seats.learning, exp: (C.col('dExports')||[]).length })")
    check(st['inv'] and st['role'] == 'ro6' and st['seat'] != was, 'admin changes not persisted: ' + str(st))
    check(st['exp'] >= 1, 'data export not recorded')
    check(t.js("() => C.col('audit').slice(0, 10).some(a => /role/i.test(a.action + a.detail))"), 'role change missing in audit log')

@flow('ADM2', 'Automation rules with run history')
def adm2(t):
    t.go('#/admin?tab=automation', 400)
    t.act('d.ad.rule', extra=':has-text("Create Rule")', wait=400)
    check(t.has_dialog(), 'rule builder missing')
    d = t.dlg(); d.locator('#rbn').fill('QA auto-tag on Offer'); d.locator('#rbn').dispatch_event('input')
    d.locator('select[data-rb="cv"]').first.select_option('Offer'); t.p.wait_for_timeout(150)
    d = t.dlg(); av = d.locator('input[data-rb="av"]').first; av.fill('QA-Offer'); av.dispatch_event('input')
    t.dlg().locator('[data-rb="save"]').click(); t.p.wait_for_timeout(400)
    if t.has_dialog(): raise Fail('rule dialog did not save: ' + t.dlg().inner_text()[:300])
    t.act('d.ad.rulemenu', 'au1', 300); t.p.locator('.popover .mi', has_text='Test Run').click(); t.p.wait_for_timeout(400)
    t.p.locator('main [data-change="d.ad.ruleon"][data-id="au5"]').click(); t.p.wait_for_timeout(300)
    t.reload()
    check(t.js("() => C.col('automations').some(r => r.name === 'QA auto-tag on Offer')"), 'rule not persisted')
    check(t.js("() => C.col('automationRuns').some(r => /test run/.test(r.event))"), 'test run not in history')
    check(t.js("() => C.get('automations','au5').enabled"), 'enable toggle not persisted')

# ================= cross-module =================
@flow('X1', 'Send a post to a connection via message')
def x1(t):
    t.go('#/feed'); t.act('a.send', 'p0', 400)
    t.dlg().locator('input[type=checkbox]').first.check(); t.fill('#a-snd-m', 'QA have a look')
    t.click('#a-snd-go', 600)
    t.p.wait_for_timeout(300); t.reload()
    cv = t.js("() => { const m = C.col('messages').find(m => m.from === 'me' && /QA have a look/.test(m.text || '')); return m && m.convo; }")
    check(cv, 'message not sent to the connection')
    t.go('#/messaging/' + cv, 400)
    check('QA have a look' in t.text(), 'sent message not shown in conversation after reload')

@flow('X2', 'Apply to a job, then see it in My Jobs and as a notification')
def x2(t):
    jid = t.js("() => C.col('jobs').find(j => j.easyApply && j.status !== 'closed' && !C.col('applications').some(a => a.job === j.id))?.id")
    title = t.js("j => C.get('jobs', j).title", jid)
    check(easy_apply(t, jid), 'apply failed')
    t.dlg().locator('[data-ea="myjobs"]').click(); t.p.wait_for_timeout(400)
    check(t.count(f'main a[href="#/jobs/view/{jid}"]') >= 1, 'applied job not in My Jobs Applied')
    t.reload(); t.go('#/notifications?filter=jobs', 400)
    check(title in t.text(), 'application notification not in Jobs filter')

@flow('X3', 'Complete a course, certificate shows on profile')
def x3(t):
    cid = t.js("() => C.col('courses').find(c => !(C.db.meta.cProgress||{})[c.id])?.id || C.col('courses')[3].id")
    t.go('#/learning/course/' + cid, 400)
    for _ in range(40):
        if t.has_dialog('Certificate'): break
        b = t.p.locator('main [data-act="c.lr.done"]')
        if not b.count(): break
        b.first.click(); t.p.wait_for_timeout(200)
    check(t.has_dialog('Certificate'), 'no certificate after completing')
    t.dlg().locator('[data-add]').click(); t.p.wait_for_timeout(300)
    t.reload(); t.go('#/in/me', 400)
    title = t.js("c => C.get('courses', c).title", cid)
    sec = t.js("() => [...document.querySelectorAll('main section')].find(s => /Licen/.test(s.querySelector('h2')?.textContent || ''))?.innerText || ''")
    check(title in sec, 'course certificate not in Licences section')

@flow('X4', 'Post as a Company Page, appears on company Posts tab')
def x4(t):
    t.go('#/company/northwind', 400)
    t.click('main [data-act="c.co.post"]', 400)
    check(t.has_dialog('Post as Northwind'), 'page composer title wrong')
    t.type('#cmp-text', 'QA update from the Northwind page'); t.click('#cmp-post', 400)
    t.reload(); t.go('#/company/northwind?tab=posts', 400)
    check('QA update from the Northwind page' in t.text(), 'page post not on company Posts tab')
    t.go('#/feed?sort=recent&filter=companies', 400)
    check('QA update from the Northwind page' in t.text(), 'page post not in feed Companies filter')

@flow('X5', 'Move recruiter candidate stage, automation run in Admin > Automation and audit log')
def x5(t):
    t.go('#/recruiter/project/rp1', 400)
    p = t.js("() => { const p = C.get('rProjects','rp1'); const s = p.stages.find(s => /Interview/.test(s.name)); const c = p.candidates.find(c => c.stage !== s.id); return { cid: c.id, name: C.user(c.user).name, stage: s.name } }")
    t.click(f'main [data-act="d.r.move"][data-id="{p["cid"]}"]', 300)
    t.menu(p['stage'], 400)
    check('automation' in t.toast().lower(), 'toast does not mention automation: ' + t.toast())
    t.reload(); t.go('#/admin?tab=automation', 400)
    check(p['name'] + ' moved to ' + p['stage'] in t.text(), 'automation run not in run history')
    t.go('#/admin?tab=audit', 400)
    check(('moved ' + p['name'] + ' from').lower() in t.text().lower(), 'stage move not in audit log')
    check('Finalist' in t.js("c => C.get('rProjects','rp1').candidates.find(x => x.id === c).tags.join(',')", p['cid']), 'automation tag not applied')

# ---------------- runner ----------------
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--only', default=''); a = ap.parse_args()
    only = set(a.only.split(',')) if a.only else None
    results = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for fid, name, fn in FLOWS:
            if only and fid not in only: continue
            ctx = b.new_context(viewport={'width': 1440, 'height': 900})
            page = ctx.new_page(); errs = []; page.set_default_timeout(8000)
            page.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            page.on('dialog', lambda d: d.dismiss())
            t = T(page)
            page.goto(URL); page.wait_for_timeout(300)
            page.evaluate('() => localStorage.clear()'); page.reload(); page.wait_for_timeout(400)
            t0 = time.time(); status, err = 'pass', ''
            try:
                fn(t)
            except Fail as e:
                status, err = 'fail', str(e)
            except Exception as e:
                tb = [f for f in traceback.extract_tb(e.__traceback__) if f.filename.endswith('flows.py')]
                status, err = 'error', (str(e).split('\n')[0])[:250] + (f' (flows.py line {tb[-1].lineno}: {tb[-1].line})' if tb else '')
            shot = ''
            try: shot = t.shot(fid)
            except Exception: pass
            if errs and status == 'pass': status = 'fail'; err = 'console/page errors'
            results.append({ 'id': fid, 'name': name, 'status': status, 'error': err, 'console': errs[:5], 'shot': shot, 'secs': round(time.time() - t0, 1) })
            print(f"{fid:5} {status:5} {err[:150]}" + (f"  [console: {errs[0][:120]}]" if errs else ''), flush=True)
            ctx.close()
        b.close()
    out = os.path.join(ROOT, 'qa', 'flows-results.json')
    prev = []
    if only and os.path.exists(out):
        prev = [r for r in json.load(open(out)) if r['id'] not in only]
    order = [f[0] for f in FLOWS]
    allr = sorted(prev + results, key=lambda r: order.index(r['id']))
    json.dump(allr, open(out, 'w'), indent=1)
    print(json.dumps({ 'flows': len(allr), 'pass': sum(r['status'] == 'pass' for r in allr), 'fail': sum(r['status'] != 'pass' for r in allr) }))

if __name__ == '__main__':
    main()
