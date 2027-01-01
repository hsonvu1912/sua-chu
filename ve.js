// Vẽ một trang ảnh 1080x1350 lên canvas. Cùng bố cục với bai-viet/ve_anh.py (hàm trang), để chữ sửa được ngay trong trình duyệt.
const R = 1080, C = 1350;
const TONG = {kem: '#c23c17', hong: '#8c1230', bac_ha: '#0d5a41', xanh: '#1b3ea8', vang: '#8a5a00', cam: '#b4410e', xam: '#1c1c1c'};
const DEN = '#1c1c1c';
const anhCua = a => Array.isArray(a.anh) ? a.anh : [a.anh];
const catCua = a => { const n = anhCua(a).length; return n === 1 ? [a.cat] : Array.isArray(a.cat) && a.cat.length === n ? a.cat : Array(n).fill(null); };

function dat(w, h, cat, tl) {
  const [x, y, z] = cat || [50, 50, 1], d = Math.max(h, w / tl) * z, r = d * tl;
  return [Math.min(0, Math.max(w - r, w / 2 - r * x / 100)), Math.min(0, Math.max(h - d, h / 2 - d * y / 100)), r, d];
}

// Những ô chữ sửa được của một trang: [tên ô, nhãn, đọc, ghi]
function oChu(a, laBia) {
  const o = (k, ten) => ({id: k, ten, doc: () => a[k] || '', ghi: v => { a[k] = v; }});
  const k = a.kieu;
  if (k === 'chi_tiet') return a.diem.map((p, i) => ({id: 'diem' + i, ten: 'Nhãn ' + (i + 1), doc: () => p[2], ghi: v => { p[2] = v; }}));
  if (k === 'kich_thuoc') return [o('ngang', 'Bề ngang'), o('cao', 'Chiều cao')];
  if (k === 'loi_ke') return [o('chu', 'Câu kể'), o('nhan', 'Dòng nhỏ')];
  if (k === 'bang_mau') return [];
  if (k === 'hang') return [o('chu', 'Câu trên cùng'), ...a.muc.flatMap((m, i) => [1, 2].map(j => ({
    id: 'muc' + i + '_' + j, ten: `Món ${i + 1}, ${j === 1 ? 'chữ to' : 'chữ nhỏ'}`, doc: () => m[j], ghi: v => { m[j] = v; }})))];
  return [o('chu', laBia ? 'Chữ trên bìa' : 'Chú thích dưới ảnh')];
}

function ve(canvas, a, bia, anh, ghiCong, S = 1) {
  canvas.width = R * S; canvas.height = C * S;
  const g = canvas.getContext('2d', {willReadFrequently: true}), m = TONG[bia.tong] || DEN;
  g.setTransform(S, 0, 0, S, 0, 0);
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#fff'; g.fillRect(0, 0, R, C);
  const ds = anhCua(a), hinh = ds.map(x => anh[x]), tl = hinh.map(h => h.naturalWidth / h.naturalHeight), c = catCua(a);
  const chu = String(a.chu || '').trim(), k = a.kieu, cao = a === bia || !chu ? C : C - 110;
  const font = (co, to) => { g.font = to ? `700 ${co}px C, sans-serif` : `500 ${co}px C, sans-serif`; };

  // Dòng chữ có mép trên của khung dòng ở y, cao dòng lh, như CSS
  function dong(t, x, y, lh, can = 'left') {
    g.textAlign = can; g.textBaseline = 'alphabetic';
    const d = g.measureText('Ấg'), len = d.fontBoundingBoxAscent, xuong = d.fontBoundingBoxDescent;
    g.fillText(t, x, y + (lh - len - xuong) / 2 + len);
  }
  function be(t, w) {  // xuống dòng theo bề rộng, giữ chỗ người dùng tự xuống dòng
    const ra = [];
    for (const doan of t.split('\n')) {
      let l = '';
      for (const tu of doan.split(/\s+/).filter(Boolean)) {
        const thu = l ? l + ' ' + tu : tu;
        if (l && g.measureText(thu).width > w) { ra.push(l); l = tu; } else l = thu;
      }
      if (l) ra.push(l);
    }
    return ra;
  }
  function can(t, w) {  // chia dòng cho đều nhau
    const n = be(t, w).length;
    let lo = 0, hi = w;
    for (let i = 0; i < 14; i++) { const v = (lo + hi) / 2; if (be(t, v).length > n) lo = v; else hi = v; }
    return be(t, hi);
  }
  function o(i, x, y, w, h, cat, tron) {
    const [l, t, r, d] = dat(w, h, cat || c[i], tl[i]);
    g.save(); g.beginPath();
    if (tron) g.arc(x + w / 2, y + h / 2, w / 2, 0, 7); else g.rect(x, y, w, h);
    g.clip(); g.drawImage(hinh[i], x + l, y + t, r, d);
    if (ghiCong[ds[i]] && !tron) {
      font(17); const rong = g.measureText(ghiCong[ds[i]]).width + 28;
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + w - rong, y + h - 37, rong, 37);
      g.fillStyle = '#fff'; dong(ghiCong[ds[i]], x + w - 14, y + h - 37, 37, 'right');
    }
    g.restore();
  }
  // Chữ dài quá thì tự thu nhỏ cho vừa bề rộng
  function mot(t, x, y, lh, co, w, to, cang) {
    font(co, to); const r = g.measureText(t).width;
    if (r > w) font(co * w / r, to);
    dong(t, x, y, lh, cang);
  }
  const ct = () => { if (cao < C) { g.fillStyle = DEN; mot(chu, 48, C - 110, 110, 34, R - 96); } };
  const cho = p => { const [l, t, w, h] = dat(R, C, c[0], tl[0]); return [l + p[0] * w / 100, t + p[1] * h / 100]; };
  const net = f => { g.strokeStyle = m; g.lineWidth = 3; g.beginPath(); f(); g.stroke(); };

  function logo() {  // chữ màumè, giãn chữ -0,0168em như logo trên poster
    const co = 72, gian = -.0168 * co, ds = [...'màumè']; font(co, 1); g.fillStyle = '#fff';
    const w = ds.map(v => g.measureText(v).width + gian);
    for (const [mo, lui, dd] of [[26, 1, .6], [6, 0, .4], [0, 0, 0]]) {
      g.shadowColor = `rgba(0,0,0,${dd})`; g.shadowBlur = mo * S; g.shadowOffsetY = lui * S;
      let x = (R - w.reduce((p, q) => p + q, 0)) / 2; ds.forEach((v, i) => { dong(v, x, C - 64 - co, co); x += w[i]; });
    }
  }
  function chuBia() {
    logo();
    if (!chu) return;
    const d = g.getImageData(150 * S, 475 * S, (R - 300) * S, 400 * S).data;
    let tong = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 97) { tong += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; n++; }
    const dam = Math.min(.24, Math.max(.06, tong / n / 255 * .28));
    g.save(); g.translate(R / 2, C / 2); g.scale(R * 1.2, C * .62);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    [[0, 1], [.35, .7], [.7, .25], [1, 0]].forEach(([v, u]) => q.addColorStop(v, `rgba(0,0,0,${dam * u})`));
    g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
    const t = chu, tu = Math.max(...t.split(/\s+/).map(v => v.length));
    let co = Math.min(t.length <= 30 ? 128 : 112, 1500 / tu) * (a.co || 1);
    font(co, 1);
    const dai = Math.max(...t.split(/\s+/).map(v => g.measureText(v).width));
    if (dai > R - 120) { co *= (R - 120) / dai; font(co, 1); }
    const l = can(t, R - 180), lh = co * 1.04, y0 = C / 2 - l.length * lh / 2;
    g.fillStyle = '#fff';
    for (const [mo, lui, dd] of [[30, 2, .55], [5, 0, .28]]) {
      g.shadowColor = `rgba(0,0,0,${dd})`; g.shadowBlur = mo * S; g.shadowOffsetY = lui * S;
      l.forEach((v, i) => dong(v, R / 2, y0 + i * lh, lh, 'center'));
    }
    g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetY = 0;
    l.forEach((v, i) => dong(v, R / 2, y0 + i * lh, lh, 'center'));
  }

  if (k === 'chi_tiet') {
    o(0, 0, 0, R, C);
    for (const p of a.diem) {
      const [x, y] = cho(p), tren = y < C / 2;
      g.fillStyle = m; g.fillRect(x - 1, tren ? 150 : y, 3, tren ? y - 150 : C - 150 - y);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 14.5, 0, 7); g.fill();
      g.fillStyle = m; g.beginPath(); g.arc(x, y, 10.5, 0, 7); g.fill();
      font(40, 1); const t = String(p[2]), nua = g.measureText(t).width / 2 + 24;
      dong(t, Math.min(R - nua, Math.max(nua, x)), tren ? 82 : C - 140, 48, 'center');
    }
  } else if (k === 'hang') {
    g.fillStyle = m; mot(chu, R / 2, 84, 69, 66, R - 180, 1, 'center');
    const h = hinh[0], z = Math.max(R / h.naturalWidth, 830 / h.naturalHeight), w = h.naturalWidth * z, d = h.naturalHeight * z;
    g.save(); g.beginPath(); g.rect(0, 230, R, 830); g.clip(); g.drawImage(h, (R - w) / 2, 230 + (830 - d) * (a.doc ?? 50) / 100, w, d); g.restore();
    a.muc.forEach(([x, to, nho], i) => {
      x = x * R / 100; const y = i % 2 ? 1200 : 1100;
      g.fillStyle = m; g.fillRect(x - 1, 1060, 3, y - 1064);
      mot(String(to), x, y, 55, 38, 260, 1, 'center'); mot(String(nho), x, y + 55, 36, 24, 260, 0, 'center');
    });
  } else if (k === 'khung') {
    o(0, 110, 110, 860, 1040); g.fillStyle = DEN; if (chu) mot(chu, 110, 1180, 48, 32, 860);
  } else if (k === 'kinh_lup') {
    const [x, y] = cho(a.diem), cx = x < R / 2 ? 780 : 300, cy = y < cao / 2 ? cao - 300 : 300, z = (c[0] || [0, 0, 1])[2];
    const dai = Math.hypot(cx - x, cy - y) || 1, ux = (cx - x) / dai, uy = (cy - y) / dai;
    o(0, 0, 0, R, C);
    net(() => { g.arc(x, y, 52, 0, 7); g.moveTo(x + ux * 52, y + uy * 52); g.lineTo(cx - ux * 240, cy - uy * 240); });
    o(0, cx - 240, cy - 240, 480, 480, [...a.diem, R * z * 2.2 / 480], 1);
    net(() => g.arc(cx, cy, 241.5, 0, 7));
    if (chu) { g.fillStyle = '#fff'; g.fillRect(0, C - 110, R, 110); ct(); }
  } else if (k === 'bang_mau') {
    const t = document.createElement('canvas'); t.width = 600; t.height = Math.round(600 / tl[0]);
    const v = t.getContext('2d', {willReadFrequently: true}); v.drawImage(hinh[0], 0, 0, t.width, t.height);
    const mau = [];
    for (const [x, y] of a.diem) {
      const d = v.getImageData(x * t.width / 100 - 3, y * t.height / 100 - 3, 7, 7).data;
      const q = [0, 1, 2].map(j => [...d].filter((_, i) => i % 4 === j).sort((p, r) => p - r)[24]);
      if (mau.every(p => Math.hypot(...p.map((u, i) => u - q[i])) > 45)) mau.push(q);
    }
    o(0, 0, 0, R, C - 190);
    mau.forEach((q, i) => { g.fillStyle = `rgb(${q})`; g.fillRect(i * (R + 8) / mau.length, C - 182, (R + 8) / mau.length - 8, 182); });
  } else if (k === 'kich_thuoc') {
    const [x1, y1] = cho(a.mon.slice(0, 2)), [x2, y2] = cho(a.mon.slice(2)), y = y2 + 45, x = x2 + 45;
    o(0, 0, 0, R, C);
    net(() => { for (const [p, q, r, s] of [[x1, y, x2, y], [x1, y - 14, x1, y + 14], [x2, y - 14, x2, y + 14], [x, y1, x, y2], [x - 14, y1, x + 14, y1], [x - 14, y2, x + 14, y2]]) { g.moveTo(p, q); g.lineTo(r, s); } });
    g.fillStyle = m; font(40, 1); dong(String(a.ngang), (x1 + x2) / 2, y + 14, 48, 'center'); mot(String(a.cao), x + 22, (y1 + y2) / 2 - 29, 48, 40, R - x - 34, 1);
  } else if (k === 'loi_ke') {
    o(0, 0, 0, R, 900); g.fillStyle = DEN;
    let co = 46; font(co); while (be(chu, R - 182).length * co * 1.42 > 268 && co > 24) font(--co);
    be(chu, R - 182).forEach((v, i) => dong(v, 72, 968 + i * co * 1.42, co * 1.42));
    g.fillStyle = m; mot(String(a.nhan || '').trim(), 72, C - 114, 42, 28, R - 144);
  } else if (k === 'chong') {
    o(0, 170, 0, 910, 1000); g.fillStyle = '#fff'; g.fillRect(-14, 786, 588, 578); o(1, 0, 800, 560, 550);
    g.fillStyle = DEN; font(32); be(chu, R - 658).slice(0, 6).forEach((v, i) => dong(v, 610, 1040 + i * 44.8, 44.8));
  } else if (k === 'dai') { for (let i = 0; i < 3; i++) o(i, i * 362.7, 0, 354.7, cao); ct(); }
  else if (k === 'luoi') { const h = (cao - 8) / 2; for (let i = 0; i < 4; i++) o(i, i % 2 * 544, (i >> 1) * (h + 8), 536, h); ct(); }
  else if (k === 'doi') { o(0, 0, 0, R, cao / 2 - 4); o(1, 0, cao / 2 + 4, R, cao / 2 - 4); ct(); }
  else if (k === 'ghep') { o(0, 0, 0, R, cao * .6 - 4); o(1, 0, cao * .6 + 4, 536, cao * .4 - 4); o(2, 544, cao * .6 + 4, 536, cao * .4 - 4); ct(); }
  else {
    o(0, 0, 0, R, cao);
    if (a === bia) chuBia(); else ct();
    if (k === 'boi_canh' && !a.dung_mon) { font(17); const w = g.measureText('Ảnh minh hoạ').width + 28; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, w, 37); g.fillStyle = '#fff'; dong('Ảnh minh hoạ', 14, 0, 37); }
  }
}
