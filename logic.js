/**
 * החישובים של "צעד יומי": תאריכים, לוח עברי, מתי כל משימה מתוכננת, רצפים וסיכומים.
 * קובץ אחד לשני הצדדים: האפליקציה טוענת אותו, והשרת מקבל העתק זהה (server/Logic.js).
 *
 * תאריך הוא תמיד מחרוזת 'YYYY-MM-DD'.
 * משימה: { id, title, rules: [{ from, f, days, holy, mt }], ... }
 *   f: daily (כל יום) / days (ימים מסוימים) / weekly (פעם בשבוע) / monthly (פעם בחודש) / off (מושהית)
 *   holy: גם בשבת ובחג. mt: heb / greg (סוג החודש של "פעם בחודש").
 *   כל שינוי בתדירות מוסיף כלל חדש עם תאריך התחלה, ולכן העבר לא משתנה.
 * סימונים של משימה: { 'YYYY-MM-DD': 1 }
 */
var LG = (function () {
  'use strict';

  // ---------------------------------------------------------------- תאריכים
  function parts(s) { var p = s.split('-'); return [+p[0], +p[1], +p[2]]; }
  function isYmd(s) { return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && fromRd(rd(s)) === s; }
  function rd(s) { var p = parts(s); return 719163 + Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 864e5); }
  function fromRd(n) { return new Date((n - 719163) * 864e5).toISOString().slice(0, 10); }
  function addDays(s, n) { return fromRd(rd(s) + n); }
  function dayDiff(a, b) { return rd(b) - rd(a); }
  function dow(s) { return ((rd(s) % 7) + 7) % 7; } // 0 = ראשון

  // ---------------------------------------------------------------- לוח עברי
  var EPOCH = -1373427, YCACHE = {}, HCACHE = {};
  function elapsed(y) {
    var months = Math.floor((235 * y - 234) / 19);
    var prt = 12084 + 13753 * months;
    var day = months * 29 + Math.floor(prt / 25920);
    if ((3 * (day + 1)) % 7 < 3) day++;
    return day;
  }
  function delay(y) {
    var a = elapsed(y - 1), b = elapsed(y), c = elapsed(y + 1);
    return c - b === 356 ? 2 : b - a === 382 ? 1 : 0;
  }
  function newYear(y) { return EPOCH + elapsed(y) + delay(y); }
  function leap(y) { return ((7 * y + 1) % 19) < 7; }
  function hebMonths(y) {
    if (YCACHE[y]) return YCACHE[y];
    var days = newYear(y + 1) - newYear(y);
    var m = [['tishrei', 30], ['cheshvan', days % 10 === 5 ? 30 : 29], ['kislev', days % 10 === 3 ? 29 : 30], ['tevet', 29], ['shevat', 30]];
    if (leap(y)) m.push(['adar1', 30]);
    m.push(['adar', 29], ['nisan', 30], ['iyar', 29], ['sivan', 30], ['tamuz', 29], ['av', 30], ['elul', 29]);
    YCACHE[y] = m;
    return m;
  }
  /** תאריך לועזי → { y, m: קוד חודש, d, len: ימים בחודש, leap } */
  function toHeb(s) {
    if (HCACHE[s]) return HCACHE[s];
    var n = rd(s), y = Math.floor((n - EPOCH) / 365.2468) + 1;
    while (newYear(y + 1) <= n) y++;
    while (newYear(y) > n) y--;
    var day = n - newYear(y), ms = hebMonths(y);
    for (var i = 0; i < ms.length; i++) {
      if (day < ms[i][1]) return (HCACHE[s] = { y: y, m: ms[i][0], d: day + 1, len: ms[i][1], leap: leap(y) });
      day -= ms[i][1];
    }
    return null;
  }
  var YOM_TOV = { tishrei: [1, 2, 10, 15, 22], nisan: [15, 21], sivan: [6] }; // חגים בארץ ישראל
  function isYomTov(s) { var x = toHeb(s), l = YOM_TOV[x.m]; return !!l && l.indexOf(x.d) >= 0; }
  function isHoly(s) { return dow(s) === 6 || isYomTov(s); }

  var HEB_NAME = { tishrei: 'תשרי', cheshvan: 'חשוון', kislev: 'כסלו', tevet: 'טבת', shevat: 'שבט', adar1: 'אדר א׳', adar: 'אדר', nisan: 'ניסן', iyar: 'אייר', sivan: 'סיוון', tamuz: 'תמוז', av: 'אב', elul: 'אלול' };
  var GREG_NAME = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  function gim(n) { // מספר באותיות: 5 → ה׳, 15 → ט״ו, 5787 → תשפ״ז
    var ones = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], tens = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], s = '';
    n = n % 1000;
    while (n >= 400) { s += 'ת'; n -= 400; }
    if (n >= 100) { s += ['', 'ק', 'ר', 'ש'][Math.floor(n / 100)]; n %= 100; }
    if (n === 15) s += 'טו'; else if (n === 16) s += 'טז'; else s += tens[Math.floor(n / 10)] + ones[n % 10];
    return s.length === 1 ? s + '׳' : s.slice(0, -1) + '״' + s.slice(-1);
  }
  function hebMonthName(x) { return x.m === 'adar' && x.leap ? 'אדר ב׳' : HEB_NAME[x.m]; }
  function hebText(s, withYear) { var x = toHeb(s); return gim(x.d) + ' ב' + hebMonthName(x) + (withYear ? ' ' + gim(x.y) : ''); }

  // ---------------------------------------------------------------- תקופות
  /** השבוע (ראשון עד שבת) שבו נמצא התאריך. */
  function week(s) { var a = addDays(s, -dow(s)); return { from: a, to: addDays(a, 6) }; }
  /** החודש שבו נמצא התאריך: עברי (heb) או לועזי (greg). */
  function month(mt, s) {
    var a, len;
    if (mt === 'greg') {
      var p = parts(s);
      a = addDays(s, 1 - p[2]);
      len = new Date(Date.UTC(p[0], p[1], 0)).getUTCDate();
    } else {
      var x = toHeb(s);
      a = addDays(s, 1 - x.d);
      len = x.len;
    }
    return { from: a, to: addDays(a, len - 1) };
  }
  function monthTitle(mt, s) {
    if (mt === 'greg') { var p = parts(s); return GREG_NAME[p[1] - 1] + ' ' + p[0]; }
    var x = toHeb(s);
    return hebMonthName(x) + ' ' + gim(x.y);
  }
  function periodOf(r, s) { return r.f === 'weekly' ? week(s) : month(r.mt, s); }

  // ---------------------------------------------------------------- כללים של משימה
  function cleanRule(r) {
    r = r || {};
    var f = ['daily', 'days', 'weekly', 'monthly', 'off'].indexOf(r.f) >= 0 ? r.f : 'daily';
    var o = { f: f };
    if (f === 'days') {
      var d = {};
      (Array.isArray(r.days) ? r.days : []).forEach(function (x) { x = Number(x); if (x >= 0 && x <= 6 && x % 1 === 0) d[x] = 1; });
      o.days = Object.keys(d).map(Number).sort();
      if (!o.days.length) return null;
      if (o.days.length === 7) { o = { f: 'daily', holy: 1 }; return o; }
    }
    if (f === 'daily' || f === 'days') o.holy = r.holy ? 1 : 0;
    if (f === 'monthly') o.mt = r.mt === 'greg' ? 'greg' : 'heb';
    return o;
  }
  function sameRule(a, b) {
    var k = function (r) { return [r.f, (r.days || []).join(''), r.holy ? 1 : 0, r.f === 'monthly' ? r.mt : ''].join('|'); };
    return k(a) === k(b);
  }
  function bare(r) { var o = {}; Object.keys(r).forEach(function (k) { if (k !== 'from') o[k] = r[k]; }); return o; }
  /** מוסיף כלל חדש מהיום day והלאה (העבר נשאר לפי הכללים הישנים). */
  function applyRule(rules, rule, day) {
    var list = (rules || []).slice(), r = cleanRule(rule);
    if (!r) return list;
    var last = list[list.length - 1];
    if (last && sameRule(last, r)) return list;
    r.from = last && last.from > day ? last.from : day;
    if (r.f === 'off' && last) r.was = last.f === 'off' ? last.was : bare(last); // כדי לדעת לאיזו תדירות לחזור
    if (last && last.from === r.from) {
      list.pop();
      last = list[list.length - 1];
      if (last && sameRule(last, r)) return list;
    }
    list.push(r);
    return list;
  }
  function start(h) { return h.rules.length ? h.rules[0].from : '9999-12-31'; }
  function ruleOn(h, s) {
    for (var i = h.rules.length - 1; i >= 0; i--) if (h.rules[i].from <= s) return h.rules[i];
    return null;
  }
  function lastRule(h) { return h.rules[h.rules.length - 1] || { f: 'off' }; }
  /** הכלל האחרון שאינו השהיה (כדי להחזיר משימה מהשהיה, ולהציג מה הייתה התדירות). */
  function activeRule(h) {
    for (var i = h.rules.length - 1; i >= 0; i--) if (h.rules[i].f !== 'off' || h.rules[i].was) return h.rules[i].was || h.rules[i];
    return { f: 'daily', holy: 0 };
  }
  function isDayRule(r) { return !!r && (r.f === 'daily' || r.f === 'days'); }
  function isPeriodRule(r) { return !!r && (r.f === 'weekly' || r.f === 'monthly'); }

  /** האם משימה יומית מתוכננת ליום הזה. שבת שנבחרה במפורש ב"ימים מסוימים" תמיד נחשבת. */
  function plannedOn(h, s) {
    var r = ruleOn(h, s);
    if (!r) return false;
    if (r.f === 'daily') return !!r.holy || !isHoly(s);
    if (r.f === 'days') { var d = dow(s); return r.days.indexOf(d) >= 0 && (d === 6 || !!r.holy || !isYomTov(s)); }
    return false;
  }
  /** תאריכי הסימון של המשימה בטווח, מהישן לחדש. */
  function marksIn(marks, from, to) {
    return Object.keys(marks || {}).filter(function (d) { return d >= from && d <= to; }).sort();
  }

  // ---------------------------------------------------------------- משבצות: כל הפעמים שבהן המשימה הייתה אמורה להתבצע
  /** [{ u: d/w/m, from, to, done, open }]. open = עוד לא בוצע, אבל עוד יש זמן, ולכן זו לא החמצה. */
  function slots(h, marks, today) {
    var out = [], s0 = start(h);
    marks = marks || {};
    for (var s = s0; s <= today; s = addDays(s, 1)) {
      var r = ruleOn(h, s);
      if (isDayRule(r)) {
        if (plannedOn(h, s)) out.push({ u: 'd', from: s, to: s, done: !!marks[s], open: !marks[s] && s === today });
      } else if (isPeriodRule(r)) {
        var p = periodOf(r, s);
        if (s !== p.to && s !== today) continue;
        var done = marksIn(marks, p.from, p.to).length > 0;
        if (!done && p.to < today && p.from < s0) continue; // התקופה הראשונה התחילה לפני המשימה: לא נספרת כהחמצה
        out.push({ u: r.f === 'weekly' ? 'w' : 'm', from: p.from, to: p.to, done: done, open: !done && p.to >= today });
      }
    }
    return out;
  }
  /** רצף נוכחי ושיא. אם סוג התדירות השתנה, הרצף הנוכחי נספר מהשינוי. */
  function streaks(sl) {
    var best = 0, run = 0, unit = '';
    sl.forEach(function (x) {
      if (x.u !== unit) { unit = x.u; run = 0; best = 0; }
      if (x.done) { run++; if (run > best) best = run; } else if (!x.open) run = 0;
    });
    return { now: run, best: best, u: unit || 'd' };
  }
  /** תוצאות משימה אחת בטווח: כמה תוכנן, כמה בוצע (מתוך המתוכנן), וכל תאריכי הסימון. */
  function inRange(sl, marks, from, to) {
    var len = dayDiff(from, to) + 1, plan = 0, done = 0, open = 0;
    sl.forEach(function (x) {
      if (x.u !== 'd' && dayDiff(x.from, x.to) + 1 > len) { // "פעם בחודש" בסיכום שבועי: נספרת רק אם בוצעה באותו שבוע
        if (marksIn(marks, x.from > from ? x.from : from, x.to < to ? x.to : to).length) { plan++; done++; }
        return;
      }
      if (x.to < from || x.to > to) return;
      if (x.open) { open++; return; }
      plan++;
      if (x.done) done++;
    });
    return { plan: plan, done: done, open: open, dates: marksIn(marks, from, to) };
  }
  /** מצב יום אחד: כמה משימות יומיות תוכננו, כמה בוצעו, וכמה סימונים בסך הכל. */
  function dayState(habits, M, s) {
    var plan = 0, done = 0, all = 0;
    habits.forEach(function (h) {
      var m = (M[h.id] || {})[s];
      if (m) all++;
      if (plannedOn(h, s)) { plan++; if (m) done++; }
    });
    return { plan: plan, done: done, all: all, ratio: plan ? done / plan : (all ? 1 : 0) };
  }
  /** סיכום של כל המשימות בטווח. */
  function summary(habits, M, from, to, today) {
    var rows = [], plan = 0, done = 0, marks = 0, perfect = 0, active = 0;
    habits.forEach(function (h) {
      var m = M[h.id] || {}, sl = slots(h, m, today), x = inRange(sl, m, from, to);
      if (!x.plan && !x.dates.length && !x.open) return;
      rows.push({ h: h, plan: x.plan, done: x.done, open: x.open, dates: x.dates, streak: streaks(sl) });
      plan += x.plan; done += x.done; marks += x.dates.length;
    });
    for (var s = from; s <= to && s <= today; s = addDays(s, 1)) {
      var d = dayState(habits, M, s);
      if (d.all) active++;
      if (d.plan && d.done === d.plan) perfect++;
    }
    return { rows: rows, plan: plan, done: done, marks: marks, perfect: perfect, active: active, pct: plan ? Math.round(done / plan * 100) : null };
  }
  /** האם נשאר לבצע את המשימה ביום הזה (ביומית: היום; בשבועית/חודשית: התקופה עוד לא סומנה). */
  function isOpen(h, marks, s) {
    var r = ruleOn(h, s);
    marks = marks || {};
    if (isDayRule(r)) return plannedOn(h, s) && !marks[s];
    if (isPeriodRule(r)) { var p = periodOf(r, s); return !marksIn(marks, p.from, p.to).length; }
    return false;
  }

  // ---------------------------------------------------------------- תזכורות
  /**
   * האם התזכורת של המשימה נופלת על היום D. quiet(day): האם באותו יום, בשעה הזאת, אסור לשלוח.
   * תזכורת שבועית/חודשית שנופלת בשבת או בחג נדחית ליום הבא שאפשר, אם הוא עדיין באותה תקופה.
   */
  function remindsOn(h, D, quiet) {
    var r = ruleOn(h, D), m = h.remind;
    if (!r || !m || !m.t) return false;
    if (isDayRule(r)) return plannedOn(h, D) && !quiet(D);
    if (!isPeriodRule(r)) return false;
    var p = periodOf(r, D), len = dayDiff(p.from, p.to) + 1;
    var n = Math.floor(Number(m.d));
    var c = r.f === 'weekly' ? addDays(p.from, n >= 0 && n <= 6 ? n : 0) : addDays(p.from, Math.min(Math.max(n || 1, 1), len) - 1);
    while (c <= p.to && quiet(c)) c = addDays(c, 1);
    return c === D;
  }

  return {
    isYmd: isYmd, addDays: addDays, dayDiff: dayDiff, dow: dow, toHeb: toHeb, isYomTov: isYomTov, isHoly: isHoly,
    gim: gim, hebText: hebText, monthTitle: monthTitle, week: week, month: month, periodOf: periodOf,
    cleanRule: cleanRule, sameRule: sameRule, applyRule: applyRule, start: start, ruleOn: ruleOn, lastRule: lastRule, activeRule: activeRule,
    isDayRule: isDayRule, isPeriodRule: isPeriodRule, plannedOn: plannedOn, marksIn: marksIn, slots: slots, streaks: streaks,
    inRange: inRange, dayState: dayState, summary: summary, isOpen: isOpen, remindsOn: remindsOn
  };
})();
