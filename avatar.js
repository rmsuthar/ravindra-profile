/**
 * Talking avatar for the AI Copilot drawer (served by https://advisor.lets.gen.in).
 * Loads only when the drawer is first opened, then speaks each new Copilot answer with lip-sync.
 * Approval is server-side: the avatar service only serves this site's profile ("ravindra") to
 * https://ravindra.lets.gen.in. Visitors can hide it; the choice is remembered.
 */
(function () {
  'use strict';
  var ORIGIN = 'https://advisor.lets.gen.in';
  var HIDDEN_KEY = 'ravindra-avatar-hidden';
  var drawer = document.getElementById('ai-copilot-drawer');
  var pane = document.getElementById('ai-tab-chat-pane');
  var list = document.getElementById('ai-messages-list');
  if (!drawer || !pane || !list || !window.MutationObserver) return;

  var stage = null;
  var avatar = null;
  var hidden = false;
  try { hidden = localStorage.getItem(HIDDEN_KEY) === '1'; } catch (e) { /* storage blocked */ }

  function remember(value) {
    try { localStorage.setItem(HIDDEN_KEY, value ? '1' : '0'); } catch (e) { /* storage blocked */ }
  }

  function start() {
    var host = document.createElement('div');
    host.className = 'ai-avatar-frame';
    stage.appendChild(host);
    avatar = window.AdvisorAvatar.mount(host, { advisor: 'alex', profile: 'ravindra', captions: false, title: 'Ravindra AI Copilot avatar', origin: ORIGIN });
    avatar.followChat({ list: list, item: '.ai-message.assistant', text: '.ai-message-bubble', maxChars: 600 });
  }

  function build() {
    stage = document.createElement('div');
    stage.className = 'ai-avatar-stage';
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'ai-avatar-toggle';
    stage.appendChild(toggle);
    pane.insertBefore(stage, list);

    function render() {
      stage.classList.toggle('is-hidden', hidden);
      toggle.textContent = hidden ? 'Show avatar' : 'Hide avatar';
      toggle.setAttribute('aria-pressed', String(!hidden));
    }
    toggle.addEventListener('click', function () {
      hidden = !hidden;
      remember(hidden);
      if (hidden && avatar) { avatar.destroy(); avatar = null; stage.querySelector('.ai-avatar-frame').remove(); }
      if (!hidden) load();
      render();
    });
    render();
  }

  function load() {
    if (avatar || hidden) return;
    if (window.AdvisorAvatar) return start();
    var s = document.createElement('script');
    s.src = ORIGIN + '/embed.js';
    s.async = true;
    s.onload = function () { if (!hidden && !avatar) start(); };
    s.onerror = function () { if (stage) stage.remove(); }; // service unreachable: chat works as before
    document.head.appendChild(s);
  }

  new MutationObserver(function () {
    var open = drawer.classList.contains('open');
    if (open) {
      if (!stage) build();
      load();
    } else if (avatar) {
      avatar.stop(); // closing the drawer silences the avatar
    }
  }).observe(drawer, { attributes: true, attributeFilter: ['class'] });
})();
