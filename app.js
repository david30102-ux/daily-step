/* צעד יומי – המסך. משימות התפתחות אישית, סיכומים ומשפטי השראה. כל הטקסטים בעברית, מימין לשמאל. */
(function () {
  'use strict';

  var APP_VERSION = '1.3.1';
  var API_LEVEL = 1;
  var CFG = self.APP_CONFIG || {};
  var SERVER = CFG.serverUrl || '';

  // ================================================================ כלים
  function $(id) { return document.getElementById(id); }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'value') el.value = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    add(el, kids);
    return el;
  }
  function add(el, kids) {
    if (kids === null || kids === undefined || kids === false) return;
    if (Array.isArray(kids)) { kids.forEach(function (k) { add(el, k); }); return; }
    el.appendChild(typeof kids === 'string' || typeof kids === 'number' ? document.createTextNode(String(kids)) : kids);
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  var ICONS = {
    check: 'M5 12.5l4.5 4.5L19 7.5', right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', x: 'M6 6l12 12M18 6L6 18',
    star: 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', share: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8', edit: 'M4 20l1-4L16.5 4.5l3 3L8 19z',
    camera: 'M4 8h3.5l1.5-2.5h6L16.5 8H20v11H4zM12 10a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z', image: 'M4 5h16v14H4zM4 16l4.5-5 4 4.5 2.5-2.5 5 5M15.5 8.6a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8z'
  };
  function icon(name) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', ICONS[name]);
    s.appendChild(p);
    return s;
  }
  function iconBtn(name, label, onclick, attrs) { return h('button', Object.assign({ class: 'iconb', type: 'button', 'aria-label': label, title: label, onclick: onclick }, attrs || {}), icon(name)); }

  function sget(k, d) { try { var v = localStorage.getItem('ds.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function sset(k, v) { try { localStorage.setItem('ds.' + k, JSON.stringify(v)); } catch (e) { /* אין מקום */ } }
  function sdel(k) { try { localStorage.removeItem('ds.' + k); } catch (e) { /* לא חשוב */ } }
  function rid() {
    var a = new Uint8Array(10);
    crypto.getRandomValues(a);
    return Date.now().toString(36) + Array.prototype.map.call(a, function (b) { return (b % 36).toString(36); }).join('');
  }
  var UA = navigator.userAgent || '';
  var IS_ANDROID = /android/i.test(UA), IS_IOS = /iphone|ipad|ipod/i.test(UA);
  function standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function deviceName() { return (IS_IOS ? 'אייפון' : IS_ANDROID ? 'אנדרואיד' : 'מחשב') + (standalone() ? ' (מותקן)' : ' (דפדפן)'); }

  // ================================================================ תאריכים וטקסטים
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var LET = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }
  function ltr(s) { return '⁦' + s + '⁩'; } // תאריכים וטווחים לא מתהפכים
  function short(s, year) { var p = s.split('-'); return (+p[2]) + '.' + (+p[1]) + (year ? '.' + p[0] : ''); }
  function dayName(s) { var d = LG.dow(s); return d === 6 ? 'שבת' : 'יום ' + DAYS[d]; }
  function dayTitle(s) { return dayName(s) + ', ' + LG.hebText(s); }
  function daysWord(n) { return n === 1 ? 'יום אחד' : n === 2 ? 'יומיים' : n + ' ימים'; }
  function unitWord(n, u) {
    if (u === 'w') return n === 1 ? 'שבוע' : n === 2 ? 'שבועיים' : n + ' שבועות';
    if (u === 'm') return n === 1 ? 'חודש' : n === 2 ? 'חודשיים' : n + ' חודשים';
    return daysWord(n);
  }
  function gregRange(p) {
    var a = p.from.split('-'), b = p.to.split('-');
    return ltr((a[1] === b[1] ? +a[2] : short(p.from, a[0] !== b[0])) + '–' + short(p.to, true));
  }
  function hebRange(p) {
    var a = LG.toHeb(p.from), b = LG.toHeb(p.to);
    return a.m === b.m && a.y === b.y ? LG.gim(a.d) + '–' + LG.hebText(p.to) : LG.hebText(p.from) + ' – ' + LG.hebText(p.to);
  }
  function ruleText(r) {
    if (r.f === 'daily') return r.holy ? 'כל יום' : 'כל יום, חוץ משבת וחג';
    if (r.f === 'days') return (r.days.length === 1 ? 'ביום ' : 'בימים ') + r.days.map(function (d) { return LET[d]; }).join(', ') + (r.holy ? ', גם בחג' : '');
    if (r.f === 'weekly') return 'פעם בשבוע';
    if (r.f === 'monthly') return 'פעם בחודש ' + (r.mt === 'greg' ? 'לועזי' : 'עברי');
    return 'מושהית';
  }
  function remindText(x) {
    if (!x.remind || !x.remind.t) return '';
    var r = LG.activeRule(x), d = x.remind.d;
    return '⏰ ' + (r.f === 'weekly' ? 'יום ' + LET[d || 0] + ' ' : r.f === 'monthly' ? (r.mt === 'greg' ? (d || 1) : LG.gim(d || 1)) + ' בחודש, ' : '') + x.remind.t;
  }

  // ================================================================ מצב
  function emptyData() { return { ver: '', habits: [], marks: {}, quotes: [], notes: [], daily: [], settings: null, intake: null }; }
  var DEF = { quoteOn: 1, quoteTime: '08:00', quoteDays: [0, 1, 2, 3, 4, 5], quotePool: 'all', eveOn: 0, eveTime: '21:00', sumWeek: 0, sumMonth: 0, monthType: 'heb', noteTopics: ['תובנות', 'החלטות', 'לימוד ותורה', 'משפחה', 'עבודה וניהול', 'רעיונות'] };
  var S = {
    token: sget('token', ''), data: Object.assign(emptyData(), sget('data', {})), outbox: sget('outbox', []),
    tab: 'today', day: '', net: 'ok', flushing: false, syncing: false, loaded: !!sget('data', null),
    sum: { k: 'week', d: '' }, q: '', topic: '', shown: 40, pop: '', nq: '', ntopic: '', nshown: 30
  };
  var V = null; // הנתונים כפי שהם מוצגים: מה שהגיע מהשרת + שינויים שעוד לא נשלחו

  function derive() {
    var M = {};
    Object.keys(S.data.marks || {}).forEach(function (id) { var o = (M[id] = {}); S.data.marks[id].forEach(function (d) { o[d] = 1; }); });
    var daily = {};
    (S.data.daily || []).forEach(function (d) { daily[d[0]] = d[1]; });
    V = { habits: S.data.habits.slice(), M: M, quotes: S.data.quotes.slice(), notes: (S.data.notes || []).slice(), daily: daily, settings: Object.assign({}, DEF, S.data.settings || {}) };
    S.outbox.forEach(applyLocal);
  }
  /** מראה את השינוי מיד במסך, עוד לפני שהשרת ענה. */
  function applyLocal(op) {
    var i = V.habits.findIndex(function (x) { return x.id === op.id; }), j = V.quotes.findIndex(function (x) { return x.id === (op.q ? op.q.id : op.id); });
    if (op.type === 'habitSave') {
      var old = i >= 0 ? V.habits[i] : { id: op.id, rules: [], rank: 1e9 };
      var n = Object.assign({}, old, { title: op.title, icon: op.icon, note: op.note, remind: op.remind, archived: op.archived ? 1 : 0, rules: LG.applyRule(old.rules, op.rule, op.day) });
      if (i >= 0) V.habits[i] = n; else V.habits.push(n);
    } else if (op.type === 'habitDel') { if (i >= 0) V.habits.splice(i, 1); }
    else if (op.type === 'habitUndel') { if (i < 0 && op.h) V.habits.push(op.h); V.habits.sort(function (a, b) { return a.rank - b.rank; }); }
    else if (op.type === 'habitOrder') { V.habits.sort(function (a, b) { return op.ids.indexOf(a.id) - op.ids.indexOf(b.id); }); }
    else if (op.type === 'mark') { var m = V.M[op.id] = V.M[op.id] || {}; if (op.on) m[op.date] = 1; else delete m[op.date]; }
    else if (op.type === 'quoteSave') { if (j >= 0) V.quotes[j] = Object.assign({}, V.quotes[j], op.q); else V.quotes.push(Object.assign({ fav: 0 }, op.q)); }
    else if (op.type === 'quoteAdd') { op.list.forEach(function (q) { if (!V.quotes.some(function (x) { return x.id === q.id; })) V.quotes.push(Object.assign({ fav: 0 }, q)); }); }
    else if (op.type === 'quoteFav') { if (j >= 0) V.quotes[j] = Object.assign({}, V.quotes[j], { fav: op.on ? 1 : 0 }); }
    else if (op.type === 'quoteDel') { if (j >= 0) V.quotes.splice(j, 1); }
    else if (op.type === 'settings') Object.assign(V.settings, op.set);
    else if (op.type.slice(0, 4) === 'note') noteLocal(op);
  }
  function noteLocal(op) {
    var k = V.notes.findIndex(function (x) { return x.id === (op.n ? op.n.id : op.id); }), T = V.settings.noteTopics;
    if (op.type === 'noteSave') {
      var n = Object.assign({}, k >= 0 ? V.notes[k] : {}, op.n, { up: new Date().toISOString() });
      if (k >= 0) V.notes[k] = n; else V.notes.push(n);
      if (n.topic && T.indexOf(n.topic) < 0) V.settings.noteTopics = T.concat([n.topic]);
    } else if (op.type === 'notePin') { if (k >= 0) V.notes[k] = Object.assign({}, V.notes[k], { pin: op.on ? 1 : 0 }); }
    else if (op.type === 'noteDel') { if (k >= 0) V.notes.splice(k, 1); }
    else if (op.type === 'noteTopic') {
      V.notes = V.notes.map(function (x) { return x.topic === op.from ? Object.assign({}, x, { topic: op.to }) : x; });
      V.settings.noteTopics = T.map(function (t) { return t === op.from ? op.to : t; }).filter(function (t, i, l) { return t && l.indexOf(t) === i; });
    }
  }
  function noteById(id) { return V.notes.find(function (x) { return x.id === id; }); }
  function habit(id) { return V.habits.find(function (x) { return x.id === id; }); }
  function quoteById(id) { return V.quotes.find(function (x) { return x.id === id; }); }
  function live_(x) { return !x.archived; }
  function curDay() { return S.day && S.day <= today() ? S.day : today(); }

  // ================================================================ שרת
  function api(action, payload, timeoutMs) {
    if (!SERVER) return Promise.resolve({ ok: false, error: 'no_server' });
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, timeoutMs || 40000);
    return fetch(SERVER, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal: ctrl.signal,
      body: JSON.stringify(Object.assign({ action: action, token: S.token || '' }, payload || {}))
    }).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(timer);
      if (j && j.apiLevel > API_LEVEL) showUpdateBanner();
      return j || { ok: false, error: 'server_error' };
    }).catch(function (e) { clearTimeout(timer); return { ok: false, error: 'network', message: String((e && e.message) || e) }; });
  }
  var ERR = {
    network: 'אין חיבור לשרת. בדוק את האינטרנט ונסה שוב.',
    busy: 'השרת עמוס כרגע. נסה שוב בעוד רגע.',
    server_error: 'תקלה בשרת. נסה שוב.',
    no_server: 'השרת עוד לא הוגדר.',
    bad_code: 'הקוד לא נכון. בדוק את המייל האחרון שקיבלת.',
    code_expired: 'הקוד כבר לא בתוקף. בקש קוד חדש.',
    too_many_codes: 'נשלחו כבר 5 קודים בשעה האחרונה. נסה שוב בעוד שעה.',
    no_title: 'צריך לכתוב שם למשימה.',
    bad_rule: 'צריך לבחור לפחות יום אחד.',
    bad_date: 'אי אפשר לסמן יום שעוד לא הגיע.',
    not_found: 'הפריט כבר לא קיים.',
    quiet: 'בשבת ובחג לא נשלחות התראות.',
    no_device: 'המכשיר עוד לא רשום להתראות.',
    no_text: 'לא נמצא טקסט בתמונה. כדאי לצלם מקרוב, ישר ובאור טוב.',
    bad_image: 'אי אפשר לפתוח את הקובץ הזה כתמונה.',
    auth: 'צריך להיכנס מחדש.'
  };
  function errText(r) { return ERR[r && r.error] || 'שגיאה: ' + ((r && (r.message || r.error)) || 'לא ידועה'); }

  var flushT = 0, retryT = 0;
  /** כל שינוי נשמר קודם במכשיר ואז נשלח. בלי קליטה הוא מחכה ונשלח אחר כך. */
  function queue(op) {
    op.opId = rid();
    S.outbox.push(op);
    sset('outbox', S.outbox);
    derive();
    render();
    refreshSheet();
    clearTimeout(flushT);
    flushT = setTimeout(flush, 500);
  }
  function flush() {
    if (S.flushing || !S.outbox.length || !S.token) return Promise.resolve();
    S.flushing = true;
    setNet('saving');
    var batch = S.outbox.slice(0, 40), sent = {};
    batch.forEach(function (op) { sent[op.opId] = 1; });
    return api('ops', { ops: batch }).then(function (r) {
      S.flushing = false;
      if (r.error === 'auth') { lostLogin(); return; }
      if (r.error === 'network' || r.error === 'busy' || r.error === 'server_error') {
        setNet('offline');
        clearTimeout(retryT);
        retryT = setTimeout(flush, 15000);
        return;
      }
      S.outbox = S.outbox.filter(function (op) { return !sent[op.opId]; });
      sset('outbox', S.outbox);
      if (!r.ok) toast(errText(r));
      else {
        var bad = (r.results || []).filter(function (x) { return !x.ok; });
        if (bad.length) toast(errText(bad[0]));
        take(r);
      }
      if (S.outbox.length) return flush();
      setNet('ok');
    });
  }
  function sync(force) {
    if (!S.token || S.syncing) return Promise.resolve();
    if (S.outbox.length) return flush();
    S.syncing = true;
    return api('sync', { since: force ? '' : S.data.ver }).then(function (r) {
      S.syncing = false;
      if (r.ok) { if (!r.same && !S.outbox.length) take(r); setNet('ok'); }
      else if (r.error === 'auth') lostLogin();
      else setNet('nonet');
    });
  }
  function take(r) {
    if (!r.habits) return;
    var d = emptyData();
    Object.keys(d).forEach(function (k) { if (r[k] !== undefined) d[k] = r[k]; });
    S.data = d;
    S.loaded = true;
    sset('data', d);
    derive();
    render();
    refreshSheet();
  }
  function setNet(s) {
    S.net = s;
    var el = $('sync'), n = S.outbox.length;
    var t = s === 'offline' ? 'שמור במכשיר, ממתין לרשת' : s === 'nonet' ? 'אין חיבור' : s === 'saving' && n ? 'שומר…' : '';
    el.textContent = t;
    el.classList.toggle('hidden', !t);
  }
  function lostLogin() { wipe(); showLogin('הכניסה במכשיר הזה בוטלה. אפשר להיכנס שוב עם קוד חדש.'); }
  function wipe() {
    S.token = ''; S.data = emptyData(); S.outbox = []; S.loaded = false;
    ['token', 'data', 'outbox', 'pushToken', 'pushAt', 'seenSum', 'login'].forEach(sdel);
    while (stack.length) stack.pop();
    showTop();
    derive();
  }

  // ================================================================ מסך ראשי
  function render() {
    if (!S.token) return;
    $('login').classList.add('hidden');
    $('app').classList.remove('hidden');
    Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (b) {
      var on = b.getAttribute('data-tab') === S.tab;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    var nb = S.tab === 'notes', si = $('search');
    $('searchBox').classList.toggle('hidden', S.tab !== 'quotes' && !nb);
    si.placeholder = nb ? 'חיפוש במחברת' : 'חיפוש לפי מילה, מקור או נושא';
    si.setAttribute('aria-label', nb ? 'חיפוש במחברת' : 'חיפוש משפט');
    if (document.activeElement !== si) si.value = nb ? S.nq : S.q;
    $('searchX').classList.toggle('hidden', !si.value);
    var fab = $('fab');
    fab.classList.toggle('hidden', S.tab === 'summary' || !S.loaded);
    fab.textContent = S.tab === 'quotes' ? '+ משפט' : nb ? '+ רשומה' : '+ משימה';
    var hero = clear($('hero')), view = clear($('view'));
    if (!S.loaded) {
      hero.appendChild(h('h1', { text: 'רגע, טוען…' }));
      return;
    }
    ({ today: viewToday, summary: viewSummary, quotes: viewQuotes, notes: viewNotes })[S.tab](hero, view);
    S.pop = '';
  }
  function setTab(t) {
    if (S.tab === t) { S.day = ''; S.sum.d = ''; } // לחיצה חוזרת: חזרה להיום / לתקופה הנוכחית
    S.tab = t;
    render();
    window.scrollTo(0, 0);
  }

  // ---------------------------------------------------------------- היום
  function viewToday(hero, el) {
    var td = today(), day = curDay(), hs = V.habits.filter(live_);
    var st = LG.dayState(hs, V.M, day);
    hero.appendChild(h('h1', { text: dayTitle(day) }));
    hero.appendChild(h('p', { class: 'sub' }, [ltr(short(day, true)), st.plan ? ' · בוצעו ' + st.done + ' מתוך ' + st.plan : null]));
    hero.appendChild(weekStrip(day, hs));

    if (day !== td) el.appendChild(h('div', { class: 'tipcard' }, h('button', { class: 'go', type: 'button', text: 'זה ' + dayName(day) + ' שעבר. אפשר להשלים סימונים. לחזרה להיום ←', onclick: function () { S.day = ''; render(); } })));
    else { summaryCard(el); pushCard(el); }

    var q = quoteById(V.daily[day]);
    if (q) el.appendChild(quoteCard(q, true));

    var dayList = [], week = { open: [], done: [] }, month = { open: [], done: [] };
    hs.forEach(function (x) {
      var r = LG.ruleOn(x, day), m = V.M[x.id] || {};
      if (!r) return;
      if (LG.isDayRule(r)) { if (LG.plannedOn(x, day) || m[day]) dayList.push(x); return; }
      if (r.f === 'off') { if (m[day]) dayList.push(x); return; }
      var g = r.f === 'weekly' ? week : month;
      (LG.isOpen(x, m, day) || m[day] ? g.open : g.done).push(x); // סומנה היום: נשארת במסך עד סוף היום
    });

    if (!hs.length) {
      el.appendChild(h('div', { class: 'empty' }, [
        h('h2', { text: 'מה תרצה לעשות כל יום?' }),
        h('p', { text: 'מוסיפים משימה, בוחרים כל כמה זמן, ומסמנים ✓ בכל פעם שעושים אותה.' }),
        h('div', { class: 'chips', style: 'justify-content:center' }, [['📖', 'לימוד יומי'], ['🏃', 'פעילות גופנית'], ['📚', 'קריאת ספר']].map(function (t) {
          return h('button', { class: 'opt', type: 'button', text: t[0] + ' ' + t[1], onclick: function () { openSheet(habitForm(null, { icon: t[0], title: t[1] })); } });
        }))
      ]));
      return;
    }
    section(el, day === td ? 'המשימות של היום' : 'המשימות של אותו יום', '', dayList, day, true);
    if (!dayList.length) el.appendChild(h('p', { class: 'donerow', text: 'אין משימות יומיות ביום הזה.' }));
    if (st.plan && st.done === st.plan && day === td) el.appendChild(h('div', { class: 'alldone', text: 'כל המשימות של היום בוצעו ✓' }));
    periodSection(el, 'השבוע', week, LG.week(day), day);
    var mts = {};
    month.open.concat(month.done).forEach(function (x) { mts[LG.ruleOn(x, day).mt] = 1; });
    Object.keys(mts).forEach(function (mt) {
      var f = function (x) { return LG.ruleOn(x, day).mt === mt; };
      periodSection(el, 'חודש ' + LG.monthTitle(mt, day).replace(/ [^ ]+$/, ''), { open: month.open.filter(f), done: month.done.filter(f) }, LG.month(mt, day), day, mt);
    });
  }
  function section(el, title, hint, list, day, manage) {
    el.appendChild(h('div', { class: 'sec' }, [
      h('h2', { text: title }), h('span', { class: 'hint', text: hint }),
      manage ? h('button', { class: 'linkb', type: 'button', text: 'סידור וניהול', onclick: function () { openSheet(manageSheet()); } }) : null
    ]));
    if (list.length) el.appendChild(h('ul', { class: 'list' }, list.map(function (x) { return itemRow(x, day); })));
  }
  /** משימות של פעם בשבוע / פעם בחודש: מה שעוד פתוח, ומתחתיו שורה קטנה של מה שכבר בוצע. */
  function periodSection(el, title, g, p, day, mt) {
    if (!g.open.length && !g.done.length) return;
    var left = LG.dayDiff(day, p.to), end = !mt ? 'שבת' : mt === 'greg' ? ltr(short(p.to)) : LG.hebText(p.to);
    section(el, title, left === 0 ? 'היום האחרון' : (left === 1 ? 'נשאר ' : 'נשארו ') + daysWord(left) + ', עד ' + end, g.open, day);
    if (g.done.length) el.appendChild(h('p', { class: 'donerow' }, ['✓ כבר בוצע: ', g.done.map(function (x, i) {
      var m = LG.marksIn(V.M[x.id], p.from, p.to), d = m[m.length - 1];
      return [i ? ', ' : '', h('button', { type: 'button', text: x.title + ' (' + (!mt ? dayName(d) : LG.hebText(d)) + ')', onclick: function () { openSheet(habitSheet(x.id)); } })];
    })]));
  }
  function itemRow(x, day) {
    var m = V.M[x.id] || {}, done = !!m[day], r = LG.ruleOn(x, day) || LG.activeRule(x);
    var st = LG.streaks(LG.slots(x, m, today()));
    var meta = [r.f === 'days' ? ruleText(r) : '', remindText(x)].filter(Boolean).join(' · ');
    return h('li', { class: 'item' + (done ? ' done' : '') + (S.pop === x.id && done ? ' pop' : ''), 'data-id': x.id }, [
      h('button', { class: 'chk', type: 'button', 'aria-pressed': done ? 'true' : 'false', 'aria-label': 'ביצעתי: ' + x.title, onclick: function () { toggle(x.id, day); } }, h('i', null, icon('check'))),
      h('button', { class: 'b', type: 'button', onclick: function () { openSheet(habitSheet(x.id)); } }, [
        x.icon ? h('span', { class: 'ic', text: x.icon, 'aria-hidden': 'true' }) : null,
        h('span', { class: 'tx' }, [h('span', { class: 'ttl', text: x.title }), meta ? h('span', { class: 'meta', text: meta }) : null]),
        st.now >= 2 ? h('span', { class: 'run', text: '🔥 ' + (st.u === 'd' ? st.now : unitWord(st.now, st.u)), title: 'רצף: ' + unitWord(st.now, st.u) }) : null
      ])
    ]);
  }
  function toggle(id, day) {
    var on = !(V.M[id] || {})[day];
    if (day > today()) { toast(ERR.bad_date); return; }
    S.pop = on ? id : '';
    if (on && navigator.vibrate) { try { navigator.vibrate(15); } catch (e) { /* לא נתמך */ } }
    queue({ type: 'mark', id: id, date: day, on: on ? 1 : 0 });
  }
  function weekStrip(day, hs) {
    var td = today(), w = LG.week(day), first = hs.reduce(function (a, x) { return LG.start(x) < a ? LG.start(x) : a; }, td);
    var go = function (d) { return function () { S.day = d >= td ? '' : d; render(); }; };
    return h('div', { class: 'week' }, [
      iconBtn('right', 'השבוע הקודם', go(LG.addDays(day, -7)), { disabled: w.from <= first }),
      h('div', { class: 'days' }, range(0, 6).map(function (i) {
        var d = LG.addDays(w.from, i), st = LG.dayState(hs, V.M, d);
        return h('button', { class: 'dayb' + (d === day ? ' on' : ''), type: 'button', disabled: d > td, 'data-day': d, 'aria-label': dayTitle(d) + (st.plan ? ', בוצעו ' + st.done + ' מתוך ' + st.plan : ''), onclick: go(d) }, [
          h('span', { class: 'l', text: LET[i] }), h('span', { class: 'n', text: String(+d.slice(8)) }),
          h('span', { class: 'm' }, d <= td && st.ratio ? h('i', { style: 'width:' + Math.round(st.ratio * 100) + '%' }) : null)
        ]);
      })),
      iconBtn('left', 'השבוע הבא', go(LG.addDays(day, 7)), { disabled: w.to >= td })
    ]);
  }
  /** בתחילת שבוע או חודש חדש: קישור לסיכום של התקופה שהסתיימה. */
  function summaryCard(el) {
    var td = today(), mt = V.settings.monthType, m = LG.month(mt, td), w = LG.week(td), pick = null;
    if (LG.dayDiff(m.from, td) <= 3) pick = { k: 'month', d: LG.addDays(m.from, -1), t: 'סיכום ' + LG.monthTitle(mt, LG.addDays(m.from, -1)) + ' מוכן ←' };
    if ((!pick || sget('seenSum', {}).month === pick.d) && LG.dow(td) <= 2) pick = { k: 'week', d: LG.addDays(w.from, -1), t: 'הסיכום של השבוע שעבר מוכן ←' };
    if (!pick || sget('seenSum', {})[pick.k] === pick.d) return;
    var p = pick.k === 'week' ? LG.week(pick.d) : LG.month(mt, pick.d);
    if (!V.habits.some(function (x) { return LG.marksIn(V.M[x.id], p.from, p.to).length; })) return;
    var seen = function () { var s = sget('seenSum', {}); s[pick.k] = pick.d; sset('seenSum', s); };
    el.appendChild(h('div', { class: 'tipcard', id: 'sumCard' }, [
      h('button', { class: 'go', type: 'button', text: '📊 ' + pick.t, onclick: function () { seen(); S.sum = { k: pick.k, d: pick.d }; S.tab = 'summary'; render(); window.scrollTo(0, 0); } }),
      iconBtn('x', 'הסתרה', function () { seen(); render(); })
    ]));
  }
  function pushCard(el) {
    if (!pushSupported() || pushHere() || Notification.permission === 'denied' || sget('noPushCard', 0)) return;
    el.appendChild(h('div', { class: 'tipcard' }, [
      h('button', { class: 'go', type: 'button', text: '🔔 להפעלת התראות בטלפון הזה ←', onclick: function (e) { enablePush(e.currentTarget); } }),
      iconBtn('x', 'הסתרה', function () { sset('noPushCard', 1); render(); })
    ]));
  }

  // ---------------------------------------------------------------- חלון משימה
  function habitSheet(id) {
    var at = today();
    var fn = function (el) {
      var x = habit(id);
      if (!x) { sheetHead(el, 'המשימה נמחקה'); return; }
      var td = today(), m = V.M[id] || {}, r = LG.lastRule(x), sl = LG.slots(x, m, td), st = LG.streaks(sl);
      var from30 = LG.addDays(td, -29), l30 = LG.inRange(sl, m, from30, td);
      sheetHead(el, (x.icon ? x.icon + ' ' : '') + x.title);
      el.appendChild(h('p', { class: 'help', style: 'margin-top:2px', text: [x.archived ? 'בארכיון' : ruleText(r), x.archived || r.f === 'off' ? '' : remindText(x)].filter(Boolean).join(' · ') }));
      if (x.note) el.appendChild(h('p', { style: 'white-space:pre-wrap;margin:10px 0 0', text: x.note }));
      if (!x.archived && r.f !== 'off') {
        el.appendChild(h('div', { class: 'actions' }, h('button', { class: 'btn' + (m[td] ? ' sec2' : ''), type: 'button', text: m[td] ? 'סומן להיום ✓ (לחיצה מבטלת)' : 'ביצעתי היום ✓', onclick: function () { toggle(id, td); } })));
      }
      el.appendChild(h('div', { class: 'tiles', style: 'margin-top:16px' }, [
        tile(String(st.now), 'רצף נוכחי', st.now ? unitWord(st.now, st.u).replace(/^\d+ /, '') : ''),
        tile(String(st.best), 'הרצף הכי ארוך', st.best ? unitWord(st.best, st.u).replace(/^\d+ /, '') : ''),
        tile(l30.plan ? Math.round(l30.done / l30.plan * 100) + '%' : '–', 'ב-30 הימים האחרונים', l30.plan ? l30.done + ' מתוך ' + l30.plan : '')
      ]));
      el.appendChild(habitCal(x, m, at, function (d) { at = d; refreshSheet(true); }));
      var acts = h('div', { class: 'actions' }, h('button', { class: 'btn sec2', type: 'button', text: 'עריכה', onclick: function () { openSheet(habitForm(id)); } }));
      if (x.archived || r.f === 'off') add(acts, h('button', { class: 'btn', type: 'button', text: 'להחזיר לרשימה', onclick: function () { saveHabit(x, { rule: LG.activeRule(x), archived: 0 }); toast('המשימה חזרה לרשימה'); } }));
      else add(acts, h('button', { class: 'btn sec2', type: 'button', text: 'השהיה', onclick: function () { saveHabit(x, { rule: { f: 'off' } }); toast('המשימה מושהית. ימים מושהים לא נספרים כהחמצה.'); } }));
      el.appendChild(acts);
    };
    fn.live = true;
    return fn;
  }
  function tile(num, label, extra) { return h('div', { class: 'tile' }, [h('b', { text: num }), extra ? h('em', { text: extra, title: extra }) : null, h('span', { text: label })]); }
  /** לוח חודש של משימה אחת. לחיצה על יום מסמנת או מבטלת. */
  function habitCal(x, m, at, onNav) {
    var td = today(), mt = V.settings.monthType, p = LG.month(mt, at), s0 = LG.start(x);
    var box = h('div', { class: 'panel' }, calHead(mt, p, td, s0, onNav));
    var grid = h('div', { class: 'cal' }, LET.map(function (l) { return h('span', { class: 'hd', text: l }); }));
    range(1, LG.dow(p.from)).forEach(function () { grid.appendChild(h('span', { class: 'pad' })); });
    for (var d = p.from; d <= p.to; d = LG.addDays(d, 1)) (function (d) {
      var on = !!m[d], off = d > td || d < s0, plan = !off && LG.plannedOn(x, d);
      grid.appendChild(h('button', {
        type: 'button', disabled: off, 'data-day': d, 'aria-pressed': on ? 'true' : 'false', title: dayTitle(d) + (on ? ': בוצע' : plan && d < td ? ': לא בוצע' : ''),
        class: (on ? 'h4' : plan ? 'h0' : 'none') + (d === td ? ' today' : ''), text: mt === 'greg' ? String(+d.slice(8)) : LG.gim(LG.toHeb(d).d), onclick: function () { toggle(x.id, d); }
      }));
    })(d);
    box.appendChild(grid);
    box.appendChild(h('p', { class: 'help', text: 'לחיצה על יום מסמנת אותו או מבטלת את הסימון.' }));
    return box;
  }
  function calHead(mt, p, td, first, onNav) {
    return h('div', { style: 'display:flex;align-items:center;justify-content:space-between;margin:-8px -8px 6px' }, [
      iconBtn('right', 'החודש הקודם', function () { onNav(LG.addDays(p.from, -1)); }, { disabled: p.from <= first }),
      h('b', { text: LG.monthTitle(mt, p.from), style: 'font:700 20px/1.2 Frank,serif' }),
      iconBtn('left', 'החודש הבא', function () { onNav(LG.addDays(p.to, 1)); }, { disabled: p.to >= td })
    ]);
  }
  /** שומר משימה קיימת עם שינוי נקודתי (השהיה, ארכיון, תדירות). */
  function saveHabit(x, ch) {
    queue(Object.assign({ type: 'habitSave', id: x.id, title: x.title, icon: x.icon, note: x.note, remind: x.remind, archived: x.archived, rule: LG.lastRule(x), day: today() }, ch));
  }

  // ---------------------------------------------------------------- הוספה ועריכה של משימה
  var EMOJI = ['📖', '🙏', '🏃', '💪', '📚', '✍️', '🧠', '🎯', '❤️', '👨‍👩‍👧', '📞', '🤝', '💧', '🥗', '😴', '🌅', '🧘', '💰', '🎵', '🌱'];
  function habitForm(id, preset) {
    var x = id ? habit(id) : null, p = preset || {};
    var r = x ? LG.activeRule(x) : { f: 'daily', holy: 0 };
    var st = { icon: x ? x.icon : p.icon || '🎯', f: r.f, days: (r.days || []).slice(), holy: !!r.holy, mt: r.mt || V.settings.monthType, rem: !!(x && x.remind && x.remind.t), rd: x && x.remind && x.remind.d !== undefined ? x.remind.d : null };
    return function (el) {
      sheetHead(el, x ? 'עריכת משימה' : 'משימה חדשה');
      var title = h('input', { type: 'text', id: 'hTitle', maxlength: 120, value: x ? x.title : p.title || '', placeholder: 'למשל: לימוד דף יומי', 'aria-label': 'שם המשימה', enterkeyhint: 'done' });
      var err = h('p', { class: 'err hidden', role: 'alert' });
      el.appendChild(h('div', { class: 'field' }, [h('label', { class: 'lbl', for: 'hTitle', text: 'מה המשימה?' }), title]));
      var icons = h('div', { class: 'chips' }, EMOJI.map(function (e) {
        return h('button', { class: 'opt sq' + (e === st.icon ? ' on' : ''), type: 'button', text: e, 'aria-label': 'סמל ' + e, onclick: function (ev) {
          st.icon = e;
          Array.prototype.forEach.call(icons.children, function (c) { c.classList.toggle('on', c === ev.currentTarget); });
        } });
      }));
      el.appendChild(h('div', { class: 'field' }, [h('span', { class: 'lbl', text: 'סמל' }), icons]));

      var sub = h('div'), rem = h('div');
      el.appendChild(h('div', { class: 'field' }, [
        h('span', { class: 'lbl', text: 'כל כמה זמן?' }),
        chips([['daily', 'כל יום'], ['days', 'ימים מסוימים'], ['weekly', 'פעם בשבוע'], ['monthly', 'פעם בחודש']], st.f, function (v) { st.f = v; st.rd = null; drawSub(); drawRem(); }),
        sub
      ]));
      el.appendChild(h('div', { class: 'field' }, [
        h('span', { class: 'lbl', text: 'תזכורת לטלפון' }),
        chips([[0, 'בלי תזכורת'], [1, 'בשעה שאבחר']], st.rem ? 1 : 0, function (v) { st.rem = !!v; drawRem(); }),
        rem
      ]));
      var time = timeSelect(x && x.remind && x.remind.t ? x.remind.t : '20:00');
      function drawSub() {
        clear(sub);
        if (st.f === 'daily' || st.f === 'days') {
          if (st.f === 'days') sub.appendChild(h('div', { style: 'margin-top:12px' }, chips(LET.map(function (l, i) { return [i, l]; }), st.days, function (v, on) {
            st.days = st.days.filter(function (d) { return d !== v; }).concat(on ? [v] : []);
          }, true)));
          sub.appendChild(h('div', { class: 'row' }, h('label', null, [check(st.holy, function (v) { st.holy = v; }, 'holy'), st.f === 'daily' ? 'גם בשבת ובחג' : 'גם כשהיום הזה חג'])));
        } else if (st.f === 'weekly') sub.appendChild(h('p', { class: 'help', text: 'בכל יום שנוח לך, מראשון עד שבת.' }));
        else {
          sub.appendChild(h('div', { style: 'margin-top:12px' }, chips([['heb', 'חודש עברי'], ['greg', 'חודש לועזי']], st.mt, function (v) { st.mt = v; drawRem(); })));
          sub.appendChild(h('p', { class: 'help', text: 'בכל יום שנוח לך במהלך החודש.' }));
        }
      }
      function drawRem() {
        clear(rem);
        if (!st.rem) return;
        if (st.f === 'weekly') {
          if (st.rd === null || st.rd > 5) st.rd = 4;
          rem.appendChild(h('div', { style: 'margin-top:12px' }, chips(LET.slice(0, 6).map(function (l, i) { return [i, l]; }), st.rd, function (v) { st.rd = v; })));
        }
        if (st.f === 'monthly') {
          if (!st.rd) st.rd = 20;
          var max = st.mt === 'greg' ? 31 : 30;
          var sel = h('select', { 'aria-label': 'יום בחודש', style: 'margin-top:12px', onchange: function () { st.rd = +sel.value; } }, range(1, max).map(function (n) { return h('option', { value: String(n), text: (st.mt === 'greg' ? n : LG.gim(n)) + ' בחודש' }); }));
          sel.value = String(Math.min(st.rd, max));
          rem.appendChild(sel);
        }
        rem.appendChild(h('div', { style: 'margin-top:12px' }, time.el));
        rem.appendChild(h('p', { class: 'help', text: 'אם כבר סימנת ✓, התזכורת לא תישלח. בשבת ובחג לא נשלחות תזכורות.' }));
        if (!pushHere() && pushSupported()) rem.appendChild(h('button', { class: 'btn sec2 block', style: 'margin-top:8px', type: 'button', text: 'הפעלת התראות במכשיר הזה', onclick: function (e) { enablePush(e.currentTarget); } }));
      }
      drawSub(); drawRem();
      var note = h('textarea', { maxlength: 1000, id: 'hNote', placeholder: 'לא חובה' });
      note.value = x ? x.note || '' : '';
      el.appendChild(h('div', { class: 'field' }, [h('label', { class: 'lbl', for: 'hNote', text: 'הערה' }), note]));
      el.appendChild(err);
      function save() {
        var t = title.value.trim(), rule = LG.cleanRule({ f: st.f, days: st.days, holy: st.holy, mt: st.mt });
        var bad = !t ? ERR.no_title : !rule ? ERR.bad_rule : '';
        err.textContent = bad; err.classList.toggle('hidden', !bad);
        if (bad) { if (!t) title.focus(); return; }
        var paused = x && LG.lastRule(x).f === 'off'; // עריכה של משימה מושהית לא מחזירה אותה
        var remind = st.rem ? { t: time.value() } : null;
        if (remind && (st.f === 'weekly' || st.f === 'monthly')) remind.d = st.rd;
        if (paused && !LG.sameRule(rule, LG.activeRule(x))) paused = false;
        queue({ type: 'habitSave', id: x ? x.id : rid(), title: t, icon: st.icon, note: note.value.trim(), remind: remind, archived: x ? (paused ? x.archived : 0) : 0, rule: paused ? { f: 'off' } : rule, day: today() });
        closeSheet();
        toast(x ? 'נשמר ✓' : 'המשימה נוספה ✓');
      }
      title.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); title.blur(); } });
      el.appendChild(h('div', { class: 'actions sticky' }, h('button', { class: 'btn', type: 'button', id: 'hSave', text: x ? 'שמירה' : 'הוספת המשימה', onclick: save })));
      if (x) el.appendChild(h('div', { class: 'actions', style: 'margin-top:4px' }, [
        x.archived ? null : h('button', { class: 'danger', style: 'color:var(--link)', type: 'button', text: 'העברה לארכיון', onclick: function () { closeAll(); saveHabit(x, { rule: { f: 'off' }, archived: 1 }); toast('המשימה בארכיון. ההיסטוריה נשמרת.', 'ביטול', function () { saveHabit(habit(x.id), { rule: LG.activeRule(habit(x.id)), archived: 0 }); }); } }),
        h('button', { class: 'danger', type: 'button', text: 'מחיקת המשימה', onclick: function (e) {
          var b = e.currentTarget;
          if (!b.sure) { b.sure = 1; b.textContent = 'בטוח? לחיצה נוספת מוחקת'; setTimeout(function () { b.sure = 0; b.textContent = 'מחיקת המשימה'; }, 4000); return; }
          closeAll();
          queue({ type: 'habitDel', id: x.id });
          toast('המשימה נמחקה', 'ביטול', function () { queue({ type: 'habitUndel', id: x.id, h: x }); });
        } })
      ]));
      return x || p.title ? null : title;
    };
  }
  function chips(options, cur, onPick, multi) {
    var box = h('div', { class: 'chips' });
    options.forEach(function (o) {
      var on = multi ? cur.indexOf(o[0]) >= 0 : o[0] === cur;
      box.appendChild(h('button', { class: 'opt' + (on ? ' on' : ''), type: 'button', 'data-v': String(o[0]), 'aria-pressed': on ? 'true' : 'false', text: o[1], onclick: function (e) {
        var b = e.currentTarget;
        if (!multi) Array.prototype.forEach.call(box.children, function (c) { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
        var now = multi ? !b.classList.contains('on') : true;
        b.classList.toggle('on', now);
        b.setAttribute('aria-pressed', String(now));
        onPick(o[0], now);
      } }));
    });
    return box;
  }
  function check(on, onChange, key) {
    var c = h('input', { type: 'checkbox', 'data-c': key || null });
    c.checked = !!on;
    c.addEventListener('change', function () { onChange(c.checked); });
    return c;
  }
  /** בחירת שעה בשתי רשימות פשוטות (שעה : דקות). */
  function timeSelect(value, onChange) {
    var p = value.split(':'), mins = range(0, 11).map(function (i) { return pad(i * 5); });
    if (mins.indexOf(p[1]) < 0) { mins.push(p[1]); mins.sort(); }
    var mk = function (list, v, label) { var s = h('select', { 'aria-label': label }, list.map(function (o) { return h('option', { value: o, text: o }); })); s.value = v; s.addEventListener('change', function () { if (onChange) onChange(hs.value + ':' + ms.value); }); return s; };
    var hs = mk(range(5, 23).map(pad), p[0], 'שעה'), ms = mk(mins, p[1], 'דקות');
    return { el: h('div', { class: 'time' }, [hs, h('b', { text: ':' }), ms]), value: function () { return hs.value + ':' + ms.value; } };
  }

  // ---------------------------------------------------------------- סידור וניהול
  function manageSheet() {
    var fn = function (el) {
      sheetHead(el, 'סידור וניהול');
      var on = V.habits.filter(function (x) { return !x.archived && LG.lastRule(x).f !== 'off'; });
      var off = V.habits.filter(function (x) { return !x.archived && LG.lastRule(x).f === 'off'; });
      var arc = V.habits.filter(function (x) { return x.archived; });
      function move(i, by) {
        var ids = on.map(function (x) { return x.id; }), t = ids[i];
        ids[i] = ids[i + by]; ids[i + by] = t;
        queue({ type: 'habitOrder', ids: ids.concat(off.concat(arc).map(function (x) { return x.id; })) });
      }
      function group(title, list, order) {
        if (!list.length) return;
        el.appendChild(h('div', { class: 'sec' }, [h('h2', { text: title }), h('span', { class: 'hint', text: order && list.length > 1 ? 'החצים משנים את הסדר' : '' })]));
        el.appendChild(h('div', { class: 'list' }, list.map(function (x, i) {
          return h('div', { class: 'mrow' }, [
            h('button', { class: 'b', type: 'button', onclick: function () { openSheet(habitSheet(x.id)); } }, [h('b', { text: (x.icon ? x.icon + ' ' : '') + x.title }), h('span', { text: ruleText(LG.activeRule(x)) + (remindText(x) ? ' · ' + remindText(x) : '') })]),
            order ? iconBtn('up', 'להעלות את ' + x.title, function () { move(i, -1); }, { disabled: i === 0 }) : null,
            order ? iconBtn('down', 'להוריד את ' + x.title, function () { move(i, 1); }, { disabled: i === list.length - 1 }) : null
          ]);
        })));
      }
      group('פעילות', on, true);
      group('מושהות', off);
      group('ארכיון', arc);
      if (!V.habits.length) el.appendChild(h('p', { class: 'help', text: 'עוד אין משימות.' }));
      el.appendChild(h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', text: '+ משימה חדשה', onclick: function () { openSheet(habitForm()); } })));
    };
    fn.live = true;
    return fn;
  }

  // ================================================================ סיכום
  function sumPeriod() {
    var d = S.sum.d || today();
    return S.sum.k === 'week' ? LG.week(d) : LG.month(V.settings.monthType, d);
  }
  function viewSummary(hero, el) {
    var td = today(), wk = S.sum.k === 'week', mt = V.settings.monthType, p = sumPeriod(), cur = p.to >= td;
    var hs = V.habits, first = hs.reduce(function (a, x) { return LG.start(x) < a ? LG.start(x) : a; }, td);
    var prev = wk ? LG.week(LG.addDays(p.from, -1)) : LG.month(mt, LG.addDays(p.from, -1));
    hero.appendChild(h('div', { class: 'seg' }, [['week', 'סיכום שבועי'], ['month', 'סיכום חודשי']].map(function (o) {
      return h('button', { type: 'button', class: S.sum.k === o[0] ? 'on' : '', 'aria-pressed': S.sum.k === o[0] ? 'true' : 'false', 'data-sum': o[0], text: o[1], onclick: function () { S.sum = { k: o[0], d: '' }; render(); } });
    })));
    var title = wk ? (cur ? 'השבוע' : LG.dayDiff(p.to, td) <= 7 ? 'השבוע שעבר' : 'שבוע ' + hebRange(p)) : LG.monthTitle(mt, p.from);
    var subt = wk ? (cur || LG.dayDiff(p.to, td) <= 7 ? hebRange(p) + ' · ' : '') + gregRange(p) : (cur ? 'עד היום' : mt === 'heb' ? gregRange(p) : hebRange(p));
    hero.appendChild(h('div', { class: 'pnav' }, [
      iconBtn('right', wk ? 'השבוע הקודם' : 'החודש הקודם', function () { S.sum.d = prev.to; render(); }, { disabled: p.from <= first }),
      h('div', null, [h('b', { text: title }), h('span', { text: subt })]),
      iconBtn('left', wk ? 'השבוע הבא' : 'החודש הבא', function () { S.sum.d = LG.addDays(p.to, 1); render(); }, { disabled: cur })
    ]));

    var sm = LG.summary(hs, V.M, p.from, p.to, td);
    if (!sm.rows.length) {
      el.appendChild(h('div', { class: 'empty' }, [h('h2', { text: 'אין מה לסכם בתקופה הזו' }), h('p', { text: hs.length ? 'כשתסמן משימות, הסיכום יופיע כאן.' : 'קודם מוסיפים משימות במסך "היום".' })]));
      return;
    }
    // הציון הכללי
    var pv = prev.to >= first ? LG.summary(hs, V.M, prev.from, prev.to, td).pct : null, diff = sm.pct !== null && pv !== null ? sm.pct - pv : null;
    var word = wk ? 'השבוע הקודם' : 'החודש הקודם';
    el.appendChild(h('section', { class: 'panel', id: 'score' }, [
      h('div', { class: 'score' }, [
        h('span', { class: 'big', text: sm.pct === null ? '–' : sm.pct + '%' }),
        h('div', { class: 'of' }, [
          h('b', { text: sm.plan ? 'בוצעו ' + sm.done + ' מתוך ' + sm.plan : 'התקופה רק התחילה' }),
          h('span', { text: diff === null ? '' : diff === 0 ? 'בדיוק כמו ' + word : (diff > 0 ? '▲ ' : '▼ ') + Math.abs(diff) + '% ' + (diff > 0 ? 'יותר' : 'פחות') + ' מ' + word })
        ])
      ]),
      h('div', { class: 'meter', role: 'img', 'aria-label': (sm.pct || 0) + ' אחוז' }, h('i', { style: 'width:' + (sm.pct || 0) + '%' })),
      sm.pct === null ? null : h('p', { class: 'say', text: sayText(sm.pct, cur) })
    ]));
    // הנתונים הבולטים
    var top = sm.rows.filter(function (r) { return r.streak.u === 'd'; }).sort(function (a, b) { return b.streak.now - a.streak.now; })[0];
    el.appendChild(h('div', { class: 'tiles' }, [
      tile(String(sm.marks), sm.marks > sm.done ? 'סימוני ✓, כולל תוספות' : 'סימוני ✓'),
      tile(String(sm.perfect), sm.perfect === 1 ? 'יום מלא' : 'ימים מלאים'),
      top && cur ? tile(String(top.streak.now), 'רצף נוכחי', top.h.title) : tile(String(sm.active), sm.active === 1 ? 'יום פעיל' : 'ימים פעילים')
    ]));
    if (wk) weekGrid(el, sm, p, td); else monthHeat(el, hs, p, td, mt);
    if (!wk) habitBars(el, sm);
    highlights(el, sm);
  }
  function sayText(p, cur) {
    if (p === 100) return cur ? 'הכל בוצע עד עכשיו. כל הכבוד!' : 'הכל בוצע. כל הכבוד!';
    if (p >= 85) return 'כמעט הכל בוצע. יפה מאוד.';
    if (p >= 60) return 'רוב המשימות בוצעו. ממשיכים.';
    if (p >= 30) return 'יש התקדמות. אפשר לבחור משימה אחת לחזק.';
    return p > 0 ? 'כל צעד נחשב. מתחילים מדבר אחד קטן.' : 'עוד לא סומן כלום. אפשר להתחיל היום.';
  }
  function cellFor(x, d, td, r) {
    var on = !!(V.M[x.id] || {})[d], plan = LG.plannedOn(x, d);
    var c = on ? 'y' : plan ? (d < td ? 'n' : 'o') : 'x';
    var t = x.title + ', ' + dayTitle(d) + ': ' + (on ? 'בוצע' : c === 'n' ? 'לא בוצע' : c === 'o' ? 'עוד לא הגיע הזמן או שעוד לא סומן' : 'לא מתוכנן');
    return h('button', { class: 'cell ' + c, type: 'button', title: t, 'aria-label': t, disabled: d > td, 'data-day': d, onclick: function () { openSheet(daySheet(d)); } }, on ? icon('check') : null);
  }
  function weekGrid(el, sm, p, td) {
    var days = range(0, 6).map(function (i) { return LG.addDays(p.from, i); });
    el.appendChild(h('section', { class: 'panel', id: 'weekGrid' }, [
      h('h2', { text: 'יום אחרי יום' }),
      h('div', { class: 'wk-head', 'aria-hidden': 'true' }, days.map(function (d, i) { return h('span', { class: d === td ? 'td' : '', text: LET[i] }); })),
      sm.rows.map(function (r) {
        return h('div', { class: 'wk-row', 'data-id': r.h.id }, [
          h('button', { class: 'wk-name', type: 'button', onclick: function () { openSheet(habitSheet(r.h.id)); } }, [h('span', { text: (r.h.icon ? r.h.icon + ' ' : '') + r.h.title }), h('span', { class: 'cnt', text: r.plan ? r.done + ' מתוך ' + r.plan : r.open ? 'עוד לא סומן' : r.dates.length + ' ✓' })]),
          h('div', { class: 'wk-cells' }, days.map(function (d) { return cellFor(r.h, d, td, r); }))
        ]);
      }),
      h('div', { class: 'legend' }, [
        h('span', { class: 'k' }, [h('span', { class: 'cell y' }, icon('check')), 'בוצע']),
        h('span', { class: 'k' }, [h('span', { class: 'cell n' }), 'לא בוצע']),
        h('span', { class: 'k' }, [h('span', { class: 'cell o' }), 'עוד לפניך']),
        h('span', { class: 'k' }, [h('span', { class: 'cell x' }), 'לא מתוכנן'])
      ])
    ]));
  }
  function monthHeat(el, hs, p, td, mt) {
    var grid = h('div', { class: 'cal' }, LET.map(function (l) { return h('span', { class: 'hd', text: l }); }));
    range(1, LG.dow(p.from)).forEach(function () { grid.appendChild(h('span', { class: 'pad' })); });
    for (var d = p.from; d <= p.to; d = LG.addDays(d, 1)) (function (d) {
      var s = LG.dayState(hs, V.M, d), step = s.ratio === 0 ? 0 : s.ratio < 0.5 ? 1 : s.ratio < 0.75 ? 2 : s.ratio < 1 ? 3 : 4;
      var t = dayTitle(d) + (s.plan ? ': בוצעו ' + s.done + ' מתוך ' + s.plan : s.all ? ': ' + s.all + ' ✓' : ': אין משימות יומיות');
      grid.appendChild(h('button', { type: 'button', disabled: d > td, title: t, 'aria-label': t, 'data-day': d, class: (d > td || (!s.plan && !s.all) ? 'none' : 'h' + step) + (d === td ? ' today' : ''), text: mt === 'greg' ? String(+d.slice(8)) : LG.gim(LG.toHeb(d).d), onclick: function () { openSheet(daySheet(d)); } }));
    })(d);
    el.appendChild(h('section', { class: 'panel', id: 'monthHeat' }, [
      h('h2', { text: 'החודש במבט אחד' }), grid,
      h('div', { class: 'legend' }, [h('span', { text: 'מעט' }), h('span', { class: 'ramp' }, range(1, 4).map(function (i) { return h('i', { style: 'background:var(--h' + i + ')' }); })), h('span', { text: 'הכל בוצע' }), h('span', { class: 'wide', text: 'לחיצה על יום מציגה פירוט' })])
    ]));
  }
  function habitBars(el, sm) {
    el.appendChild(h('section', { class: 'panel', id: 'bars' }, [
      h('h2', { text: 'לפי משימה' }),
      h('div', { class: 'bars' }, sm.rows.map(function (r) {
        var pct = r.plan ? Math.round(r.done / r.plan * 100) : 0;
        return h('button', { class: 'barrow', type: 'button', 'data-id': r.h.id, title: r.h.title + ': ' + pct + '%', onclick: function () { openSheet(habitSheet(r.h.id)); } }, [
          h('span', { class: 'nm', text: (r.h.icon ? r.h.icon + ' ' : '') + r.h.title }),
          h('span', { class: 'fg', text: r.plan ? r.done + ' מתוך ' + r.plan : r.dates.length ? r.dates.length + ' ✓' : 'עוד לא סומן' }),
          h('span', { class: 'meter' }, h('i', { style: 'width:' + pct + '%' }))
        ]);
      }))
    ]));
  }
  function highlights(el, sm) {
    var rows = sm.rows.filter(function (r) { return r.plan >= 2; }).map(function (r) { return { r: r, p: Math.round(r.done / r.plan * 100) }; }).sort(function (a, b) { return b.p - a.p; });
    if (rows.length < 2) return;
    var a = rows[0], b = rows[rows.length - 1];
    if (!a.p) return;
    el.appendChild(h('section', { class: 'panel', id: 'highlights' }, [
      h('h2', { text: 'שורה תחתונה' }),
      h('ul', { class: 'notes' }, [
        h('li', null, ['💪 הכי עקבי: ', h('b', { text: a.r.h.title }), ' (' + a.p + '%)']),
        b.p < 100 && b.p < a.p ? h('li', null, ['🌱 כדאי לחזק: ', h('b', { text: b.r.h.title }), ' (' + b.p + '%)']) : null
      ])
    ]));
  }
  /** פירוט של יום אחד: מה בוצע ומה לא. אפשר גם להשלים סימון. */
  function daySheet(d) {
    var fn = function (el) {
      sheetHead(el, dayTitle(d));
      var list = V.habits.filter(function (x) { return (V.M[x.id] || {})[d] || LG.plannedOn(x, d); });
      var st = LG.dayState(V.habits, V.M, d);
      el.appendChild(h('p', { class: 'help', style: 'margin:2px 0 12px', text: st.plan ? 'בוצעו ' + st.done + ' מתוך ' + st.plan : list.length ? '' : 'אין משימות ליום הזה.' }));
      el.appendChild(h('ul', { class: 'list' }, list.map(function (x) { return itemRow(x, d); })));
    };
    fn.live = true;
    return fn;
  }

  // ================================================================ משפטים
  var TOPICS = [
    ['אמונה ורוחניות', ['אמונ', 'בורא', 'תפל', 'תפיל', 'נשמ', 'קדוש', 'תורה', 'מצו', 'שמים', 'בטחון', 'ביטחון', 'אלוק', 'אלוה', 'הקב"ה', 'רבונו', 'השגחה']],
    ['התמדה ונחישות', ['התמד', 'נחיש', 'לוותר', 'ויתור', 'נופל', 'ליפול', 'לקום', 'מאמץ', 'סבלנות', 'עקש', 'שוב ושוב', 'להתייאש', 'ייאוש', 'יאוש']],
    ['הצלחה ומטרות', ['הצלח', 'מטר', 'חלום', 'חלומ', 'הישג', 'יעד', 'שאיפ', 'כישלון', 'כשלון', 'ניצחון', 'לנצח']],
    ['חוכמה ולמידה', ['חכם', 'חכמ', 'חוכמ', 'למד', 'לימוד', 'ידע', 'ספר', 'שכל', 'הבנה', 'שאלה', 'שואל', 'תלמיד']],
    ['שמחה והכרת תודה', ['שמח', 'אושר', 'מאושר', 'תודה', 'הודיה', 'הכרת הטוב', 'בחלקו', 'עשיר', 'חיוך', 'סיפוק', 'שלוה', 'שלווה']],
    ['אומץ והתמודדות', ['אומץ', 'פחד', 'לפחד', 'חשש', 'גבור', 'גבורה', 'סיכון', 'להעז', 'קושי', 'קשיים', 'משבר', 'ניסיון']],
    ['זמן והרגע הזה', ['זמן', 'היום', 'מחר', 'אתמול', 'רגע', 'עכשיו', 'עכשו', 'שנים', 'דקה', 'לעולם']],
    ['שינוי וצמיחה', ['שינוי', 'להשתנות', 'צמיח', 'לגדול', 'התחל', 'התחלה', 'חדש', 'התפתח', 'תיקון', 'תשובה', 'להתקדם', 'מדרג']],
    ['אנשים ונתינה', ['חבר', 'חסד', 'נתינ', 'לתת', 'נותן', 'עזר', 'לעזור', 'משפחה', 'הורים', 'ילדים', 'כבוד', 'זולת', 'שכן']],
    ['עשייה ועבודה', ['עבוד', 'עשי', 'מלאכ', 'יצירה', 'מעש', 'פעול', 'לעשות', 'עמל']],
    ['אחר', []]
  ];
  var TNAMES = TOPICS.map(function (t) { return t[0]; });
  function norm(s) { return String(s || '').replace(/[֑-ׇ‎‏]/g, '').toLowerCase().trim(); }
  function guess(t) {
    var n = norm(t), best = 'אחר', score = 0;
    TOPICS.forEach(function (c) { var s = c[1].filter(function (k) { return n.indexOf(k) >= 0; }).length; if (s > score) { score = s; best = c[0]; } });
    return best;
  }
  function quoteText(q) { return q.text + (q.source ? '\n— ' + q.source : ''); }

  function hl(text, terms) { // הדגשת מילות החיפוש
    var words = terms.filter(function (w) { return w.length > 1; });
    if (!words.length) return [text];
    var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    return text.split(re).map(function (part, i) { return i % 2 ? h('mark', { text: part }) : part; });
  }
  function quoteCard(q, daily, terms) {
    return h('article', { class: 'quote', 'data-q': q.id }, [
      h('p', { class: 't' + (q.text.length > 150 ? ' long' : '') }, hl(q.text, terms || [])),
      q.source ? h('p', { class: 's' }, hl(q.source, terms || [])) : null,
      h('div', { class: 'qacts' }, [
        h('span', { class: 'tag', text: daily ? 'משפט היום' : q.topic }),
        iconBtn('star', q.fav ? 'הסרה מהמועדפים' : 'הוספה למועדפים', function () { queue({ type: 'quoteFav', id: q.id, on: q.fav ? 0 : 1 }); }, { class: 'iconb' + (q.fav ? ' on' : ''), 'aria-pressed': q.fav ? 'true' : 'false' }),
        iconBtn('share', 'שיתוף', function () { shareText(quoteText(q)); }),
        iconBtn('edit', 'עריכה', function () { openSheet(quoteForm(q.id)); })
      ])
    ]);
  }
  function viewQuotes(hero, el) {
    hero.appendChild(h('h1', { text: 'משפטי ההשראה שלי' }));
    hero.appendChild(h('p', { class: 'sub', text: V.quotes.length ? V.quotes.length + ' משפטים' : 'האוסף עוד ריק' }));
    var cnt = {}, favs = 0;
    V.quotes.forEach(function (q) { cnt[q.topic] = (cnt[q.topic] || 0) + 1; if (q.fav) favs++; });
    if (S.topic && S.topic !== '*' && !cnt[S.topic]) S.topic = '';
    var opts = [['', 'הכל', V.quotes.length]];
    if (favs || S.topic === '*') opts.push(['*', '★ מועדפים', favs]);
    TNAMES.forEach(function (t) { if (cnt[t]) opts.push([t, t, cnt[t]]); });
    var bar = h('div', { class: 'chips scrollx' }, opts.map(function (o) {
      return h('button', { class: 'opt' + (S.topic === o[0] ? ' on' : ''), type: 'button', 'data-topic': o[0], 'aria-pressed': S.topic === o[0] ? 'true' : 'false', onclick: function () { S.topic = o[0]; S.shown = 40; S.barX = bar.scrollLeft; render(); } }, [o[1], h('span', { class: 'c', text: String(o[2]) })]);
    }));
    el.appendChild(bar);
    bar.scrollLeft = S.barX || 0;
    var terms = norm(S.q).split(/\s+/).filter(Boolean);
    var list = V.quotes.filter(function (q) {
      if (S.topic === '*' ? !q.fav : S.topic && q.topic !== S.topic) return false;
      var hay = norm(q.text + ' ' + q.source + ' ' + q.topic);
      return terms.every(function (w) { return hay.indexOf(w) >= 0; });
    }).sort(function (a, b) { return b.at - a.at; });
    el.appendChild(h('div', { class: 'qhead' }, [
      h('span', { class: 'small', text: terms.length ? (list.length === 1 ? 'תוצאה אחת' : list.length + ' תוצאות') : 'החדשים קודם' }),
      h('span', null, [
        list.length > 1 ? h('button', { class: 'linkb', type: 'button', text: 'משפט אקראי', style: 'margin-inline-end:16px', onclick: function () { openSheet(randomSheet(list)); } }) : null,
        h('button', { class: 'linkb', type: 'button', text: 'ייבוא מוואטסאפ', onclick: function () { openSheet(importSheet()); } })
      ])
    ]));
    if (!list.length) el.appendChild(h('div', { class: 'empty' }, [h('h2', { text: V.quotes.length ? 'לא נמצאו משפטים' : 'עוד אין משפטים' }), h('p', { text: V.quotes.length ? 'נסה מילה אחרת או נושא אחר.' : 'אפשר להוסיף משפט, לצלם אותו מתוך ספר או לייבא הודעות מוואטסאפ.' })]));
    list.slice(0, S.shown).forEach(function (q) { el.appendChild(quoteCard(q, false, terms)); });
    if (list.length > S.shown) el.appendChild(h('button', { class: 'btn sec2 block', style: 'margin-top:16px', type: 'button', text: 'עוד משפטים', onclick: function () { S.shown += 40; render(); } }));
  }
  function randomSheet(list) {
    var pick = function (not) { var l = list.filter(function (q) { return q.id !== not; }); return (l[Math.floor(Math.random() * l.length)] || list[0]).id; };
    var id = pick('');
    var fn = function (el) {
      sheetHead(el, 'משפט אקראי');
      var q = quoteById(id);
      if (q) el.appendChild(quoteCard(q));
      el.appendChild(h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', text: 'משפט אחר', onclick: function () { id = pick(id); refreshSheet(true); } })));
    };
    fn.live = true;
    return fn;
  }
  function topicSelect(v, auto) {
    var s = h('select', { 'aria-label': 'נושא' }, [auto ? h('option', { value: '', text: 'בחירה אוטומטית לפי המילים' }) : null].concat(TNAMES.map(function (t) { return h('option', { value: t, text: t }); })));
    s.value = v || '';
    return s;
  }
  function quoteForm(id, preset) {
    var q = id ? quoteById(id) : null, p = preset || {};
    return function (el) {
      sheetHead(el, q ? 'עריכת משפט' : 'משפט חדש');
      var t = h('textarea', { class: 'serif', id: 'qT', rows: 4, maxlength: 2000 }), s = h('input', { type: 'text', id: 'qS', maxlength: 200, value: q ? q.source : p.source || '', placeholder: 'לא חובה' });
      t.value = q ? q.text : p.text || '';
      var c = topicSelect(q ? q.topic : '', !q), err = h('p', { class: 'err hidden', role: 'alert' });
      c.id = 'qC';
      if (!q) el.appendChild(photoBar(function (r) { t.value = r.text; if (r.source) s.value = r.source; err.classList.add('hidden'); }));
      add(el, [
        h('div', { class: 'field' }, [h('label', { class: 'lbl', for: 'qT', text: 'המשפט' }), t]),
        h('div', { class: 'field' }, [h('label', { class: 'lbl', for: 'qS', text: 'מי אמר או מאיפה' }), s]),
        h('div', { class: 'field' }, [h('label', { class: 'lbl', for: 'qC', text: 'נושא' }), c]), err,
        h('div', { class: 'actions sticky' }, h('button', { class: 'btn', type: 'button', id: 'qSave', text: q ? 'שמירה' : 'הוספת המשפט', onclick: function () {
          var text = t.value.replace(/\s*\n\s*/g, '\n').trim();
          var dup = V.quotes.some(function (x) { return norm(x.text) === norm(text) && (!q || x.id !== q.id); });
          var bad = !text ? 'צריך לכתוב את המשפט.' : dup ? 'המשפט הזה כבר קיים באוסף.' : '';
          err.textContent = bad; err.classList.toggle('hidden', !bad);
          if (bad) return;
          var topic = c.value || guess(text);
          queue({ type: 'quoteSave', q: { id: q ? q.id : rid(), text: text, source: s.value.trim(), topic: topic, at: q ? q.at : Date.now() } });
          closeSheet();
          toast(q ? 'נשמר ✓' : 'נוסף לנושא "' + topic + '" ✓');
        } }))
      ]);
      if (q) el.appendChild(h('button', { class: 'danger', type: 'button', text: 'מחיקת המשפט', onclick: function () {
        closeAll();
        queue({ type: 'quoteDel', id: q.id });
        toast('המשפט נמחק', 'ביטול', function () { queue({ type: 'quoteSave', q: q }); });
      } }));
    };
  }

  // ---------------------------------------------------------------- צילום משפט מתוך טקסט
  var lastOcr = ''; // הטקסט מהצילום האחרון, כדי לסמן ממנו עוד משפט בלי לצלם שוב
  /** כפתורי הצילום. fill מקבל את המשפט שסומן: {text, source} */
  function photoBar(fill, opts) {
    opts = opts || {};
    var pickFile = function (name, text, camera, cls) {
      var f = h('input', { type: 'file', accept: 'image/*', capture: camera ? 'environment' : null, class: 'hidden', 'data-photo': camera ? 'camera' : 'file' });
      f.addEventListener('change', function () { var file = f.files[0]; f.value = ''; if (file) openSheet(photoSheet(file, fill, opts)); });
      return [h('button', { class: cls, type: 'button', onclick: function () {
        if (navigator.onLine === false) { toast('לזיהוי הטקסט צריך אינטרנט'); return; }
        f.click();
      } }, [icon(name), text]), f];
    };
    var phone = IS_ANDROID || IS_IOS;
    return h('div', { class: 'photobar' }, [
      h('div', { class: 'actions' }, [phone ? pickFile('camera', 'צילום דף', true, 'btn sec2') : null, pickFile('image', phone ? 'תמונה מהגלריה' : 'מתוך תמונה', false, 'btn sec2')]),
      lastOcr ? h('button', { class: 'linkb', type: 'button', text: opts.note ? 'טקסט נוסף מהצילום האחרון' : 'סימון משפט נוסף מהצילום האחרון', onclick: function () { openSheet(photoSheet(null, fill, opts)); } }) : null
    ]);
  }
  function canvas(w, ht) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(ht)); return c; }
  function loadPhoto(file) {
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 2200 / Math.max(im.naturalWidth, im.naturalHeight)), c = canvas(im.naturalWidth * k, im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c);
      };
      im.onerror = function () { URL.revokeObjectURL(url); bad(new Error('bad_image')); };
      im.src = url;
    });
  }
  /** בכמה מעלות הדף עקום. מחפש את הזווית שבה הנקודות הכהות מסתדרות הכי טוב בשורות. */
  function tilt(c) {
    var k = Math.min(1, 700 / Math.max(c.width, c.height)), s = canvas(c.width * k, c.height * k), w = s.width, ht = s.height, x, y, i;
    var g = s.getContext('2d', { willReadFrequently: true });
    g.drawImage(c, 0, 0, w, ht);
    var d = g.getImageData(0, 0, w, ht).data, v = new Uint8Array(w * ht), I = new Float64Array((w + 1) * (ht + 1)), W = w + 1, r = 10, px = [], py = [];
    for (y = 0; y < ht; y++) for (x = 0, i = 0; x < w; x++) {
      var o = (y * w + x) * 4, l = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2];
      v[y * w + x] = l; i += l; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + i;
    }
    for (y = r; y < ht - r; y++) for (x = r; x < w - r; x++) { // כהה ביחס לסביבה, כדי שצל על הדף לא יבלבל
      var m = (I[(y + r + 1) * W + x + r + 1] - I[(y - r) * W + x + r + 1] - I[(y + r + 1) * W + x - r] + I[(y - r) * W + x - r]) / ((2 * r + 1) * (2 * r + 1));
      if (v[y * w + x] < m - 14) { px.push(x - w / 2); py.push(y - ht / 2); }
    }
    if (px.length < 200) return 0;
    var step = Math.ceil(px.length / 30000), off = Math.ceil(Math.sqrt(w * w + ht * ht) / 2) + 2;
    var score = function (deg) {
      var a = deg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), H = new Float64Array(off * 2), t = 0, j;
      for (j = 0; j < px.length; j += step) H[Math.round(py[j] * cs - px[j] * sn) + off]++;
      for (j = 0; j < H.length; j++) t += H[j] * H[j];
      return t;
    };
    var best = 0, base = score(0), top = base, deg, z;
    for (deg = -12; deg <= 12; deg += 0.5) { z = score(deg); if (z > top) { top = z; best = deg; } }
    var mid = best;
    for (deg = mid - 0.4; deg <= mid + 0.4; deg += 0.1) { z = score(deg); if (z > top) { top = z; best = deg; } }
    return Math.abs(best) >= 0.4 && top > base * 1.03 ? Math.round(best * 10) / 10 : 0;
  }
  /** דף עקום מבלבל את סדר השורות בזיהוי, ולכן מיישרים לפני השליחה. */
  function upright(c) {
    var deg = tilt(c);
    if (!deg) return c;
    var a = deg * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)), o = canvas(c.width * cs + c.height * sn, c.width * sn + c.height * cs), g = o.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height);
    g.translate(o.width / 2, o.height / 2); g.rotate(-a); g.drawImage(c, -c.width / 2, -c.height / 2);
    return o;
  }
  /** המילים שסומנו הופכות למשפט. שורה שמתחילה במקף, בסוף הקטע או מיד אחריו, היא המקור. */
  function markedQuote(words, a, b) {
    var L = [], src = '', dash = /^[-–—]/;
    words.slice(a, b + 1).forEach(function (w) { var l = L[L.length - 1]; if (l && l.n === w.line) l.t.push(w.t); else L.push({ n: w.line, t: [w.t] }); });
    if (L.length > 1 && dash.test(L[L.length - 1].t[0])) src = L.pop().t.join(' ');
    else {
      var nx = words[b + 1];
      if (nx && nx.line !== words[b].line && dash.test(nx.t)) { var t = words.filter(function (w) { return w.line === nx.line; }); if (t.length <= 8) src = t.map(function (w) { return w.t; }).join(' '); }
    }
    return { text: cleanQ(L.map(function (l) { return l.t.join(' '); }).join(' ')).replace(/[,;:]+$/, ''), source: src.replace(/^[-–—\s]+/, '').replace(/[.,\s]+$/, '') };
  }
  /** טקסט ארוך מהצילום: שורות נשמרות, ושורה ריקה בזיהוי נשארת מעבר פסקה. */
  function markedText(words, a, b) {
    var out = '', prev = -1;
    words.slice(a, b + 1).forEach(function (w) {
      out += prev < 0 ? w.t : w.line === prev ? ' ' + w.t : (w.line - prev > 1 ? '\n\n' : '\n') + w.t;
      prev = w.line;
    });
    return { text: out, source: '' };
  }
  /** קורא את התמונה, ואז מסמנים בנגיעה את המילה הראשונה והאחרונה של המשפט. בלי קובץ: הטקסט מהצילום האחרון. */
  function photoSheet(file, fill, opts) {
    opts = opts || {};
    return function (el) {
      sheetHead(el, opts.note ? 'סימון הטקסט' : 'סימון המשפט');
      var body = h('div'), pic = null;
      el.appendChild(body);
      if (file) load(); else choose(lastOcr);
      function load() {
        var st = h('p', { class: 'help', role: 'status', id: 'ocrStatus', text: 'קורא את הטקסט מהתמונה. זה לוקח כ-10 שניות.' }), box = h('div', { class: 'shot' });
        add(clear(body), [box, st]);
        (pic ? Promise.resolve(pic) : loadPhoto(file).then(function (c) { pic = upright(c); return pic; })).then(function (c) {
          box.appendChild(c);
          return api('ocr', { img: c.toDataURL('image/jpeg', 0.85).split(',')[1] }, 90000);
        }).then(function (r) {
          if (r.ok) { lastOcr = r.text; choose(r.text); } else fail(errText(r));
        }, function (e) { fail(ERR[e && e.message] || 'שגיאה: ' + ((e && e.message) || e)); });
      }
      function fail(msg) {
        add(clear(body), [h('p', { class: 'err', role: 'alert', text: msg }), h('div', { class: 'actions' }, [
          pic ? h('button', { class: 'btn', type: 'button', text: 'ניסיון נוסף', onclick: load }) : null,
          h('button', { class: 'btn sec2', type: 'button', text: 'חזרה', onclick: closeSheet })
        ])]);
      }
      function choose(text) {
        var words = [], a = -1, b = -1;
        text.split('\n').forEach(function (l, i) { l.split(' ').filter(Boolean).forEach(function (t) { words.push({ t: t, line: i }); }); });
        var tip = h('p', { class: 'tip', role: 'status', id: 'ocrTip' });
        var next = h('button', { class: 'btn', type: 'button', id: 'ocrNext', text: 'המשך', onclick: function () { fill(opts.note ? markedText(words, a, b) : markedQuote(words, a, b)); closeSheet(); } });
        var paras = [], cur = -1;
        words.forEach(function (w, i) {
          if (w.line !== cur) { cur = w.line; paras.push(h('p')); }
          w.el = h('button', { class: 'w', type: 'button', text: w.t, onclick: function () {
            if (a < 0 || b >= 0) { a = i; b = -1; } else if (i < a) { b = a; a = i; } else b = i;
            paint();
          } });
          paras[paras.length - 1].appendChild(w.el);
        });
        add(clear(body), [tip, h('div', { class: 'words' }, paras), h('div', { class: 'actions sticky' }, [next, h('button', { class: 'btn sec2', type: 'button', text: 'לסמן הכול', onclick: function () { a = 0; b = words.length - 1; paint(); } })])]);
        if (opts.note && words.length) { a = 0; b = words.length - 1; }
        paint();
        function paint() {
          var end = b < 0 ? a : b;
          words.forEach(function (w, i) { w.el.className = 'w' + (a >= 0 && i >= a && i <= end ? ' in' : '') + (i === a ? ' st' : '') + (a >= 0 && i === end ? ' en' : ''); });
          tip.textContent = opts.note && a === 0 && b === words.length - 1 ? 'כל הטקסט מסומן. כדי לקחת רק חלק, גע במילה הראשונה.' : a < 0 ? 'גע במילה הראשונה של המשפט.' : b < 0 ? 'עכשיו גע במילה האחרונה.' : 'מסומן ✓ כדי לשנות, גע שוב במילה הראשונה.';
          next.disabled = b < 0;
        }
      }
    };
  }

  // ---------------------------------------------------------------- ייבוא מוואטסאפ
  var H1 = /^\[?(\d{1,4}[./-]\d{1,2}[./-]\d{2,4}),?\s+(\d{1,2}:\d{2})(?::\d{2})?(?:\s?[AaPp]\.?[Mm]\.?)?\]?\s*[-–]?\s*([^:\n]{1,40}?):\s?(.*)$/;
  var H2 = /^\[(\d{1,2}:\d{2})(?::\d{2})?,\s*(\d{1,4}[./-]\d{1,2}[./-]\d{2,4})\]\s*([^:\n]{1,40}?):\s?(.*)$/;
  var JUNK = /^(<?\s*(המדיה (לא נכללה|הושמטה)|media omitted|הודעה זו נמחקה|this message was deleted|ההודעה נמחקה)\s*>?|<?\s*ההודעה נערכה\s*>?)$/i;
  /** מפרק טקסט שהועתק מוואטסאפ להודעות, בלי תאריכים, שעות ושמות. */
  function waMessages(raw) {
    raw = raw.replace(/[‎‏‪-‮]/g, '').replace(/\r/g, '');
    var out = [], cur = null, heads = 0;
    raw.split('\n').forEach(function (l) {
      var m = l.match(H1) || l.match(H2);
      if (m) { heads++; cur = [m[4]]; out.push(cur); } else if (cur) cur.push(l); else { cur = [l]; out.push(cur); }
    });
    if (!heads) {
      out = raw.split(/\n\s*\n/).map(function (b) { return b.split('\n'); });
      if (out.length === 1) out = out[0].length <= 3 && /^[-–—(]/.test((out[0][out[0].length - 1] || '').trim()) ? out : out[0].map(function (l) { return [l]; });
    }
    return out.map(function (m) { return m.map(function (x) { return x.trim(); }).filter(function (x) { return x && !JUNK.test(x); }).join('\n'); })
      .filter(function (m) { return m && !/^https?:\/\/\S+$/.test(m); });
  }
  function cleanQ(t) { return t.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '').replace(/^["“”״„*_]+|["“”״„*_]+$/g, '').replace(/\s+/g, ' ').trim(); }
  /** מפריד בין המשפט לבין המקור (שורה אחרונה קצרה, אחרי מקף, או בסוגריים). */
  function parseQuote(msg) {
    var ls = msg.split('\n').filter(Boolean), t, s = '';
    if (!ls.length) return null;
    var last = ls[ls.length - 1];
    if (ls.length > 1 && (/^[-–—(]/.test(last) || last.split(/\s+/).length <= 5)) { s = last.replace(/^[-–—(\s]+|[)\s]+$/g, ''); t = ls.slice(0, -1).join(' '); }
    else t = ls.join(' ');
    if (!s) {
      var m = t.match(/^(.*\S)\s+[—–-]\s+([^—–-]{2,60})$/) || t.match(/^(.*\S)\s*\(([^()]{2,60})\)\s*$/);
      if (m) { t = m[1]; s = m[2].trim(); }
    }
    t = cleanQ(t);
    return t ? { text: t, source: s, topic: guess(t) } : null;
  }
  function importSheet() {
    return function (el) {
      sheetHead(el, 'ייבוא מוואטסאפ');
      add(el, h('ol', { class: 'help', style: 'padding-inline-start:22px' }, [
        h('li', { text: 'בוואטסאפ: לחיצה ארוכה על הודעה, ואז סימון כל ההודעות הרצויות.' }),
        h('li', { text: 'לחיצה על סמל ההעתקה בשורה העליונה.' }),
        h('li', { text: 'כאן: לחיצה ארוכה בתיבה ואז "הדבקה".' })
      ]));
      var ta = h('textarea', { rows: 6, 'aria-label': 'ההודעות', placeholder: 'התאריכים, השעות והשמות יוסרו לבד', id: 'waText' });
      var out = h('div'), file = h('input', { type: 'file', accept: '.txt,text/plain', class: 'hidden' });
      file.addEventListener('change', function () { var f = file.files[0]; if (f) f.text().then(function (t) { ta.value = t; read(); }); file.value = ''; });
      add(el, [ta, h('div', { class: 'actions' }, [
        h('button', { class: 'btn', type: 'button', id: 'waRead', text: 'חילוץ המשפטים', onclick: read }),
        h('button', { class: 'btn sec2', type: 'button', text: 'מקובץ צ׳אט', onclick: function () { file.click(); } })
      ]), file, out]);
      function read() {
        clear(out);
        var have = {}, R = waMessages(ta.value).map(parseQuote).filter(Boolean);
        V.quotes.forEach(function (q) { have[norm(q.text)] = 1; });
        R.forEach(function (r) { var k = norm(r.text); r.dup = !!have[k]; r.on = !r.dup; have[k] = 1; });
        if (!R.length) { toast('לא נמצאו משפטים בטקסט'); return; }
        var dups = R.filter(function (r) { return r.dup; }).length;
        var btn = h('button', { class: 'btn', type: 'button', id: 'waAdd', onclick: function () {
          var now = Date.now(), list = R.filter(function (r) { return r.on && r.text.trim(); }).map(function (r, i) { return { id: rid(), text: r.text.trim(), source: r.source.trim(), topic: r.topic, at: now + i, by: 'whatsapp' }; });
          for (var i = 0; i < list.length; i += 100) queue({ type: 'quoteAdd', list: list.slice(i, i + 100) });
          closeSheet();
          toast('נוספו ' + list.length + ' משפטים ✓');
        } });
        var upd = function () { var n = R.filter(function (r) { return r.on; }).length; btn.textContent = n === 1 ? 'הוספת משפט אחד' : 'הוספת ' + n + ' משפטים'; btn.disabled = !n; };
        add(out, [
          h('div', { class: 'sec' }, h('h2', { text: R.length === 1 ? 'נמצא משפט אחד' : 'נמצאו ' + R.length + ' משפטים' })),
          h('p', { class: 'help', style: 'margin:0 0 12px', text: 'בדוק ותקן לפני ההוספה.' + (dups ? ' ' + dups + ' כבר קיימים באוסף ולכן לא מסומנים.' : '') }),
          h('div', { class: 'list' }, R.map(function (r) {
            var t = h('textarea', { class: 'serif', rows: 2, 'aria-label': 'המשפט', oninput: function () { r.text = t.value; } }), s = h('input', { type: 'text', placeholder: 'מקור', 'aria-label': 'מקור', value: r.source, oninput: function () { r.source = s.value; } }), c = topicSelect(r.topic);
            t.value = r.text;
            c.addEventListener('change', function () { r.topic = c.value; });
            var box = h('div', { class: 'rc' + (r.on ? '' : ' off') }, [h('div', { class: 'row' }, h('label', null, [check(r.on, function (v) { r.on = v; box.classList.toggle('off', !v); upd(); }), r.dup ? 'כבר קיים באוסף' : 'להוסיף'])), t, s, c]);
            return box;
          })),
          h('div', { class: 'actions sticky' }, btn)
        ]);
        upd();
        out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
  }
  function copyText(t, msg) {
    return navigator.clipboard.writeText(t).then(function () { toast(msg || 'הועתק ✓'); }, function () { toast('ההעתקה לא הצליחה'); });
  }
  function shareText(t) {
    if (navigator.share) navigator.share({ text: t }).catch(function (e) { if (e && e.name !== 'AbortError') copyText(t); });
    else copyText(t);
  }

  // ================================================================ מחברת
  function ymdOf(ms) { var d = new Date(Number(ms) || Date.now()); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function noteTitle(n) { return n.title || (n.body || '').split('\n')[0].slice(0, 90) || 'ללא כותרת'; }
  function noteBody(n) { return n.title ? n.body || '' : (n.body || '').split('\n').slice(1).join('\n').replace(/^\s+/, ''); }
  /** כל הנושאים: הרשימה שנשמרה, ועוד נושאים שמופיעים ברשומות. */
  function topicsAll() {
    var l = V.settings.noteTopics.slice();
    V.notes.forEach(function (n) { if (n.topic && l.indexOf(n.topic) < 0) l.push(n.topic); });
    return l;
  }
  function realTopic(t) { return ['', '*', '-'].indexOf(t || '') < 0; }
  function notePreview(n, terms) {
    var ls = noteBody(n).split('\n').filter(function (l) { return l.trim(); });
    if (terms.length) { var i = ls.findIndex(function (l) { var x = norm(l); return terms.some(function (w) { return x.indexOf(w) >= 0; }); }); if (i > 0) ls = ['…'].concat(ls.slice(i)); }
    return ls.slice(0, 4).join('\n');
  }
  function noteCard(n, terms) {
    var pv = notePreview(n, terms);
    return h('button', { class: 'nbcard', type: 'button', 'data-n': n.id, onclick: function () { openSheet(noteView(n.id)); } }, [
      h('span', { class: 'nbt' }, [n.pin ? h('span', { class: 'pin', title: 'מסומנת בכוכב', text: '★ ' }) : null].concat(hl(noteTitle(n), terms))),
      pv ? h('span', { class: 'nbp' }, hl(pv, terms)) : null,
      h('span', { class: 'nbm', text: (n.topic || 'ללא נושא') + ' · ' + LG.hebText(ymdOf(n.at)) })
    ]);
  }
  function viewNotes(hero, el) {
    var all = V.notes, cnt = {}, pins = 0, none = 0;
    hero.appendChild(h('h1', { text: 'המחברת שלי' }));
    hero.appendChild(h('p', { class: 'sub', text: all.length ? (all.length === 1 ? 'רשומה אחת' : all.length + ' רשומות') : 'המחברת עוד ריקה' }));
    if (!all.length) {
      el.appendChild(h('div', { class: 'empty' }, [h('h2', { text: 'כאן כותבים דברים חשובים' }), h('p', { text: 'תובנות, החלטות, דברי תורה, רעיונות: כל מה שארוך ממשפט וחשוב לשמור. כל רשומה מקבלת נושא.' }), h('button', { class: 'btn', type: 'button', text: '+ רשומה ראשונה', onclick: function () { openSheet(noteForm()); } })]));
      return;
    }
    all.forEach(function (n) { if (n.topic) cnt[n.topic] = (cnt[n.topic] || 0) + 1; else none++; if (n.pin) pins++; });
    var tl = topicsAll();
    if ((S.ntopic === '*' && !pins) || (S.ntopic === '-' && !none) || (realTopic(S.ntopic) && !cnt[S.ntopic])) S.ntopic = '';
    var opts = [['', 'הכל', all.length]];
    if (pins) opts.push(['*', '★ מסומנות', pins]);
    tl.forEach(function (t) { if (cnt[t]) opts.push([t, t, cnt[t]]); });
    if (none && none < all.length) opts.push(['-', 'ללא נושא', none]);
    var bar = h('div', { class: 'chips scrollx' }, opts.map(function (o) {
      return h('button', { class: 'opt' + (S.ntopic === o[0] ? ' on' : ''), type: 'button', 'data-ntopic': o[0], 'aria-pressed': S.ntopic === o[0] ? 'true' : 'false', onclick: function () { S.ntopic = o[0]; S.nshown = 30; S.nbarX = bar.scrollLeft; render(); } }, [o[1], h('span', { class: 'c', text: String(o[2]) })]);
    }));
    el.appendChild(bar);
    bar.scrollLeft = S.nbarX || 0;
    var terms = norm(S.nq).split(/\s+/).filter(Boolean);
    var list = all.filter(function (n) {
      if (S.ntopic === '*' ? !n.pin : S.ntopic === '-' ? n.topic : S.ntopic && n.topic !== S.ntopic) return false;
      var hay = norm(n.title + ' ' + n.body + ' ' + n.topic);
      return terms.every(function (w) { return hay.indexOf(w) >= 0; });
    }).sort(function (x, y) { return (y.pin || 0) - (x.pin || 0) || y.at - x.at; });
    el.appendChild(h('div', { class: 'qhead' }, [
      h('span', { class: 'small', text: terms.length ? (list.length === 1 ? 'תוצאה אחת' : list.length + ' תוצאות') : 'החדשות קודם' }),
      h('button', { class: 'linkb', type: 'button', text: 'ניהול נושאים', onclick: function () { openSheet(topicsSheet()); } })
    ]));
    if (!list.length) el.appendChild(h('div', { class: 'empty' }, [h('h2', { text: 'לא נמצאו רשומות' }), h('p', { text: 'נסה מילה אחרת או נושא אחר.' })]));
    list.slice(0, S.nshown).forEach(function (n) { el.appendChild(noteCard(n, terms)); });
    if (list.length > S.nshown) el.appendChild(h('button', { class: 'btn sec2 block', style: 'margin-top:16px', type: 'button', text: 'עוד רשומות', onclick: function () { S.nshown += 30; render(); } }));
  }
  /** קריאה של רשומה אחת. */
  function noteView(id) {
    var fn = function (el) {
      var n = noteById(id);
      if (!n) { sheetHead(el, 'הרשומה כבר לא קיימת'); return; }
      sheetHead(el, noteTitle(n));
      var upd = n.up && ymdOf(Date.parse(n.up)) !== ymdOf(n.at) ? ' · עודכן ' + LG.hebText(ymdOf(Date.parse(n.up))) : '';
      el.appendChild(h('p', { class: 'nbmeta', text: (n.pin ? '★ ' : '') + (n.topic || 'ללא נושא') + ' · ' + LG.hebText(ymdOf(n.at)) + upd }));
      var body = noteBody(n);
      if (body) el.appendChild(h('div', { class: 'nbbody serif', id: 'nbBody', text: body }));
      el.appendChild(h('div', { class: 'actions' }, [
        h('button', { class: 'btn', type: 'button', id: 'nEdit', text: 'עריכה', onclick: function () { openSheet(noteForm(id)); } }),
        h('button', { class: 'btn sec2', type: 'button', id: 'nPin', text: n.pin ? 'הסרת הכוכב' : '★ סימון בכוכב', onclick: function () { queue({ type: 'notePin', id: id, on: n.pin ? 0 : 1 }); } }),
        h('button', { class: 'btn sec2', type: 'button', text: 'שיתוף', onclick: function () { shareText(noteTitle(n) + (body ? '\n\n' + body : '')); } })
      ]));
    };
    fn.live = true;
    return fn;
  }
  /** בחירת נושא, כולל הוספת נושא חדש תוך כדי כתיבה. */
  function topicPicker(cur, onPick) {
    var box = h('div', { class: 'field' }), sel = cur || '';
    function draw() {
      clear(box);
      var list = topicsAll();
      if (sel && list.indexOf(sel) < 0) list = list.concat([sel]);
      var opt = function (v, label) { return h('button', { class: 'opt' + (sel === v ? ' on' : ''), type: 'button', 'data-nt': v, 'aria-pressed': sel === v ? 'true' : 'false', text: label, onclick: function () { sel = v; onPick(v); draw(); } }); };
      var inp = h('input', { type: 'text', id: 'nNewTopic', maxlength: 40, placeholder: 'שם הנושא', 'aria-label': 'שם הנושא החדש', enterkeyhint: 'done' });
      var form = h('div', { class: 'newtopic hidden' }, [inp, h('button', { class: 'btn sec2', type: 'button', id: 'nAddTopic', text: 'הוספה', onclick: addT }) ]);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addT(); } });
      function addT() {
        var t = inp.value.replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!t) { inp.focus(); return; }
        if (topicsAll().indexOf(t) < 0) queue({ type: 'settings', set: { noteTopics: V.settings.noteTopics.concat([t]) } });
        sel = t; onPick(t); draw();
      }
      add(box, [h('span', { class: 'lbl', text: 'נושא' }), h('div', { class: 'chips' }, list.map(function (t) { return opt(t, t); }).concat([opt('', 'ללא נושא'),
        h('button', { class: 'opt add', type: 'button', id: 'nTopicNew', text: '+ נושא חדש', onclick: function () { form.classList.remove('hidden'); inp.focus(); } })])), form]);
    }
    draw();
    return box;
  }
  /** כתיבה ועריכה. מה שנכתב נשמר במכשיר תוך כדי, כדי שלא ילך לאיבוד אם החלון נסגר. */
  function noteForm(id) {
    var n = id ? noteById(id) : null, key = id || 'new';
    return function (el) {
      sheetHead(el, n ? 'עריכת רשומה' : 'רשומה חדשה');
      var base = { title: n ? n.title : '', body: n ? n.body : '', topic: n ? n.topic : realTopic(S.ntopic) ? S.ntopic : '' };
      var d = sget('ndraft', null);
      if (d && (d.key !== key || (d.title === base.title && d.body === base.body && d.topic === base.topic))) d = null;
      var cur = Object.assign({}, d || base), dT = 0;
      var ti = h('input', { type: 'text', id: 'nT', maxlength: 120, placeholder: 'לא חובה', value: cur.title, oninput: keep });
      var ta = h('textarea', { class: 'serif nbta', id: 'nB', rows: 10, maxlength: 45000, oninput: keep });
      ta.value = cur.body;
      var err = h('p', { class: 'err hidden', role: 'alert' });
      var holder = h('div');
      function keep() {
        cur.title = ti.value; cur.body = ta.value;
        clearTimeout(dT);
        dT = setTimeout(function () {
          if (cur.title === base.title && cur.body === base.body && cur.topic === base.topic) sdel('ndraft');
          else sset('ndraft', { key: key, title: cur.title, body: cur.body, topic: cur.topic });
        }, 300);
      }
      // השדה בגובה קבוע שנכנס בחלק הגלוי (מעל המקלדת), והגלילה בתוכו. שדה שגדל תוך כדי הקלדה מקפיץ את המסך ומסתיר את הסמן.
      function fitTa() { var hh = $('sheetWrap').clientHeight || window.innerHeight; ta.style.height = Math.max(150, Math.round(hh * 0.94 - 175)) + 'px'; }
      function reveal() { // השדה מתחיל בראש החלק הגלוי
        var box = $('sheetBox'), top = bodyField.getBoundingClientRect().top - box.getBoundingClientRect().top;
        if (Math.abs(top - 4) > 2) box.scrollTop += top - 4;
      }
      ta.addEventListener('focus', function () { fitTa(); reveal(); setTimeout(function () { if (document.activeElement === ta) { fitTa(); reveal(); } }, 350); });
      S.onFit = function (why) { if (!ta.isConnected) return; fitTa(); if (document.activeElement === ta && why !== 'scroll') reveal(); }; // גם כשהמקלדת נפתחת שוב בלי לצאת מהשדה
      function picker() { clear(holder).appendChild(topicPicker(cur.topic, function (t) { cur.topic = t; keep(); })); }
      picker();
      if (d) el.appendChild(h('div', { class: 'tipcard', id: 'nDraft' }, [h('span', { class: 'go', text: 'שוחזר טקסט שלא נשמר בפעם הקודמת.' }), h('button', { class: 'linkb', type: 'button', text: 'ביטול', style: 'padding-inline-end:10px', onclick: function (e) {
        cur = Object.assign({}, base); ti.value = cur.title; ta.value = cur.body; picker(); sdel('ndraft'); e.currentTarget.parentNode.remove();
      } })]));
      el.appendChild(photoBar(function (r) { ta.value = ta.value.trim() ? ta.value.replace(/\s+$/, '') + '\n\n' + r.text : r.text; keep(); }, { note: true }));
      var bodyField = h('div', { class: 'field' }, [h('label', { class: 'lbl', for: 'nB', text: 'הטקסט' }), ta, h('p', { class: 'help', text: 'אפשר גם להכתיב: סמל המיקרופון במקלדת של הטלפון.' })]);
      add(el, [
        h('div', { class: 'field' }, [h('label', { class: 'lbl', for: 'nT', text: 'כותרת' }), ti]),
        bodyField,
        holder, err,
        h('div', { class: 'actions sticky' }, h('button', { class: 'btn', type: 'button', id: 'nSave', text: n ? 'שמירה' : 'שמירה במחברת', onclick: function () {
          var title = ti.value.replace(/\s+/g, ' ').trim(), body = ta.value.replace(/\s+$/, '').replace(/^\s*\n/, '');
          err.textContent = title || body.trim() ? '' : 'צריך לכתוב משהו.';
          err.classList.toggle('hidden', !err.textContent);
          if (err.textContent) return;
          clearTimeout(dT); sdel('ndraft');
          queue({ type: 'noteSave', n: { id: n ? n.id : rid(), title: title, body: body, topic: cur.topic, pin: n ? n.pin : 0, at: n ? n.at : Date.now() } });
          closeSheet();
          toast(n ? 'נשמר ✓' : 'נשמר במחברת ✓');
        } }))
      ]);
      if (n) el.appendChild(h('button', { class: 'danger', type: 'button', text: 'מחיקת הרשומה', onclick: function () {
        clearTimeout(dT); sdel('ndraft');
        closeAll();
        queue({ type: 'noteDel', id: n.id });
        toast('הרשומה נמחקה', 'ביטול', function () { queue({ type: 'noteSave', n: n }); });
      } }));
      setTimeout(fitTa, 0);
      return null;
    };
  }
  /** ניהול הנושאים: הוספה, שינוי שם ומחיקה. */
  function topicsSheet() {
    var editing = '';
    var fn = function (el) {
      sheetHead(el, 'נושאי המחברת');
      el.appendChild(h('p', { class: 'help', style: 'margin:0 0 12px', text: 'שינוי שם של נושא מעביר איתו את כל הרשומות שלו. במחיקה, הרשומות עוברות ל"ללא נושא".' }));
      var cnt = {};
      V.notes.forEach(function (n) { if (n.topic) cnt[n.topic] = (cnt[n.topic] || 0) + 1; });
      el.appendChild(h('div', { class: 'list' }, topicsAll().map(function (t) {
        var c = cnt[t] || 0;
        if (editing === t) {
          var inp = h('input', { type: 'text', value: t, maxlength: 40, 'aria-label': 'שם חדש לנושא ' + t, id: 'tRename' });
          var save = function () { var v = inp.value.replace(/\s+/g, ' ').trim().slice(0, 40); editing = ''; if (v && v !== t) queue({ type: 'noteTopic', from: t, to: v }); else refreshSheet(true); };
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
          setTimeout(function () { inp.focus(); }, 0);
          return h('div', { class: 'mrow edit' }, [inp, h('button', { class: 'btn', type: 'button', text: 'שמירה', id: 'tSave', onclick: save }), iconBtn('x', 'ביטול', function () { editing = ''; refreshSheet(true); })]);
        }
        return h('div', { class: 'mrow', 'data-topic-row': t }, [
          h('div', { class: 'b' }, [h('b', { text: t }), h('span', { text: c ? (c === 1 ? 'רשומה אחת' : c + ' רשומות') : 'אין רשומות' })]),
          iconBtn('edit', 'שינוי שם: ' + t, function () { editing = t; refreshSheet(true); }),
          iconBtn('x', 'מחיקת הנושא ' + t, function () {
            if (c && !confirm('למחוק את הנושא "' + t + '"? ' + (c === 1 ? 'רשומה אחת תעבור' : c + ' רשומות יעברו') + ' ל"ללא נושא".')) return;
            queue({ type: 'noteTopic', from: t, to: '' });
          })
        ]);
      })));
      var ni = h('input', { type: 'text', id: 'tNew', maxlength: 40, placeholder: 'נושא חדש', 'aria-label': 'נושא חדש' });
      var addT = function () { var v = ni.value.replace(/\s+/g, ' ').trim().slice(0, 40); if (!v) return; if (topicsAll().indexOf(v) < 0) queue({ type: 'settings', set: { noteTopics: V.settings.noteTopics.concat([v]) } }); };
      ni.addEventListener('keydown', function (e) { if (e.key === 'Enter') addT(); });
      el.appendChild(h('div', { class: 'newtopic' }, [ni, h('button', { class: 'btn sec2', type: 'button', id: 'tAdd', text: 'הוספה', onclick: addT })]));
    };
    fn.live = true;
    return fn;
  }

  // ================================================================ הגדרות
  function settingsSheet() {
    var fn = function (el) {
      var s = V.settings, set = function (o) { queue({ type: 'settings', set: o }); };
      var sw = function (key, text) { return h('div', { class: 'row' }, h('label', null, [check(s[key], function (v) { var o = {}; o[key] = v ? 1 : 0; set(o); }, key), text])); };
      sheetHead(el, 'הגדרות');
      el.appendChild(pushBox());
      el.appendChild(h('div', { class: 'panel' }, [
        h('h2', { text: 'משפט הבוקר' }), sw('quoteOn', 'לשלוח לי משפט לטלפון'),
        s.quoteOn ? [
          h('div', { class: 'field' }, [h('span', { class: 'lbl', text: 'שעה' }), timeSelect(s.quoteTime, function (v) { set({ quoteTime: v }); }).el]),
          h('div', { class: 'field' }, [h('span', { class: 'lbl', text: 'ימים' }), chips(LET.slice(0, 6).map(function (l, i) { return [i, l]; }), s.quoteDays, function (d, on) { set({ quoteDays: V.settings.quoteDays.filter(function (x) { return x !== d; }).concat(on ? [d] : []) }); }, true)]),
          h('div', { class: 'field' }, [h('label', { class: 'lbl', for: 'pool', text: 'מאיפה לבחור' }), (function () {
            var x = h('select', { id: 'pool', onchange: function () { set({ quotePool: x.value }); } }, [h('option', { value: 'all', text: 'מכל האוסף' }), h('option', { value: 'fav', text: 'רק מהמועדפים' })].concat(TNAMES.map(function (t) { return h('option', { value: t, text: 'רק מהנושא: ' + t }); })));
            x.value = s.quotePool;
            return x;
          })()])
        ] : null
      ]));
      el.appendChild(h('div', { class: 'panel' }, [
        h('h2', { text: 'תזכורות נוספות' }),
        h('p', { class: 'help', style: 'margin:0 0 4px', text: 'תזכורת למשימה מסוימת קובעים בתוך המשימה עצמה.' }),
        sw('eveOn', 'תזכורת ערב, רק אם נשארו משימות פתוחות'),
        s.eveOn ? timeSelect(s.eveTime, function (v) { set({ eveTime: v }); }).el : null,
        sw('sumWeek', 'הודעה כשהסיכום השבועי מוכן (יום ראשון)'),
        sw('sumMonth', 'הודעה כשהסיכום החודשי מוכן')
      ]));
      el.appendChild(h('div', { class: 'panel' }, [
        h('h2', { text: 'החודש בסיכום ובלוחות' }),
        chips([['heb', 'חודש עברי'], ['greg', 'חודש לועזי']], s.monthType, function (v) { S.sum.d = ''; set({ monthType: v }); })
      ]));
      var inst = installBox();
      if (inst) el.appendChild(inst);
      el.appendChild(h('div', { class: 'panel' }, [
        h('h2', { text: 'כללי' }),
        h('p', { class: 'help', style: 'margin:0 0 6px', text: 'גרסה ' + APP_VERSION + '. הנתונים שמורים בגיליון פרטי ב-Google Drive שלך, עם גיבוי בכל שבוע.' }),
        h('button', { class: 'linkb', type: 'button', text: 'בדיקת עדכון', onclick: checkForUpdate }), h('br'),
        h('button', { class: 'linkb', type: 'button', text: '🤖 חיבור לעוזר (Claude)', onclick: function () { openSheet(intakeSheet()); } }), h('br'),
        h('button', { class: 'linkb', type: 'button', text: 'העתקת כל המשפטים כטקסט', onclick: function () {
          copyText(TNAMES.map(function (t) { var l = V.quotes.filter(function (q) { return q.topic === t; }); return l.length ? t + '\n' + l.map(function (q) { return '• ' + q.text + (q.source ? ' — ' + q.source : ''); }).join('\n') : ''; }).filter(Boolean).join('\n\n'));
        } }), h('br'),
        h('button', { class: 'linkb', type: 'button', text: 'ניתוק כל המכשירים האחרים', onclick: function (e) {
          var b = e.currentTarget; busy(b, true, 'מנתק…');
          api('logoutOthers', { pushToken: sget('pushToken', '') }).then(function (r) { busy(b, false); toast(r.ok ? (r.n ? 'נותקו ' + r.n + ' מכשירים' : 'אין מכשירים אחרים') : errText(r)); });
        } }), h('br'),
        h('button', { class: 'danger', type: 'button', text: 'יציאה מהמכשיר הזה', onclick: function () {
          if (S.outbox.length) { toast('יש שינויים שעוד לא נשלחו. נסה שוב כשיש רשת.'); flush(); return; }
          api('logout', { pushToken: sget('pushToken', '') });
          wipe(); showLogin();
        } })
      ]));
    };
    fn.live = true;
    return fn;
  }
  /** ההוראות שמעתיקים לעוזר החיצוני (כולל המפתח). */
  function intakeGuide(key) {
    return [
      'הוספת משימה לאפליקציה "צעד יומי" (משימות חוזרות אישיות).',
      'שולחים בקשת POST עם גוף JSON לכתובת:',
      SERVER,
      '',
      'דוגמה ב-curl (עם -L, כי Google מפנה לכתובת אחרת; בלי -X POST):',
      "curl -sL -H 'Content-Type: application/json' -d '{\"action\":\"addTask\",\"key\":\"" + key + "\",\"title\":\"לימוד דף יומי\",\"freq\":\"daily\",\"remindAt\":\"21:00\"}' '" + SERVER + "'",
      '',
      'שדות:',
      '• action – תמיד "addTask" (חובה)',
      '• key – המפתח הסודי (חובה): ' + key,
      '• title – שם המשימה (חובה, עד 120 תווים)',
      '• note – הערה (לא חובה, עד 1000 תווים)',
      '• icon – סמל אחד, למשל 📖 (לא חובה)',
      '• freq – כל כמה זמן: daily (כל יום, ברירת מחדל) / days (ימים מסוימים) / weekly (פעם בשבוע, בכל יום שנוח) / monthly (פעם בחודש, בכל יום שנוח)',
      '• days – רק ב-days: רשימת ימים, 0=ראשון … 6=שבת. למשל [1,4] = שני וחמישי',
      '• holy – true = גם בשבת ובחג (ב-daily וב-days. ברירת מחדל: לא)',
      '• monthType – רק ב-monthly: heb (חודש עברי) / greg (חודש לועזי)',
      '• remindAt – שעת תזכורת לטלפון, "HH:MM" (לא חובה. בלי זה – בלי תזכורת)',
      '• remindDay – ב-weekly: באיזה יום התזכורת, 0–5 (ברירת מחדל 4 = חמישי). ב-monthly: יום בחודש, 1–30 (ברירת מחדל 20)',
      '• id – מזהה משלך, 6–40 אותיות באנגלית וספרות (לא חובה). שליחה חוזרת עם אותו id לא יוצרת משימה כפולה.',
      '',
      'חשוב: ב"צעד יומי" אין משימה חד-פעמית, תאריך יעד או עדיפות. כל משימה חוזרת לפי freq. משימה חד-פעמית שולחים ל"משימות צוות".',
      '',
      'תשובה כשהצליח: {"ok":true,"id":"…","freq":"daily"}',
      'שגיאה: {"ok":false,"error":"…"}: bad_key, no_title, bad_freq, bad_days, bad_remind, bad_remind_day, bad_id, too_many (יותר מ-30 משימות בשעה), locked.'
    ].join('\n');
  }

  /** חיבור לעוזר חיצוני (למשל Claude) שמוסיף משימות. המפתח מוצג פעם אחת בלבד. */
  function intakeSheet(newKey) {
    return function (el) {
      sheetHead(el, '🤖 חיבור לעוזר (Claude)');
      var ik = S.data.intake || { on: 0 };
      el.appendChild(h('p', { class: 'help', text: 'עוזר חיצוני (למשל Claude) יכול להוסיף משימות ל"צעד יומי" בעזרת מפתח סודי. המשימה נוספת בסוף הרשימה, בדיוק כמו "+" באפליקציה.' }));
      if (newKey) {
        el.appendChild(h('div', { class: 'panel ikbox' }, [
          h('h2', { text: '🔑 המפתח החדש' }),
          h('p', { class: 'ikwarn', text: 'המפתח מוצג רק עכשיו. מעתיקים את ההוראות ומדביקים אצל העוזר. מי שמחזיק את המפתח יכול להוסיף משימות, אז לא שולחים אותו לאף אחד אחר.' }),
          h('div', { class: 'ikkey', text: newKey }),
          h('div', { class: 'actions' }, [
            h('button', { class: 'btn', type: 'button', text: '📋 העתקת ההוראות לעוזר', onclick: function () { copyText(intakeGuide(newKey), 'ההוראות הועתקו ✓ עכשיו מדביקים אותן אצל העוזר'); } }),
            h('button', { class: 'btn sec2', type: 'button', text: '📋 רק המפתח', onclick: function () { copyText(newKey, 'המפתח הועתק ✓'); } })
          ])
        ]));
      } else if (ik.on) {
        el.appendChild(h('p', { class: 'ikon', text: '✅ מחובר. המפתח נוצר ב-' + dmy(ik.at) +
          (ik.count ? ' · נוספו ' + ik.count + ' משימות, האחרונה ב-' + dmy(ik.last) : ' · עוד לא נוספו משימות') }));
      } else {
        el.appendChild(h('p', { class: 'help', text: 'כרגע אין חיבור. לוחצים "יצירת מפתח", ואז מעתיקים את ההוראות לעוזר.' }));
      }
      var gen = h('button', { class: 'btn' + (ik.on ? ' sec2' : ''), type: 'button', text: ik.on ? '🔑 מפתח חדש (הישן יפסיק לעבוד)' : '🔑 יצירת מפתח', onclick: function () {
        if (ik.on && !window.confirm('ליצור מפתח חדש? המפתח הקודם יפסיק לעבוד, וצריך יהיה לתת לעוזר את החדש.')) return;
        busy(gen, true, 'יוצר…');
        api('intakeKey', {}).then(function (r) {
          busy(gen, false);
          if (!r.ok) { if (r.error === 'auth') lostLogin(); else toast(errText(r)); return; }
          take(r);
          replaceSheet(intakeSheet(r.key));
        });
      } });
      var row = [gen];
      if (ik.on) row.push(h('button', { class: 'danger', type: 'button', text: '⛔ ניתוק', onclick: function (e) {
        if (!window.confirm('לנתק את העוזר? המפתח יפסיק לעבוד מיד.')) return;
        var b = e.currentTarget; busy(b, true, 'מנתק…');
        api('intakeKey', { off: true }).then(function (r) {
          busy(b, false);
          if (!r.ok) { if (r.error === 'auth') lostLogin(); else toast(errText(r)); return; }
          take(r);
          replaceSheet(intakeSheet());
          toast('העוזר נותק. המפתח כבר לא עובד.');
        });
      } }));
      el.appendChild(h('div', { class: 'actions' }, row));
    };
  }
  function dmy(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear(); }
  function pushBox() {
    var box = h('div', { class: 'panel' }, h('h2', { text: 'התראות במכשיר הזה' }));
    var p = function (t) { return h('p', { class: 'help', style: 'margin:0 0 10px', text: t }); };
    if (pushHere()) add(box, [p('ההתראות פעילות ✓ בשבת ובחג לא נשלח כלום.'), h('button', { class: 'btn sec2', type: 'button', text: 'שליחת התראת ניסיון', onclick: function (e) {
      var b = e.currentTarget; busy(b, true, 'שולח…');
      api('pushTest').then(function (r) { busy(b, false); toast(r.ok ? 'נשלחה. היא אמורה להגיע תוך כמה שניות.' : errText(r)); });
    } })]);
    else if (!pushSupported()) box.appendChild(p('המכשיר או הדפדפן הזה לא תומכים בהתראות.'));
    else if (Notification.permission === 'denied') box.appendChild(p('ההתראות חסומות. כדי לאפשר: הגדרות הטלפון ← אפליקציות ← "צעד יומי" (או Chrome) ← התראות ← הפעלה, ואז לחזור לכאן.'));
    else add(box, [p('כדי לקבל את משפט הבוקר ותזכורות למשימות.'), h('button', { class: 'btn', type: 'button', text: 'הפעלת התראות', onclick: function (e) { enablePush(e.currentTarget); } })]);
    return box;
  }
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; refreshSheet(); if (!S.token && !L.rid) showLogin(); });
  function installBox() {
    if (standalone()) return null;
    var box = h('div', { class: 'panel' }, h('h2', { text: 'התקנה כאפליקציה' }));
    if (installEvt) box.appendChild(h('button', { class: 'btn block', type: 'button', text: 'התקנת האפליקציה', onclick: function () { var ev = installEvt; ev.prompt(); ev.userChoice.then(function () { installEvt = null; refreshSheet(); }); } }));
    else box.appendChild(h('p', { class: 'help', style: 'margin:0', text: IS_ANDROID ? 'ב-Chrome: שלוש הנקודות למעלה ← "הוספה למסך הבית" ← "התקנה".' : IS_IOS ? 'בספארי: כפתור השיתוף ← "הוסף למסך הבית".' : 'ב-Chrome או ב-Edge: סמל ההתקנה בצד שורת הכתובת.' }));
    return box;
  }

  // ================================================================ התראות (Firebase)
  var FB_VER = '10.14.1', messaging = null;
  function pushSupported() { return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window && !!(CFG.firebase && CFG.firebase.apiKey) && location.protocol === 'https:'; }
  function pushHere() { return pushSupported() && Notification.permission === 'granted' && !!sget('pushToken', ''); }
  function loadScript(src) {
    return new Promise(function (ok, bad) { document.head.appendChild(h('script', { src: src, onload: ok, onerror: function () { bad(new Error('רכיב ההתראות לא נטען')); } })); });
  }
  function registerPush() {
    var base = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
    var load = window.firebase && firebase.messaging ? Promise.resolve() : loadScript(base + 'firebase-app-compat.js').then(function () { return loadScript(base + 'firebase-messaging-compat.js'); });
    return load.then(function () {
      if (!firebase.apps.length) firebase.initializeApp(CFG.firebase);
      if (!messaging) {
        messaging = firebase.messaging();
        messaging.onMessage(function (p) { // האפליקציה פתוחה: Firebase לא מציג התראה לבד
          var d = (p && p.data) || {};
          navigator.serviceWorker.ready.then(function (reg) {
            reg.showNotification(d.title || 'צעד יומי', { body: d.body || '', icon: 'icon-192.png', badge: 'badge.png', lang: 'he', dir: 'rtl', tag: d.habitId || d.kind || 'ds', renotify: true, data: { go: d.go || 'today', habitId: d.habitId || '' }, actions: d.habitId ? [{ action: 'done', title: '✓ בוצע' }] : [] });
          }).catch(function () {});
          sync();
        });
      }
      return navigator.serviceWorker.ready;
    }).then(function (reg) { return messaging.getToken({ serviceWorkerRegistration: reg }); }).then(function (t) {
      if (!t) throw new Error('לא התקבל אישור מהשירות');
      return api('pushRegister', { pushToken: t, platform: deviceName() }).then(function (r) {
        if (!r.ok) throw new Error(errText(r));
        sset('pushToken', t); sset('pushAt', Date.now());
      });
    });
  }
  function enablePush(btn) {
    busy(btn, true, 'מפעיל…');
    Promise.resolve(Notification.requestPermission()).then(function (perm) {
      if (perm !== 'granted') throw new Error(perm === 'denied' ? 'ההתראות חסומות בהגדרות הטלפון.' : 'לא אישרת התראות.');
      return registerPush();
    }).then(function () { busy(btn, false); toast('ההתראות הופעלו ✓'); render(); refreshSheet(); }, function (e) { busy(btn, false); toast('לא הצליח: ' + e.message); });
  }
  function refreshPush() { // רענון שקט של רישום המכשיר
    if (!pushSupported() || Notification.permission !== 'granted' || !S.token || !sget('pushToken', '')) return;
    registerPush().catch(function () {});
  }

  // ================================================================ חלונות
  // כל חלון: {b: הפונקציה שבונה אותו, node: התוכן, y: מיקום הגלילה}. כפתור "חזרה" בטלפון סוגר את העליון.
  var stack = [], skipPop = 0;
  function openSheet(builder) {
    var t = stack[stack.length - 1];
    if (t) t.y = $('sheetBox').scrollTop;
    stack.push({ b: builder, node: null, y: 0 });
    try { history.pushState({ sheet: stack.length }, ''); } catch (e) { /* לא נתמך */ }
    showTop();
  }
  function closeAll() {
    var n = history.state && history.state.sheet ? Math.min(stack.length, history.state.sheet) : 0;
    stack.length = 0;
    showTop();
    if (n) { skipPop++; history.go(-n); }
  }
  function closeSheet() {
    if (!stack.length) return;
    var had = !!(history.state && history.state.sheet);
    stack.pop();
    showTop();
    if (had) { skipPop++; history.back(); }
  }
  window.addEventListener('popstate', function () {
    if (skipPop) { skipPop--; return; }
    if (stack.length) { stack.pop(); showTop(); }
  });
  function showTop() {
    var box = $('sheetBox'), t = stack[stack.length - 1], focusEl = null;
    clear($('sheet'));
    $('sheetWrap').classList.toggle('hidden', !t);
    document.body.classList.toggle('noscroll', !!t);
    if (!t) return;
    var fresh = !t.node;
    if (fresh || t.b.live) { t.node = h('div'); focusEl = t.b(t.node); }
    $('sheet').appendChild(t.node);
    box.scrollTop = t.y || 0;
    if (fresh && focusEl && focusEl.focus) focusEl.focus();
  }
  /** חלון שמציג נתונים נבנה מחדש כשהם משתנים; בטופס פתוח לא נוגעים. */
  function refreshSheet(force) {
    var t = stack[stack.length - 1];
    if (!t || !t.b.live) return;
    var act = document.activeElement;
    if (!force && act && $('sheet').contains(act) && act.tagName === 'SELECT') { t.stale = true; act.addEventListener('blur', function () { refreshSheet(); }, { once: true }); return; }
    t.y = $('sheetBox').scrollTop;
    showTop();
  }
  function replaceSheet(builder) { stack[stack.length - 1] = { b: builder, node: null, y: 0 }; showTop(); }
  function sheetHead(el, title) { el.appendChild(h('div', { class: 'shead' }, [h('h2', { text: title }), iconBtn('x', 'סגירה', closeSheet)])); }

  // ================================================================ כניסה
  var L = { rid: '', msg: '' };
  function showLogin(msg) {
    $('app').classList.add('hidden');
    var el = clear($('login'));
    el.classList.remove('hidden');
    var saved = sget('login', null);
    L.rid = saved && Date.now() - saved.at < 15 * 60000 ? saved.rid : ''; // חוזרים מהמייל: ממשיכים באותו מקום
    if (msg !== undefined) L.msg = msg || '';
    var box = h('div', { class: 'in' }, [h('img', { src: 'icon-192.png', alt: '' }), h('h1', { text: 'צעד יומי' })]);
    if (!L.rid) {
      add(box, [
        h('p', { text: 'המשימות והמשפטים שלך, במקום פרטי אחד. לכניסה שולחים קוד למייל שלך.' }),
        L.msg ? h('p', { class: 'msg', role: 'alert', text: L.msg }) : null,
        h('button', { class: 'btn', type: 'button', id: 'sendCode', text: 'שליחת קוד למייל שלי', onclick: function (e) { askCode(e.currentTarget); } })
      ]);
    } else {
      var inp = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, id: 'code', 'aria-label': 'קוד בן 6 ספרות' });
      var go = h('button', { class: 'btn', type: 'button', id: 'loginBtn', text: 'כניסה', onclick: submit });
      inp.addEventListener('input', function () { inp.value = inp.value.replace(/\D/g, ''); if (inp.value.length === 6) submit(); });
      add(box, [
        h('p', { text: 'שלחנו קוד בן 6 ספרות למייל שלך. פתח את Gmail, וכתוב את הקוד כאן.' }),
        L.msg ? h('p', { class: 'msg', role: 'alert', text: L.msg }) : null, inp, go,
        h('p', { style: 'margin-top:18px;font-size:16px' }, ['לא הגיע? בדוק גם בתיקיית הספאם. ', h('button', { class: 'linkb', type: 'button', text: 'שליחת קוד חדש', onclick: function (e) { sdel('login'); askCode(e.currentTarget); } })])
      ]);
      setTimeout(function () { inp.focus(); }, 50);
    }
    var inst = installBox();
    if (inst && !L.rid) box.appendChild(h('div', { style: 'margin-top:28px' }, inst));
    el.appendChild(box);
    function submit() {
      if (go.disabled || inp.value.length !== 6) return;
      busy(go, true, 'נכנס…');
      api('login', { rid: L.rid, code: inp.value, device: deviceName() }).then(function (r) {
        busy(go, false);
        if (!r.ok) { if (r.error === 'code_expired') sdel('login'); showLogin(errText(r)); return; }
        sdel('login');
        S.token = r.token; sset('token', r.token);
        L.msg = '';
        S.tab = 'today'; S.day = '';
        take(r);
        setNet('ok');
        checkLinks();
      });
    }
  }
  function askCode(btn) {
    busy(btn, true, 'שולח…');
    api('sendCode', { device: deviceName() }).then(function (r) {
      busy(btn, false);
      if (r.ok) sset('login', { rid: r.rid, at: Date.now() });
      showLogin(r.ok ? '' : errText(r));
    });
  }

  // ================================================================ הודעות ועדכונים
  var toastT = 0;
  function toast(text, label, action) {
    var el = clear($('toast'));
    add(el, [h('span', { text: text }), label ? h('button', { type: 'button', text: label, onclick: function () { el.classList.add('hidden'); action(); } }) : null]);
    el.classList.remove('hidden');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.add('hidden'); }, label ? 7000 : 3500);
  }
  function busy(btn, on, text) {
    if (!btn) return;
    if (on) { btn._t = btn.textContent; btn.textContent = text; btn.disabled = true; } else { btn.textContent = btn._t || btn.textContent; btn.disabled = false; }
  }
  var swReg = null, wantReload = false, lastCheck = 0;
  function showUpdateBanner() {
    var b = $('banner');
    b.textContent = 'יש גרסה חדשה. לחץ כאן לרענון.';
    b.onclick = function () { wantReload = true; if (swReg && swReg.waiting) swReg.waiting.postMessage('skipWaiting'); setTimeout(function () { location.reload(); }, 2500); };
    b.classList.remove('hidden');
  }
  function checkForUpdate() {
    if (!swReg) { toast('האפליקציה מעודכנת'); return; }
    swReg.update().then(function () { setTimeout(function () { if (swReg.waiting || swReg.installing) { closeAll(); showUpdateBanner(); } else toast('האפליקציה מעודכנת (גרסה ' + APP_VERSION + ')'); }, 1500); }, function () { toast('אין חיבור לבדיקת עדכון'); });
  }
  function initSW() {
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      swReg = reg;
      if (reg.waiting && navigator.serviceWorker.controller) showUpdateBanner();
      reg.addEventListener('updatefound', function () {
        var nw = reg.installing;
        if (nw) nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBanner(); });
      });
      refreshPush();
    }).catch(function () { /* אין התקנה */ });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (wantReload) location.reload(); });
    navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.open && S.token) openFrom(e.data.open); });
  }

  // ================================================================ פתיחה מהתראה ושיתוף מוואטסאפ
  function openFrom(o) {
    while (stack.length) closeAll();
    if (o.go === 'week' || o.go === 'month') { S.tab = 'summary'; S.sum = { k: o.go, d: o.go === 'week' ? LG.addDays(today(), -7) : LG.addDays(LG.month(V.settings.monthType, today()).from, -1) }; }
    else {
      S.tab = 'today';
      S.day = LG.isYmd(o.go) && o.go < today() ? o.go : '';
      if (o.done && o.habitId) {
        var mark = function () {
          var x = habit(o.habitId), d = curDay();
          if (!x) return false;
          if (!(V.M[x.id] || {})[d]) toggle(x.id, d);
          toast('סומן ✓ ' + x.title);
          return true;
        };
        if (!mark()) sync(true).then(mark);
      }
    }
    render();
    window.scrollTo(0, 0);
    sync();
  }
  function checkLinks() {
    if (!S.token) return;
    var h1 = new URLSearchParams((location.hash || '').slice(1)), q = new URLSearchParams(location.search);
    var go = h1.get('go'), shared = [q.get('stitle'), q.get('stext'), q.get('surl')].filter(Boolean).join('\n');
    if (!go && !shared) return;
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* לא חשוב */ }
    if (go) openFrom({ go: go, habitId: h1.get('h') || '', done: h1.get('done') === '1' });
    else {
      S.tab = 'quotes';
      render();
      openSheet(quoteForm(null, parseQuote(waMessages(shared).join('\n')) || {}));
    }
  }

  // ================================================================ הפעלה
  function init() {
    derive();
    Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (b) { b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); }); });
    $('fab').addEventListener('click', function () { openSheet(S.tab === 'quotes' ? quoteForm() : S.tab === 'notes' ? noteForm() : habitForm()); });
    $('btnSettings').addEventListener('click', function () { openSheet(settingsSheet()); });
    $('sync').addEventListener('click', function () { if (S.outbox.length) flush(); else sync(true); });
    $('sheetWrap').addEventListener('click', function (e) { if (e.target === $('sheetWrap') && stack.length && stack[stack.length - 1].b.live) closeSheet(); }); // נגיעה בחוץ לא סוגרת טופס באמצע כתיבה
    var si = $('search');
    var setQ = function (v) { if (S.tab === 'notes') { S.nq = v; S.nshown = 30; } else { S.q = v; S.shown = 40; } };
    si.addEventListener('input', function () { setQ(si.value); render(); });
    $('searchX').addEventListener('click', function () { si.value = ''; setQ(''); render(); si.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stack.length) closeSheet(); });
    var vv = window.visualViewport;
    if (vv) { // כשהמקלדת נפתחת, החלון מתכווץ לחלק הגלוי של המסך
      var fit = function (e) { var w = $('sheetWrap'); w.style.top = vv.offsetTop + 'px'; w.style.height = vv.height + 'px'; w.style.bottom = 'auto'; if (S.onFit) S.onFit(e && e.type); };
      vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden || !S.token) return;
      render();
      sync();
      if (swReg && Date.now() - lastCheck > 30 * 60000) { lastCheck = Date.now(); swReg.update().catch(function () {}); }
    });
    window.addEventListener('online', function () { sync(); });
    window.addEventListener('hashchange', checkLinks);
    setInterval(function () { if (!document.hidden) sync(); }, 120000);
    initSW();
    if (S.token) { render(); checkLinks(); sync(); } else showLogin();
  }
  window.DS = { noteForm: noteForm, markedText: markedText, tilt: tilt, upright: upright, loadPhoto: loadPhoto, markedQuote: markedQuote, S: S, V: function () { return V; }, flush: flush, sync: sync, render: render, openFrom: openFrom, waMessages: waMessages, parseQuote: parseQuote, today: today };
  init();
})();
