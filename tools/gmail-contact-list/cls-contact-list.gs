/**
 * Center Line Sports: contact list from Gmail
 *
 * Builds a list of everyone who used the contact form on centerlinesports.app,
 * by searching your Gmail for messages whose subject starts with a [CLS ...] tag.
 *
 * Setup (one time):
 *   1. Create a Google Sheet, for example "Center Line Sports contacts".
 *   2. In the Sheet: Extensions > Apps Script. Delete what's there, paste this file, and save.
 *   3. Run "refreshList" once from the editor and approve the permissions
 *      (read Gmail, edit this spreadsheet).
 *   4. Reload the Sheet. A "Center Line Sports" menu appears with "Refresh list".
 *
 * Every refresh rebuilds two tabs:
 *   "All messages": one row per form message (newest first)
 *   "People":       one row per email address, with every topic and sport they asked about
 *
 * Nothing leaves your Google account.
 */

// --- Settings ---------------------------------------------------------------

// Gmail search that finds the form messages. Every subject starts with "[CLS <Topic>]".
var GMAIL_QUERY = 'subject:"CLS" -in:trash -in:spam';

// Addresses to leave out: your own and the test messages.
var EXCLUDE_EMAILS = [['hello', 'centerlinesports.app'].join('@')];

// The most messages to read per refresh (Gmail search pages are 100 threads each).
var MAX_THREADS = 2000;

// ---------------------------------------------------------------------------

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Center Line Sports')
    .addItem('Refresh list', 'refreshList')
    .addItem('Copy Notify me emails for one sport…', 'showNotifyEmails')
    .addToUi();
}

function refreshList() {
  var rows = readFormMessages_();
  writeAllMessages_(rows);
  writePeople_(rows);
  SpreadsheetApp.getActive().toast('Found ' + rows.length + ' form messages.', 'Center Line Sports', 5);
}

/** Reads every [CLS ...] form message from Gmail into plain objects. */
function readFormMessages_() {
  var rows = [];
  var seen = {};
  for (var start = 0; start < MAX_THREADS; start += 100) {
    var threads = GmailApp.search(GMAIL_QUERY, start, 100);
    if (!threads.length) break;
    threads.forEach(function (thread) {
      thread.getMessages().forEach(function (msg) {
        var subject = msg.getSubject() || '';
        var tag = subject.match(/\[CLS ([^\]]+)\]/i);
        if (!tag) return;                       // not a form message (e.g. your reply)
        if (seen[msg.getId()]) return;
        seen[msg.getId()] = true;

        var body = msg.getPlainBody() || '';
        var email = cleanEmail_(msg.getReplyTo()) || field_(body, 'Email');
        if (!email || EXCLUDE_EMAILS.indexOf(email.toLowerCase()) !== -1) return;

        var sport = (subject.match(/Notify me:\s*(.+)$/i) || [])[1] || '';
        rows.push({
          date: msg.getDate(),
          name: field_(body, 'Name'),
          email: email.toLowerCase(),
          topic: field_(body, 'Topic') || tag[1].trim(),
          tag: tag[1].trim(),
          sport: sport.trim(),
          message: field_(body, 'Message', true),
          subject: subject
        });
      });
    });
  }
  rows.sort(function (a, b) { return b.date - a.date; });
  return rows;
}

/** Pulls "Label: value" (or "Label" on one line and the value on the next) out of the email text. */
function field_(body, label, multiline) {
  var re = new RegExp('^\\s*' + label + '\\s*[:\\t]?\\s*\\n?\\s*(.+)$', 'im');
  var m = body.match(re);
  if (!m) return '';
  var value = m[1].trim();
  if (multiline) {
    // The message can run over several lines: keep going until the next known field or the end.
    var rest = body.slice(body.indexOf(m[0]) + m[0].length);
    var stop = rest.search(/^\s*(Name|Email|Topic|Subject|From)\s*[:\t]/im);
    var extra = (stop === -1 ? rest : rest.slice(0, stop)).trim();
    if (extra) value += '\n' + extra;
  }
  return value.slice(0, 2000);
}

function cleanEmail_(s) {
  var m = (s || '').match(/[A-Z0-9._%+'-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return m ? m[0] : '';
}

function sheet_(name, header) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clear();
  sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
  sh.setFrozenRows(1);
  return sh;
}

function writeAllMessages_(rows) {
  var header = ['Date', 'Name', 'Email', 'Topic', 'Sport (Notify me)', 'Message'];
  var sh = sheet_('All messages', header);
  if (!rows.length) return;
  var data = rows.map(function (r) { return [r.date, r.name, r.email, r.topic, r.sport, r.message]; });
  sh.getRange(2, 1, data.length, header.length).setValues(data);
  sh.getRange(2, 1, data.length, 1).setNumberFormat('yyyy-mm-dd h:mm');
  sh.autoResizeColumns(1, 5);
}

function writePeople_(rows) {
  var header = ['Email', 'Name', 'Topics', 'Notify me (sports)', 'Messages', 'First contact', 'Last contact'];
  var sh = sheet_('People', header);
  var people = {};
  rows.forEach(function (r) {
    var p = people[r.email] || (people[r.email] = { email: r.email, name: '', topics: {}, sports: {}, count: 0, first: r.date, last: r.date });
    if (!p.name && r.name) p.name = r.name;
    if (r.topic) p.topics[r.topic] = true;
    if (r.sport) p.sports[r.sport] = true;
    p.count++;
    if (r.date < p.first) p.first = r.date;
    if (r.date > p.last) p.last = r.date;
  });
  var data = Object.keys(people).sort().map(function (k) {
    var p = people[k];
    return [p.email, p.name, Object.keys(p.topics).sort().join(', '), Object.keys(p.sports).sort().join(', '), p.count, p.first, p.last];
  });
  if (!data.length) return;
  sh.getRange(2, 1, data.length, header.length).setValues(data);
  sh.getRange(2, 6, data.length, 2).setNumberFormat('yyyy-mm-dd');
  sh.autoResizeColumns(1, header.length);
}

/** Asks for a sport and shows every email that asked to be notified about it, ready to paste into BCC. */
function showNotifyEmails() {
  var ui = SpreadsheetApp.getUi();
  var answer = ui.prompt('Notify me list', 'Which sport? (for example: Volleyball)', ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  var sport = answer.getResponseText().trim().toLowerCase();
  if (!sport) return;
  var emails = {};
  readFormMessages_().forEach(function (r) {
    if (r.sport && r.sport.toLowerCase() === sport) emails[r.email] = true;
  });
  var list = Object.keys(emails).sort();
  ui.alert(list.length + ' people asked about ' + answer.getResponseText().trim(),
           list.length ? list.join(', ') + '\n\nPaste these into BCC.' : 'Nobody yet.',
           ui.ButtonSet.OK);
}

/** Optional: run refreshList automatically every morning. Run this once from the editor to turn it on. */
function turnOnDailyRefresh() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'refreshList') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('refreshList').timeBased().everyDays(1).atHour(6).create();
}
