/* =========================================================
   app.js - starts the app (this file is loaded LAST)
   1. Views and navigation     4. Settings (sample data, delete all)
   2. Sidebar on small screens 5. Redrawing the screen
   3. Theme and month picker   6. Start-up
   ========================================================= */
(function () {
  'use strict';

  var App = window.App;
  var U = App.Utils;
  var S = App.Storage;

  var VIEWS = ['dashboard', 'transactions', 'budgets', 'analytics', 'settings'];
  var MIN_MONTH = '2000-01';
  var currentView = 'dashboard';

  /* ---------- 1. VIEWS AND NAVIGATION ----------
     The links in the sidebar are "#budgets" and so on. Changing the hash
     shows that view, so the browser Back button works too. */

  function viewFromHash() {
    var name = window.location.hash.replace('#', '');
    return VIEWS.indexOf(name) !== -1 ? name : null;
  }

  function showView(name) {
    currentView = name;

    VIEWS.forEach(function (v) {
      U.$('view-' + v).hidden = v !== name;
    });

    var links = document.querySelectorAll('.nav-link');
    for (var i = 0; i < links.length; i++) {
      var active = links[i].getAttribute('data-view') === name;
      links[i].classList.toggle('is-active', active);
      if (active) { links[i].setAttribute('aria-current', 'page'); }
      else { links[i].removeAttribute('aria-current'); }
    }

    var title = U.$('view-' + name).getAttribute('data-title');
    U.$('page-title').textContent = title;
    document.title = title + ' | SpendSmart';
    S.save(S.KEYS.view, name);
  }

  // Go to a view (used by sidebar links and "data-goto" buttons)
  function goTo(name) {
    if (viewFromHash() !== name) {
      window.location.hash = name;     // the hashchange event shows the view
    } else {
      showView(name);
    }
    closeSidebar();
    window.scrollTo(0, 0);
    U.focusMain();
  }

  function bindNavigation() {
    document.addEventListener('click', function (event) {
      var link = event.target.closest('[data-view]');
      if (link) {
        event.preventDefault();
        goTo(link.getAttribute('data-view'));
        return;
      }
      var button = event.target.closest('[data-goto]');
      if (button) { goTo(button.getAttribute('data-goto')); }
    });

    window.addEventListener('hashchange', function () {
      var name = viewFromHash();
      if (name) { showView(name); }
    });
  }

  /* ---------- 2. SIDEBAR ON SMALL SCREENS ---------- */

  function openSidebar() {
    U.$('sidebar').classList.add('is-open');
    U.$('sidebar-overlay').hidden = false;
    U.$('sidebar-open').setAttribute('aria-expanded', 'true');
    document.body.classList.add('no-scroll');
    var first = document.querySelector('.nav-link');
    if (first) { first.focus(); }
  }

  function closeSidebar() {
    var sidebar = U.$('sidebar');
    if (!sidebar.classList.contains('is-open')) { return; }
    sidebar.classList.remove('is-open');
    U.$('sidebar-overlay').hidden = true;
    U.$('sidebar-open').setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
  }

  function bindSidebar() {
    U.$('sidebar-open').addEventListener('click', openSidebar);
    U.$('sidebar-close').addEventListener('click', function () {
      closeSidebar();
      U.$('sidebar-open').focus();
    });
    U.$('sidebar-overlay').addEventListener('click', function () {
      closeSidebar();
      U.$('sidebar-open').focus();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && U.$('sidebar').classList.contains('is-open')) {
        closeSidebar();
        U.$('sidebar-open').focus();
      }
    });
    // If the window grows to desktop size, reset the mobile menu
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 900) { closeSidebar(); }
    });
  }

  /* ---------- 3. THEME AND MONTH PICKER ---------- */

  // Light is the default. Dark is used only if the user saved it.
  function applyTheme(theme) {
    var dark = theme === 'dark';
    if (dark) { document.documentElement.setAttribute('data-theme', 'dark'); }
    else { document.documentElement.removeAttribute('data-theme'); }
    var button = U.$('theme-toggle');
    button.setAttribute('aria-pressed', dark ? 'true' : 'false');
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  function initTheme() {
    var saved = S.load(S.KEYS.theme, 'light', function (v) { return v === 'light' || v === 'dark'; });
    applyTheme(saved);
    U.$('theme-toggle').addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      S.save(S.KEYS.theme, next);
    });
  }

  function setMonth(key) {
    var latest = U.currentMonthKey();
    if (key > latest) { key = latest; }       // no months in the future
    if (key < MIN_MONTH) { key = MIN_MONTH; }
    App.State.month = key;
    refresh();
  }

  function updateMonthPicker() {
    var key = App.State.month;
    var isCurrent = key === U.currentMonthKey();
    U.$('month-label').textContent = U.monthLabel(key);
    U.$('month-next').disabled = isCurrent;
    U.$('month-today').disabled = isCurrent;
    U.$('month-prev').disabled = key <= MIN_MONTH;
  }

  function bindMonthPicker() {
    U.$('month-prev').addEventListener('click', function () { setMonth(U.shiftMonth(App.State.month, -1)); });
    U.$('month-next').addEventListener('click', function () { setMonth(U.shiftMonth(App.State.month, 1)); });
    U.$('month-today').addEventListener('click', function () { setMonth(U.currentMonthKey()); });
  }

  /* ---------- 4. SETTINGS ---------- */

  function bindSettings() {
    U.$('load-sample-btn').addEventListener('click', function () {
      U.confirmAction({
        title: 'Load sample data?',
        message: 'This replaces all your current transactions and budgets with example data for the last six months.',
        okText: 'Load sample data',
        danger: false
      }).then(function (yes) {
        if (!yes) { return; }
        App.Transactions.setAll(App.Transactions.buildSample());
        App.Budget.setAll(App.Budget.buildSample());
        refresh();
        U.toast('Sample data loaded.');
      });
    });

    U.$('delete-all-btn').addEventListener('click', function () {
      U.confirmAction({
        title: 'Delete all data?',
        message: 'Every transaction, budget and savings goal in this browser will be removed. This cannot be undone.',
        okText: 'Delete all data'
      }).then(function (yes) {
        if (!yes) { return; }
        App.Transactions.setAll([]);
        App.Budget.setAll({});
        App.Goals.setAll([]);
        refresh();
        U.toast('All data deleted.');
      });
    });
  }

  /* ---------- 5. REDRAWING THE SCREEN ---------- */

  // Called after any change to the data or the month
  function refresh() {
    updateMonthPicker();
    App.Dashboard.render();
    App.Transactions.render();
    App.Budget.render();
    App.Goals.render();
    App.Analytics.render();
  }

  /* ---------- 6. START-UP ---------- */

  function start() {
    initTheme();
    App.Transactions.init();
    App.Budget.init();
    App.Goals.init();

    bindNavigation();
    bindSidebar();
    bindMonthPicker();
    bindSettings();
    refresh();

    // Open the view in the address (#budgets), else the last one used, else the dashboard
    var saved = S.load(S.KEYS.view, 'dashboard', function (v) { return VIEWS.indexOf(v) !== -1; });
    showView(viewFromHash() || saved);

    // Tell the user if some saved data was damaged and had to be skipped
    if (S.takeProblems().length > 0) {
      U.toast('Some saved data was damaged and could not be loaded, so it was skipped.', 'warning');
    }
  }

  App.refresh = refresh;
  App.goTo = goTo;

  start();
})();
