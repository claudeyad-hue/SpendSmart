/* Local demo sign-in screen. This is a visual gate, not account authentication. */
(function () {
  'use strict';

  var screen = document.getElementById('login-screen');
  var app = document.getElementById('app-shell');
  var form = document.getElementById('login-form');
  if (!screen || !app || !form) { return; }

  var signedIn = false;
  try { signedIn = window.sessionStorage.getItem('spendsmart_demo_session') === 'active'; } catch (ignore) {}
  screen.hidden = signedIn;
  app.hidden = !signedIn;
  if (!signedIn) { document.title = 'Sign in | SpendSmart'; }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) { return; }
    try { window.sessionStorage.setItem('spendsmart_demo_session', 'active'); } catch (ignore) {}
    screen.hidden = true;
    app.hidden = false;
    document.getElementById('page-title').focus();
  });

  document.getElementById('login-password-toggle').addEventListener('click', function () {
    var input = document.getElementById('login-password');
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    this.textContent = show ? 'Hide' : 'Show';
    this.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });

  document.getElementById('login-help-link').addEventListener('click', function (event) {
    event.preventDefault();
    document.getElementById('login-error').textContent = 'Demo mode has no password recovery. Enter any email and password to continue.';
  });
  document.getElementById('login-create-link').addEventListener('click', function () {
    document.getElementById('login-error').textContent = 'Account creation is not connected in this browser-only demo.';
    document.getElementById('login-email').focus();
  });
})();
