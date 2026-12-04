/* Phones: each button's icon and its words in separate spans, so a small screen can show just the icon (css/phone.css). Kept up as
   the buttons' words change (1st person / 3rd person, Drone / Walk ...). */
(function () {
  'use strict';
  var RX = /^(\s*)((?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:️|‍(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})|[\u{1F3FB}-\u{1F3FF}])*)\s*([\s\S]*)$/u;
  function wrap(b) { if (b.querySelector('.ic')) return; var t = b.textContent, m = t.match(RX); if (!m || !m[3]) return;
    b.innerHTML = '<span class="ic">' + m[2] + '</span><span class="tx"> ' + m[3].replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; if (!b.title) b.title = m[3]; }
  function scan() { document.querySelectorAll('#top button, #gBtns button').forEach(wrap); }
  var mo = new MutationObserver(function () { mo.disconnect(); scan(); go(); });
  function go() { ['top', 'gBtns'].forEach(function (id) { var e = document.getElementById(id); if (e) mo.observe(e, { childList: true, subtree: true, characterData: true }); }); }
  function start() { scan(); go(); if (!document.getElementById('gBtns')) setTimeout(start, 1000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
