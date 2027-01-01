'use strict';
(function(){
  var status = document.getElementById('status');
  var app = window.Telegram && window.Telegram.WebApp;
  if (!app) { status.textContent = 'HTML работает. Telegram SDK не загружен.'; return; }
  if (!app.platform || app.platform === 'unknown') {
    status.textContent = 'SDK загружен. Telegram WebView не определён (обычный браузер).';
    return;
  }
  try {
    if (typeof app.ready === 'function') app.ready();
    if (typeof app.expand === 'function') app.expand();
    status.textContent = 'SDK загружен. Telegram WebView определён. Готово.';
  } catch (e) {
    status.textContent = 'SDK загружен, но запуск WebView не удался.';
  }
})();
