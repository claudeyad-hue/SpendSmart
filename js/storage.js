/* =========================================================
   storage.js - safe helpers for saving and loading data
   Everything is kept in the browser's localStorage.
   All other files share code through ONE global object: window.App
   ========================================================= */
(function () {
  'use strict';

  var App = (window.App = window.App || {});

  // The localStorage keys used by SpendSmart
  var KEYS = {
    transactions: 'spendsmart_transactions',
    budgets: 'spendsmart_budgets',
    goals: 'spendsmart_goals',
    theme: 'spendsmart_theme',
    view: 'spendsmart_view'
  };

  var problems = [];   // names of data sets that could not be read
  var storageOk = true;

  var WARNING_TEXT =
    'Your browser is blocking or has filled its storage, so SpendSmart cannot save. ' +
    'You can keep using the app, but your changes will be lost when you close or refresh this page.';

  // Show or hide the yellow banner at the top of the page
  function showWarning() {
    var box = document.getElementById('storage-warning');
    var text = document.getElementById('storage-warning-text');
    if (text) { text.textContent = WARNING_TEXT; }
    if (box) { box.hidden = false; }
  }

  function hideWarning() {
    var box = document.getElementById('storage-warning');
    if (box) { box.hidden = true; }
  }

  // Does this key already exist? (false on the very first visit)
  function has(key) {
    try {
      return window.localStorage.getItem(key) !== null;
    } catch (err) {
      return false;
    }
  }

  // Read a value. Returns `fallback` if it is missing, damaged or the wrong shape.
  // isValid is an optional function that checks the shape of the parsed data.
  function load(key, fallback, isValid) {
    var raw;
    try {
      raw = window.localStorage.getItem(key);
    } catch (err) {
      storageOk = false;
      showWarning();
      return fallback;
    }
    if (raw === null) { return fallback; }

    try {
      var value = JSON.parse(raw);
      if (!isValid || isValid(value)) { return value; }
    } catch (err) {
      // JSON.parse failed: fall through to the fallback below
    }
    problems.push(key);
    return fallback;
  }

  // Save a value. Returns true on success, false (and shows the banner) on failure.
  function save(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      if (!storageOk) {
        storageOk = true;
        hideWarning();
      }
      return true;
    } catch (err) {
      storageOk = false;
      showWarning();
      return false;
    }
  }

  // Remember that some stored data had to be skipped or reset
  function reportProblem(name) {
    problems.push(name);
  }

  // Return (and clear) the list of problems found while loading
  function takeProblems() {
    var list = problems.slice();
    problems = [];
    return list;
  }

  App.Storage = {
    KEYS: KEYS,
    has: has,
    load: load,
    save: save,
    reportProblem: reportProblem,
    takeProblems: takeProblems
  };
})();
