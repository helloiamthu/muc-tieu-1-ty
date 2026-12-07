/**
 * Backend cho web "Mục tiêu của Thu và Nam": dán toàn bộ file này vào Apps Script của Google Sheet.
 * Xem HUONG-DAN.md để biết cách cài.
 */
const PIN = '2468';            // ĐỔI mã này, rồi nhập đúng mã này trong Cài đặt của web

// Thông báo Telegram (để trống = không gửi). Cách lấy: xem mục 4 trong HUONG-DAN.md
const TELEGRAM_TOKEN   = '';   // vd '7123456789:AAH...'
const TELEGRAM_CHAT_ID = '';   // vd '-1001234567890' (nhóm) hoặc '123456789' (cá nhân)
const WEB_URL = 'https://helloiamthu.github.io/muc-tieu-1-ty/';

function doGet(e)  { return handle_((e && e.parameter) || {}); }
function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (_) {}
  return handle_(p);
}

/** Chọn hàm này rồi bấm "Chạy" để cấp quyền + tạo sẵn 2 tab GiaoDich, CaiDat. */
function kiemTra() {
  const kq = JSON.parse(handle_({ action: 'list', pin: PIN }).getContent());
  Logger.log(kq.ok ? 'OK, có ' + kq.entries.length + ' khoản trong Sheet' : 'Lỗi: ' + kq.error);
}

/** Bước 1 Telegram: nhắn 1 tin bất kỳ vào nhóm/bot rồi chạy hàm này để thấy CHAT_ID. */
function layChatId() {
  if (!TELEGRAM_TOKEN) { Logger.log('Chưa điền TELEGRAM_TOKEN (nhớ bấm Lưu trước khi Chạy)'); return; }
  const base = 'https://api.telegram.org/bot' + TELEGRAM_TOKEN.trim();
  const me = JSON.parse(UrlFetchApp.fetch(base + '/getMe', { muteHttpExceptions: true }).getContentText());
  if (!me.ok) { Logger.log('TOKEN SAI: Telegram báo "' + me.description + '". Chép lại token từ BotFather.'); return; }
  Logger.log('Token đúng, bot là @' + me.result.username);
  const wh = JSON.parse(UrlFetchApp.fetch(base + '/getWebhookInfo', { muteHttpExceptions: true }).getContentText());
  if (wh.ok && wh.result.url) {   // có webhook thì getUpdates luôn rỗng → gỡ đi
    UrlFetchApp.fetch(base + '/deleteWebhook', { muteHttpExceptions: true });
    Logger.log('Đã gỡ webhook cũ. Nhắn lại 1 tin vào nhóm rồi chạy lại hàm này.');
  }
  const r = JSON.parse(UrlFetchApp.fetch(base + '/getUpdates', { muteHttpExceptions: true }).getContentText());
  if (!r.ok) { Logger.log('Lỗi getUpdates: ' + r.description); return; }
  Logger.log('Số tin bot nhận được: ' + r.result.length);
  const seen = {};
  (r.result || []).forEach(u => {
    const c = (u.message || u.my_chat_member || u.channel_post || {}).chat;
    if (c && !seen[c.id]) { seen[c.id] = 1; Logger.log('CHAT_ID = ' + c.id + '   (' + (c.title || c.first_name || '') + ', ' + c.type + ')'); }
  });
  if (!Object.keys(seen).length) Logger.log('Chưa thấy tin nhắn nào. Trong nhóm gõ /start@' + me.result.username +
    ' (hoặc xoá bot khỏi nhóm rồi thêm lại), đợi vài giây rồi chạy lại hàm này.');
}

/** Bước 2 Telegram: gửi thử 1 tin. */
function guiThuTelegram() {
  Logger.log(sendTelegram_('✅ Kết nối thông báo thành công! Từ giờ mỗi khoản góp/chi sẽ báo vào đây.') ? 'Đã gửi' : 'Gửi không được, kiểm tra TOKEN/CHAT_ID');
}

function handle_(p) {
  if (String(p.pin || '') !== PIN) return out_({ ok: false, error: 'Sai mã PIN' });
  const ss  = SpreadsheetApp.getActiveSpreadsheet();
  const ent = sheet_(ss, 'GiaoDich', ['id', 'ngay', 'nguoi', 'sotien', 'ghichu', 'taoluc', 'loai']);
  const cfg = sheet_(ss, 'CaiDat', ['khoa', 'giatri']);
  if (ent.getRange(1, 7).getValue() !== 'loai') ent.getRange(1, 7).setValue('loai');   // sheet cũ chưa có cột loai
  let notice = null;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (p.action === 'add') {
      const amount = Number(p.sotien);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p.ngay) || !isFinite(amount) || amount === 0) return out_({ ok: false, error: 'Dữ liệu không hợp lệ' });
      const loai = amount < 0 ? 'chi' : 'gop';
      const row = { ngay: p.ngay, nguoi: String(p.nguoi || '').slice(0, 40), sotien: amount, ghichu: String(p.ghichu || '').slice(0, 200), loai };
      // dấu ' giữ ngày ở dạng chữ, tránh Sheet tự đổi múi giờ
      ent.appendRow([Utilities.getUuid(), "'" + row.ngay, row.nguoi, amount, row.ghichu, new Date().toISOString(), loai]);
      notice = { kind: 'add', row };
    } else if (p.action === 'delete') {
      const v = ent.getDataRange().getValues();
      for (let i = v.length - 1; i >= 1; i--) if (v[i][0] === p.id) {
        notice = { kind: 'delete', row: { ngay: dateStr_(v[i][1]), nguoi: v[i][2], sotien: Number(v[i][3]), ghichu: v[i][4] } };
        ent.deleteRow(i + 1); break;
      }
    } else if (p.action === 'settings') {
      const s = p.settings || {};
      const allowed = ['muctieu', 'batdau', 'ketthuc', 'ten1', 'ten2'];
      const rows = cfg.getDataRange().getValues();
      allowed.forEach(k => {
        if (s[k] === undefined) return;
        const val = (k === 'batdau' || k === 'ketthuc') ? "'" + s[k] : s[k];
        const idx = rows.findIndex(r => r[0] === k);
        if (idx > 0) cfg.getRange(idx + 1, 2).setValue(val); else cfg.appendRow([k, val]);
      });
    }
    const data = { ok: true, entries: readEntries_(ent), settings: readSettings_(cfg) };
    if (notice) { try { notify_(notice, data); } catch (err) { console.error(err); } }   // lỗi gửi tin không làm hỏng việc lưu
    return out_(data);
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Telegram ---------- */
function notify_(n, data) {
  if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT_ID) return;
  const st = data.settings, goal = Number(st.muctieu) || 1e9;
  const total = data.entries.reduce((a, e) => a + e.sotien, 0);
  const r = n.row, isChi = r.sotien < 0;
  const head = n.kind === 'delete'
    ? '🗑 Đã xoá khoản ' + (isChi ? 'chi ' : 'góp ') + money_(Math.abs(r.sotien)) + ' của ' + r.nguoi + ' (ngày ' + vn_(r.ngay) + ')'
    : (isChi ? '🔻 ' + r.nguoi + ' chi ' : '💚 ' + r.nguoi + ' góp ') + money_(Math.abs(r.sotien)) + (r.ghichu ? '\n📝 ' + r.ghichu : '');
  const pct = Math.round(total / goal * 1000) / 10;
  const lines = [head, '', '💰 Tổng hiện có: ' + money_(total) + ' / ' + money_(goal) + ' (' + String(pct).replace('.', ',') + '%)'];
  if (total < goal) {
    lines.push('🎯 Còn thiếu: ' + money_(goal - total));
    const eta = eta_(st, total);
    if (eta) lines.push('📅 Dự kiến đạt: ' + eta);
  } else lines.push('🎉 ĐÃ ĐẠT MỤC TIÊU!');
  lines.push('', WEB_URL);
  sendTelegram_(lines.join('\n'));
}

function eta_(st, total) {
  if (total <= 0 || !st.batdau) return '';
  const tz = Session.getScriptTimeZone();
  const today = new Date(Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd') + 'T00:00:00');
  const start = new Date(st.batdau + 'T00:00:00');
  const elapsed = Math.max(0, (today - start) / 864e5) + 1;
  const goal = Number(st.muctieu) || 1e9;
  const eta = new Date(today.getTime() + Math.ceil((goal - total) / (total / elapsed)) * 864e5);
  let s = Utilities.formatDate(eta, tz, 'dd/MM/yyyy');
  if (st.ketthuc) {
    const diff = Math.round((new Date(st.ketthuc + 'T00:00:00') - eta) / 864e5 / 30.4375);
    s += diff > 0 ? ' (sớm hơn hạn ~' + diff + ' tháng)' : diff < 0 ? ' (trễ hạn ~' + (-diff) + ' tháng)' : ' (đúng hạn)';
  }
  return s;
}

function sendTelegram_(text) {
  if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT_ID) return false;
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/sendMessage', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: text, disable_web_page_preview: true })
  });
  if (res.getResponseCode() !== 200) console.error('Telegram: ' + res.getContentText());
  return res.getResponseCode() === 200;
}

function money_(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫'; }
function vn_(ymd) { const p = String(ymd).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

/* ---------- Sheet ---------- */
function sheet_(ss, name, header) {
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); sh.setFrozenRows(1); }
  return sh;
}

function readEntries_(sh) {
  const v = sh.getDataRange().getValues();
  return v.slice(1).filter(r => r[0]).map(r => {
    const so = Number(r[3]) || 0;
    return { id: r[0], ngay: dateStr_(r[1]), nguoi: r[2], sotien: so, ghichu: r[4], taoluc: String(r[5]),
             loai: r[6] || (so < 0 ? 'chi' : 'gop') };
  });
}

function readSettings_(sh) {
  const o = {};
  sh.getDataRange().getValues().slice(1).forEach(r => {
    if (r[0]) o[r[0]] = (r[0] === 'batdau' || r[0] === 'ketthuc') ? dateStr_(r[1]) : r[1];
  });
  return o;
}

// nếu ai đó sửa tay trong Sheet thành ô ngày thật thì vẫn đọc đúng
function dateStr_(x) {
  if (x instanceof Date) return Utilities.formatDate(x, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(x).slice(0, 10);
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
