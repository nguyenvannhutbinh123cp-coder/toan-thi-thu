/* Nút tải riêng từng đề (đề, đáp án; Word, PDF) cho bộ 100 đề thi thử. Gắn sau đoạn mã chính của sách.
   Tệp lấy từ gói tai-<mã>-<word|pdf><k>.bin theo mục lục tai-<mã>.json (tạo bằng tai.py). */
(() => {
  const KIEU = {
    word: ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    pdf: ['pdf', 'application/pdf']
  };
  const css = document.createElement('style');
  css.textContent = `
body{display:flex;flex-direction:column}
#bar{flex:none}
#san{flex:1;height:auto;min-height:0}
#thanhTai{flex:none;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:#161b28;color:#fff;font:700 14px "Segoe UI",Arial,sans-serif}
#thanhTai select,#thanhTai button{border:0;border-radius:8px;min-height:36px;font:700 14px "Segoe UI",Arial,sans-serif;padding:0 12px}
#thanhTai button{color:#fff;background:#1d5fbf;cursor:pointer}
#thanhTai button.pdf{background:#b3261e}
#thanhTai button[disabled]{opacity:.55;cursor:wait}
@media (max-width:600px){#thanhTai{display:grid;grid-template-columns:1fr 1fr}#thanhTai label{grid-column:1/-1;text-align:center}#thanhTai button{min-height:42px}}
#tam{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.75);display:flex;align-items:flex-end;justify-content:center;font-family:"Segoe UI",Arial,sans-serif}
#tam>div{background:#fff;color:#1d1d1f;width:100%;max-width:460px;border-radius:16px 16px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));text-align:center;font-size:15px;line-height:1.45}
#tam a,#tam button{display:block;box-sizing:border-box;width:100%;margin-top:10px;padding:13px;border:0;border-radius:10px;font:700 16px "Segoe UI",Arial,sans-serif;text-decoration:none;color:#fff;background:#1d5fbf;cursor:pointer}
#tam .gui{background:#1b7f3b}
#tam .dong{background:#e4e7ee;color:#1d1d1f}
#tam .canh{background:#fff3cd;border-radius:10px;padding:10px;margin-bottom:8px;text-align:left}
@media print{#thanhTai,#tam{display:none!important}}`;
  document.head.appendChild(css);

  // Mục lục của sách: trang bắt đầu của từng đề và từng lời giải.
  const MOC = ML.map(([t, tr]) => { const m = t.match(/^(?:Đề số|Lời giải đề số) (\d+)/); return m && [tr, +m[1]]; }).filter(Boolean);
  const SO = [...new Set(MOC.map(m => m[1]))];

  const thanh = document.createElement('div');
  thanh.id = 'thanhTai';
  thanh.innerHTML = '<label>⬇ Tải <select aria-label="Chọn đề">' + SO.map(n => `<option value="${n}">Đề số ${n}</option>`).join('') + '</select></label>' +
    [['de', 'word', 'Đề Word'], ['de', 'pdf', 'Đề PDF'], ['da', 'word', 'Đáp án Word'], ['da', 'pdf', 'Đáp án PDF']]
      .map(([l, k, c]) => `<button type="button" class="${k}" data-tai="${l}:${k}">${c}</button>`).join('');
  document.getElementById('san').after(thanh);
  ['touchstart', 'touchend'].forEach(k => thanh.addEventListener(k, e => e.stopPropagation()));
  const chon = thanh.querySelector('select');

  // Đổi trang thì ô chọn nhảy theo đề đang xem.
  function theoTrang() {
    let n = null;
    for (const [tr, so] of MOC) if (tr <= at + (doi ? 1 : 0)) n = so;
    if (n !== null) chon.value = n;
  }
  const veCu = ve;
  ve = () => { veCu(); theoTrang(); };

  const TRONG_APP = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(navigator.userAgent);
  const laNho = () => matchMedia('(pointer:coarse)').matches || innerWidth < 700 || innerHeight < 500;

  // Điện thoại: hiện liên kết thật để người dùng tự chạm, máy mới chịu lưu.
  function bangLuu(blob, ten) {
    document.getElementById('tam')?.remove();
    const url = URL.createObjectURL(blob), tam = document.createElement('div');
    tam.id = 'tam';
    tam.innerHTML = '<div>' + (TRONG_APP
      ? '<div class="canh"><b>Đang mở trong Zalo/Facebook nên máy có thể không lưu được.</b><br>Thầy cô bấm dấu ⋮ hoặc ⋯ ở góc trên → <b>Mở bằng trình duyệt</b> rồi tải lại.</div>'
      : '') + '<div>Đã tạo xong tệp<br><b></b></div><a class="luu">⬇ Lưu vào máy</a></div>';
    const hop = tam.firstChild;
    hop.querySelector('div:not(.canh) b').textContent = ten;
    const a = hop.querySelector('a');
    a.href = url; a.download = ten;
    const them = (lop, chu, lam) => {
      const n = document.createElement('button');
      n.type = 'button'; n.className = lop; n.textContent = chu; n.onclick = lam;
      hop.appendChild(n);
    };
    const tep = new File([blob], ten, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [tep] }))
      them('gui', '📤 Gửi Zalo / Lưu vào Tệp', () => navigator.share({ files: [tep] }).catch(() => {}));
    them('dong', 'Đóng', () => { tam.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); });
    ['touchstart', 'touchend'].forEach(k => tam.addEventListener(k, e => e.stopPropagation()));
    document.body.appendChild(tam);
  }

  function luu(blob, ten) {
    if (laNho() || TRONG_APP) return bangLuu(blob, ten);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = ten;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  let muc;
  const goi = {};
  async function tai(loai, kieu, so) {
    muc ??= fetch(`tai-${MA}.json?v=1`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { muc = null; throw e; });
    const m = await muc, [k, dau, dai] = m[kieu][loai][so - m.dau];
    const url = `tai-${MA}-${kieu}${k}.bin?v=1`;
    let buf = goi[url];
    if (!buf) {
      const r = await fetch(url, { headers: { Range: `bytes=${dau}-${dau + dai - 1}` } });
      if (!r.ok) throw 0;
      buf = await r.arrayBuffer();
      // Máy chủ bỏ qua Range thì trả cả gói: giữ lại để lần sau khỏi tải nữa.
      if (r.status !== 206) goi[url] = buf;
    }
    if (buf.byteLength !== dai) buf = buf.slice(dau, dau + dai);
    if (buf.byteLength !== dai) throw 0;
    const [duoi, mime] = KIEU[kieu];
    luu(new Blob([buf], { type: mime }), `${loai === 'de' ? 'De so' : 'Dap an de so'} ${String(so).padStart(3, '0')} - Thi thu TN Toan 2027.${duoi}`);
  }

  thanh.addEventListener('click', async e => {
    const b = e.target.closest('[data-tai]');
    if (!b || b.disabled) return;
    const [loai, kieu] = b.dataset.tai.split(':'), chu = b.textContent;
    b.disabled = true; b.textContent = 'Đang tải…';
    try { await tai(loai, kieu, +chon.value); b.textContent = '✓ Xong'; }
    catch (_) { b.textContent = 'Lỗi, bấm lại'; }
    setTimeout(() => { b.textContent = chu; b.disabled = false; }, 2000);
  });

  vua();
})();
