/* pcc-jour5 20261203j5 — /updates.html quick search + airline filter (progressive: the list stays complete without JS). */
(function () {
  function init() {
    var box = document.querySelector('[data-pj5-filter]');
    var list = document.querySelector('main ul.changes');
    if (!box || !list) return;
    var items = [].slice.call(list.children).filter(function (li) { return li.tagName === 'LI'; });
    var input = box.querySelector('input[type="search"]');
    var chips = [].slice.call(box.querySelectorAll('button[data-al]'));
    var count = document.querySelector('[data-pj5-count]');
    var none = document.querySelector('[data-pj5-none]');
    var tpl = (count && count.getAttribute('data-tpl')) || '{n}';
    var al = '';
    function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function apply() {
      var q = norm(input ? input.value.trim() : '');
      var n = 0;
      items.forEach(function (li) {
        var a = li.querySelector('a');
        var name = a ? a.textContent.trim() : '';
        var ok = (!al || name === al) && (!q || norm(li.textContent).indexOf(q) !== -1);
        li.hidden = !ok;
        if (ok) n++;
      });
      if (count) count.textContent = tpl.replace('{n}', n);
      if (none) none.hidden = n !== 0;
    }
    chips.forEach(function (b) {
      b.addEventListener('click', function () {
        al = b.getAttribute('data-al');
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        apply();
      });
    });
    if (input) input.addEventListener('input', apply);
    box.hidden = false;
    if (count) count.hidden = false;
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
