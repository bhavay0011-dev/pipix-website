#!/usr/bin/env python3
"""Build the Pipix site: src/*.html bodies + shared layout -> root *.html, sitemap.xml, robots.txt, llms.txt.

Run: python3 build.py   (no dependencies). Edit contacts and IDs in site.json, then rebuild.
"""
import html, json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / 'src'
CFG = json.loads((ROOT / 'site.json').read_text())
D = CFG['domain'].rstrip('/')
V = CFG['v']  # cache-buster: bump in site.json on every CSS/JS change

# ---------------------------------------------------------------- pages
# path -> output file; url is the clean URL. Order = sitemap/llms order.
PAGES = [
    dict(src='index', url='/', title='Pipix Media and Marketing | Social, branding and shoots, Pune',
         desc='Pipix is a media and marketing agency in Pune for social media management, branding and design, and video and photo shoots. Tell us about your brand.',
         llms='Home'),
    dict(src='services', url='/services', title='Services: social media, branding and shoots | Pipix',
         desc='Social media and content, branding and design, and video and photo shoots from Pipix, a media and marketing agency in Pune. Take one or combine them.',
         crumb='Services', llms='Services'),
    dict(src='social-media-content', url='/social-media-content', title='Social media management and content in Pune | Pipix',
         desc='Pipix plans, creates and posts content for your Instagram, Facebook and LinkedIn: content calendars, reels and on-brand posts, from Pune.',
         crumb='Social media + content', parent='services', service='Social media management and content', llms='Social media + content'),
    dict(src='branding-design', url='/branding-design', title='Branding and design: logos and brand identity | Pipix',
         desc='Logos, brand identity and creatives from Pipix in Pune, so your brand looks the same and easy to recognise on every screen, shelf and post.',
         crumb='Branding + design', parent='services', service='Branding and design', llms='Branding + design'),
    dict(src='video-photo-shoots', url='/video-photo-shoots', title='Video and photo shoots: products, reels, ad films | Pipix',
         desc='Product shoots, reels and short ad films planned, shot and edited by Pipix in Pune, cut for Instagram, ads and your website.',
         crumb='Video + photo shoots', parent='services', service='Video and photo shoots', llms='Video + photo shoots'),
    dict(src='work', url='/work', title='Work and case studies | Pipix Media and Marketing',
         desc='Case studies from Pipix, a Pune media and marketing agency, are on their way. Ask us for examples of social media, branding and shoot work like yours.',
         crumb='Work', llms='Work'),
    dict(src='about', url='/about', title='About Pipix, a media and marketing agency in Pune',
         desc='Pipix brings social media, branding and video and photo shoots under one roof in Pune, so brands look and sound like themselves everywhere.',
         crumb='About', llms='About'),
    dict(src='contact', url='/contact', title='Contact Pipix: tell us about your brand',
         desc='Send Pipix Media and Marketing an enquiry about social media, branding or a video or photo shoot. Based in Pune, Maharashtra.',
         crumb='Contact', llms='Contact'),
    dict(src='blog/index', url='/blog/', title='Blog: social media, branding and shoots | Pipix',
         desc='Practical guides from Pipix on planning social media content, building a brand identity and getting ready for a product or reel shoot.',
         crumb='Blog', llms='Blog'),
    dict(src='blog/plan-a-month-of-instagram-content', url='/blog/plan-a-month-of-instagram-content',
         title='How to plan a month of Instagram content | Pipix',
         desc='A simple way for small brands to plan a month of Instagram posts and reels: themes, formats, a calendar and how to review what worked.',
         crumb='Plan a month of Instagram content', parent='blog', post=True, llms='How to plan a month of Instagram content for a small brand'),
    dict(src='blog/brand-identity-basics', url='/blog/brand-identity-basics',
         title='What a brand identity includes, and what you need first | Pipix',
         desc='Logo, colours, type, voice and templates: what a brand identity is made of, and which parts a new or growing brand needs first.',
         crumb='Brand identity basics', parent='blog', post=True, llms='What a brand identity includes, and what you need first'),
    dict(src='blog/prepare-for-a-product-shoot', url='/blog/prepare-for-a-product-shoot',
         title='How to prepare for a product or reel shoot: checklist | Pipix',
         desc='A practical checklist for brands before a product photo or reel shoot: the brief, shot list, products, location, people and what happens after.',
         crumb='Prepare for a product shoot', parent='blog', post=True, llms='How to prepare for a product or reel shoot: a checklist'),
    dict(src='privacy', url='/privacy', title='Privacy notice | Pipix Media and Marketing',
         desc='How Pipix Media and Marketing handles the details you send through this website: enquiries, chat messages, analytics and your rights.',
         crumb='Privacy', llms='Privacy notice'),
    dict(src='404', url='/404', title='Page not found | Pipix', desc='This page went off-script. Head back to Pipix Media and Marketing.',
         noindex=True),
]
BY_SRC = {p['src']: p for p in PAGES}

SERVICES = [  # menu + footer + related cards
    ('social-media-content', 'Social media + content', 'Calendars, reels and posts for Instagram, Facebook and LinkedIn.', 'lime', 'feed'),
    ('branding-design', 'Branding + design', 'Logos, brand identity and creatives that match.', 'sky', 'brand'),
    ('video-photo-shoots', 'Video + photo shoots', 'Product shoots, reels and short ad films.', 'sun', 'camera'),
]

# ---------------------------------------------------------------- contacts (placeholders until site.json is filled)
def ph(label):
    return f'<span class="ph">[{label}]</span>'

EMAIL = CFG.get('email', '')
WA = re.sub(r'\D', '', CFG.get('whatsapp', ''))
SOCIAL = [(k, CFG.get(k, '')) for k in ('instagram', 'linkedin', 'facebook', 'youtube')]
SOCIAL_NAMES = {'instagram': 'Instagram', 'linkedin': 'LinkedIn', 'facebook': 'Facebook', 'youtube': 'YouTube'}

def email_link(cls=''):
    return f'<a class="{cls}" href="mailto:{EMAIL}">{EMAIL}</a>' if EMAIL else ph('email address')

def wa_link(cls='', text=None):
    if not WA:
        return ph('WhatsApp number')
    show = CFG.get('whatsapp_display') or ('+' + WA)
    return f'<a class="{cls}" href="https://wa.me/{WA}" target="_blank" rel="noopener">{text or show}</a>'

def social_links():
    got = [(k, u) for k, u in SOCIAL if u]
    if not got:
        return f'<li>{ph("Instagram link")}</li><li>{ph("LinkedIn link")}</li>'
    return ''.join(f'<li><a href="{u}" target="_blank" rel="noopener">{SOCIAL_NAMES[k]}</a></li>' for k, u in got)

# ---------------------------------------------------------------- shared pieces
def icon(name, cls='ico'):
    return f'<svg class="{cls}" aria-hidden="true"><use href="/assets/icons.svg?v={V}#{name}"/></svg>'

WORDMARK = '<span class="mark" aria-hidden="true"><span>pipix</span><span>pipix</span><span>pipix</span><span>pipix</span></span>'

def header():
    tiles = ''.join(
        f'<li><a class="m-tile t-{c}" href="/{s}">{icon(i)}<span><b>{n}</b><small>{d}</small></span></a></li>'
        for s, n, d, c, i in SERVICES)
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="hdr" id="hdr">
  <a class="logo" href="/" aria-label="Pipix Media and Marketing, home">{WORDMARK}</a>
  <nav class="hdr-r" aria-label="Main">
    <a class="btn btn-ink btn-sm hdr-cta" href="/contact#enquiry">Start a project</a>
    <button class="still-btn" type="button" aria-pressed="false" aria-label="Pause animations"><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.8l-10-6.5A1 1 0 0 0 8 5.5z"/></svg></button>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span class="menu-lines" aria-hidden="true"><i></i><i></i></span><span class="menu-txt">Menu</span></button>
  </nav>
</header>
<div class="menu" id="menu" aria-label="Site menu" hidden>
  <div class="menu-in">
    <div class="menu-svc">
      <p class="menu-h">Services</p>
      <ul class="m-tiles">{tiles}
        <li><a class="m-tile t-all" href="/services">{icon('grid')}<span><b>All services</b><small>See how the three fit together.</small></span></a></li>
      </ul>
    </div>
    <div class="menu-main">
      <p class="menu-h">Pipix</p>
      <ul class="m-links">
        <li><a href="/">Home</a></li><li><a href="/work">Work</a></li><li><a href="/about">About</a></li>
        <li><a href="/blog/">Blog</a></li><li><a href="/contact">Contact</a></li>
      </ul>
      <a class="btn btn-ink" href="/contact#enquiry">Tell us about your brand {icon('arrow', 'ico ico-sm')}</a>
    </div>
  </div>
</div>'''

def footer(home=False):
    svc = ''.join(f'<li><a href="/{s}">{n}</a></li>' for s, n, *_ in SERVICES)
    return f'''<footer class="ftr">
  <div class="wrap">
    <div class="ftr-top">
      <a class="ftr-mark" href="/" aria-label="Pipix Media and Marketing, home">{WORDMARK}</a>{('<div class="tv-dock" data-tv="home" aria-hidden="true"></div>' if home else '')}
      <p class="ftr-line">Social media, branding and shoots from a media and marketing agency in Pune.</p>
    </div>
    <div class="ftr-cols">
      <div><p class="ftr-h">Services</p><ul>{svc}<li><a href="/services">All services</a></li></ul></div>
      <div><p class="ftr-h">Pipix</p><ul><li><a href="/about">About</a></li><li><a href="/work">Work</a></li><li><a href="/blog/">Blog</a></li><li><a href="/contact">Contact</a></li><li><a href="/privacy">Privacy</a></li></ul></div>
      <div><p class="ftr-h">Say hello</p><ul><li>{email_link()}</li><li>{wa_link(text='WhatsApp')}</li>{social_links()}</ul>{('<div class="tv-dock tv-end" data-tv="home" aria-hidden="true"></div>' if home else '')}</div>
      <div><p class="ftr-h">Find us</p><ul><li>Pune, Maharashtra, India</li></ul></div>
    </div>
    <p class="ftr-legal">© <span data-year>2026</span> Pipix Media and Marketing. All rights reserved.</p>
  </div>
</footer>
{'<a class="wa-float corner" href="https://wa.me/' + WA + '" target="_blank" rel="noopener" aria-label="Chat with Pipix on WhatsApp">' + icon('whatsapp') + '</a>' if WA else ''}'''

def crumbs(p):
    if p['url'] == '/' or p.get('noindex'):
        return []
    trail = [('Home', '/')]
    if p.get('parent'):
        par = BY_SRC['blog/index' if p['parent'] == 'blog' else p['parent']]
        trail.append((par['crumb'], par['url']))
    trail.append((p['crumb'], p['url']))
    return trail

def faqs(body):
    out = []
    for q, a in re.findall(r'<details class="faq-item"[^>]*>\s*<summary>(.*?)</summary>(.*?)</details>', body, re.S):
        clean = lambda s: html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', s))).strip()
        out.append({'@type': 'Question', 'name': clean(q), 'acceptedAnswer': {'@type': 'Answer', 'text': clean(a)}})
    return out

def nice(d):
    from datetime import date
    return date.fromisoformat(d).strftime('%-d %B %Y')


def git_dates(path):
    """First and last commit dates of a source file (never invented). Falls back to today for new files."""
    def run(args):
        r = subprocess.run(['git', 'log', '--format=%cs', *args, '--', str(path)], cwd=ROOT, capture_output=True, text=True)
        lines = r.stdout.split()
        return lines
    added = run(['--diff-filter=A', '--follow'])
    last = run(['-1'])
    from datetime import date
    today = date.today().isoformat()
    return (added[-1] if added else today), (last[0] if last else today)

ORG = {
    '@type': 'ProfessionalService', '@id': D + '/#org', 'name': CFG['name'], 'alternateName': 'Pipix',
    'url': D + '/', 'logo': D + '/assets/logo.png', 'image': D + '/og-image.jpg',
    'description': 'Pipix is a media and marketing agency in Pune for social media management and content, branding and design, and video and photo shoots.',
    'address': {'@type': 'PostalAddress', 'addressLocality': 'Pune', 'addressRegion': 'Maharashtra', 'addressCountry': 'IN'},
    'areaServed': [{'@type': 'City', 'name': 'Pune'}, {'@type': 'Country', 'name': 'India'}],
    'knowsAbout': ['Social media management', 'Instagram marketing', 'Content calendars', 'Reels', 'Logo design',
                   'Brand identity', 'Creative design', 'Product photography', 'Video production', 'Ad films'],
}
if EMAIL:
    ORG['email'] = EMAIL
    ORG['contactPoint'] = {'@type': 'ContactPoint', 'contactType': 'customer enquiries', 'email': EMAIL, 'areaServed': 'IN', 'availableLanguage': ['en']}
if any(u for _, u in SOCIAL):
    ORG['sameAs'] = [u for _, u in SOCIAL if u]

def schema(p, body):
    url = D + p['url']
    g = [ORG, {'@type': 'WebSite', '@id': D + '/#site', 'url': D + '/', 'name': CFG['name'], 'publisher': {'@id': D + '/#org'}, 'inLanguage': 'en-IN'}]
    page = {'@type': 'WebPage', '@id': url + '#page', 'url': url, 'name': p['title'], 'description': p['desc'],
            'isPartOf': {'@id': D + '/#site'}, 'about': {'@id': D + '/#org'}, 'inLanguage': 'en-IN'}
    g.append(page)
    tr = crumbs(p)
    if tr:
        g.append({'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': D + u} for i, (n, u) in enumerate(tr)]})
    if p.get('service'):
        g.append({'@type': 'Service', 'name': p['service'], 'serviceType': p['service'], 'description': p['desc'],
                  'provider': {'@id': D + '/#org'}, 'areaServed': ORG['areaServed'], 'url': url})
    if p.get('post'):
        pub, mod = git_dates(SRC / (p['src'] + '.html'))
        g.append({'@type': 'BlogPosting', 'headline': p['llms'], 'description': p['desc'], 'url': url,
                  'mainEntityOfPage': {'@id': url + '#page'}, 'datePublished': pub, 'dateModified': mod,
                  'author': {'@id': D + '/#org'}, 'publisher': {'@id': D + '/#org'}, 'image': D + '/og-image.jpg', 'inLanguage': 'en-IN'})
    f = faqs(body)
    if f:
        g.append({'@type': 'FAQPage', 'mainEntity': f})
    return json.dumps({'@context': 'https://schema.org', '@graph': g}, ensure_ascii=False, separators=(',', ':'))

def breadcrumb_html(p):
    tr = crumbs(p)
    if len(tr) < 2:
        return ''
    items = ''.join(f'<li><a href="{u}">{n}</a></li>' for n, u in tr[:-1]) + f'<li aria-current="page">{tr[-1][0]}</li>'
    return f'<nav class="crumbs wrap" aria-label="Breadcrumb"><ol>{items}</ol></nav>'

def render(p):
    TV = ("if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('tv');" if p['src'] == 'index' else '')  # the travelling phone lives on the home page only
    body = (SRC / (p['src'] + '.html')).read_text()
    # tiny template tags used inside src bodies
    body = body.replace('{{email}}', email_link()).replace('{{whatsapp}}', wa_link()).replace('{{socials}}', social_links())
    body = body.replace('{{crumbs}}', breadcrumb_html(p))
    body = re.sub(r'\{\{icon:([a-z-]+)\}\}', lambda m: icon(m.group(1)), body)
    body = re.sub(r'\{\{art:([a-z-]+)\}\}', lambda m: (ROOT / 'src/art' / (m.group(1) + '.svg')).read_text().strip(), body)
    # deco: same art, hidden from screen readers (used inside links, where the link text already says it)
    body = re.sub(r'\{\{deco:([a-z-]+)\}\}', lambda m: re.sub(r'role="img" aria-label="[^"]*"', 'aria-hidden="true"',
                  (ROOT / 'src/art' / (m.group(1) + '.svg')).read_text().strip(), count=1), body)
    body = body.replace('{{email_raw}}', EMAIL)
    body = body.replace('{{form_endpoint}}', CFG.get('form_endpoint', ''))
    if p['src'] == 'blog/index':
        cards = ''
        for q in PAGES:
            if q.get('post'):
                pub, _ = git_dates(SRC / (q['src'] + '.html'))
                cards += f'<li><a class="card post-card" href="{q["url"]}"><time datetime="{pub}">{nice(pub)}</time><h2 class="h3">{q["llms"]}</h2><p>{q["desc"]}</p><span class="more">Read the guide {icon("arrow", "ico ico-sm")}</span></a></li>'
        body = body.replace('{{posts}}', cards)
    if p.get('post'):
        pub, mod = git_dates(SRC / (p['src'] + '.html'))
        body = body.replace('{{date}}', f'<time datetime="{pub}">{nice(pub)}</time>' + (f' · updated <time datetime="{mod}">{nice(mod)}</time>' if mod != pub else ''))
    url = D + p['url']
    robots = 'noindex, follow' if p.get('noindex') else 'index, follow, max-image-preview:large'
    chat = (f'<script src="/assets/chat.js?v={V}" defer data-email="{EMAIL}" data-wa="{WA}" data-form="{CFG.get("form_endpoint", "")}" '
            f'data-ai="{CFG.get("chat_ai_url", "")}" data-kb="/assets/chat-kb.js?v={V}"></script>') if CFG.get('chat', True) else ''
    return f'''<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{p['title']}</title>
<meta name="description" content="{html.escape(p['desc'])}">
<link rel="canonical" href="{url}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#EC612C">
<meta property="og:type" content="{'article' if p.get('post') else 'website'}">
<meta property="og:site_name" content="{CFG['name']}">
<meta property="og:title" content="{html.escape(p['title'])}">
<meta property="og:description" content="{html.escape(p['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{D}/og-image.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{html.escape(p['title'])}">
<meta name="twitter:description" content="{html.escape(p['desc'])}">
<meta name="twitter:image" content="{D}/og-image.jpg">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/favicon.png" type="image/png" sizes="64x64">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/bagel-fat-one-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/bricolage-grotesque-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css?v={V}">
<script>document.documentElement.classList.add('js');{TV}try{{if(localStorage.pxStill)document.documentElement.classList.add('still')}}catch(e){{}}try{{var nv=performance.getEntriesByType('navigation')[0],rl=nv&&nv.type==='reload';if(rl){{history.scrollRestoration='manual';scrollTo(0,0);addEventListener('load',function(){{scrollTo(0,0)}})}}if((rl||!sessionStorage.pxi)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('intro');sessionStorage.pxi=1}}catch(e){{}}setTimeout(function(){{if(!window.__pipix)document.documentElement.classList.remove('js','tv')}},3000)</script>
<script type="application/ld+json">{schema(p, body)}</script>
<script src="/assets/tracking.js?v={V}" defer></script>
<script src="/assets/site.js?v={V}" defer></script>
{chat}
</head>
<body data-page="{p['src']}"{(' data-service="' + p['crumb'] + '"') if p.get('service') else ''}>
{header()}
<main id="main">
{body}
</main>
{footer(p['src'] == 'index')}
</body>
</html>
'''

def md_lite(h):
    h = re.sub(r'\{\{[^}]+\}\}', '', h)
    h = re.sub(r'<a [^>]*href="([^"]+)"[^>]*>(.*?)</a>', lambda m: '[' + re.sub(r'<[^>]+>', '', m.group(2)) + '](' + m.group(1) + ')', h, flags=re.S)
    h = re.sub(r'</?(strong|b)>', '**', h)
    h = re.sub(r'<li>', '\n- ', h)
    h = re.sub(r'</p>\s*<p>', '\n', h)
    h = re.sub(r'<[^>]+>', '', h)
    return html.unescape(re.sub(r'[ \t]+', ' ', h)).strip()


def chat_kb():
    """assets/chat-kb.js: every FAQ on the site plus a few hand-written answers, all from confirmed copy."""
    entries, seen, start = [], set(), {}
    lead = 'lead:Tell us about your brand'
    for p in PAGES:
        if p.get('noindex'):
            continue
        body = (SRC / (p['src'] + '.html')).read_text()
        qs = []
        for q, a in re.findall(r'<details class="faq-item"[^>]*>\s*<summary>(.*?)</summary>(.*?)</details>', body, re.S):
            q = md_lite(q)
            qs.append(q)
            if q.lower() in seen:
                continue
            seen.add(q.lower())
            e = {'id': re.sub(r'[^a-z0-9]+', '-', q.lower()).strip('-')[:40], 'k': q, 'q': [q.lower().rstrip('?')], 'title': q, 'a': md_lite(a), 'svc': p['src']}
            if p['url'] != '/' and p['url'] not in e['a']:
                e['link'], e['lt'] = p['url'], 'Open ' + p['llms']
            entries.append(e)
        if qs:
            start[p['src']] = qs[:3] + [lead]
    reach = []
    if EMAIL: reach.append(f'email {EMAIL}')
    if WA: reach.append(f'WhatsApp [{CFG.get("whatsapp_display") or WA}](https://wa.me/{WA})')
    reach_t = ('You can ' + ' or '.join(reach) + ', or ' if reach else 'The quickest way is to ') + 'fill in the [enquiry form](/contact#enquiry). Tell us about your brand and what you need help with, and the team will get back to you.'
    posts = [p for p in PAGES if p.get('post')]
    entries += [
        {'id': 'contact', 'k': 'contact reach email whatsapp phone number call message talk team', 'q': ['how do i contact you', 'contact details', 'whatsapp number', 'email address'], 'title': 'Contact Pipix', 'a': reach_t, 'act': 'lead', 'chips': [lead]},
        {'id': 'work', 'k': 'work portfolio case studies examples clients past projects samples', 'q': ['can i see your work', 'do you have a portfolio', 'show me examples'], 'title': 'Pipix work',
         'a': 'Pipix is putting its first case studies together for this site. Want to see examples of work like yours before then? Ask in the [enquiry form](/contact#enquiry) and the team will send them over.', 'link': '/work', 'lt': 'Open Work', 'chips': [lead, 'What does Pipix do?']},
        {'id': 'blog', 'k': 'blog guides tips articles read learn', 'q': ['do you have a blog', 'any guides'], 'title': 'Pipix guides',
         'a': 'Pipix has three guides so far:\n' + '\n'.join(f'- [{p["llms"]}]({p["url"]})' for p in posts), 'link': '/blog/', 'lt': 'Open the blog'},
        {'id': 'hello', 'k': 'hi hello hey namaste good morning evening', 'q': ['hi', 'hello', 'hey'], 'title': '',
         'a': 'Hi, ask me about social media, branding, shoots or how a project with Pipix works.', 'chips': start.get('index', [])[:3]},
        {'id': 'human', 'k': 'human person real someone speak agent team member', 'q': ['talk to a human', 'can i speak to someone'], 'title': 'Talk to the team',
         'a': 'Of course. ' + reach_t, 'act': 'lead', 'chips': [lead]},
    ]
    kb = {
        'v': V,
        'stop': 'a an the is are am i me my we our us you your to of in on for and or it its this that what whats how do does did can could would should will be been with about at as by from have has any there their them they please tell know want need get some which who when where why ya hai kya ka ki ke mein ho se ko bhi aur also just really very so then than if but not no yes ok okay like into out up here more most other only own same too now help pls plz kindly',
        'syn': {'insta': 'instagram', 'ig': 'instagram', 'fb': 'facebook', 'smm': 'social media', 'post': 'posting', 'posts': 'posting',
                'price': 'cost', 'prices': 'cost', 'pricing': 'cost', 'fee': 'cost', 'fees': 'cost', 'charge': 'cost', 'charges': 'cost', 'rate': 'cost', 'rates': 'cost',
                'quote': 'cost', 'budget': 'cost', 'kitna': 'cost', 'package': 'cost', 'packages': 'cost', 'expensive': 'cost',
                'logo': 'logo brand', 'branding': 'brand identity', 'identity': 'brand identity', 'design': 'design', 'designer': 'design',
                'video': 'video shoot', 'videos': 'video shoot', 'videography': 'video shoot', 'photo': 'photo shoot', 'photos': 'photo shoot', 'photography': 'photo shoot', 'photoshoot': 'photo shoot',
                'reel': 'reels', 'located': 'based pune', 'location': 'based pune', 'office': 'based pune', 'address': 'based pune', 'city': 'based pune',
                'portfolio': 'work', 'clients': 'work', 'start': 'start project', 'begin': 'start project', 'hire': 'start project'},
        'entries': entries,
        'start': dict(start, default=['What does Pipix do?', 'How much does it cost to work with Pipix?', 'Can I see your work?', lead]),
        'fallback': "I'm not sure about that one, and I'd rather not guess. The Pipix team can answer it: tell us about your brand in the [enquiry form](/contact#enquiry).",
    }
    (ROOT / 'assets/chat-kb.js').write_text('/* Pipix chat knowledge base. Generated by build.py from the site\'s FAQs: edit the pages, then rebuild. */\nwindow.PIPIX_KB = ' + json.dumps(kb, ensure_ascii=False) + ';\n')


def main():
    for p in PAGES:
        out = ROOT / (p['src'] + '.html')
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render(p))
    live = [p for p in PAGES if not p.get('noindex')]
    sm = ''.join(f'  <url><loc>{D}{p["url"]}</loc></url>\n' for p in live)
    (ROOT / 'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{sm}</urlset>\n')
    (ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {D}/sitemap.xml\n')
    contact = []
    contact.append('- Email: ' + (EMAIL or '[to be added]'))
    contact.append('- WhatsApp: ' + (('https://wa.me/' + WA) if WA else '[to be added]'))
    contact.append(f'- Enquiry form: {D}/contact')
    lines = '\n'.join(f'- [{p["llms"]}]({D}{p["url"]}): {p["desc"]}' for p in live)
    (ROOT / 'llms.txt').write_text(f'''# Pipix Media and Marketing

> Pipix is a media and marketing agency based in Pune, Maharashtra, India. It runs social media and content (Instagram, Facebook and LinkedIn management, reels, content calendars), designs logos, brand identities and creatives, and plans and shoots product photos, reels and short ad films.

## Contact
{chr(10).join(contact)}
- Location: Pune, Maharashtra, India

## Pages
{lines}
''')
    if CFG.get('chat', True):
        chat_kb()
    print(f'built {len(PAGES)} pages, v={V}')

if __name__ == '__main__':
    main()
