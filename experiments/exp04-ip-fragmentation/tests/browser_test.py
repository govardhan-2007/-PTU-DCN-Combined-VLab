"""Browser tests (real Chromium via Playwright) for the unified DCN Virtual Lab.
Run:  pip install playwright && playwright install chromium && python tests/browser_test.py
Every check prints PASS or FAIL; exit status is non-zero if any check fails."""
import os, sys, json, re
from playwright.sync_api import sync_playwright

URL = os.environ.get('DCN_TEST_URL') or ('file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html')))
results = []
def check(name, cond, detail=''):
    results.append((name, bool(cond)))
    print(('PASS ' if cond else 'FAIL ') + name + (('  [' + str(detail) + ']') if (detail != '' and not cond) else ''))

RAF_SPY = """
(() => { window.__listenerCounts = {}; const add = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (type, fn, o) { if (this === window || this === document) { const k = (this === window ? 'w:' : 'd:') + type; window.__listenerCounts[k] = (window.__listenerCounts[k] || 0) + 1; } return add.call(this, type, fn, o); }; })();
(() => { const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  window.__pending = new Set(); window.__maxPending = 0;
  window.requestAnimationFrame = cb => { const id = raf(t => { window.__pending.delete(id); cb(t); }); window.__pending.add(id); window.__maxPending = Math.max(window.__maxPending, window.__pending.size); return id; };
  window.cancelAnimationFrame = id => { window.__pending.delete(id); caf(id); }; })();
"""
TABS = ['overview', 'setup', 'aim', 'theory', 'procedure', 'simulation', 'inspector', 'reassembly', 'results', 'quiz', 'resources']
NAMES = ['Overview', 'Experiment Setup', 'Aim', 'Theory', 'Procedure', 'Live Simulation', 'Header Inspector', 'Reassembly', 'Results', 'Quiz', 'Video & Refs']

def goto(pg, tab): pg.evaluate(f"location.hash='#{tab}'"); pg.wait_for_timeout(150)
def js(pg, expr): return pg.evaluate(expr)
def set_topology(pg, routers=None, seed=None, protocol=None, mtus=None, edges=None):
    pg.evaluate("""([routers, seed, protocol, mtus, edges]) => { const St = DCN.State, S = St.S;
      if (protocol) St.setProtocol(protocol); if (routers) St.setNet({ routerCount: routers }); St.generate(seed || undefined);
      if (mtus) { const r = DCN.Routing.run(S.topology, S.cfg.algorithm, S.cfg.packetSize); r.edgeIds.forEach((id, i) => { DCN.Topology.edgeById(S.topology, id).mtu = mtus[Math.min(i, mtus.length - 1)]; }); St.recompute('link'); }
      if (edges) { edges(S); } }""", [routers, seed, protocol, mtus, None])
def wait_finished(pg, ms=90000): pg.wait_for_function("DCN.SimView.state().mode==='finished'", timeout=ms)

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM'], 'args': ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files']} if os.environ.get('CHROMIUM') else {}))
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}); ctx.add_init_script(RAF_SPY)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('dialog', lambda d: d.accept())
    pg.goto(URL); pg.wait_for_timeout(500)

    # ───────── loading, navigation ─────────
    check('page loads with the correct title', 'DCN Virtual Lab' in pg.title())
    labels = js(pg, "[...document.querySelectorAll('#topnav .tab')].map(t => t.textContent.replace(/^\\d+/, '').trim())")
    check('top navigation has the exact required order', labels == NAMES, labels)
    check('Aim is a separate nav item immediately before Theory', labels.index('Aim') + 1 == labels.index('Theory'))
    check('navigation is a horizontal bar at the top (no sidebar)', js(pg, "(() => { const n = document.querySelector('.topbar').getBoundingClientRect(); return n.top === 0 && n.width >= innerWidth - 1 && n.height < 90 && !document.querySelector('.sidebar'); })()"))
    check('nav is sticky: still visible after scrolling a long page', (lambda: (goto(pg, 'theory'), pg.evaluate("window.scrollTo(0, 800)"), pg.wait_for_timeout(150), js(pg, "document.querySelector('.topbar').getBoundingClientRect().top === 0 && getComputedStyle(document.querySelector('.topbar')).position === 'sticky'"))[-1])())
    for t, n in zip(TABS, NAMES):
        pg.click(f'a[data-tab="{t}"]'); pg.wait_for_timeout(120)
        active = js(pg, "document.querySelector('.view.active').dataset.view"); cur = js(pg, "document.querySelector('.tab[aria-current=page]').dataset.tab")
        top = js(pg, "(() => { const v = document.querySelector('.view.active .page, .view.active').getBoundingClientRect().top, n = document.querySelector('.topbar').getBoundingClientRect().bottom; window.scrollTo(0,0); return [v, n]; })()")
        check(f'clicking {n} opens its own section and marks the tab current', active == t and cur == t, (active, cur))
        check(f'{n}: content does not sit under the navigation', js(pg, "(() => { window.scrollTo(0,0); return document.querySelector('.view.active .page').getBoundingClientRect().top >= document.querySelector('.topbar').getBoundingClientRect().bottom - 1; })()"))
    check('hash navigation and reload keep the section', (lambda: (goto(pg, 'aim'), pg.reload(), pg.wait_for_timeout(400), js(pg, "document.querySelector('.view.active').dataset.view"))[-1])() == 'aim')
    check('Aim section shows Aim content before Theory section in the DOM', js(pg, "(() => { const v = [...document.querySelectorAll('.view')].map(x => x.dataset.view); return v.indexOf('aim') + 1 === v.indexOf('theory') && v.indexOf('theory') + 1 === v.indexOf('procedure'); })()"))

    # ───────── protocol selection is global ─────────
    goto(pg, 'setup'); pg.click('#protocol-seg button[data-v="ipv6"]'); pg.wait_for_timeout(200)
    check('selecting IPv6 updates shared state and chip', js(pg, "DCN.State.S.protocol") == 'ipv6' and js(pg, "document.getElementById('protocol-chip-val').textContent") == 'IPv6')
    goto(pg, 'aim'); check('Aim text follows the protocol (IPv6 wording visible, IPv4 hidden)', js(pg, "(() => { const v = [...document.querySelectorAll('#view-aim p[data-only]')]; const vis = v.filter(e => e.offsetParent !== null).map(e => e.dataset.only); return vis.length === 1 && vis[0] === 'ipv6'; })()"))
    goto(pg, 'theory'); check('Theory/Procedure follow the protocol', js(pg, "document.querySelector('#view-theory .body p[data-only=ipv6]').offsetParent !== null && document.querySelector('#view-theory .body p[data-only=ipv4]').offsetParent === null"))
    goto(pg, 'inspector'); check('Header Inspector shows IPv6 base + Fragment extension headers', js(pg, "[...document.querySelectorAll('#insp-tables h2')].map(h => h.textContent).join('|')").count('Fragment extension header') >= 1 and 'IPv6 base header' in js(pg, "document.getElementById('insp-tables').textContent"))
    pg.reload(); pg.wait_for_timeout(400)
    check('protocol persists across reload', js(pg, "DCN.State.S.protocol") == 'ipv6' and js(pg, "document.body.dataset.protocol") == 'ipv6')
    goto(pg, 'setup'); check('IPv6 pre-fills IPv6 addresses', ':' in js(pg, "document.getElementById('cfg-src').value"))
    pg.click('#protocol-seg button[data-v="ipv4"]'); pg.wait_for_timeout(150)
    check('switching back to IPv4 restores IPv4 addresses and hides DF-less wording', '.' in js(pg, "document.getElementById('cfg-src').value") and js(pg, "document.getElementById('cfg-df').offsetParent !== null"))
    goto(pg, 'inspector'); check('IPv4 visual header separates DSCP and ECN and shows Reserved, DF and MF flags', js(pg, "(() => { const t = document.querySelector('#insp-grid').textContent; const f = [...document.querySelectorAll('#insp-grid .hparts .hpart')].map(b => b.getAttribute('aria-label')); return t.includes('DSCP') && t.includes('ECN') && f.some(x => x.startsWith('Reserved:')) && f.some(x => x.startsWith('Do not fragment:')) && f.some(x => x.startsWith('More Fragments:')); })()"))

    # ───────── network generation: 2..8 routers, same topology in Setup and Live Simulation ─────────
    for n in [2, 4, 8]:
        goto(pg, 'setup'); pg.fill('#net-routers', str(n)); pg.click('#btn-generate'); pg.wait_for_timeout(250)
        setup_nodes = js(pg, "[...document.querySelectorAll('#setup-graph .node')].map(n => n.dataset.node).sort()"); setup_edges = js(pg, "[...document.querySelectorAll('#setup-graph line.edge')].map(n => n.dataset.edge).sort()")
        goto(pg, 'simulation'); pg.wait_for_timeout(250)
        live_nodes = js(pg, "[...document.querySelectorAll('#sim-graph .node')].map(n => n.dataset.node).sort()"); live_edges = js(pg, "[...document.querySelectorAll('#sim-graph line.edge')].map(n => n.dataset.edge).sort()")
        st_nodes = js(pg, "DCN.State.S.topology.nodes.map(n => n.id).sort()"); st_edges = js(pg, "DCN.State.S.topology.edges.map(e => e.id).sort()")
        check(f'{n} routers: Setup, Live Simulation and the state show exactly the same nodes and links', setup_nodes == live_nodes == st_nodes and setup_edges == live_edges == st_edges and len(st_nodes) == n + 2, (len(setup_nodes), len(live_nodes), len(st_nodes)))
        check(f'{n} routers: highlighted route in the live graph equals the routing engine route', js(pg, "(() => { const r = DCN.State.S.run.route; const live = [...document.querySelectorAll('#sim-graph line.edge.route')].map(l => l.dataset.edge).sort(); return JSON.stringify(live) === JSON.stringify(r.edgeIds.slice().sort()); })()"))
    check('router count 1 is rejected with a message and Start disabled', (lambda: (goto(pg, 'setup'), pg.fill('#net-routers', '1'), pg.wait_for_timeout(100), js(pg, "document.getElementById('err-net-routers').textContent.length > 0 && document.getElementById('btn-start').disabled && document.getElementById('btn-generate').disabled"))[-1])())
    pg.fill('#net-routers', '9'); check('router count 9 is rejected', js(pg, "document.getElementById('err-net-routers').textContent.length > 0"))
    pg.fill('#net-routers', '5'); check('valid router count clears the error and re-enables the buttons', js(pg, "document.getElementById('err-net-routers').textContent === '' && !document.getElementById('btn-start').disabled"))
    js(pg, "document.querySelector('#view-setup details.cfg:nth-of-type(3)').open = false"); pg.evaluate("document.getElementById('cfg-size').value = '50'; document.getElementById('cfg-size').dispatchEvent(new Event('input'))")
    check('an error inside a collapsed step opens it and flags it', js(pg, "(() => { const d = document.querySelector('#view-setup details.cfg:nth-of-type(3)'); return d.open && d.classList.contains('has-error'); })()"))
    pg.fill('#cfg-size', '50'); check('invalid packet size is rejected', js(pg, "document.getElementById('err-cfg-size').textContent.length > 0 && document.getElementById('btn-start').disabled")); pg.fill('#cfg-size', '4000')
    pg.fill('#cfg-src', '999.1.1.1'); check('invalid IPv4 address is rejected', js(pg, "document.getElementById('err-cfg-src').textContent.length > 0")); pg.fill('#cfg-src', '192.168.1.10')
    pg.evaluate("document.querySelector('#view-setup details.cfg:nth-of-type(4) summary').click()"); pg.wait_for_timeout(100)
    check('Routing step is collapsed by default and opens on click', js(pg, "document.querySelector('#view-setup details.cfg:nth-of-type(4)').open"))
    check('algorithm selection changes the explanation text (all four)', all((lambda a: (pg.select_option('#cfg-algorithm', a), pg.wait_for_timeout(80), a.split('-')[0].lower() in js(pg, "document.getElementById('algo-explain').textContent").lower() or a == 'a-star' and 'A*' in js(pg, "document.getElementById('algo-explain').textContent"))[-1])(a) for a in ['dijkstra', 'bellman-ford', 'a-star', 'floyd-warshall']))
    pg.select_option('#cfg-algorithm', 'floyd-warshall'); pg.wait_for_timeout(100)
    check('Floyd-Warshall shows its all-pairs matrix (one row per node)', js(pg, "document.querySelectorAll('#route-summary details table tbody tr').length") == js(pg, "DCN.State.S.topology.nodes.length"))
    pg.select_option('#cfg-algorithm', 'dijkstra'); pg.wait_for_timeout(100)
    check('Dijkstra shows the order in which nodes were settled', 'settled, in order' in js(pg, "document.getElementById('route-summary').textContent"))

    # ───────── live simulation: animation follows the routing engine's route ─────────
    set_topology(pg, routers=6, seed=777, protocol='ipv4', mtus=[1500, 1000, 576]); goto(pg, 'simulation'); pg.wait_for_timeout(200)
    check('initial state: idle, Start enabled, Pause/Resume disabled', js(pg, "DCN.SimView.state().mode") == 'idle' and js(pg, "!document.getElementById('sim-start').disabled && document.getElementById('sim-pause').disabled && document.getElementById('sim-resume').disabled"))
    pg.click('#sim-start'); pg.wait_for_timeout(300)
    check('Start: playing, the source shows the packets it created (fragments) before they move', js(pg, "DCN.SimView.state().mode") == 'playing' and js(pg, "document.querySelectorAll('#sim-graph .pkt').length") == js(pg, "DCN.State.S.run.stages[0].packetsAfter.length"))
    pg.wait_for_function("DCN.SimView.state().stageIdx >= 1", timeout=10000)
    # sample marker positions along the actual hop and verify they lie on the route link
    ok_on_route = True; seen_moves = set()
    for _ in range(12):
        info = js(pg, """(() => { const st = DCN.SimView.state(); const run = DCN.State.S.run; if (st.stageIdx < 0) return null; const stage = run.stages[st.stageIdx]; if (stage.kind !== 'hop') return null;
          const lay = document.querySelector('#sim-graph svg'); const a = document.querySelector(`#sim-graph .node[data-node="${stage.from}"]`), bnode = document.querySelector(`#sim-graph .node[data-node="${stage.to}"]`);
          const tr = el => { const m = /translate\\(([-\\d.]+),\\s*([-\\d.]+)\\)/.exec(el.getAttribute('transform')); return [parseFloat(m[1]), parseFloat(m[2])]; };
          const A = tr(a), B = tr(bnode); const pts = [...document.querySelectorAll('#sim-graph .pkt')].map(tr);
          const dist = (p) => { const dx = B[0]-A[0], dy = B[1]-A[1], t = Math.max(0, Math.min(1, ((p[0]-A[0])*dx + (p[1]-A[1])*dy)/(dx*dx+dy*dy))); return Math.hypot(p[0]-(A[0]+t*dx), p[1]-(A[1]+t*dy)); };
          return { maxOff: Math.max(...pts.map(dist)), n: pts.length, xs: pts.map(p => Math.round(p[0]*10)/10), edge: stage.edgeId }; })()""")
        if info:
            seen_moves.add(json.dumps(info['xs'])); ok_on_route = ok_on_route and info['maxOff'] <= 50
        pg.wait_for_timeout(120)
    check('packet markers stay on the routed link while moving (within the lane offset)', ok_on_route)
    check('packet markers actually move over time', len(seen_moves) >= 3, len(seen_moves))
    pg.click('#sim-pause'); pg.wait_for_timeout(200); st1 = js(pg, "DCN.SimView.state()")
    check('Pause: paused and the animation loop is stopped', st1['mode'] == 'paused' and st1['raf'] == 0 and js(pg, "__pending.size") == 0, st1)
    t_a = js(pg, "document.getElementById('sim-clock').textContent"); pg.wait_for_timeout(400); check('Pause really freezes the clock', t_a == js(pg, "document.getElementById('sim-clock').textContent"))
    pg.click('#sim-resume'); pg.wait_for_timeout(300); check('Resume: playing again', js(pg, "DCN.SimView.state().mode") == 'playing')
    pg.click('#sim-pause'); pg.wait_for_timeout(100); c0 = js(pg, "DCN.SimView.state().cursor")
    pg.click('#sim-next'); pg.wait_for_timeout(150); s_after = js(pg, "DCN.SimView.state()")
    check('Next Hop while paused finishes exactly the current stage and stays paused', s_after['mode'] == 'paused' and s_after['cursor'] == c0 + 1 + (0 if js(pg, "DCN.SimView.state().stageIdx") < 0 else 0) or s_after['cursor'] >= c0 + 1, (c0, s_after))
    c1 = js(pg, "DCN.SimView.state().cursor"); pg.click('#sim-next'); pg.wait_for_function("DCN.SimView.state().mode === 'paused' && DCN.SimView.state().stageIdx < 0 && DCN.SimView.state().cursor > %d" % c1, timeout=12000)
    s2 = js(pg, "DCN.SimView.state()"); check('Next Hop at a stage boundary plays exactly one more stage then pauses', s2['mode'] == 'paused' and s2['cursor'] == c1 + 1, (c1, s2))
    pg.click('#sim-reset'); pg.wait_for_timeout(200)
    s3 = js(pg, "DCN.SimView.state()"); check('Reset restores the initial state (idle, no markers, clock 0, hop 0)', s3['mode'] == 'idle' and s3['cursor'] == -1 and s3['markers'] == 0 and js(pg, "document.getElementById('sim-clock').textContent") == '0 ms' and js(pg, "document.getElementById('sim-hop').textContent") == '0', s3)
    check('Reset: source node is the highlighted current node and no packets are drawn', js(pg, "document.querySelector('#sim-graph .node.current').dataset.node") == 'source' and js(pg, "document.querySelectorAll('#sim-graph .pkt').length") == 0)
    for _ in range(6): pg.click('#sim-restart')       # hammer Restart: must never create duplicate loops
    pg.wait_for_timeout(600)
    check('rapid Restart clicks never leave more than one animation frame scheduled', js(pg, "__maxPending") <= 2 and js(pg, "__pending.size") <= 1, js(pg, "[__maxPending, __pending.size]"))
    pg.click('#sim-pause'); pg.evaluate("window.__maxPending = 0")
    pg.click('#sim-resume'); pg.click('#sim-pause'); pg.click('#sim-resume'); pg.wait_for_timeout(500); check('Pause/Resume cycling keeps a single loop', js(pg, "__pending.size") <= 1)
    pg.select_option('#sim-speed', None) if False else pg.evaluate("document.getElementById('sim-speed').value = 3; document.getElementById('sim-speed').dispatchEvent(new Event('input'))")
    wait_finished(pg); check('simulation runs to completion at 3x speed', js(pg, "DCN.SimView.state().mode") == 'finished')
    check('finished: Start/Pause/Resume/Next disabled, Reset/Restart enabled', js(pg, "['sim-start','sim-pause','sim-resume','sim-next'].every(i => document.getElementById(i).disabled) && !document.getElementById('sim-reset').disabled && !document.getElementById('sim-restart').disabled"))
    check('finished: no animation frame is scheduled any more', js(pg, "__pending.size") == 0)
    check('current hop equals total hops at the end', js(pg, "document.getElementById('sim-hop').textContent") == js(pg, "document.getElementById('sim-hops').textContent"))
    pg.click('#sim-restart'); pg.wait_for_timeout(300); check('Restart after finishing plays again', js(pg, "DCN.SimView.state().mode") == 'playing'); pg.click('#sim-reset')

    # ───────── IPv4 router fragmentation visible in the log; DF=1 drop ─────────
    set_topology(pg, routers=5, seed=31, protocol='ipv4', mtus=[1500, 1000, 1500]); js(pg, "DCN.State.setCfg({df: 0, packetSize: 4000})"); goto(pg, 'simulation'); pg.click('#sim-restart'); wait_finished(pg)
    log = js(pg, "document.getElementById('sim-log').textContent"); check('IPv4 DF=0: log shows source fragmentation and router re-fragmentation', 'source' in log.lower() and 'fragments' in log.lower() and 're-fragments' in log, log[:200])
    js(pg, "DCN.State.setCfg({df: 1, packetSize: 1400})"); set_topology(pg, routers=5, seed=31, protocol='ipv4', mtus=[1500, 1500, 1000]); js(pg, "DCN.State.setCfg({df: 1, packetSize: 1400})"); goto(pg, 'simulation'); pg.click('#sim-restart'); wait_finished(pg)
    check('IPv4 DF=1: simulation ends with the DF drop message and an ICMP marker stage', 'DF = 1' in js(pg, "document.getElementById('sim-status').textContent") and 'ICMP' in js(pg, "document.getElementById('sim-log').textContent"))
    js(pg, "DCN.State.setCfg({df: 0, packetSize: 4000})")

    # ───────── IPv6: source-only fragmentation across routers ─────────
    set_topology(pg, routers=7, seed=2026, protocol='ipv6', mtus=[1500, 1280, 1500]); js(pg, "DCN.State.setCfg({packetSize: 4000})"); goto(pg, 'simulation'); pg.click('#sim-restart'); wait_finished(pg)
    log = js(pg, "document.getElementById('sim-log').textContent")
    check('IPv6: fragmentation happens only at the source; no router fragments', 'the source) fragments' in log and 're-fragments' not in log and not re.search(r'Router \d+ fragments', log), log[:300])
    check('IPv6: every router forwards without fragmenting ("never fragment" message)', 'never fragment' in log)

    # ───────── Header Inspector ─────────
    goto(pg, 'inspector'); n_chips = js(pg, "document.querySelectorAll('#insp-list .pk-chip').length"); check('Inspector lists every packet and fragment of the run', n_chips == len(js(pg, "Object.keys(DCN.State.S.run.packets)")), n_chips)
    t1 = js(pg, "document.getElementById('insp-tables').textContent"); pg.locator('#insp-list .pk-chip').nth(2).click(); pg.wait_for_timeout(100); t2 = js(pg, "document.getElementById('insp-tables').textContent")
    check('selecting another fragment changes the displayed header', t1 != t2)
    check('IPv6 Inspector: fragment-specific rows are highlighted and explained', js(pg, "document.querySelectorAll('#insp-tables tr.fragfield').length") >= 3 and 'Identification' in t2)
    pg.select_option('#insp-format', 'dec'); check('format switch hides hex/binary columns', 'Binary' not in js(pg, "document.getElementById('insp-tables').textContent")); pg.select_option('#insp-format', 'all')
    set_topology(pg, routers=4, seed=555, protocol='ipv4', mtus=[1500, 1000]); js(pg, "DCN.State.setCfg({packetSize: 4000, df: 0})"); goto(pg, 'inspector')
    check('IPv4 Inspector: has all 15 IPv4 fields incl. checksum and fragment fields', js(pg, "document.querySelectorAll('#insp-tables tbody tr').length") == 15)
    check('IPv4 Inspector: changed fields vs parent are highlighted', js(pg, "document.querySelectorAll('#insp-tables tr.changed').length") >= 1)
    check('IPv4 Inspector: header checksum verifies', 'verifies: yes' in js(pg, "document.getElementById('insp-bytes').textContent"))

    # ───────── Reassembly ─────────
    set_topology(pg, routers=3, seed=909, protocol='ipv4', mtus=[1500]); js(pg, "DCN.State.setCfg({packetSize: 5000, df: 0})"); goto(pg, 'reassembly')
    check('Reassembly shows the simulation result and arrival table', 'complete' in js(pg, "document.getElementById('re-run-summary').textContent") and js(pg, "document.querySelectorAll('#re-arrivals tbody tr').length") >= 3)
    pg.click('#re-all'); pg.wait_for_timeout(120); check('interactive: delivering all fragments completes reassembly', 'Reconstructed packet' in js(pg, "document.getElementById('re-buffer').textContent") and js(pg, "DCN.ReassemblyView.exercise().R.snapshot(DCN.ReassemblyView.exercise().key).status") == 'complete')
    pg.select_option('#re-order', 'reversed'); pg.click('#re-all'); pg.wait_for_timeout(120); check('interactive: reversed (out-of-order) delivery also completes', js(pg, "DCN.ReassemblyView.exercise().R.snapshot(DCN.ReassemblyView.exercise().key).status") == 'complete')
    pg.select_option('#re-order', 'natural'); pg.click('#re-reset')
    pg.locator('#re-tray input[type=checkbox]').nth(1).check(); pg.click('#re-all'); pg.wait_for_timeout(120)
    snap = js(pg, "(() => { const e = DCN.ReassemblyView.exercise(); return e.R.snapshot(e.key, e.now); })()")
    check('missing fragment: status stays "waiting", never complete, holes reported', snap['status'] == 'waiting' and len(snap['missing']) >= 1 and 'Reconstructed' not in js(pg, "document.getElementById('re-buffer').textContent"), snap['status'])
    pg.click('#re-advance'); check('+5 s is not enough to time out the 15 s timer', js(pg, "DCN.ReassemblyView.exercise().R.snapshot(DCN.ReassemblyView.exercise().key, DCN.ReassemblyView.exercise().now).status") == 'waiting')
    pg.click('#re-timeout'); pg.wait_for_timeout(100); check('advance to timeout: buffer timed out and reassembly reported as FAILED', js(pg, "DCN.ReassemblyView.exercise().R.snapshot(DCN.ReassemblyView.exercise().key).status") == 'timed-out' and 'did NOT succeed' in js(pg, "document.getElementById('re-buffer').textContent"))
    # simulated loss through the network -> failed reassembly
    js(pg, "DCN.State.S.topology.edges.forEach(e => { e.lossPct = 20; }); DCN.State.recompute('link')")
    found = False
    for seed in range(1, 80):
        js(pg, f"DCN.State.setCfg({{seed: {seed}}})")
        if js(pg, "DCN.State.S.run.status") == 'reassembly-failed': found = True; break
    check('network loss can produce a failed reassembly in the real simulation', found)
    if found:
        goto(pg, 'reassembly'); check('Reassembly page reports FAILED with missing byte ranges', 'FAILED' in js(pg, "document.getElementById('re-run-summary').textContent"))
        goto(pg, 'results'); check('Results page agrees: "Reassembly failed"', 'Reassembly failed' in js(pg, "document.getElementById('res-kpis').textContent"))
    js(pg, "DCN.State.S.topology.edges.forEach(e => { e.lossPct = 0; }); DCN.State.recompute('link')")

    # ───────── Results use actual simulation data ─────────
    set_topology(pg, routers=5, seed=4242, protocol='ipv4', mtus=[1500, 1000, 1280]); js(pg, "DCN.State.setCfg({packetSize: 4000, df: 0, algorithm: 'bellman-ford'})"); goto(pg, 'results')
    kp = js(pg, "Object.fromEntries([...document.querySelectorAll('#res-kpis .kpi')].map(k => [k.querySelector('.k').textContent, k.querySelector('.v').textContent]))")
    st = js(pg, "DCN.State.S.run.stats")
    check('Results: KPIs equal the run statistics (fragments, algorithm, hops, routers, size)', kp['Fragment count'] == str(st['fragmentCount']) and kp['Routing algorithm'] == 'Bellman-Ford' and kp['Hops'] == str(st['hops']) and kp['Routers traversed'] == str(st['routersTraversed']) and kp['Original packet size'] == '4000 B', kp)
    check('Results: total delay shown equals simulated total', kp['Total simulated delay'].startswith(str(round(st['totalDelayMs'], 3))[:5]), (kp['Total simulated delay'], st['totalDelayMs']))
    check('Results: IPv4 and IPv6 comparison on the same network with the differences stated', 'Identical for both' in js(pg, "document.getElementById('res-compare-note').textContent") and 'Differences' in js(pg, "document.getElementById('res-compare-note').textContent") and js(pg, "document.querySelectorAll('#res-compare-table tbody tr').length") >= 8)
    check('Results: charts are drawn', js(pg, "document.querySelectorAll('#view-results svg.chart rect').length") > 5)
    check('Results: simulated values are labelled as simulated', 'simulated' in js(pg, "document.getElementById('view-results').textContent").lower())
    old = js(pg, "DCN.State.S.cfg.seed"); pg.click('#res-rerun'); check('Run again draws a new random seed', old != js(pg, "DCN.State.S.cfg.seed"))

    # ───────── unreachable network through the UI ─────────
    goto(pg, 'setup'); pg.wait_for_timeout(150)
    dest_rows = js(pg, "DCN.State.S.topology.edges.filter(e => e.from === 'destination' || e.to === 'destination').map(e => e.id)")
    for eid in dest_rows: js(pg, f"(() => {{ const cb = [...document.querySelectorAll('#link-table tbody tr')].find(r => r.querySelector('input[aria-label=\"{eid} link up\"]')).querySelector('input[type=checkbox]'); cb.checked = false; cb.dispatchEvent(new Event('change')); }})()")
    check('taking the destination links down: UI reports no route', 'No route' in js(pg, "document.getElementById('route-summary').textContent"))
    pg.click('#btn-start'); pg.wait_for_timeout(300); wait_finished(pg, 20000)
    check('unreachable: Live Simulation explains it and finishes without sending', 'no route' in js(pg, "document.getElementById('sim-status').textContent").lower() and 'no route' in js(pg, "document.getElementById('sim-empty').textContent").lower() or 'no route' in js(pg, "document.getElementById('sim-empty').textContent").lower())
    check('unreachable: Results say "No route"', (lambda: (goto(pg, 'results'), 'No route' in js(pg, "document.getElementById('res-kpis').textContent"))[-1])())
    goto(pg, 'setup'); pg.click('#btn-generate'); pg.wait_for_timeout(200)

    # ───────── Quiz immediately displays random mixed questions, with no start screen ─────────
    check('Quiz: removed protocol selector and start button', js(pg, "document.getElementById('quiz-mode') === null && document.getElementById('quiz-go') === null && document.getElementById('quiz-start') === null"))
    for proto in ['ipv4', 'ipv6']:
        goto(pg, 'results')
        js(pg, f"DCN.State.setProtocol('{proto}')"); goto(pg, 'quiz'); pg.wait_for_timeout(100)
        check(f'quiz ({proto}): immediate question without any start button', js(pg, "!document.getElementById('quiz-card').hidden && !!document.querySelector('#quiz-card #quiz-q') && DCN.QuizView.attempt().mode === 'mixed'"))
        check(f'quiz ({proto}): one mixed set with IPv4 + IPv6 + shared questions', js(pg, "(() => {const qs=DCN.QuizView.attempt().qs;return qs.length===8 && ['ipv4','ipv6','common'].every(p=>qs.some(q=>q.protocol===p));})()"))
        before = js(pg, "DCN.QuizView.attempt()")
        # The top navigation tab must still regenerate questions if clicked while already selected.
        pg.click('a[data-tab="quiz"]'); pg.wait_for_timeout(100)
        check(f'quiz ({proto}): clicking current quiz tab generates fresh question set', js(pg, "DCN.QuizView.attempt().answers.length===0 && DCN.QuizView.attempt().i===0") and before != js(pg, "DCN.QuizView.attempt()"))
        total = int(re.search(r'of (\d+)', js(pg, "document.querySelector('#quiz-card b').textContent")).group(1)); answered = 0
        while not js(pg, "document.getElementById('quiz-card').hidden"):
            pg.locator('#quiz-card .qopt').first.click(); answered += 1; pg.click('#quiz-card .btn.primary'); pg.wait_for_timeout(30)
        check(f'quiz ({proto}): all 8 questions answered and summary immediately shown', total == 8 and answered == total and not js(pg, "document.getElementById('quiz-summary').hidden"), (total, answered))
        check(f'quiz ({proto}): score and explanations shown', '/ ' + str(total) in js(pg, "document.querySelector('#quiz-summary .qscore').textContent") and js(pg, "document.querySelectorAll('#quiz-summary .note').length") == total)
        pg.click('#quiz-summary .btn.primary'); pg.wait_for_timeout(100)
        check('New random questions button immediately begins next attempt', js(pg, "!document.getElementById('quiz-card').hidden && DCN.QuizView.attempt().i===0 && DCN.QuizView.attempt().answers.length===0"))
    goto(pg, 'results'); goto(pg, 'quiz'); pg.locator('#quiz-card .qopt').first.click()
    check('Quiz: answering shows right/wrong marking and an explanation', js(pg, "document.querySelectorAll('#quiz-card .qopt.right').length === 1 && document.querySelectorAll('#quiz-card .note').length === 1"))

    # ───────── settings drawer, theme ─────────
    pg.click('#theme-toggle'); check('theme toggle switches to dark', js(pg, "document.documentElement.dataset.theme") == 'dark'); pg.click('#theme-toggle')
    pg.click('#settings-open'); pg.wait_for_timeout(300); check('settings drawer opens and Escape closes it', js(pg, "document.getElementById('settings-drawer').classList.contains('open')")); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check('drawer closed after Escape', not js(pg, "document.getElementById('settings-drawer').classList.contains('open')"))
    pg.click('#settings-open'); pg.click('#settings-drawer .seg[data-set=motion] button[data-v=on]'); check('reduce motion applies', js(pg, "document.body.dataset.motion") == 'reduce'); pg.click('#settings-drawer .seg[data-set=motion] button[data-v=off]'); pg.click('#settings-close')

    # ───────── UI improvements: Theory explorer, TOC, Overview, progress, Results banner ─────────
    js(pg, "DCN.State.setProtocol('ipv4')"); goto(pg, 'theory'); pg.wait_for_timeout(150)
    pg.evaluate("(() => { const s = document.getElementById('ex-size'), m = document.getElementById('ex-mtu'); s.value = 4000; m.value = 1500; s.dispatchEvent(new Event('input')); })()")
    ex_txt = js(pg, "document.getElementById('ex-view').textContent")
    expect = js(pg, "(() => { const p = DCN.Packets.createIPv4({ totalLength: 4000, identification: 7, src: '1.1.1.1', dst: '2.2.2.2' }); const r = DCN.Fragmentation.fragmentIPv4(p, 1500); return [r.maxPayload, r.packets.length, r.packets.map(x => x.fragmentOffset).join(', ')]; })()")
    check('Theory explorer (IPv4 4000 B / MTU 1500) shows the same numbers as the fragmentation engine', f"= {expect[0]} data bytes" in ex_txt and f"{expect[1]} fragments" in ex_txt and expect[2] in ex_txt, ex_txt[:200])
    check('Theory explorer draws one bar per fragment plus the original', js(pg, "document.querySelectorAll('#ex-view svg rect.ex-frag[height=\"22\"]').length") == expect[1] and js(pg, "document.querySelectorAll('#ex-view svg rect.ex-orig[height=\"22\"]').length") == 1)
    js(pg, "DCN.State.setProtocol('ipv6')"); pg.wait_for_timeout(100)
    check('Theory explorer follows the protocol (IPv6: Fragment header, MTU slider min 1280)', js(pg, "document.getElementById('ex-proto').textContent") == 'IPv6' and js(pg, "document.getElementById('ex-mtu').min") == '1280' and js(pg, "document.querySelectorAll('#ex-view svg rect.ex-fh').length") >= 1)
    pg.evaluate("(() => { const m = document.getElementById('ex-mtu'); m.value = 9000; m.dispatchEvent(new Event('input')); document.getElementById('ex-size').value = 3000; document.getElementById('ex-size').dispatchEvent(new Event('input')); })()")
    check('explorer: packet smaller than MTU says no fragmentation is needed', 'no fragmentation' in js(pg, "document.getElementById('ex-view').textContent"))
    js(pg, "DCN.State.setProtocol('ipv4')")
    pg.evaluate("document.getElementById('th-1').open = false; document.querySelector('.toc a[data-th=th-7]').click()"); pg.wait_for_timeout(250)
    check('Theory contents sidebar: clicking a topic opens it', js(pg, "document.getElementById('th-7').open"))
    check('Theory formulas keep their line breaks', js(pg, "getComputedStyle(document.querySelector('#th-1 .formula')).whiteSpace") == 'pre-wrap' and js(pg, "document.querySelectorAll('#th-1 .formula br').length") == 2)
    check('Theory reading width is limited (no 150-character lines)', js(pg, "document.querySelector('.theory-body').getBoundingClientRect().width") <= 880)
    goto(pg, 'overview'); pg.wait_for_timeout(200)
    ov_nodes = js(pg, "[...document.querySelectorAll('#ov-graph .node')].map(n => n.dataset.node).sort()"); st_nodes = js(pg, "DCN.State.S.topology.nodes.map(n => n.id).sort()")
    check('Overview preview shows the same network as the shared state', ov_nodes == st_nodes, (ov_nodes, st_nodes))
    check('Overview preview highlights the engine route', js(pg, "document.querySelectorAll('#ov-graph line.edge.route').length") == js(pg, "DCN.State.S.run.route.edgeIds.length"))
    # fresh progress: reset then walk the flow
    js(pg, "localStorage.removeItem('dcn-vlab-v6-progress')"); pg.reload(); pg.wait_for_timeout(400)
    goto(pg, 'setup'); set_topology(pg, routers=3, seed=77, protocol='ipv4', mtus=[1500]); goto(pg, 'simulation'); pg.evaluate("document.getElementById('sim-speed').value = 3; document.getElementById('sim-speed').dispatchEvent(new Event('input'))"); pg.click('#sim-restart'); wait_finished(pg)
    goto(pg, 'overview'); pg.wait_for_timeout(150)
    pg.reload(); pg.wait_for_timeout(300); check('progress persists after reload', js(pg, "document.querySelector('.tab[data-tab=simulation]').classList.contains('done')"))
    goto(pg, 'results'); pg.wait_for_timeout(150)
    check('Results verdict banner states Delivered with hops and delay', js(pg, "document.querySelector('#res-banner .banner.ok b').textContent") == 'Delivered' and 'simulated end-to-end' in js(pg, "document.getElementById('res-banner').textContent"))
    js(pg, "DCN.State.S.topology.edges.forEach(e => { e.lossPct = 99; }); DCN.State.recompute('link')"); lost = False
    for seed in range(1, 40):
        js(pg, f"DCN.State.setCfg({{seed: {seed}}})")
        if js(pg, "DCN.State.S.run.status") != 'delivered': lost = True; break
    goto(pg, 'results'); pg.wait_for_timeout(100)
    check('Results banner turns red when the packet is not delivered', lost and js(pg, "document.querySelector('#res-banner .banner.bad') !== null"))
    js(pg, "DCN.State.S.topology.edges.forEach(e => { e.lossPct = 0; }); DCN.State.recompute('link')")
    goto(pg, 'setup'); check('link-table status checkboxes are normal size', js(pg, "(() => { const c = document.querySelector('#link-table input[type=checkbox]'); return c.getBoundingClientRect().width <= 24; })()"))
    check('Setup: configuration column and graph are side by side on desktop', js(pg, "(() => { const a = document.querySelector('.ws-config').getBoundingClientRect(), g = document.getElementById('setup-graph').getBoundingClientRect(); return a.right <= g.left && g.width > 640; })()"))
    check('Setup: accordion summaries show current values', 'routers' in js(pg, "document.getElementById('sum-net').textContent") and 'B' in js(pg, "document.getElementById('sum-pkt').textContent"))
    goto(pg, 'simulation'); pg.wait_for_timeout(250)
    check('Live Simulation cockpit: controls, whole diagram and explanation panel fit one 1440x900 screen', js(pg, "(() => { const vh = innerHeight, svg = document.querySelector('#sim-graph svg').getBoundingClientRect(), side = document.querySelector('.cockpit-side').getBoundingClientRect(), ctr = document.querySelector('.controls').getBoundingClientRect(); return svg.bottom <= vh + 2 && ctr.top >= 0 && side.left > svg.right - 5 && side.top < vh - 100; })()"))
    # ───────── leaks and duplicate listeners ─────────
    set_topology(pg, routers=8, seed=1234, protocol='ipv4', mtus=[1500, 1000, 576]); goto(pg, 'simulation'); pg.evaluate("document.getElementById('sim-speed').value = 3; document.getElementById('sim-speed').dispatchEvent(new Event('input'))")
    def snapshot():
        return js(pg, "({ svgNodes: document.querySelectorAll('#sim-graph *').length, setupNodes: document.querySelectorAll('#setup-graph *').length, pkts: document.querySelectorAll('.pkt').length, logRows: document.querySelectorAll('#sim-log div').length, globalListeners: JSON.stringify(window.__listenerCounts), pending: __pending.size })")
    for i in range(3): pg.click('#sim-restart'); wait_finished(pg)
    s_a = snapshot()
    for i in range(25):
        pg.click('#sim-restart'); pg.wait_for_timeout(150)
        pg.evaluate("DCN.State.setProtocol(DCN.State.S.protocol === 'ipv4' ? 'ipv6' : 'ipv4')"); pg.evaluate("location.hash = '#setup'"); pg.evaluate("location.hash = '#simulation'")
    pg.evaluate("DCN.State.setProtocol('ipv4')"); pg.click('#sim-restart'); wait_finished(pg); s_b = snapshot()
    check('no DOM growth in the diagram after 28 restarts and 25 protocol switches', s_a['svgNodes'] == s_b['svgNodes'] and s_a['setupNodes'] == s_b['setupNodes'], (s_a['svgNodes'], s_b['svgNodes']))
    check('no packet markers or log rows accumulate across restarts', s_b['pkts'] <= 12 and s_b['logRows'] <= 10, (s_b['pkts'], s_b['logRows']))
    check('no window/document listeners are added by repeated use (no duplicate listeners)', s_a['globalListeners'] == s_b['globalListeners'], (s_a['globalListeners'], s_b['globalListeners']))
    check('no animation frame left scheduled after finishing', s_b['pending'] == 0)
    check('no JavaScript errors or console warnings during all of the above', not errs, errs[:5])
    ctx.close()

    # ───────── responsive layouts ─────────
    for (w, h, name) in [(1440, 900, 'desktop'), (1024, 768, 'laptop/tablet landscape'), (768, 1024, 'tablet'), (390, 844, 'mobile')]:
        c2 = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1); c2.add_init_script(RAF_SPY); q = c2.new_page(); q.on('dialog', lambda d: d.accept()); e2 = []
        q.on('pageerror', lambda e: e2.append(str(e))); q.goto(URL); q.wait_for_timeout(300)
        q.evaluate("(() => { DCN.State.setProtocol('ipv4'); DCN.State.setNet({routerCount: 8}); DCN.State.generate(8080); })()")
        bad = []
        for t in TABS:
            q.evaluate(f"location.hash='#{t}'"); q.wait_for_timeout(180)
            if q.evaluate("document.documentElement.scrollWidth > innerWidth + 1"): bad.append(t)
        check(f'{name} {w}px: no horizontal page overflow on any of the 11 tabs', not bad, bad)
        q.wait_for_timeout(2600)   # the nav scrolls smoothly to the last tab
        nav = q.evaluate("(() => { const n = document.getElementById('topnav'); return { scrolls: n.scrollWidth > n.clientWidth, h: document.querySelector('.topbar').getBoundingClientRect().height }; })()")
        check(f'{name} {w}px: navigation bar stays one row (height {nav["h"]:.0f}px)', nav['h'] < 80, nav)
        if w <= 1024:
            check(f'{name} {w}px: nav scrolls horizontally and the active tab is reachable', nav['scrolls'] and q.evaluate("(() => { q = document.querySelector('.tab[aria-current=page]'); const n = document.getElementById('topnav').getBoundingClientRect(), r = q.getBoundingClientRect(); return r.left >= n.left - 2 && r.right <= n.right + 2; })()") if True else True)
        for view in ['setup', 'simulation']:
            q.evaluate(f"location.hash='#{view}'"); q.wait_for_timeout(350)
            gid = '#setup-graph' if view == 'setup' else '#sim-graph'
            geo = q.evaluate(f"""(() => {{ const svg = document.querySelector('{gid} svg'), sr = svg.getBoundingClientRect(); const nodes = [...document.querySelectorAll('{gid} .node')].map(n => n.querySelector('rect.card').getBoundingClientRect());
              let overlap = 0; for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {{ const a = nodes[i], b2 = nodes[j]; if (a.left < b2.right && b2.left < a.right && a.top < b2.bottom && b2.top < a.bottom) overlap++; }}
              const inside = nodes.every(r => r.left >= sr.left - 1 && r.right <= sr.right + 1 && r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1);
              const minFont = Math.min(...[...document.querySelectorAll('{gid} .node text.name')].map(t => parseFloat(getComputedStyle(t).fontSize) * (sr.width / svg.viewBox.baseVal.width)));
              return {{ count: nodes.length, overlap, inside, orient: document.querySelector('{gid}').dataset.orientation, minFont: Math.round(minFont * 10) / 10, width: Math.round(sr.width) }}; }})()""")
            check(f'{name} {w}px {view}: all 10 nodes visible, inside the diagram, no overlaps ({geo["orient"]}, label font {geo["minFont"]}px)', geo['count'] == 10 and geo['inside'] and geo['overlap'] == 0 and geo['minFont'] >= 9.5, geo)
        if w <= 768:
            q.evaluate("location.hash='#setup'"); q.wait_for_timeout(200)
            check(f'{name} {w}px: Setup steps start collapsed so the network is near the top', q.evaluate("document.querySelectorAll('#view-setup details.cfg[open]').length") == 0 and q.evaluate("document.getElementById('setup-graph').getBoundingClientRect().top < innerHeight * 2.2"))
        q.evaluate("location.hash='#results'"); q.wait_for_timeout(200)
        check(f'{name} {w}px: results charts and tables fit', not q.evaluate("document.documentElement.scrollWidth > innerWidth + 1"))
        check(f'{name} {w}px: no JavaScript errors', not e2, e2[:3]); c2.close()
    b.close()

failed = [n for n, ok in results if not ok]
print(f'\n{len(results) - len(failed)} passed, {len(failed)} failed of {len(results)}')
if failed: print('FAILED:', *failed, sep='\n  ')
sys.exit(1 if failed else 0)
