/* =========================================================
   dashboard.js - the summary page for the selected month
   Every number is calculated from the saved transactions when the
   page is drawn. Nothing is typed in by hand.
   ========================================================= */
(function () {
  'use strict';

  var App = window.App;
  var U = App.Utils;

  function setValueClass(node, amount) {
    node.classList.remove('value-positive', 'value-negative');
    if (amount > 0) { node.classList.add('value-positive'); }
    if (amount < 0) { node.classList.add('value-negative'); }
  }

  function renderSummary(month) {
    var t = App.Transactions.monthTotals(month);

    U.$('sum-income').textContent = U.formatMoney(t.income);
    U.$('sum-expenses').textContent = U.formatMoney(t.expense);

    var balance = U.$('sum-balance');
    balance.textContent = U.formatMoney(t.balance);
    setValueClass(balance, t.balance);
    U.$('sum-balance-note').textContent = t.balance < 0
      ? 'You spent more than you earned'
      : 'Income minus expenses';

    // Savings rate = (income - expenses) / income. It needs some income to mean anything.
    var rate = U.$('sum-savings');
    if (t.income > 0) {
      var percent = (t.balance / t.income) * 100;
      rate.textContent = U.formatPercent(percent);
      setValueClass(rate, percent);
      U.$('sum-savings-note').textContent = percent < 0 ? 'Spending is above income' : 'Share of income you kept';
    } else {
      rate.textContent = '—';
      setValueClass(rate, 0);
      U.$('sum-savings-note').textContent = 'Add income to see your savings rate';
    }
  }

  // Horizontal bars: one per expense category
  function renderOverview(month) {
    var data = App.Transactions.categoryTotals(month, 'expense');
    var total = U.sum(data.map(function (d) { return d.total; }));
    var box = U.$('dash-overview');
    U.clear(box);

    U.$('dash-overview-title').textContent = month === U.currentMonthKey()
      ? 'Spending this month'
      : 'Spending in ' + U.monthLabel(month);
    U.$('dash-overview-empty').hidden = data.length > 0;

    data.forEach(function (d) {
      var share = (d.total / total) * 100;
      var fill = U.el('div', { 'class': 'bar-fill ' + App.Categories.seriesClass(d.category) });
      fill.style.width = share + '%';
      var amount = U.el('span', { 'class': 'row-amount', text: U.formatMoney(d.total) });
      amount.style.minWidth = '8.5rem';   // keeps all the bars the same length
      amount.style.textAlign = 'right';

      var row = U.el('div', { 'class': 'bar-row' }, [
        U.el('span', { 'class': 'bar-label', text: d.category, title: d.category }),
        U.el('div', { 'class': 'bar-track', title: U.formatPercent(share) + ' of expenses' }, fill),
        amount
      ]);
      box.appendChild(row);
    });
  }

  function renderBudgets(month) {
    var list = U.$('dash-budgets');
    var rows = App.Budget.rows(month);
    U.clear(list);
    rows.forEach(function (row) { list.appendChild(App.Budget.buildItem(row, 'li', false)); });
    list.hidden = rows.length === 0;
    U.$('dash-budgets-empty').hidden = rows.length > 0;
  }

  function renderRecent(month) {
    var list = U.$('dash-recent');
    var recent = App.Transactions.recent(month, 5);
    U.clear(list);

    recent.forEach(function (t) {
      var isIncome = t.type === 'income';
      list.appendChild(U.el('li', { 'class': 'list-row' }, [
        U.el('div', { 'class': 'row-main' }, [
          U.el('div', { 'class': 'row-title', text: t.description || t.category }),
          U.el('div', { 'class': 'row-sub', text: t.category + ' · ' + U.formatDate(t.date) })
        ]),
        U.el('div', { 'class': 'row-amount ' + (isIncome ? 'amount-income' : 'amount-expense') }, [
          U.el('span', { 'class': 'visually-hidden', text: isIncome ? 'Income ' : 'Expense ' }),
          (isIncome ? '+' : '−') + U.formatMoney(t.amount)
        ])
      ]));
    });

    list.hidden = recent.length === 0;
    U.$('dash-recent-empty').hidden = recent.length > 0;
  }

  function render() {
    var month = App.State.month;
    renderSummary(month);
    renderOverview(month);
    renderBudgets(month);
    App.Analytics.buildTopCategories(U.$('dash-top-categories'), U.$('dash-top-empty'), month);
    renderRecent(month);
  }

  App.Dashboard = { render: render };
})();
