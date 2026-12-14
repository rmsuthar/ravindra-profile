/**
 * Talking avatar for the AI Copilot drawer (served by https://avatarsync.lets.gen.in).
 * Loads only when the drawer is first opened, then speaks each new Copilot answer with lip-sync.
 * Approval is server-side: the avatar service only serves this site's profile ("ravindra") to
 * https://ravindra.lets.gen.in. Visitors can switch between Alex and Nora, or hide the avatar;
 * both choices are remembered. A small link points to the service's integration page.
 */
(function () {
  'use strict';
  var ORIGIN = 'https://avatarsync.lets.gen.in';
  var HIDDEN_KEY = 'ravindra-avatar-hidden';
  var ADVISOR_KEY = 'ravindra-avatar-advisor';
  var ADVISORS = [{ id: 'alex', name: 'Alex' }, { id: 'nora', name: 'Nora' }];
  var drawer = document.getElementById('ai-copilot-drawer');
  var pane = document.getElementById('ai-tab-chat-pane');
  var list = document.getElementById('ai-messages-list');
  if (!drawer || !pane || !list || !window.MutationObserver) return;

  var stage = null;
  var avatar = null;
  var hidden = false;
  var advisor = 'alex';
  try {
    hidden = localStorage.getItem(HIDDEN_KEY) === '1';
    if (localStorage.getItem(ADVISOR_KEY) === 'nora') advisor = 'nora';
  } catch (e) { /* storage blocked */ }

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ }
  }
  function remember(value) { store(HIDDEN_KEY, value ? '1' : '0'); }

  function start() {
    var host = document.createElement('div');
    host.className = 'ai-avatar-frame';
    stage.appendChild(host);
    avatar = window.AdvisorAvatar.mount(host, { advisor: advisor, profile: 'ravindra', captions: false, title: 'Ravindra AI Copilot avatar', origin: ORIGIN });
    avatar.followChat({ list: list, item: '.ai-message.assistant', text: '.ai-message-bubble', maxChars: 600 });
  }

  function build() {
    stage = document.createElement('div');
    stage.className = 'ai-avatar-stage';
    // Top-right actions: link to the integration page + hide/show
    var actions = document.createElement('div');
    actions.className = 'ai-avatar-actions';
    var embedLink = document.createElement('a');
    embedLink.className = 'ai-avatar-embed-link';
    embedLink.href = ORIGIN + '/integrate';
    embedLink.target = '_blank';
    embedLink.rel = 'noopener';
    embedLink.textContent = 'Add to your site \u2197';
    embedLink.title = 'Add this talking avatar to your own website (opens in a new tab)';
    actions.appendChild(embedLink);
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'ai-avatar-toggle';
    actions.appendChild(toggle);
    stage.appendChild(actions);

    // Alex / Nora switch
    var picker = document.createElement('div');
    picker.className = 'ai-avatar-picker';
    picker.setAttribute('role', 'radiogroup');
    picker.setAttribute('aria-label', 'Choose avatar');
    var choices = ADVISORS.map(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.textContent = a.name;
      b.addEventListener('click', function () {
        if (advisor === a.id) return;
        advisor = a.id;
        store(ADVISOR_KEY, advisor);
        if (avatar) avatar.setAdvisor(advisor);
        mark();
      });
      picker.appendChild(b);
      return { id: a.id, el: b };
    });
    function mark() {
      choices.forEach(function (c) {
        c.el.classList.toggle('active', c.id === advisor);
        c.el.setAttribute('aria-checked', String(c.id === advisor));
      });
    }
    mark();
    stage.appendChild(picker);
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
