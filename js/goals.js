/* =========================================================
   goals.js - personal savings goals saved in localStorage
   ========================================================= */
(function () {
  'use strict';

  var App = window.App;
  var U = App.Utils;
  var S = App.Storage;
  var KEY = S.KEYS.goals;
  var goals = [];

  function cleanList(list) {
    var seen = {};
    var clean = [];
    var dropped = false;
    if (!Array.isArray(list)) { return clean; }

    list.forEach(function (goal) {
      if (!goal || typeof goal.id !== 'string' || !goal.id || seen[goal.id] ||
          typeof goal.name !== 'string' || !goal.name.trim() ||
          typeof goal.target !== 'number' || !isFinite(goal.target) || goal.target <= 0 || goal.target > U.MAX_AMOUNT ||
          typeof goal.saved !== 'number' || !isFinite(goal.saved) || goal.saved < 0 || goal.saved > U.MAX_AMOUNT ||
          (goal.date && !U.isValidISO(goal.date))) {
        dropped = true;
        return;
      }
      seen[goal.id] = true;
      clean.push({
        id: goal.id,
        name: goal.name.trim().slice(0, 50),
        target: Math.round(goal.target * 100) / 100,
        saved: Math.round(goal.saved * 100) / 100,
        date: goal.date || ''
      });
    });
    if (dropped) { S.reportProblem('some savings goals'); }
    return clean;
  }

  function persist() { return S.save(KEY, goals); }

  function init() {
    goals = cleanList(S.load(KEY, [], Array.isArray));
    bindEvents();
  }

  function setAll(list) {
    goals = cleanList(list);
    persist();
  }

  function nonNegativeAmount(text) {
    var cleaned = String(text == null ? '' : text).replace(/[₹,\s]/g, '');
    if (cleaned === '0' || cleaned === '0.0' || cleaned === '0.00') { return { value: 0, error: '' }; }
    return U.validateAmount(cleaned);
  }

  function clearErrors() {
    ['goal-name', 'goal-target', 'goal-saved', 'goal-date'].forEach(function (id) {
      U.setFieldError(id, '');
    });
  }

  function clearForm() {
    U.$('goal-id').value = '';
    U.$('goal-name').value = '';
    U.$('goal-target').value = '';
    U.$('goal-saved').value = '';
    U.$('goal-date').value = '';
    U.$('goal-submit').textContent = 'Add savings goal';
    U.$('goal-cancel-edit').hidden = true;
    clearErrors();
  }

  function beginEdit(goal) {
    clearErrors();
    U.$('goal-id').value = goal.id;
    U.$('goal-name').value = goal.name;
    U.$('goal-target').value = String(goal.target);
    U.$('goal-saved').value = String(goal.saved);
    U.$('goal-date').value = goal.date;
    U.$('goal-submit').textContent = 'Save goal';
    U.$('goal-cancel-edit').hidden = false;
    U.$('goal-name').focus();
  }

  function onSubmit(event) {
    event.preventDefault();
    clearErrors();
    var name = U.$('goal-name').value.trim();
    var target = U.validateAmount(U.$('goal-target').value);
    var saved = nonNegativeAmount(U.$('goal-saved').value || '0');
    var date = U.$('goal-date').value;
    var errors = [];

    if (!name) { errors.push(['goal-name', 'Enter a name for this goal.']); }
    else if (name.length > 50) { errors.push(['goal-name', 'Use 50 characters or fewer.']); }
    if (target.error) { errors.push(['goal-target', target.error]); }
    if (saved.error) { errors.push(['goal-saved', saved.error]); }
    if (date && !U.isValidISO(date)) { errors.push(['goal-date', 'Choose a valid date.']); }
    errors.forEach(function (error) { U.setFieldError(error[0], error[1]); });
    if (errors.length) { U.$(errors[0][0]).focus(); return; }

    var id = U.$('goal-id').value;
    var existing = goals.filter(function (goal) { return goal.id === id; })[0];
    if (existing) {
      existing.name = name;
      existing.target = target.value;
      existing.saved = saved.value;
      existing.date = date;
      U.toast('Savings goal updated.');
    } else {
      goals.push({ id: U.newId(), name: name, target: target.value, saved: saved.value, date: date });
      U.toast('Savings goal added.');
    }
    persist();
    clearForm();
    render();
  }

  function removeGoal(id) {
    var goal = goals.filter(function (item) { return item.id === id; })[0];
    if (!goal) { return; }
    U.confirmAction({
      title: 'Delete this savings goal?',
      message: '“' + goal.name + '” and its saved progress will be removed.',
      okText: 'Delete goal'
    }).then(function (yes) {
      if (!yes) { return; }
      goals = goals.filter(function (item) { return item.id !== id; });
      persist();
      render();
      if (U.$('goal-id').value === id) { clearForm(); }
      U.toast('Savings goal deleted.');
    });
  }

  function buildItem(goal) {
    var percent = goal.target > 0 ? goal.saved / goal.target * 100 : 0;
    var shown = Math.min(100, Math.max(0, percent));
    var done = percent >= 100;
    var heading = U.el('div', { 'class': 'budget-item-header' }, [
      U.el('span', { 'class': 'budget-name', text: goal.name }),
      U.el('span', { 'class': 'badge ' + (done ? 'badge-ok' : 'badge-warning'), text: done ? 'Goal reached' : Math.round(percent) + '% saved' })
    ]);
    var track = U.el('div', {
      'class': 'progress', role: 'progressbar', 'aria-label': goal.name + ' savings progress',
      'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(shown)
    }, U.el('div', { 'class': 'progress-fill' }));
    track.firstChild.style.width = shown + '%';
    var remaining = Math.max(0, goal.target - goal.saved);
    var figures = [
      U.el('span', { text: 'Saved ' + U.formatMoney(goal.saved) }),
      U.el('span', { text: 'Target ' + U.formatMoney(goal.target) }),
      U.el('span', { text: done ? 'You reached your goal' : U.formatMoney(remaining) + ' to go' })
    ];
    if (goal.date) { figures.push(U.el('span', { text: 'Target date ' + U.formatDate(goal.date) })); }
    var actions = U.el('div', { 'class': 'goal-actions' }, [
      U.el('button', { type: 'button', 'class': 'button button-quiet', 'data-action': 'edit-goal', 'data-id': goal.id, text: 'Edit' }),
      U.el('button', { type: 'button', 'class': 'button button-quiet is-danger', 'data-action': 'delete-goal', 'data-id': goal.id, 'aria-label': 'Delete savings goal: ' + goal.name, text: 'Delete' })
    ]);
    return U.el('li', { 'class': 'budget-item goal-item' }, [
      heading, track, U.el('div', { 'class': 'budget-figures' }, figures), actions
    ]);
  }

  function render() {
    var list = U.$('goals-list');
    U.clear(list);
    goals.forEach(function (goal) { list.appendChild(buildItem(goal)); });
    U.$('goals-empty').hidden = goals.length > 0;
    list.hidden = goals.length === 0;
  }

  function bindEvents() {
    U.$('goal-form').addEventListener('submit', onSubmit);
    U.$('goal-cancel-edit').addEventListener('click', clearForm);
    U.$('goals-list').addEventListener('click', function (event) {
      var button = event.target.closest('button[data-action]');
      if (!button) { return; }
      var goal = goals.filter(function (item) { return item.id === button.getAttribute('data-id'); })[0];
      if (!goal) { return; }
      if (button.getAttribute('data-action') === 'edit-goal') { beginEdit(goal); }
      else { removeGoal(goal.id); }
    });
  }

  App.Goals = { init: init, render: render, setAll: setAll };
})();
