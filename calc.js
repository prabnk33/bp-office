/* BreezePoint calculators: the math. No screen, no Google calls. Lengths are in inches inside, areas sq ft, volumes cu yd. */
var TL = (function () {
  "use strict";
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function up(n) { return Math.ceil(n - 1e-6); }
  function r2(n) { return Math.round(n * 100) / 100; }

  // "8'4 1/2" · 8-4-1/2 · 8 4 1/2 · 8.5' · 100" · 2400mm · 2.4m · 240 cm. A bare number uses the field's own unit (ft or in).
  function len(s, unit) {
    if (s == null) return null;
    s = String(s).trim().toLowerCase().replace(/[′’‘`]/g, "'").replace(/[″”“]|''/g, '"').replace(/(\d),(\d{3})(?!\d)/g, "$1$2").replace(/feet|foot|ft\.?/g, "'").replace(/inches|inch|in\.?/g, '"').replace(/\s+/g, " ");
    if (!s) return null;
    var m = s.match(/^(\d+(?:\.\d+)?|\.\d+)\s*(mm|cm|m)$/);
    if (m) return +m[1] * { mm: 1, cm: 10, m: 1000 }[m[2]] / 25.4;
    var feet = 0, hasFt = false;
    m = s.match(/^(\d*\.?\d+|\d+\.)\s*'\s*-?\s*(.*)$/);
    if (m) { feet = parseFloat(m[1]); hasFt = true; s = m[2]; }
    else {
      m = s.match(/^(\d+)[\s-]+(\d+(?:\.\d+)?)(?:"?[\s-]+(\d+)\/(\d+))?\s*"?$/);      // 8 4 1/2 = feet inches fraction (4 1/2 is caught below)
      if (m && +m[2] < 12 && (!m[3] || +m[4])) return +m[1] * 12 + +m[2] + (m[3] ? m[3] / m[4] : 0);
    }
    s = s.trim();
    if (!s) return hasFt ? feet * 12 : null;
    var inch;
    if ((m = s.match(/^(\d*\.?\d+|\d+\.)\s*("?)$/))) { inch = parseFloat(m[1]); if (!hasFt && !m[2] && unit === "ft") inch *= 12; }
    else if ((m = s.match(/^(?:(\d+)(?:\s*"[\s-]*|[\s-]+))?(\d+)\/(\d+)\s*"?$/)) && +m[3]) {
      inch = (+m[1] || 0) + m[2] / m[3];
    } else return null;
    return feet * 12 + inch;
  }
  // 1,234.56 and 1.234,56 and 45,90 are all read the way they are meant. Nothing goes below zero
  function num(s) {
    if (s == null) return null; s = String(s).replace(/[$%\s]/g, "");
    if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); else if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(",", "."); else s = s.replace(/,/g, "");
    return /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : null;
  }

  // inches → 8' 4-1/2"  (to 1/16)
  function parts(inches, den) {
    den = den || 16;
    var n = Math.round(Math.abs(inches) * den), ft = Math.floor(n / (12 * den)); n -= ft * 12 * den;
    var w = Math.floor(n / den), f = n - w * den, g = f ? gcd(f, den) : 1;
    return { neg: inches < 0 && Math.round(Math.abs(inches) * den) > 0, ft: ft, w: w, fr: f ? f / g + "/" + den / g : "" };
  }
  function fmt(inches, den) {
    if (inches == null || !isFinite(inches)) return "";
    var p = parts(inches, den), i = p.w && p.fr ? p.w + "-" + p.fr + '"' : p.fr ? p.fr + '"' : p.w + '"';
    return (p.neg ? "−" : "") + (p.ft ? p.ft + "' " + i : i);
  }
  function fmtIn(inches, den) {
    var p = parts(inches, den), w = p.ft * 12 + p.w;
    return (p.neg ? "−" : "") + (p.fr ? (w ? w + "-" : "") + p.fr : w) + '"';
  }
  function n(x, d) { return Number(x).toLocaleString("en-US", { maximumFractionDigits: d == null ? 2 : d }); }
  function money(x) { return "$" + Number(x).toLocaleString("en-US", { minimumFractionDigits: x < 100 ? 2 : 0, maximumFractionDigits: x < 100 ? 2 : 0 }); }

  // ---------- square: sides a and b, and what the two diagonals measure ----------
  function square(a, b, d1, d2) {
    if (!(a > 0 && b > 0)) return null;
    var o = { d: Math.sqrt(a * a + b * b) }, lo = Math.min(a, b), hi = Math.max(a, b), k = Math.floor(Math.min(lo / 36, hi / 48));
    if (k >= 1) o.tri = [k * 3, k * 4, k * 5];                    // the largest 3-4-5 (feet) that fits
    if (d1 > 0 && d2 > 0) { o.diff = Math.abs(d1 - d2); o.ok = o.diff <= 0.126; o.move = Math.abs(d1 * d1 - d2 * d2) / (4 * hi); o.long = d1 > d2 ? 1 : 2; o.odd = Math.abs((d1 * d1 + d2 * d2) / 2 - (a * a + b * b)) / (2 * o.d) > 1; }
    return o;
  }

  // ---------- slope: two of run, drop, inches per foot → the third ----------
  function slope(run, drop, perFt) {
    if (run > 0 && drop != null && drop >= 0) perFt = drop / (run / 12);
    else if (run > 0 && perFt >= 0 && perFt != null) drop = run / 12 * perFt;
    else if (drop > 0 && perFt > 0) run = drop / perFt * 12;
    else return null;
    var t = perFt / 12;
    return { run: run, drop: drop, perFt: perFt, pct: t * 100, deg: Math.atan(t) * 180 / Math.PI, one: t > 0 ? 1 / t : null, len: Math.sqrt(run * run + drop * drop) };
  }

  // ---------- concrete: cu yd of one piece (all sizes in inches) ----------
  function yards(p) {
    var c = p.count > 0 ? p.count : 1, v = null;                     // cu in
    if (p.shape === "slab" && p.l > 0 && p.w > 0 && p.t > 0) v = p.l * p.w * p.t;
    else if (p.shape === "area" && p.sf > 0 && p.t > 0) v = p.sf * 144 * p.t;
    else if (p.shape === "wall" && p.l > 0 && p.h > 0 && p.t > 0) v = p.l * p.h * p.t;
    else if (p.shape === "foot" && p.l > 0 && p.w > 0 && p.t > 0) v = p.l * p.w * p.t;
    else if (p.shape === "round" && p.d > 0 && p.h > 0) v = Math.PI * p.d * p.d / 4 * p.h;
    else if (p.shape === "steps" && p.w > 0 && p.rise > 0 && p.run > 0 && p.count > 0) { v = p.w * p.run * p.rise * p.count * (p.count + 1) / 2; c = 1; }
    else if (p.shape === "vol" && p.cy > 0) { v = p.cy * 46656; }
    return v == null ? null : v * c / 46656;
  }
  function concrete(cy, waste, price, truck) {
    truck = truck > 0 ? truck : 10;
    var need = cy * (1 + (waste || 0) / 100), order = Math.ceil(need * 4 - 1e-6) / 4, t = up(order / truck), last = order - truck * (t - 1);
    return { exact: cy, need: need, order: order, trucks: t, last: last, truck: truck, small: last < 5, bags: order < 1.01 ? up(need * 27 / 0.6) : null, cost: price > 0 ? order * price : null };
  }

  // what a concrete sub counts: square feet of slab or of one side of a wall, feet of wall, footing and column
  function concSize(ps) {
    var o = { sf: 0, ft: 0 };
    ps.forEach(function (p) {
      var c = p.count > 0 ? p.count : 1;
      if (p.shape === "slab" && p.l > 0 && p.w > 0) o.sf += p.l * p.w / 144 * c; else if (p.shape === "area" && p.sf > 0) o.sf += p.sf * c;
      else if (p.shape === "wall" && p.l > 0) { o.ft += p.l / 12 * c; o.sf += p.l * (p.h || 0) / 144 * c; } else if (p.shape === "foot" && p.l > 0) { o.ft += p.l / 12 * c; o.sf += p.l * (p.w || 0) / 144 * c; }
      else if (p.shape === "round" && p.d > 0) { o.sf += Math.PI * p.d * p.d / 576 * c; o.ft += (p.h || 0) / 12 * c; }
    });
    return o;
  }
  // feet of rebar, with 10% for the overlaps. every: inches between the bars, both ways. bars: how many run through a footing or a column
  function rebar(ps, every, bars) {
    var ft = 0;
    ps.forEach(function (p) {
      var c = p.count > 0 ? p.count : 1, a = p.shape === "slab" ? [p.l, p.w] : p.shape === "wall" ? [p.l, p.h] : null, x = 0;
      if (a) { if (every > 0 && a[0] > 0 && a[1] > 0) x = ((Math.floor(a[1] / every + 1e-9) + 1) * a[0] + (Math.floor(a[0] / every + 1e-9) + 1) * a[1]) / 12; }
      else if (p.shape === "area") { if (every > 0 && p.sf > 0) x = 2 * p.sf * 12 / every; }
      else if (bars > 0 && p.shape === "foot" && p.l > 0) x = bars * p.l / 12;
      else if (bars > 0 && p.shape === "round" && p.h > 0) x = bars * p.h / 12;
      ft += x * c;
    });
    return ft * 1.1;
  }

  // ---------- stairs ----------
  // o: rise (floor to floor), tread, max riser, more (one more or fewer risers), floor (thickness of the floor above), head (headroom)
  function stairs(o) {
    if (!(o.rise > 0)) return null;
    var tread = o.tread > 0 ? o.tread : 10, max = o.max > 0 ? o.max : 7.75, r = Math.max(1, up(o.rise / max) + (o.more || 0)), h = o.rise / r, tr = r - 1, run = tr * tread;
    var out = { risers: r, riser: h, treads: tr, tread: tread, run: run, str: Math.sqrt(run * run + (h * tr) * (h * tr)), deg: Math.atan(h / tread) * 180 / Math.PI, ok: h <= 7.75 + 1e-6 && tread >= 10 - 1e-6, step: 2 * h + tread, thick: o.thick > 0 ? o.thick : 1 };
    out.buy = 2 * up((out.str + 12) / 24);                                    // the top step is the floor itself; plus a foot to cut the ends
    out.first = h - out.thick;
    // open the floor above until 6'8" is clear over the nosing line
    out.open = ((o.head > 0 ? o.head : 80) + (o.floor > 0 ? o.floor : 12)) / h * tread;
    return out;
  }

  // ---------- wall studs. His rule: 1 per space, 1 more per wall, 4 more per opening ----------
  function studs(walls, oc, waste) {
    var o = { studs: 0, plates: 0, sheets: 0, sf: 0, len: 0, n: 0 };
    walls.forEach(function (w) {
      if (!(w.l > 0)) return;
      var c = w.count > 0 ? w.count : 1;
      o.n += c; o.len += w.l * c; o.studs += (up(w.l / oc) + 1 + 4 * (w.open || 0)) * c; o.plates += w.l * 3 * c;
      if (w.h > 0) o.sf += w.l * w.h / 144 * c;
    });
    if (!o.n) return null;
    var k = 1 + (waste || 0) / 100;
    o.buy = up(o.studs * k); o.p16 = up(o.plates / 192 * k); o.sheets = up(o.sf / 32 * k);
    return o;
  }
  // the precut stud for a wall height (3 plates = 4 1/2")
  function stud(h) { if (!(h > 0)) return null; var l = h - 4.5, P = [[92.625, '92-5/8"'], [104.625, '104-5/8"'], [116.625, '116-5/8"']]; for (var i = 0; i < P.length; i++) if (Math.abs(P[i][0] - l) <= 0.51) return { len: P[i][0], pre: P[i][1] }; return { len: l, pre: "" }; }

  // ---------- drywall and paint: same rules as the estimate ----------
  // room: l, w, h (inches), doors, wins, ceil (1/0), walls (1/0)
  function board(rooms, o) {
    var W = 0, C = 0, n = 0;
    rooms.forEach(function (r) {
      var c = r.count > 0 ? r.count : 1;
      if (r.shape === "wall") { if (r.l > 0 && r.h > 0) { W += Math.max(0, r.l * r.h / 144 * (r.sides > 0 ? r.sides : 1) - ((r.doors || 0) * 21 + (r.wins || 0) * 15) * (r.sides > 0 ? r.sides : 1)) * c; n += c; } return; }
      if (r.shape === "ceil") { if (r.l > 0 && r.w > 0) { C += r.l * r.w / 144 * c; n += c; } return; }
      if (r.shape === "pa") { if (r.sf > 0 && r.perim > 0 && r.h > 0) { W += Math.max(0, r.perim * r.h / 144 - (r.doors || 0) * 21 - (r.wins || 0) * 15); C += r.sf; n++; } return; }      // an odd shape: its area and wall length
      if (!(r.l > 0 && r.w > 0 && r.h > 0)) return;
      n += c; W += Math.max(0, 2 * (r.l + r.w) * r.h / 144 - (r.doors || 0) * 21 - (r.wins || 0) * 15) * c; C += r.l * r.w / 144 * c;
    });
    if (!n) return null;
    var sf = W + C, k = 1 + (o.waste || 0) / 100, one = { 8: 32, 10: 40, 54: 54 }[o.sheet] || 48;
    return { walls: W, ceil: C, sf: sf, sheets: up(sf * k / one), full: up(sf * k / one) * one, mud: up(sf / 450), tape: up(sf / 1200), screws: up(sf / 1000), primer: up(sf / 300), wallp: up(W * 2 / 375), ceilp: up(C * 2 / 375) };
  }

  // ---------- areas ----------
  function area(p) {
    var c = p.count > 0 ? p.count : 1, a = null;
    if (p.shape === "rect" && p.l > 0 && p.w > 0) a = p.l * p.w / 144;
    else if (p.shape === "tri" && p.l > 0 && p.w > 0) a = p.l * p.w / 288;
    else if (p.shape === "round" && p.d > 0) a = Math.PI * p.d * p.d / 576;
    else if (p.shape === "trap" && p.l > 0 && p.l2 > 0 && p.w > 0) a = (p.l + p.l2) / 2 * p.w / 144;
    else if (p.shape === "sf" && p.sf > 0) a = p.sf;
    return a == null ? null : a * c * (p.minus ? -1 : 1);
  }

  // ---------- roof over a rectangle ----------
  function roof(o) {
    if (!(o.l > 0 && o.w > 0 && o.p >= 0)) return null;
    var oh = o.oh || 0, f = Math.sqrt(1 + o.p * o.p / 144), sf = (o.l + 2 * oh) * (o.w + 2 * oh) / 144 * f, half = o.kind === "shed" ? o.w : o.w / 2, k = 1 + (o.waste || 0) / 100;
    var r = { factor: f, sf: sf, sq: sf / 100, buy: Math.ceil(sf / 100 * k * 3 - 1e-6) / 3, bundles: up(sf / 100 * k * 3), deg: Math.atan(o.p / 12) * 180 / Math.PI, rise: half * o.p / 12, raf: half * f, tail: oh * f };
    r.total = r.raf + r.tail * (o.kind === "shed" ? 2 : 1);
    r.ridge = o.kind === "shed" ? 0 : o.kind === "hip" ? Math.max(0, o.l - o.w) : o.l + 2 * oh;
    if (o.kind === "hip") r.hip = Math.sqrt(2 * half * half + r.rise * r.rise) * (half ? (half + oh) / half : 1);
    return r;
  }

  // ---------- dirt that is driven away ----------
  // A truck is often full by weight before it is full by size. The loads are counted both ways, and the higher number is the right one.
  // cy: the hole, grow: % more when it is loose, lb: one loose yard, ty: yards that fit in the truck, tt: tons it may carry
  function haul(cy, grow, lb, ty, tt) {
    var yl = cy * (1 + (grow || 0) / 100), ton = yl * (lb || 0) / 2000, a = ty > 0 ? up(yl / ty) : 0, b = tt > 0 ? up(ton / tt) : 0;
    return { yb: cy, yl: yl, ton: ton, lb: ton * 2000, load: Math.max(a, b), size: a, weight: b };
  }
  // ---------- stone, sand, topsoil that is brought ----------
  function fill(cy, pack, tpy, tt) { var yd = cy * (1 + (pack || 0) / 100), ton = yd * (tpy || 0); return { yd: yd, ton: ton, lb: ton * 2000, load: tt > 0 ? up(ton / tt) : 0 }; }

  // ---------- the client's price ----------
  // a: the supplier's price, b: shipping (our guess), m: markup %, c: installation, s: storage, x: the real shipping bill, when it is there
  function client(o) {
    var a = o.a || 0, b = o.b || 0, p = a * (1 + (o.m || 0) / 100) + b + (o.c || 0) + (o.s || 0), u = p > 0 ? Math.min(1, up((a + b) / p * 20) / 20) : 0;
    return { p: p, left: a * (o.m || 0) / 100 - (o.x > 0 ? o.x - b : 0), pct: Math.round(u * 100), up: p * u, rest: p - p * u };
  }

  // ---------- even spacing ----------
  // total length, width of one piece, largest gap allowed or the number of pieces. ends: gap (space at both ends), half, piece (one at each end)
  function spacing(o) {
    var L = o.len, w = o.w > 0 ? o.w : 0, c = o.n > 0 ? Math.round(o.n) : null, g = o.gap > 0 ? o.gap : null, gaps;
    if (!(L > 0) || (!c && !g)) return null;
    function G(k) { return o.ends === "piece" ? k - 1 : o.ends === "half" ? k : k + 1; }
    if (!c) { c = o.ends === "gap" ? 0 : o.ends === "half" ? 1 : 2; while (c < 5000 && (L - c * w) / G(c) > g + 1e-6) c++; if (c === 0) return { n: 0, gap: L, marks: [] }; }
    gaps = G(c);
    var s = gaps > 0 ? (L - c * w) / gaps : 0;
    if (s < 0) return { bad: 1 };
    var at = o.ends === "piece" ? w / 2 : o.ends === "half" ? s / 2 + w / 2 : s + w / 2, marks = [];
    for (var i = 0; i < c; i++) marks.push(at + i * (s + w));
    return { n: c, gap: s, oc: s + w, marks: marks };
  }

  // ---------- the feet-and-inches calculator ----------
  // a value: { v, d }  d = 0 number, 1 length (in), 2 area (sq in), 3 volume (cu in)
  function op(a, o, b) {
    if (o === "+" || o === "-") {
      var d = a.d;
      if (a.d !== b.d) { if (a.d + b.d === 1) d = 1; else return { err: "mix" }; }     // 8' + 6 → 6 inches
      return { v: o === "+" ? a.v + b.v : a.v - b.v, d: d };
    }
    if (o === "*") return a.d + b.d > 3 ? { err: "big" } : { v: a.v * b.v, d: a.d + b.d };
    if (!b.v) return { err: "zero" };
    return a.d - b.d < 0 ? { err: "div" } : { v: a.v / b.v, d: a.d - b.d };
  }

  return { len: len, num: num, fmt: fmt, fmtIn: fmtIn, n: n, money: money, square: square, slope: slope, yards: yards, concrete: concrete, stairs: stairs, studs: studs, stud: stud, board: board, area: area, roof: roof, haul: haul, fill: fill, client: client, concSize: concSize, rebar: rebar, spacing: spacing, op: op, up: up, r2: r2 };
})();

/* BreezePoint calculators: the screens. The same file runs in the phone app and in the sheet window.
   TOOLS.mount(root, host)   host: { touch, get(k), set(k,v), load(project), measure(project,items), put(value,force), share(text), toast(msg) } */
var TOOLS = (function () {
  "use strict";
  // ---------- all text ----------
  var X = {
    title: "Calculators", all: "Calculators", back: "Back", withPr: "With prices", noPr: "Measuring", noHouse: "Pick a house", clear: "Clear", cost: "Cost", share: "Share", copied: "Copied", next: "Next", hide: "Hide keyboard", done: "Done", add: "+ Add another", from: "From the plans", close: "Close", count: "How many",
    toCell: "Put in the cell", toCellHint: "Click a cell in the sheet, then the arrow next to a number.", putOk: function (a) { return "Put in " + a; }, putAsk: function (a, w) { return a + " has \u201c" + w + "\u201d in it. Replace it?"; }, replace: "Replace", cancel: "Cancel",
    fill: "Fill in the sizes to see the answer.", bad: "I can\u2019t read that size.", nothing: "The plans have nothing for this.",
    calc: { mix: "Feet and square feet can\u2019t be added. Use Tile & floors to add rooms.", big: "That is more than length \u00d7 width \u00d7 height.", zero: "Can\u2019t divide by zero.", div: "Can\u2019t divide that way around." },
    sqft: "sq ft", cuyd: "cu yd", cuft: "cu ft",
    lv: { L0: "Basement", L1: "First floor", L2: "Second floor", L3: "Third floor", GARAGE: "Garage", ATTIC: "Attic" },
    name: { num: "Plain calculator", feet: "Feet & inches", square: "Square check", slope: "Slope", concrete: "Concrete", stairs: "Stairs", studs: "Wood walls", board: "Drywall", paint: "Paint", area: "Tile & floors", roof: "Roof", dirt: "Dirt to haul away", stone: "Stone, sand, topsoil", insul: "Insulation", brick: "Brick & siding", trim: "Trim & baseboard", hours: "Work by the hour", client: "Client\u2019s price", markup: "Markup", space: "Even spacing", convert: "mm to feet", house: "House numbers" },
    f: { len: "Length", wid: "Width", ht: "Height", thick: "Thickness", deep: "Depth", dia: "Across", sf: "Square feet", a: "One side", b: "Other side", d1: "Diagonal 1 (if measured)", d2: "Diagonal 2 (if measured)", dist: "Distance", drop: "Drop", rise: "Height to climb", perFt: "Slope, inches per foot",
      waste: "Extra for waste, %", truck: "Yards in a truck", stepH: "Step height", stepD: "Step depth", steps: "Steps", floorToFloor: "Floor to floor", tread: "Tread depth", max: "Highest step allowed", fl: "Floor thickness above",
      open: "Windows and doors", oc: "Stud every", doors: "Doors", wins: "Windows", sides: "Sides", sheet: "Sheet", box: "Sq ft in a box", side2: "Other long side", oh: "Overhang", pitch: "Pitch (rise in 12)", total: "Total length", pw: "Width of one piece", gap: "Largest space", n: "How many", rb: "Rebar every, inches", bars: "Bars that run through", grow: "Grows when dug, %", lb: "One loose yard weighs, lb", ty: "Truck holds, yards", tt: "Truck may carry, tons", tpy: "Tons in one yard", tpy2: "Tons in one yard", tpy3: "Tons in one yard", pack: "Extra for packing, %", pack3: "Extra for packing, %", tb: "One truck brings, tons", coats: "Coats", cov: "One gallon covers, sq ft", pdoors: "Doors to paint", foam: "Foam, inches thick", bagc: "A bag or roll covers, sq ft", glue: "A bag of glue covers, sq ft", bricks: "Bricks in one sq ft", piece: "One piece is, ft", ops: "Doors and windows with trim", men: "Men", hday: "Hours a day", days: "Days", mach: "Machine hours", mmin: "Machine minimum, hours", ca: "Supplier\u2019s price, $", cb: "Shipping, duty, handling, $", cm: "Your markup, %", cc: "Installation, $", cs: "Storage, $", cx: "Real shipping bill, $", kc: "It costs you, $", km: "Markup, %", kp: "Price you ask, $", ksf: "Square feet", v1: "Size", v2: "Second size (if any)", unit: "Typed in" },
    o: { find: { drop: "Find the drop", slope: "Find the slope", len: "Find the length" }, ends: { gap: "Space at both ends", half: "Half a space at the ends", piece: "One at each end" }, kind: { gable: "Gable", hip: "Hip", shed: "Shed" }, stone: { gravel: "Stone", sand: "Sand", topsoil: "Topsoil" }, wood: { 4: "2x4", 6: "2x6" }, sheet: { 8: "4x8", 10: "4x10", 12: "4x12", 54: "54\u2033 x 12" }, oc: { 12: "12\u2033", 16: "16\u2033", 24: "24\u2033" }, sides: { 1: "One side", 2: "Both sides" }, unit: { mm: "mm", cm: "cm", m: "m", "in": "inches", ft: "feet" }, minus: { 0: "Add", 1: "Take away" } },
    shape: { slab: "Slab", area: "Slab by sq ft", wall: "Wall", foot: "Footing", round: "Round pier", steps: "Steps", room: "Room", ceil: "Ceiling only", rect: "Rectangle", tri: "Triangle", trap: "Uneven", circle: "Circle", hole: "Length and width", digsf: "By square feet", sfq: "By square feet", run: "One length", gable: "Gable end" },
    square: { big: "Both diagonals should be", tri: "Quick check with a tape", triV: function (a, b, c) { return "Mark " + a + " on one side and " + b + " on the other. Between the marks: " + c; }, ok: function (d) { return "Square. The diagonals are " + (d ? d + " apart." : "the same."); }, off: function (d, m, l) { return "Out of square. The diagonals are " + d + " apart. Slide one long side about " + m + " so diagonal " + l + " gets shorter."; }, odd: "Both diagonals are off. One of the sides is not the length you typed. Measure the sides again." },
    slope: { drop: "Drop", per: "Slope", len: "Length", inFt: function (n) { return n + "\u2033 per foot"; }, pct: "Percent", deg: "Angle", one: "Ratio", oneV: function (n) { return "1 in " + n; }, tip: "Usual: drain pipe 1/4\u2033 per foot, patio away from the house 1/4\u2033, ground by the house 6\u2033 in the first 10 feet, ramp 1\u2033." },
    con: { big: "Order", exact: "Exact", need: function (w) { return "With " + w + "% extra"; }, trucks: "Trucks", trV: function (n, t, last) { return n === 1 ? "1 truck" : n + " trucks: " + (n - 1) + " full (" + t + " yd), last one " + last + " yd"; }, bags: "Or bags, 80 lb", sf: "Square feet", ft: "Feet of wall, footing, column", steel: "Rebar, with 10% for overlaps", steelV: function (a, b) { return a + " ft, " + b + " bars of 20 ft"; }, small: function (l) { return "The last truck is only " + l + " yd. Ask about the short-load fee, or pour it together with something else."; }, tip: "Order the last truck when you see how much is left to fill." },
    st: { big: function (n) { return n + " steps up, each"; }, treads: "Treads", trV: function (n, d) { return n + " at " + d; }, run: "Total run", buy: "Board for each side", buyV: function (n) { return "2x12, " + n + " ft"; }, first: "First step on the board", firstV: function (a, t) { return a + " (" + t + " shorter)"; }, open: "Opening for 6\u2019 8\u2033 of headroom", feel: "Two steps up plus a tread", feelV: function (n, ok) { return n + (ok ? ", comfortable" : ", 24\u2033 to 25\u2033 feels best"); }, more: "One more step", less: "One less step", bad: "Too steep for the usual code: steps up to 7-3/4\u2033 high and treads at least 10\u2033 deep. Check the village." },
    stud: { big: "Studs to buy", exact: "Studs without extra", plates: "Plates, 16 ft", osb: "OSB, 4x8, one side", bf: "Board feet, studs and plates", sf: "Square feet of wall", len: "Stud length", pre: " (precut)", mark: "First mark", markV: function (a, b) { return a + " from the end, then every " + b; }, tip: "1 stud per space, 1 more for each wall, 4 more for each window or door. Plates: 1 bottom, 2 top." },
    bd: { big: "Sheets", sf: "Walls and ceilings", sf2: "To paint", mud: "Joint compound, 4.5 gal", tape: "Tape, 500 ft", screws: "Screws, 5 lb", buy: "Square feet you buy", tip: "A door takes off 21 sq ft, a window 15. Same rules as the estimate." },
    pt: { big: "To paint", primer: "Primer, 1 coat", wall: function (n) { return "Wall paint, " + n + (n === 1 ? " coat" : " coats"); }, ceil: function (n) { return "Ceiling paint, " + n + (n === 1 ? " coat" : " coats"); }, all: "Paint in all", bkt: "5-gallon buckets", gal: "gal", tip: "New drywall drinks more: then take 300 for one gallon." },
    ar: { big: "Area", need: function (w) { return "With " + w + "% extra"; }, boxes: "Boxes", yd: "Square yards", buy: "Square feet you buy", glue: "Bags of glue" },
    rf: { big: "Roof area", sq: "Squares", buy: function (w) { return "Shingles with " + w + "% extra"; }, buyV: function (b) { return b + " bundles"; }, osb: "Boards, 4x8", raf: "Rafter, with overhang", rafV: function (a, b) { return a + " (" + b + " without overhang)"; }, rise: "Ridge above the wall", ridge: "Ridge length", hip: "Hip, with overhang", deg: "Angle" },
    dt: { big: "To haul away", hole: "In the ground", loose: function (p) { return "On the truck, " + p + "% more"; }, tons: "Tons", loads: "Truckloads", why: function (a, b) { return b > a ? "By size it would be " + a + " loads, but the trucks are full by weight first." : a > b && b ? "By weight it would be " + b + " loads, but the trucks are full by size first." : ""; }, tip: "Wet earth weighs about 2,700 lb a loose yard, clay 2,800, dry packed earth 2,550, topsoil 1,600. Ask him how many tons his truck may carry." },
    fl: { big: "To order", space: "Space to fill", order: function (p) { return "To order, " + p + "% more for packing"; }, tons: "Tons, about", loads: "Truckloads", sf: "Square feet", tip: "To check a bill, add up the tons on the scale tickets." },
    is: { big: "Area", bf: "Board feet of foam", bags: "Bags or rolls", tip: "One board foot is 1 sq ft, 1 inch thick. 3 inches of closed-cell foam are about R-20." },
    bk: { big: "Wall to cover", bricks: "Bricks", sq: "Squares, for siding", tip: "6.75 bricks a sq ft is for the usual size. Bigger bricks need fewer. Put 0 for siding." },
    tr: { big: "Feet of trim", buy: function (w) { return "With " + w + "% extra"; }, pc: function (n) { return "Pieces of " + n + " ft"; }, op: "Doors and windows", tip: "A room counts 3 ft less for each door. Each side of a door that gets a frame counts as one." },
    hr: { big: "Hours of all men", mach: "Machine hours you pay", day: "Days", tip: "Ask when his clock starts: at the yard, or when he gets to the house." },
    cl: { big: "Client\u2019s price", up: function (p) { return "Up front, " + p + "%"; }, rest: "After installation", left: "Left for you", tip: "The client sees one price. Shipping is your guess and never mentioned to him. When the real bill comes, his price stays, only what is left for you changes.", less: "The real shipping bill is higher than your guess and your markup together." },
    mk: { big: "Price to ask", profit: "Left for you", margin: "That is of the price", mk: "Markup on your cost", sf: "Per sq ft, price", sfc: "Per sq ft, your cost", tip: "Markup is counted on the cost, margin on the price: 45% markup is a 31% margin." },
    sp: { big: "Space between", n: "Pieces", oc: "Center to center", marks: "Marks from the left end to each center", bad: "They don\u2019t fit. Use fewer or thinner pieces.", tip: "Railings: a 4\u2033 ball must not fit through, so keep the space under 4\u2033." },
    cv: { ftin: "Feet and inches", inch: "Inches", ft: "Feet", mm: "mm", m: "m", sf: "Square feet", m2: "Square meters" },
    fx: { h: "Missing numbers", left: function (m, r) { return [m ? m + " missing" : "", r ? r + " to check" : ""].filter(Boolean).join(", "); }, sub: function (m, r) { return (m ? m + (m === 1 ? " number is" : " numbers are") + " missing" : "") + (m && r ? ", " : "") + (r ? r + " to check" : ""); }, hint: "Go with the tape. Type what you measure, or press \u2713 Right when the number is right.", all: "Nothing is missing. Everything is checked.", right: "Right", undo: "Undo", why: "From the plans: ", sheet: "Sheet ", zero: "not counted yet", use: function (s) { return "missing, I count with " + s; }, out: "Outside & roof", found: "Foundation", noTape: "Not with a tape", noTapeH: "These come from the plans or from your supplier: roof lumber, areas of walls. Press \u2713 Right, or type the number. Long ones are easier on the computer.", list: "Several lengths. Change them on the computer, or press \u2713 Right.", l: "Length", w: "Width", sf: "or sq ft", n: "how many", roomH: "Length and width give the size. For an odd shape type the sq ft.", empty: "Type a number first, or press \u2713 Right.", both: "Type both sides.", old: "This needs the newest script in the sheet (10.6).", offline: "No signal, and this list was not opened before. Try again with signal.",
      k: { w: "Width", h: "Height", ht: "Height", len: "Length", width: "Width", thick: "How thick", span: "Span", drop: "How deep", tile_ht: "Tile height", area: "Size", perim: "Around the room", ceil_ht: "Ceiling height", count: "How many", qty: "How much", splash_len: "Backsplash length", shelving_lf: "Shelf length", base_lf: "Baseboard length", guard_lf: "Railing length", handrail_lf: "Handrail length", gable_area: "Gable size", gross_area: "Wall size", net_area: "Wall size without windows and doors", sf_plan: "Floor size", size: "Lumber size", "CEIL.len": "Tray, length", "CEIL.width": "Tray, width", "CEIL.drop": "Tray, how deep" } },
    hs: { hint: "Tap a line to see the plan number or type what you measured.", find: "Find a room, wall or window", plan: "Plan", meas: "Measured", save: "Save", saved: "Saved. The estimate uses it now.", queued: "Saved on this phone. It goes to the sheet when there is signal.", undo: "Go back to the plan number", waiting: function (n) { return n + " measurement" + (n === 1 ? "" : "s") + " not sent yet"; }, sendNow: "Send now", failed: "Not sent. It will try again.", none: "No houses yet. Put the plans in with \ud83d\udcd0 Plans \u2192 Project data.", offline: "No signal, and this house was not opened before. Try again with signal.", loading: "Loading\u2026", tryAgain: "Try again", use: "Use it in", pick: "Which house?", how: "A house shows here once its plans are in the sheet: \ud83d\udcd0 Plans \u2192 Project data.", refresh: "Get the newest numbers", old: "This needs the newest script in the sheet (8.4).",
      kinds: { ROOM: "Rooms", WALL: "Walls", OPEN: "Windows & doors", FOUND: "Foundation", SLAB: "Slabs", STAIR: "Stairs", CEIL: "Ceilings", ROOF: "Roof" },
      f: { l: "Length", w2: "Width", ceil_ht: "Ceiling height", len: "Length", ht: "Height", w: "Width", h: "Height", thick: "Thickness", width: "Width", area: "Square feet", risers: "Steps up", riser_ht: "Step height", tread: "Tread depth", opening_len: "Opening length", opening_w: "Opening width", drop: "Drop", pitch: "Pitch", slope_area: "Roof area" } },
    sz: { high: function (s) { return s + " high"; }, deep: function (s) { return s + " deep"; }, thick: function (s) { return s + " thick"; }, across: function (s) { return s + " across"; }, around: function (s) { return s + " of wall"; }, steps: function (n, a, b) { return n + " steps, " + a + " up and " + b + " deep"; }, times: function (n) { return n + " of them"; }, doors: function (n) { return n + (n === 1 ? " door" : " doors"); }, wins: function (n) { return n + (n === 1 ? " window" : " windows"); }, open: function (n) { return n + (n === 1 ? " opening" : " openings"); }, both: "both sides", minus: "taken away" },
    un: { yd: ["a yard", "yd"], yl: ["a yard on the truck", "yd"], yb: ["a yard in the ground", "yd"], ton: ["a ton", "tons"], lb: ["a pound", "lb"], load: ["a truckload", "loads"], hr: ["an hour", "hours"], sf: ["a sq ft", "sq ft"], hsf: ["a sq ft of the house", "sq ft"], sfw: ["a sq ft you buy", "sq ft"], ft: ["a foot", "ft"], pc: ["a piece", "pieces"], sh: ["a sheet", "sheets"], job: ["for the whole job", ""], gal: ["a gallon", "gal"], bkt: ["a 5-gallon bucket", "buckets"], sq: ["a square (100 sq ft)", "squares"], bd: ["a bundle", "bundles"], bag: ["a bag or roll", "bags"], bf: ["a board foot", "board ft"], rft: ["a foot of rebar", "ft"], bar: ["a 20 ft bar", "bars"], rl: ["a roll", "rolls"], th: ["1,000 bricks", "thousand"], box: ["a box", "boxes"], op: ["a door or window", "of them"], dr: ["a door", "doors"], mh: ["an hour for each man", "hours"], mch: ["a machine hour", "hours"], day: ["a day", "days"], pl: ["a foot of plate", "ft"], st: ["a stud", "studs"] },
    unh: { rft: "One foot of bar. 10% for overlaps is counted in.", bar: "Bars come 20 feet long. Overlaps are counted in.", rl: "One roll covers 750 sq ft.", gal: "One gallon can. All coats are counted in.", bkt: "5 gallons at once. Usually cheaper than five single cans.", dr: "One door, both sides.", st: "One stud, cut to length at the yard.", pl: "One foot of 2x4 or 2x6.", bd: "3 bundles cover one square.", bag: "How much one covers is a box in the sizes. Check it there.", box: "Only full boxes, with the waste in them.", pc: "Each piece by itself.", op: "One door or window with its whole frame.", yd: "He counts cubic yards. One yard is 27 cubic feet.", yl: "Yards after digging, loose on the truck. This is what haulers mean most of the time.", yb: "Yards before digging: the hole itself, the way the plans show it. It\u2019s fewer yards than on the truck.", ton: "2,000 pounds. Ask for the scale ticket of every load.", lb: "Pounds, used at the dump or the scale.", load: "One full truck. Always ask how many yards or tons he loads.", hr: "By the clock. Ask when it starts: at the yard, or when he gets to the house.", job: "One price for everything. It doesn\u2019t change if the amount changes.", hsf: "By the size of the house, not of the walls. Many painters like this one.", sfw: "By what you buy, with the waste in it.", sq: "Roofers and siding people count 100 square feet as one \u201csquare\u201d.", bf: "One square foot, one inch thick. Used for foam and lumber.", mh: "Every man counts. 3 men for 8 hours are 24 hours.", mch: "Only the hours the machine is there. Many have a minimum of 4.", th: "Masons and brick yards count by the thousand.", day: "The whole crew or the machine for one day.", sf: "Square feet, without waste.", sh: "By the sheet: then you pay for the waste too.", ft: "Running feet." },
    pr: { h: "Prices", off: function (n) { return "Offer " + n; }, who: "Who is it from?", hours: "How many hours", days: "How many days", hsf: "Sq ft of the house", all: "in all", fill: function (n) { return n === 1 ? "Fill in the price from my list" : "Fill in " + n + " prices from my list"; }, none: "No price yet", same: function (p, t) { return p + " is the same as " + t + "."; }, left: function (m, l) { return "The material alone is about " + m + " at your prices. So " + l + " is left for his work."; }, low: function (m) { return "The material alone costs more than this, about " + m + ". Ask what is left out."; }, need: function (l, w) { return l + ": now type " + w + "."; }, nothing: function (l, u) { return l + ": nothing to count by " + u + " here. Pick another way, or fill in the size."; }, cmp: "Next to each other", lowest: "lowest", more: function (m) { return m + " more"; }, save: "Save this offer", saved: "Saved offers", savedOk: "Saved with the house.", noWho: "Type who it is from first.", noTotal: "There is no price in this offer yet.", none2: "No saved offers yet for this calculator.", del: "Delete", clear: "Clear this offer", back: function (w) { return "\u201c" + w + "\u201d is here again."; }, help0: "Press any box, and this line tells you what it means.", start: "Pick how he counts, then type his price. Leave a line empty if it isn\u2019t in his price." },
    lines: {
      concrete: [["con", "Concrete", ["yd", "load", "job"], "What the plant or your sub wants for the concrete itself."], ["steel", "Rebar", ["rft", "bar", "job"], "The steel bars inside the concrete."], ["mesh", "Wire mesh", ["sf", "rl", "job"], "Only if you use mesh. A roll covers 750 sq ft."], ["pump", "Pump or conveyor", ["job", "yd", "hr"], "When the truck can\u2019t reach."], ["cold", "Winter service", ["yd", "job"], "Hot water and additives, from November to the end of March."], ["fuel", "Fuel or small load", ["load", "job"], "Extra for each truck, or when the last truck is half empty."], ["lab", "Labor", ["sf", "yd", "ft", "hr", "job"], "Forms, pouring and finishing. Leave it empty if it\u2019s in his price."]],
      dirt: [["haul", "Hauling it away", ["load", "yl", "yb", "ton", "lb", "hr", "job"], "The truck and the driver. This is where everybody counts in a different way."], ["dump", "Dump fee", ["load", "ton", "yl", "job"], "What the dump takes. Ask if it\u2019s in the hauling price."], ["dig", "Digging", ["hr", "yb", "job"], "The machine and its man. Leave it empty if the hauling price has it."], ["move", "Bringing the machine", ["job"], "One time, there and back."]],
      stone: [["mat", "Material", ["ton", "yd", "load", "lb", "job"], "The stone, sand or soil itself."], ["del", "Delivery", ["load", "job"], "Bringing it. Leave it empty if it\u2019s in the price."], ["lab", "Spreading and packing", ["hr", "yd", "ton", "sf", "job"], "The man and the machine at the house."]],
      board: [["lab", "Hanging, taping, sanding", ["sf", "sh", "hsf", "hr", "job"], "His work. Ask if he counts the wall or the sheets: by the sheet you pay for the waste too."], ["mat", "Sheets", ["sh", "sfw", "job"], "What the yard wants for one sheet."], ["mud", "Mud, tape, screws", ["sf", "job"], "Usually 5 to 8 cents a sq ft of wall."], ["carry", "Carrying it in", ["sh", "job"], "The truck with the arm, or men who carry it upstairs."]],
      paint: [["lab", "Painter", ["hsf", "sf", "hr", "job"], "His work. Ask if he counts the house or the walls."], ["mat", "Paint", ["gal", "bkt", "job"], "Leave it empty if he brings it."], ["prim", "Primer", ["gal", "bkt", "job"], "One coat on new drywall."], ["doors", "Doors", ["dr", "job"], "Leave it empty if they\u2019re in his price."]],
      studs: [["mat", "Studs", ["st", "bf", "job"], "Price of one stud. By the board foot, the plates are in it too."], ["pl", "Plates", ["pl", "job"], "Two on top, one at the bottom."], ["osb", "Boards outside", ["sh", "sf", "job"], "OSB or plywood. Leave it empty for inside walls."], ["lab", "Framer", ["sf", "ft", "hr", "job"], "His work. Ask what \u201ca foot of wall\u201d is with him: with boards or without."]],
      roof: [["lab", "Roofer", ["sq", "sf", "hr", "job"], "His work. Ask if ice barrier, vents and chimney flashing are in it."], ["mat", "Shingles", ["sq", "bd", "job"], "Three bundles make one square."], ["osb", "Boards", ["sh", "job"], "Price for one bad board to replace, or for a new roof."], ["dump", "Dumpster and cleanup", ["job"], "And the magnet for the nails."]],
      insul: [["lab", "Installer", ["sf", "bf", "hr", "job"], "Foam people often charge by the board foot: 1 sq ft, 1 inch thick."], ["mat", "Material", ["bag", "sf", "bf", "job"], "Leave it empty if he brings it."]],
      area: [["mat", "Material", ["sfw", "box", "job"], "Tile, wood or carpet."], ["lab", "Laying it", ["sf", "hr", "job"], "His work. Showers and backsplash cost more than floors: price them apart."], ["glue", "Glue and grout", ["bag", "job"], "Leave it empty if he brings it."], ["wet", "Waterproofing", ["sf", "job"], "Under and behind shower tile."]],
      brick: [["lab", "Mason or siding man", ["sf", "th", "sq", "hr", "job"], "His work. Ask if sand, mortar and cleaning are in it."], ["mat", "Bricks or siding", ["th", "pc", "sf", "sq", "job"], "The material. Brick yards count by the thousand."], ["steel", "Steel, ties, flashing", ["job", "sf"], "What\u2019s behind the bricks and above the windows."], ["scaf", "Scaffold, winter cover", ["job"], "Leave it empty if he brings it."]],
      trim: [["mat", "Material", ["ft", "pc", "job"], "Baseboard, casing or crown."], ["lab", "Carpenter, baseboard", ["ft", "hr", "job"], "His work for each foot."], ["ops", "Carpenter, doors and windows", ["op", "hr", "job"], "His work for each frame."], ["pnt", "Painting it", ["ft", "job"], "Leave it empty if the painter has it in his price."]],
      hours: [["men", "Men", ["mh", "day", "job"], "Price for one man and one hour. \u201cA day\u201d is for the whole crew."], ["mach", "Machine", ["mch", "day", "job"], "With its driver or without? Ask."], ["go", "Getting there", ["job", "day"], "The trailer, there and back."]]
    },
    help: {
      l: "How long. 12\u2019 6\u2033, 12.5\u2019 and 150 in all work.", w: "How wide, from side to side.", h: "How high, from the bottom to the top.", t: "How thick or how deep it is.", d: "Across, from edge to edge.", sf: "If you know the square feet already, type them here.", count: "How many of the same. For example 6 columns.", waste: "Cut and broken pieces nobody can use.", l2: "The other long side, when the two are not the same.", minus: "\u201cTake away\u201d is for a part that doesn\u2019t count, like an island or a window.", doors: "Each door takes off 21 sq ft.", wins: "Each window takes off 15 sq ft.", sides: "Both sides, when the wall stands in the middle of the house.",
      "concrete.waste": "The ground is never perfectly flat. 5 to 10 is usual.", "concrete.truck": "An ordinary concrete truck brings 10 yards.", "concrete.rb": "How far apart the bars are, both ways. Leave it empty if there is no rebar.", "concrete.bars": "How many bars run through a footing or a column. Leave it empty if there are none.",
      "dirt.t": "How deep, on average.", "dirt.grow": "Dug dirt is loose and takes more room. Clay grows 25 to 40%, sand 10 to 15%.", "dirt.lb": "Wet earth 2,700, clay 2,800, dry packed earth 2,550, topsoil 1,600.", "dirt.ty": "How much fits in. An ordinary dump truck holds 10 to 16 yards.", "dirt.tt": "How much weight he may load. Ask him. Heavy dirt reaches this first.",
      "stone.kind": "It knows how heavy a yard is. You can change the weight in the next box.", tpy: "Stone about 1.4. Wet material weighs more.", tpy2: "Sand about 1.35. Wet sand weighs more.", tpy3: "Topsoil about 1. Wet soil weighs more.", pack: "It gets smaller when you pack it. 10% is usual.", pack3: "Topsoil settles. 15% is usual.", tb: "Small trucks bring 14 tons, big ones 20 to 22. Ask for the scale ticket.",
      "studs.open": "Each window or door needs 4 more studs around it.", "studs.oc": "16 is usual. 24 saves wood where the code allows it.", "studs.waste": "Bent and cut pieces.", "studs.wood": "2x6 for outside walls, 2x4 inside.", "board.sheet": "The size of one sheet.", "board.waste": "Many corners and windows: 15.", coats: "How many times. The primer is extra.", cov: "It\u2019s on the can. New drywall drinks more, so take 300.", pdoors: "Count each door once, both sides.",
      "roof.p": "How steep. 8 means it goes up 8 inches on every 12.", "roof.oh": "How far the roof comes out over the wall.", "roof.waste": "A simple roof 10, many corners and valleys 15 to 20.", "roof.l": "Without the overhang.", "roof.w": "Without the overhang.",
      foam: "Only for foam. 3 inches of closed cell are about R-20.", bagc: "It\u2019s printed on the bag. More inches, less area.", "area.waste": "Straight 10, diagonal or herringbone 15 to 20.", box: "It\u2019s on the box.", glue: "Big tiles need more: 35 to 40.", bricks: "6.75 for the usual size, less for bigger bricks. 0 for siding.", piece: "Longer pieces, fewer joints.", ops: "Each side that gets a frame counts as one. Empty: it takes them from the rooms.", "trim.waste": "Corners cost material.",
      men: "How many people come.", hday: "Without the drive, if he agrees.", days: "How many days he\u2019s at the house. Half days count too: 1.5.", mach: "Leave it empty if there\u2019s no machine.", mmin: "Many charge 4 hours, even if they work 1.",
      ca: "What the supplier wants, without shipping.", cb: "Your guess, only for you. The client never hears about shipping.", cm: "Goes on the supplier\u2019s price only. Shipping gets no markup.", cc: "Leave it empty if you only bring it.", cs: "If it has to wait somewhere.", cx: "Fill it in when the bill comes. The client\u2019s price stays the same.",
      kc: "What it costs you in all.", km: "How much you add to your cost. Leave the price empty, and it is counted.", kp: "Or type a price, and see what is left.", ksf: "For the price per square foot. You can leave it empty.",
      "concrete.rise": "How high one step is.", "concrete.run": "How deep one step is, front to back.", "concrete.count": "How many of the same, or how many steps.",
      "square.a": "Measure one side.", "square.b": "Measure the side next to it.", "square.d1": "From corner to corner. If both are the same, it\u2019s square.", "square.d2": "The other way, corner to corner.",
      "slope.run": "How far it goes, measured level.", "slope.drop": "How much lower the end is.", "slope.per": "How many inches it drops on every foot.",
      "stairs.rise": "From the top of one finished floor to the top of the next.", "stairs.tread": "How deep you step, front to back. The code wants 10 inches or more.", "stairs.fl": "The floor above with its joists. It\u2019s for the headroom.",
      "space.len": "From wall to wall, or from post to post.", "space.w": "How wide one piece is, for example a baluster.", "space.gap": "The biggest space you allow. For a railing under 4 inches.", "space.n": "Leave it empty, and it is counted for you.",
      v1: "The size as it is written on the drawing.", v2: "The second side, if there is one."
    },
    nameIt: "Name it", nameEx: "kitchen, garage\u2026",
    send: { btn: "Send to a trade", co: "BreezePoint LLC", site: "breezepoint.homes", mode: { ask: "Ask for a price", show: "Show my numbers" }, askHint: "None of your prices go out.", showHint: "Your prices and totals are on it.", house: "House", houseEx: "Street address", to: "Who is it for (if you want)", note: "Scope of work, notes", noteEx: "Example: hang, tape and sand, level 4. Ready January 10.", pdfB: "PDF", text: "Text", total: "Total", copied: "Copied. Paste it into a text or an email.", fail: "The PDF did not load. Check the connection and try again.", saved: "PDF saved.",
      pdf_: { ask: function (t) { return "Price request: " + t; }, show: function (t) { return t + ": how I figured it"; } },
      line: { sf: "Price per sq ft", yd: "Price per yard", ton: "Price per ton", load: "Price per truckload", sq: "Price per square", ft: "Price per foot", sh: "Price per sheet", bf: "Price per board foot", th: "Price per 1,000 bricks", hr: "Price per hour", op: "Price per door or window", all: "Price for the whole job" },
      pdf: { to: "To: ", intro: "Please price the work below. Check the amounts, and write your own number next to any that you see differently.", show: "This is how I figured it. Tell me which number you see differently.", note: "Scope of work", areas: "Sizes", areaCols: ["Where", "Size", "Amount"], rows: "Amounts", askCols: ["What", "How much", "Your price, $"], money: "Prices", yours: "Your price", covers: ["Material and labor", "Labor only", "Material only"], not: "Not included in my price:", when: ["Can start:", "Days needed:", "Price good until:"], sign: ["Company", "Name", "Signature", "Date"],
        reply: function (a) { return "Please send me your price (" + a.map(function (q) { return q.toLowerCase(); }).join(", ") + "), what it covers (material and labor, or labor only), and when you can start."; } } },
    all_: function (what, n) { return "All " + what + " (" + n + ")"; },
    left_: function (n) { return ", " + n + " more with a size missing"; }
  };
  // ---------- small helpers ----------
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function L(k, l, u, o) { return Object.assign({ k: k, l: X.f[l], t: "len", u: u || "ft" }, o); }
  function N(k, l, o) { return Object.assign({ k: k, l: X.f[l], hk: l, t: "num" }, o); }
  function O(k, l, opts, d) { return { k: k, l: l ? X.f[l] : "", t: "opt", o: opts, d: d }; }
  var CNT = { k: "count", l: X.count, t: "num", ph: "1" };
  function lv(s) { return X.lv[s] || s || ""; }
  function low(s) { s = String(s || "").replace(/_/g, " "); if (s && s === s.toUpperCase() && /[A-Z]{3}/.test(s)) s = s.toLowerCase().replace(/\b(wc|tv|hvac)\b/g, function (w) { return w.toUpperCase(); }); return s.charAt(0).toUpperCase() + s.slice(1); }
  function fr(n) { var q = Math.round(n * 4), w = Math.floor(q / 4), f = ["", "1/4", "1/2", "3/4"][q % 4]; return w && f ? w + "-" + f : f || String(w); }     // 12.75 → 12-3/4
  function nb(s) { return String(s).replace(/(\d)-(\d)/g, "$1\u2011$2").replace(/(\d') (\d)/g, "$1\u00a0$2"); }      // a size never breaks over two lines
  var F = TL.fmt;

  var IC = {
    num: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>', feet: '<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>', square: '<rect x="4" y="5" width="16" height="14"/><path d="M4 19 20 5"/>', slope: '<path d="M3 18h18L3 8z"/>', concrete: '<path d="M3 15h18v4H3zM6 15l2-7h8l2 7M10 8V5h4v3"/>',
    stairs: '<path d="M3 20h5v-5h5v-5h5V5h3"/>', studs: '<path d="M3 4h18M3 20h18M5 4v16M10 4v16M14 4v16M19 4v16"/>', board: '<rect x="3" y="5" width="11" height="16"/><path d="M7 5V2.500h14V18h-7M8.500 5v16"/>', area: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>', roof: '<path d="M2 13 12 5l10 8M5 11v8h14v-8"/>',
    dirt: '<path d="M2 15h11V7H2zM13 10h4l4 3v2h-8z"/><circle cx="6.5" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/>', stone: '<path d="M2 19h20L15 9l-3 4-3-3z"/>', paint: '<path d="M5 4h12v5H5zM17 6h3v5h-8v3M10.5 14h3v7h-3z"/>', insul: '<path d="M5 3v18M19 3v18M5 6c5 0 9 3 14 0M5 12c5 0 9 3 14 0M5 18c5 0 9 3 14 0"/>', brick: '<path d="M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>', trim: '<path d="M4 3v18h17M8 3v14h13M4 17h4"/>', hours: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.6 2.4"/>', client: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.6 3.6-7 8-7s7.400 2.400 8 7"/>', markup: '<path d="M19 5 5 19"/><circle cx="7.500" cy="7.500" r="2.700"/><circle cx="16.500" cy="16.500" r="2.700"/>', space: '<path d="M4 4v16M9.3 4v16M14.6 4v16M20 4v16"/>', convert: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>', house: '<path d="M4 20V10l8-6 8 6v10zM10 20v-6h4v6"/>'
  };
  function icon(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + "</svg>"; }

  // ---------- drawings ----------
  function svg(w, h, s) { return '<svg class="tl-draw" viewBox="0 0 ' + w + " " + h + '" role="img" aria-hidden="true">' + s + "</svg>"; }
  function tx(x, y, s, a) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + (a || "middle") + '">' + e(s) + "</text>"; }
  function drawSquare(a, b, d) { var W = 170, H = Math.max(46, Math.min(90, W * Math.min(a, b) / Math.max(a, b))), x = 75, y = 12; return svg(320, H + 34, '<rect class="f" x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '"/><path class="g" d="M' + x + " " + (y + H) + "L" + (x + W) + " " + y + '"/><path class="d" d="M' + x + " " + y + "L" + (x + W) + " " + (y + H) + '"/>' + tx(x + W / 2, y + H + 16, F(Math.max(a, b))) + tx(x - 6, y + H / 2 + 4, F(Math.min(a, b)), "end") + tx(x + W + 6, y + 10, F(d), "start")); }
  function drawStairs(s) {
    var n = Math.min(s.treads, 18), W = 190, H = 84, tw = W / Math.max(1, n), th = H / (n + 1), p = "M34 " + (H + 10), x = 34, y = H + 10;
    for (var i = 0; i <= n; i++) { y -= th; p += "V" + y.toFixed(1); if (i < n) { x += tw; p += "H" + x.toFixed(1); } }
    return svg(320, H + 34, '<path class="f" d="' + p + "H" + (x + 14) + "V" + (H + 10) + 'Z"/>' + tx(34 + W / 2, H + 26, F(s.run)) + tx(x + 20, H / 2 + 12, F(s.riser * s.risers), "start"));
  }
  function drawSlope(s) { return svg(320, 74, '<path class="f" d="M40 14H260L260 44Z"/><path class="d" d="M40 14H260"/>' + tx(150, 9, F(s.run)) + tx(266, 34, F(s.drop), "start") + tx(130, 52, TL.n(s.pct, 1) + "%")); }
  function drawRoof(o, r) { var h = Math.min(74, Math.max(8, 95 * o.p / 12)); return o.kind === "shed" ? svg(320, h + 30, '<path class="f" d="M65 ' + (h + 10) + "H255V10Z\"/>" + tx(160, h + 26, F(o.w)) + tx(262, h / 2 + 14, F(r.rise), "start")) : svg(320, h + 30, '<path class="f" d="M65 ' + (h + 10) + "L160 10L255 " + (h + 10) + 'Z"/><path class="d" d="M160 10V' + (h + 10) + '"/>' + tx(160, h + 26, F(o.w)) + tx(166, h / 2 + 16, F(r.rise), "start")); }
  function drawSpace(o, r) {
    var W = 280, k = W / o.len, w = Math.max(2, (o.w || 0) * k), s = '<path class="d" d="M20 40H300"/>';
    if (r.n > 60) return "";
    r.marks.forEach(function (m) { s += '<rect class="b" x="' + (20 + m * k - w / 2).toFixed(1) + '" y="10" width="' + w.toFixed(1) + '" height="30"/>'; });
    return svg(320, 60, s + tx(160, 56, F(o.len)));
  }

  // ---------- the tools ----------
  // calc(v, pieces, state) → { big, cap, cell, rows: [[label, text, number for the cell, tall, cash]], tip, warn, good, draw,
  //   q: how much there is in every unit somebody may charge by, lq: the same, only for one price line, n: numbers for his list prices }
  function digOf(p) { return p.shape === "digsf" ? { shape: "area", sf: p.sf, t: p.t } : { shape: "slab", l: p.l, w: p.w, t: p.t }; }
  function trimFt(p) { return p.shape === "run" ? (p.l > 0 ? p.l / 12 * (p.count > 0 ? p.count : 1) : 0) : p.shape === "pa" ? Math.max(0, (p.perim || 0) / 12 - 3 * (p.doors || 0)) : p.l > 0 && p.w > 0 ? Math.max(0, (p.l + p.w) / 6 - 3 * (p.doors || 0)) : 0; }
  function flat(p) { return p.shape === "digsf" || p.shape === "sf" ? p.sf || 0 : p.l > 0 && p.w > 0 ? p.l * p.w / 144 : 0; }
  function has(re) { return function (v, st) { return ((st && st.p) || [{ shape: "slab" }]).some(function (x) { return x.list ? x.list.some(function (y) { return re.test(y.shape); }) : re.test(x.shape); }); }; }
  // what his own price list knows. It is shown in grey and counts only after he presses the button or types it. opt = an extra that isn't always there
  var LIST = {
    concrete: { con: { yd: function (P) { return P["conc:3000"]; } }, cold: { yd: function (P) { return P.winter; }, opt: 1 }, fuel: { load: function (P) { return P.fuel; }, job: function (P) { return P.shortload; }, opt: 1 }, pump: { job: function (P, v, ps) { var k = { wall: "wall", foot: "foot", slab: "slab", area: "slab" }[(ps[0] || {}).shape]; return k ? P["pump:" + k] : 0; }, opt: 1 } },
    stone: { mat: { ton: function (P, v) { return v.kind === "gravel" ? P.stone_slab : 0; } } },
    board: { mat: { sh: function (P, v) { return v.sheet === "12" ? P.std : 0; } }, mud: { job: function (P, v, ps, r) { return P.mud > 0 && P.tape > 0 && P.screws > 0 && r.n ? TL.r2(r.n.mud * P.mud + r.n.tape * P.tape + r.n.screws * P.screws) : 0; } } },
    paint: { mat: { gal: function (P) { return P.wallp; } }, prim: { gal: function (P) { return P.primer; } } },
    studs: { mat: { st: function (P, v, ps, r) { return r.n && r.n.len ? P["stud:2x" + v.wood + ":" + r.n.len] : 0; } }, pl: { pl: function (P, v) { var x = P["lum:2x" + v.wood + "x16"]; return x > 0 ? Math.round(x / 16 * 1000) / 1000 : 0; } }, osb: { sh: function (P) { return P.osb716; }, opt: 1 } },
    roof: { osb: { sh: function (P) { return P.osb716; }, opt: 1 } },
    insul: { mat: { bf: function (P) { return P.foamcc; } } }
  };
  function sumArea(ps) { var a = 0, any = false; ps.forEach(function (p) { var x = TL.area(p); if (x != null) { a += x; any = true; } }); return any ? Math.max(0, a) : null; }
  var ROOMS = { room: [L("l", "len"), L("w", "wid"), L("h", "ht", "ft", { d: "9'" }), N("doors", "doors", { ph: "0" }), N("wins", "wins", { ph: "0" })], wall: [L("l", "len"), L("h", "ht", "ft", { d: "9'" }), N("doors", "doors", { ph: "0" }), N("wins", "wins", { ph: "0" }), O("sides", "sides", X.o.sides, "1")], ceil: [L("l", "len"), L("w", "wid")] };
  var DEF = {
    square: { f: [L("a", "a"), L("b", "b"), L("d1", "d1"), L("d2", "d2")], plan: "rooms1", calc: function (v) {
      var s = TL.square(v.a, v.b, v.d1, v.d2); if (!s) return null;
      var r = { cap: X.square.big, big: F(s.d), cell: s.d / 12, rows: [], draw: drawSquare(v.a, v.b, s.d) };
      if (s.tri) r.rows.push([X.square.tri, X.square.triV(s.tri[0] + "'", s.tri[1] + "'", s.tri[2] + "'"), null, 1]);
      if (s.diff != null) { if (s.odd) r.warn = X.square.odd; else if (s.ok) r.good = X.square.ok(s.diff > 0.03 ? F(s.diff) : ""); else r.warn = X.square.off(F(s.diff), F(s.move), s.long); }
      return r; } },
    slope: { f: [O("find", "", X.o.find, "drop"), L("run", "dist", "ft", { when: function (v) { return v.find !== "len"; } }), L("drop", "drop", "in", { when: function (v) { return v.find !== "drop"; } }), L("per", "perFt", "in", { d: "1/4", when: function (v) { return v.find !== "slope"; }, chips: ["1/8", "1/4", "1/2", "1"] })], calc: function (v) {
      var s = v.find === "drop" ? TL.slope(v.run, null, v.per) : v.find === "slope" ? TL.slope(v.run, v.drop) : TL.slope(null, v.drop, v.per); if (!s) return { tip: X.slope.tip };
      var P = X.slope, per = P.inFt(TL.n(s.perFt, 3)), r = { rows: [], tip: P.tip, draw: s.drop > 0 ? drawSlope(s) : "" };
      if (v.find === "drop") { r.cap = P.drop; r.big = F(s.drop); r.cell = s.drop; } else if (v.find === "slope") { r.cap = P.per; r.big = per; r.cell = s.perFt; } else { r.cap = P.len; r.big = F(s.run); r.cell = s.run / 12; }
      if (v.find !== "slope") r.rows.push([P.per, per, s.perFt]);
      r.rows.push([P.pct, TL.n(s.pct, 2) + "%", TL.r2(s.pct)], [P.deg, TL.n(s.deg, 1) + "\u00b0", TL.r2(s.deg)]); if (s.one) r.rows.push([P.one, P.oneV(TL.n(s.one, 1)), TL.r2(s.one)]);
      return r; } },
    concrete: { shapes: { slab: [L("l", "len"), L("w", "wid"), L("t", "thick", "in", { d: "4" })], wall: [L("l", "len"), L("h", "ht"), L("t", "thick", "in", { d: "10" })], foot: [L("l", "len"), L("w", "wid", "in"), L("t", "deep", "in")], round: [L("d", "dia", "in"), L("h", "deep"), CNT], steps: [L("w", "wid"), L("rise", "stepH", "in", { d: "7" }), L("run", "stepD", "in", { d: "11" }), N("count", "steps")], area: [N("sf", "sf"), L("t", "thick", "in", { d: "4" })] },
      f: [N("waste", "waste", { d: "5" }), N("truck", "truck", { d: "10" }), N("rb", "rb", { ph: "0", when: has(/^(slab|area|wall)$/) }), N("bars", "bars", { ph: "0", when: has(/^(foot|round)$/) })], plan: "concrete", ask: ["yd", "sf", "all"],
      each: function (p) { var y = TL.yards(p); return y == null ? "" : TL.n(y) + " yd"; },
      calc: function (v, ps) {
        var cy = 0, any = false; ps.forEach(function (p) { var y = TL.yards(p); if (y != null) { cy += y; any = true; } }); if (!any) return null;
        var c = TL.concrete(cy, v.waste, 0, v.truck), P = X.con, z = TL.concSize(ps), st = TL.up(TL.rebar(ps, v.rb, v.bars)), r = { cap: P.big, big: fr(c.order) + " " + X.cuyd, cell: c.order, rows: [[P.exact, TL.n(cy) + " yd", TL.r2(cy)], [P.need(v.waste || 0), TL.n(c.need) + " yd", TL.r2(c.need)], [P.trucks, P.trV(c.trucks, TL.n(c.truck), fr(c.last)), c.trucks]] };
        if (c.bags) r.rows.push([P.bags, TL.n(c.bags), c.bags]); if (z.sf) r.rows.push([P.sf, TL.n(z.sf, 0), TL.r2(z.sf)]); if (z.ft) r.rows.push([P.ft, TL.n(z.ft, 1), TL.r2(z.ft)]);
        if (st) r.rows.push([P.steel, P.steelV(TL.n(st, 0), TL.up(st / 20)), st]);
        r.q = { yd: c.order, load: c.trucks, sf: z.sf, ft: z.ft, rft: st, bar: TL.up(st / 20), rl: TL.up(z.sf * 1.1 / 750) };
        if (c.small && !c.bags) r.warn = P.small(fr(c.last)); else if (c.trucks > 1) r.tip = P.tip;
        return r; } },
    stairs: { f: [L("rise", "floorToFloor", "in"), L("tread", "tread", "in", { d: "10" }), L("fl", "fl", "in", { d: "12" })], plan: "stairs", ask: ["all"], calc: function (v, ps, raw) {
      var s = TL.stairs({ rise: v.rise, tread: v.tread, floor: v.fl, more: +raw.more || 0 }), P = X.st; if (!s) return null;
      var ok = s.step >= 23.9 && s.step <= 25.6;
      return { cap: P.big(s.risers), big: F(s.riser), cell: TL.r2(s.riser), draw: drawStairs(s), warn: s.ok ? "" : P.bad, acts: [["more", 1, P.more], ["more", -1, P.less]],
        rows: [[P.treads, P.trV(s.treads, F(s.tread)), s.treads], [P.run, F(s.run), s.run / 12], [P.buy, P.buyV(s.buy), s.buy], [P.first, P.firstV(F(s.first), F(s.thick)), TL.r2(s.first)], [P.open, F(s.open), s.open / 12], [P.feel, P.feelV(TL.fmtIn(s.step), ok), TL.r2(s.step)]] }; } },
    studs: { shapes: { wall: [L("l", "len"), L("h", "ht", "ft", { d: "9' 1-1/8\"" }), N("open", "open", { ph: "0" })] }, f: [O("wood", "", X.o.wood, "4"), O("oc", "oc", X.o.oc, "16"), N("waste", "waste", { d: "10" })], plan: "walls", ask: ["sf", "ft", "all"],
      each: function (p) { return p.l > 0 ? F(p.l) : ""; },
      calc: function (v, ps) {
        var s = TL.studs(ps, +v.oc, v.waste), P = X.stud, k = 1 + (v.waste || 0) / 100, bf = 0; if (!s) return null;
        var hs = {}; ps.forEach(function (p) { if (p.l > 0 && p.h > 0) hs[p.h] = 1; if (p.l > 0) bf += ((TL.up(p.l / +v.oc) + 1 + 4 * (p.open || 0)) * (p.h || 0) / 12 + p.l * 3 / 12) * (p.count > 0 ? p.count : 1); }); hs = Object.keys(hs).map(Number); bf = bf * k * (v.wood === "6" ? 1 : 2 / 3);
        var r = { cap: P.big, big: TL.n(s.buy), cell: s.buy, rows: [[P.exact, TL.n(s.studs), s.studs], [P.plates, TL.n(s.p16), s.p16]], tip: P.tip, n: {} };
        if (s.sf) r.rows.push([P.osb, TL.n(s.sheets), s.sheets], [P.sf, TL.n(s.sf, 0), TL.r2(s.sf)], [P.bf, TL.n(bf, 0), TL.r2(bf)]);
        if (hs.length === 1) { var q = TL.stud(hs[0]); r.n.len = q.pre ? q.len : 0; r.rows.push([P.len, q.pre ? q.pre + P.pre : F(q.len), TL.r2(q.len)]); }
        r.rows.push([P.mark, P.markV(F(+v.oc - 0.75), F(+v.oc)), null, 1]);
        r.q = { st: s.buy, bf: bf, pl: TL.up(s.plates / 12 * k), sh: s.sheets, sf: s.sf, ft: s.len / 12 };
        return r; } },
    board: { shapes: ROOMS, f: [O("sheet", "sheet", X.o.sheet, "12"), N("waste", "waste", { d: "12" })], plan: "rooms", ask: ["sf", "sh", "all"],
      each: function (p) { var b = TL.board([p], {}); return b ? TL.n(b.sf, 0) + " sq ft" : ""; },
      calc: function (v, ps) {
        var b = TL.board(ps, { waste: v.waste, sheet: v.sheet }), P = X.bd; if (!b) return null;
        return { cap: P.big + ", " + X.o.sheet[v.sheet], big: TL.n(b.sheets), cell: b.sheets, tip: P.tip, rows: [[P.sf, TL.n(b.sf, 0) + " " + X.sqft, TL.r2(b.sf)], [P.buy, TL.n(b.full, 0) + " " + X.sqft, b.full], [P.mud, TL.n(b.mud), b.mud], [P.tape, TL.n(b.tape), b.tape], [P.screws, TL.n(b.screws), b.screws]], q: { sf: b.sf, sh: b.sheets, sfw: b.full }, n: b }; } },
    paint: { shapes: ROOMS, f: [N("coats", "coats", { d: "2" }), N("cov", "cov", { d: "375" }), N("pdoors", "pdoors", { ph: "0" })], plan: "rooms", ask: ["sf", "all"],
      each: function (p) { var b = TL.board([p], {}); return b ? TL.n(b.sf, 0) + " sq ft" : ""; },
      calc: function (v, ps) {
        var b = TL.board(ps, {}), P = X.pt, c = v.coats > 0 ? v.coats : 2, g = v.cov > 0 ? v.cov : 375; if (!b) return null;
        var w = TL.up(b.walls * c / g), k = TL.up(b.ceil * c / g), all = w + k, r = { cap: P.big, big: TL.n(b.sf, 0) + " " + X.sqft, cell: TL.r2(b.sf), tip: P.tip, rows: [[P.primer, b.primer + " " + P.gal, b.primer]] };
        if (w) r.rows.push([P.wall(c), w + " " + P.gal, w]); if (k) r.rows.push([P.ceil(c), k + " " + P.gal, k]); if (w && k) r.rows.push([P.all, all + " " + P.gal, all]); if (all >= 5) r.rows.push([P.bkt, TL.n(TL.up(all / 5)), TL.up(all / 5)]);
        r.q = { sf: b.sf, gal: all, bkt: TL.up(all / 5), dr: v.pdoors || 0 }; r.lq = { prim: { gal: b.primer, bkt: TL.up(b.primer / 5) } };
        return r; } },
    area: { shapes: { rect: [L("l", "len"), L("w", "wid"), O("minus", "", X.o.minus, "0")], sfq: [N("sf", "sf"), O("minus", "", X.o.minus, "0")], tri: [L("l", "len"), L("w", "ht"), O("minus", "", X.o.minus, "0")], trap: [L("l", "len"), L("l2", "side2"), L("w", "wid"), O("minus", "", X.o.minus, "0")], circle: [L("d", "dia"), O("minus", "", X.o.minus, "0")] }, map: { circle: "round", sfq: "sf" },
      f: [N("waste", "waste", { d: "10" }), N("box", "box", { ph: "" }), N("glue", "glue", { ph: "45" })], plan: "areas", ask: ["sf", "all"],
      each: function (p) { var a = TL.area(p); return a == null ? "" : TL.n(a, 1) + " sq ft"; },
      calc: function (v, ps) {
        var a = sumArea(ps); if (a == null) return null;
        var P = X.ar, x = a * (1 + (v.waste || 0) / 100), bx = v.box > 0 ? TL.up(x / v.box) : 0, buy = bx ? bx * v.box : x, bag = TL.up(a / (v.glue > 0 ? v.glue : 45)), r = { cap: P.big, big: TL.n(a, 1) + " " + X.sqft, cell: TL.r2(a), rows: [[P.need(v.waste || 0), TL.n(x, 1) + " " + X.sqft, TL.r2(x)]] };
        if (bx) r.rows.push([P.boxes, TL.n(bx), bx], [P.buy, TL.n(buy, 1), TL.r2(buy)]);
        r.rows.push([P.glue, TL.n(bag), bag], [P.yd, TL.n(a / 9, 1), TL.r2(a / 9)]);
        r.q = { sf: a, sfw: buy, box: bx, bag: bag };
        return r; } },
    roof: { f: [O("kind", "", X.o.kind, "gable"), L("l", "len"), L("w", "wid"), N("p", "pitch", { d: "6", chips: ["4", "6", "8", "10", "12"] }), L("oh", "oh", "in", { d: "12" }), N("waste", "waste", { d: "12" })], ask: ["sq", "all"], calc: function (v) {
      var r = TL.roof({ l: v.l, w: v.w, p: v.p, oh: v.oh, kind: v.kind, waste: v.waste }), P = X.rf; if (!r) return null;
      var o = { cap: P.big, big: TL.n(r.sf, 0) + " " + X.sqft, cell: TL.r2(r.sf), draw: drawRoof(v, r), rows: [[P.sq, TL.n(r.sq), TL.r2(r.sq)], [P.buy(v.waste || 0), P.buyV(TL.n(r.bundles)), r.bundles], [P.raf, P.rafV(F(r.total), F(r.raf)), r.total / 12], [P.rise, F(r.rise), r.rise / 12]] };
      var sh = TL.up(r.sf * (1 + (v.waste || 0) / 100) / 32); o.rows.splice(2, 0, [P.osb, TL.n(sh), sh]); o.q = { sq: r.buy, sf: r.sf, bd: r.bundles, sh: sh };
      if (r.ridge) o.rows.push([P.ridge, F(r.ridge), r.ridge / 12]); if (r.hip) o.rows.push([P.hip, F(r.hip), r.hip / 12]); o.rows.push([P.deg, TL.n(r.deg, 1) + "\u00b0", TL.r2(r.deg)]);
      return o; } },
    dirt: { shapes: { hole: [L("l", "len"), L("w", "wid"), L("t", "deep")], digsf: [N("sf", "sf"), L("t", "deep")] }, f: [N("grow", "grow", { d: "25" }), N("lb", "lb", { d: "2,700" }), N("ty", "ty", { d: "14" }), N("tt", "tt", { d: "15" })], ask: ["load", "yd", "ton", "all"],
      each: function (p) { var y = TL.yards(digOf(p)); return y == null ? "" : TL.n(y, 1) + " yd"; },
      calc: function (v, ps) {
        var cy = 0; ps.forEach(function (p) { cy += TL.yards(digOf(p)) || 0; }); if (!cy) return null;
        var P = X.dt, d = TL.haul(cy, v.grow, v.lb, v.ty, v.tt), w = P.why(d.size, d.weight);
        return { cap: P.big, big: TL.n(d.load) + (d.load === 1 ? " load" : " loads"), cell: d.load, rows: [[P.hole, TL.n(cy, 1) + " yd", TL.r2(cy)], [P.loose(v.grow || 0), TL.n(d.yl, 1) + " yd", TL.r2(d.yl)], [P.tons, TL.n(d.ton, 1), TL.r2(d.ton)]], tip: (w ? w + " " : "") + P.tip, q: { yb: d.yb, yl: d.yl, ton: d.ton, lb: d.lb, load: d.load } }; } },
    stone: { shapes: { hole: [L("l", "len"), L("w", "wid"), L("t", "deep", "in")], digsf: [N("sf", "sf"), L("t", "deep", "in")] }, f: [O("kind", "", X.o.stone, "gravel"), N("tpy", "tpy", { d: "1.4", when: function (v) { return v.kind === "gravel"; } }), N("tpy2", "tpy2", { d: "1.35", when: function (v) { return v.kind === "sand"; } }), N("tpy3", "tpy3", { d: "1", when: function (v) { return v.kind === "topsoil"; } }), N("pack", "pack", { d: "10", when: function (v) { return v.kind !== "topsoil"; } }), N("pack3", "pack3", { d: "15", when: function (v) { return v.kind === "topsoil"; } }), N("tb", "tb", { d: "14" })], ask: ["ton", "load", "all"],
      each: function (p) { var y = TL.yards(digOf(p)); return y == null ? "" : TL.n(y, 1) + " yd"; },
      calc: function (v, ps) {
        var cy = 0, sf = 0; ps.forEach(function (p) { cy += TL.yards(digOf(p)) || 0; sf += flat(p); }); if (!cy) return null;
        var P = X.fl, top = v.kind === "topsoil", pk = (top ? v.pack3 : v.pack) || 0, d = TL.fill(cy, pk, top ? v.tpy3 : v.kind === "sand" ? v.tpy2 : v.tpy, v.tb);
        return { cap: P.big + ", " + X.o.stone[v.kind].toLowerCase(), big: TL.n(d.ton, 1) + " tons", cell: TL.r2(d.ton), rows: [[P.space, TL.n(cy, 1) + " yd", TL.r2(cy)], [P.order(pk), TL.n(d.yd, 1) + " yd", TL.r2(d.yd)], [P.loads, TL.n(d.load), d.load], [P.sf, TL.n(sf, 0), TL.r2(sf)]], tip: P.tip, q: { ton: d.ton, yd: d.yd, load: d.load, lb: d.lb, sf: sf } }; } },
    insul: { shapes: { rect: [L("l", "len"), L("w", "ht"), O("minus", "", X.o.minus, "0")], sfq: [N("sf", "sf"), O("minus", "", X.o.minus, "0")], gable: [L("l", "len"), L("w", "ht"), O("minus", "", X.o.minus, "0")] }, map: { gable: "tri", sfq: "sf" }, f: [N("foam", "foam", { d: "3" }), N("bagc", "bagc", { d: "88" }), N("waste", "waste", { d: "5" })], ask: ["sf", "bf", "all"],
      each: function (p) { var a = TL.area(p); return a == null ? "" : TL.n(a, 0) + " sq ft"; },
      calc: function (v, ps) { var a = sumArea(ps), P = X.is; if (a == null) return null; var bf = a * (v.foam || 0), bag = v.bagc > 0 ? TL.up(a * (1 + (v.waste || 0) / 100) / v.bagc) : 0; return { cap: P.big, big: TL.n(a, 0) + " " + X.sqft, cell: TL.r2(a), rows: [[P.bf, TL.n(bf, 0), TL.r2(bf)], [P.bags, TL.n(bag), bag]], tip: P.tip, q: { sf: a, bf: bf, bag: bag } }; } },
    brick: { shapes: { rect: [L("l", "len"), L("w", "ht"), O("minus", "", X.o.minus, "0")], sfq: [N("sf", "sf"), O("minus", "", X.o.minus, "0")], gable: [L("l", "len"), L("w", "ht"), O("minus", "", X.o.minus, "0")] }, map: { gable: "tri", sfq: "sf" }, f: [N("bricks", "bricks", { d: "6.75" }), N("waste", "waste", { d: "5" })], ask: ["sf", "th", "all"],
      each: function (p) { var a = TL.area(p); return a == null ? "" : TL.n(a, 0) + " sq ft"; },
      calc: function (v, ps) { var a = sumArea(ps), P = X.bk; if (a == null) return null; var k = 1 + (v.waste || 0) / 100, pc = TL.up(a * (v.bricks || 0) * k), sq = a * k / 100, r = { cap: P.big, big: TL.n(a, 0) + " " + X.sqft, cell: TL.r2(a), rows: [], tip: P.tip, q: { sf: a, pc: pc, th: pc / 1000, sq: sq } }; if (pc) r.rows.push([P.bricks, TL.n(pc), pc]); r.rows.push([P.sq, TL.n(sq, 1), TL.r2(sq)]); return r; } },
    trim: { shapes: { run: [L("l", "len"), CNT], room: [L("l", "len"), L("w", "wid"), N("doors", "doors", { ph: "0" }), N("wins", "wins", { ph: "0" })] }, f: [N("waste", "waste", { d: "10" }), N("piece", "piece", { d: "16" }), N("ops", "ops", { ph: "" })], plan: "rooms", ask: ["ft", "op", "all"],
      each: function (p) { var a = trimFt(p); return a > 0 ? TL.n(a, 1) + " ft" : ""; },
      calc: function (v, ps) { var a = 0, auto = 0, P = X.tr; ps.forEach(function (p) { a += trimFt(p); if (p.shape !== "run") auto += (p.doors || 0) * 2 + (p.wins || 0); }); if (!(a > 0)) return null; var x = a * (1 + (v.waste || 0) / 100), pc = v.piece > 0 ? TL.up(x / v.piece) : 0, op = v.ops != null ? v.ops : auto, r = { cap: P.big, big: TL.n(a, 1) + " ft", cell: TL.r2(a), rows: [[P.buy(v.waste || 0), TL.n(x, 1) + " ft", TL.r2(x)]], tip: P.tip, q: { ft: a, pc: pc, op: op } }; if (pc) r.rows.push([P.pc(TL.n(v.piece)), TL.n(pc), pc]); if (op) r.rows.push([P.op, TL.n(op), op]); return r; } },
    hours: { f: [N("men", "men", { d: "2" }), N("hday", "hday", { d: "8" }), N("days", "days", { d: "1" }), N("mach", "mach", { ph: "0" }), N("mmin", "mmin", { d: "4" })], ask: ["hr", "all"],
      calc: function (v) { var mh = (v.men || 0) * (v.hday || 0) * (v.days || 0), mc = v.mach > 0 ? Math.max(v.mach, v.mmin || 0) : 0, P = X.hr, r = { cap: P.big, big: TL.n(mh), cell: TL.r2(mh), rows: [[P.day, TL.n(v.days || 0), v.days || 0]], tip: P.tip, q: { mh: mh, mch: mc, day: v.days || 0 } }; if (!mh && !mc) return null; if (mc) r.rows.push([P.mach, TL.n(mc), mc]); return r; } },
    client: { priv: 1, f: [N("a", "ca", { ph: "$" }), N("b", "cb", { ph: "$" }), N("m", "cm", { d: "45" }), N("c", "cc", { ph: "$" }), N("s", "cs", { ph: "$" }), N("x", "cx", { ph: "$" })],
      calc: function (v) { if (!(v.a > 0)) return null; var c = TL.client(v), P = X.cl; return { cap: P.big, big: TL.money(c.p), cell: TL.r2(c.p), rows: [[P.up(c.pct), TL.money(c.up), TL.r2(c.up), 0, 1], [P.rest, TL.money(c.rest), TL.r2(c.rest), 0, 1], [P.left, (c.left < 0 ? "\u2212" : "") + TL.money(Math.abs(c.left)), TL.r2(c.left), 0, 1]], warn: c.left < 0 ? P.less : "", tip: P.tip }; } },
    markup: { priv: 1, f: [N("kc", "kc", { ph: "$" }), N("km", "km", { ph: "45" }), N("kp", "kp", { ph: "$" }), N("ksf", "ksf", { ph: "" })],
      calc: function (v) { if (!(v.kc > 0)) return null; var P = X.mk, p = v.kp > 0 ? v.kp : v.kc * (1 + (v.km != null ? v.km : 45) / 100), g = p - v.kc, r = { cap: P.big, big: TL.money(p), cell: TL.r2(p), rows: [[P.profit, (g < 0 ? "\u2212" : "") + TL.money(Math.abs(g)), TL.r2(g), 0, 1], [P.margin, TL.n(g / p * 100, 1) + "%", Math.round(g / p * 1000) / 10], [P.mk, TL.n(g / v.kc * 100, 1) + "%", Math.round(g / v.kc * 1000) / 10]], tip: P.tip }; if (v.ksf > 0) r.rows.push([P.sf, "$" + TL.n(p / v.ksf), TL.r2(p / v.ksf), 0, 1], [P.sfc, "$" + TL.n(v.kc / v.ksf), TL.r2(v.kc / v.ksf), 0, 1]); return r; } },
    space: { f: [O("ends", "", X.o.ends, "gap"), L("len", "total"), L("w", "pw", "in", { ph: "0" }), L("gap", "gap", "in", { d: "3 7/8" }), N("n", "n", { ph: "auto" })], calc: function (v) {
      var r = TL.spacing({ len: v.len, w: v.w, gap: v.gap, n: v.n, ends: v.ends }), P = X.sp; if (!r) return { tip: P.tip }; if (r.bad) return { warn: P.bad };
      var o = { cap: P.big, big: F(r.gap), cell: TL.r2(r.gap), draw: drawSpace(v, r), tip: v.ends === "gap" ? P.tip : "", rows: [[P.n, TL.n(r.n), r.n], [P.oc, F(r.oc), TL.r2(r.oc)]] };
      if (r.marks.length) o.rows.push([P.marks, r.marks.slice(0, 80).map(function (m) { return F(m); }).join(" \u00b7 ") + (r.marks.length > 80 ? " \u2026" : ""), null, 1]);
      return o; } },
    convert: { f: [O("unit", "unit", X.o.unit, "mm"), { k: "v1", l: X.f.v1, t: "raw" }, { k: "v2", l: X.f.v2, t: "raw" }], calc: function (v, ps, raw) {
      function g(s) { if (!s) return null; var n = TL.num(s); return n != null ? n * { mm: 1 / 25.4, cm: 1 / 2.54, m: 1000 / 25.4, "in": 1, ft: 12 }[v.unit] : TL.len(s, v.unit === "ft" ? "ft" : "in"); }
      var a = g(raw.v1), b = g(raw.v2), P = X.cv; if (!(a > 0)) return null;
      function two(f) { return f(a) + (b > 0 ? "  \u00d7  " + f(b) : ""); }
      var r = { cap: P.ftin, big: two(function (x) { return F(x); }), cell: b > 0 ? null : a / 12, rows: [[P.inch, two(function (x) { return TL.fmtIn(x); }), b > 0 ? null : TL.r2(a)], [P.ft, two(function (x) { return TL.n(x / 12, 3); }), b > 0 ? null : Math.round(a / 12 * 1e4) / 1e4], [P.mm, two(function (x) { return TL.n(x * 25.4, 1); }), b > 0 ? null : Math.round(a * 254) / 10], [P.m, two(function (x) { return TL.n(x * 0.0254, 3); }), b > 0 ? null : Math.round(a * 25.4) / 1000]] };
      if (b > 0) r.rows.push([P.sf, TL.n(a * b / 144), TL.r2(a * b / 144)], [P.m2, TL.n(a * b * 0.00064516, 3), TL.r2(a * b * 0.00064516)]);
      return r; } }
  };
  var ORDER = ["num", "feet", "house"], PRICED = ["concrete", "dirt", "stone", "studs", "board", "paint", "roof", "insul", "area", "brick", "trim", "hours", "client", "markup"], PLAIN = ["square", "slope", "stairs", "space", "convert"];

  // ---------- a calculation on paper, for a trade or a supplier ----------
  // m: { ask, title, house, to, date, note, areas: [[name, sizes, amount]], rows: [[what, how much]], money: [[what, $]], lines: [price lines to fill in], co: { addr, phone, mail } }
  // With ask = 1 there is no money in m at all: his prices never go out by mistake.
  var LOGO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAF4AAABuCAMAAACZdlTxAAAAkFBMVEX///////7//v7+//7+/v/+/v7+/v39/vz9/f39/fv8/Pz7+/v4+Pfz9PDu7+rj59jW28fIz6+8v7CpvHChrHqLpjiDoSWBnySJnUuAnCl/myeAnSV+myV9myV+nB99mSV/hWliYGBHRUU8Ojo6OTk6ODg6Nzc5Nzc4Nzc4NjY3NjY3NTU2NTU2NDQ1MzMwLi4b2qPoAAAKMklEQVR4Xu2a6ZKjOBKAE7sEiBtkxFkqzNE2y4Lf/+02UhzGVcampjdi/2xGRwzuaT6SVF5SArBbiAlBYYG++4ZfCdLLobDA+NVtO0U3IaiGeigcMHfe8gsZ6U23k09+gQaYde+7rhnO7/XX1F/h0e7VgPSurYaz+9o+B4p/PnY/gRhIr5C+g09N8Hx63G0foi+6Sxn1f347MSiAG7JfrL+kN6PuUmrkP/N/FW3usDB0ge61DYGgHpo7XPJL76f/kw8A22chF0zXjjvxBII//WWit9N/m/4nnyjgspBHIuH+XuWJToI//URth2F5jtR/bX8VbBbyzzxNRegq+2yjG8bpMut8GaryNluplfrf+Sq4seB5nudpxIDu8hvdMBd6Xw9V4JW3erZTXwV3PgEnFkmK+Cx0ya68ZBjW6dKN9pB0APd8q2Y+/oU5OpCiWEwkUvdEMKB7Fhbp15leIcww1/zmzldUf6QnXDBTU3a4jYGWaUdb99VQSlOY4Nz1b4Y/ARhSfzvmaZ4mieDMlt7/TtDu7QNdBqoJTjHbp6+HVvJVxRNJknAhYt+AXXQd6ZMf1qj7ZGYT7GKoR1f9d933J9B1hTAeCREy3wFFe6c4ZmCiF91Mb26ld08yBvKbkd83XX86aODyhDHftQHoHt0JIH2KpssDHcAAq/jXZea3w0kHxlwLI2mX2YEAKbo5mtpvdAD9YJya5eHtcDJsE+CgqbuCCXQwiyXNSN2/hYmuw6laHn8dCgOMPc4oBV9+oTe30n2SHGWSnha+bX/TQODS9X/m1H47P6GDLGDlsCSIobB3FhB07H5yjK7aoM/8e4LY2aCYB2dx65G+0dbItuo2FeDuso9vEmdxaqS/aDqIAd7Cb+s9DYqkV5O/v6YD6u+dZ/2R/6ZBAWNFb983ZGSdQN83QAY451n39oLe8KYsjPypgI36b9+hg3NefObSF9Z7XzvKBD0X4OYVX9Lnf9l1hflOdykm2Ofhem8gnjdAGKvOeWkELm2BuWGPYIwPSwLCAq8/ST1IX3TvH+hEN1B0eZs+/1gerQMplhbu0q1z9yLWmt5WBTaWe0UnUMzO/JxvgbuyTH8m+kIn4HiTOADmfO2tglk3oLg3WD1Wtgf7SPqcn7qmL+x7J4G5d5QhAHDK6UfprF7O1L2lv+ou2ABNlXNa/TW9a7qzdb9Xh1NTN03TVDeJx8umqUtntcPRIbjj1w3K6FveSnep/QpvwOlSXa/X64T/U1+v17p5ge+aoV70l5njbpln+LGVqkftZX2/Xl/hu7lBQU8D714XpPzQfhd+WTrZQPR9gCVT0vu6ay+Xtp2C46dxavx/i3Hatn1inAmP//LStnU3nAiujlfeutswDMMSGo94XNoLSnULCDhNjb+aqtpY2rbreqQN3e1kIr2qqrIsz+dzUVRS/0c8Ae80iQdgBdN1sFr9u+dchnNRnM9lWVZlVRcWBIHnug72KQBWecF1e8TvkcUxpQEBDNtxPS8I3PlmQohBnL/G17eAmDq5x6xhymRFcB3sZ3gCjjuJDaDP1+66bizao/MS1FXXDdN8SA0beB2CUsq5DAjYaFf5y1kl7G/4p7KJP7Vd3/d9g55jl7J3bTeidtT+N3gDTk215By7rCt00o2c84/wq6idludyKf9LxjHgPZ7MGfMfad/ek4JdNjIpPBrnL/A6Lq3MdLcTAbuSj2oxKdzL5V/hg2KSAMA6Tdcna+Uif4HfI3+FH1sPw5AHFBiMKA/N3l/h38v/8S8EjbOU+9/lnD3ygN/oHjcy5h75X+CJpq536ju1V5Sf2/sn2ivfT0be4BWiUlVTDgc4HICoR6qqZG50CQRDjY0SlnIdQEG9LZexlWVf4Y/q9KIfBhbn2TmIqmmqepTa3263YegRr6gagOOzTx7uwqvyDAibC99nKL7ve67jWONjVGpq3tjdlGWgGirCQ8F56u3Aq1QBcDyfhYlYSRLGTD5l7qds1/M8F385fix4kgj2fmkVqoLh+SwRgvNkJRxPz0Qe4rt4rmNP44CD7fqxiJI0jWJnfZz51PYaBd1joUBt0lSeskpJ8zSVz5IPCWNpMxYEjLEQ4XnOQ+8hgJ/hqQIIj5Lx/PanjA+J8BmzREJ85l+J8Im2zg8/8cTEU22RbbHv7zK+Cb4MFzHz4ygRzFQfjnp/4FUKXiymg+cdkqZcJMxzDi4e9Trfjku/41XQ/TBa2fu1pDkXYYCe44VZFHrfJwTf8CpYTGQbJv8uafrJeezbaGwvERn3fxx33PFtYclhwl67pJngIfMsAArU50KesX9P+wu+uhWWLuk7DJ6nSY5w3ClQChaL8kTEzvHJdGNsIHGsoxz20dMkkyfTNoAqJ1YMF+un4aVIfIN7dm0eJrySNEkywWPmfYCiaVQDyw/xjXF28qwIIf7S1gFYH+8tk+JxvTxSB42qdFRd0mP7+TG4XV6b5nLSLZhGFZuSJkkkMjYuJz1qCEfV0zxP+Q+fnMQum2ooLAt8nn2+ZEvF8QDmSCloVJFJMkNXSPmGadD29VDYlu6F0ba/yywWMt81pVVA1RSw/ZhPXsxDe2syY5e3s00NNxbbCSzDwPcxOBVKiRz8OhI+enEivM3ZiV3hoe6W06RpfmfDEWcB04CTizl1JIKRzemGc/bAgmfBmuZpHvEMHQX376pKFBxBwgcOIT+XvJTy0IHNkZiNdJ9nj6uaptmX4DyMpZ8AqIqiENTxYHmMyzHhXGP4C9OgmPC4rGmaCSEQjf4NoBAFFFXD2ZElK+qDJokIDOXFPI/KweKsC/r2iEYvgaNKCagUCzuyWSL4Q7b+TARzXk2tjstgcYwbrKG+Z8tegypHlVLpc7brj9X3sRYkInThxUzsSA9jLpjYbLSIQiklR0rlGNNysSMZK/u3JcIkTw/bHa8GPudfGDcymUi1NYr5hMokYiA6xo7kWWXPIt94NXLTwAu5VBxjEp1Eo8aM/nD9gMWhENFTNk5SmU1fmEY/umGUJkJMMYnsUZ0P12csDIXAhmSja0g5s18NyFVixyKJcpmo0CbjxNhwfRaHYSREtomW8/HYfjXd1446E3kkI0fD5C2X8Y5ed2hPmqkodl7R1SMwIUIfsyCSDzY6iGwj89dkKTx2XrmkdtBZxBma5cMcleaci68s39OIZJzZr+i6ajLOY9u2pethhsk+d5HR7J+cYd+yKUQzA55kIYuxg+c822GORXD4/vFjI7WSI9V9nqRfGZ8a+D0GWfKSCP2XHxMdZTglHEX20VuB80SSPGIu0FdjluMRfPElRJ6E4y4g5NNm4V2PlqLq9taHQLMccOPk+7gxch1bbtCeJ61vKQwD3MO28teCKTfBvdTGIuNuIRKxb+/6hgsTOeYuqlENLzCy5idkKW6qsI7jhgo3O2maRVxkMlvv+1Dmmyiq/N4AS1KciIhznk2C15FIMaVi17rnk4enohC5DacWbmgxqcmdk1x833flcf+erxL+A4rrNJaYXkoWAAAAAElFTkSuQmCC";
  function latin(s) { return String(s == null ? "" : s).replace(/[\u2019\u2018\u2032]/g, "'").replace(/[\u201c\u201d\u2033]/g, '"').replace(/[\u2212\u2011\u2013\u2014]/g, "-").replace(/\u2026/g, "...").replace(/\u2022/g, "-").replace(/[^\n\x20-\x7e\u00a0-\u00ff]/g, ""); }
  function sendPdf(JS, m) {
    var P = X.send.pdf, doc = new JS({ unit: "pt", format: "letter" }), L = 44, R = 568, y = 46, G = [79, 122, 28], K = [43, 41, 41], S = [105, 100, 88];
    function font(b, s, c) { doc.setFont("helvetica", b ? "bold" : "normal"); doc.setFontSize(s); c = c || K; doc.setTextColor(c[0], c[1], c[2]); }
    function room(n) { if (y + n > 742) { doc.addPage(); y = 52; } }
    function para(s, w, gap) { doc.splitTextToSize(latin(s), w || R - L).forEach(function (q) { room(gap || 13); doc.text(q, L, y); y += gap || 13; }); }
    function head(s) { room(60); font(1, 11.5); doc.text(latin(s), L, y); y += 7; }
    // cols: [{ w, right }], hd = the heading line or null, rows = text, "" = an empty box to write in
    function table(cols, hd, rows) {
      function line(r, isHead) {
        font(isHead, 10); var cells = r.map(function (t, i) { return doc.splitTextToSize(latin(t), cols[i].w - 12); }), h = Math.max.apply(null, cells.map(function (c) { return c.length; })) * 12.5 + 8, x = L;
        if (y + h > 742) { doc.addPage(); y = 52; if (hd && !isHead) line(hd, 1); font(isHead, 10); }
        if (isHead) { doc.setFillColor(238, 246, 227); doc.rect(L, y, R - L, h, "F"); }
        doc.setDrawColor(222, 214, 198); doc.setLineWidth(0.7);
        cells.forEach(function (c, i) { doc.rect(x, y, cols[i].w, h); c.forEach(function (q, j) { doc.text(q, cols[i].right ? x + cols[i].w - 6 : x + 6, y + 14 + j * 12.5, { align: cols[i].right ? "right" : "left" }); }); x += cols[i].w; });
        y += h;
      }
      if (hd) line(hd, 1); rows.forEach(function (r) { line(r); }); y += 20;
    }
    function rule(a, b) { doc.setDrawColor(150); doc.setLineWidth(0.7); doc.line(a, y + 2, b, y + 2); }
    function box(x, s) { doc.setDrawColor(90); doc.setLineWidth(0.9); doc.rect(x, y - 8.5, 10, 10); doc.text(latin(s), x + 15, y); return x + 15 + doc.getTextWidth(latin(s)) + 22; }

    var tx = L; if (/^data:/.test(LOGO)) { doc.addImage(LOGO, "PNG", L, 30, 37.6, 44); tx = L + 47; }
    font(1, 15, G); doc.text(X.send.co, tx, 46); font(0, 9, S); var c = m.co || {}; doc.text(latin(c.addr || X.send.site), tx, 59);
    var c2 = [c.phone, c.mail, c.addr ? X.send.site : ""].filter(Boolean).join("   "); if (c2) doc.text(latin(c2), tx, 71);
    doc.text(latin(m.date), R, 46, { align: "right" });
    y = 100; font(1, 15); doc.text(latin(m.title), L, y); y += 17; font(0, 11);
    if (m.house) para(m.house, 0, 14); if (m.to) para(P.to + m.to, 0, 14);
    y += 5; font(0, 10.5); para(m.ask ? P.intro : P.show); y += 6;
    if (m.note) { head(P.note); y += 8; font(0, 10.5); m.note.split("\n").forEach(function (q) { if (q.trim()) para(q); else y += 6; }); y += 12; }
    if (m.areas.length) { head(P.areas); table([{ w: 128 }, { w: 296 }, { w: 100, right: 1 }], P.areaCols, m.areas); }
    if (m.rows.length) { head(P.rows); if (m.ask) table([{ w: 234 }, { w: 140, right: 1 }, { w: 150, right: 1 }], P.askCols, m.rows.map(function (r) { return [r[0], r[1], ""]; })); else table([{ w: 324 }, { w: 200, right: 1 }], null, m.rows); }
    if (m.money.length) { head(P.money); table([{ w: 324 }, { w: 200, right: 1 }], null, m.money); }
    if (m.ask) {
      room(176); font(1, 11.5); doc.text(P.yours, L, y); y += 20; font(0, 10.5);
      m.lines.forEach(function (q) { room(22); doc.text(latin(q) + "   $", L, y); rule(L + 178, L + 300); y += 21; });
      y += 2; var bx = L; P.covers.forEach(function (q) { bx = box(bx, q); }); y += 25;
      doc.text(P.not, L, y); rule(L + doc.getTextWidth(P.not) + 6, R); y += 25;
      var w = (R - L) / 3; P.when.forEach(function (q, i) { var a = L + w * i; doc.text(q, a, y); rule(a + doc.getTextWidth(q) + 5, a + w - 12); }); y += 36;
      w = (R - L) / 4; P.sign.forEach(function (q, i) { var a = L + w * i; rule(a, a + w - 12); font(0, 8.5, S); doc.text(q, a, y + 13); });
    }
    var n = doc.getNumberOfPages(); for (var i = 1; i <= n; i++) { doc.setPage(i); font(0, 8.5, S); doc.text(latin(X.send.co + ", " + m.title + (m.house ? ", " + m.house : "")), L, 772); doc.text(i + " / " + n, R, 772, { align: "right" }); }
    return doc;
  }
  function sendText(m) {
    var P = X.send.pdf, a = [m.title, m.house].filter(Boolean); a.push("", m.ask ? P.intro : P.show);
    if (m.note) a.push("", P.note + ":", m.note);
    if (m.areas.length) { a.push("", P.areas + ":"); m.areas.forEach(function (r) { a.push("\u2022 " + [r[0], r[1]].filter(Boolean).join(": ") + (r[2] ? " = " + r[2] : "")); }); }
    if (m.rows.length) { a.push("", P.rows + ":"); m.rows.forEach(function (r) { a.push("\u2022 " + r[0] + ": " + r[1]); }); }
    if (m.money.length) { a.push("", P.money + ":"); m.money.forEach(function (r) { a.push("\u2022 " + r[0] + ": " + r[1]); }); }
    if (m.ask) a.push("", P.reply(m.lines));
    return a.join("\n");
  }


  // ---------- a house from the plans ----------
  // item: { i: id, t: type, f: {field: value}, o: {field: the plan's number, when a measured one replaced it} }
  var MF = { ROOM: ["l", "w2", "area", "ceil_ht"], WALL: ["len", "ht"], OPEN: ["w", "h"], FOUND: ["len", "ht", "thick", "width"], SLAB: ["area", "thick"], STAIR: ["risers", "riser_ht", "tread", "width", "opening_len", "opening_w"], CEIL: ["len", "width", "drop"], ROOF: [] };
  var NUMF = { area: 1, risers: 1 }, KINDS = ["ROOM", "WALL", "OPEN", "FOUND", "SLAB", "STAIR", "CEIL", "ROOF"];
  function pf(inches) { var p = TL.fmt(inches).split("' "); return p.length > 1 ? p[0] + "'-" + p[1].replace(/(\d)-(\d+\/)/, "$1 $2") : p[0].replace(/(\d)-(\d+\/)/, "$1 $2"); }      // 15'-4 1/2" like the plans
  function pl(s) { return s == null || /^\s*(\?|ASK)/.test(s) ? null : TL.len(String(s).replace(/\s*lf$/i, "'"), "ft"); }
  function pn(s) { var m = String(s == null ? "" : s).replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(\.\d+)?/); return m ? +m[0] : null; }
  function dims(s) {                                         // "15'-4"x11'-4"" → [184, 136], "5'-0"x?" → [60, null], odd shapes → null
    var a = String(s || "").split(/x/i); if (a.length !== 2) return null;
    var r = a.map(pl); for (var i = 0; i < 2; i++) if (r[i] == null && !/^\s*\?\s*$/.test(a[i])) return null;
    return r;
  }
  function val(it, k, plan) {                                 // number of a field (inches, or plain for sq ft and steps)
    var s = plan && it.o && it.o[k] != null ? it.o[k] : it.f[k];
    if (k === "l" || k === "w2") { var d = dims(plan && it.o && it.o.dims != null ? it.o.dims : it.f.dims); return d ? d[k === "l" ? 0 : 1] : null; }
    return NUMF[k] ? pn(s) : pl(s);
  }
  function say2(k, n) { return n == null ? "?" : k === "area" ? TL.n(n, 1) + " sq ft" : k === "risers" ? String(n) : TL.fmt(n); }
  function fields(it) { var d = it.t === "ROOM" ? dims(it.f.dims) : 1; return (MF[it.t] || []).filter(function (k) { if (it.t === "ROOM") return d ? k !== "area" : k !== "l" && k !== "w2"; if (it.t === "FOUND") return it.f[k] != null || k === "len"; return it.t !== "STAIR" || it.f[k] != null || /risers|riser_ht|tread/.test(k); }); }
  function wasMeasured(it, k) { return !!(it.o && it.o[k === "l" || k === "w2" ? "dims" : k] != null); }
  function nice(s) { return low(String(s || "").replace(/\s*\(not labeled\)/i, "")); }
  function houseItem(it) {
    var f = it.f, n = "", lvl = f.level || (it.t === "STAIR" ? f.from : it.t === "FOUND" || it.t === "SLAB" ? "L0" : ""), s;
    if (it.t === "ROOM") n = nice(f.name);
    else if (it.t === "WALL") n = nice(f.side_a) + " \u2194 " + nice(f.side_b) + (f.face ? ", " + f.face : "");
    else if (it.t === "OPEN") n = low(f.kind) + (f.mark && !/^\?/.test(f.mark) ? " " + f.mark.replace(/\s*\(no mark\)/i, "") : "") + (f.room ? ", " + nice(f.room).toLowerCase() : "");
    else if (it.t === "FOUND") n = low(f.kind) + " " + (+String(it.i).replace(/^.*?(\d+)$/, "$1") || "") + (+f.count > 1 ? " \u00d7 " + f.count : "");
    else if (it.t === "SLAB") n = low(f.kind) + " slab";
    else if (it.t === "STAIR") n = lv(f.from) + " to " + lv(f.to).toLowerCase();
    else if (it.t === "CEIL") n = low(f.kind) + ", " + nice(f.room).toLowerCase();
    else if (it.t === "ROOF") n = low(f.plane);
    if (it.t === "ROOF") s = [f.pitch, f.slope_area].filter(Boolean).join(" \u00b7 ");
    else if (it.t === "ROOM" && !dims(f.dims)) s = f.area || "?";
    else if (it.t === "FOUND" && /x/i.test(f.len || "")) s = f.len + (f.thick ? " \u00d7 " + f.thick : "");
    else s = fields(it).filter(function (k) { return !/opening|ceil_ht/.test(k) && !(it.t === "STAIR" && k === "width"); }).map(function (k) { return say2(k, val(it, k)); }).join(" \u00d7 ");
    var any = (MF[it.t] || []).some(function (k) { return wasMeasured(it, k); });
    return { name: n, sub: s, lv: /^L\d/.test(lvl) ? lvl.split(",")[0] : lvl === "GARAGE" ? "L1" : "", meas: any };
  }
  // what he measured → the values to save, in the plans' own format. v: { field: inches or number }
  function saveItems(it, v) {
    var out = [], d, n;
    function add(k, s) { out.push({ i: it.i, k: k, v: s }); }
    if (it.t === "ROOM" && (v.l != null || v.w2 != null)) {
      d = dims(it.f.dims) || [null, null]; n = [v.l != null ? v.l : d[0], v.w2 != null ? v.w2 : d[1]];
      add("dims", (n[0] == null ? "?" : pf(n[0])) + "x" + (n[1] == null ? "?" : pf(n[1])));
      if (n[0] != null && n[1] != null) {                    // the plan's area and wall length move by the same difference (closets and jogs stay in)
        var a = pn(it.f.area), p = pn(it.f.perim), was = d[0] != null && d[1] != null;
        add("area", TL.n(a != null && was ? a + (n[0] * n[1] - d[0] * d[1]) / 144 : n[0] * n[1] / 144, 1) + " sf");
        add("perim", TL.n(p != null && was ? p + (n[0] + n[1] - d[0] - d[1]) / 6 : (n[0] + n[1]) / 6, 1) + " lf");
      }
    }
    Object.keys(v).forEach(function (k) { if (k === "l" || k === "w2" || v[k] == null) return; add(k, k === "area" ? TL.n(v[k], 1) + " sf" : k === "risers" ? String(Math.round(v[k])) : pf(v[k])); });
    return out;
  }
  function undoItems(it, k) { return (k === "l" || k === "w2" ? ["dims", "area", "perim"] : [k]).filter(function (x) { return it.o && it.o[x] != null; }).map(function (x) { return { i: it.i, k: x, undo: 1 }; }); }

  // ---------- filling a calculator from the plans ----------
  function planList(kind, items, st) {
    var out = [], by = {};
    function T(t) { return items.filter(function (x) { return x.t === t; }); }
    function lvOf(x) { return houseItem(x).lv; }
    function group(name, list) { return { shape: "group", name: name, list: list }; }
    function levels(list) { var a = []; list.forEach(function (x) { if (a.indexOf(x.lv) < 0) a.push(x.lv); }); return a.sort(); }
    if (kind === "rooms1" || kind === "rooms" || kind === "areas") {
      var opens = T("OPEN"), rooms = T("ROOM").map(function (r) {
        var d = dims(r.f.dims) || [], q = String(r.f.name || "").toUpperCase(), h = val(r, "ceil_ht"), L0 = T("LEVEL").filter(function (l) { return String(l.f.name || "").indexOf(r.f.level) >= 0 || l.f.id === r.f.level; })[0];
        var doors = 0, wins = 0; opens.forEach(function (o) { if (String(o.f.room || "").toUpperCase() !== q || o.f.level !== r.f.level) return; var c = pn(o.f.count) || 1; if (/window/.test(o.f.kind)) wins += c; else doors += c; });
        return { r: r, name: nice(r.f.name), lv: r.f.level, l: d[0], w: d[1], a: val(r, "area"), per: pn(r.f.perim) * 12, h: h || (L0 && pl(L0.f.ceil_ht)) || 108, doors: doors, wins: wins, out: /porch|patio/.test(r.f.kind), un: /^N/i.test(r.f.finished || "") };
      });
      if (kind === "rooms1") return rooms.filter(function (x) { return x.l && x.w; }).map(function (x) { return { name: x.name, sub: lv(x.lv) + " \u00b7 " + TL.fmt(x.l) + " \u00d7 " + TL.fmt(x.w), fill: { a: TL.fmt(x.l), b: TL.fmt(x.w), d1: "", d2: "" } }; });
      rooms = rooms.filter(function (x) { return !x.out && (kind === "areas" ? x.a : x.l && x.w || x.a && x.per); });
      function piece(x) { return x.l && x.w ? { shape: "room", l: x.l, w: x.w, h: x.h, doors: x.doors, wins: x.wins } : { shape: "pa", sf: x.a, perim: x.per, h: x.h, doors: x.doors, wins: x.wins }; }
      levels(rooms).forEach(function (l) {
        var g = rooms.filter(function (x) { return x.lv === l && !x.un && x.r.f.kind !== "garage"; }); if (g.length < 2) return;
        var nm = X.all_(X.hs.kinds.ROOM.toLowerCase(), g.length) + ", " + lv(l).toLowerCase();
        out.push({ name: nm, all: 1, sub: TL.n(g.reduce(function (s, x) { return s + (x.a || 0); }, 0), 0) + " sq ft of floor", pieces: [group(nm, g.map(function (x) { return Object.assign(kind === "areas" ? { shape: "sf", sf: x.a } : piece(x), { n: x.name }); }))] });
      });
      rooms.forEach(function (x) {
        var box = x.l && x.w && Math.abs(x.l * x.w / 144 - x.a) / x.a < 0.03, sub = lv(x.lv) + " \u00b7 " + (x.l && x.w ? TL.fmt(x.l) + " \u00d7 " + TL.fmt(x.w) : TL.n(x.a, 1) + " sq ft");
        if (kind === "rooms") out.push({ name: x.name, sub: sub, pieces: [!(x.l && x.w) ? group(x.name, [piece(x)]) : { shape: "room", name: x.name, l: TL.fmt(x.l), w: TL.fmt(x.w), h: TL.fmt(x.h), doors: String(x.doors), wins: String(x.wins) }] });
        else out.push({ name: x.name, sub: sub, pieces: [box ? { shape: "rect", name: x.name, l: TL.fmt(x.l), w: TL.fmt(x.w) } : group(x.name, [{ shape: "sf", sf: x.a }])] });
      });
      return out;
    }
    if (kind === "walls") {
      var cnt = {}; T("OPEN").forEach(function (o) { var w = String(o.f.wall || "").split(",")[0].trim(); if (w) cnt[w] = (cnt[w] || 0) + (pn(o.f.count) || 1); });
      var ws = T("WALL").filter(function (w) { return w.f.kind !== "found" && val(w, "len"); }).map(function (w) { return { w: w, lv: w.f.level, out: /ext|knee/.test(w.f.kind), l: val(w, "len"), h: val(w, "ht"), open: cnt[w.i] || 0 }; });
      levels(ws).forEach(function (l) { [0, 1].forEach(function (o) { var g = ws.filter(function (x) { return x.lv === l && +x.out === o; }); if (g.length < 2) return; var nm = X.all_(o ? "outside walls" : "inside walls", g.length) + ", " + lv(l).toLowerCase(); out.push({ name: nm, all: 1, sub: TL.fmt(g.reduce(function (s, x) { return s + x.l; }, 0)), pieces: [group(nm, g.map(function (x) { return { shape: "wall", l: x.l, h: x.h, open: x.open, n: houseItem(x.w).name }; }))] }); }); });
      ws.forEach(function (x) { var i = houseItem(x.w); out.push({ name: i.name, sub: lv(x.lv) + " \u00b7 " + i.sub, pieces: [{ shape: "wall", name: i.name, l: TL.fmt(x.l), h: x.h ? TL.fmt(x.h) : "", open: String(x.open) }] }); });
      return out;
    }
    if (kind === "concrete") {
      var cs = [], left = {};
      T("FOUND").forEach(function (r) {
        var k = r.f.kind, c = pn(r.f.count) || 1, L = val(r, "len"), t = val(r, "thick"), h = val(r, "ht"), w = val(r, "width"), p = null;
        if (/wall/.test(k) && L && h && t) p = { shape: "wall", l: L, h: h, t: t, count: c };
        else if (k === "footing" && L && w && t) p = { shape: "foot", l: L, w: w, t: t, count: c };
        else if (k === "pad") { var d = dims(r.f.len); if (d && d[0] && d[1] && t) p = { shape: "slab", l: d[0], w: d[1], t: t, count: c }; }
        var nk = k === "frost_wall" ? "frost wall" : k === "wall" ? "foundation wall" : k === "pad" ? "pad footing" : k;
        if (p) cs.push({ r: r, k: nk, p: p }); else left[nk] = (left[nk] || 0) + 1;
      });
      T("SLAB").forEach(function (r) { var a = val(r, "area"), t = val(r, "thick"); if (a && t) cs.push({ r: r, k: "slab", p: { shape: "area", sf: a, t: t } }); });
      cs.forEach(function (x) { (by[x.k] = by[x.k] || []).push(x); });
      Object.keys(by).forEach(function (k) { var g = by[k]; if (g.length < 2) return; var nm = X.all_(k + "s", g.length); out.push({ name: nm, all: 1, sub: TL.n(g.reduce(function (s, x) { return s + TL.yards(x.p); }, 0), 1) + " yd" + (left[k] ? X.left_(left[k]) : ""), pieces: [group(nm, g.map(function (x) { return Object.assign({ n: houseItem(x.r).name }, x.p); }))] }); });
      cs.forEach(function (x) { var i = houseItem(x.r), p = x.p, one = { shape: p.shape, name: i.name }; ["l", "w", "h", "t"].forEach(function (z) { if (p[z] != null) one[z] = TL.fmt(p[z]); }); if (p.sf) one.sf = String(p.sf); out.push({ name: i.name, sub: i.sub + " \u00b7 " + TL.n(TL.yards(p), 1) + " yd", pieces: [p.count > 1 ? group(i.name, [p]) : one] }); });
      return out;
    }
    if (kind === "stairs") return T("STAIR").map(function (r) { var n = val(r, "risers"), h = val(r, "riser_ht"), t = val(r, "tread"), i = houseItem(r); return n && h ? { name: i.name, sub: n + " steps at " + TL.fmt(h), fill: { rise: TL.fmt(n * h), tread: t ? TL.fmtIn(t) : "10\"", more: "0" } } : null; }).filter(Boolean);
    return out;
  }


  // ---------- one calculator on the page ----------
  function mount(root, host) {
    var S = {}, view = "", D = null, Q = [], cur = null, H = { kind: "ROOM", find: "", lv: "", open: "", fix: 0, fl: "" }, loading = false, fail = "", FX = null, fxBusy = false, fxFail = "";
    try { S = JSON.parse(host.get("tl_state") || "{}") || {}; } catch (x) { S = {}; }
    S.v = S.v || {};
    try { Q = JSON.parse(host.get("tl_q") || "[]") || []; } catch (x) { Q = []; }
    try { D = JSON.parse(host.get("tl_house") || "null"); } catch (x) { D = null; }
    try { FX = JSON.parse(host.get("tl_fix") || "null"); } catch (x) { FX = null; }
    function keep() { host.set("tl_state", JSON.stringify(S)); }
    function V(id) { return S.v[id] = S.v[id] || {}; }

    root.innerHTML = '<div class="tl' + (host.touch ? " touch" : "") + '"><div class="tl-top"><button type="button" class="tl-back"></button><h1></h1><button type="button" class="tl-house"></button></div><div class="tl-body"></div><div class="tl-exf" hidden></div><div class="tl-help" role="status" hidden></div><div class="tl-pad" hidden></div><div class="tl-wrap" hidden><div class="tl-sheet"></div></div></div>';
    var box = root.firstChild, body = box.querySelector(".tl-body"), pad = box.querySelector(".tl-pad"), exf = box.querySelector(".tl-exf"), helpEl = box.querySelector(".tl-help"), wrap = box.querySelector(".tl-wrap"), sheet = box.querySelector(".tl-sheet");
    box.querySelector(".tl-back").onclick = function () { if (view === "house" && H.open) { H.open = ""; draw(); } else if (view === "house" && H.fix) { H.fix = 0; FXK = {}; closePad(); draw(); body.scrollTop = 0; } else go(""); };
    box.querySelector(".tl-house").onclick = pickHouse;
    wrap.onclick = function (x) { if (x.target === wrap) shut(); };
    function shut() { wrap.hidden = true; sheet.innerHTML = ""; }
    function all(sel, el) { return [].slice.call((el || body).querySelectorAll(sel)); }

    function isF(v) { return v === "feet" || v === "num"; }      // the two that work like a pocket calculator
    function go(id) { if (isF(id) && C && !!C.num !== (id === "num")) { C.tape = []; C.cur = ""; C.acc = C.res = null; C.op = C.err = ""; C.num = id === "num"; } view = id; S.last = id; H.open = ""; H.fix = 0; FXK = {}; keep(); closePad(); say0(); draw(); body.scrollTop = 0; if (host.moved) host.moved(id); }
    // the yellow line at the bottom: what the box means that he is in
    function say0() { var on = view && DEF[view] && !host.touch; helpEl.hidden = !on; helpEl.innerHTML = on ? "<span>" + e(X.pr.help0) + "</span>" : ""; }
    function explain(name, t) { if (!t) return; helpEl.hidden = false; helpEl.innerHTML = "<b>" + e(name) + "</b> <span>" + e(t) + "</span>"; }
    function helpFor(at, k) {
      if (at === "o") { var q = k.split(":"), ln = lineOf(q[1]); if (q[0] === "h") return explain(X.pr.hsf, X.unh.hsf); if (!ln) return; var u = unitOf(OFF(V(view)), ln); return explain(ln[1], ln[3] + " " + (q[0] === "c" ? X.unh.hr : X.unh[u] || "")); }
      var x = specOf(at, k); if (x.f) explain(x.f.l || X.name[view], X.help[view + "." + k] || (x.f.l === X.f.ht ? X.help.h : "") || X.help[k] || X.help[x.f.hk] || "");
    }
    function top() {
      box.querySelector("h1").textContent = view === "house" && H.open ? "" : view === "house" && H.fix ? X.fx.h : view ? X.name[view] : X.title;
      var b = box.querySelector(".tl-back"); b.hidden = !view; var bt = view === "house" && (H.open || H.fix) ? X.name.house : X.all; b.innerHTML = "\u2039 " + e(host.touch ? X.back : bt); b.setAttribute("aria-label", bt);
      var h = box.querySelector(".tl-house"), n = D && D.project ? D.project.split(",")[0] : X.noHouse; h.textContent = n; h.hidden = !host.load || isF(view) || view === "convert";
    }
    function draw() {
      top();
      exf.hidden = !!view || !(host.extra || []).length;
      if (!view) return drawHome();
      if (isF(view)) return drawFeet();
      if (view === "house") return drawHouse();
      drawTool();
    }
    function tile(k) { return '<button type="button" data-g="' + k + '"' + (isF(k) || k === "house" ? ' class="wide"' : "") + ">" + icon(k) + "<span>" + e(X.name[k]) + "</span>" + "</button>"; }
    function drawHome() {
      body.className = "tl-body home";
      exf.innerHTML = (host.extra || []).map(function (x, i) { return '<button type="button" class="tl-ex' + (x.wide ? " wide" : "") + '" data-ex="' + i + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + x.ic + "</svg><span>" + e(x.l) + "</span></button>"; }).join("");                                    // at the bottom, where the thumb is
      body.innerHTML = fxBtn() + '<div class="tl-grid">' + ORDER.filter(function (k) { return k !== "num" || !host.touch; }).map(tile).join("") + "</div><h3>" + X.withPr + '</h3><div class="tl-grid">' + PRICED.map(tile).join("") + "</div><h3>" + X.noPr + '</h3><div class="tl-grid">' + PLAIN.map(tile).join("") + "</div>" + (Q.length ? waiting() : "");
      all("[data-g]").forEach(function (b) { b.onclick = function () { go(b.getAttribute("data-g")); }; });
      all("[data-fix]").forEach(function (b) { b.onclick = function () { go("house"); H.fix = 1; draw(); }; });
      [].forEach.call(exf.querySelectorAll("[data-ex]"), function (b) { b.onclick = function () { host.extra[+b.getAttribute("data-ex")].fn(); }; });
      wireWaiting();
    }

    // ---------- a tool ----------
    function dflt(f) { return f.t === "opt" ? f.d : f.d || ""; }
    function rawOf(o, f) { return o[f.k] != null ? o[f.k] : dflt(f); }
    function read(o, fs) { var v = {}; fs.forEach(function (f) { var s = rawOf(o, f); v[f.k] = f.t === "len" ? TL.len(s, f.u) : f.t === "num" ? TL.num(s) : s; }); return v; }
    function pieces(d, st) {                        // what is on the screen → numbers; a group from the plans is many pieces
      var out = [];
      (st.p || []).forEach(function (p) {
        if (p.list) { p.list.forEach(function (x) { out.push(x); }); return; }
        var v = read(p, d.shapes[p.shape]); v.shape = (d.map || {})[p.shape] || p.shape; if (v.minus != null) v.minus = +v.minus; if (v.sides) v.sides = +v.sides; out.push(v);
      });
      return out;
    }
    function shown(o, f) { var s = rawOf(o, f); if (f.t !== "len" || !s) return s; var n = TL.len(s, f.u); return n == null ? s : f.u === "in" && n < 36 ? TL.fmtIn(n) : F(n); }
    function picks(d) { return d.f.filter(function (f) { return f.t === "opt"; }); }
    function field(o, f, at) {
      if (f.when && !f.when(read(o, picks(DEF[view])), V(view))) return "";
      if (f.t === "opt") return '<div class="tl-f opt">' + (f.l ? "<label>" + e(f.l) + "</label>" : "") + '<div class="tl-chips">' + Object.keys(f.o).sort(function (a, b) { return /^\d+$/.test(a) ? a - b : 0; }).map(function (k) { return '<button type="button" data-opt="' + k + '" data-at="' + at + '" data-k="' + f.k + '"' + (String(rawOf(o, f)) === k ? ' class="on"' : "") + ">" + e(f.o[k]) + "</button>"; }).join("") + "</div></div>";
      var ph = f.ph != null ? f.ph : f.t === "len" ? (f.u === "in" ? '0"' : "0' 0\"") : "";
      return '<div class="tl-f"><label>' + e(f.l) + '</label><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-at="' + at + '" data-k="' + f.k + '" value="' + e(shown(o, f)) + '" placeholder="' + e(ph) + '" aria-label="' + e(f.l) + '"' + (host.touch ? ' readonly inputmode="none"' : "") + ">" + (f.chips ? '<div class="tl-mini">' + f.chips.map(function (c) { return '<button type="button" data-set="' + e(c) + '" data-at="' + at + '" data-k="' + f.k + '">' + e(f.t === "len" ? c + "\u2033" : c) + "</button>"; }).join("") + "</div>" : "") + "</div>";
    }
    function specOf(at, k) {
      if (at === "o") { var q = k.split(":"), st1 = V(view), of = OFF(st1); return q[0] === "h" ? { o: st1, f: { k: q[1], t: "num" } } : { o: of[q[0]], f: { k: q[1], t: "num" } }; }
      var d = DEF[view], st = V(view), o = at === "f" ? st : st.p[+at], fs = at === "f" ? d.f : d.shapes[o.shape]; return { o: o, f: fs.filter(function (x) { return x.k === k; })[0] };
    }
    function drawTool() {
      var d = DEF[view], st = V(view), h = "", canPlan = d.plan && D && D.items && planList(d.plan, D.items, st).length;
      if (d.shapes) {
        var first = Object.keys(d.shapes)[0], many = Object.keys(d.shapes).length > 1;
        if (!st.p || !st.p.length) st.p = [{ shape: first }];
        st.p.forEach(function (p, i) {
          h += '<div class="tl-card">';
          if (p.list) h += '<div class="tl-ph"><b>' + e(p.name) + '</b><span class="tl-each" data-i="' + i + '"></span><button type="button" class="tl-x" data-del="' + i + '" aria-label="' + X.clear + '">\u00d7</button></div>';
          else h += '<div class="tl-ph">' + (many ? '<select data-shape="' + i + '">' + Object.keys(d.shapes).map(function (k) { return '<option value="' + k + '"' + (k === p.shape ? " selected" : "") + ">" + e(X.shape[k]) + "</option>"; }).join("") + "</select>" : "<b>" + e(st.p.length > 1 ? X.shape[p.shape] + " " + (i + 1) : X.shape[p.shape]) + "</b>") + '<input type="text" class="tl-nm" data-name="' + i + '" value="' + e(p.name || "") + '" placeholder="' + e(X.nameIt) + '" title="' + e(X.nameEx) + '" aria-label="' + e(X.nameIt) + '" autocomplete="off" enterkeyhint="done">' + '<span class="tl-each" data-i="' + i + '"></span>' + (st.p.length > 1 ? '<button type="button" class="tl-x" data-del="' + i + '" aria-label="' + X.clear + '">\u00d7</button>' : "") + '</div><div class="tl-fs">' + d.shapes[p.shape].map(function (f) { return field(p, f, i); }).join("") + "</div>";
          h += "</div>";
        });
        h += '<div class="tl-acts"><button type="button" class="tl-b" data-add="1">' + X.add + "</button>" + (canPlan ? '<button type="button" class="tl-b plan" data-plan="1">' + icon("house") + X.from + "</button>" : "") + "</div>";
      } else if (canPlan) h += '<div class="tl-acts"><button type="button" class="tl-b plan" data-plan="1">' + icon("house") + X.from + "</button></div>";
      h += '<div class="tl-fs' + (d.shapes ? " set" : "") + '">' + d.f.map(function (f) { return field(st, f, "f"); }).join("") + "</div>";
      body.className = "tl-body tool" + (X.lines[view] ? " pr" : "");
      body.innerHTML = '<div class="tl-now"></div><div class="tl-left">' + h + '</div><div class="tl-res"></div>' + (X.lines[view] ? '<div class="tl-price"></div>' : "");
      drawPrice(); wireFields();
      all("[data-shape]").forEach(function (s) { s.onchange = function () { var p = st.p[+s.getAttribute("data-shape")]; p.shape = s.value; keep(); drawTool(); }; });
      all("[data-name]").forEach(function (i) { i.onfocus = function () { closePad(); }; i.oninput = function () { st.p[+i.getAttribute("data-name")].name = i.value.slice(0, 60); keep(); }; i.onkeydown = function (x) { if (x.key === "Enter") i.blur(); }; });
      all("[data-del]").forEach(function (b) { b.onclick = function () { st.p.splice(+b.getAttribute("data-del"), 1); keep(); closePad(); drawTool(); }; });
      all("[data-add]").forEach(function (b) { b.onclick = function () { var l = st.p.filter(function (p) { return !p.list; }).pop(), n = { shape: l ? l.shape : first }; if (l) d.shapes[n.shape].forEach(function (f) { if (/^(t|h|rise|run)$/.test(f.k) && l[f.k] != null) n[f.k] = l[f.k]; }); st.p.push(n); keep(); drawTool(); var q = all('input[data-at="' + (st.p.length - 1) + '"]')[0]; if (q) q.focus(); }; });
      all("[data-plan]").forEach(function (b) { b.onclick = function () { closePad(); planSheet(d.plan); }; });
      result();
    }
    function wireFields(root1) {
      all("input[data-k]", root1).forEach(function (i) {
        var q = specOf(i.getAttribute("data-at"), i.getAttribute("data-k")); if (!q.f) return;
        i.oninput = function () { q.o[q.f.k] = i.value; i.classList.toggle("bad", !!i.value && (q.f.t === "len" ? TL.len(i.value, q.f.u) == null : q.f.t === "num" ? TL.num(i.value) == null : false)); keep(); result(); };
        i.onfocus = function () { helpFor(i.getAttribute("data-at"), i.getAttribute("data-k")); if (host.touch) openPad(i, q.f); else i.select(); };
        i.onblur = function () { if (!i.classList.contains("bad")) i.value = shown(q.o, q.f); };
        i.onkeydown = function (x) { if (x.key === "Enter") { x.preventDefault(); nextOf(i); } };
      });
      if (root1) return;
      all("[data-opt]").forEach(function (b) { b.onclick = function () { var q = specOf(b.getAttribute("data-at"), b.getAttribute("data-k")); q.o[q.f.k] = b.getAttribute("data-opt"); keep(); closePad(); drawTool(); helpFor(b.getAttribute("data-at"), b.getAttribute("data-k")); }; });
      all("[data-set]").forEach(function (b) { b.onclick = function () { var q = specOf(b.getAttribute("data-at"), b.getAttribute("data-k")), i = b.parentNode.parentNode.querySelector("input"); q.o[q.f.k] = b.getAttribute("data-set"); i.value = shown(q.o, q.f); if (cur === i) hilite(i, 1); keep(); result(); }; });
    }
    function nextOf(i) { var a = all("input[data-k]"), n = a[a.indexOf(i) + 1]; if (n) n.focus(); else { i.blur(); closePad(); } }
    function answer() { var d = DEF[view], st = V(view); return d.calc(read(st, d.f), d.shapes ? pieces(d, st) : [], st); }
    function eachOf(d, p) {                             // how much is in this piece
      var t = "";
      if (p.list) { var o = {}, sum = 0, unit = ""; p.list.forEach(function (x) { var q = d.each(x).match(/^([\d,.]+)\s*(.*)$/); if (q && view !== "studs") { sum += +q[1].replace(/,/g, ""); unit = q[2]; } }); t = view === "studs" ? F(p.list.reduce(function (a, x) { return a + (x.l || 0); }, 0)) : TL.n(sum, 1) + " " + unit; o = null; }
      else { var v = read(p, d.shapes[p.shape]); v.shape = (d.map || {})[p.shape] || p.shape; if (v.minus != null) v.minus = +v.minus; if (v.sides) v.sides = +v.sides; t = d.each(v); }
      return t;
    }
    // ---------- prices: three offers over the same sizes ----------
    function offers(st) { if (!st.of || st.of.length !== 3) st.of = [0, 1, 2].map(function (i) { return Object.assign({ n: "", u: {}, p: {}, c: {} }, (st.of || [])[i]); }); st.oi = st.oi > 0 && st.oi < 3 ? +st.oi : 0; return st.of; }
    function OFF(st) { return offers(st)[st.oi]; }
    function lineOf(k) { return (X.lines[view] || []).filter(function (l) { return l[0] === k; })[0]; }
    function unitOf(o, ln) { var u = o.u[ln[0]]; return u && ln[2].indexOf(u) >= 0 ? u : ln[2][0]; }
    function needs(u) { return view !== "hours" && (u === "hr" || u === "day" || u === "hsf"); }       // how many of these, only he knows
    function houseSf(st) { var n = TL.num(st.hsf); return n > 0 ? n : D && +D.sf > 0 ? +D.sf : null; }
    function qtyOf(r, k, u, o, st) {
      if (u === "job") return 1; if (needs(u)) return u === "hsf" ? houseSf(st) : TL.num(o.c[k]);
      var a = r && r.lq && r.lq[k] ? r.lq[k][u] : null; if (a == null) a = r && r.q ? r.q[u] : null; return a > 0 ? a : null;
    }
    function listP(k, u, r, any) {                    // what his price list says for this line, or null
      var f = LIST[view] && LIST[view][k], P = D && D.prices, x = null; if (!f || !f[u] || !P || (f.opt && !any)) return null;
      var d = DEF[view], st = V(view); try { x = +f[u](P, read(st, d.f), d.shapes ? pieces(d, st) : [], r || {}); } catch (z) { x = null; } return x > 0 ? x : null;
    }
    function lineAmt(r, ln, o, st) { var u = unitOf(o, ln), p = TL.num(o.p[ln[0]]), q = qtyOf(r, ln[0], u, o, st); return { u: u, p: p, q: q, a: p > 0 && q > 0 ? p * q : 0, miss: p > 0 && !(q > 0) }; }
    function totalOf(r, o, st) { return (X.lines[view] || []).reduce(function (n, ln) { return n + lineAmt(r, ln, o, st).a; }, 0); }
    function each1(x) { return x < 0.1 ? "$" + x.toFixed(4).replace(/0+$/, "") : x < 1000 ? "$" + x.toLocaleString("en-US", { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }) : TL.money(x); }
    function drawPrice() {
      var el = body.querySelector(".tl-price"); if (!el) return; var st = V(view), A = offers(st), o = A[st.oi], P = X.pr, r = answer(), ro = host.touch ? ' readonly inputmode="none"' : "", fillable = 0;
      var h = '<div class="tl-card"><div class="tl-ph"><b>' + P.h + '</b></div><div class="tl-offs">' + A.map(function (x, i) { return '<button type="button" data-oi="' + i + '" aria-pressed="' + (i === st.oi) + '"' + (i === st.oi ? ' class="on"' : "") + "><span>" + e(x.n || P.off(i + 1)) + "</span><b></b></button>"; }).join("") + '</div><input type="text" class="tl-who" value="' + e(o.n || "") + '" placeholder="' + e(P.who) + '" aria-label="' + e(P.who) + '" autocomplete="off" enterkeyhint="done"><div class="tl-lines">';
      X.lines[view].forEach(function (ln) {
        var k = ln[0], u = unitOf(o, ln), lp = listP(k, u, r, 1); if (listP(k, u, r) && TL.num(o.p[k]) == null) fillable++;
        h += '<div class="tl-ln" data-l="' + k + '"><b>' + e(ln[1]) + "</b><i></i>" + (ln[2].length > 1 ? '<select data-un="' + k + '" aria-label="' + e(ln[1]) + '">' + ln[2].map(function (q) { return '<option value="' + q + '"' + (q === u ? " selected" : "") + ">" + e(X.un[q][0]) + "</option>"; }).join("") + "</select>" : '<span class="tl-one">' + e(X.un[u][0]) + "</span>") +
          '<input type="text" autocomplete="off" data-at="o" data-k="p:' + k + '" value="' + e(o.p[k] || "") + '" placeholder="' + (lp ? e("list: " + each1(lp)) : "$") + '" aria-label="' + e(ln[1] + ", $") + '"' + ro + ">" +
          (needs(u) ? '<input type="text" class="q" autocomplete="off" data-at="o" data-k="' + (u === "hsf" ? "h:hsf" : "c:" + k) + '" value="' + e(u === "hsf" ? st.hsf || "" : o.c[k] || "") + '" placeholder="' + e(u === "hsf" ? (D && +D.sf > 0 ? TL.n(D.sf, 0) + " sq ft" : P.hsf) : u === "day" ? P.days : P.hours) + '" aria-label="' + e(u === "hsf" ? P.hsf : u === "day" ? P.days : P.hours) + '"' + ro + ">" : "") + "</div>";
      });
      h += '</div><div class="tl-sum" role="status"></div><div class="tl-acts">' + (fillable ? '<button type="button" class="tl-b plan" data-fill="1">' + e(P.fill(fillable)) + "</button>" : "") + (host.offers ? '<button type="button" class="tl-b" data-sv="1">' + e(P.save) + '</button><button type="button" class="tl-b" data-svd="1">' + e(P.saved) + "</button>" : "") + '<button type="button" class="tl-b" data-co="1">' + e(P.clear) + "</button></div></div>";
      el.innerHTML = h; wireFields(el);
      all("[data-oi]", el).forEach(function (b) { b.onclick = function () { st.oi = +b.getAttribute("data-oi"); keep(); closePad(); drawPrice(); result(); }; });
      all("[data-un]", el).forEach(function (b) { b.onchange = function () { var k = b.getAttribute("data-un"); o.u[k] = b.value; keep(); closePad(); drawPrice(); result(); helpFor("o", "p:" + k); var i = el.querySelector('[data-k="p:' + k + '"]'); if (i && !host.touch) i.focus(); }; });
      el.querySelector(".tl-who").oninput = function () { o.n = this.value.slice(0, 60); keep(); var b = el.querySelector(".tl-offs .on span"); if (b) b.textContent = o.n || P.off(st.oi + 1); priceNow(answer()); }; el.querySelector(".tl-who").onfocus = function () { closePad(); }; el.querySelector(".tl-who").onkeydown = function (x) { if (x.key === "Enter") this.blur(); };
      all("[data-fill]", el).forEach(function (b) { b.onclick = function () { var r1 = answer(); X.lines[view].forEach(function (ln) { var x = listP(ln[0], unitOf(o, ln), r1); if (x && TL.num(o.p[ln[0]]) == null) o.p[ln[0]] = String(x); }); keep(); closePad(); drawPrice(); result(); }; });
      all("[data-co]", el).forEach(function (b) { b.onclick = function () { st.of[st.oi] = { n: "", u: {}, p: {}, c: {} }; keep(); closePad(); drawPrice(); result(); }; });
      all("[data-sv]", el).forEach(function (b) { b.onclick = function () {
        var r1 = answer(), t = TL.r2(totalOf(r1, o, st)); if (!String(o.n || "").trim()) { host.toast(P.noWho); el.querySelector(".tl-who").focus(); return; } if (!(t > 0)) { host.toast(P.noTotal); return; }
        b.disabled = true; var f = {}; DEF[view].f.forEach(function (x) { if (st[x.k] != null) f[x.k] = st[x.k]; });
        host.offers.save({ h: D && D.project || "", k: view, n: o.n.trim(), x: { o: o, t: t, big: r1 ? r1.cap + ": " + r1.big : "", p: st.p, f: f, hsf: st.hsf } }).then(function () { b.disabled = false; host.toast(P.savedOk); }, function (x) { b.disabled = false; host.toast(x && x.message ? x.message : X.hs.failed); });
      }; });
      all("[data-svd]", el).forEach(function (b) { b.onclick = function () { closePad(); savedSheet(); }; });
      priceNow(r);
    }
    // the amounts, the total, the same price in other units, and the offers next to each other
    function priceNow(r) {
      var el = body.querySelector(".tl-price"); if (!el || !el.firstChild) return 0; var st = V(view), A = offers(st), o = A[st.oi], P = X.pr, L0 = X.lines[view], T = A.map(function (x) { return totalOf(r, x, st); }), t = T[st.oi], h = "", warn = [];
      L0.forEach(function (ln) { var a = lineAmt(r, ln, o, st), i = el.querySelector('[data-l="' + ln[0] + '"] i'); if (i) i.textContent = a.a ? TL.money(a.a) : ""; if (a.miss) warn.push(needs(a.u) ? P.need(ln[1], (a.u === "hsf" ? "the " : "") + (a.u === "hsf" ? P.hsf : a.u === "day" ? P.days : P.hours).replace(/^./, function (c) { return c.toLowerCase(); })) : P.nothing(ln[1], X.un[a.u][0].replace(/^an? /, "the "))); });
      all("[data-oi] b", el).forEach(function (b, i) { b.textContent = T[i] ? TL.money(T[i]) : "\u2013"; });
      h += "<b>" + (t ? TL.money(t) : P.none) + "</b>" + (t ? "<small>" + e((o.n || P.off(st.oi + 1)) + ", " + P.all) + "</small>" : "<p>" + e(P.start) + "</p>");
      var m = lineAmt(r, L0[0], o, st);
      if (m.a) { var w = L0[0][2].filter(function (u) { return u !== m.u && u !== "job" && !needs(u) && qtyOf(r, L0[0][0], u, o, st) > 0; }).map(function (u) { return each1(m.a / qtyOf(r, L0[0][0], u, o, st)) + " " + X.un[u][0]; }); if (w.length) h += "<p>" + e(P.same(each1(m.p) + " " + X.un[m.u][0], w.length > 1 ? w.slice(0, -1).join(", ") + " or " + w[w.length - 1] : w[0])) + "</p>"; }
      // his price has the material in it: what is left for his work, by our own list
      var mat = 0, own = false; L0.forEach(function (ln) { if (!LIST[view] || !LIST[view][ln[0]] || LIST[view][ln[0]].opt) return; if (TL.num(o.p[ln[0]]) > 0) { own = true; return; } ln[2].some(function (u) { var x = listP(ln[0], u, r), q = qtyOf(r, ln[0], u, o, st); if (x && q) { mat += x * q; return true; } return false; }); });
      if (t && mat > 0 && !own) h += "<p" + (mat > t ? ' class="w"' : "") + ">" + e(mat > t ? P.low(TL.money(mat)) : P.left(TL.money(mat), TL.money(t - mat))) + "</p>";
      warn.forEach(function (x) { h += '<p class="w">' + e(x) + "</p>"; });
      var on = T.filter(function (x) { return x > 0; }); if (on.length > 1) { var lo = Math.min.apply(null, on), hi = Math.max.apply(null, on); h += "<h4>" + e(P.cmp) + '</h4><ul class="tl-bars">' + T.map(function (x, i) { return x > 0 ? '<li' + (x === lo ? ' class="lo"' : "") + "><span>" + e(A[i].n || P.off(i + 1)) + "</span><b>" + TL.money(x) + "</b><small>" + e(x === lo ? P.lowest : P.more(TL.money(x - lo))) + '</small><i style="width:' + Math.max(2, Math.round(x / hi * 100)) + '%"></i></li>' : ""; }).join("") + "</ul>"; }
      el.querySelector(".tl-sum").innerHTML = h; return t;
    }
    function savedSheet() {
      var P = X.pr; sheet.innerHTML = "<h3>" + e(P.saved + ": " + X.name[view]) + '</h3><div class="tl-list"><div class="tl-empty">' + X.hs.loading + '</div></div><div class="tl-acts"><button type="button" class="tl-b" data-no="1">' + X.close + "</button></div>"; wrap.hidden = false; sheet.querySelector("[data-no]").onclick = shut;
      host.offers.list(D && D.project || "").then(function (q) {
        var here = q.here || "", a = (q.list || []).filter(function (x) { return x.k === view; }).sort(function (x, y) { return (y.h === here) - (x.h === here) || (x.d < y.d ? 1 : -1); }), el = sheet.querySelector(".tl-list"); if (!el) return;
        el.innerHTML = a.map(function (x, i) { return '<div class="tl-li"><button type="button" class="tl-in" data-i="' + i + '"><b>' + e(x.n) + "</b><span>" + e([x.h, dayOf(x.d), x.x && x.x.big].filter(Boolean).join(" \u00b7 ")) + "</span></button><b>" + TL.money(x.x && x.x.t || 0) + '</b><button type="button" class="tl-x" data-rm="' + i + '" title="' + P.del + '" aria-label="' + P.del + '">\u00d7</button></div>'; }).join("") || '<div class="tl-empty">' + P.none2 + "</div>";
        all("[data-i]", el).forEach(function (b) { b.onclick = function () { var x = a[+b.getAttribute("data-i")], v = JSON.parse(JSON.stringify(x.x || {})), st = V(view); offers(st)[st.oi] = Object.assign({ n: x.n, u: {}, p: {}, c: {} }, v.o); if (!answer() && v.p) { st.p = v.p; Object.assign(st, v.f || {}); } if (v.hsf && !st.hsf) st.hsf = v.hsf; keep(); shut(); drawTool(); host.toast(P.back(x.n)); }; });
        all("[data-rm]", el).forEach(function (b) { b.onclick = function () { var x = a[+b.getAttribute("data-rm")]; b.disabled = true; host.offers.gone(x.id).then(function () { savedSheet(); }, function () { b.disabled = false; host.toast(X.hs.failed); }); }; });
      }, function (x) { var el = sheet.querySelector(".tl-list"); if (el) el.innerHTML = '<div class="tl-empty">' + e(x && x.message ? x.message : X.hs.failed) + "</div>"; });
    }
    function dayOf(d) { var a = String(d || "").split("-"); return a.length === 3 ? +a[1] + "/" + +a[2] + "/" + a[0] : ""; }
    function moneyRows(r) {                           // the open offer, line by line, for the paper and the text
      var st = V(view), o = OFF(st), out = []; if (!X.lines[view]) return out;
      X.lines[view].forEach(function (ln) { var a = lineAmt(r, ln, o, st); if (a.a) out.push([ln[1] + (a.u === "job" ? ", " + X.un.job[0] : ", " + TL.n(a.q, a.q < 100 ? 2 : 0) + " " + X.un[a.u][1] + " at " + each1(a.p)), TL.money(a.a)]); });
      if (out.length > 1) out.push([X.send.total, TL.money(totalOf(r, o, st))]); return out;
    }
    function result() {
      var r = answer(), el = body.querySelector(".tl-res"), now = body.querySelector(".tl-now"), d = DEF[view], st = V(view);
      all(".tl-each[data-i]").forEach(function (s) { s.textContent = eachOf(d, st.p[+s.getAttribute("data-i")]); });
      var t1 = priceNow(r); if (r && t1 > 0) r.cost = TL.money(t1);
      if (!r || r.big == null) { now.innerHTML = r && r.warn ? '<div class="tl-warn">' + e(r.warn) + "</div>" : '<div class="tl-empty">' + X.fill + "</div>"; el.hidden = !(r && r.tip); el.innerHTML = (r && r.tip ? '<div class="tl-tip">' + e(r.tip) + "</div>" : ""); return; }
      function cell(v) { return host.put && v != null ? '<button type="button" class="tl-put" data-v="' + e(v) + '" title="' + X.toCell + '" aria-label="' + X.toCell + '">\u2192</button>' : ""; }
      now.innerHTML = '<div class="tl-big"><small>' + e(r.cap) + "</small><b>" + e(nb(r.big)) + "</b>" + cell(r.cell) + "</div>" + (r.cost ? '<div class="tl-cost"><small>' + X.cost + "</small><b>" + e(r.cost) + "</b></div>" : ""); el.hidden = false; now.classList.toggle("two", !!r.cost);
      var h = "";
      if (r.warn) h += '<div class="tl-warn">' + e(r.warn) + "</div>"; if (r.good) h += '<div class="tl-good">\u2713 ' + e(r.good) + "</div>";
      h += (r.draw || "") + '<div class="tl-rows">' + r.rows.map(function (x) { return x.h ? '<div class="tl-h">' + e(x.h) + "</div>" : '<div class="tl-r' + (x[3] ? " tall" : "") + '"><span>' + e(x[0]) + "</span><b>" + e(nb(x[1])) + "</b>" + cell(x[2]) + "</div>"; }).join("") + "</div>";
      if (r.acts) h += '<div class="tl-acts">' + r.acts.map(function (a) { return '<button type="button" class="tl-b" data-act="' + a[0] + '" data-by="' + a[1] + '">' + e(a[2]) + "</button>"; }).join("") + "</div>";
      if (r.tip) h += '<div class="tl-tip">' + e(r.tip) + "</div>";
      h += '<div class="tl-acts">' + (d.ask && host.pdf ? '<button type="button" class="tl-b plan" data-paper="1">' + X.send.btn + "</button>" : host.share && host.touch && !d.priv ? '<button type="button" class="tl-b" data-share="1">' + X.share + "</button>" : "") + '<button type="button" class="tl-b" data-clear="1">' + X.clear + "</button></div>" + (host.put ? '<div class="tl-tip">' + X.toCellHint + "</div>" : "");
      el.innerHTML = h;
      all("[data-act]", el).forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-act"); st[k] = String((+st[k] || 0) + +b.getAttribute("data-by")); keep(); result(); }; });
      all("[data-clear]", el).forEach(function (b) { b.onclick = function () { var kept = {}; d.f.forEach(function (f) { if ((f.t === "opt" || f.d || /box|glue/.test(f.k)) && st[f.k] != null) kept[f.k] = st[f.k]; }); ["of", "oi", "hsf"].forEach(function (k) { if (st[k] != null) kept[k] = st[k]; }); S.v[view] = kept; keep(); closePad(); drawTool(); }; });
      all("[data-paper]", el).forEach(function (b) { b.onclick = function () { closePad(); sendSheet(); }; });
      all("[data-share]", el).forEach(function (b) { b.onclick = function () { host.share(asText(r)); }; });
      all(".tl-put").forEach(function (b) { b.onclick = function () { put(b.getAttribute("data-v")); }; });
    }
    // ---------- send it to a trade ----------
    function sizesOf(p) {                             // 20' 0" x 15' 0", 9' 0" high, 1 door, 2 windows
      var Z = X.sz, a = [], two = [p.l, p.l2, p.w].filter(function (n) { return n > 0; }).map(F).join(" x "); if (two) a.push(two);
      if (p.sf > 0) a.push(TL.n(p.sf, 1) + " " + X.sqft); if (p.perim > 0) a.push(Z.around(F(p.perim))); if (p.d > 0) a.push(Z.across(F(p.d)));
      if (p.h > 0) a.push(p.shape === "round" ? Z.deep(F(p.h)) : Z.high(F(p.h))); if (p.t > 0) a.push(/^(hole|digsf|foot)$/.test(p.shape) ? Z.deep(F(p.t)) : Z.thick(F(p.t)));
      if (p.rise > 0) a.push(Z.steps(p.count || 1, F(p.rise), F(p.run))); else if (p.count > 1) a.push(Z.times(p.count));
      if (p.doors > 0) a.push(Z.doors(p.doors)); if (p.wins > 0) a.push(Z.wins(p.wins)); if (p.open > 0) a.push(Z.open(p.open)); if (p.sides > 1) a.push(Z.both); if (p.minus) a.push(Z.minus);
      return a.join(", ");
    }
    function paper(o) {                               // what goes on the paper. Asking for a price leaves out every line with money in it
      var d = DEF[view], st = V(view), r = answer(), ask = o.mode !== "show", rows = [], money = ask ? [] : moneyRows(r);
      if (!r.rows.some(function (x) { return !x[4] && x[2] != null && x[2] === r.cell; })) rows.push([r.cap, r.big]);      // not the same number twice
      r.rows.forEach(function (x) { if (x[4] || /\$/.test(x[0] + x[1])) { if (!ask) money.push([x[0], x[1]]); } else rows.push([x[0], x[1]]); });
      var areas = []; if (d.shapes) (st.p || []).forEach(function (p, i) {                    // a whole group from the plans is written out, room by room
        if (p.list && p.list.length > 1 && p.list[0].n) { p.list.forEach(function (x) { areas.push([x.n, sizesOf(x), view === "studs" ? F(x.l) : d.each(x)]); }); areas.push([p.name, "", eachOf(d, p)]); return; }
        if (!eachOf(d, p)) return; var v = p.list ? p.list[0] : Object.assign(read(p, d.shapes[p.shape]), { shape: p.shape }); if (v.sides) v.sides = +v.sides; if (v.minus != null) v.minus = +v.minus;
        areas.push([p.name || X.shape[p.shape] + (st.p.length > 1 ? " " + (i + 1) : ""), sizesOf(v), eachOf(d, p)]);
      }); else areas =
 [[X.name[view], d.f.filter(function (f) { return f.t !== "opt" && rawOf(st, f) && f.k !== "waste" && !(f.when && !f.when(read(st, picks(d)), st)); }).map(function (f) { return f.l.toLowerCase() + " " + shown(st, f); }).join(", "), ""]];
      var what = view === "stone" ? X.o.stone[read(st, d.f).kind] : X.name[view];
      return { ask: ask ? 1 : 0, what: what, title: ask ? X.send.pdf_.ask(what) : X.send.pdf_.show(what), house: o.house, to: o.to, note: o.note, date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }), areas: areas, rows: rows, money: money, lines: d.ask.map(function (k) { return X.send.line[k]; }), co: D && D.co };
    }
    function sendSheet() {
      var d = DEF[view], Y = X.send, s = S.send = S.send || { mode: "ask", note: {}, to: {} }, here = D && D.project || "";
      if (s.at !== here) { s.at = here; s.house = here; }
      function chips(k, o, v) { return '<div class="tl-chips">' + Object.keys(o).map(function (q) { return '<button type="button" data-s="' + k + '" data-v="' + q + '"' + (q === v ? ' class="on"' : "") + ">" + e(o[q]) + "</button>"; }).join("") + "</div>"; }
      sheet.innerHTML = '<div class="tl-send"><h3>' + e(Y.btn) + "</h3>" + chips("mode", Y.mode, s.mode) + '<div class="tl-tip">' + e(s.mode === "show" ? Y.showHint : Y.askHint) + "</div>" +
        "<label>" + e(Y.house) + '</label><input type="text" data-t="house" list="tl-jobs" value="' + e(s.house || "") + '" placeholder="' + e(Y.houseEx) + '" autocomplete="off"><datalist id="tl-jobs">' + ((D && (D.jobs || D.projects)) || []).map(function (q) { return '<option value="' + e(q) + '">'; }).join("") + "</datalist>" +
        "<label>" + e(Y.to) + '</label><input type="text" data-t="to" value="' + e(s.to[view] || "") + '" autocomplete="off">' +
        "<label>" + e(Y.note) + '</label><textarea data-t="note" rows="4" placeholder="' + e(Y.noteEx) + '">' + e(s.note[view] || "") + "</textarea></div>" +
        '<div class="tl-acts"><button type="button" class="tl-b go" data-go="pdf">' + e(Y.pdfB) + '</button><button type="button" class="tl-b plan" data-go="text">' + e(Y.text) + '</button><button type="button" class="tl-b" data-no="1">' + X.close + "</button></div>";
      wrap.hidden = false; sheet.querySelector("[data-no]").onclick = shut;
      all("[data-s]", sheet).forEach(function (b) { b.onclick = function () { s[b.getAttribute("data-s")] = b.getAttribute("data-v"); keep(); sendSheet(); }; });
      all("[data-t]", sheet).forEach(function (i) { i.oninput = function () { var k = i.getAttribute("data-t"); if (k === "house") s.house = i.value; else s[k][view] = i.value; keep(); }; });
      all("[data-go]", sheet).forEach(function (b) { b.onclick = function () {
        var m = paper({ mode: s.mode, house: (s.house || "").trim(), to: (s.to[view] || "").trim(), note: (s.note[view] || "").trim() });
        if (b.getAttribute("data-go") === "text") { host.share(sendText(m)); return; }
        b.disabled = true;
        host.pdf(function (JS) { return sendPdf(JS, m); }, latin((m.ask ? "Price request " : "My numbers ") + m.what + " " + (m.house || "").split(",")[0]).replace(/[^\w .\-]/g, " ").replace(/\s+/g, " ").trim() + ".pdf").then(function () { b.disabled = false; }, function () { b.disabled = false; host.toast(Y.fail); });
      }; });
    }
    // the answer as a text message
    function asText(r) {
      var d = DEF[view], st = V(view), a = [X.name[view] + ": " + r.cap + " " + r.big];
      (st.p || []).forEach(function (p) { if (p.list) a.push("\u2022 " + p.name); else { var t = d.shapes[p.shape].filter(function (f) { return f.t !== "opt" && rawOf(p, f); }).map(function (f) { return f.l.toLowerCase() + " " + shown(p, f); }).join(", "); if (t) a.push("\u2022 " + (p.name || X.shape[p.shape]) + ": " + t); } });
      if (!d.shapes) { var t = d.f.filter(function (f) { return f.t !== "opt" && rawOf(st, f) && !(f.when && !f.when(read(st, picks(d)), st)); }).map(function (f) { return f.l + " " + shown(st, f); }).join(", "); if (t) a.push(t); }
      r.rows.forEach(function (x) { a.push(x[0] + ": " + x[1]); }); moneyRows(r).forEach(function (x) { a.push(x[0] + ": " + x[1]); });
      return a.join("\n");
    }
    function put(v, force) {
      var n = Number(v);
      host.put(isNaN(n) || v === "" ? v : Math.round(n * 1e6) / 1e6, !!force).then(function (r) {
        if (r.full != null) { sheet.innerHTML = "<p>" + e(X.putAsk(r.a1, r.full)) + '</p><div class="tl-acts"><button type="button" class="tl-b go">' + X.replace + '</button><button type="button" class="tl-b no">' + X.cancel + "</button></div>"; wrap.hidden = false; sheet.querySelector(".go").onclick = function () { shut(); put(v, true); }; sheet.querySelector(".no").onclick = shut; return; }
        host.toast(X.putOk(r.a1));
      }, function () { host.toast(X.hs.failed); });
    }

    // ---------- the number pad on the phone ----------
    function closePad() { if (host.touch) { helpEl.hidden = true; helpEl.innerHTML = ""; } pad.hidden = true; pad.innerHTML = ""; if (cur) { hilite(cur, 0); cur.classList.remove("cur"); cur = null; } box.classList.remove("padded"); }
    function hidePad() { var i = cur, o = i && !i.classList.contains("bad") && specAt(i); closePad(); if (!i) return; if (o && o.f) i.value = shown(o.o, o.f); i.blur(); }
    // What is in the box is marked as soon as he taps it, like selected text: the first key types over it. A second tap takes the mark off, to change only the end
    function hilite(i, on) {
      i.dataset.fresh = on ? "1" : ""; on = !!on && !!i.value; i.classList.toggle("all", on); if (!on) return;
      var c = getComputedStyle(i), x = document.createElement("canvas").getContext("2d"); x.font = c.fontWeight + " " + c.fontSize + " " + c.fontFamily; i.style.setProperty("--tw", Math.ceil(x.measureText(i.value).width) + 2 + "px");
    }
    function openPad(i, f) {
      if (cur !== i) { if (cur) { hilite(cur, 0); cur.classList.remove("cur"); } i._at = Date.now(); }
      cur = i; i.classList.add("cur"); hilite(i, 1);
      var len = f.t === "len" || (f.t === "raw"), six = pad.dataset.six === "1";
      var frs = six ? ["1/16", "3/16", "5/16", "7/16", "9/16", "11/16", "13/16", "15/16"] : ["1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8"];
      pad.innerHTML = '<div class="tl-pbar"><button type="button" data-p="hide"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3.500" width="18" height="11" rx="2"/><path d="M7 7.500h.01M11 7.500h.01M15 7.500h.01M8 11h8M9 18.500l3 2.500 3-2.500"/></svg>' + X.hide + "</button></div>" + (len ? '<div class="tl-frs' + (six ? " six" : "") + '">' + frs.map(function (x) { return '<button type="button" data-p="' + x + '">' + x + "</button>"; }).join("") + '<button type="button" class="tog" data-p="tog">' + (six ? "8ths" : "16ths") + "</button></div>" : "") +
        '<div class="tl-keys">' + [["7", "8", "9", "bk"], ["4", "5", "6", len ? "'" : "C"], ["1", "2", "3", len ? '"' : ""], ["0", ".", len ? "/" : "", "next"]].map(function (r) { return r.map(function (k) { return k ? '<button type="button" data-p="' + e(k) + '"' + (k === "next" ? ' class="eq"' : /['"]/.test(k) ? ' class="u"' : /\d|\./.test(k) ? "" : ' class="op"') + ">" + (k === "bk" ? "\u232b" : k === "next" ? X.next : k === "'" ? "ft \u2032" : k === '"' ? "in \u2033" : k) + "</button>" : "<span></span>"; }).join(""); }).join("") + "</div>";
      pad.hidden = false; box.classList.add("padded");
      all("[data-p]", pad).forEach(function (b) { b.onclick = function () { key(b.getAttribute("data-p"), f); }; });
      setTimeout(function () { if (cur === i) i.scrollIntoView({ block: "center" }); }, 30);
    }
    function key(k, f) {
      var i = cur; if (!i) return; var line1 = helpEl.innerHTML; if (k === "hide") return hidePad();
      if (k === "tog") { pad.dataset.six = pad.dataset.six === "1" ? "" : "1"; var fresh = i.dataset.fresh; openPad(i, f); hilite(i, fresh === "1"); helpEl.innerHTML = line1; helpEl.hidden = !line1; return; }
      if (k === "next") { if (!i.classList.contains("bad")) { var o = specAt(i); if (o) i.value = shown(o.o, o.f); } nextOf(i); return; }
      var s = i.dataset.fresh === "1" ? "" : i.value;
      if (k === "bk") s = s.slice(0, -1); else if (k === "C") s = "";
      else if (/\//.test(k) && k.length > 1) { if (/\/\d/.test(s)) return; s += (/\d$/.test(s) ? " " : /'$/.test(s) ? " " : "") + k; }
      else if (k === "'" || k === '"') { if (!/\d$/.test(s) || s.indexOf(k) >= 0) return; s += k + (k === "'" ? " " : ""); }
      else if (k === "/" && !/\d$/.test(s)) return;
      else s += k;
      if (s.length > 22) return;
      hilite(i, 0); i.value = s; i.oninput();
    }
    if (host.touch) box.addEventListener("click", function (x) {
      var i = x.target; if (i.tagName === "INPUT" && i.readOnly && i.onfocus) { if (cur !== i) i.onfocus(); else if (Date.now() - i._at > 400) hilite(i, i.dataset.fresh !== "1"); return; }
      if (!pad.hidden && body.contains(i) && !i.closest("button,a,input,select,textarea,label")) hidePad();      // a tap next to the boxes puts the keyboard away too
    });
    function specAt(i) { return i.getAttribute("data-at") == null || view === "house" ? null : specOf(i.getAttribute("data-at"), i.getAttribute("data-k")); }

    // ---------- feet and inches ----------
    var C = { tape: [], cur: "", acc: null, op: "", res: null, unit: S.unit || "", six: false, err: "" };
    function parseCur() {                                    // what is being typed → a value. A bare number is a number (it becomes inches when added to a length)
      var s = C.cur; if (!s) return null;
      if (/(mm|cm|m)$/.test(s)) return { v: TL.len(s), d: 1 };
      if (/^\d*\.?\d*$/.test(s)) return s === "." ? null : { v: parseFloat(s), d: 0 };
      var n = TL.len(s, "in"); return n == null ? null : { v: n, d: 1 };
    }
    function times() { return C.op === "*" || C.op === "/" || C.tape.some(function (t) { return t.op === "*" || t.op === "/"; }); }
    function say(a, plain) {                                // a value as he would write it
      if (!a) return ""; if (a.d === 0) return plain ? TL.n(a.v, 4) : F(a.v);
      if (a.d === 1) return F(a.v); if (a.d === 2) return TL.n(a.v / 144) + " " + X.sqft; return TL.n(a.v / 1728) + " " + X.cuft;
    }
    function apply() {
      var b = parseCur(); if (C.cur && (!b || !isFinite(b.v))) { C.err = X.bad; return false; }
      if (!C.cur) return true;
      if (C.acc == null) { C.acc = b; C.tape.push({ op: "", a: b, n: b.d === 0 }); }
      else { var r = TL.op(C.acc, C.op, b); if (r.err) { C.err = X.calc[r.err]; return false; } C.tape.push({ op: C.op, a: b, n: b.d === 0 && (C.op === "*" || C.op === "/" || C.acc.d === 0) }); C.acc = r; }
      C.cur = ""; return true;
    }
    function feetKey(k) {
      C.err = "";
      if (k === "C") { C.tape = []; C.cur = ""; C.acc = C.res = null; C.op = ""; }
      else if (k === "%") { var pc = C.cur ? parseFloat(C.cur) : C.res && !C.op ? C.res.v : NaN; if (!isFinite(pc)) return; pc = C.acc && /[-+]/.test(C.op) ? C.acc.v * pc / 100 : pc / 100; C.res = null; C.cur = String(Math.round(pc * 1e6) / 1e6); }      // 1000 + 8.25% is 1,082.5
      else if (k === "bk") { if (C.cur) C.cur = /(mm|cm|m)$/.test(C.cur) ? C.cur.replace(/\s*(mm|cm|m)$/, "") : C.cur.slice(0, -1); else if (!C.op) C.res = null; }
      else if (/^[-+*\/]$/.test(k) && k !== "/" || k === "div") {
        k = k === "div" ? "/" : k;
        if (!C.cur && C.acc == null && C.res) { C.acc = C.res; C.tape = [{ op: "", a: C.res, n: C.res.d === 0 }]; }
        else if (!C.cur && C.acc == null) return drawFeetNow(); else if (!apply()) return drawFeetNow();
        C.res = null; C.op = k;
      } else if (k === "=") { if (!apply()) return drawFeetNow(); if (C.acc == null) return drawFeetNow(); C.res = C.acc; C.resN = times(); C.tape.push({ op: "=", a: C.acc, n: C.resN }); C.acc = null; C.op = ""; }
      else {
        if (C.res && C.acc == null && !C.cur) { C.tape = []; C.res = null; }
        var s = C.cur, inPart = s.split("'").pop();
        if (/(mm|cm|m)$/.test(s)) return drawFeetNow();
        if (k === "'") { if (!s || /['"\/]/.test(s)) return; s += "'"; }
        else if (k === '"') { if (!inPart || /["\/]/.test(inPart)) return; s += '"'; }
        else if (k === "/") { var q = inPart.split('"').pop(); if (!q || /[\/.]/.test(q)) return; s += "/"; }
        else if (k === ".") { var g = s.split(/['"\/]/).pop(); if (g.indexOf(".") >= 0 || /\//.test(inPart)) return; s += (g ? "" : "0") + "."; }
        else if (/^\d$/.test(k)) { if (s.length > 18) return; s += k; }
        else if (/^\d+\/\d+$/.test(k)) { if (/\//.test(inPart)) return; if (inPart && !/"$/.test(inPart)) s += '"'; s += k; }
        C.cur = s;
      }
      drawFeetNow();
    }
    function numS(s) { var a = String(s).split("."); return a[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (a.length > 1 ? "." + a[1] : ""); }
    function unitKey(u) { if (/^\d*\.?\d+$/.test(C.cur)) { C.cur += " " + u; return drawFeetNow(); } C.unit = C.unit === u ? "" : u; S.unit = C.unit; keep(); drawFeetNow(); }
    function drawFeet() {
      var num = view === "num"; C.num = num; body.className = "tl-body feet" + (num ? " num" : "");
      body.innerHTML = '<div class="tl-disp"><div class="tl-tape"></div><div class="tl-cur"></div><div class="tl-sub"></div></div>' + (host.put ? '<div class="tl-cells"></div>' : "") +
        (num ? '<div class="tl-frs" hidden></div>' : '<div class="tl-units"><button type="button" data-u="mm">mm</button><button type="button" data-u="cm">cm</button><button type="button" data-u="m">m</button><button type="button" class="c" data-c="C">C</button></div><div class="tl-frs"></div>') +
        '<div class="tl-keys">' + (num ? [["C", "C", "u"], ["%", "%", "u"], ["bk", "\u232b", "op"], ["div", "\u00f7", "op"], ["7"], ["8"], ["9"], ["*", "\u00d7", "op"], ["4"], ["5"], ["6"], ["-", "\u2212", "op"], ["1"], ["2"], ["3"], ["+", "+", "op"], ["0", "0", "z"], ["."], ["=", "=", "eq"]] : [["'", "ft \u2032", "u"], ['"', "in \u2033", "u"], ["/", "/", "u"], ["bk", "\u232b", "op"], ["7"], ["8"], ["9"], ["div", "\u00f7", "op"], ["4"], ["5"], ["6"], ["*", "\u00d7", "op"], ["1"], ["2"], ["3"], ["-", "\u2212", "op"], ["0"], ["."], ["=", "=", "eq"], ["+", "+", "op"]]).map(function (k) { return '<button type="button" data-c="' + e(k[0]) + '"' + (k[2] ? ' class="' + k[2] + '"' : "") + ">" + (k[1] || k[0]) + "</button>"; }).join("") + "</div>";
      all("[data-c]").forEach(function (b) { b.onclick = function () { feetKey(b.getAttribute("data-c")); }; });
      all("[data-u]").forEach(function (b) { b.onclick = function () { unitKey(b.getAttribute("data-u")); }; });
      drawFeetNow();
    }
    function drawFeetNow() {
      var tp = body.querySelector(".tl-tape"); if (!tp) return;
      var SG = { "*": "\u00d7 ", "/": "\u00f7 ", "-": "\u2212 ", "+": "+ ", "=": "= ", "": "" }, a = C.cur ? parseCur() : C.res || C.acc, num = view === "num", plain = num || (C.res ? C.resN : times());
      tp.innerHTML = C.tape.slice(host.touch ? -6 : -14).map(function (r) { return "<div>" + SG[r.op] + e(say(r.a, num || r.n && plain)) + "</div>"; }).join("") + (C.op && !C.cur ? "<div>" + SG[C.op] + "</div>" : "");
      body.querySelector(".tl-cur").textContent = (C.cur && C.op ? SG[C.op] : "") + (C.cur ? (num ? numS(C.cur) : C.cur.replace(/'/g, "\u2032 ").replace(/"/g, "\u2033 ").trim()) : a ? say(a, plain) : num ? "0" : '0"');
      var big = body.querySelector(".tl-cur"); big.style.setProperty("--n", Math.max(4, big.textContent.length));      // the longer the number, the smaller the letters
      var s = "";
      if (C.err) s = C.err;
      else if (a && isFinite(a.v)) {
        var mm = a.v * 25.4, U = { mm: [TL.n(mm, 1), TL.n(a.v * 645.16, 0), ""], cm: [TL.n(mm / 10, 2), TL.n(a.v * 6.4516, 1), ""], m: [TL.n(mm / 1000, 3), TL.n(a.v * 0.00064516, 3), TL.n(a.v * 0.000016387064, 3)] };
        if (a.d === 1 || (a.d === 0 && !plain)) s = (C.cur && a.d === 0 ? F(a.v) : TL.fmtIn(a.v)) + "  \u00b7  " + TL.n(a.v / 12, 3) + " ft" + (C.unit ? "  \u00b7  " + U[C.unit][0] + " " + C.unit : "");
        else if (a.d === 2) s = TL.n(a.v / 1296) + " sq yd" + (C.unit ? "  \u00b7  " + U[C.unit][1] + " " + C.unit + "\u00b2" : "");
        else if (a.d === 3) s = TL.n(a.v / 46656) + " " + X.cuyd + (C.unit === "m" ? "  \u00b7  " + U.m[2] + " m\u00b3" : "");
      }
      var numCells = function () { var c0 = body.querySelector(".tl-cells"), v = C.res && isFinite(C.res.v) ? C.res.v : null; if (!c0) return; c0.innerHTML = "<small>" + X.toCell + ":" + (v == null ? " \u2013" : "") + "</small>" + (v == null ? "" : '<button type="button">' + e(TL.n(v, 4)) + "</button>"); all("button", c0).forEach(function (b) { b.onclick = function () { put(v); }; }); };
      var sb = body.querySelector(".tl-sub"); sb.textContent = s; sb.classList.toggle("err", !!C.err); if (num) { if (host.put) numCells(); return; }
      all("[data-u]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-u") === C.unit); });
      var fr = body.querySelector(".tl-frs"), list = C.six ? ["1/16", "3/16", "5/16", "7/16", "9/16", "11/16", "13/16", "15/16"] : ["1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8"];
      fr.classList.toggle("six", !!C.six); fr.innerHTML = list.map(function (x) { return '<button type="button" data-c="' + x + '">' + x + "</button>"; }).join("") + '<button type="button" class="tog">' + (C.six ? "8ths" : "16ths") + "</button>";
      all("[data-c]", fr).forEach(function (b) { b.onclick = function () { feetKey(b.getAttribute("data-c")); }; }); fr.querySelector(".tog").onclick = function () { C.six = !C.six; drawFeetNow(); };
      var ce = body.querySelector(".tl-cells");
      if (ce) {
        var o = [], z = C.res || (C.cur ? a : null);
        if (z && isFinite(z.v)) { if (z.d === 0 && plain) o = [[TL.n(z.v, 4), z.v]]; else if (z.d < 2) o = [[TL.n(z.v / 12, 4) + " ft", Math.round(z.v / 12 * 1e4) / 1e4], [F(z.v), F(z.v)], [TL.n(z.v, 3) + " in", Math.round(z.v * 1e4) / 1e4]]; else if (z.d === 2) o = [[TL.n(z.v / 144) + " sq ft", TL.r2(z.v / 144)]]; else o = [[TL.n(z.v / 46656) + " cu yd", TL.r2(z.v / 46656)], [TL.n(z.v / 1728) + " cu ft", TL.r2(z.v / 1728)]]; }
        ce.innerHTML = o.length ? "<small>" + X.toCell + ":</small>" + o.map(function (x, i) { return '<button type="button" data-i="' + i + '">' + e(x[0]) + "</button>"; }).join("") : "<small>" + X.toCell + ": \u2013</small>";
        all("button", ce).forEach(function (b) { b.onclick = function () { put(o[+b.getAttribute("data-i")][1]); }; });
      }
    }
    // a real keyboard (the sheet window)
    // An open calculator hears the number keys wherever he clicked last. Never a number he types into a box of the page, and nothing at all once this calculator is gone
    var mine = !host.side || !!host.mine;
    function onDown(x) { if (!root.isConnected) return off(); mine = !host.side || root.contains(x.target); }
    function off() { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown, true); }
    function typing(on) { return !!on && (on.isContentEditable || /^(TEXTAREA|IFRAME|OBJECT|EMBED)$/.test(on.tagName) || on.tagName === "INPUT" && !/^(button|checkbox|radio|file|submit|reset|image|range|color)$/.test(on.type)); }
    function onKey(x) {
      if (!root.isConnected) return off();
      if (x.defaultPrevented || !isF(view) || x.metaKey || x.ctrlKey || x.altKey || !wrap.hidden) return;
      var on = x.target, free = !on || on === document.body || on === document.documentElement || on === document, inn = free ? mine : root.contains(on); if (typing(on)) return;
      if (!inn && !/^[\d.,+*\/=%xX-]$/.test(x.key)) return;      // he was somewhere else on the page: Enter, Space, Esc and Delete stay there
      var k = x.key, m = { Enter: "=", "=": "=", Backspace: "bk", Escape: "C", Delete: "C", x: "*", X: "*", "*": "*", "+": "+", "-": "-", ",": ".", " ": '"', "\u2032": "'", "\u2033": '"' };
      if (!inn) { mine = true; root.tabIndex = -1; root.focus({ preventScroll: true }); }      // from here on every key is for the calculator, also Enter
      if (view === "num") { if (/['" ,\u2032\u2033]/.test(k)) return; if (k === "/") k = "div"; else k = m[k] || k; if (k === "%") { x.preventDefault(); return feetKey(k); } }
      else if (k === "/" && !/\d$/.test(C.cur)) k = "div"; else k = m[k] || k;                                         // 1/2 while typing, divide after a number is done
      if (/^(\d|\.|'|"|\/|\*|\+|-|=|bk|C|div)$/.test(k)) { x.preventDefault(); feetKey(k); }
    }
    if (!host.touch) { document.addEventListener("keydown", onKey); document.addEventListener("pointerdown", onDown, true); }

    // ---------- the house: numbers from the plans and what he measured ----------
    function overlay() {                                      // measurements still on this phone count too
      if (!D || !D.items) return; var by = {}; D.items.forEach(function (x) { by[x.i] = x; });
      Q.forEach(function (q) { if (q.p !== D.project) return; q.items.forEach(function (m) { var it = by[m.i]; if (it && !m.ok) setOn(it, m); }); });
    }
    function setOn(it, m) {
      it.o = it.o || {};
      if (m.undo) { if (it.o[m.k] != null) { it.f[m.k] = it.o[m.k]; delete it.o[m.k]; } return; }
      if (it.o[m.k] == null) it.o[m.k] = it.f[m.k] != null ? it.f[m.k] : "?"; it.f[m.k] = m.v;
    }
    function refresh(project, quiet) {
      if (!host.load || loading) return Promise.resolve();
      loading = true; fail = ""; if (!quiet) draw();
      return host.load(project || (D && D.project) || "").then(function (r) {
        loading = false; D = { projects: r.projects || [], project: r.project || "", items: r.items || [], co: r.co, jobs: r.jobs, prices: r.prices || {}, sf: +r.sf || 0, at: Date.now() }; overlay(); host.set("tl_house", JSON.stringify(D)); loadFix(true);
        if (!quiet || (view === "house" || X.lines[view]) && !body.querySelector("input:focus") && !cur) draw(); else { top(); if (X.lines[view]) result(); }
      }, function (x) { loading = false; fail = x && x.code === "bad_action" ? X.hs.old : D && D.items ? "" : X.hs.offline; if (!quiet) draw(); });
    }
    function saveQ() { host.set("tl_q", JSON.stringify(Q)); }
    var sending = false;
    function flush() {
      if (sending || !Q.length || !host.measure) return Promise.resolve();
      sending = true; var q = Q[0];
      return (q.fix && host.fix ? host.fix : host.measure)(q.p, q.items).then(function () { sending = false; Q.shift(); saveQ(); redrawWait(); return flush(); }, function (x) {
        sending = false; if (x && x.code && x.code !== "server" && x.code !== "bad_action" && x.code !== "bad_key") { Q.shift(); saveQ(); redrawWait(); return flush(); }      // the sheet says no: that line is gone, don't block the rest
        redrawWait(); throw x || {};
      });
    }
    function waiting() { return '<div class="tl-wait"><span>' + e(X.hs.waiting(Q.length)) + '</span><button type="button" class="tl-b" data-send="1">' + X.hs.sendNow + "</button></div>"; }
    function wireWaiting() { all("[data-send]").forEach(function (b) { b.onclick = function () { b.disabled = true; flush().then(function () { host.toast(X.hs.saved); }, function () { host.toast(X.hs.failed); }).then(redrawWait); }; }); }
    function redrawWait() { var w = body.querySelector(".tl-wait"); if (!w) return; if (!Q.length) w.remove(); else { w.outerHTML = waiting(); wireWaiting(); } }
    function pickHouse() {
      closePad();
      function list() { return '<h3>' + X.hs.pick + '</h3><div class="tl-tip" style="margin:-4px 2px 10px">' + X.hs.how + "</div>" + (D && D.projects.length ? D.projects.map(function (p) { return '<button type="button" class="tl-li' + (p === D.project ? " on" : "") + '" data-pr="' + e(p) + '"><b>' + e(p) + "</b></button>"; }).join("") : '<div class="tl-empty">' + (loading ? X.hs.loading : fail || X.hs.none) + "</div>") + '<div class="tl-acts"><button type="button" class="tl-b" data-re="1">' + X.hs.refresh + '</button><button type="button" class="tl-b" data-no="1">' + X.close + "</button></div>"; }
      function wire() {
        all("[data-pr]", sheet).forEach(function (b) { b.onclick = function () { shut(); var p = b.getAttribute("data-pr"); if (p !== D.project) { D.project = p; D.items = null; H.open = ""; } refresh(p); }; });
        sheet.querySelector("[data-no]").onclick = shut; sheet.querySelector("[data-re]").onclick = function () { sheet.querySelector("[data-re]").textContent = X.hs.loading; refresh().then(function () { if (!wrap.hidden) { sheet.innerHTML = list(); wire(); } }); };
      }
      wrap.hidden = false; sheet.innerHTML = list(); wire();
      if (!D || !D.projects.length) refresh("", true).then(function () { if (!wrap.hidden) { sheet.innerHTML = list(); wire(); } });
    }
    function planSheet(kind) {
      var st = V(view), a = planList(kind, D.items, st);
      sheet.innerHTML = "<h3>" + e(D.project.split(",")[0]) + '</h3><input type="search" class="tl-find" placeholder="' + X.hs.find + '"><div class="tl-list"></div><div class="tl-acts"><button type="button" class="tl-b" data-no="1">' + X.close + "</button></div>";
      wrap.hidden = false; sheet.querySelector("[data-no]").onclick = shut;
      function list(q) {
        var el = sheet.querySelector(".tl-list"); q = q.toLowerCase();
        el.innerHTML = a.map(function (x, i) { return q && (x.name + " " + x.sub).toLowerCase().indexOf(q) < 0 ? "" : '<button type="button" class="tl-li' + (x.all ? " all" : "") + '" data-i="' + i + '"><b>' + e(x.name) + "</b><span>" + e(x.sub) + "</span></button>"; }).join("") || '<div class="tl-empty">' + X.nothing + "</div>";
        all("[data-i]", el).forEach(function (b) { b.onclick = function () { var x = a[+b.getAttribute("data-i")]; shut(); if (x.fill) Object.assign(st, x.fill); else { st.p = (st.p || []).filter(function (p) { return p.list || DEF[view].shapes[p.shape].some(function (f) { return f.t !== "opt" && p[f.k]; }); }).concat(JSON.parse(JSON.stringify(x.pieces))); } keep(); drawTool(); body.scrollTop = 0; }; });
      }
      sheet.querySelector(".tl-find").oninput = function () { list(this.value); }; list("");
    }
    var USES = { ROOM: ["board", "paint", "area", "trim", "square"], WALL: ["studs"], FOUND: ["concrete"], SLAB: ["concrete"], STAIR: ["stairs"] }, KP = { square: "rooms1", board: "rooms", paint: "rooms", trim: "rooms", area: "areas", studs: "walls", concrete: "concrete", stairs: "stairs" };
    // ---------- missing numbers: what the plans don't say, or what was only read or guessed. The same list as in the estimate ----------
    var FXK = {};                                                   // what he typed and did not save yet, by card
    function fxKeep() { host.set("tl_fix", JSON.stringify(FX)); }
    function fxHere() { return !!(host.fixes && FX && D && FX.p === D.project); }
    function fxN() { var o = { m: 0, r: 0 }; if (fxHere()) FX.list.forEach(function (x) { if (!x.done) o[x.st]++; }); return o; }
    function loadFix(quiet) {
      if (!host.fixes || !D || !D.project || fxBusy) return Promise.resolve(); fxBusy = true; fxFail = ""; var p = D.project;
      return host.fixes(p).then(function (r) {
        fxBusy = false; if (!D || D.project !== p) return loadFix(quiet); FX = { p: r.project || p, at: Date.now(), list: r.list || [] };
        var wait = {}; Q.forEach(function (q) { if (q.p === FX.p) q.items.forEach(function (m) { wait[m.i + "." + m.k] = m; }); });      // still on this phone: that line is done
        FX.list.forEach(function (x) { var m = wait[x.i + "." + x.k]; if (m && !m.undo) x.done = m.ok ? "ok" : String(m.v); }); fxKeep();
        if (view === "" || view === "house" && !H.open && !cur && !Object.keys(FXK).length) { var y = body.scrollTop; draw(); body.scrollTop = y; }
      }, function (x) { fxBusy = false; fxFail = x && x.code === "bad_action" ? X.fx.old : X.fx.offline; if (view === "house" && H.fix && !fxHere()) draw(); });
    }
    function fxKind(x) { var v = x.v || ""; return x.k === "size" ? "size" : /["']\s*,/.test(v) ? "list" : /^(count|risers|vents)$/.test(x.k) ? "n" : /area|^sf_plan$/.test(x.k) ? "sf" : x.k === "qty" ? "q" : /_lf$|^perim$/.test(x.k) || / lf$/.test(v) ? "lf" : "len"; }
    function fxSay(x) {                                             // the number as it stands
      var k = fxKind(x); if (x.v) return x.v.replace(/ sf$/, " sq ft").replace(/ lf$/, " ft").replace(/ cy$/, " cu yd").replace(/(\d')-(\d)/g, "$1 $2");
      if (x.a === 0 || x.a == null) return X.fx.zero; return X.fx.use(k === "size" ? String(x.a) : k === "n" ? TL.n(x.a, 0) : k === "sf" ? TL.n(x.a, 1) + " sq ft" : k === "lf" ? TL.n(x.a, 1) + " ft" : TL.fmt(x.a * 12));
    }
    function fxLv(x) { return !x.m ? "-" : /^(FOUND|SLAB)$/.test(x.t) ? "found" : x.lv || "out"; }
    function fxLvN(l) { return l === "-" ? X.fx.noTape : l === "out" ? X.fx.out : l === "found" ? X.fx.found : lv(l); }
    function fxName(x) { var it = D && D.items && D.items.filter(function (q) { return q.i === x.i; })[0]; return it ? houseItem(it).name : low(x.n.replace(/\s*\(not labeled\)/i, "")); }
    function drawFix() {
      var X1 = X.fx, n = fxN(), h = "";
      if (!fxHere()) {
        body.innerHTML = '<div class="tl-empty">' + e(fxBusy || loading ? X.hs.loading : fxFail || X.hs.loading) + '</div><div class="tl-acts">' + (fxBusy || loading ? "" : '<button type="button" class="tl-b" data-re="1">' + X.hs.tryAgain + "</button>") + "</div>"; all("[data-re]").forEach(function (b) { b.onclick = function () { loadFix(); drawFix(); }; });
        if (!fxBusy && !loading && !fxFail) loadFix(); return;
      }
      var cards = {}, order = []; FX.list.forEach(function (x) { var c = cards[x.i]; if (!c) { c = cards[x.i] = { i: x.i, x: [], lv: fxLv(x), n: fxName(x), m: 0 }; order.push(c); } c.x.push(x); if (x.st === "m") c.m = 1; });
      var LV = ["L0", "L1", "L2", "L3", "out", "found", "-"].filter(function (l) { return order.some(function (c) { return c.lv === l; }); }), left = function (l) { return order.reduce(function (s, c) { return s + (c.lv === l ? c.x.filter(function (x) { return !x.done; }).length : 0); }, 0); };
      if (LV.indexOf(H.fl) < 0) H.fl = LV.filter(function (l) { return left(l); })[0] || LV[0] || "";
      h += '<div class="tl-redh">' + (n.m + n.r ? "<b>" + e(X1.left(n.m, n.r)) + "</b><span>" + e(X1.hint) + "</span>" : "<b>" + e(X1.all) + "</b>") + "</div>" + (Q.length ? waiting() : "");
      h += '<div class="tl-chips sm">' + LV.map(function (l) { var c = left(l); return '<button type="button" data-fl="' + l + '"' + (l === H.fl ? ' class="on"' : "") + ">" + e(fxLvN(l)) + (c ? ' <i class="tl-bad">' + c + "</i>" : " \u2713") + "</button>"; }).join("") + "</div>" + (H.fl === "-" ? '<div class="tl-tip">' + e(X1.noTapeH) + "</div>" : "");
      order = order.filter(function (c) { return c.lv === H.fl; }).sort(function (a, b) { return b.m - a.m || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0); });
      body.innerHTML = h + '<div class="tl-fxl">' + order.map(fxCard).join("") + "</div>"; order.forEach(fxWire); wireWaiting();
      all("[data-fl]").forEach(function (b) { b.onclick = function () { H.fl = b.getAttribute("data-fl"); FXK = {}; closePad(); drawFix(); body.scrollTop = 0; }; });
    }
    function fxRoom(c) { var it = D.items && D.items.filter(function (q) { return q.i === c.i && q.t === "ROOM"; })[0]; return it && c.x.some(function (x) { return !x.done && (x.k === "area" || x.k === "perim"); }) ? it : null; }
    function fxCard(c) {
      var X1 = X.fx, open = c.x.filter(function (x) { return !x.done; }), done = c.x.filter(function (x) { return x.done; }), it = fxRoom(c), why = [], one = !it && open.filter(function (x) { return !/size|list/.test(fxKind(x)); }).length === 1, sv = '<button type="button" class="tl-b go" data-save="1">' + X.hs.save + "</button>", h = '<div class="tl-card fx' + (open.length ? "" : " ok") + '" data-c="' + e(c.i) + '"><div class="tl-ph"><b>' + e(c.n) + "</b><span>" + (open.length ? (c.x[0].s ? X1.sheet + e(c.x[0].s) : "") : "\u2713") + "</span></div>";
      open.forEach(function (x) { if (x.w && why.indexOf(x.w) < 0) why.push(x.w); }); if (why.length) h += '<div class="tl-tip">' + e(X1.why + why.join("; ").replace(/\bsf\b/g, "sq ft").replace(/\blf\b/g, "ft")) + "</div>";
      function inp(k, ph, name) { return '<input type="text" autocomplete="off" data-k="' + k + '" data-c="' + e(c.i) + '" value="' + e((FXK[c.i] || {})[k] || "") + '" placeholder="' + e(ph) + '" aria-label="' + e(c.n + ", " + name) + '"' + (host.touch ? ' readonly inputmode="none"' : "") + ">"; }
      open.forEach(function (x) {
        var k = fxKind(x), nm = X1.k[x.t + "." + x.k] || X1.k[x.k] || low(x.k.replace(/_/g, " "));
        h += '<div class="tl-fx1"><label>' + e(nm) + "</label><b>" + e(fxSay(x)) + "</b>" + (x.v ? '<button type="button" class="tl-ok" data-ok="' + x.k + '">\u2713 ' + X1.right + "</button>" : "") + "</div>";
        if (it && (x.k === "area" || x.k === "perim")) return;
        if (k === "size") h += '<div class="tl-chips sm">' + ["2x6", "2x8", "2x10", "2x12"].map(function (s) { return '<button type="button" data-sz="' + s + '" data-k1="' + x.k + '">' + s + "</button>"; }).join("") + "</div>";
        else if (k === "list") h += '<div class="tl-tip">' + e(X1.list) + "</div>";
        else h += '<div class="tl-fx2">' + inp(x.k, k === "sf" ? "sq ft" : k === "n" ? X1.n : k === "q" ? (x.v.match(/[a-z]+$/) || [""])[0].replace("sf", "sq ft").replace("cy", "cu yd").replace("lf", "ft") : "0' 0\"", nm) + (one ? sv : "") + "</div>";
      });
      if (it) { var d = dims(it.f.dims) || [null, null]; h += '<div class="tl-fx3"><div><label>' + X1.l + "</label>" + inp("l", d[0] != null ? TL.fmt(d[0]) : "0' 0\"", X1.l) + "</div><div><label>" + X1.w + "</label>" + inp("w2", d[1] != null ? TL.fmt(d[1]) : "0' 0\"", X1.w) + "</div><div><label>" + X1.sf + "</label>" + inp("area", "sq ft", X1.sf) + '</div></div><div class="tl-tip">' + e(X1.roomH) + "</div>"; }
      done.forEach(function (x) { h += '<div class="tl-fx1"><label>' + e(X1.k[x.t + "." + x.k] || X1.k[x.k] || low(x.k.replace(/_/g, " "))) + "</label><b>" + e(fxSay({ k: x.k, v: x.done === "ok" ? x.v : x.done, t: x.t })) + '</b><button type="button" class="tl-un" data-un="' + x.k + '">' + X1.undo + "</button></div>"; });
      if (!one && open.some(function (x) { return !/size|list/.test(fxKind(x)); })) h += '<div class="tl-acts">' + sv + "</div>";
      return h + "</div>";
    }
    function fxWire(c) {
      var el = body.querySelector('[data-c="' + c.i + '"].tl-card'); if (!el) return; var it = fxRoom(c), byK = {}; c.x.forEach(function (x) { byK[x.k] = x; });
      function again() { var t = document.createElement("div"); c.lv = c.lv; t.innerHTML = fxCard(c); el.replaceWith(t.firstChild); fxWire(c); fxTop(); }
      function put(items, marks) {                                 // on this phone first, then to the sheet
        if (!items.length) return; marks(); fxKeep(); if (D.items) { var di = D.items.filter(function (q) { return q.i === c.i; })[0]; if (di) items.forEach(function (m) { if (!m.ok) setOn(di, m); }); host.set("tl_house", JSON.stringify(D)); }
        Q.push({ p: FX.p, items: items, fix: 1 }); saveQ(); delete FXK[c.i]; closePad(); again(); flush().then(function () { redrawWait(); }, function () { host.toast(X.hs.queued); if (!body.querySelector(".tl-wait")) fxTop(); });
      }
      all("input[data-k]", el).forEach(function (i) {
        var k = i.getAttribute("data-k"), x = byK[k], kd = k === "l" || k === "w2" ? "len" : k === "area" && it ? "sf" : fxKind(x), f = /^(sf|n|q)$/.test(kd) ? { t: "num" } : { t: "len", u: x && (/^(thick|drop|w|h)$/.test(k) || k === "width" && x.t !== "STAIR") ? "in" : "ft" };
        i._f = f; i.oninput = function () { i.classList.toggle("bad", !!i.value && (f.t === "num" ? TL.num(i.value) : TL.len(i.value, f.u)) == null); (FXK[c.i] = FXK[c.i] || {})[k] = i.value; if (!i.value) { delete FXK[c.i][k]; if (!Object.keys(FXK[c.i]).length) delete FXK[c.i]; } };
        i.onfocus = function () { if (host.touch) openPad(i, f); }; i.onblur = function () { if (f.t === "len" && i.value && !i.classList.contains("bad")) { i.value = TL.fmt(TL.len(i.value, f.u)); i.oninput(); } };
        i.onkeydown = function (q) { if (q.key === "Enter") { q.preventDefault(); nextOf(i); } };
      });
      all("[data-ok]", el).forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-ok"); put([{ i: c.i, k: k, ok: 1 }], function () { byK[k].done = "ok"; }); }; });
      all("[data-sz]", el).forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-k1"), v = b.getAttribute("data-sz"); put([{ i: c.i, k: k, v: v }], function () { byK[k].done = v; }); }; });
      all("[data-un]", el).forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-un"), ks = byK[k].set || [k]; put(ks.map(function (q) { return { i: c.i, k: q, undo: 1 }; }), function () { c.x.forEach(function (x) { if (ks.indexOf(x.k) >= 0) { delete x.done; delete x.set; } }); }); }; });
      var sv = el.querySelector("[data-save]"); if (sv) sv.onclick = function () {
        var v = {}, out = [], bad = false, marks = {};
        all("input[data-k]", el).forEach(function (i) { var s = i.value.trim(), k = i.getAttribute("data-k"); if (!s) return; var q = i._f.t === "num" ? TL.num(s) : TL.len(s, i._f.u); if (!(q > 0)) { bad = true; i.classList.add("bad"); return; } v[k] = q; });
        if (bad) return host.toast(X.bad); if (!Object.keys(v).length) return host.toast(X.fx.empty);
        if (it && (v.l != null || v.w2 != null)) {
          var d = dims(it.f.dims) || [null, null]; if ((v.l == null && d[0] == null) || (v.w2 == null && d[1] == null)) return host.toast(X.fx.both);
          var r = saveItems(it, { l: v.l, w2: v.w2 }), ks = r.map(function (m) { return m.k; }); if (v.area != null) { r = r.map(function (m) { return m.k === "area" ? { i: m.i, k: m.k, v: TL.n(v.area, 1) + " sf" } : m; }); } out = out.concat(r); c.x.forEach(function (x) { if (ks.indexOf(x.k) >= 0) marks[x.k] = { v: r.filter(function (m) { return m.k === x.k; })[0].v, set: ks }; });
        } else if (it && v.area != null) { out.push({ i: c.i, k: "area", v: TL.n(v.area, 1) + " sf" }); if (byK.area) marks.area = { v: TL.n(v.area, 1) + " sf" }; }
        c.x.forEach(function (x) { if (x.done || marks[x.k] || v[x.k] == null || it && x.k === "area") return; var k = fxKind(x), u = k === "q" ? ((x.v || "").match(/ (sf|lf|cy|ea)$/) || [""])[0] : "", s = k === "sf" ? TL.n(v[x.k], 1) + " sf" : k === "lf" ? TL.n(v[x.k] / 12, 1) + " lf" : k === "n" ? String(Math.round(v[x.k])) : k === "q" ? TL.n(v[x.k], 1) + u : pf(v[x.k]); out.push({ i: c.i, k: x.k, v: s }); marks[x.k] = { v: s }; });
        put(out, function () { c.x.forEach(function (x) { if (marks[x.k]) { x.done = marks[x.k].v; if (marks[x.k].set) x.set = marks[x.k].set; } }); });
      };
    }
    // the numbers on top change, the list stays where it is
    function fxTop() {
      var n = fxN(), t = body.querySelector(".tl-redh"), old = body.scrollTop, X1 = X.fx; if (!t) return; t.innerHTML = n.m + n.r ? "<b>" + e(X1.left(n.m, n.r)) + "</b><span>" + e(X1.hint) + "</span>" : "<b>" + e(X1.all) + "</b>";
      all("[data-fl]").forEach(function (b) { var l = b.getAttribute("data-fl"), c = FX.list.filter(function (x) { return fxLv(x) === l && !x.done; }).length; b.innerHTML = e(fxLvN(l)) + (c ? ' <i class="tl-bad">' + c + "</i>" : " \u2713"); });
      var w = body.querySelector(".tl-wait"); if (Q.length && !w) { t.insertAdjacentHTML("afterend", waiting()); wireWaiting(); } else redrawWait(); body.scrollTop = old;
    }
    function fxBtn() { var n = fxN(); if (!host.fixes || !fxHere() || !(n.m + n.r)) return ""; return '<button type="button" class="tl-redc" data-fix="1"><span><b>' + e(X.fx.h) + "</b><small>" + e(X.fx.sub(n.m, n.r)) + '</small></span><i class="tl-bad">' + (n.m || n.r) + "</i></button>"; }

    function drawHouse() {
      body.className = "tl-body house"; var h = ""; if (H.fix) return drawFix();
      if (!D || !D.items) {
        body.innerHTML = '<div class="tl-empty">' + e(loading ? X.hs.loading : fail || (D && D.projects && !D.projects.length ? X.hs.none : X.hs.loading)) + '</div><div class="tl-acts">' + (loading ? "" : '<button type="button" class="tl-b" data-re="1">' + X.hs.tryAgain + "</button>") + "</div>" + (Q.length ? waiting() : "");
        all("[data-re]").forEach(function (b) { b.onclick = function () { refresh(); }; }); wireWaiting();
        if (!loading && !fail) refresh();
        return;
      }
      if (H.open) { var one = D.items.filter(function (x) { return x.i === H.open; })[0]; if (one) return drawItem(one); H.open = ""; }
      var its = D.items.filter(function (x) { return x.t === H.kind; }), lvs = [];
      its = its.map(function (x) { var i = houseItem(x); i.x = x; if (i.lv && lvs.indexOf(i.lv) < 0) lvs.push(i.lv); return i; }); lvs.sort(); if (H.lv && lvs.indexOf(H.lv) < 0) H.lv = "";
      h += fxBtn() + '<div class="tl-chips scroll">' + KINDS.filter(function (k) { return D.items.some(function (x) { return x.t === k; }); }).map(function (k) { return '<button type="button" data-kind="' + k + '"' + (k === H.kind ? ' class="on"' : "") + ">" + e(X.hs.kinds[k]) + "</button>"; }).join("") + "</div>";
      if (lvs.length > 1) h += '<div class="tl-chips sm">' + lvs.map(function (l) { return '<button type="button" data-lv="' + l + '"' + (l === H.lv ? ' class="on"' : "") + ">" + e(lv(l)) + "</button>"; }).join("") + "</div>";
      h += (Q.length ? waiting() : "") + '<input type="search" class="tl-find" placeholder="' + X.hs.find + '" value="' + e(H.find) + '"><div class="tl-tip">' + (H.kind === "ROOF" ? "" : X.hs.hint) + '</div><div class="tl-list"></div>';
      body.innerHTML = h;
      function list() {
        var q = H.find.toLowerCase(), el = body.querySelector(".tl-list");
        el.innerHTML = its.filter(function (i) { return (!H.lv || i.lv === H.lv) && (!q || (i.name + " " + lv(i.lv)).toLowerCase().indexOf(q) >= 0); }).map(function (i) { return '<button type="button" class="tl-li" data-id="' + e(i.x.i) + '"><b>' + e(i.name) + (i.meas ? ' <i class="tl-m">' + X.hs.meas.toLowerCase() + "</i>" : "") + "</b><span>" + e(i.sub) + "</span></button>"; }).join("") || '<div class="tl-empty">' + X.nothing + "</div>";
        all("[data-id]", el).forEach(function (b) { b.onclick = function () { if (H.kind === "ROOF") return; H.y = body.scrollTop; H.open = b.getAttribute("data-id"); draw(); body.scrollTop = 0; }; });
      }
      list(); wireWaiting(); if (H.y) { body.scrollTop = H.y; H.y = 0; }
      all("[data-fix]").forEach(function (b) { b.onclick = function () { H.fix = 1; H.y = 0; draw(); body.scrollTop = 0; }; });
      all("[data-kind]").forEach(function (b) { b.onclick = function () { H.kind = b.getAttribute("data-kind"); H.y = 0; drawHouse(); }; });
      all("[data-lv]").forEach(function (b) { b.onclick = function () { var l = b.getAttribute("data-lv"); H.lv = H.lv === l ? "" : l; drawHouse(); }; });
      body.querySelector(".tl-find").oninput = function () { H.find = this.value; list(); };
    }
    function drawItem(it) {
      var i = houseItem(it), fs = fields(it), h = '<div class="tl-card"><div class="tl-ph"><b>' + e(i.name) + "</b><span>" + e(lv(i.lv)) + '</span></div><div class="tl-m3"><small></small><small>' + X.hs.plan + "</small><small>" + X.hs.meas + "</small>";
      function off(k) { var a = val(it, k, true), b = val(it, k); return b != null && (a == null || Math.abs(a - b) > 0.03); }
      fs.forEach(function (k) {
        var m = wasMeasured(it, k), p = val(it, k, true), v = val(it, k);
        if (m && (k === "l" || k === "w2") && !off(k) && off(k === "l" ? "w2" : "l")) m = false;      // only the other side was measured
        h += "<label>" + e(X.hs.f[k]) + "</label><b>" + e(say2(k, p)) + '</b><input type="text" autocomplete="off" data-k="' + k + '" value="' + (m && v != null ? e(NUMF[k] ? v : TL.fmt(v)) : "") + '" placeholder="' + (NUMF[k] ? "" : "0' 0\"") + '" aria-label="' + e(X.hs.f[k] + ", " + X.hs.meas) + '"' + (host.touch ? ' readonly inputmode="none"' : "") + ">";
      });
      h += '</div><div class="tl-acts"><button type="button" class="tl-b go" data-save="1">' + X.hs.save + "</button>" + (i.meas ? '<button type="button" class="tl-b" data-undo="1">' + X.hs.undo + "</button>" : "") + "</div></div>";
      var uses = (USES[it.t] || []).map(function (t) { return { t: t, p: planList(KP[t], [it].concat(D.items.filter(function (x) { return x.t === "OPEN" || x.t === "LEVEL"; })), {})[0] }; }).filter(function (u) { return u.p; });
      if (uses.length) h += '<h3>' + X.hs.use + '</h3><div class="tl-acts">' + uses.map(function (u, n) { return '<button type="button" class="tl-b" data-use="' + n + '">' + icon(u.t) + e(X.name[u.t]) + "</button>"; }).join("") + "</div>";
      body.innerHTML = h;
      all("input[data-k]").forEach(function (el) {
        var k = el.getAttribute("data-k"), f = NUMF[k] ? { t: "num" } : { t: "len", u: /thick|riser_ht|tread|drop/.test(k) || (it.t === "OPEN") ? "in" : "ft" };
        el._f = f; el.oninput = function () { el.classList.toggle("bad", !!el.value && (f.t === "num" ? TL.num(el.value) : TL.len(el.value, f.u)) == null); };
        el.onfocus = function () { if (host.touch) openPad(el, f); }; el.onblur = function () { if (f.t === "len" && el.value && !el.classList.contains("bad")) el.value = TL.fmt(TL.len(el.value, f.u)); };
        el.onkeydown = function (x) { if (x.key === "Enter") { x.preventDefault(); nextOf(el); } };
      });
      function store(items) {
        if (!items.length) return;
        items.forEach(function (m) { setOn(it, m); }); host.set("tl_house", JSON.stringify(D)); Q.push({ p: D.project, items: items }); saveQ(); closePad();
        H.open = ""; draw(); flush().then(function () { host.toast(X.hs.saved); }, function () { host.toast(X.hs.queued); redrawWait(); });
      }
      body.querySelector("[data-save]").onclick = function () {
        var v = {}, bad = false, back = [];
        all("input[data-k]").forEach(function (el) { var k = el.getAttribute("data-k"), s = el.value.trim(), n = s ? (el._f.t === "num" ? TL.num(s) : TL.len(s, el._f.u)) : null; if (s && !(n > 0)) { bad = true; el.classList.add("bad"); return; } if (n == null) { if (wasMeasured(it, k)) back = back.concat(undoItems(it, k)); return; } var was = val(it, k); if (was == null || Math.abs(was - n) > 0.03 || !wasMeasured(it, k)) v[k] = n; });
        if (bad) return host.toast(X.bad);
        var a = saveItems(it, v), ks = a.map(function (x) { return x.k; }); store(back.filter(function (b) { return ks.indexOf(b.k) < 0; }).concat(a));
      };
      all("[data-undo]").forEach(function (b) { b.onclick = function () { var a = [], seen = {}; fs.forEach(function (k) { undoItems(it, k).forEach(function (x) { if (!seen[x.k]) { seen[x.k] = 1; a.push(x); } }); }); store(a); }; });
      all("[data-use]").forEach(function (b) { b.onclick = function () { var u = uses[+b.getAttribute("data-use")], st = V(u.t); if (u.p.fill) Object.assign(st, u.p.fill); else st.p = JSON.parse(JSON.stringify(u.p.pieces)); go(u.t); }; });
    }


    var startAt = host.start != null ? host.start : S.last || "";
    view = startAt && (DEF[startAt] || startAt === "feet" || (startAt === "num" && !host.touch) || (startAt === "house" && host.load)) ? startAt : "";
    say0(); draw();
    // the house he picked on the main screen
    function house(p) { var q = D && D.projects && D.projects.filter(function (x) { return x === p || x.split(",")[0].toLowerCase() === String(p || "").split(",")[0].trim().toLowerCase(); })[0]; if (q && q !== D.project) { D.project = q; D.items = null; D.prices = null; D.sf = 0; H.open = ""; H.fix = 0; refresh(q, true); top(); } }
    return { key: function (k) { mine = false; onKey({ key: k, target: null, preventDefault: function () {} }); }, draw: draw, go: go, house: house, refresh: refresh, flush: flush, state: function () { return { view: view, D: D, Q: Q, C: C }; } };
  }
  return { mount: mount, DEF: DEF, X: X, planList: planList, houseItem: houseItem, saveItems: saveItems };
})();

/* bb758779 */
