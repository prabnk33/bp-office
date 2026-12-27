/* Our own count from the plans. The same math as in the sheet’s estimate. */

var EST = (function () {
"use strict";
function ft(s, unit) {
if (s == null) return null;
s = String(s).replace(/[′’]/g, "'").replace(/[″”“]/g, '"').replace(/(\d),(\d{3})/g, "$1$2").trim();
var m = s.match(/^(\d+(?:\.\d+)?)\s*'\s*-?\s*(?:(\d+(?:\.\d+)?)(?!\d*\s*\/)(?:\s*-?\s*(\d+)\s*\/\s*(\d+))?|(\d+)\s*\/\s*(\d+))?\s*"?/);
if (m) return +m[1] + ((+m[2] || 0) + (m[3] ? m[3] / m[4] : 0) + (m[5] ? m[5] / m[6] : 0)) / 12;
m = s.match(/^(?:(\d+(?:\.\d+)?)(?!\d*\s*\/))?(?:\s*-?\s*(\d+)\s*\/\s*(\d+))?\s*(?:"|in\b)/);
if (m && (m[1] || m[2])) return ((+m[1] || 0) + (m[2] ? m[2] / m[3] : 0)) / 12;
m = s.match(/^(\d+(?:\.\d+)?)/);
if (!m) return null;
return unit === "in" && !/^\d+(\.\d+)?\s*(lf|ft|feet)/i.test(s) ? +m[1] / 12 : +m[1];
}
function num(s) {
if (s == null) return null;
var m = String(s).replace(/(\d),(\d{3})/g, "$1$2").match(/-?\d+(?:\.\d+)?/);
return m ? +m[0] : null;
}
function pair(s) { return String(s || "").split(/\s*[x×X]\s*/).map(function (p) { return ft(p); }).filter(function (n) { return n != null; }); }
function list(s) {
return String(s || "").split(/\s*[;,]\s*/).map(function (p) { return ft(p); }).filter(function (n) { return n != null; });
}
function size(s) {
s = String(s || "").replace(/[″”“]/g, '"');
if (/^\s*\?/.test(s) || !s.trim()) return null;
var ply = 1, m;
if ((m = s.match(/^\s*\((\d+)\)\s*/))) { ply = +m[1]; s = s.slice(m[0].length); }
else if ((m = s.match(/^\s*double\s+/i))) { ply = 2; s = s.slice(m[0].length); }
else if ((m = s.match(/^\s*triple\s+/i))) { ply = 3; s = s.slice(m[0].length); }
else if ((m = s.match(/^\s*(\d+)-(?=\d+\s*"?\s*x)/)) && +m[1] < 7) { ply = +m[1]; s = s.slice(m[0].length); }
if ((m = s.match(/\b(W\d+)\s*x\s*(\d+(?:\.\d+)?)/i))) return { ply: ply, mat: (m[1] + "x" + m[2]).toUpperCase().replace("X", "x"), steel: +m[2] };
if ((m = s.match(/(\d+(?:[\s-]\d+\/\d+)?)\s*"?\s*x\s*(\d+(?:[\s-]\d+\/\d+)?)/i))) {
var a = m[1].replace("-", " "), b = m[2].replace("-", " ");
if (/LVL|PSL|LSL|gang/i.test(s) || /\//.test(a)) return { ply: ply, mat: a + '"x' + b + '" LVL', lvl: 1, deep: ft(b + '"') * 12 };
if (/TJI|i-?joist|BCI|LPI/i.test(s)) return { ply: ply, mat: s.trim(), eng: 1 };
return { ply: ply, mat: a + "x" + b, wide: +a, deep: +b };
}
return { ply: ply, mat: s.trim(), odd: 1 };
}
function pitch(s) { var m = String(s || "").match(/(\d+(?:\.\d+)?)\s*[:\/]\s*12/); return m ? Math.sqrt(1 + Math.pow(m[1] / 12, 2)) : null; }
function up(n) { return Math.ceil(n - 1e-6); }
function even(n) { return Math.max(8, Math.ceil((n - 0.02) / 2) * 2); }   // next even length the yard sells
function r1(n) { return Math.round(n * 10) / 10; }
function fmt(n) { return (Math.abs(n) >= 100 ? Math.round(n) : r1(n)).toLocaleString("en-US"); }
function norm(s) { return String(s || "").toUpperCase().replace(/\(NOT LABELED\)|UNFINISHED|\bACCESS\b/g, "").replace(/\s+/g, " ").trim(); }
var PRECUT = [[92.625, '92 5/8"'], [104.625, '104 5/8"'], [116.625, '116 5/8"']];
var TRADES = [
["site", "Site work"], ["conc", "Concrete"], ["frame", "Lumber and framing"], ["win", "Windows and outside doors"], ["roof", "Roof"],
["ext", "Siding and outside trim"], ["plumb", "Plumbing and gas"], ["elec", "Electric"], ["hvac", "Heating and cooling"], ["ins", "Insulation"], ["dry", "Drywall"],
["floor", "Hardwood floors"], ["carpet", "Carpet"], ["tile", "Tile"], ["trim", "Inside doors and trim"], ["paint", "Paint"]
];
var WASTE = { site: 0, conc: 5, frame: 10, win: 0, roof: 10, ext: 10, plumb: 0, elec: 0, hvac: 0, ins: 5, dry: 12, floor: 10, carpet: 10, tile: 10, trim: 10, paint: 0 };
var INCL = { site: 1, conc: 1, frame: 0, win: 0, roof: 0, ext: 0, plumb: 1, elec: 1, hvac: 1, ins: 1, dry: 1, floor: 0, carpet: 1, tile: 0, trim: 0, paint: 1 };
var KINDS = { tt3: "triple glass, opens", fx3: "triple glass, fixed", ttf3: "triple glass, fixed middle, sides open", cs2: "double glass, opens", fx2: "double glass, fixed", ttf2: "double glass, fixed middle, sides open", bw: "basement escape window", sky: "skylight",
fr: "front door", fd: "outside door", sl: "sliding patio door", gd: "garage door", in: "solid core", ing: "solid core, frosted glass", in2: "double door, solid core", ing2: "double door, frosted glass", fire: "fire-rated" };
var NEAR = { tt3: ["ttf3"], ttf3: ["tt3"], fx3: ["tt3"], cs2: ["ttf2"], ttf2: ["cs2"], fx2: ["cs2"], fd: ["fr"], fr: ["fd"], ing: ["in"], in: ["ing"], in2: ["ing2"], ing2: ["in2"], fire: ["in"] };
function inch2(w, h) { return Math.round(w) + '" \u00d7 ' + Math.round(h) + '"'; }
function compute(recs, set) {
set = set || {};
var C = set.c || {}, W = Object.assign({}, WASTE, set.w || {}), SYS = set.sys || {}, FLR = set.floor || {}, FOAM = set.foam || {}, INON = set.ins || {};
var byId = {}, T = {}, out = {}, warn = [], used = {}, cur = null;
recs.forEach(function (r) { byId[r.id] = r; (T[r.type] || (T[r.type] = [])).push(r); });
function all(t) { return T[t] || []; }
function g(r, k) { return r && r.f[k] ? r.f[k].v : ""; }
function pre(r) { return r.id.split("-")[0]; }
function lvl(r) { return g(r, "level") || (/^L\d/.test(pre(r)) ? pre(r) : ""); }
function mark(r, k, miss, assumed, label) {
var key = r.id + "." + k;
if (cur) cur[key] = 1;
if (!used[key]) used[key] = { id: r.id, k: k, miss: !!miss, a: assumed, label: label || "" };
return key;
}
function V(r, k, how, def, label) {
var raw = g(r, k), n = how === "n" ? num(raw) : ft(raw, how);
if (/^\s*(\?|ASK)/.test(raw) || raw === "" || n == null) {
if (def == null) return null;
mark(r, k, 1, def, label);
return def;
}
mark(r, k);
return n;
}
function N(r, label) { return g(r, "count") === "" ? 1 : V(r, "count", "n", 1, label || "how many"); }
function track(fn) { var was = cur, me = {}; cur = me; var v = fn(); cur = was; if (was) Object.keys(me).forEach(function (k) { was[k] = 1; }); return { v: v, s: me }; }
function ans(re, id) {
var q = all("ASK").filter(function (r) {
if (!re.test(g(r, "question"))) return false;
return !id || g(r, "affects").split(",").map(function (s) { return s.trim(); }).indexOf(id) >= 0;
})[0];
if (!q) return null;
return { id: q.id, v: g(q, "answer") || g(q, "default"), done: !!g(q, "answer") };
}
TRADES.forEach(function (t) { out[t[0]] = { key: t[0], name: t[1], lines: [], choices: [], notes: [] }; });
function line(trade, key, name, o) {
var L = { trade: trade, key: key, name: name, unit: o.unit, pk: o.pk || key, how: o.how || "", net: 0, parts: [], src: {}, w: o.waste === false ? 0 : (o.waste != null ? o.waste : W[trade]), each: !!o.each, opt: !!o.opt, lum: !!o.lum, info: !!o.info };
L.add = function (r, what, q, s) {
if (!q && q !== 0) return L;
L.net += q;
L.parts.push([r ? r.id : "", what, q]);
if (s) Object.keys(s).forEach(function (k) { L.src[k] = 1; });
return L;
};
return L;
}
function put(L, always) {
if (!always && !(L.net > 0)) return null;
L.qty = L.net * (1 + L.w / 100);
if (L.each) L.qty = up(L.qty); else L.qty = Math.round(L.qty * 10) / 10;
out[L.trade].lines.push(L);
return L;
}
function choice(trade, key, label, opts, def, from) {
var v = C[key] != null ? C[key] : def;
if (opts && !opts.some(function (o) { return String(o[0]) === String(v); })) v = def;
out[trade].choices.push({ key: key, label: label, opts: opts, v: v, def: def, from: from || "", mine: C[key] != null });
return v;
}
var rooms = all("ROOM").map(function (r) {
return { r: r, level: lvl(r), name: norm(g(r, "name")), kind: g(r, "kind"), fin: g(r, "finished"), wet: g(r, "wet") === "Y", note: g(r, "note") };
});
var byLevel = {};
rooms.forEach(function (x) { (byLevel[x.level] || (byLevel[x.level] = [])).push(x); });
Object.keys(byLevel).forEach(function (l) {
var rs = byLevel[l];
if (rs.length < 3) return;
var A = rs.map(function (x) { return num(g(x.r, "area")) || 0; }), big = Math.max.apply(null, A), rest = A.reduce(function (s, n) { return s + n; }, 0) - big;
var i = A.indexOf(big);
if (rest > big * 0.7 && rs.filter(function (x) { return pre(x.r) !== pre(rs[i].r); }).length === rs.length - 1) {
rs[i].skip = true;
warn.push({ k: "twice", level: l, name: rs[i].name, id: rs[i].r.id });
}
});
rooms = rooms.filter(function (x) { return !x.skip; });
var bsmtAns = ans(/basement finished/i);
rooms.forEach(function (x) { if (x.fin === "ASK") x.fin = bsmtAns && /^fin/i.test(bsmtAns.v) ? "Y" : "N"; });
function room(level, name) {
var n = norm(name);
if (!n) return null;
var c = rooms.filter(function (x) { return !level || x.level === level; });
return c.filter(function (x) { return x.name === n; })[0] || c.filter(function (x) { return x.name.indexOf(n) === 0 || n.indexOf(x.name) === 0; })[0] || null;
}
function rArea(x) { return track(function () { return V(x.r, "area", "n", 0, x.name) || 0; }); }
var levels = all("LEVEL").map(function (r) { return { r: r, level: g(r, "name").match(/\bL\d\b/) ? g(r, "name").match(/\bL\d\b/)[0] : pre(r) }; });
var extAns = ans(/wall system for exterior/i), sipHouse = extAns && /sip/i.test(extAns.v);
var extSys = choice("frame", "extSys", "Outside walls when the plan doesn't say", [["2x6", "2x6 studs"], ["2x4", "2x4 studs"], ["sip", "SIP panels"]], sipHouse ? "sip" : /sip/i.test(g(all("PROJECT")[0], "wall_system")) ? "sip" : "2x6", extAns && extAns.id);
var studAns = {};
all("ASK").forEach(function (q) { if (/stud size/i.test(g(q, "question"))) studAns[pre(q)] = { id: q.id, v: g(q, "answer") || g(q, "default") }; });
var intSys = choice("frame", "intSys", "Inside walls when the plan doesn't say", [["2x4", "2x4 studs"], ["2x6", "2x6 studs"]], "2x4");
var usualHt = {};   // the usual printed wall height of each floor, for walls with no height
all("WALL").forEach(function (r) { var h = ft(g(r, "ht")), l = lvl(r); if (h && /int|ext/.test(g(r, "kind"))) { usualHt[l] = usualHt[l] || {}; usualHt[l][h] = (usualHt[l][h] || 0) + 1; } });
Object.keys(usualHt).forEach(function (l) { var u = usualHt[l]; usualHt[l] = +Object.keys(u).sort(function (a, b) { return u[b] - u[a]; })[0]; });
var walls = all("WALL").map(function (r) {
var w = { r: r, id: r.id, level: lvl(r), kind: g(r, "kind"), a: g(r, "side_a"), b: g(r, "side_b"), plumb: g(r, "plumbing") === "Y", bearing: g(r, "bearing") === "Y", opens: [] };
var printed = g(r, "system").toLowerCase(), s = printed;
w.outside = w.kind === "ext" || w.kind === "knee" || w.kind === "garage_sep";
if (!/^(2x\d+|sip|icf|cmu)/.test(s)) {
var q = studAns[pre(r)], thick = ft(g(r, "thick"), "in");
if (w.outside) s = w.a === "GARAGE" || /PATIO|PORCH|ENTRY/i.test(w.a) ? "2x6" : extSys;
else if (q && q.v) s = /2x6 at plumb/i.test(q.v) ? (w.plumb ? "2x6" : "2x4") : ((q.v.match(/2x\d/) || [])[0] || intSys);
else if (thick && Math.abs(thick * 12 - 6.5) < 0.3) s = "2x6";
else s = intSys;
}
w.def = s;
w.sys = SYS[r.id] || s;
w.printed = printed;
var geo = track(function () { return { len: V(r, "len", "", 0, "wall length"), ht: V(r, "ht", "", usualHt[lvl(r)] || 8.08, "wall height") }; });
w.len = geo.v.len; w.ht = geo.v.ht; w.s = geo.s;
w.sp = num(g(r, "spacing")) || 16;
return w;
});
var wById = {};
walls.forEach(function (w) { wById[w.id] = w; });
var lvHt = {};   // the usual plate height of each level
walls.forEach(function (w) { if (w.kind === "int" || w.kind === "ext") { var h = lvHt[w.level] || (lvHt[w.level] = {}); h[w.ht] = (h[w.ht] || 0) + w.len; } });
Object.keys(lvHt).forEach(function (l) { var h = lvHt[l]; lvHt[l] = +Object.keys(h).sort(function (a, b) { return h[b] - h[a]; })[0]; });
var winH = choice("win", "winH", "Window height to assume until you enter it", [[4, "4 ft"], [5, "5 ft"], [6, "6 ft"]], 5);
var opens = all("OPEN").map(function (r) {
var o = { r: r, id: r.id, level: lvl(r), kind: g(r, "kind"), room: g(r, "room"), ext: g(r, "ext") === "Y", mark: g(r, "mark"), header: g(r, "header"), n: num(g(r, "count")) || 1, note: g(r, "note"), typ: g(r, "type") };
o.no = g(r, "no"); o.oid = g(r, "ot"); o.place = g(r, "oplace"); o.what = g(r, "owhat");      // from his order, when there is one
if (!o.no && /^[A-Z]{1,3}[- ]?\d{1,3}[A-Z]?$/.test(o.mark)) o.no = o.mark;                   // the number on the plan (W12), not a size (2868)
var win = o.kind === "window" || o.kind === "skylight";
if (/scuttle|attic access|hatch/i.test(o.mark + " " + o.note.slice(0, 30))) o.hatch = true;
var qn = win && (o.note.match(/\b\w+-Q\d+\b/) || [])[0], qa = win && g(r, "h") === "?" ? ans(/size of/i, r.id) || (qn && byId[qn] && /size of/i.test(g(byId[qn], "question")) ? { id: qn, v: g(byId[qn], "answer") || g(byId[qn], "default") } : null) : null, sz = qa ? pair(qa.v.replace(/^[^\d]*/, "")) : [];
var d = track(function () {
if (sz.length === 2) return { w: sz[0], h: sz[1] };
return { w: V(r, "w", "in", win ? 3 : 3, "width"), h: V(r, "h", "in", win ? +winH : 8, "height") };
});
o.w = d.v.w; o.h = d.v.h; o.s = d.s;
o.sf = o.w * o.h * o.n;
var ids = g(r, "wall").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
o.walls = ids.map(function (id) { return wById[id]; }).filter(Boolean);
o.walls.forEach(function (w) { w.opens.push({ o: o, sf: o.sf / o.walls.length }); });
return o;
}).filter(function (o) { return !o.hatch; });
var glass2 = false, importTax = false;
function kindOf(o, rated) {
if (o.oid) return o.oid;
if (o.kind === "window") {
if (o.level === "L0") return "bw";
var a = /fixed|picture/i.test(o.typ) ? "fx" : o.w >= 7 ? "ttf" : glass2 ? "cs" : "tt";
return a + (glass2 ? "2" : "3");
}
return o.kind === "skylight" ? "sky" : o.kind === "patio_door" ? "sl" : o.kind === "garage_door" ? "gd" : o.ext ? (o.w * o.n >= 5 ? "fr" : "fd") : rated ? "fire" : o.n === 2 ? "in2" : "in";
}
function roomIn(lv, name) {       // MASTER BATH → Master bath, BATH in the basement → Basement bath
var q = String(name || "").replace(/\(not labeled\)|UNFINISHED/gi, "").replace(/\s+/g, " ").trim().toLowerCase().replace(/\bpwd\b/, "powder room").replace(/\bwc\b/, "toilet room").replace(/^(linen|walk-in) \((\w+)\)$/, "$2 $1").replace(/\bbr(\d)\b/, "bedroom $1");
if (lv === "L0" && !/basement/.test(q)) q = "basement " + q;
return q.charAt(0).toUpperCase() + q.slice(1);
}
function openLine(D, trade, o, rated) {
var k = kindOf(o, rated), pair = o.n === 2 && !o.oid && /^(fr|in2)$/.test(k), one = o.oid || pair, n = one ? 1 : o.n;
var w = Math.round((ft(g(o.r, "ow"), "in") || o.w * (pair ? 2 : 1)) * 12), h = Math.round((ft(g(o.r, "oh"), "in") || o.h) * 12);
var known = Object.keys(o.s).every(function (x) { return !used[x].miss; }), sz = inch2(w, h), what = o.what || KINDS[k] || k, place = o.place || roomIn(o.level, o.room);
var key = o.no ? "o:" + o.id : "w:" + k + ":" + w + "x" + h, nm = { window: "Window", patio_door: "Patio door", garage_door: "Garage door", door: o.ext ? "Outside door" : "Inside door", skylight: "Skylight" }[o.kind];
var X = D[key];
if (!X) {
X = D[key] = line(trade, key, o.no ? o.no + " \u00b7 " + place : nm + " " + (known ? sz : Math.round(w) + '" \u00d7 ?'), { unit: "each", each: 1, waste: 0, pk: g(o.r, "opk") || "op:" + k + ":" + w + "x" + h, how: known ? "" : "The height is not on the plan. Enter it and the size fills in" });
X.sub = (o.no ? sz + ", " : "") + what; X.sf = w * h / 144; X.no = o.no; X.kind = k; X.notax = !importTax && k !== "bw";
X.grp = k === "bw" ? "obw" : o.kind === "window" || o.kind === "skylight" ? "ow" : k === "gd" ? "og" : o.ext ? "od" : "oi";
if (o.oid && rated && k !== "fire") X.flag = "rated"; else if (o.oid && /louver/i.test(o.note + o.mark) && !/louver/i.test(what)) X.flag = "louver";
}
X.add(o.r, o.level + " " + o.room + ((o.no || pair) && (o.w * 12 !== w || o.h * 12 !== h || o.n > 1) ? ", on the plan " + (o.n > 1 ? o.n + " × " : "") + inch2(o.w * 12, o.h * 12) : ""), n, o.s);
return X;
}
function putOpens(D) {
var ord = ["ow", "obw", "od", "og", "oi"];
Object.keys(D).map(function (k) { return D[k]; }).sort(function (a, b) { return ord.indexOf(a.grp) - ord.indexOf(b.grp) || (a.no ? 0 : 1) - (b.no ? 0 : 1) || a.name.localeCompare(b.name, "en", { numeric: true }); }).forEach(function (L) { put(L); });
}
function taxChoice(t) { importTax = String(choice(t, "winTax", "Sales tax on windows and doors", [["0", "Already in the price"], ["1", "Add it"]], "0")) === "1"; }
function openSf(w, s) { return w.opens.reduce(function (t, x) { if (s) Object.keys(x.o.s).forEach(function (k) { s[k] = 1; }); return t + x.sf; }, 0); }
(function () {
var t = "site", names = {
excavation: ["Dig the basement", "cu yd"], backfill: ["Backfill", "cu yd"], drain_tile: ["Drain tile", "ft"], waterproofing: ["Waterproofing", "sq ft"], dampproofing: ["Dampproofing on foundation walls", "sq ft"],
sump: ["Sump pit", "each"], radon: ["Radon system", "each"], driveway: ["Driveway", "sq ft"], walk: ["Walks", "sq ft"], patio: ["Patio", "sq ft"], retaining: ["Retaining wall", "sq ft"], grading: ["Grading", "sq ft"], utility_trench: ["Utility trench", "ft"]
};
var L = {};
out[t].choices = [];
all("SITE").forEach(function (r) {
var it = g(r, "item"), q = g(r, "qty"), note = g(r, "note");
if (/^(lot_area|footprint|overdig)$/.test(it)) return;
var u = (q.match(/\b(cy|lf|sf|system|ea)\b/) || [])[1];
if (it === "other" && u === "sf") return;                      // coverage numbers from the zoning table
if (it === "spoils") {
var n = track(function () { return V(r, "qty", "n", 0, "dirt to haul away"); });
L.haul = line(t, "haul", "Haul dirt away", { unit: "cu yd", how: "Dig minus backfill, plus 25% because loose dirt takes more room" }).add(r, g(r, "qty") + " in the ground × 1.25", n.v * 1.25, n.s);
return;
}
var d = names[it] || [note ? note.split(/[.(;]/)[0].slice(0, 60) : it.replace(/_/g, " "), u === "cy" ? "cu yd" : u === "lf" ? "ft" : u === "sf" ? "sq ft" : "each"];
var key = names[it] ? it : it + ":" + r.id, X = L[key] || (L[key] = line(t, key, d[0], { unit: d[1], pk: names[it] ? "site:" + it : "site:" + d[0], waste: it === "drain_tile" ? 5 : 0 }));
var v = track(function () { return V(r, "qty", "n", 0, d[0]); });
X.add(r, note.split(/[.;]/)[0].slice(0, 70) || "from the plan", v.v, v.s);
});
["excavation", "backfill", "haul"].concat(Object.keys(L)).forEach(function (k) { if (L[k] && !L[k].done) { L[k].done = 1; put(L[k]); } });
var G = line(t, "stone_slab", "Stone under slabs", { unit: "tons", waste: 10, how: "Slab area × stone thickness, at 1.4 tons a cubic yard" });
all("SLAB").forEach(function (r) {
var b = g(r, "base");
if (!b || /none/i.test(b)) return;
var v = track(function () { return { a: V(r, "area", "n", 0, "slab size"), d: V(r, "base", "in", 4 / 12, "stone thickness") }; });
G.add(r, g(r, "kind") + " slab: " + fmt(v.v.a) + " sq ft × " + r1(v.v.d * 12) + '"', v.v.a * v.v.d / 27 * 1.4, v.s);
});
put(G);
var dt = all("SITE").filter(function (r) { return g(r, "item") === "drain_tile"; });
if (dt.length) {
var S = line(t, "stone_tile", "Stone around the drain tile", { unit: "tons", waste: 10, how: "1 ft × 1 ft of stone along the tile, at 1.4 tons a cubic yard" });
dt.forEach(function (r) { var v = track(function () { return V(r, "qty", "n", 0, "drain tile"); }); S.add(r, fmt(v.v) + " ft", v.v / 27 * 1.4, v.s); });
put(S);
}
var ww = all("FOUND").filter(function (r) { return g(r, "kind") === "window_well"; });
if (ww.length) { var Y = line(t, "wells", "Window wells", { unit: "each", each: 1 }); ww.forEach(function (r) { var v = track(function () { return N(r); }); Y.add(r, "window wells", v.v, v.s); }); put(Y); }
var dw = ans(/driveway/i);
if (dw && !L.driveway) out[t].notes.push({ k: "driveway", v: dw.v });
out[t].basis = { n: L.excavation ? L.excavation.net : 0, unit: "cu yd dug" };
})();
(function () {
var t = "conc", F = all("FOUND"), base = { found: 0 };
var psiF = 3000, hts = {};
all("SPEC").forEach(function (r) { if (g(r, "topic") === "concrete_psi" && !/porch|garage|slab|exterior/i.test(g(r, "value"))) psiF = num(g(r, "value")) || psiF; });
F.forEach(function (r) { var k = g(r, "kind"), h = ft(g(r, "ht")); if (h) { hts[k] = hts[k] || {}; hts[k][h] = (hts[k][h] || 0) + 1; } });
function usual(k) { var h = hts[k] || hts.wall || {}; return +Object.keys(h).sort(function (a, b) { return h[b] - h[a]; })[0] || 8; }
var foot = line(t, "conc_foot", "Footings", { unit: "cu yd", pk: "conc:" + psiF, how: "Length × width × thickness" });
var wall = line(t, "conc_wall", "Foundation walls", { unit: "cu yd", pk: "conc:" + psiF, how: "Length × height × thickness, minus window openings" });
var wallLf = line(t, "x", "", { unit: "ft" }), forms = line(t, "forms", "Wall forms (both sides)", { unit: "sq ft", waste: 0, info: 1, how: "Wall length × height × 2. For checking a sub's price, not a purchase" });
F.forEach(function (r) {
var k = g(r, "kind");
if (k === "footing" || k === "pad" || k === "pier") {
var v = track(function () {
var p = pair(g(r, "len")), n = N(r);
if (p.length === 2) { mark(r, "len"); return p[0] * p[1] * V(r, "thick", "in", 1, "footing thickness") * n; }
return V(r, "len", "", 0, "footing length") * V(r, "width", "in", 20 / 12, "footing width") * V(r, "thick", "in", 10 / 12, "footing thickness") * n;
});
foot.add(r, (k === "footing" ? "footing " : k + " ") + g(r, "len") + (g(r, "width") ? " × " + g(r, "width") : "") + " × " + g(r, "thick"), v.v / 27, v.s);
} else if (/wall|pilaster|grade_beam/.test(k)) {
if (g(r, "len") === "?") { track(function () { V(r, "len", "", 0, "foundation wall length"); }); wall.add(r, "length missing: " + (g(r, "note").split(";")[0] || k).slice(0, 60), 0, track(function () { V(r, "len", "", 0, "foundation wall length"); }).s); return; }
var hk = k === "pilaster" ? "frost_wall" : k, w = track(function () {
var n = N(r);
var len = V(r, "len", "", 0, "foundation wall length"), th = k === "pilaster" ? V(r, "width", "in", 8 / 12) : 1, tk = V(r, "thick", "in", 10 / 12, "foundation wall thickness"), h = V(r, "ht", "", usual(hk), "foundation wall height");
return { cf: len * n * tk * th * h, lf: len * n, sf: len * n * h };
});
wall.add(r, (k === "wall" ? "wall " : k.replace("_", " ") + " ") + g(r, "len") + (g(r, "count") && g(r, "count") !== "1" ? " × " + g(r, "count") : "") + " × " + (g(r, "ht") || "?") + " high × " + g(r, "thick"), w.v.cf / 27, w.s);
if (k !== "pilaster") { wallLf.add(r, "", w.v.lf, w.s); forms.add(r, g(r, "len") + " × " + (g(r, "ht") || "?"), w.v.sf * 2, w.s); }
}
});
var FW = {}; F.forEach(function (r) { FW[r.id] = r; });
all("OPEN").forEach(function (r) {
var ids = g(r, "wall").split(",").map(function (s) { return s.trim(); }).filter(function (id) { return FW[id]; });
var o = opens.filter(function (x) { return x.id === r.id; })[0];
if (ids.length && o) wall.add(r, "minus " + o.n + " window opening" + (o.n > 1 ? "s" : ""), -o.sf * (ft(g(FW[ids[0]], "thick"), "in") || 10 / 12) / 27, o.s);
});
put(foot); put(wall); put(forms);
var mixes = {}, mesh = line(t, "mesh", "Wire mesh", { unit: "sq ft", waste: 10, how: "Slabs that call for mesh, plus overlap" }), poly = line(t, "poly", "Plastic under slabs (vapor barrier)", { unit: "sq ft", waste: 15, how: "Slab area plus 15% for overlaps" });
var pex = line(t, "pex", "Radiant heat tubing", { unit: "ft", waste: 5, how: "1 ft of tubing per sq ft (tubes 12\" apart)" }), foamS = {}, slabSf = 0;
var qRad = ans(/radiant slab|radiant/i);
all("SLAB").forEach(function (r) {
var k = g(r, "kind"), v = track(function () { return { a: V(r, "area", "n", 0, k + " slab size"), t: V(r, "thick", "in", /stoop/.test(k) ? 6 / 12 : 4 / 12, k + " slab thickness") }; });
var p = num(g(r, "psi")) || (/garage|porch|stoop|patio|driveway|walk/.test(k) ? 3500 : psiF), air = g(r, "air") === "Y" || /garage|porch|stoop|patio|driveway|walk/.test(k);
var mk = p + (air ? "air" : ""), M = mixes[mk] || (mixes[mk] = line(t, "conc_slab_" + mk, "Slabs, " + p + " psi" + (air ? " with air (outside and garage)" : ""), { unit: "cu yd", pk: "conc:" + mk, how: "Area × thickness" }));
M.add(r, k + " slab: " + fmt(v.v.a) + " sq ft × " + r1(v.v.t * 12) + '"', v.v.a * v.v.t / 27, v.s);
slabSf += v.v.a;
if (/mesh|wwf|w\.w\.f/i.test(g(r, "reinf"))) mesh.add(r, k + " slab", v.v.a, v.s);
if (g(r, "vapor") && !/none/i.test(g(r, "vapor"))) poly.add(r, k + " slab, " + g(r, "vapor"), v.v.a, v.s);
var ins = g(r, "insul");
if (ins && !/none|^no\b/i.test(ins)) {
var qa = ans(new RegExp(k + " slab.*(insulation|r-10)", "i")), off = qa && /^(none|no|neither)\b/i.test(qa.v);
var on = choice(t, "foam_" + k, "Foam under the " + k + " slab", [["Y", "Yes"], ["N", "No"]], off ? "N" : "Y", qa && qa.id);
if (on === "Y") {
var nm = 'Foam board under slabs, 2" (R-10)', fl = foamS.a || (foamS.a = line(t, "slabfoam", nm, { unit: "sq ft", waste: 5, how: "Slab area" }));
fl.add(r, k + " slab", v.v.a, v.s);
}
}
var rad = /radiant|pex/i.test(ins + g(r, "note") + g(r, "reinf")), where = qRad ? qRad.v : "";
if (rad || (qRad && /both|basement|garage/i.test(where) && /basement|garage/.test(k))) {
var def = !qRad ? "Y" : /both/i.test(where) || new RegExp(k, "i").test(where) ? "Y" : "N";
if (choice(t, "pex_" + k, "Radiant heat in the " + k + " slab", [["Y", "Yes"], ["N", "No"]], def, qRad && qRad.id) === "Y") pex.add(r, k + " slab", v.v.a, v.s);
}
});
Object.keys(mixes).sort().forEach(function (k) { put(mixes[k]); });
var spec = all("SPEC").concat(F).map(function (r) { return (g(r, "value") + " " + g(r, "rebar")); }).filter(function (s) { return /#\d/.test(s); }).join(" ; ");
var m5 = spec.match(/(\d)\s*-?\s*#(\d)\s*(?:bars?\s*)?(?:continuous\s*)?(?:cont\.?\s*)?top\s*(?:&|and)\s*bottom/i), mid = /one #4|1-#4|mid/i.test(spec) && /#4/.test(spec);
var nWall = +choice(t, "bars", "Rebar rows along foundation walls", [[0, "None"], [2, "2 rows"], [3, "3 rows"], [4, "4 rows"], [5, "5 rows"], [6, "6 rows"]], m5 ? Math.min(6, 2 * m5[1] + (mid ? 1 : 0)) : 4, m5 ? "plan" : "");
var nFoot = +choice(t, "fbars", "Rebar rows in footings", [[0, "None"], [2, "2 rows"], [3, "3 rows"]], 0);
var bar = line(t, "rebar", "Rebar (#5)", { unit: "ft", waste: 10, how: "Rows × wall length, plus overlaps" });
if (nWall) bar.add(null, nWall + " rows × " + fmt(wallLf.net) + " ft of foundation wall", nWall * wallLf.net, wallLf.src);
if (nFoot) { var fl = 0, fs = {}; F.forEach(function (r) { if (g(r, "kind") === "footing") { var v = track(function () { return V(r, "len", "", 0); }); fl += v.v; Object.assign(fs, v.s); } }); bar.add(null, nFoot + " rows × " + fmt(fl) + " ft of footing", nFoot * fl, fs); }
put(bar); put(mesh); put(poly); if (foamS.a) put(foamS.a); put(pex);
var bolts = line(t, "bolts", "Anchor bolts", { unit: "each", each: 1, waste: 5, how: "1 every 4 ft of sill, plus 1 per wall piece" });
sills().forEach(function (s) { bolts.add(s.r, fmt(s.lf) + " ft of sill ÷ 4", s.lf / 4, s.s); });
if (bolts.net) bolts.add(null, "1 extra per foundation wall piece", wallLf.parts.length, {});
put(bolts);
var pours = out[t].lines.filter(function (l) { return l.unit === "cu yd"; }), cy = pours.reduce(function (s, l) { return s + l.qty; }, 0);
if (cy > 0) {
var fuel = line(t, "fuel", "Fuel charge, per truck", { unit: "each", each: 1, waste: 0, how: "Trucks of 10 yards, counted pour by pour" }), low = line(t, "shortload", "Short-load charge", { unit: "each", each: 1, waste: 0, opt: 1, how: "Pours where the last truck brings less than 6 yards. Plants charge extra for a small load" });
pours.forEach(function (l) { var rest = l.qty % 10; fuel.add(null, l.name + ", " + fmt(l.qty) + " cu yd", up(l.qty / 10), {}); if (rest > 0.05 && rest < 6) low.add(null, l.name + ": the last truck brings " + r1(rest) + " yd", 1, {}); });
[["foot", "Conveyor or pump, footings", foot], ["wall", "Conveyor or pump, walls", wall]].forEach(function (x) { if (x[2].qty > 0) charge(line(t, "pump:" + x[0], x[1], { unit: "each", each: 1, waste: 0, how: "One time per pour" }).add(null, "1 pour", 1, {})); });
if (slabSf) charge(line(t, "pump:slab", "Conveyor or pump, basement slab", { unit: "each", each: 1, waste: 0, how: "One time per pour" }).add(null, "1 pour", 1, {}));
charge(fuel); charge(low);
if (choice(t, "winter", "Pouring in cold weather", [["N", "No"], ["Y", "Yes"]], "N") === "Y") charge(line(t, "winter", "Winter charge, hot water and additives", { unit: "yards", waste: 0, how: "Every yard poured in the cold months" }).add(null, "all concrete", cy, {}));
}
function charge(L) { L.grp = "fees"; put(L); }
out[t].basis = { n: cy, unit: "cu yd of concrete" };
out[t].facts = [["trucks", pours.reduce(function (s, l) { return s + up(l.qty / 10); }, 0)], ["yards", cy]];
})();
function sills() {
return all("STRUCT").filter(function (r) { return g(r, "kind") === "sill_plate" && !(/^L0/.test(pre(r))); }).map(function (r) {
var v = track(function () { return V(r, "len", "", 0, "sill length") * N(r); });
return { r: r, lf: v.v, s: v.s, size: size(g(r, "size")) };
});
}
var stickArea = { n: 0, s: {} };
(function () {
var t = "frame", P = {}, qa;
function item(key, name, unit, o) { return P[key] || (P[key] = line(t, key, name, Object.assign({ unit: unit, each: unit !== "ft" && unit !== "sq ft", lum: 1 }, o || {}))); }
function pcs(mat, len, note) { return item("lum:" + mat + "x" + len, mat + " × " + len + "'", "pcs", { pk: "lum:" + mat + "x" + len, how: note || "" }); }
var grp = {};
function sec(L, g0) { if (!L.grp) L.grp = g0; return L; }
walls.forEach(function (w) {
if (!/^2x\d/.test(w.sys) || !w.len) return;
var mat = w.sys.match(/^2x\d+/)[0], need = w.ht * 12 - 4.5;
if (w.kind === "found" || (w.level === "L0" && w.kind === "int")) w.pt = true;
var pc = PRECUT.filter(function (p) { return p[0] >= need - 0.3; })[0];
var cut = need > 0 ? Math.floor(92.625 / (need + 0.125)) : 1;   // knee walls: 2 or more studs out of one 92 5/8"
var L = cut > 1 ? sec(item("stud:" + mat + ":92.625", mat + ' studs, 92 5/8"', "pcs", { pk: "stud:" + mat + ":92.625", how: "1 every " + w.sp + "\", 1 more per wall, 4 more per door or window. Short walls: several studs cut from one" }), "walls")
: pc && w.ht > 6 ? sec(item("stud:" + mat + ":" + pc[0], mat + " studs, " + pc[1], "pcs", { pk: "stud:" + mat + ":" + pc[0], how: "1 every " + w.sp + "\", 1 more per wall, 4 more per door or window" }), "walls")
: sec(pcs(mat, even(need / 12), "Studs for tall walls: 1 every " + w.sp + "\", 1 more per wall, 4 more per opening"), "walls");
var nOpen = w.opens.reduce(function (s, x) { return s + 1 / Math.max(1, x.o.walls.length); }, 0), n = Math.ceil(w.len * 12 / w.sp - 0.01) + 1 + 4 * nOpen;
L.add(w.r, w.a + (w.b && w.b !== "OUTSIDE" ? " / " + w.b : "") + ": " + g(w.r, "len") + (nOpen ? ", " + Math.round(nOpen) + " opening" + (nOpen > 1 ? "s" : "") : "") + (cut > 1 ? ", " + cut + " studs from each" : ""), cut > 1 ? n / cut : n, w.s);
var plates = sec(item("plate:" + mat, mat + " × 16' for plates", "pcs", { pk: "lum:" + mat + "x16", how: "Bottom plate and double top plate, in 16 ft pieces" }), "walls");
plates.add(w.r, g(w.r, "len") + " × " + (w.pt || onSill(w) ? 2 : 3), w.len * (w.pt || onSill(w) ? 2 : 3) / 16, w.s);
if (w.pt) sec(item("pt:" + mat, mat + " × 16' treated (on concrete)", "pcs", { pk: "pt:" + mat + "x16", how: "Bottom plates on the basement slab, in 16 ft pieces" }), "walls").add(w.r, g(w.r, "len"), w.len / 16, w.s);
if (w.kind === "ext" || w.kind === "knee") { stickArea.n += w.len * w.ht; Object.assign(stickArea.s, w.s); stickArea.w = (stickArea.w || []).concat(w); }
});
function onSill(w) { return w.a === "GARAGE" && w.kind === "ext"; }   // garage walls stand on the treated sill
var bs = track(function () {
return levels.reduce(function (q, x) { return q + (x.level !== "L0" && num(g(x.r, "sf_plan")) ? V(x.r, "sf_plan", "n", 0, "floor size") : 0); }, 0) + rooms.reduce(function (q, x) { return q + (x.kind === "garage" && num(g(x.r, "area")) ? V(x.r, "area", "n", 0, "garage size") : 0); }, 0);
});
if (bs.v) sec(item("block2x4", "2x4 × 16' for blocking, nailers, soffits and bracing", "pcs", { pk: "lum:2x4x16", how: "Half a foot of 2x4 per sq ft of floor. On the last house the yard's quote and your invoices both came to about that" }), "beams").add(null, fmt(bs.v) + " sq ft of floor with garage × 0.5 ft", bs.v * 0.5 / 16, bs.s);
walls.forEach(function (w) {
if (!/^2x\d/.test(w.sys) || !w.len || !(w.kind === "ext" || w.kind === "knee") || onSill(w) || /PATIO|PORCH|ENTRY/i.test(w.a)) return;
var m2 = w.sys.match(/^2x\d+/)[0];
sec(item("block:" + m2, m2 + " × 16' for window sills, short studs and blocking in outside walls", "pcs", { pk: "lum:" + m2 + "x16", how: "3 ft per ft of outside wall, from the yard's quote for the last house as a 2x6 house" }), "walls").add(w.r, w.a + ": " + g(w.r, "len") + " × 3", w.len * 3 / 16, w.s);
});
sills().forEach(function (s) {
var mat = s.size && s.size.wide ? s.size.mat : "2x6", q = ans(/sill plate/i, s.r.id);
if (q && /supplied by|by the sip|manufacturer/i.test(q.v)) { out[t].notes.push({ k: "sill", v: q.v, id: q.id, lf: s.lf }); }
else { if (q && size(q.v) && size(q.v).wide) mat = size(q.v).mat; sec(item("pt:" + mat, mat + " × 16' treated (on concrete)", "pcs", { pk: "pt:" + mat + "x16", how: "In 16 ft pieces" }), "sill").add(s.r, "sill, " + fmt(s.lf) + " ft", s.lf / 16, s.s); }
sec(item("sealer", "Sill sealer, 50 ft rolls", "rolls", { how: "Under the sills" }), "sill").add(s.r, fmt(s.lf) + " ft", s.lf / 50, s.s);
});
var sip = {};
walls.forEach(function (w) {
if (w.sys !== "sip" || !w.len) return;
var q = ans(/sip panel/i), th = q && (q.v.match(/^\s*[\d\s\/]+"/) || [])[0] || g(w.r, "thick");
var L = sip.a || (sip.a = line(t, "sip", "SIP wall panels" + (th && th !== "?" ? ", " + th.trim() : ""), { unit: "sq ft", waste: 0, how: "Wall length × height. Openings are not taken off: panels are cut from full sheets" }));
L.add(w.r, w.a + ": " + g(w.r, "len") + " × " + g(w.r, "ht"), w.len * w.ht, w.s);
L.ws = (L.ws || []).concat(w); L.inch = (ft(th, "in") || 6.5 / 12) * 12;
});
if (sip.a && choice(t, "sipLum", "Lumber inside the SIP panels", [["with", "Comes with the panels"], ["buy", "I buy it"]], "with") === "buy") {
var core = sip.a.inch - 1, sm = core > 8.5 ? "2x10" : core > 6.4 ? "2x8" : core > 4.6 ? "2x6" : "2x4";
var SL = sec(item("siplum:" + sm, sm + " × 16' inside SIP walls", "pcs", { pk: "lum:" + sm + "x16", how: "Top and bottom plates, and frames around windows and doors, in 16 ft pieces" }), "sip");
sip.a.ws.forEach(function (w) {
var fr = 0, s = Object.assign({}, w.s);
w.opens.forEach(function (x) { fr += 2 * (x.o.w * x.o.n + x.o.h) / x.o.walls.length; Object.assign(s, x.o.s); });
SL.add(w.r, w.a + ": plates 2 × " + g(w.r, "len") + (fr ? ", frames " + fmt(fr) + " ft" : ""), (w.len * 2 + fr) / 16, s);
});
}
var S = all("STRUCT"), slopeOf = {}, roofs = all("ROOF");
var mains = {};
S.forEach(function (r) {
if (g(r, "kind") !== "joist") return;
var z = size(g(r, "size"));
if (z && z.ply === 1) mains[g(r, "level") + z.mat] = r;
});
S.forEach(function (r) {
var k = g(r, "kind"), z = size(g(r, "size")), by = g(r, "by");
if (/truss_mfr|sip_mfr/.test(by) && k !== "truss") return;
var sp = ft(g(r, "spacing"), "in") || 16 / 12;
if (k === "joist" || k === "ceiling_joist" || k === "i_joist") {
var qz = !z ? ans(/ceiling joist|joist/i, r.id) : null;
if (qz && size(qz.v)) z = size(qz.v);
if (!z) { z = { ply: 1, mat: "2x8", wide: 2 }; track(function () { mark(r, "size", 1, "2x8", "joist size"); }); }
var kindName = k === "ceiling_joist" ? "ceiling joists" : "floor joists", main = k === "joist" && z.ply > 1 && mains[g(r, "level") + z.mat];
var ply = main ? z.ply - 1 : z.ply;
var v = track(function () {
var a = num(g(r, "area")), given = num(g(r, "count")), span = ft(g(r, "span")), len = ft(g(r, "len"));
if (given && len) { mark(r, "count"); mark(r, "len"); return { n: given * ply, len: len, txt: given + " × " + g(r, "len") }; }
if (a == null && !given) {      // main joist field without an area: take the floor's size
var lv = levels.filter(function (x) { return x.level === g(r, "level"); })[0];
a = lv ? V(lv.r, "sf_plan", "n", 0, "floor size") : 0;
if (!a) return { n: 0, len: 16, txt: "" };
} else if (a != null) mark(r, "area");
if (span) mark(r, "span");
var L = span || 15.5, n = given ? given * ply : (a / L / sp + (a > 60 ? 1 : 0)) * ply;
if (given) mark(r, "count");
return { n: n, len: L + 0.5, txt: fmt(a || 0) + " sq ft ÷ " + (span ? g(r, "span") : "16 ft pieces") + " at " + Math.round(sp * 12) + '"' + (ply > 1 ? " × " + ply : "") + (main ? " (2nd joist)" : "") };
});
if (!v.v.n) return;
var where = g(r, "location") || (k === "joist" ? g(r, "level") + " floor" : g(r, "level") + " ceiling");
if (z.eng) sec(item("ijoist:" + z.mat, z.mat, "ft", { how: "Pieces × length" }), "long").add(r, where + ": " + v.v.txt, v.v.n * even(v.v.len), v.s);
else sec(pcs(z.mat, even(v.v.len)), "long").add(r, (kindName === "floor joists" ? "floor: " : "ceiling: ") + where.slice(0, 50) + ": " + v.v.txt, v.v.n, v.s);
} else if (k === "rafter" || k === "ridge") {
var multi = list(g(r, "len")), isMember = multi.length && !num(g(r, "area"));
if (isMember) {
var nm = /hip/i.test(g(r, "location") + g(r, "note")) ? "hips" : /valley/i.test(g(r, "location") + g(r, "note")) ? "valleys" : k === "ridge" ? "ridges" : "hips and valleys";
var mt = track(function () { mark(r, "len"); if (!z) mark(r, "size", 1, "2x12", nm.replace("hips and valleys", "hip and valley").replace(/s$/, "") + " size"); return 0; }), zz = z || { ply: 1, mat: "2x12", wide: 2 };
multi.forEach(function (n) {
if (zz.lvl) lvl2(zz, n, r, nm, mt.s, 1); else sec(pcs(zz.mat, even(Math.min(n, 24)) > 24 ? 24 : even(Math.min(n, 24))), "long").add(r, nm + ": " + fmt(n) + " ft" + (z ? "" : " (size assumed 2x12)"), Math.max(1, n / 24) * zz.ply, mt.s);
});
return;
}
var loc = g(r, "location"), pf = pitch(loc) || pitch(g(r, "size")) || pitchOf(r, loc);
var rz = z, q2 = track(function () {
if (!rz) { mark(r, "size", 1, "2x8", "rafter size"); rz = { ply: 1, mat: "2x8", wide: 2 }; }
var a = V(r, "area", "n", 0, "roof area"), span = V(r, "span", "", 8, "rafter span");
var L = span * pf, over = overhang() * pf;
return { n: a * pf / sp / L + 1, len: L + over, a: a };
});
if (q2.v.a) sec(pcs(rz.mat, even(q2.v.len)), "long").add(r, "rafters: " + (loc || g(r, "level")).slice(0, 50) + ", " + fmt(q2.v.a) + " sq ft flat" + (z ? "" : " (size assumed)"), q2.v.n * rz.ply, q2.s);
} else if (k === "truss") {
var tr = track(function () { return V(r, "count", "n", 0, "how many trusses"); });
sec(item("truss:" + r.id, "Trusses" + (g(r, "span") ? ", " + g(r, "span") + " span" : "") + (g(r, "location") ? ", " + g(r, "location").slice(0, 40) : ""), "each", { waste: 0 }), "long").add(r, g(r, "size") || "trusses", tr.v, tr.s);
} else if (k === "sill_plate") { return;
} else if (k === "steel_beam") {
var sb = track(function () { return V(r, "len", "", 0, "steel beam length") * N(r); });
sec(item("steel:" + (z ? z.mat : "?"), "Steel beam " + (z ? z.mat : g(r, "size")), "ft", { waste: 0, how: "Length × count" }), "steel").add(r, g(r, "len") + (g(r, "location") ? ", " + g(r, "location").slice(0, 50) : ""), sb.v, sb.s);
} else if (k === "steel_post" || k === "column" || k === "post") {
var isSteel = /steel|⌀|dia/i.test(g(r, "size") + g(r, "material")), qp = ans(/post/i, r.id), psz = qp && (qp.v.match(/\d+x\d+/) || [])[0];
var pn = track(function () { return N(r, "how many posts"); });
sec(item("post:" + (isSteel ? "steel" : psz || g(r, "size")), isSteel ? "Steel columns" : (psz || (z && z.wide ? z.mat : g(r, "size"))) + " × 12' treated posts", "each", { waste: 0 }), isSteel ? "steel" : "beams").add(r, (g(r, "size") + (g(r, "location") ? ", " + g(r, "location") : "")).slice(0, 70), pn.v, pn.s);
} else if (/^(beam|header|girder|rim|ledger|other|blocking|hold_down|hanger)$/.test(k)) {
var txt = g(r, "size"), it = k === "header" ? "header" : k === "beam" || k === "girder" ? "beam" : k;
if (/collar tie/i.test(txt)) {
var rl = 0, rs = {}; roofs.forEach(function (x) { if (ft(g(x, "ridge"))) { var q = track(function () { return V(x, "ridge", ""); }); rl += q.v; Object.assign(rs, q.s); } });
if (rl) sec(pcs(z ? z.mat : "2x6", 8), "long").add(r, "collar ties: " + fmt(rl) + " ft of ridge ÷ " + Math.round(sp) + " ft", rl / sp + 1, rs);
return;
}
if (/lookout/i.test(txt)) {
var el = 0, es = {}; roofs.forEach(function (x) { if (ft(g(x, "eave"))) { var q = track(function () { return V(x, "eave", ""); }); el += q.v; Object.assign(es, q.s); } });
if (el) sec(pcs(z ? z.mat : "2x4", 8), "long").add(r, "soffit lookouts: " + fmt(el) + " ft of eave at " + Math.round(sp * 12) + '", ' + fmt(overhang()) + " ft each", el / sp * Math.max(1, overhang()) / 8, es);
return;
}
var multi2 = list(g(r, "len")), ct = num(g(r, "count"));
if (!z || z.odd || !multi2.length) {
var oq = track(function () { return ct || V(r, "len", "", null) || 0; });
if (oq.v) sec(item("odd:" + r.id, txt && txt !== "?" ? txt.slice(0, 60) : k, ct ? "each" : "ft", { waste: 0 }), "beams").add(r, g(r, "location") || k, oq.v, oq.s);
return;
}
if (ct && z.ply > 1 && /count is plies|\d\s*(?:runs?)?\s*x\s*\d+\s*pl(?:y|ies)/i.test(g(r, "note"))) ct = Math.max(1, Math.round(ct / z.ply));
var bm = track(function () { mark(r, "len"); if (ct) mark(r, "count"); return multi2.reduce(function (s, n) { return s + n; }, 0); });
var n1 = multi2.length > 1 ? 1 : ct || 1, label = (it === "other" ? "" : it + ": ") + (g(r, "location") || g(r, "level")).slice(0, 50) + ", " + g(r, "len") + (n1 > 1 ? " × " + n1 : "") + (z.ply > 1 ? ", " + z.ply + " thick" : "");
if (z.lvl) lvl2(z, multi2[0], r, label, bm.s, n1);
else if (z.steel) sec(item("steel:" + z.mat, "Steel beam " + z.mat, "ft", { waste: 0 }), "steel").add(r, label, bm.v * n1, bm.s);
else sec(item("lf:" + z.mat, z.mat + " × 16' for headers, beams and blocking", "pcs", { pk: "lum:" + z.mat + "x16", how: "Total feet ÷ 16" }), "beams").add(r, label + (/subfascia/i.test(txt) ? " (behind the fascia)" : ""), bm.v * n1 * z.ply / 16, bm.s);
}
});
function lvl2(z, len, r, label, s, n) {
var L = sec(item("lvl:" + z.mat, z.mat, "ft", { waste: 0, how: "Each piece rounded up to the next even length" }), "beams");
L.add(r, label, even(len + 0.25) * z.ply * n, s);
(L.cuts || (L.cuts = {}))[even(len + 0.25)] = (L.cuts[even(len + 0.25)] || 0) + z.ply * n;
}
function overhang() { var o = roofs.map(function (x) { return ft(g(x, "overhang"), "in"); }).filter(Boolean); return o.length ? o[0] : 1; }
function pitchOf(r, loc) {
var ids = (loc.match(/[A-Z]\w*-RF\d+/g) || []), ps = roofs.filter(function (x) { return !ids.length || (x.id >= ids[0] && x.id <= ids[ids.length - 1]); }).map(function (x) { return pitch(g(x, "pitch")); }).filter(Boolean);
return ps.length ? ps.reduce(function (a, b) { return a + b; }, 0) / ps.length : 1.2;
}
var hd = {};
opens.forEach(function (o) {
var w = o.walls[0];
if (o.header || !w || !/^2x/.test(w.sys) || !(w.bearing || w.kind === "ext") || w.kind === "found") return;
var total = o.w * o.n, mat = total <= 6 ? "2x10" : "2x12";
sec(item("lf:" + mat, mat + " × 16' for headers, beams and blocking", "pcs", { pk: "lum:" + mat + "x16", how: "Total feet ÷ 16" }), "beams").add(o.r, "header over " + (o.mark && o.mark !== "?" ? o.mark : o.kind) + ", " + o.room + ": (2)" + mat + " × " + fmt(total + 0.5) + " ft", (total + 0.5) * 2 / 16, o.s);
});
var rimAt = {};
S.forEach(function (r) { var z = size(g(r, "size")); if (g(r, "kind") === "joist" && z && z.ply === 1 && z.wide) rimAt[g(r, "level")] = z.mat; });
var order = ["L0", "L1", "L2", "L3"];
Object.keys(rimAt).forEach(function (l) {
var ws = walls.filter(function (w) { return w.level === l && w.kind === "ext" && w.a !== "GARAGE" && !/PATIO|PORCH/i.test(w.a); });
var n = ws.reduce(function (s, w) { return s + w.len; }, 0), s = {};
ws.forEach(function (w) { Object.assign(s, w.s); });
if (n) sec(pcs(rimAt[l], 16), "long").add(null, "rim around the " + l + " floor, " + fmt(n) + " ft", n / 16, s);
});
var sub = null, brid = null;
levels.forEach(function (x) {
if (!g(x.r, "floor_sheathing") && !(rimAt[x.level])) return;
if (x.level === "L0" || !(num(g(x.r, "sf_plan")) > 0)) return;
var q = ans(/subfloor/i), nm = q && /advantech/i.test(q.v) || /advantech/i.test(g(x.r, "floor_sheathing")) ? '3/4" AdvanTech subfloor, 4x8' : '3/4" T&G subfloor, 4x8';
var v = track(function () { return V(x.r, "sf_plan", "n", 0, "floor size"); });
sub = sub || sec(item("subfloor", nm, "sheets", { how: "Floor size ÷ 32" }), "sheets");
sub.add(x.r, x.level + " floor, " + fmt(v.v) + " sq ft", v.v / 32, v.s);
if (rimAt[x.level]) { brid = brid || sec(item("bridging", "Floor bridging pieces", "pcs", { waste: 0, how: "14.6 pieces per 100 sq ft of floor. That is the yard's own count for the last house" }), "hard"); brid.add(x.r, x.level + " floor, " + fmt(v.v) + " sq ft", v.v * 0.146, v.s); }
});
if (sub) sec(item("glue", "Subfloor adhesive", "cans", { waste: 0, how: "1 can per 8 sheets" }), "hard").add(null, "from the subfloor count", sub.net / 8, sub.src);
var shQ = ans(/sheathing type/i), sh = choice(t, "sheath", "Outside wall sheathing", [["osb", "OSB + house wrap"], ["zip", "ZIP (no wrap)"]], shQ && /zip/i.test(shQ.v) && !/osb/i.test(shQ.v) ? "zip" : "osb", shQ && shQ.id);
var WS = sec(item("sheath_wall", sh === "zip" ? '7/16" ZIP wall sheathing, 4x8' : '7/16" OSB wall sheathing, 4x8', "sheets", { pk: sh === "zip" ? "zip716" : "osb716", how: "Stud-framed outside walls and gables ÷ 32, minus garage doors" }), "sheets");
if (stickArea.n) {
(stickArea.w || []).forEach(function (w) { WS.add(w.r, w.a + ": " + g(w.r, "len") + " × " + g(w.r, "ht"), w.len * w.ht / 32, w.s); w.opens.forEach(function (x) { if (x.o.kind === "garage_door") WS.add(x.o.r, "minus garage door", -x.sf / 32, x.o.s); }); });
all("EXT").forEach(function (r) { var a = num(g(r, "gable_area")); if (a) { var v = track(function () { return V(r, "gable_area", "n"); }); WS.add(r, "gables, " + g(r, "face") + " " + g(r, "finish").split(",")[0].replace("_", " "), v.v / 32, v.s); } });
}
if (!(WS.net > 0)) delete P.sheath_wall;
var gm = /^2x\d/.test(extSys) ? extSys : "2x6";
all("EXT").forEach(function (r) {
var a = num(g(r, "gable_area"));
if (!a) return;
var v = track(function () { return V(r, "gable_area", "n"); });
sec(item("stud:" + gm + ":92.625", gm + ' studs, 92 5/8"', "pcs", { pk: "stud:" + gm + ":92.625", how: "1 every 16\", 1 more per wall, 4 more per door or window" }), "walls").add(r, "gable above the wall, " + g(r, "face") + ": " + fmt(v.v) + " sq ft, a stud every 16\"", v.v / (16 / 12) / 7.72, v.s);
});
if (roofs.length) {
var RS = sec(item("sheath_roof", '7/16" OSB roof sheathing, 4x8', "sheets", { pk: "osb716", how: "Sloped roof area ÷ 32" }), "sheets");
roofs.forEach(function (r) { var v = track(function () { return V(r, "slope_area", "n", 0, "roof size"); }); RS.add(r, g(r, "plane") + ": " + fmt(v.v) + " sq ft", v.v / 32, v.s); });
}
if (sh !== "zip" || sip.a) {
var HW = sec(item("wrap", "House wrap, 10x100 rolls", "rolls", { how: "All outside walls ÷ 1,000 sq ft" }), "sheets"), ex = all("EXT");
if (ex.length) ex.forEach(function (r) { var v = track(function () { return V(r, "gross_area", "n", 0, "outside wall size"); }); HW.add(r, g(r, "face") + ", " + g(r, "finish").split(",")[0].replace("_", " "), v.v / 1000, v.s); });
else walls.forEach(function (w) { if (w.kind === "ext") HW.add(w.r, g(w.r, "len"), w.len * w.ht / 1000, w.s); });
if (!(HW.net > 0)) delete P.wrap;
}
all("STAIR").forEach(function (r) {
var a = g(r, "from"), b = g(r, "to");
if (!/^L\d/.test(a) || !/^L\d/.test(b) || (num(g(r, "opening_len")) && g(r, "guard_lf") && !g(r, "width"))) return;
sec(pcs2("2x12 stair stock", 16), "long").add(r, "stair " + a + " to " + b + ": 3 stringers", 3, track(function () { V(r, "risers", "n", 15, "risers"); }).s);
var tr = track(function () { return { n: V(r, "risers", "n", 15, "risers"), w: V(r, "width", "", 3.5, "stair width") }; }), per = Math.max(1, Math.floor(16 / tr.v.w + 0.01));
pcs2("2x12 stair stock", 16).add(r, "stair " + a + " to " + b + ": " + (tr.v.n - 1) + " treads, " + per + " from each", (tr.v.n - 1) / per, tr.s);
sec(item("lum:1x8x16", "1x8 × 16' pine for risers", "pcs", { how: "Stair width × number of risers" }), "long").add(r, "stair " + a + " to " + b + ": " + tr.v.n + " risers, " + per + " from each", tr.v.n / per, tr.s);
});
function sizeKey(n) { var m = n.match(/^2x(\d+)/), l = n.match(/× (\d+)'/); return m ? +m[1] * 1000 + (l ? +l[1] : 0) + (/treated/.test(n) ? 500 : 0) : 99999; }
function pcs2(mat, len) { return item("lum:" + mat + "x" + len, mat + " × " + len + "'", "pcs", { waste: 0 }); }
var ord = ["sill", "sip", "walls", "beams", "steel", "long", "sheets", "hard"];
if (sip.a) sip.a.grp = "sip";
Object.keys(P).map(function (k) { return P[k]; }).concat(sip.a ? [sip.a] : []).sort(function (a, b) { return ord.indexOf(a.grp) - ord.indexOf(b.grp) || sizeKey(a.name) - sizeKey(b.name) || (a.name < b.name ? -1 : 1); }).forEach(function (L) { put(L); });
if (Object.keys(P).length) { var HD = line(t, "hardware", "Nails, hangers, straps, anchors and wrap tape", { unit: "% of the lumber", waste: 0, how: "A share of the lumber cost. On the last house it was 8.6% over all the lumber invoices" }); HD.pct = 1; HD.grp = "hard"; HD.lum = false; HD.add(null, "share of the lumber cost", 8.5, {}); put(HD);
var AL = line(t, "extra", "Allowance: more lumber after inspection", { unit: "% of the lumber", waste: 0, how: "Fixes the inspector asks for, a third stringer, extra studs. On the last house they came to 3.5% of the framing order. Untick it to leave it out" }); AL.pct = 1; AL.grp = "hard"; AL.lum = false; AL.add(null, "share of the lumber cost", 3.5, {}); put(AL); }
var basis = levels.reduce(function (s, x) { return s + (x.level !== "L0" ? num(g(x.r, "sf_plan")) || 0 : 0); }, 0) + rooms.reduce(function (s, x) { return s + (x.kind === "garage" ? num(g(x.r, "area")) || 0 : 0); }, 0);
out[t].basis = { n: basis, unit: "sq ft of floor, with garage" };
})();
(function () {
var t = "win", D = {}, n = 0, W0 = opens.filter(function (o) { return o.ext && /^(window|patio_door|garage_door|door|skylight)$/.test(o.kind); });
if (W0.some(function (o) { return o.kind === "window" && !o.oid && kindOf(o) !== "bw"; })) glass2 = String(choice(t, "glass", "Glass", [["3", "Triple"], ["2", "Double"]], "3")) === "2";
if (W0.length) taxChoice(t);
W0.forEach(function (o) { openLine(D, t, o); n += o.n; });
if (!W0.some(function (o) { return o.kind === "window" && Object.keys(o.s).some(function (k) { return used[k].miss && /\.h$/.test(k); }); })) out[t].choices = out[t].choices.filter(function (c) { return c.key !== "winH"; });
putOpens(D);
out[t].basis = { n: n, unit: "windows and doors" };
})();
(function () {
var t = "roof", R = all("ROOF"), sh = line(t, "shingle", "Shingles", { unit: "squares", how: "Sloped roof area ÷ 100" }), me = line(t, "metal", "Metal roof", { unit: "sq ft", how: "Sloped roof area" });
var fe = line(t, "felt", "Underlayment", { unit: "sq ft", how: "Whole roof" }), iw = line(t, "ice", "Ice and water shield, 3 ft × 66 ft rolls", { unit: "rolls", each: 1, how: "Up from the eaves to 2 ft inside the wall, plus valleys and roof-to-wall lines" });
var dr = line(t, "drip", "Drip edge, 10 ft", { unit: "pcs", each: 1, how: "Eaves and gable edges" }), st = line(t, "starter", "Starter strip", { unit: "ft", how: "Eaves and gable edges" }), rc = line(t, "ridgecap", "Ridge and hip cap", { unit: "ft", how: "Ridges and hips" });
var sf = line(t, "stepflash", "Step and roof-to-wall flashing", { unit: "ft", how: "Where the roof meets a wall" }), vf = line(t, "valley", "Valley flashing", { unit: "ft", how: "Valleys" });
var ve = line(t, "vents", "Roof vents", { unit: "each", each: 1, waste: 0 }), gu = line(t, "gutter", "Gutters", { unit: "ft", waste: 5 }), dn = line(t, "downs", "Downspouts", { unit: "each", each: 1, waste: 0, how: "1 for every 20 ft of gutter, at least 1 per eave over 6 ft" });
R.forEach(function (r) {
var p = g(r, "plane"), a = track(function () { return V(r, "slope_area", "n", 0, "roof size"); }), mat = g(r, "material"), q = ans(/roof material/i, r.id);
if (/^\?/.test(mat) && q) mat = q.v;
(/metal|standing/i.test(mat) ? me.add(r, p, a.v, a.s) : sh.add(r, p + ": " + fmt(a.v) + " sq ft", a.v / 100, a.s));
fe.add(r, p, a.v, a.s);
var L = function (k) { return ft(g(r, k)) == null ? null : track(function () { return V(r, k, ""); }); };
var e = L("eave"), ra = L("rake"), ri = L("ridge"), hi = L("hip"), va = L("valley"), wf = L("wall_flash"), ap = L("apron"), gl = L("gutter_lf"), pf = pitch(g(r, "pitch")) || 1.2, ov = ft(g(r, "overhang"), "in") || 1;
var rows = Math.ceil((ov + 2) * pf / 3 - 0.05);
if (e) { iw.add(r, p + ": " + fmt(e.v) + " ft of eave × " + rows + " row" + (rows > 1 ? "s" : ""), e.v * rows * 3 / 200, e.s); dr.add(r, p + " eave", e.v / 10, e.s); if (!/metal/i.test(mat)) st.add(r, p + " eave", e.v, e.s); }
if (ra) { dr.add(r, p + " gable edge", ra.v / 10, ra.s); if (!/metal/i.test(mat)) st.add(r, p + " gable edge", ra.v, ra.s); }
if (ri) rc.add(r, p + " ridge", ri.v, ri.s);
if (hi) rc.add(r, p + " hip", hi.v, hi.s);
if (va) { vf.add(r, p, va.v, va.s); iw.add(r, p + ": valley " + fmt(va.v) + " ft", va.v * 3 / 200, va.s); }
if (wf) { sf.add(r, p + " side wall", wf.v, wf.s); iw.add(r, p + ": side wall " + fmt(wf.v) + " ft", wf.v * 3 / 200, wf.s); }
if (ap) { sf.add(r, p + " front wall", ap.v, ap.s); iw.add(r, p + ": front wall " + fmt(ap.v) + " ft", ap.v * 3 / 200, ap.s); }
if (num(g(r, "vents"))) { var vn = track(function () { return V(r, "vents", "n"); }); ve.add(r, g(r, "vents"), vn.v, vn.s); }
if (gl) { gu.add(r, p, gl.v, gl.s); if (gl.v > 6) dn.add(r, p, Math.max(1, Math.ceil(gl.v / 20)), gl.s); }
});
[sh, me, fe, iw, dr, st, rc, vf, sf, ve].forEach(function (x) { put(x); });
var pq = ans(/roof penetrations/i);
if (pq) { var ns = (pq.v.match(/\d+/g) || []).map(Number), tot = ns.reduce(function (s, n) { return s + n; }, 0); if (tot) put(line(t, "boots", "Pipe boots and roof flashings", { unit: "each", each: 1, waste: 0 }).add(byId[pq.id], pq.v.slice(0, 90), tot, {})); }
put(gu); put(dn);
out[t].basis = { n: (sh.net * 100 + me.net) / 100, unit: "squares of roof" };
})();
(function () {
var t = "ext", F = {}, tot = 0, nm = { lap_siding: "Lap siding", board_batten: "Board and batten", shake: "Shake siding", brick: "Brick", stone: "Stone veneer", stucco: "Stucco", fiber_cement: "Fiber cement siding", metal: "Metal siding", panel: "Panel siding" };
all("EXT").forEach(function (r) {
var k = g(r, "finish").split(",")[0].trim(), X = F[k] || (F[k] = line(t, "side:" + k, nm[k] || k.replace(/_/g, " "), { unit: "sq ft", how: "Wall area minus windows and doors" }));
var v = track(function () { return V(r, "net_area", "n", 0, "wall area"); });
X.add(r, g(r, "face") + ", " + g(r, "level") + ": " + g(r, "gross_area") + " minus " + (g(r, "open_area") || "0") + " of openings", v.v, v.s); tot += v.v;
});
Object.keys(F).sort().forEach(function (k) { put(F[k]); });
var G = {}, tn = { corner: "Corner boards", frieze: "Frieze board", fascia: "Fascia", rake: "Rake boards", soffit: "Soffit", window_trim: "Window trim", door_trim: "Door trim", water_table: "Water table", band: "Band board", column_wrap: "Column wraps", bracket: "Brackets", shutter: "Shutters" }, rails = {};
all("TRIM").forEach(function (r) {
var k = g(r, "kind"), sz = g(r, "size"), note = g(r, "note"), inside = pre(r) === "L0" || /drywall/i.test(g(r, "material"));
if (inside) return;
var nmz = tn[k] || (note ? note.split(/[.(:;]/)[0].slice(0, 50) : k), len = ft(g(r, "len")), ct = num(g(r, "count"));
if (/\brail/i.test(sz + " " + note) && k === "other") {        // the same porch rail read on two sheets counts once
if (rails[g(r, "face")]) return;
rails[g(r, "face")] = 1; nmz = "Porch railing";
}
if (/stone sill/i.test(sz)) nmz = "Stone sill cap";
if (k === "soffit" && len) {
var so = G.soffit || (G.soffit = line(t, "trim:soffit", "Soffit", { unit: "sq ft", how: "Length × depth" }));
var v = track(function () { return V(r, "len", "") * V(r, "soffit_depth", "in", 1, "soffit depth"); });
so.add(r, g(r, "face") + ": " + g(r, "len"), v.v, v.s); return;
}
var byN = len == null && ct, key = "trim:" + nmz + (tn[k] && sz && sz !== "?" ? ":" + sz : ""), X = G[key] || (G[key] = line(t, key, nmz + (sz && sz !== "?" && !/stone sill|railing/i.test(nmz) ? ", " + sz.split(/ over | with /)[0] : ""), { unit: byN ? "each" : "ft", each: !!byN, waste: byN ? 0 : W.ext }));
if (len == null && !ct) { track(function () { V(r, "len", "", 0, nmz + " length"); }); return; }
var q = track(function () { return byN ? V(r, "count", "n") : V(r, "len", ""); });
X.add(r, (g(r, "face") || "") + (note ? ": " + note.split(/[.;]/)[0].slice(0, 60) : ""), q.v, q.s);
});
Object.keys(G).forEach(function (k) { put(G[k]); });
out[t].basis = { n: tot, unit: "sq ft of outside wall" };
})();
(function () {
var M = {}, nm = { lav: "Bathroom sinks", hose_bib: "Hose bibs", smoke_alarm: "Smoke alarms", co_alarm: "CO alarms", duplex_receptacle: "Outlets", gfci_receptacle: "GFCI outlets", wp_gfci_receptacle: "Outside GFCI outlets", floor_receptacle: "Floor outlets", ceiling_receptacle: "Ceiling outlets", switch_single: "Switches", switch_3way: "3-way switches",
recessed_light: "Recessed lights", recessed_wet_light: "Recessed lights, wet area", ceiling_light: "Ceiling lights", wall_light: "Wall lights", ac_condenser: "AC units outside", supply_register: "Supply vents", return_grille: "Return vents", vent_through_roof: "Plumbing vents through the roof", gas_connection: "Gas hookups", panel: "Electric panel", exhaust_fan: "Exhaust fans", exhaust_fan_light: "Exhaust fans with light" };
var tr = { plumb: "plumb", gas: "plumb", elec: "elec", low_volt: "elec", hvac: "hvac" };
all("MEP").forEach(function (r) {
var tt = g(r, "trade"), it = g(r, "item"), k = tt + ":" + it, lab = nm[it] || it.replace(/_/g, " ").replace(/^./, function (c) { return c.toUpperCase(); });
if (/^breaker|^grounding|^ground_rod/.test(it)) lab = lab.replace("Breaker 1p", "Breakers 1-pole").replace("Breaker 2p", "Breakers 2-pole");
var X = M[k] || (M[k] = line(tr[tt] || "elec", k, lab, { unit: "each", each: 1, waste: 0 }));
var v = track(function () { return N(r, lab); }), vq = (set.vents || {})[r.id]; if (vq && (vq.n != null || vq.w === "no")) v.v = vq.w === "no" ? 0 : +vq.n;
X.add(r, g(r, "level") + " " + g(r, "room") + (g(r, "spec") ? ": " + g(r, "spec").slice(0, 50) : ""), v.v, v.s);
});
(set.vadd || []).forEach(function (a) { var k = a.k === "r" ? "return_grille" : "supply_register", X = M["hvac:" + k] || (M["hvac:" + k] = line("hvac", "hvac:" + k, nm[k], { unit: "each", each: 1, waste: 0 })); if (a.w !== "no") X.add(null, a.lv + " " + a.room, +a.n || 0); });
Object.keys(M).map(function (k) { return M[k]; }).sort(function (a, b) { return b.net - a.net; }).forEach(function (L) { put(L); });
var sf = levels.reduce(function (s, x) { return s + (x.level !== "L0" || (bsmtAns && /^fin/i.test(bsmtAns.v)) ? num(g(x.r, "sf_plan")) || 0 : 0); }, 0);
["plumb", "elec", "hvac"].forEach(function (t) { out[t].basis = sf ? { n: sf, unit: "sq ft of house" } : null; });
})();
var wallSf = { std: 0, mr: 0, x: 0 }, tall = { len: 0, a: 0 }, ceilSf = 0, tileSf = 0, dryS = {}, tileS = {}, gar = { w: 0, c: 0, s: {} };
function tileHt(r, lv) {
var raw = g(r, "tile_ht"), q = null;
if (/^none|prefab/i.test(raw)) return 0;
if (/^(ASK|\?)/.test(raw)) { q = ans(/tile height/i, r.id); raw = q ? q.v : ""; }
if (/prefab|no tile/i.test(raw)) return 0;
if (/ceiling/i.test(raw)) { var rm = room(lv, g(r, "room")), h = rm && ft(g(rm.r, "ceil_ht")); return h && h < 12 ? h : (lvHt[lv] || 8.08) - 1 / 12; }
if (/rows/i.test(raw)) return 6.5;
var n = ft(raw);
if (n) return n;
track(function () { mark(r, "tile_ht", 1, 7, "tile height"); });
if (cur) cur[r.id + ".tile_ht"] = 1;
return 7;
}
var showers = all("WET").map(function (r) {
var lv = lvl(r), t = track(function () {
var ws = list(g(r, "walls")), sz = pair(g(r, "size")), h = tileHt(r, lv);
if (!ws.length && sz.length === 2 && /shower/.test(g(r, "kind"))) { mark(r, "size"); ws = [Math.max(sz[0], sz[1]), Math.min(sz[0], sz[1]), Math.min(sz[0], sz[1])]; } else if (ws.length) mark(r, "walls");
if (sz.length === 2) mark(r, "size");
return { sf: ws.reduce(function (s, n) { return s + n; }, 0) * h, h: h, floor: sz.length === 2 && /shower/.test(g(r, "kind")) ? sz[0] * sz[1] : 0 };
});
return { r: r, level: lv, room: g(r, "room"), sf: t.v.sf, h: t.v.h, floor: t.v.floor, s: t.s };
});
(function () {
var t = "dry";
var ceilQ = all("CODE").filter(function (r) { return g(r, "topic") === "ceiling_drywall"; })[0], need58 = ceilQ && /5\/8/.test(g(ceilQ, "value")) && !/^no\b/i.test(g(ceilQ, "value"));
var cb = choice(t, "ceil", "House ceilings", [["std", '1/2"'], ["58", '5/8"']], need58 ? "58" : "std", ceilQ && ceilQ.id);
var gq = ans(/drywall on garage/i), gx = choice(t, "garage", "Garage outside walls", [["x", '5/8" fire-rated'], ["std", '1/2"'], ["none", "No drywall"]], gq ? (/none/i.test(gq.v) ? "none" : /5\/8|type x/i.test(gq.v) ? "x" : "std") : "std", gq && gq.id);
var std = line(t, "std", '1/2" drywall, 4x12', { unit: "sheets", each: 1, how: "Wall faces and ceilings minus openings, ÷ 48" }), mr = line(t, "mr", '1/2" moisture-resistant drywall, 4x12', { unit: "sheets", each: 1, how: "Bathrooms and laundry, minus shower walls" });
var x = line(t, "typex", '5/8" fire-rated drywall (Type X), 4x12', { unit: "sheets", each: 1, how: "Garage ceiling and walls, furnace room" }), c58 = line(t, "c58", '5/8" ceiling drywall, 4x12', { unit: "sheets", each: 1, how: "House ceilings ÷ 48" }), cem = line(t, "cement", "Cement board, 3x5", { unit: "sheets", each: 1, how: "Shower and tub walls to the tile height ÷ 15" });
var bead = line(t, "bead", "Corner bead, 10 ft", { unit: "pcs", each: 1, how: "Soffits, trays, beam wraps and openings without trim" });
function face(side, w) {
var s = norm(side);
if (!s || /^(OUTSIDE|UNHEATED|CRAWL|ATTIC)$/.test(s)) return "";
var garage = s === "GARAGE" || (room(w.level, side) || {}).kind === "garage";
if (garage) return w.kind === "garage_sep" || w.kind === "knee" || norm(w.b) === "GARAGE" ? "x" : gx === "none" ? "" : gx;
var rm = room(w.level, side);
if (!rm) return s === "BASEMENT" && rooms.some(function (q) { return q.level === "L0"; }) ? "" : (w.kind === "knee" && w.level === "L0" ? (bsmtAns && /^fin/i.test(bsmtAns.v) ? "std" : "") : "std");
if (/porch|patio/.test(rm.kind)) return "";
if (rm.fin === "N") return "";
if (/5\/8/.test(rm.note) && rm.kind === "mech") return "x";
return rm.wet || /^(bath|laundry|powder)$/.test(rm.kind) ? "mr" : "std";
}
var K = { std: std, mr: mr, x: x };
walls.forEach(function (w) {
var s = Object.assign({}, w.s), osf = openSf(w, s), a = w.len * w.ht;
[w.a, w.b].forEach(function (side) {
var k = face(side, w);
if (!k || !a) return;
if (!(norm(side) === "GARAGE" || (room(w.level, side) || {}).kind === "garage")) { tall.len += w.len; tall.a += a; }
var n = Math.max(0, a - osf);
K[k].add(w.r, side + ": " + g(w.r, "len") + " × " + g(w.r, "ht") + (osf ? " minus " + fmt(osf) + " of openings" : ""), n / 48, s);
if (!(norm(side) === "GARAGE" || (room(w.level, side) || {}).kind === "garage")) { wallSf[k] += n; Object.assign(dryS, s); } else { gar.w += n; Object.assign(gar.s, s); }
});
});
var topStair = null;
rooms.forEach(function (rm) {
if (rm.kind === "stair" && (!topStair || rm.level > topStair.level)) topStair = rm;
if (rm.fin !== "Y" || g(rm.r, "ceil_type") !== "flat") return;
var ch = ft(g(rm.r, "ceil_ht")), wh = lvHt[rm.level];
if (!ch || !wh || ch - wh < 0.3 || ch > 14) return;
var v = track(function () { mark(rm.r, "ceil_ht"); var p = V(rm.r, "perim", "", 4.2 * Math.sqrt(num(g(rm.r, "area")) || 0), "distance around the room"); return p * (ch - wh); });
(rm.wet ? mr : std).add(rm.r, rm.name + ": raised ceiling sides", v.v / 48, v.s); wallSf[rm.wet ? "mr" : "std"] += v.v;
});
rooms.forEach(function (rm) {
var a, n;
if (rm.kind === "garage") { a = rArea(rm); x.add(rm.r, rm.name + " ceiling", a.v / 48, a.s); gar.c += a.v; Object.assign(gar.s, a.s); return; }
if (rm.fin !== "Y" || /porch|patio/.test(rm.kind) || (rm.kind === "stair" && rm !== topStair)) return;
a = rArea(rm); n = a.v;
var L = /5\/8/.test(rm.note) && rm.kind === "mech" ? x : rm.wet ? mr : cb === "58" ? c58 : std, ct = g(rm.r, "ceil_type"), ex = "";
if (ct === "vault" || ct === "sloped") { n *= 1.15; ex = " (sloped, +15%)"; }
L.add(rm.r, rm.name + " ceiling" + ex, n / 48, a.s); ceilSf += n; Object.assign(dryS, a.s);
});
all("CEIL").forEach(function (r) {
var k = g(r, "kind");
if (k === "vault") return;
var v = track(function () {
var len = V(r, "len", "", 0, "length"), wd = V(r, "width", "in", 1, "width"), dp = V(r, "drop", "in", 1, "drop");
return k === "tray" || k === "coffer" ? { sf: 2 * (len + wd) * dp, bead: 2 * (len + wd) } : { sf: len * (2 * dp + (k === "drop" ? wd : 0)), bead: 2 * len };
});
std.add(r, g(r, "room") + ": " + (k === "drop" ? "wrapped beam" : k) + " sides", v.v.sf / 48, v.s); wallSf.std += v.v.sf; bead.add(r, g(r, "room") + " " + k, v.v.bead / 10, v.s);
});
opens.forEach(function (o) { if (o.kind === "opening") bead.add(o.r, o.mark + ", " + o.room, 2 * (2 * o.h + o.w) / 10, o.s); });
showers.forEach(function (s) {
if (!s.sf) return;
cem.add(s.r, s.room + " " + g(s.r, "kind") + ": " + g(s.r, "walls") + " × " + fmt(s.h) + " ft", s.sf / 15, s.s);
mr.add(s.r, "minus the " + s.room + " " + g(s.r, "kind") + " walls", -s.sf / 48, s.s);
tileSf += s.sf; Object.assign(tileS, s.s);
});
var boards = [std, c58, mr, x], sf = boards.reduce(function (s, L) { return s + Math.max(0, L.net) * 48; }, 0);
boards.forEach(function (L) { put(L); }); put(cem);
var ds = {}; boards.forEach(function (L) { Object.assign(ds, L.src); });
put(line(t, "mud", "Joint compound, 4.5 gal pails", { unit: "pails", each: 1, waste: 0, how: "1 pail per 450 sq ft of board" }).add(null, fmt(sf) + " sq ft of board", sf / 450, ds));
put(line(t, "tape", "Tape, 500 ft rolls", { unit: "rolls", each: 1, waste: 0, how: "1 roll per 1,200 sq ft of board" }).add(null, fmt(sf) + " sq ft of board", sf / 1200, ds));
put(line(t, "screws", "Drywall screws, 5 lb boxes", { unit: "boxes", each: 1, waste: 0, how: "1 box per 1,000 sq ft of board" }).add(null, fmt(sf) + " sq ft of board", sf / 1000, ds));
put(bead);
out[t].basis = { n: sf, unit: "sq ft of board" };
})();
(function () {
var t = "ins", names = { ext_wall: "Outside walls", rim_joist: "Floor edges (rim)", cantilever: "Overhanging floor", bsmt_wall: "Basement walls", crawl_wall: "Crawl space walls", knee_wall: "Knee walls", floor_over_garage: "Floor over the garage", floor_over_unheated: "Floor over open space", vault_ceiling: "Sloped and tray ceilings", flat_attic: "Attic floor", garage_attic: "Garage attic", garage_wall: "Garage walls", slab_edge: "Slab edge", sound_wall: "Sound walls" };
var allFoam = set.allFoam ? 1 : 0, gq = ans(/garage.*insulated/i), areas = [], bl = {}, fo = null, comp = { batt: [], foam: [] };
var haveExt = {};
walls.forEach(function (w) {
if (w.kind !== "ext" || !/^2x/.test(w.sys) || !w.len || w.a === "GARAGE" || /PATIO|PORCH|ENTRY/i.test(w.a)) return;
var rm = room(w.level, w.a); if (rm && /garage|porch|patio/.test(rm.kind)) return;
var k = "ext:" + w.level + ":" + w.sys.match(/^2x\d/)[0], A = haveExt[k] || (haveExt[k] = { id: k, r: null, loc: "ext_wall", R: { "2x4": 15, "2x6": 21, "2x8": 30 }[w.sys.match(/^2x\d/)[0]] || 21, name: "Outside walls, " + w.level + ", " + w.sys, sf: 0, s: {}, parts: [] });
var s = Object.assign({}, w.s), n = Math.max(0, w.len * w.ht - openSf(w, s));
A.sf += n; Object.assign(A.s, s); A.parts.push([w.id, w.a + ": " + g(w.r, "len") + " × " + g(w.r, "ht") + " minus openings", n]);
});
Object.keys(haveExt).forEach(function (k) { areas.push(haveExt[k]); });
var anyExt = walls.some(function (w) { return w.kind === "ext"; });
all("INSUL").forEach(function (r) {
var loc = g(r, "location");
if (loc === "ext_wall" && anyExt) return;                   // counted from the walls themselves, so the wall-by-wall choice works
var v = track(function () { return V(r, "area", "n", 0, "insulation area"); }), sf = v.v, s = v.s, parts = [[r.id, "from the plan", sf]], note = g(r, "note");
if (/not deducted/i.test(note) && /window/i.test(note)) {
var rs = g(r, "rooms").split(",").map(norm), ded = 0;
opens.forEach(function (o) {
if (!o.ext || o.kind !== "window" || o.level !== lvl(r)) return;
if (rs.some(function (n) { return n && (norm(o.room) === n || norm(o.room).indexOf(n) === 0); })) { ded += o.sf; Object.assign(s, o.s); parts.push([o.id, "minus window, " + o.room, -o.sf]); }
});
sf = Math.max(0, sf - ded);
}
areas.push({ id: r.id, r: r, loc: loc, R: num(g(r, "plan_R").replace(/^[^R]*R-?/i, "")) || num(g(byId[g(r, "code")] || r, "value")) || 0, name: (names[loc] || loc.replace(/_/g, " ")) + (g(r, "rooms") ? ": " + g(r, "rooms").split(",").slice(0, 3).join(",").slice(0, 46) : ""), sf: sf, s: s, parts: parts, code: g(r, "code") });
});
areas.forEach(function (A) {
var garage = /garage_(attic|wall)/.test(A.loc), def = garage && gq && /^no\b/i.test(gq.v) ? 0 : 1;
A.on = INON[A.id] != null ? !!INON[A.id] : !!def; A.garage = garage; A.def = def;
A.attic = /attic/.test(A.loc);
A.foam = A.on && (FOAM[A.id] != null ? !!FOAM[A.id] : !!(allFoam && !garage));
A.inches = Math.max(1, Math.ceil(A.R / 6.5 * 2) / 2); A.bf = A.sf * A.inches;
A.pk = A.attic ? "blown:R" + A.R : "batt:R" + A.R;
if (!A.on || !A.sf) return;
if (A.foam) { fo = fo || line(t, "foam", "Closed-cell spray foam", { unit: "board ft", pk: "foamcc", waste: 0, how: "Area × inches needed for the same R-value (R-6.5 an inch)" }); fo.add(A.r, A.name + ": " + fmt(A.sf) + " sq ft × " + A.inches + '"', A.bf, A.s); }
else { var L = bl[A.pk] || (bl[A.pk] = line(t, A.pk, (A.attic ? "Blown-in, R-" : "Batts, R-") + A.R, { unit: "sq ft", waste: A.attic ? 0 : W.ins })); L.add(A.r, A.name, A.sf, A.s); }
});
Object.keys(bl).sort().forEach(function (k) { put(bl[k]); }); if (fo) put(fo);
var bf = line(t, "baffle", "Attic vent baffles", { unit: "each", each: 1, how: "1 per rafter space along the eaves" });
if (areas.some(function (A) { return A.attic && A.on; })) { all("ROOF").forEach(function (r) { if (ft(g(r, "eave")) && !/patio|porch|entry|bay|garage/i.test(g(r, "plane"))) { var v = track(function () { return V(r, "eave", ""); }); bf.add(r, g(r, "plane"), v.v * 0.75, v.s); } }); put(bf); }
out[t].areas = areas.map(function (A) { return { id: A.id, name: A.name, loc: A.loc, sf: A.sf, R: A.R, inches: A.inches, bf: A.bf, on: A.on, foam: A.foam, garage: A.garage, attic: A.attic, pk: A.pk, waste: A.attic ? 0 : W.ins, code: A.code && byId[A.code] ? g(byId[A.code], "value") : "" }; });
if (gq) out[t].notes.push({ k: "garage", v: gq.v, id: gq.id });
out[t].basis = { n: areas.reduce(function (s, A) { return s + (A.on ? A.sf : 0); }, 0), unit: "sq ft insulated" };
})();
var floorTable = [], vents = [], ventWhy = "";
(function () {
var t = "floor", MAT = [["hardwood", /hard ?wood|\bwood\b/i, "Hardwood"], ["tile", /tile|ceramic|porcelain|stone/i, "Tile"], ["lvp", /lvp|vinyl|lvt/i, "Vinyl plank (LVP)"], ["carpet", /carpet/i, "Carpet"], ["laminate", /laminate/i, "Laminate"], ["epoxy", /epoxy/i, "Epoxy"], ["none", /concrete|unfinished|none/i, "Nothing (bare)"]];
function mat(s) { var m = MAT.filter(function (x) { return x[1].test(s); })[0]; return m ? m[0] : ""; }
function fromAnswer(txt, name) {
var parts = String(txt).split(/,|;|\band\b(?= \w+ (?:in|everywhere))/i), rest = "", hit = "";
parts.forEach(function (p) {
var m = mat(p);
if (!m) return;
if (/everywhere|elsewhere|rest|other/i.test(p)) { rest = m; return; }
var words = norm(p).replace(/HARDWOOD|CERAMIC|TILE|CARPET|LVP|VINYL|\bIN\b|\bTHE\b|[-:]/g, " ").replace(/\s+/g, " ").trim();
if (!words) { rest = rest || m; return; }
if (norm(name).indexOf(words) >= 0 || words.indexOf(norm(name)) >= 0) hit = m;
});
return hit || rest;
}
function net(Ls) { return Ls.reduce(function (n, L) { var k = L.trade + "|" + L.key, q = (set.qty || {})[k]; return n + ((set.off || {})[k] ? 0 : q != null && q !== "" ? +q : L.net); }, 0); }
var L = {}, TL = [], house = norm(g(all("PROJECT")[0], "address")).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() || "house", under = line("tile", "tileunder", "Backer board or membrane under the floor tile", { unit: "sq ft", how: "Under all floor tile" });
function tile(surf, name, r, lv, room0, what, sf, s) {
var pl = roomIn(lv, room0), X = line("tile", "tl:" + surf + ":" + r.id, pl + ", " + name, { unit: "sq ft", pk: "tile:" + surf + ":" + house + ":" + pl.toLowerCase(), how: { floor: "Room size minus the shower. Nothing is taken off for the vanity", wall: "Shower walls to the tile height", pan: "Shower size", splash: "Counter length × height" }[surf] });
X.room = pl; X.surf = surf; X.lv = lv; X.add(r, what, sf, s); TL.push(X);
}
function foot(lv, name) {
return track(function () { return all("WET").reduce(function (n, w) { var sz = pair(g(w, "size")); if (lvl(w) !== lv || norm(g(w, "room")) !== norm(name) || sz.length !== 2 || /freestand/i.test(g(w, "note"))) return n; mark(w, "size"); return n + sz[0] * sz[1]; }, 0); });
}
all("FIN").forEach(function (r) {
var lv = lvl(r), rm = room(lv, g(r, "room")), raw = g(r, "floor"), q = raw.match(/ASK\s*\(?([\w-]+)?/), from = "", m;
if (q) { var qr = q[1] && byId[q[1]] || (ans(/floor finish/i, r.id) || {}).id && byId[ans(/floor finish/i, r.id).id]; if (qr) { from = qr.id; m = fromAnswer(g(qr, "answer") || g(qr, "default"), g(r, "room")); } }
else m = mat(raw);
var def = m || "", v = FLR[r.id] || def, a = rm ? rArea(rm) : { v: 0, s: {} };
floorTable.push({ id: r.id, level: lv, room: g(r, "room"), v: v, def: def, from: from, sf: a.v });
if (!v || v === "none" || !a.v) return;
if (v === "tile") {      // a room's size on the plan includes its shower: that floor is counted as shower floor, not twice
var ft0 = foot(lv, g(r, "room")), fl = Math.max(0, a.v - ft0.v), ds = Object.assign({}, a.s, ft0.s), tx = lv + " " + g(r, "room") + ": " + fmt(a.v) + (ft0.v ? " minus " + fmt(ft0.v) + " for the shower" : "");
tile("floor", "floor tile", r, lv, g(r, "room"), tx, fl, ds); under.add(r, tx, fl, ds); return;
}
var name = MAT.filter(function (x) { return x[0] === v; })[0][2], X = L[v] || (L[v] = line(v === "carpet" ? "carpet" : t, "fl:" + v, name + (v === "carpet" ? "" : " floor"), { unit: "sq ft", how: "Room sizes. Nothing is taken off for cabinets or the island" }));
X.add(r, lv + " " + g(r, "room"), a.v, a.s);
});
var wood = ["hardwood", "lvp", "laminate", "epoxy"].filter(function (k) { return L[k]; }).map(function (k) { return put(L[k]); }).filter(Boolean);
if (L.lvp || L.laminate) out[t].name = L.hardwood ? "Hardwood and plank floors" : "Plank floors";
out[t].basis = { n: net(wood), unit: "sq ft of floor" };
if (L.carpet) { var C0 = put(L.carpet); put(line("carpet", "pad", "Carpet pad", { unit: "sq ft", how: "Under all the carpet" }).add(null, "same as the carpet", L.carpet.net, L.carpet.src)); if (C0) out.carpet.basis = { n: net([C0]), unit: "sq ft of carpet" }; }
showers.forEach(function (s) {
if (!s.sf) return;
tile("wall", /tub/.test(g(s.r, "kind")) ? "tub walls" : "shower walls", s.r, s.level, s.room, g(s.r, "walls") + " × " + fmt(s.h) + " ft", s.sf, s.s);
if (s.floor) tile("pan", "shower floor", s.r, s.level, s.room, g(s.r, "size"), s.floor, s.s);
});
var kit = all("FIN").filter(function (r) { var rm = room(lvl(r), g(r, "room")); return rm && rm.kind === "kitchen" && rm.fin === "Y"; });
if (kit.length) {
var hi = +choice("tile", "splash", "Kitchen backsplash", [[0, "None"], [1.5, '18" high'], [2, "2 ft high"], [3, "3 ft high"], [4.5, "Up to the cabinets and hood"]], 1.5);
if (hi) kit.forEach(function (r) { var c = track(function () { return V(r, "splash_len", "", 20, "length of the backsplash"); }); tile("splash", "backsplash", r, lvl(r), g(r, "room"), fmt(c.v) + " ft of counter × " + fmt(hi) + " ft", c.v * hi, c.s); });
}
var so = ["floor", "wall", "pan", "splash"];
TL.sort(function (a, b) { return a.lv === b.lv ? a.room.localeCompare(b.room, "en", { numeric: true }) || so.indexOf(a.surf) - so.indexOf(b.surf) : a.lv < b.lv ? -1 : 1; }).forEach(function (X) { put(X); });
var wet = line("tile", "tilewp", "Shower pans and waterproofing", { unit: "sq ft", how: "Shower walls and floors" }), allT = TL.reduce(function (n, X) { return n + X.net; }, 0), sAll = {};
TL.forEach(function (X) { Object.assign(sAll, X.src); if (X.surf === "wall" || X.surf === "pan") wet.add(null, X.name, X.net, X.src); });
[under, wet].forEach(function (X) { X.grp = "tset"; put(X); });
if (allT) {
var mo = line("tile", "mortar", "Mortar, 50 lb bags", { unit: "bags", each: 1, waste: 0, how: "About 1 bag for 45 sq ft of tile. Big tiles take more" }), gr = line("tile", "grout", "Grout, 25 lb bags", { unit: "bags", each: 1, waste: 0, how: "About 1 bag for 100 sq ft of tile. Small tiles take more" });
mo.grp = gr.grp = "tset"; put(mo.add(null, fmt(allT) + " sq ft of tile", allT / 45, sAll)); put(gr.add(null, fmt(allT) + " sq ft of tile", allT / 100, sAll));
}
out.tile.basis = { n: net(TL), unit: "sq ft of tile" };
["floor", "carpet", "tile"].forEach(function (k) { out[k].table = floorTable; out[k].mats = MAT.map(function (x) { return [x[0], x[2]]; }); });
var RV = /^(supply|return)_(register|grille|diffuser|vent)$|^(floor_)?(register|grille|diffuser|vent)$/, hv = all("MEP").filter(function (r) { return g(r, "trade") === "hvac"; }), VQ = set.vents || {};
var above = hv.some(function (r) { return /^L[23]$/.test(lvl(r)) && /ATTIC/.test(norm(g(r, "room"))); }), below = levels.some(function (x) { return x.level === "L0"; }) || /basement|crawl|mixed/i.test(g(all("PROJECT")[0], "foundation"));
function onFloor(lv, name) {
var n = norm(name), a = floorTable.filter(function (x) { return x.level === lv && n; });
return a.filter(function (x) { return norm(x.room) === n; })[0] || a.filter(function (x) { return norm(x.room).indexOf(n) === 0 || n.indexOf(norm(x.room)) === 0; })[0] || {};
}
function vsize(s) { var m = String(s || "").match(/(\d{1,2}(?:\.\d+)?)\s*["\u201d]?\s*[x\u00d7]\s*(\d{1,2}(?:\.\d+)?)/i), a = m && [+m[1], +m[2]].sort(function (p, q) { return p - q; }); return a && a[0] > 0 ? a.join("x") : ""; }
// in the floor, the wall or the ceiling: what the plans say, or how the pipes run
function vwhere(r, lv, ret) {
var f = g(r, "where"), s = g(r, "spec") + " " + g(r, "note");
if (/^floor/i.test(f)) return ["floor", "plan"];
if (/^(wall|toe|base|side)/i.test(f)) return ["wall", "plan"];
if (/^ceil/i.test(f)) return ["ceil", "plan"];
if (/(in|at) the ceiling|ceiling (at|reg|grille|vent|diff)|, ceiling/i.test(s)) return ["ceil", "plan"];
if (/toe.?kick|side ?wall|(in|on) the wall|wall (reg|grille|vent)|baseboard/i.test(s)) return ["wall", "plan"];
if (/floor (reg|grille|vent|diff)|in the floor/i.test(s)) return ["floor", "plan"];
return [ret ? "wall" : lv === "L0" ? "ceil" : lv === "L1" ? (below ? "floor" : "ceil") : above ? "ceil" : "floor", "rule"];
}
vents = hv.filter(function (r) { return RV.test(g(r, "item")); }).map(function (r) {
var lv = lvl(r), ret = /^return/.test(g(r, "item")), w = vwhere(r, lv, ret), q = VQ[r.id] || {}, n0 = num(g(r, "count"));
var v = { id: r.id, lv: lv, room: g(r, "room"), kind: ret ? "r" : "s", n0: n0 == null ? 1 : n0, w0: w[0], s0: vsize(g(r, "size")) || vsize(g(r, "spec")), by: q.w ? "mine" : w[1], r: r, mat: onFloor(lv, g(r, "room")).v || "" };
v.n = q.n != null ? +q.n : v.n0; v.w = q.w || v.w0; v.s = q.s || v.s0;
return v;
}).concat((set.vadd || []).map(function (a) { return { id: a.id, lv: a.lv, room: a.room, kind: a.k || "s", n: +a.n || 0, w: a.w || "floor", s: a.s || "", by: "mine", mine: 1, r: null, mat: onFloor(a.lv, a.room).v || "" }; }));
vents.forEach(function (v) { v.wood = /^(hardwood|lvp|laminate)$/.test(v.mat); });
vents = vents.map(function (v, i) { return [v, i]; }).sort(function (a, b) { var p = a[0].lv === "L0" ? "L9" : a[0].lv, q = b[0].lv === "L0" ? "L9" : b[0].lv; return p < q ? -1 : p > q ? 1 : (a[0].kind === "r") - (b[0].kind === "r") || a[1] - b[1]; }).map(function (x) { return x[0]; });
ventWhy = [below ? "I took: first floor in the floor, because the pipes come up from the basement" : "I took: first floor in the ceiling, because there is no basement for the pipes", vents.some(function (v) { return /^L[23]$/.test(v.lv); }) ? (above ? "upper floor in the ceiling, because its ducts are in the attic" : "upper floor in the floor") : "", "returns in the wall"].filter(Boolean).join("; ") + ".";
if (wood.length) {
var VN = { flush: "wood, flush with the floor", top: "wood, on top of the floor", metal: "metal" }, G2 = {}, inW = vents.filter(function (v) { return v.wood && v.w === "floor" && v.n > 0; });
var vk = inW.length ? choice(t, "ventKind", "Vents in the wood floor", [["flush", "Wood, flush with the floor"], ["top", "Wood, lies on top"], ["metal", "Metal"], ["no", "Somebody else brings them"]], "flush") : "no";
if (vk !== "no") inW.forEach(function (v) {
var rt = v.kind === "r", gk = (v.s ? "" : "z") + (rt ? "r" : "") + v.s, X = G2[gk] || (G2[gk] = line(t, "vent:" + vk + ":" + (rt ? "r" : "") + (v.s || "?"), (rt ? "Floor return vents" : "Floor vents") + (v.s ? " " + v.s.split("x").map(function (n) { return n + '"'; }).join(" \u00d7 ") : ", size not known yet") + ", " + VN[vk], { unit: "pcs", each: 1, waste: 0, how: "Vents in the floor of rooms with wood. You change them in the list of vents" }));
var c = track(function () { if (v.r && g(v.r, "count") !== "") V(v.r, "count", "n", 1, "vents"); });
X.add(v.r, v.lv + " " + v.room, v.n, c.s); (X.rooms || (X.rooms = [])).push([v.lv, v.room, v.n]);
});
Object.keys(G2).sort().forEach(function (k) { put(G2[k]); });
if (L.hardwood) {
var gl = choice(t, "glue", "Glue under the wood", [["ask", "He says if it needs glue"], ["none", "No glue, only nails"], ["assist", "Nails and glue"], ["full", "Glue only"]], "ask"), hw = net([L.hardwood]);
if (gl === "assist") put(line(t, "gluesaus", "Floor glue, 20 oz sausages", { unit: "pcs", each: 1, waste: 0, how: "Nails and glue: a line of glue about every 7 inches. One sausage makes 60 ft of line (Bostik), that is about 35 sq ft" }).add(null, fmt(hw) + " sq ft of wood", hw / 35, L.hardwood.src));
if (gl === "full") put(line(t, "gluepail", "Floor glue, 4 gallon pails", { unit: "pails", each: 1, waste: 0, how: "Glue only, solid wood: about 35 sq ft for a gallon (Bostik)" }).add(null, fmt(hw) + " sq ft of wood", hw / 140, L.hardwood.src));
}
}
})();
(function () {
var t = "trim", D = {}, base = line(t, "base", "Baseboard", { unit: "ft", how: "Around each room minus doors" }), cd = line(t, "casedoor", "Door casing", { unit: "ft", how: "Both sides of every inside door and trimmed opening" }), cw = line(t, "casewin", "Window casing", { unit: "ft", how: "Around each window" });
var knob = line(t, "knobs", "Door handle sets", { unit: "each", each: 1, waste: 0, opt: 1, how: "Off, because the doors you order come with handles and hinges. Tick it if yours don't" }), inside = opens.filter(function (o) { return o.kind === "door" && !o.ext; }), shelf = line(t, "shelf", "Closet shelves", { unit: "ft", how: "Shelf runs. Linen and pantry closets: 5 shelves" }), doors = 0, sets = 0;
if (inside.length) taxChoice(t);
opens.forEach(function (o) {
if (o.kind === "door" && !o.ext) {
var rated = /label|rated|solid/i.test(o.mark + o.note.slice(0, 60)) || o.walls.some(function (w) { return w.kind === "garage_sep"; });
openLine(D, t, o, rated); doors += o.n; sets += o.oid || o.n === 2 ? 1 : o.n; knob.add(o.r, o.room, o.n, o.s);
}
if ((o.kind === "door" && !o.ext) || o.kind === "opening") {
var big = o.kind === "opening" && o.w > 8;
if (!big) cd.add(o.r, o.level + " " + o.room + " " + (o.mark || ""), 2 * (2 * o.h + o.w * o.n + 1), o.s);
}
if (o.ext && o.kind !== "garage_door") {
var rm = room(o.level, o.room);
if (rm && rm.kind !== "garage" && rm.fin === "Y") (o.kind === "window" ? cw : cd).add(o.r, o.level + " " + o.room, o.kind === "window" ? 2 * (o.w + o.h) * o.n + 1 : 2 * o.h + o.w * o.n + 1, o.s);
}
});
putOpens(D); put(knob);
all("FIN").forEach(function (r) {
var b = track(function () { return V(r, "base_lf", "", 0, "baseboard length"); });
if (b.v) base.add(r, lvl(r) + " " + g(r, "room"), b.v, b.s);
if (r.f.shelving_lf) {
var rm = room(lvl(r), g(r, "room")), five = /linen|pantry/i.test(g(r, "room")) ? 5 : 1;
var s = track(function () { return V(r, "shelving_lf", "", rm ? Math.max(4, (num(g(rm.r, "perim")) || 16) / 2) : 8, "shelf length"); });
shelf.add(r, lvl(r) + " " + g(r, "room") + (five > 1 ? " × 5 shelves" : ""), s.v * five, s.s);
}
});
put(base); put(cd); put(cw); put(shelf);
var rail = line(t, "rail", "Stair and hall railing", { unit: "ft" });
all("STAIR").forEach(function (r) { ["handrail_lf", "guard_lf"].forEach(function (k) { var n = ft(g(r, k)); if (n && /^L\d/.test(g(r, "from"))) { var v = track(function () { return V(r, k, ""); }); rail.add(r, "stair " + g(r, "from") + " to " + g(r, "to"), v.v, v.s); } }); });
put(rail);
out[t].basis = { n: sets, unit: "doors" };
paintTrim = { sf: base.net * 0.5 + (cd.net + cw.net) * 0.35, doors: doors, s: Object.assign({}, base.src, cd.src, cw.src) };
})();
(function () {
var t = "paint", coats = +choice(t, "coats", "Coats on walls", [[1, "1 coat"], [2, "2 coats"], [3, "3 coats"]], 2), w = Math.max(0, wallSf.std + wallSf.mr + wallSf.x - tileSf);
var gs = gar.w + gar.c, gv = gs > 0 ? String(choice(t, "paintGarage", "Garage walls and ceiling", [["prime", "Only primer"], ["paint", "Primer and paint"], ["none", "Nothing"]], "prime")) : "none", gp = gv === "none" ? 0 : gs, gc = gv === "paint" ? 1 : 0;
function L(k, nm, sf, g, per, how) { var X = line(t, k, nm, { unit: "gal", each: 1, waste: 0, how: how }); X.add(null, fmt(sf) + " sq ft ÷ " + per, sf / per, dryS); if (g) X.add(null, "garage, " + fmt(g) + " sq ft ÷ " + per, g / per, gar.s); put(X); }
L("primer", "Primer", w + ceilSf, gp, 300, "All new walls and ceilings, 1 coat, 300 sq ft a gallon");
L("wallp", "Wall paint", w * coats, gc * gar.w * coats, 375, coats + " coat" + (coats > 1 ? "s" : "") + ", 375 sq ft a gallon");
L("ceilp", "Ceiling paint", ceilSf * 2, gc * gar.c * 2, 375, "2 coats, 375 sq ft a gallon");
if (paintTrim) put(line(t, "trimp", "Trim and door paint", { unit: "gal", each: 1, waste: 0, how: "Baseboard, casing and both sides of doors, 2 coats" }).add(null, fmt(paintTrim.sf) + " sq ft of trim + " + paintTrim.doors + " doors", (paintTrim.sf + paintTrim.doors * 40) * 2 / 375, paintTrim.s));
out[t].facts = [["walls", w], ["ceilings", ceilSf]];
out[t].basis = { n: w + ceilSf + gc * gs, unit: "sq ft of wall and ceiling" };
var FN = { L1: "1st floor", L2: "2nd floor", L3: "3rd floor" }, fl = levels.filter(function (x) { return x.level !== "L0"; }).map(function (x) { return [FN[x.level] || x.level, num(g(x.r, "sf_plan")) || rooms.reduce(function (n, q) { return n + (q.level === x.level && q.fin === "Y" ? num(g(q.r, "area")) || 0 : 0); }, 0)]; });
var bf = rooms.reduce(function (n, x) { return n + (x.level === "L0" && x.fin === "Y" ? num(g(x.r, "area")) || 0 : 0); }, 0); if (bf) fl.push(["finished basement", bf]);
out[t].paint = { house: w + ceilSf, garage: gs, gv: gv, floor: fl.filter(function (x) { return x[1] > 0; }) };
var main = levels.reduce(function (n, x) { return n + (x.level !== "L0" ? num(g(x.r, "sf_plan")) || 0 : 0); }, 0) || rooms.reduce(function (n, x) { return n + (x.level !== "L0" && x.fin === "Y" ? num(g(x.r, "area")) || 0 : 0); }, 0);
var low = rooms.reduce(function (n, x) { return n + (x.level === "L0" && x.fin === "Y" ? num(g(x.r, "area")) || 0 : 0); }, 0), size = main + low;
if (main && low) size = String(choice(t, "paintSf", "Size of the house to price by", [["all", "With the finished basement, " + fmt(main + low) + " sq ft"], ["main", "Without the basement, " + fmt(main) + " sq ft"]], "all")) === "main" ? main : main + low;
if (size) out[t].basis2 = { n: size, unit: "sq ft of house" };
if (size && tall.len) out[t].tall = { avg: tall.a / tall.len, w: w, c: ceilSf };
})();
function what(r) {
var j = function (a) { return a.filter(Boolean).join(", "); }, lv = lvl(r);
switch (r.type) {
case "OPEN": return j([(g(r, "kind") || "opening").replace("_", " ") + (g(r, "mark") && g(r, "mark") !== "?" ? " " + g(r, "mark") : ""), g(r, "room").toLowerCase(), lv]);
case "WALL": return j(["wall " + g(r, "side_a").toLowerCase() + " / " + g(r, "side_b").toLowerCase(), lv]);
case "ROOM": return j([g(r, "name").toLowerCase(), lv]);
case "FOUND": return j(["foundation " + g(r, "kind").replace("_", " "), g(r, "note").split(/[.;,(]/)[0].slice(0, 60)]);
case "SLAB": return g(r, "kind") + " slab";
case "SITE": return g(r, "item") === "other" ? g(r, "note").split(/[.;(]/)[0].slice(0, 60) : g(r, "item").replace(/_/g, " ");
case "STRUCT": return j([g(r, "kind").replace("_", " "), g(r, "size") !== "?" ? g(r, "size") : "", (g(r, "location") || g(r, "level")).slice(0, 50)]);
case "ROOF": return g(r, "plane");
case "EXT": return j([g(r, "face") + " wall", g(r, "finish").split(",")[0].replace("_", " ")]);
case "TRIM": return j([g(r, "kind").replace("_", " "), g(r, "face"), g(r, "note").split(/[.;(]/)[0].slice(0, 40)]);
case "INSUL": return j([g(r, "location").replace(/_/g, " "), g(r, "rooms").slice(0, 50).toLowerCase()]);
case "CEIL": case "WET": return j([g(r, "kind").replace("_", " "), g(r, "room").toLowerCase()]);
case "STAIR": return "stair " + g(r, "from") + " to " + g(r, "to");
case "MEP": return j([g(r, "item").replace(/_/g, " "), g(r, "room").toLowerCase(), lv]);
case "FIN": return j([g(r, "room").toLowerCase(), lv]);
case "LEVEL": return g(r, "name");
}
return r.id;
}
function state(k) {
var u = used[k], x = byId[u.id].f[u.k];
if (u.miss) return "miss";
if (!x || !x.t || x.t === "K") return "ok";
if (x.ok || x.u || (x.q && !/^\?/.test(x.v))) return "ok";
return x.t === "W" ? "Y" : x.t;
}
var count = { ok: 0, G: 0, Y: 0, R: 0, miss: 0 }, missing = {};
var res = TRADES.map(function (t) {
var T0 = out[t[0]];
T0.waste = W[t[0]]; T0.incl = INCL[t[0]];
T0.lines.forEach(function (L) {
L.st = { ok: 0, G: 0, Y: 0, R: 0, miss: 0 };
Object.keys(L.src).forEach(function (k) {
var s = state(k);
L.st[s]++;
if (s === "miss" || s === "R") { var m = missing[k] || (missing[k] = { id: used[k].id, k: used[k].k, st: s, a: used[k].a, label: used[k].label, what: what(byId[used[k].id]), sheet: g(byId[used[k].id], "ref").split(/[ ,]/)[0], v: g(byId[used[k].id], used[k].k), type: byId[used[k].id].type, lines: [] }); if (m.lines.length < 6 && m.lines.indexOf(L.name) < 0) m.lines.push(L.name); m.n = (m.n || 0) + 1; }
});
L.src = Object.keys(L.src); delete L.add;
});
return T0;
});
var seen = {};
res.forEach(function (T0) { T0.lines.forEach(function (L) { L.src.forEach(function (k) { if (!seen[k]) { seen[k] = 1; count[state(k)]++; } }); }); });
levels.forEach(function (x) {
var sf = num(g(x.r, "sf_plan")), a = rooms.filter(function (r) { return r.level === x.level && !/garage|porch|patio/.test(r.kind); }).reduce(function (s, r) { return s + (num(g(r.r, "area")) || 0); }, 0);
if (sf && a > sf * 1.08) warn.push({ k: "big", level: x.level, rooms: Math.round(a), sf: Math.round(sf) });
});
vents.forEach(function (v) { delete v.r; });
return { trades: res, count: count, warn: warn, vents: vents, ventWhy: ventWhy, ventRooms: floorTable.map(function (x) { return [x.level, x.room]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }), ventsOk: !!C.ventsOk,
missing: Object.keys(missing).map(function (k) { return missing[k]; }).sort(function (a, b) { return (a.st === "miss" ? 0 : 1) - (b.st === "miss" ? 0 : 1) || b.n - a.n; }),
walls: walls.map(function (w) { return { id: w.id, level: w.level, kind: w.kind, a: w.a, b: w.b, len: g(w.r, "len"), ht: g(w.r, "ht"), sys: w.sys, def: w.def, printed: w.printed }; }) };
}
var paintTrim = null;
// what a painter has to know: the floor, because most of them price by it, the walls and ceilings, and what happens in the garage
function paintRows(T) {
var P = T.paint, f0 = function (n) { return Math.round(n).toLocaleString("en-US"); }, o = []; if (!P) return o;
var sum = P.floor.reduce(function (n, x) { return n + Math.round(x[1]); }, 0);
if (sum) o.push(["Floor area", f0(sum) + " sq ft", P.floor.length > 1 ? P.floor.map(function (x) { return x[0] + " " + f0(x[1]); }).join(", ") : ""]);
if (P.house > 0) o.push(["Walls and ceilings", f0(P.house) + " sq ft", ""]);
if (P.garage > 0) o.push(P.gv === "none" ? ["Garage", "no primer and no paint, leave it out", ""] : ["Garage walls and ceiling, " + (P.gv === "paint" ? "primer and paint" : "only primer, no paint"), f0(P.garage) + " sq ft", ""]);
return o;
}
function subOf(s, T) { function has(x) { return x != null && x !== ""; } return has(s.f) ? +s.f : has(s.h) && T.basis2 ? +s.h * T.basis2.n : has(s.r) && T.basis ? +s.r * T.basis.n : null; }
function money(result, set, price) {
set = set || {};
var tot = { mat: 0, sub: 0, all: 0, noPrice: 0, lines: 0, tax: 0 }, by = {}, tax = set.tax != null && set.tax !== "" ? +set.tax : 8.25;
result.trades.forEach(function (T) {
var m = 0, miss = 0, n = 0, s = (set.sub || {})[T.key] || {}, incl = s.incl != null ? !!+s.incl : !!T.incl;
lines(T, set).forEach(function (L) {
if (L.off || L.info) return;
n++;
if (L.pct) return;
var p = price(L.pk);
L.price = p ? +p.p : null;
L.cost = L.price != null ? L.price * L.use : null;
if (L.cost == null) miss++; else m += L.cost;
});
T.lines.forEach(function (L) {       // nails and hangers: a share of the yard's lumber only
if (!L.pct || L.off) return;
var base = T.lines.reduce(function (s, x) { return s + (x.lum && !x.off && x.grp !== "steel" ? x.cost || 0 : 0); }, 0);
L.price = null; L.cost = base * L.use / 100; m += L.cost;
});
var own = 0, ownMiss = 0, free = 0;   // items the sub's price leaves out: he buys those
if (s.x) lines(T, set).forEach(function (L) { if (L.off || L.info || !s.x[L.id]) return; if (L.cost == null) ownMiss++; else own += L.cost; });
lines(T, set).forEach(function (L) { if (L.notax && !L.off && L.cost != null && (!(incl && subOf(s, T) != null) || (s.x && s.x[L.id]))) free += L.cost; });      // tax is already in the price
var sub = subOf(s, T), buys = incl && sub != null ? own : m, tx = (buys - free) * tax / 100;
by[T.key] = { mat: m, buys: buys, sub: sub, incl: incl, tax: tx, total: buys + tx + (sub || 0), noPrice: miss, n: n };
tot.mat += buys; tot.tax += tx; tot.sub += sub || 0; tot.all += by[T.key].total; tot.noPrice += incl && sub != null ? ownMiss : miss; tot.lines += n;
});
tot.by = by;
return tot;
}
function guess(pk, table) {
var m = pk.match(/^(lum|pt):(.+)x(\d+)$/), best = null;
if (m) {
Object.keys(table).forEach(function (k) {
var n = k.match(/^(lum|pt):(.+)x(\d+)$/);
if (!n || n[1] !== m[1] || n[2] !== m[2] || !(table[k].p > 0)) return;
var d = Math.abs(n[3] - m[3]);
if (!best || d < best.d) best = { d: d, p: Math.round(table[k].p / n[3] * m[3] * 100) / 100, from: n[2] + " × " + n[3] + "'" };
});
return best;
}
m = pk.match(/^stud:(2x\d+):([\d.]+)$/);
if (m) Object.keys(table).forEach(function (k) {
var n = k.match(/^stud:(2x\d+):([\d.]+)$/);
if (!n || n[1] !== m[1] || !(table[k].p > 0)) return;
var d = Math.abs(n[2] - m[2]);
if (!best || d < best.d) best = { d: d, p: Math.round(table[k].p / n[2] * m[2] * 100) / 100, from: n[1] + " studs, " + Math.floor(n[2]) + ' 5/8"' };
});
m = pk.match(/^op:(\w+):(\d+)x(\d+)$/);
if (m) [m[1]].concat(NEAR[m[1]] || []).some(function (kind) {
var a = m[2] * m[3], c = [];
Object.keys(table).forEach(function (k) { var n = k.match(/^op:(\w+):(\d+)x(\d+)$/); if (n && n[1] === kind && table[k].p > 0) c.push({ a: n[2] * n[3], p: +table[k].p, z: inch2(+n[2], +n[3]) }); });
if (!c.length) return false;
c.sort(function (x, y) { return x.a - y.a || x.p - y.p; });
var lo = c.filter(function (x) { return x.a <= a; }).pop(), hi = c.filter(function (x) { return x.a >= a; })[0], p, z;
if (lo && hi) { p = hi.a > lo.a ? lo.p + (hi.p - lo.p) * (a - lo.a) / (hi.a - lo.a) : (lo.p + hi.p) / 2; z = lo.z === hi.z ? lo.z : lo.z + " and " + hi.z; }
else if (hi) { p = hi.p; z = hi.z; }              // smaller than any: small ones cost about the same
else { p = lo.p / lo.a * a; z = lo.z; }
best = { d: 0, p: Math.round(p * 100) / 100, from: "the " + z + " you bought" };
return true;
});
m = pk.match(/^tile:(\w+):([^:]*):(.+)$/);
if (m) Object.keys(table).forEach(function (k) {
var n = k.match(/^tile:(\w+):([^:]*):(.+)$/);
if (!n || n[1] !== m[1] || !(table[k].p > 0)) return;
var d = (n[2] === m[2] ? 0 : 2) + (n[3] === m[3] ? 0 : 1);
if (!best || d < best.d || (d === best.d && String(table[k].d || "") > best.day)) best = { d: d, p: +table[k].p, day: String(table[k].d || ""), from: "the " + n[3] + (n[2] === m[2] ? "" : ", " + n[2]) };
});
m = pk.match(/^blown:R(\d+)$/);           // blown-in: twice the R-value is about twice the bags
if (m) Object.keys(table).forEach(function (k) {
var n = k.match(/^blown:R(\d+)$/);
if (!n || !(table[k].p > 0)) return;
var d = Math.abs(n[1] - m[1]);
if (!best || d < best.d) best = { d: d, p: Math.round(table[k].p / n[1] * m[1] * 100) / 100, from: "blown-in R-" + n[1] };
});
return best;
}
function lines(T, set) {
var q = (set && set.qty) || {}, off = (set && set.off) || {}, mine = ((set && set.add) || []).filter(function (a) { return a.trade === T.key; });
T.lines.forEach(function (L) {
var k = T.key + "|" + L.key;
L.id = k; L.off = off[k] != null ? !!off[k] : !!L.opt;
L.mineQ = q[k] != null && q[k] !== "";
L.use = L.mineQ ? +q[k] : L.qty;
});
T.mine = T.mine || {};
return T.lines.concat(mine.map(function (a) { var was = T.mine[a.id]; return T.mine[a.id] = Object.assign(was || {}, { id: a.id, added: 1, trade: T.key, key: a.id, name: a.name, unit: a.unit || "each", qty: +a.qty || 0, use: +a.qty || 0, pk: "mine:" + a.name, parts: [], src: [], st: { ok: 0, G: 0, Y: 0, R: 0, miss: 0 }, how: "", w: 0, off: !!off[a.id] }); }));
}
var JOBS = [[/suppl/i, ""], [/excavat|grading/i, "site"], [/foundation|concrete/i, "conc"], [/framing/i, "frame"], [/window|exterior door/i, "win"], [/roof/i, "roof"], [/mason|brick|siding|stucco/i, "ext"],
[/plumb/i, "plumb"], [/electric/i, "elec"], [/hvac|heating|cooling/i, "hvac"], [/insul/i, "ins"], [/drywall/i, "dry"], [/\btile/i, "tile"], [/carpet/i, "carpet"], [/floor/i, "floor"], [/trim|finish carp/i, "trim"], [/paint/i, "paint"]];
function tradeOf(job) { for (var i = 0; i < JOBS.length; i++) if (JOBS[i][0].test(job)) return JOBS[i][1]; return ""; }
var USUAL = {
batt: { l: [0.5, 1.3] }, blown: { a: [1.1, 1.9], per: 49, l: [0.1, 0.8] }, foam: { a: [1, 2.12] },
dry: { l: [1, 2.7] }, paint: { a: [1, 2.5] }
};
var USUAL_SRC = { ins: "HomeGuide, ArmorThane", dry: "HomeGuide", paint: "This Old House" };
function deal(recs, set, price, key, q, have) {
q = q || {};
var S = set || {}, R = have;
if (key === "ins" && q.foam != null) { S = Object.assign({}, S, { allFoam: +q.foam, foam: {} }); R = null; }
if (!R) R = compute(recs, S);
var M = money(R, S, price), T = R.trades.filter(function (t) { return t.key === key; })[0], tax = S.tax != null && S.tax !== "" ? +S.tax : 8.25;
var out = { T: T, set: S, lines: [], mat: 0, miss: 0, own: 0, ownMiss: 0, incl: q.m != null ? !!+q.m : !!T.incl, basis: T.basis && T.basis.n ? T.basis : null };
lines(T, S).forEach(function (L) {
if (L.off || L.info || !(L.use > 0)) return;
var no = !!(q.x && q.x[L.id]), k = 1 + (L.notax ? 0 : tax) / 100;
out.lines.push({ id: L.id, pk: L.pk, name: L.name, sub: L.sub, unit: L.unit, use: L.use, pct: !!L.pct, grp: L.grp, price: L.price, cost: L.cost, no: no });
if (L.cost == null) { if (no) out.ownMiss++; else out.miss++; } else if (no) out.own += L.cost * k; else out.mat += L.cost * k;      // with sales tax: the sub pays it too
});
var p = q.p != null && q.p !== "" ? +q.p : null;
out.p = p;
out.left = p == null ? null : out.incl ? p - out.mat : p;                // for his labor and profit
out.all = p == null ? null : out.incl ? p + out.own : p + out.mat + out.own;   // what the trade costs in all
if (out.basis && p != null) { out.per = p / out.basis.n; out.leftPer = out.left / out.basis.n; }
if (T.basis2 && p != null) out.perHouse = p / T.basis2.n;
var lo = 0, hi = 0, ok = true;
function add(n, r) { lo += n * r[0]; hi += n * r[1]; }
if (key === "ins") {
(T.areas || []).forEach(function (A) {
if (!A.on || !A.sf) return;
if (A.foam) { if (out.incl) add(A.bf, USUAL.foam.a); else ok = false; return; }
if (q.x && q.x["ins|" + A.pk]) return;
var u = A.attic ? USUAL.blown : USUAL.batt, k = A.attic && A.R ? A.R / u.per : 1;
if (!out.incl) add(A.sf, u.l);
else if (u.a) add(A.sf, [u.a[0] * k, u.a[1] * Math.max(k, 0.7)]);
else { var pr = price(A.pk); if (!pr) { ok = false; return; } add(A.sf, [pr.p * (1 + tax / 100) + u.l[0], pr.p * (1 + tax / 100) + u.l[1]]); }
});
} else if (key === "dry" && out.basis) { add(out.basis.n, USUAL.dry.l); if (out.incl) { if (out.miss > 2) ok = false; lo += out.mat; hi += out.mat; } }
else if (key === "paint" && out.basis && out.incl) add(out.basis.n, USUAL.paint.a);
else ok = false;
out.usual = ok && hi > 0 ? { lo: lo, hi: hi, src: USUAL_SRC[key] } : null;
if (R === have) money(R, S, price);
return out;
}
function match(text, sku) {
var s = " " + String(text || "").toUpperCase().replace(/[\u2032\u2019]/g, "'").replace(/[\u2033\u201d\u201c]/g, '"').replace(/\b(?:FT|FOOT|FEET)\b\.?/g, "'").replace(/\bIN\b\.?(?=\s|$)/g, '"').replace(/\s+(['"])/g, "$1").replace(/\s+/g, " ") + " ", m;
function hit(k, e) { return { k: k, e: e === undefined ? 1 : e }; }
function inch(x) { var q = String(x).trim().match(/^(\d+)?(?:[\s-]*(\d+)\/(\d+))?$/); return q ? (+q[1] || 0) + (q[2] ? q[2] / q[3] : 0) : null; }
function sf() { var q = s.match(/(\d+(?:\.\d+)?)\s*(?:SQ\.?\s*'|SQ\.?\s*FEET|SQFT|S\.?F\.?\b)/); return q ? +q[1] : null; }
function gal() { var q = s.match(/(\d+(?:\.\d+)?)\s*-?\s*GAL/); return q ? +q[1] : null; }
if (/HANG|HNGR|POST BASE|STRAP|HOLDOWN|HOLD DOWN|\bCLIP\b|NAIL|STAPLE|WASHER|\bNUTS?\b|ANCH|TITEN|BRICKMO|MOULD|MOLDING|\bTOOL\b|CLEANER/.test(s)) return null;
if (/BRIDGING/.test(s)) return hit("bridging");
if (/\bLVL\b|MICROLLAM|VERSA-?LAM/.test(s)) {
m = s.match(/(\d(?:[\s-]\d+\/\d+)?)"?\s*X\s*(\d+(?:[\s-]\d+\/\d+)?)"?\s*X\s*(\d+)\s*'/); if (!m) return null;
return hit("lvl:" + m[1].replace("-", " ") + '"x' + m[2].replace("-", " ") + '" LVL', +m[3]);
}
m = s.match(/(2)"?\s*X\s*([468])\D+?(92|104|116)[\s-]*5\/8/); if (m) return hit("stud:2x" + m[2] + ":" + (+m[3] + 0.625));
if (/SILL SEAL|SILLSEAL/.test(s)) { m = s.match(/X\s*(\d+)\s*'/); return hit("sealer", m ? m[1] / 50 : 1); }
if (/TYVEK|HOUSE ?WRAP|BUILDING WRAP/.test(s)) { if (/TAPE/.test(s)) return null; m = s.match(/(\d+)\s*'?\s*X\s*(\d{2,3})(?!\s*"|\d)/); return hit("wrap", m ? Math.round(m[1] * m[2] / 10) / 100 : null); }
if (/SUBFLOOR AD|CONSTRUCTION ADHESIVE.*FLOOR/.test(s)) return hit("glue");
var sheet = s.match(/\b(3|4)\s*'?\s*X\s*(\d{3}(?:[\s-]\d+\/\d+)?(?=\s*")|\d{1,2})/), sf1 = sheet ? +sheet[1] * (inch(sheet[2]) > 20 ? inch(sheet[2]) / 12 : inch(sheet[2])) : null;
if (/ZIP/.test(s) && !/TAPE|ROLLER/.test(s) && /7\/16/.test(s)) return hit("zip716", sf1 ? Math.round(sf1 / 32 * 1000) / 1000 : 1);
if (/ADVANTECH|T ?& ?G|TONGUE/.test(s) && /3\/4|23\/32/.test(s)) return hit("subfloor", sf1 ? sf1 / 32 : 1);
if (/\bOSB\b/.test(s) && /7\/16/.test(s)) return hit("osb716", sf1 ? sf1 / 32 : 1);
if (/CORNER ?BEAD/.test(s)) { m = s.match(/(\d+)\s*'/); return hit("bead", m ? m[1] / 10 : 1); }
if (/DRYWALL SCREW/.test(s)) { m = s.match(/(\d+)\s*(?:LB|#)/); return hit("screws", m ? m[1] / 5 : null); }
if (/JOINT TAPE|PAPER TAPE|DRYWALL TAPE/.test(s) && !/MESH|FIBAFUSE/.test(s)) { m = s.match(/(\d{2,3})\s*'/); return hit("tape", m ? m[1] / 500 : null); }
if (/JOINT COMP|ALL[- ]PURPOSE.*(COMPOUND|MUD)|DRYWALL COMPOUND/.test(s)) return hit("mud", gal() ? Math.round(gal() / 4.5 * 1000) / 1000 : null);
if (/DUROCK|HARDIE ?BACKER|CEMENT BOARD|WONDER ?BOARD|PERMABASE/.test(s)) { m = s.match(/\b(\d)\s*'?\s*X\s*(\d)\b/); return hit("cement", m ? m[1] * m[2] / 15 : 1); }
if (/DRYWALL|SHEETROCK|GYPSUM|\bGYP\b|\bGWB\b/.test(s)) {
var e = sf1 ? Math.round(sf1 / 48 * 1000) / 1000 : null;
if (/MOIST|MOLD|GREEN ?BOARD|PURPLE|\bMR\b/.test(s) && !/5\/8/.test(s)) return hit("mr", e); if (/5\/8/.test(s)) return hit("typex", e); if (/1\/2/.test(s)) return hit("std", e); return null;
}
if (/\bR-?\s?\d{2}\b/.test(s) && /BATT|KRAFT|UNFACED|FACED|FIBERGLASS|INSUL|ROCKWOOL/.test(s) && !/FOAM|BLOW|XPS|EPS/.test(s)) return hit("batt:R" + s.match(/\bR-?\s?(\d{2})\b/)[1], sf());
if (/REBAR|\bRE-BAR\b/.test(s)) { if (!/#\s?5\b|5\/8/.test(s)) return null; m = s.match(/(\d+)\s*'/); return hit("rebar", m ? +m[1] : null); }
if (/(\d{4})\s*(?:#|PSI)/.test(s) && /PSI|MIX|CONC|READY/.test(s)) { m = s.match(/(\d{4})\s*(?:#|PSI)/); return hit("conc:" + m[1] + (/\bAIR\b|\bA\/?E\b/.test(s) && !/NON[- ]?AIR/.test(s) ? "air" : "")); }
if (/ICE ?(&|AND|N)? ?WATER|ICE (SHIELD|GUARD)|STORM ?GUARD/.test(s)) return hit("ice", sf() ? Math.round(sf() / 198 * 1000) / 1000 : 1);
if (/DRIP EDGE/.test(s)) { m = s.match(/(\d+)\s*'/); return hit("drip", m ? m[1] / 10 : 1); }
var pt = /TREAT|\bMCA\b|\bPT\b|\bACQ\b|GROUND CONT/.test(s);
m = s.match(/\b(6|4)\s*X\s*(6|4)\s*[-X ]*\s*(\d{1,2})\s*(?:'|\s)/);
if (m && pt && m[1] === m[2]) return m[1] === "6" ? hit("post:6x6", Math.round(m[3] / 12 * 1000) / 1000) : null;
m = s.match(/\b([12])"?\s*X\s*(\d{1,2})"\s*X\s*(\d{2,3})"/); if (m) m[3] /= 12;           // 2 in. x 4 in. x 96 in.
m = m || s.match(/\b([12])"?\s*X\s*(\d{1,2})"?\s*[-X ]*\s*(\d{1,2})\s*(?:'|(?=\s))/);
if (m && +m[3] >= 6 && +m[3] <= 40 && !(+m[3] % 1) && /^(2|3|4|6|8|10|12)$/.test(m[2])) {
if (/STAIR|STRINGER/.test(s) && m[2] === "12") return hit("lum:2x12 stair stockx" + +m[3]);
return hit((pt ? "pt:" : "lum:") + m[1] + "x" + m[2] + "x" + +m[3]);
}
return null;
}
function itemName(k, name) {
var m = k.match(/^(lum|pt):(.+)x(\d+)$/); if (m) return m[2] + " \u00d7 " + m[3] + "'" + (m[1] === "pt" ? " treated" : /^1x8$/.test(m[2]) ? " pine for risers" : "");
if (/^conc:/.test(k)) { m = k.match(/^conc:(\d+)(air)?/); return "Concrete, " + m[1] + " psi" + (m[2] ? " with air" : ""); }
if (k === "osb716") return '7/16" OSB, 4x8';
if (name) return name;
m = k.match(/^op:(\w+):(\d+)x(\d+)$/); if (m) return inch2(+m[2], +m[3]) + ", " + (KINDS[m[1]] || m[1]);
m = k.match(/^(batt|blown):R(\d+)$/); if (m) return (m[1] === "batt" ? "Batts, R-" : "Blown-in, R-") + m[2];
m = k.match(/^stud:(2x\d):(\d+)/); if (m) return m[1] + " studs, " + m[2] + ' 5/8"';
if (/^lvl:/.test(k)) return k.slice(4);
return EXTRA[k] ? EXTRA[k][0] : k;
}
var EXTRA = { rebar: ["Rebar (#5)", "ft"], ice: ["Ice and water shield, 3 ft \u00d7 66 ft rolls", "rolls"], drip: ["Drip edge, 10 ft", "pcs"], bead: ["Corner bead, 10 ft", "pcs"] };
function itemUnit(k) { return /^(lum|pt|stud):/.test(k) ? "pcs" : /^lvl:/.test(k) ? "ft" : /^(batt|blown):/.test(k) ? "sq ft" : /^conc:/.test(k) ? "cu yd" : EXTRA[k] ? EXTRA[k][1] : "each"; }
function catalog(result, set) {
var o = {};
result.trades.forEach(function (T) { lines(T, set).forEach(function (L) {
if (L.info || L.pct) return;
var x = o[L.pk] || (o[L.pk] = { k: L.pk, n: itemName(L.pk, L.name), u: L.unit === "yards" ? "cu yd" : L.unit, t: T.key, q: 0 });
if (!L.off) x.q += L.use || 0;
}); });
return o;
}
var COUNT = /^(pcs|each|sheets?|rolls?|boxes|box|pails?|cans?|bags?|bundles?)$/, SOLD = { "sq ft": /^(SF|SQ ?FT|SFT)$/, ft: /^(LF|FT|LFT|FEET)$/, tons: /^(TN|TON|TONS|T)$/, "cu yd": /^(CY|YD|YDS|YARD|YARDS|CU ?YD)$/, gal: /^(GA|GL|GAL|GALLON|GALLONS)$/, squares: /^(SQ|SQR|SQUARE|SQUARES)$/, "board ft": /^(BF|BD ?FT)$/ };
function sameUnit(mine, sold) { mine = String(mine || ""); sold = String(sold || "").toUpperCase().replace(/\./g, "").trim(); if (/^(CS|CASES?|CT|CTN|CARTONS?|PK|PKG|PACKS?|BD|BDL|BUNDLES?|PL|PLT|PALLETS?|LIFTS?)$/.test(sold) || /^(BX|BOX|BOXES)$/.test(sold) && !/^box/.test(mine)) return null;      // many in one: he says how many
if (COUNT.test(mine)) return !SOLD.ft.test(sold) && !SOLD["sq ft"].test(sold) && !/^(MBF|MSF|M)$/.test(sold) ? 1 : null; return SOLD[mine] && SOLD[mine].test(sold) ? 1 : null; }
return { KINDS: KINDS, subOf: subOf, match: match, itemName: itemName, itemUnit: itemUnit, catalog: catalog, sameUnit: sameUnit, compute: compute, deal: deal, tradeOf: tradeOf, money: money, lines: lines, paintRows: paintRows, guess: guess, ft: ft, num: num, size: size, pair: pair, list: list, TRADES: TRADES, WASTE: WASTE };
})();
if (typeof module !== "undefined" && module.exports) module.exports = EST;

/* 67f799c2 */
