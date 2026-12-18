/* Count-up for figures marked <span class="count" data-to="140">140</span> (Use Cases outcome lines).
   Each figure counts up from 0 once, when its card scrolls into view, easing out over about 1.4s.
   The HTML always holds the real figure: with JavaScript off, under reduced motion, or without
   IntersectionObserver, nothing animates and the figure simply shows. */
(function(){
  var els = Array.prototype.slice.call(document.querySelectorAll('.count[data-to]'));
  if (!els.length) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return;

  var DURATION = 1400;   // ms
  function ease(t){ return 1 - Math.pow(1 - t, 3); }   // ease-out cubic

  /* The real figure stays in the text the whole time (so screen readers and copy-paste always get it,
     and its width is reserved); it is made transparent while a copy laid over it, hidden from
     assistive tech, does the counting. */
  function run(el){
    var to = parseInt(el.getAttribute('data-to'), 10);
    if (!(to > 0)) return;
    var shown = document.createElement('span');
    shown.className = 'count__shown';
    shown.setAttribute('aria-hidden', 'true');
    shown.textContent = '0';
    el.classList.add('is-counting');
    el.appendChild(shown);
    var start = null;
    function frame(now){
      if (start === null) start = now;
      var t = Math.min((now - start) / DURATION, 1);
      shown.textContent = String(Math.round(to * ease(t)));
      if (t < 1) requestAnimationFrame(frame);
      else { el.removeChild(shown); el.classList.remove('is-counting'); }
    }
    requestAnimationFrame(frame);
  }

  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      run(en.target);
    });
  }, { threshold: 0.6 });
  els.forEach(function(el){
    var r = el.getBoundingClientRect();
    if (r.bottom < 0) return;            // already scrolled past (e.g. reloaded further down): leave the real figure
    io.observe(el);
  });
})();
