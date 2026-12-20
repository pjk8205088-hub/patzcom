/* PATZCOM admin: KRW <-> USD price adjustment control (next to the "More" tab). */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  ready(function () {
    var row = document.querySelector('.admin-tabs-row');
    if (!row || document.getElementById('fx-adjust')) return;
    var box = document.createElement('form');
    box.id = 'fx-adjust';
    box.setAttribute('aria-label', '한국 영어 금액 조정');
    box.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin-left:16px;padding:4px 12px;border:1px solid #cbd5e1;border-radius:999px;background:#fff;font-size:13px;white-space:nowrap';
    box.innerHTML = '<strong style="color:#0f172a">한국↔영어 금액 조정</strong>' +
      '<span style="color:#475569">달러 기준 $1 = ₩</span>' +
      '<input id="fx-rate" type="number" min="100" max="10000" step="any" inputmode="decimal" style="width:84px;padding:4px 8px;border:1px solid #94a3b8;border-radius:8px;font:inherit" aria-label="1달러당 원화 환율">' +
      '<button type="submit" style="padding:5px 14px;border:0;border-radius:999px;background:#3665f3;color:#fff;font:inherit;font-weight:700;cursor:pointer">저장</button>' +
      '<span id="fx-note" style="color:#475569;min-width:150px"></span>';
    row.appendChild(box);
    var input = box.querySelector('#fx-rate'), note = box.querySelector('#fx-note');
    function preview() {
      var r = Number(input.value);
      note.style.color = '#475569';
      note.textContent = r > 0 ? '달러 기준 · $100 = ₩' + Math.round(100 * r).toLocaleString('ko-KR') : '';
    }
    input.addEventListener('input', preview);
    fetch('/api/fx-rate', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      input.value = d.rate; preview();
    }).catch(function () { note.textContent = '현재 환율을 불러오지 못했습니다.'; });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var rate = Number(input.value);
      if (!(rate >= 100 && rate <= 10000)) { note.style.color = '#b91c1c'; note.textContent = '100~10,000 사이로 입력하세요.'; return; }
      note.style.color = '#475569'; note.textContent = '저장 중...';
      fetch('/api/admin/fx-rate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rate: rate }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.d.message || res.d.error || '저장에 실패했습니다.');
          input.value = res.d.rate;
          note.style.color = '#15803d';
          note.textContent = '저장됨 · 달러 기준 $100 = ₩' + Math.round(100 * res.d.rate).toLocaleString('ko-KR');
        })
        .catch(function (err) { note.style.color = '#b91c1c'; note.textContent = /Admin login/.test(err.message) ? '로그인이 필요합니다.' : (/between 100/.test(err.message) ? '100~10,000 사이로 입력하세요.' : '저장에 실패했습니다.'); });
    });
  });
})();
