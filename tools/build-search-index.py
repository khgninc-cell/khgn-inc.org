#!/usr/bin/env python3
"""KHGN, Inc. maintenance tool: rebuild search-index.json (stories and obituaries), the
story counts on /town-crier.html, and sitemap.xml, from the site's files. Run from the site's top folder:
    python3 tools/build-search-index.py
County facts and photograph records already in the index are kept as they are."""
import json, os, re, datetime

MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"]
FIELDS = re.compile(r'^(Title|Place|Source|LinkLabel|Link|Category|Date|Feud|Event|Credit):\s*(.*)$', re.I)

def parse_news(text):
    arts, cur = [], None
    for raw in text.splitlines():
        line = raw.strip()
        if line.startswith('#'): continue
        if re.match(r'^town crier style:\s*whole paper\s*$', line, re.I) and (not cur or (not cur['title'] and not cur['paras'])): continue
        if re.match(r'^-{3,}$', line):
            if cur: arts.append(cur)
            cur = None; continue
        if not line: continue
        if not cur: cur = {k: '' for k in ['title','place','source','link','linklabel','category','date','feud','event','credit']}; cur['paras'] = []
        m = FIELDS.match(line)
        if m and not cur['paras']: cur[m.group(1).lower()] = m.group(2); continue
        cur['paras'].append(line)
    if cur: arts.append(cur)
    return [a for a in arts if a['title'] and a['paras']]

def parse_obits(text):
    out = []
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith('#'): continue
        p = [s.strip() for s in line.split('|')]
        if p[0]: out.append({'name': p[0], 'date': (p+['']*5)[1], 'source': (p+['']*5)[2], 'text': (p+['']*5)[3]})
    return out

def paper_of(src): return re.split(r'[(,]', src or '')[0].strip()
def norm_paper(n): return re.sub(r'[^a-z0-9]+', ' ', re.sub(r'^the\s+', '', (n or '').lower())).strip()
def date_of(dline, src):
    if re.match(r'^\d{4}-\d{2}-\d{2}$', (dline or '').strip()): return dline.strip()
    m = re.search(r'(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s*(\d{4})', src or '', re.I)
    if not m: return ''
    return '%s-%02d-%02d' % (m.group(3), MONTHS.index(m.group(1).lower()) + 1, int(m.group(2)))
def issue_key(paper, iso): return iso + '-' + re.sub(r'^-+|-+$', '', re.sub(r'[^a-z0-9]+', '-', paper.lower()))

def county_name(slug, old):
    for r in old:
        if r.get('s') == slug: return r['c']
    return 'Kentucky' if slug == 'kentucky' else slug.title() + ' County'

def read(p): return open(p, encoding='utf-8').read() if os.path.exists(p) else ''

def git_date(paths):
    import subprocess
    best = ''
    for p in paths:
        if not os.path.exists(p): continue
        d = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', p], capture_output=True, text=True).stdout.strip()
        if not d: d = datetime.date.today().isoformat()
        best = max(best, d)
    return best or datetime.date.today().isoformat()

def build_sitemap():
    SITE = 'https://khgn-inc.org'
    skip = {'404.html', 'training.html'}
    urls = [(SITE + '/', git_date(['index.html']))]
    for f in sorted(os.listdir('.')):
        if not f.endswith('.html') or f == 'index.html' or f in skip: continue
        head = open(f, encoding='utf-8', errors='ignore').read(4000).lower()
        if re.search(r'name="robots"\s+content="[^"]*noindex', head): continue
        urls.append((SITE + '/' + f, git_date([f])))
    for slug in sorted(os.listdir('counties')):
        d = os.path.join('counties', slug)
        if not os.path.isfile(os.path.join(d, 'index.html')): continue
        urls.append((SITE + '/counties/%s/' % slug, git_date([os.path.join(d, 'index.html')])))
        tc = os.path.join(d, 'town-crier.html')
        if os.path.exists(tc):
            urls.append((SITE + '/counties/%s/town-crier.html' % slug, git_date([tc] + [os.path.join(d, n) for n in ('news.txt', 'other-news.txt', 'obituaries.txt')])))
        cm = os.path.join(d, 'community.html')
        if os.path.exists(cm): urls.append((SITE + '/counties/%s/community.html' % slug, git_date([cm])))
    with open('sitemap.xml', 'w', encoding='utf-8') as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        for u, d in urls: f.write('  <url><loc>%s</loc><lastmod>%s</lastmod></url>\n' % (u, d))
        f.write('</urlset>\n')
    return len(urls)

def main():
    idx = json.load(open('search-index.json', encoding='utf-8'))
    old = idx['records']
    keep = [r for r in old if r['t'] not in ('news', 'obit')]
    recs, counts = [], {}
    for slug in sorted(os.listdir('counties')):
        d = os.path.join('counties', slug)
        if not os.path.isdir(d): continue
        c = county_name(slug, old)
        base = '/counties/%s/town-crier.html' % slug
        home = parse_news(read(os.path.join(d, 'news.txt')))
        other = parse_news(read(os.path.join(d, 'other-news.txt')))
        obits = parse_obits(read(os.path.join(d, 'obituaries.txt')))
        homepapers = {norm_paper(paper_of(a['source'])) for a in home if paper_of(a['source'])}
        for a, is_other in [(a, False) for a in home] + [(a, True) for a in other]:
            iso = date_of(a['date'], a['source'])
            key = 'other-newspapers' if is_other else (issue_key(paper_of(a['source']), iso) if paper_of(a['source']) and iso else '')
            r = {'c': c, 's': slug, 't': 'news', 'k': a['category'] or 'Other'}
            if iso: r['d'] = iso; r['y'] = int(iso[:4])
            r['ti'] = a['title']
            if a['source']: r['src'] = a['source']
            if a['place']: r['pl'] = a['place']
            r['u'] = base + ('#issue=' + key if key else '')
            if a['link']: r['l'] = a['link']
            r['x'] = '\n'.join(a['paras'])
            recs.append(r)
        for o in obits:
            op = paper_of(o['source']); iso = date_of('', o['source'])
            key = issue_key(op, iso) if op and iso and norm_paper(op) in homepapers else ('other-newspapers' if op else '')
            r = {'c': c, 's': slug, 't': 'obit', 'k': 'Obituaries and Deaths'}
            if iso: r['d'] = iso; r['y'] = int(iso[:4])
            r['ti'] = 'Obituary: ' + o['name']
            if o['source']: r['src'] = o['source']
            r['u'] = base + ('#issue=' + key if key else '')
            r['x'] = (o['date'] + '. ' if o['date'] else '') + o['text']
            recs.append(r)
        n = len(home) + len(other) + len(obits)
        if n: counts[slug] = (c, n)
    idx['records'] = recs + keep
    idx['built'] = datetime.date.today().isoformat()
    with open('search-index.json', 'w', encoding='utf-8') as f:
        f.write('{"built":' + json.dumps(idx['built']) + ',"records":[\n')
        f.write(',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in idx['records']))
        f.write('\n]}\n')

    # story counts on the Town Crier front page
    p = 'town-crier.html'; s = open(p, encoding='utf-8').read()
    def plural(n): return '%d %s' % (n, 'story' if n == 1 else 'stories')
    lines = ['<a class="ed" href="/counties/%s/town-crier.html"><span class="en">%s Edition</span><span class="ec">%s</span></a>' % (sl, cn, plural(n))
             for sl, (cn, n) in sorted(counties for counties in counts.items() if counties[0] != 'kentucky')]
    s = re.sub(r'(?:<a class="ed" href="/counties/[^"]+/town-crier\.html">.*?</a>\n?)+', '\n'.join(lines) + '\n', s, count=1)
    if 'kentucky' in counts:
        s = re.sub(r'Read the Statewide Edition \(\d+ stor(?:y|ies)\)', 'Read the Statewide Edition (%s)' % plural(counts['kentucky'][1]), s)
    open(p, 'w', encoding='utf-8').write(s)
    print('stories and obituaries:', len(recs), '| kept facts and photos:', len(keep), '| editions with stories:', len([k for k in counts if k != 'kentucky']))
    print('sitemap pages:', build_sitemap())
    # which .txt files each county folder has, so pages skip files that are not there
    files = {}
    for d in sorted(os.listdir('counties')):
        if os.path.isdir(os.path.join('counties', d)):
            files[d] = sorted(f for f in os.listdir(os.path.join('counties', d)) if f.endswith('.txt'))
    with open('story-files.json', 'w', encoding='utf-8') as f:
        f.write('{"counties":{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v) for k, v in files.items()) + '\n}}\n')
    print('story-files.json counties:', len(files))
    for sl, (cn, n) in sorted(counts.items()): print('  ', cn, n)

if __name__ == '__main__': main()
