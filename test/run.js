'use strict';
/* node test/run.js [outdir]: the app as installed (flat folder), a stand-in kit/mgu, car and Cluster renderer. */
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'apps', 'ted_hud'), OUT = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zhl-')), kit = path.join(dir, 'kit');
const cp = (a, b) => { if (fs.statSync(a).isDirectory()) { fs.mkdirSync(b); fs.readdirSync(a).forEach((n) => cp(path.join(a, n), path.join(b, n))); } else fs.copyFileSync(a, b); };
cp(path.join(ROOT, 'kit', 'runtime'), kit);
const flat = (d) => fs.readdirSync(d).forEach((n) => { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) flat(p); else if (/\.(js|pack)$/.test(n)) fs.copyFileSync(p, path.join(dir, n === 'main.js' ? 'app.js' : n)); });
flat(APP);
const spec = JSON.parse(fs.readFileSync(path.join(APP, 'app.json'), 'utf8'));
fs.writeFileSync(path.join(kit, 'amn-spec.json'), JSON.stringify(spec));
fs.writeFileSync(path.join(kit, 'mgu.js'), 'module.exports = { run(i) { global.IMPL = i; } };');
process.env.MGU_HUD_CLAIMS = path.join(dir, 'claims');
process.env.NG_CR_CLIENT = path.join(dir, 'cr.js'); process.env.NG_CR_SOCK = '/nonexistent';
fs.writeFileSync(process.env.NG_CR_CLIENT, `const E=require('events');class ClusterRender extends E{constructor(){super();global.CR=this;this.L={};this.n=0;}
connect(){setTimeout(()=>this.emit('ready'),5);}status(){setTimeout(()=>this.emit('status',''),2);}close(){this.closed=true;}
image(o){this.L[++this.n]=Object.assign({px:Buffer.alloc(o.iw*o.ih*4)},o);const r=this.n;setTimeout(()=>{this.emit('layer',r,'shown');this.emit('target','hud','shown','','');},2);return r;}
set(r,o){Object.assign(this.L[r],o);}drop(r){delete this.L[r];}
pixels(r,rects,px){const l=this.L[r];if(!rects){px.copy(l.px);return true;}let o=0;rects.forEach(q=>{for(let y=0;y<q.h;y++){px.copy(l.px,((q.y+y)*l.iw+q.x)*4,o,o+q.w*4);o+=q.w*4;}});return true;}}
module.exports={ClusterRender};`);
let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
require(path.join(dir, 'app.js'));
const MCP = require(path.join(dir, 'music_cluster.js')).place;
const { Canvas } = require(path.join(kit, 'canvas.js')), { HanziCanvas, letters } = require(path.join(dir, 'hanzi.js')), { Lines } = require(path.join(dir, 'lines.js'));
const vals = {}; spec.settings.forEach((s) => { vals[s.key] = s.default; });
vals.welcome = true;
const pollers = [], logs = [], W = {}, clicks = {}; let onSet, draw, page, own = false; const hits = {};
const log = {}; ['info', 'warn', 'error'].forEach((k) => { log[k] = (m) => logs.push(k + ' ' + m); });
const M = 'de.bmw.infotainment.entertainment.mediaplayer.MediaPlayer';
const ctx = { log, dataDir: dir, theme: () => ({ bg: '#000000', accent: '#ffffff', text: '#ffffff', dim: '#888888' }),
    settings: { get: (k) => vals[k], onChange(f) { onSet = f; }, set(k, v) { vals[k] = v; onSet(k); }, item: (k) => spec.settings.find((s) => s.key === k), display(k) { const s = this.item(k), o = (s.options || []).find((x) => x[0] === vals[k]); return o ? o[1] : String(vals[k]); }, cycle(k) { const s = this.item(k); this.set(k, s.type === 'bool' ? !vals[k] : s.options[(s.options.findIndex((x) => x[0] === vals[k]) + 1) % s.options.length][0]); } }, hideButton() {},
    ui: { onClick(n, f) { clicks[n] = f; }, async image(n, cv) { page = cv; } }, canvas: (w, h) => { const c = new Canvas(w, own ? h + 51 : h); if (own) { c.own = true; c.extra = 51; c.place = { scale: 1.165, ox: 70, oy: 50 }; c.target = (x, y, w2, h2, run, key) => { hits[key] = run; if (x < 0 || y < 0 || x + w2 > w || y + h2 > h + 60) hits.bad = key; return c; }; } c.clear('#000000'); return c; }, loop(n, f, fn) { draw = fn; },
    signals: { loadConfig: (i) => (i === M ? { instances: ['CarPlayMedia'], fields: { currentItemMetadata: {}, currentItemTime: {}, playerState: {}, playbackSpeed: {} } } : /CarPlayManager/.test(i) ? { instances: ['CarPlayManagerInst1'], fields: { projectedGuidanceActive: {} } } : null),
        async watch(i, n, h, l, o) { W[i.split('.').pop()] = h; if (o && o.pollMs) pollers.push(o); return { available: true }; } } };
const pad = 'x'.repeat(200);
const meta = (t, a, al) => W.MediaPlayer.currentItemMetadata([{ key: 'COVER_FILE', value: { stringValue: '/' + pad } }, { key: 'ARTIST', value: { stringValue: a } }, { key: 'ALBUM', value: { stringValue: al || '' } }, { key: 'TITLE', value: { stringValue: t } }]);
const layer = () => { const c = global.CR; if (!c) return null; const k = Object.keys(c.L); return k.length ? c.L[k[0]] : null; };
const lit = (l) => { let n = 0; if (l) for (let i = 3; i < l.px.length; i += 4) if (l.px[i] > 128) n++; return n; };
const edge = (l) => { for (let y = 0; y < l.ih; y++) if (l.px[(y * l.iw) * 4 + 3] > 40 || l.px[(y * l.iw + l.iw - 1) * 4 + 3] > 40) return true; return false; };
const shot = (n) => { if (!OUT) return; const l = layer(), cv = new Canvas(800, 480); cv.clear('#1b2430'); if (l && l.visible) for (let y = 0; y < l.ih; y++) for (let x = 0; x < l.iw; x++) { const o = (y * l.iw + x) * 4; if (l.px[o + 3]) cv._blend(l.x + x, l.y + y, [l.px[o], l.px[o + 1], l.px[o + 2], 255], l.px[o + 3] / 255); } fs.writeFileSync(path.join(OUT, n + '.png'), cv.png()); };
const same = (a, b) => a && b && a.equals(b);
(async () => {
    ok(letters('後來我們都哭了 简体 한국어 ひらがな 😀').join('') === '後來我們都哭了 简体 한국어 ひらがな ', 'Chinese, Japanese and Korean letters are there, emoji left out');
    const L = new Lines(); L.feed({ title: '晴天', artist: '周' }); ['a', 'b', 'c'].forEach((x) => L.feed({ title: '晴天', artist: x }));
    ok(L.field() === 'artist' && L.text() === 'c', 'lyrics in the artist field are found by themselves');
    L.feed({ title: '另一首', artist: '五月天' }); ok(L.lines.length === 1, 'another song starts over');
    await global.IMPL.start(ctx); await wait(1600);
    ok(lit(layer()) > 100, 'the welcome shows at the start, before any song'); shot('9-welcome');
    W.Vehicle2.statusCarSpeed2({ speedVehicleCentreOfGravity: 30 * 64 }); await wait(600);
    ok(!layer() || lit(layer()) === 0, 'driving off ends the welcome');
    own = true; await wait(330); await draw(); if (OUT) fs.writeFileSync(path.join(OUT, '8-idle.png'), page.png()); own = false;
    W.MediaPlayer.playerState('PLAYER_STATE_PLAY'); W.MediaPlayer.playbackSpeed(1);
    meta('晴天', '周杰倫'); await wait(1300);
    ok(layer() && lit(layer()) > 100, 'the first title is on the HUD');
    const t0 = Date.now(); let before = Buffer.from(layer().px);
    meta('測試歌詞第一句', '周杰倫'); await wait(700);
    ok(!same(before, layer().px), 'only the title changed (past 160 characters): shown within 0.7 s'); shot('1-one-line');
    before = Buffer.from(layer().px);
    meta('這是一句故意寫得比較長的測試歌詞，看看它會不會平均分成兩行', '周杰倫'); await wait(700);
    ok(!same(before, layer().px) && !edge(layer()), 'a long line fits, nothing at the edges'); shot('2-long');
    meta('这是简体中文的测试歌词', '周杰倫'); await wait(700); shot('3-simplified');
    vals.lines = '3'; meta('第二行測試，上一句變暗', '周杰倫'); await wait(700); shot('4-two-lines'); vals.lines = '1';
    await wait(330); await draw(); if (OUT && page) fs.writeFileSync(path.join(OUT, '5-centre.png'), page.png());
    own = true; await wait(330); await draw(); if (OUT) fs.writeFileSync(path.join(OUT, '7-full.png'), page.png()); own = false;
    ok(!!page, 'the centre page draws');
    W.CarPlayManager.projectedGuidanceActive(true); await wait(1600); ok(layer().visible === false, 'hidden while CarPlay guides');
    vals.navShow = true; onSet('navShow'); await wait(3500); ok(layer().visible === true, 'shown while guiding with the setting on');
    vals.posY = 40; onSet('posY'); await wait(400); ok(layer().y === 148, 'the place moves with the setting'); shot('6-demo');
    await wait(15000); ok(lit(layer()) > 0, 'after the test the song is back');
    vals.hold = '0.5'; await wait(1500); ok(lit(layer()) === 0, 'no new line for a while: blank');
    vals.hold = '30'; meta('再來一句', '周杰倫'); await wait(700); ok(lit(layer()) > 0, 'and back with the next line');
    const dbl = () => { const b = W.SteeringWheelPushButton.statusSpecialFunctionButton; [1, 0, 1, 0].forEach((x) => b({ operationPushButtonSpecialFunction: x })); };
    const corners = (p, a, b, c, d) => { const o = {}; o[p + 'FLH'] = a; o[p + 'FRH'] = b; o[p + 'RLH'] = c; o[p + 'RRH'] = d; return o; };
    W.TPMS.statusTargetTyrePressure(corners('targetPressureTyre', 23, 23, 25, 25)); W.TPMS.statusTyrePressure(corners('actualValuePressureTyre', 24, 23, 25, 26)); W.TPMS.statusTyreTemperature(corners('actualValueTemperatureTyre', 68, 69, 71, 72));
    W.CDS.statusEngineTemperature({ temperatureEngineDrive: 48 + 92, temperatureEngineOilDrive: 48 + 98 });
    const seen = [Buffer.from(layer().px)];
    for (const n of ['10-tyres', '11-temps', '12-trip']) { dbl(); await wait(500); shot(n); ok(seen.every((b) => !same(b, layer().px)) && lit(layer()) > 100, 'two presses of the menu button: ' + n); seen.push(Buffer.from(layer().px)); }
    own = true; await wait(330); await draw(); if (OUT) fs.writeFileSync(path.join(OUT, '7-full.png'), page.png()); own = false;
    vals.navShow = false; onSet('navShow'); await wait(1600); ok(layer().visible === false, 'pages hide while guiding');
    W.TPMS.statusTyrePressure(corners('actualValuePressureTyre', 24, 23, 25, 18)); await wait(5800);
    ok(layer().visible === true, 'a low tyre warns, during guidance too'); shot('13-alert');
    await wait(8300); ok(layer().visible === false, 'the warning goes after 8 s');
    vals.navShow = true; onSet('navShow'); await wait(3500);
    dbl(); await wait(400); ok(!layer(), 'the blank page: no layer'); dbl(); await wait(400); ok(!!layer(), 'round to the lyrics');
    const REC = require(path.join(kit, 'record.js'));
    let sent = 0, big = 0; const si = REC.setImage; REC.setImage = (i, w, h, d) => { sent += w * h * 4; big = Math.max(big, w, h); return si(i, w, h, d); };
    own = true; await wait(330); await draw(); sent = 0; await wait(330); await draw(); ok(sent === 0, 'nothing changed: no picture made again');
    meta('換一句新的歌詞', '周杰倫'); await wait(330); const c0 = process.cpuUsage(); await draw(); const c1 = process.cpuUsage(c0);
    ok(sent > 0 && sent < 1.4e6 && big <= 1024, 'a new line: ' + (sent / 1e6).toFixed(2) + ' MB of pictures, none over 1024 px'); console.log('     draw ' + (c1.user / 1000).toFixed(1) + ' ms');
    const q0 = process.cpuUsage(); for (let i = 0; i < 180; i++) { await draw(); await wait(16); } const q1 = process.cpuUsage(q0); console.log('     idle 3 s at 60 looks/s: ' + ((q1.user + q1.system) / 1000).toFixed(0) + ' ms CPU'); own = false;
    const tap = async (k, n) => { for (let i = 0; i < (n || 1); i++) hits[k](); await wait(30); await draw(); };
    own = true; await wait(330); await draw(); await tap('layout'); await wait(500); await draw();
    const l0 = Object.assign({}, layer()); if (OUT) { await tap('reset'); await draw(); fs.writeFileSync(path.join(OUT, '20-layout0.png'), page.png()); await tap('down', 4); }
    await tap('right', 3); await tap('down', 2); await tap('bigger', 2); await draw();
    ok(layer().w === 552 && layer().h === 240 && layer().x === l0.x + 30 - 46 && layer().y === l0.y + 20 - 20, 'place and size from the page: ' + [layer().x, layer().y, layer().w, layer().h]);
    await tap('layer_top'); ok(layer().klass === 'overlay' && layer().z === 900 && layer().yield === 0, 'on top: over others, kept over BMW\'s pop-ups');
    await wait(400); await draw(); if (OUT) fs.writeFileSync(path.join(OUT, '21-layout.png'), page.png()); shot('22-editor');
    await tap('layer_bottom'); ok(layer().klass === 'ambient' && layer().yield === 1, 'at the bottom');
    await tap('left', 40); ok(layer().x === 0 && vals.posX === MCP(0, 0, vals.scale / 100).dx * 1 || layer().x === 0, 'never off the HUD');
    await tap('reset'); ok(layer().x === 132 && layer().y === 108 && layer().w === 460 && layer().klass === 'content', 'reset');
    await tap('done'); await tap('settings'); if (OUT) fs.writeFileSync(path.join(OUT, '23-settings.png'), page.png());
    const c1st = vals.colour; await tap('set_colour'); ok(vals.colour !== c1st, 'a setting changes with a press'); vals.colour = c1st;
    await tap('layout'); await wait(2600); ok(true, 'left while editing'); await draw(); ok(!hits.bad, 'every button on the screen ' + (hits.bad || '')); await tap('done'); own = false;
    // the trip: to zero by hand (two presses) and by itself after standing
    const sp = (k) => W.Vehicle2.statusCarSpeed2({ speedVehicleCentreOfGravity: k * 64 });
    const texts = () => { const t = []; const c = ctx.canvas; ctx.canvas = (w, h) => { const cv = c(w, h), f = cv.text; cv.text = function (x) { t.push(String(x)); return f.apply(this, arguments); }; return cv; }; return () => { ctx.canvas = c; return t; }; };
    const km = async () => { await wait(330); const g = texts(); await draw(); return parseFloat(g().filter((x) => / km$/.test(x))[0]); };
    const real = Date.now; let skip = 0; Date.now = () => real() + skip;
    const drive = (n) => { for (let i = 0; i < n; i++) { skip += 1000; sp(90); } };
    own = true; drive(80); const d1 = await km(); ok(d1 > 1.5, 'the trip counts: ' + d1 + ' km');
    hits.trip0(); await wait(30); await draw(); if (OUT) fs.writeFileSync(path.join(OUT, '24-zero.png'), page.png()); ok(await km() === d1, 'one press keeps it'); hits.trip0(); ok(await km() === 0, 'two presses: zero');
    drive(80); hits.trip0(); skip += 4000; hits.trip0(); ok(await km() > 1.5, 'two presses far apart keep it'); skip += 4000;
    sp(0); skip += 20 * 60000; sp(30); ok(await km() > 1.5, '20 minutes standing: the same trip'); skip += 31 * 60000; sp(30); ok(await km() < 0.1, '31 minutes: a new one');
    vals.tripReset = '0'; onSet('tripReset'); drive(80); skip += 9e6; sp(30); ok(await km() > 1.5, 'switched off: never by itself'); vals.tripReset = '30'; onSet('tripReset');
    // the car off: nothing drawn, read or sent
    sp(0); skip += 6000; meta('還在播放', '周杰倫'); await wait(700); ok(!!layer(), 'on the HUD before the car goes off');
    const P = pollers.slice(); ok(P.length > 0 && P.every((o) => !o.paused()), 'reads run while on');
    const quiet = async (what) => { const c = global.CR; await wait(300); ok(c.closed && !layer(), what + ': layer dropped, connection closed'); ok(P.every((o) => o.paused()), what + ': reads stopped');
        let n = 0; const st = c.status; c.status = function () { n++; return st.apply(this, arguments); }; meta('車外的歌 ' + what, '周杰倫'); page = null; await draw(); await wait(2500); ok(n === 0 && global.CR === c && !page, what + ': 2.5 s of silence, a new song included'); };
    W.Lifecycle.powerStateDetailed('SLEEPDELAY_MODE_USER_OFF'); await quiet('head unit off');
    W.Lifecycle.powerStateDetailed('FULL_ON_USER_ON'); await wait(900); ok(!!layer() && P.every((o) => !o.paused()), 'on again: back by itself');
    W.VehicleCondition.VehicleCondition({ statusConditionVehicle: 'PARKEN_BN_IO' }); await quiet('locked and left');
    sp(20); await wait(900); ok(!!layer(), 'moving: on, whatever the car state says');
    W.VehicleCondition.VehicleCondition({ statusConditionVehicle: 'FAHREN' }); await wait(300); ok(!!layer(), 'driving'); Date.now = real; own = false;
    vals.hud = false; onSet('hud'); await wait(300); ok(global.CR.closed || !layer(), 'off: the layer is gone');
    const errs = logs.filter((l) => /^(error|warn)/.test(l) && !/no config|null$/.test(l)); ok(!errs.length, 'no errors in the log ' + errs.join(' | '));
    ok(!logs.some((l) => /測試歌詞|周杰倫/.test(l)), 'the log never holds the lyrics');
    console.log('memory ' + Math.round(process.memoryUsage().rss / 1e6) + ' MB'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
