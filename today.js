/* Mimic site, today's look. One small script, nothing from other sites, nothing sent.
   It keeps Light or Dark and Large text, lets the row of covers change the art, and takes a picture slot away when its picture is missing. */
(function () {
  var root = document.documentElement, store = null;
  try { store = window.localStorage; } catch (e) { store = null; }
  function get(k) { try { return store && store.getItem('mimic-site-' + k); } catch (e) { return null; } }
  function put(k, v) { try { if (store) store.setItem('mimic-site-' + k, v); } catch (e) { /* a page opened from a folder may not keep it */ } }
  function look() {
    var l = root.getAttribute('data-look');
    if (l === 'light' || l === 'dark') return l;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  function show() { root.className = root.className.replace(/\blook-\w+/g, '').trim() + ' look-' + look(); }
  var l = get('look'), t = get('text'), q = String(window.location.search || '');
  if (/[?&]look=light\b/.test(q)) l = 'light'; else if (/[?&]look=dark\b/.test(q)) l = 'dark';   // for pictures of a page: page.html?look=dark&text=large
  if (/[?&]text=large\b/.test(q)) t = 'large'; else if (/[?&]text=normal\b/.test(q)) t = 'normal';
  if (l === 'light' || l === 'dark') root.setAttribute('data-look', l);
  if (t === 'large') root.setAttribute('data-text', 'large');
  root.className += ' js'; show();

  // a picture that is not there: its slot leaves, the words around it stand alone
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    var slot = img.closest ? img.closest('[data-slot]') : null;
    if (slot && slot.parentNode) {
      img.parentNode.removeChild(img);
      if (!slot.querySelector('img')) slot.parentNode.removeChild(slot);
    }
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    var i, b = document.querySelectorAll('[data-set]');
    function press() {
      var lb = document.querySelector('[data-set=look]'), tb = document.querySelector('[data-set=text]');
      if (lb) lb.setAttribute('aria-pressed', look() === 'light' ? 'true' : 'false');
      if (tb) tb.setAttribute('aria-pressed', root.getAttribute('data-text') === 'large' ? 'true' : 'false');
    }
    for (i = 0; i < b.length; i++) b[i].addEventListener('click', function () {
      if (this.getAttribute('data-set') === 'look') { var n = look() === 'light' ? 'dark' : 'light'; root.setAttribute('data-look', n); put('look', n); show(); }
      else { var big = root.getAttribute('data-text') === 'large'; if (big) root.removeAttribute('data-text'); else root.setAttribute('data-text', 'large'); put('text', big ? 'normal' : 'large'); }
      press();
    });
    press();
    if (window.matchMedia) { var mq = window.matchMedia('(prefers-color-scheme: light)'); if (mq.addEventListener) mq.addEventListener('change', function () { show(); press(); }); }

    // Home: the cover you stand on fills the screen. Press it again to open the page of the menu.
    var row = document.querySelector('.covers');
    if (row) {
      var covers = row.querySelectorAll('.cover'), a = document.getElementById('art-a'), bb = document.getElementById('art-b');
      var name = document.getElementById('now-name'), fact = document.getElementById('now-fact'), count = document.getElementById('now-count');
      var front = a, turn = 0, at = 0, down = -1, canHover = !window.matchMedia || window.matchMedia('(hover: hover)').matches;
      function choose(n, move) {
        if (n < 0 || n >= covers.length) return;
        var c = covers[n], src = c.getAttribute('data-art'), mine = ++turn, back = front === a ? bb : a;
        for (var k = 0; k < covers.length; k++) covers[k].classList.toggle('on', k === n);
        at = n;
        if (name) name.textContent = c.getAttribute('data-name');
        if (fact) fact.textContent = c.getAttribute('data-fact');
        if (count) count.textContent = (n + 1) + ' / ' + covers.length;
        if (move) { c.focus({ preventScroll: true }); if (c.scrollIntoView) c.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        if (!a || !bb || !src) return;
        var img = new Image();
        img.onload = function () {            // late data: only the newest choice may land
          if (mine !== turn) return;
          back.src = src; back.style.objectPosition = (c.getAttribute('data-fx') || '68%') + ' 40%'; back.classList.remove('off'); front.classList.add('off'); front = back;
        };
        img.src = src;                        // nothing there: the art that stands stays
      }
      for (i = 0; i < covers.length; i++) (function (n) {
        // a tap focuses the cover before the click arrives, so the click asks where you stood when the finger went down
        covers[n].addEventListener('pointerdown', function () { down = at; });
        covers[n].addEventListener('click', function (e) { var stood = down >= 0 ? down : at; down = -1; if (stood !== n) { e.preventDefault(); choose(n, false); } });
        covers[n].addEventListener('mouseenter', function () { if (canHover && at !== n) choose(n, false); });
        covers[n].addEventListener('focus', function () { if (at !== n) choose(n, false); });
      })(i);
      row.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); choose(Math.min(at + 1, covers.length - 1), true); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); choose(Math.max(at - 1, 0), true); }
      });
    }

    // text pages: the panel shows the part you read
    var links = document.querySelectorAll('.panel a');
    if (links.length && 'IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (es) {
        for (var k = 0; k < es.length; k++) if (es[k].isIntersecting) {
          for (var j = 0; j < links.length; j++) links[j].classList.toggle('on', links[j].getAttribute('href') === '#' + es[k].target.id);
        }
      }, { rootMargin: '-20% 0px -65% 0px' });
      var parts = document.querySelectorAll('.sheet section[id]');
      for (i = 0; i < parts.length; i++) seen.observe(parts[i]);
    }
  });
})();
