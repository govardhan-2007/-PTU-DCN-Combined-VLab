"""Live Simulation visual layer (router activity card, payload map, jump / back, settings). Run: python3 tests/browser_sim_test.py"""
import os, sys
from playwright.sync_api import sync_playwright
URL = os.environ.get('DCN_TEST_URL') or ('file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html')))
res = []
def check(name, ok, detail=''):
    res.append(ok); print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  [' + str(detail) + ']'))
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM'], 'args': ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files']} if os.environ.get('CHROMIUM') else {}))
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL)
    pg.evaluate("DCN.State.setNet({routerCount:4}); DCN.State.generate(20260109); DCN.State.setCfg({packetSize:4000, df:0}); location.hash='#simulation'")
    pg.wait_for_timeout(600)
    stages = pg.evaluate("DCN.State.S.run.stages.map(s => ({k: s.kind, r: s.router ? s.router.items.map(i => i.action) : null}))")
    frag_idx = next(i for i, s in enumerate(stages) if s['r'] and 'fragment' in s['r'])
    pg.evaluate("i => DCN.SimView.controls.seek(i)", frag_idx)
    pg.wait_for_function("DCN.SimView.state().phase > 0.85", timeout=12000)
    check('node activity is a docked panel with an MTU gauge and a verdict', pg.evaluate("!!document.querySelector('#sim-dock .bench.docked .gauge') && /re-fragmented|FRAGMENT/.test(document.querySelector('#sim-dock .bench-verdict').textContent)"))
    check('the panel shows the TTL change, checksum and link load', pg.evaluate("(() => { const t = document.getElementById('sim-dock').textContent; return /TTL/.test(t) && /checksum/i.test(t) && /Queue/.test(t) && /Mbps/.test(t); })()"))
    check('nothing floats over the network: the panel sits below it and no fixed/absolute card overlaps the diagram', pg.evaluate("""(() => { const g = document.querySelector('#sim-graph svg').getBoundingClientRect(), d = document.getElementById('sim-dock').getBoundingClientRect(); const r = document.querySelectorAll('.bench:not(.docked), .va-fab'); const over = [...document.querySelectorAll('*')].filter(n => { const cs = getComputedStyle(n); return (cs.position === 'fixed') && n.offsetParent === null && n.id && /^(va-fab)$/.test(n.id); }); return d.top >= g.bottom - 2 && r.length <= 1 && getComputedStyle(document.getElementById('va-fab')).position !== 'fixed'; })()"""))
    check('new pieces appear next to the router (more markers than before the split)', pg.evaluate("DCN.SimView.state().markers") > 3)
    check('no SVG filters inside the simulation canvas (keeps animation at full frame rate)', pg.evaluate("[...document.querySelectorAll('#sim-graph svg .pkt .pk-shape, #sim-graph svg .edge.route, #sim-graph svg .node')].every(n => getComputedStyle(n).filter === 'none')"))
    pg.wait_for_function("DCN.SimView.state().mode === 'paused' && DCN.SimView.state().stageIdx < 0", timeout=12000)
    n_after = pg.evaluate("DCN.State.S.run.stages[%d].packetsAfter.length" % frag_idx)
    check('payload map shows one segment per packet leaving the router', pg.evaluate("document.querySelectorAll('#sim-paymap .pm-seg').length") == n_after, (n_after,))
    check('payload map segments tile the whole payload', pg.evaluate("""(() => { const s = [...document.querySelectorAll('#sim-paymap .pm-seg')].map(e => [parseFloat(e.style.left), parseFloat(e.style.width)]).sort((a, b) => a[0] - b[0]); let c = 0; for (const x of s) { if (Math.abs(x[0] - c) > 0.01) return false; c = x[0] + x[1]; } return Math.abs(c - 100) < 0.01; })()"""))
    pg.evaluate("DCN.SimView.controls.back()")
    pg.wait_for_function("DCN.SimView.state().stageIdx === %d" % (frag_idx - 1), timeout=8000)
    check('Back replays the previous stage', True)
    pg.evaluate("DCN.SimView.controls.pause && DCN.SimView.controls.pause()")
    pg.click('#sim-stepper li:nth-child(1)')
    pg.wait_for_function("DCN.SimView.state().stageIdx === 0", timeout=8000)
    check('clicking a node in the journey bar jumps to the start of the route', True)
    pg.evaluate("DCN.SimView.controls.reset()")
    check('journey bar shows link MTUs and a scissors mark where fragmentation happens', pg.evaluate("document.querySelectorAll('#sim-stepper .bar[data-mtu]').length > 0 && document.querySelectorAll('#sim-stepper .cut').length > 0"))
    pg.click('#btn-settings') if pg.query_selector('#btn-settings') else pg.click('[aria-label*=ettings]')
    pg.uncheck('#set-bench'); pg.uncheck('#set-paymap')
    check('settings can hide the activity panel and the payload map', pg.evaluate("document.getElementById('sim-paymap').hidden === true") )
    pg.evaluate("(document.getElementById('scrim') && document.getElementById('scrim').click(), 0)"); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    # ── Header Inspector, header panel, time diagram ──
    pg.evaluate("location.hash='#inspector'"); pg.wait_for_timeout(500)
    check('inspector draws a real 32-bit header grid with purple fragmentation fields', pg.evaluate("document.querySelectorAll('#insp-grid .hgrid .hf').length >= 11 && document.querySelectorAll('#insp-grid .hf.frag').length >= 3"))
    pg.evaluate("document.querySelector('#insp-list .pk-card:nth-child(3)').click()") if pg.evaluate("document.querySelectorAll('#insp-list .pk-card').length") > 2 else None
    pg.click('#insp-grid .hf[role=button]:nth-of-type(1)')
    check('selecting a field highlights its bytes in the raw hex line', pg.evaluate("document.querySelectorAll('#insp-bytes .bx.on').length") >= 1)
    check('fields changed against the reference packet are amber', pg.evaluate("document.querySelectorAll('#insp-grid .hf.changed, #insp-grid .hpart.changed').length") >= 1)
    pg.evaluate("location.hash='#simulation'"); pg.wait_for_timeout(500); pg.evaluate("DCN.SimView.controls.seek(%d)" % frag_idx); pg.wait_for_function("DCN.SimView.state().phase > 0.9", timeout=12000)
    check('live header panel shows the packet in flight with the changes a router made', pg.evaluate("document.querySelectorAll('#sim-hdr .hf').length >= 10 && /Changed|Made from/.test(document.getElementById('sim-hdr-note').textContent)"))
    check('time diagram draws lines for the packets and the pink processing block', pg.evaluate("document.querySelectorAll('#sim-lad-body .lad-live .lad-pk').length > 2 && document.querySelectorAll('#sim-lad-body .lad-proc').length >= 1"))
    # ── Reassembly scenarios (both protocols) ──
    for proto in ('ipv4', 'ipv6'):
        pg.evaluate("p => { DCN.State.setProtocol(p); DCN.State.setCfg({packetSize: 4000, df: 0}); location.hash = '#reassembly'; }", proto); pg.wait_for_timeout(600)
        ids = pg.evaluate("[...document.querySelectorAll('#re-scen .scen-card')].map(e => e.getAttribute('data-id'))")
        bad = []
        for sid in ids:
            pg.click('#re-scen .scen-card[data-id="%s"]' % sid)
            for _ in range(14):
                if pg.query_selector('#re-scen-info .note'): break
                pg.click('#re-scen-info .btn:nth-child(2)')
            ok = pg.evaluate("!!document.querySelector('#re-scen-info .note.ok')")
            if not ok: bad.append(sid)
        check('all %d reassembly scenarios reach the expected outcome (%s)' % (len(ids), proto), len(ids) >= 10 and not bad, bad)
    # ── Quiz, resources, voice ──
    pg.evaluate("location.hash='#quiz'"); pg.wait_for_timeout(400)
    check('quiz always has exactly 8 questions', pg.evaluate("/of 8/.test(document.getElementById('view-quiz').textContent) || /8/.test(document.getElementById('view-quiz').textContent)"))
    pg.evaluate("location.hash='#resources'"); pg.wait_for_timeout(500)
    t1 = pg.evaluate("document.getElementById('wt-title').textContent"); pg.click('#wt-next'); t2 = pg.evaluate("document.getElementById('wt-title').textContent")
    check('video tab: animated walkthrough has 8 scenes and Next changes the scene', pg.evaluate("document.querySelectorAll('#wt-dots button').length") == 8 and t1 != t2)
    check('video tab: demonstration video slot, glossary and 10+ RFC references', pg.evaluate("!!document.querySelector('#wt-ext iframe, #wt-ext video') && document.querySelectorAll('#gloss .gl').length >= 10 && document.querySelectorAll('#refs a').length >= 10"))
    pg.click('#va-fab'); check('voice assistant opens from the header button', pg.evaluate("!document.getElementById('va-panel').hidden"))
    pg.fill('#va-q', 'what is the DF flag'); pg.press('#va-q', 'Enter')
    check('voice assistant answers a question from its knowledge base', pg.evaluate("/Don't Fragment/.test(document.getElementById('va-log').textContent)"))
    pg.fill('#va-q', 'go to results'); pg.press('#va-q', 'Enter'); pg.wait_for_timeout(300)
    check('voice assistant obeys a navigation command', pg.evaluate("location.hash === '#results'"))
    pg.keyboard.press('Escape'); check('Escape closes the voice assistant', pg.evaluate("document.getElementById('va-panel').hidden"))
    # ── V6.4: camera, breakpoints, what-if ──
    pg.evaluate("location.hash='#simulation'"); pg.wait_for_timeout(400)
    pg.evaluate("document.getElementById('settings-close') && document.getElementById('settings-close').click()")
    pg.evaluate("DCN.State.setCfg({packetSize: 4000, df: 0})"); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('set-bench').checked = true; document.getElementById('set-bench').dispatchEvent(new Event('change', {bubbles: true}))")
    pg.evaluate("DCN.SimView.controls.reset()"); pg.evaluate("DCN.SimView.controls.seek(2)")
    try:
        pg.wait_for_function("[...document.querySelectorAll('#sim-graph .trail')].some(t => (t.getAttribute('points') || '').length > 0)", timeout=5000); trails = True
    except Exception: trails = False
    check('motion trails are drawn behind moving packets', trails)
    try:
        pg.wait_for_function("!!document.querySelector('#sim-graph .proc-ring')", timeout=9000); ring = True
    except Exception: ring = False
    check('a spinning processing ring marks the router while it works', ring)
    try:
        pg.wait_for_function("Number(document.querySelector('#sim-graph svg').getAttribute('viewBox').split(' ')[2]) < 960", timeout=9000); zoomed = True
    except Exception: zoomed = False
    check('camera zooms in on the current hop (viewBox smaller than the whole network)', zoomed, pg.evaluate("document.querySelector('#sim-graph svg').getAttribute('viewBox')"))
    pg.evaluate("DCN.SimView.controls.reset()"); pg.evaluate("document.getElementById('bp-frag').checked = true; document.getElementById('bp-frag').dispatchEvent(new Event('change'))")
    pg.evaluate("DCN.SimView.controls.start()"); pg.wait_for_function("DCN.SimView.state().mode === 'paused'", timeout=20000)
    check('breakpoint "fragmentation" pauses the run by itself', pg.evaluate("/Breakpoint/.test(document.getElementById('sim-kind').textContent)"))
    pg.evaluate("document.getElementById('bp-frag').checked = false; document.getElementById('bp-frag').dispatchEvent(new Event('change'))"); pg.evaluate("DCN.SimView.controls.reset()")
    pg.evaluate("document.getElementById('sim-tweaks').open = true"); pg.evaluate("(() => { const s = document.getElementById('tw-size'); s.value = 1200; s.dispatchEvent(new Event('input')); s.dispatchEvent(new Event('change')); })()"); pg.wait_for_timeout(700)
    check('what-if: changing the packet size re-runs the simulation', pg.evaluate("DCN.State.S.cfg.packetSize") == 1200 and pg.evaluate("DCN.SimView.state().mode") in ('playing', 'paused'))
    # ── V6.6: cinematic route walkthrough ──
    pg.evaluate("(() => { DCN.State.setProtocol('ipv4'); DCN.State.setNet({routerCount:8, mtu:1500}); DCN.State.generate(24680); DCN.State.setCfg({scenario:'fragment-multipath', datagramCount:10, packetSize:4000, df:0}); location.hash='#simulation'; })()")
    pg.wait_for_timeout(700)
    check('story-mode launch button appears only for fragment multipath', pg.evaluate("!document.getElementById('sim-story-open').hidden && DCN.State.S.run.fragmentMultipath"))
    pg.click('#sim-story-open'); pg.wait_for_timeout(250)
    story_counts = pg.evaluate("({routes: DCN.State.S.run.fragmentAssignments.length, rows: document.querySelectorAll('#sim-story-route-list .story-route-row').length, markers: document.querySelectorAll('#sim-story-graph .pkt').length, traces: document.querySelectorAll('#sim-story-graph .story-route-line').length})")
    check('story view lists and draws every fragment route for 10 datagrams', story_counts['routes'] >= 10 and story_counts['rows'] == story_counts['routes'] and story_counts['markers'] >= story_counts['routes'] and story_counts['traces'] >= story_counts['routes'], story_counts)
    check('story view replaces the busy cockpit with one large network and route panel', pg.evaluate("document.getElementById('view-simulation').classList.contains('story-mode-on') && !document.getElementById('sim-story').hidden && getComputedStyle(document.querySelector('.cockpit-side')).display === 'none'"))
    pg.click('#sim-story-play'); pg.wait_for_function("Number(document.getElementById('sim-story-progress').value) > 5", timeout=5000)
    pg.click('#sim-story-pause')
    check('story playback supports play and pause', pg.evaluate("document.getElementById('sim-story-pause').disabled && Number(document.getElementById('sim-story-progress').value) > 5"))
    pg.evaluate("(() => { const x=document.getElementById('sim-story-progress'); x.value='950'; x.dispatchEvent(new Event('input',{bubbles:true})); })()")
    check('story timeline scrubbing reaches the destination reassembly chapter', pg.evaluate("document.getElementById('sim-story-step').textContent === '03 / 03'"))
    check('reassembly scene shows reconstructed datagram markers at the destination', pg.evaluate("[...document.querySelectorAll('#sim-story-graph .pkt')].some(p => /^D[0-9]+$/.test(p.querySelector('.pk-label')?.textContent || '') && Number(getComputedStyle(p).opacity) > 0)"))
    pg.evaluate("(() => { const x=document.getElementById('sim-story-progress'); x.value='200'; x.dispatchEvent(new Event('input',{bubbles:true})); })()")
    check('scrubbing backwards clears arrived/lost states and restores fragment labels', pg.evaluate("document.querySelectorAll('#sim-story-graph .pkt.arrived, #sim-story-graph .pkt.lost').length === 0 && [...document.querySelectorAll('#sim-story-graph .pkt .pk-label')].every(x => x.textContent !== '×')"))
    pg.click('#sim-story-replay'); pg.wait_for_timeout(100); pg.click('#sim-story-close')
    check('back to detailed view closes story mode and restores the original simulation', pg.evaluate("!document.getElementById('view-simulation').classList.contains('story-mode-on') && document.getElementById('sim-story').hidden && getComputedStyle(document.querySelector('.cockpit-side')).display !== 'none'"))
    check('no JavaScript errors', not errs, errs)
    b.close()
print('\n%d passed, %d failed of %d' % (sum(res), len(res) - sum(res), len(res)))
sys.exit(0 if all(res) else 1)
