/**
 * Backend cho web "Mục tiêu của Thu và Nam": dán toàn bộ file này vào Apps Script của Google Sheet.
 * Xem HUONG-DAN.md để biết cách cài.
 *
 * ⚠ CHỈ điền PIN / token trong trình soạn Apps Script. KHÔNG sửa các dòng này trên GitHub (repo công khai).
 */
const PIN = '2468';            // ĐỔI mã này, rồi nhập đúng mã này trong Cài đặt của web

// Telegram (để trống = tắt). Cách lấy: xem mục 4 trong HUONG-DAN.md
const TELEGRAM_TOKEN   = '';   // vd '7123456789:AAH...'
const TELEGRAM_CHAT_ID = '';   // có thể để trống: gõ  /ketnoi <PIN>  trong nhóm là bot tự nhớ
const WEBAPP_URL = '';         // link Apps Script kết thúc bằng /exec (dùng cho hàm caiWebhook)
const WEB_URL = 'https://helloiamthu.github.io/muc-tieu-1-ty/';
const PUBLIC_VIEW = true;      // true = ai mở web cũng XEM được (không cần PIN); nhập/xoá/sửa vẫn cần PIN
const TZ = 'Asia/Ho_Chi_Minh';

function doGet(e)  { return handle_((e && e.parameter) || {}); }
function doPost(e) {
  if (e && e.parameter && e.parameter.tg) {             // tin nhắn từ Telegram (webhook)
    try { telegramUpdate_(e); } catch (err) { console.error(err); }
    return ContentService.createTextOutput('ok');
  }
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (_) {}
  return handle_(p);
}

/* =================== HÀM CHẠY TAY TRONG TRÌNH SOẠN =================== */

/** Chạy để cấp quyền + tạo sẵn 2 tab GiaoDich, CaiDat. */
function kiemTra() {
  const kq = JSON.parse(handle_({ action: 'list', pin: PIN }).getContent());
  Logger.log(kq.ok ? 'OK, có ' + kq.entries.length + ' khoản trong Sheet' : 'Lỗi: ' + kq.error);
}

/** (Cách phụ) Webhook: bot trả lời tức thì nhưng phải Triển khai phiên bản mới mỗi lần sửa code. Thường dùng batBot là đủ. */
function caiWebhook() {
  if (!TELEGRAM_TOKEN) { Logger.log('Chưa điền TELEGRAM_TOKEN (nhớ bấm Lưu trước khi Chạy)'); return; }
  const me = tg_('getMe', {});
  if (!me.ok) { Logger.log('TOKEN SAI: ' + me.description + '. Chép lại token từ BotFather.'); return; }
  let url = (WEBAPP_URL || '').trim();
  if (!/\/exec$/.test(url)) { Logger.log('Chưa có link /exec. Dán link Ứng dụng web (kết thúc bằng /exec) vào WEBAPP_URL, Lưu, rồi chạy lại.'); return; }
  tatBot();                                                 // webhook và hỏi-mỗi-phút không chạy cùng lúc được
  const r = tg_('setWebhook', { url: url + '?tg=' + encodeURIComponent(PIN), allowed_updates: ['message'], drop_pending_updates: true });
  setCommands_();
  Logger.log(r.ok ? 'OK, bot @' + me.result.username + ' đã chuyển sang webhook (trả lời ngay). Vào nhóm gõ /tongket để thử.\n' +
                    'Nếu bot im lặng: xem mục "Lần thực thi" có dòng doPost không. Muốn quay lại cách cũ: chạy batBot.'
                  : 'Lỗi setWebhook: ' + r.description);
}

/**
 * CÁCH KHUYÊN DÙNG: bật bot bằng cách cứ 1 phút hỏi Telegram 1 lần (không cần webhook, không phụ thuộc bản triển khai).
 * Chạy 1 lần là xong. Bot trả lời chậm tối đa ~1 phút.
 */
function batBot() {
  if (!TELEGRAM_TOKEN) { Logger.log('Chưa điền TELEGRAM_TOKEN (nhớ bấm Lưu trước khi Chạy)'); return; }
  const me = tg_('getMe', {});
  if (!me.ok) { Logger.log('TOKEN SAI: ' + me.description + '. Chép lại token từ BotFather.'); return; }
  tg_('deleteWebhook', {});
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'pollTelegram') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pollTelegram').timeBased().everyMinutes(1).create();
  setCommands_();
  Logger.log('OK, đã bật bot @' + me.result.username + ' (kiểm tra tin mới mỗi phút).');
  pollTelegram();                                           // xử lý luôn các tin đang chờ
}

/** Tắt bot (gỡ lịch chạy mỗi phút). */
function tatBot() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'pollTelegram') ScriptApp.deleteTrigger(t); });
  Logger.log('Đã tắt bot.');
}

/** Được gọi tự động mỗi phút; cũng có thể bấm Chạy để xử lý ngay. */
function pollTelegram() {
  if (!TELEGRAM_TOKEN) return;
  const props = PropertiesService.getScriptProperties();
  const offset = Number(props.getProperty('TG_OFFSET') || 0);
  const r = tg_('getUpdates', { offset: offset, timeout: 0, allowed_updates: ['message'] });
  if (!r.ok) { Logger.log('Lỗi getUpdates: ' + r.description); return; }
  r.result.forEach(u => {
    props.setProperty('TG_OFFSET', String(u.update_id + 1));   // ghi trước, lỗi cũng không xử lý lặp
    try { processUpdate_(u); } catch (err) { console.error(err); }
  });
  Logger.log('Đã xử lý ' + r.result.length + ' tin mới.');
}

/** Kiểm tra trạng thái bot nếu nhắn mà không thấy trả lời. */
function kiemTraBot() {
  const me = tg_('getMe', {});
  if (!me.ok) { Logger.log('TOKEN SAI: ' + me.description); return; }
  const w = tg_('getWebhookInfo', {}).result || {};
  const polling = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'pollTelegram');
  Logger.log('Bot: @' + me.result.username + ' | đọc được mọi tin trong nhóm: ' + (me.result.can_read_all_group_messages ? 'CÓ' : 'KHÔNG (chỉ đọc lệnh /...): BotFather → /setprivacy → Disable, rồi xoá + thêm lại bot vào nhóm'));
  Logger.log('Chế độ: ' + (polling ? 'hỏi tin mỗi phút (batBot) ✔' : w.url ? 'webhook' : 'CHƯA BẬT, chạy batBot') +
             (w.url ? ' | webhook lỗi gần nhất: ' + (w.last_error_message || 'không') : ''));
  Logger.log('Nhóm đã kết nối: ' + (chatId_() || 'CHƯA, gõ /ketnoi <PIN> trong nhóm'));
}

function setCommands_() {
  tg_('setMyCommands', { commands: [
    { command: 'gop', description: 'Góp vào, vd /gop 5tr lương' },
    { command: 'chi', description: 'Chi ra, vd /chi 200k ăn tối' },
    { command: 'tongket', description: 'Xem tiến độ hiện tại' },
    { command: 'xoa', description: 'Xoá khoản vừa nhập gần nhất' },
    { command: 'toila', description: 'Cho bot biết bạn là ai, vd /toila Thu' },
    { command: 'huongdan', description: 'Cách dùng bot' }
  ]});
}

/** Gửi thử 1 tin vào nhóm. */
function guiThuTelegram() {
  Logger.log(sendTelegram_('✅ Kết nối thông báo thành công!') ? 'Đã gửi' : 'Gửi không được: kiểm tra token / nhóm đã /ketnoi chưa');
}

/* =================== WEB API =================== */

function handle_(p) {
  const isRead = !p.action || p.action === 'list';
  if (!(isRead && PUBLIC_VIEW)) {
    const cache = CacheService.getScriptCache();
    const bad = Number(cache.get('badpin') || 0);
    if (bad >= 10) return out_({ ok: false, error: 'Nhập sai PIN quá nhiều lần, thử lại sau 10 phút' });
    if (String(p.pin || '') !== PIN) { cache.put('badpin', String(bad + 1), 600); return out_({ ok: false, error: 'Sai mã PIN' }); }
  }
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
    const settings = readSettings_(cfg);
    const entries = readEntries_(ent).map(e => Object.assign(e, { nguoi: canon_(e.nguoi, settings) || e.nguoi }));
    const data = { ok: true, entries: entries, settings: settings };
    if (notice && p.notify !== false) { try { notify_(notice, data, p.via); } catch (err) { console.error(err); } }
    return out_(data);
  } finally {
    lock.releaseLock();
  }
}

/* =================== NHẬN TIN TỪ TELEGRAM =================== */

function telegramUpdate_(e) {
  if (e.parameter.tg !== PIN) { console.log('Webhook: PIN trong link khác PIN hiện tại → chạy lại caiWebhook'); return; }
  if (!TELEGRAM_TOKEN) { console.log('Webhook: bản triển khai này chưa có TELEGRAM_TOKEN → điền token, Lưu, Triển khai phiên bản mới'); return; }
  const u = JSON.parse(e.postData.contents);
  console.log('Webhook nhận: ' + ((u.message && u.message.text) || '(không có chữ)'));
  processUpdate_(u);
}

function processUpdate_(u) {
  // Telegram có thể gửi lại cùng 1 tin (webhook Apps Script trả 302 nên Telegram gửi lại mãi)
  // → nhớ VĨNH VIỄN số tin lớn nhất đã xử lý, tin cũ hơn bỏ qua (không dùng cache 6 tiếng nữa)
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (u.update_id <= Number(props.getProperty('TG_DONE') || 0)) return;
    props.setProperty('TG_DONE', String(u.update_id));
  } finally { lock.releaseLock(); }
  const m = u.message;
  if (!m || !m.text) return;
  const chat = String(m.chat.id);
  let text = m.text.trim().replace(/^(\/\w+)@\w+/, '$1');     // /gop@ten_bot → /gop
  const cmd = (text.match(/^\/\w+/) || [''])[0].toLowerCase();

  if (cmd === '/ketnoi') {
    if (text.split(/\s+/)[1] !== PIN) { reply_(chat, 'Sai mã PIN. Gõ: /ketnoi <mã PIN>'); return; }
    PropertiesService.getScriptProperties().setProperty('CHAT_ID', chat);
    reply_(chat, '✅ Đã kết nối nhóm này (CHAT_ID ' + chat + ').\nTừ giờ nhắn ở đây để ghi Góp/Chi, gõ /huongdan để xem cách dùng.');
    return;
  }
  if (chat !== chatId_()) {                                  // chỉ nhận lệnh từ nhóm đã kết nối
    if (cmd) reply_(chat, 'Bot chưa kết nối với cuộc trò chuyện này. Gõ /ketnoi <mã PIN> để kết nối.');
    return;
  }

  const data = JSON.parse(handle_({ action: 'list', pin: PIN }).getContent());
  const st = data.settings;

  if (cmd === '/start' || cmd === '/huongdan' || cmd === '/help') { reply_(chat, helpText_(st)); return; }
  if (cmd === '/toila') {
    const name = canon_(text.slice(cmd.length), st);
    if (!name) { reply_(chat, 'Gõ: /toila ' + st.ten1 + '  hoặc  /toila ' + st.ten2); return; }
    setNguoi_(m.from.id, name);
    reply_(chat, '👍 Đã nhớ: ' + (m.from.first_name || 'bạn') + ' là ' + name + '.');
    return;
  }
  if (cmd === '/tongket' || cmd === '/tien') { reply_(chat, summaryText_(data).join('\n')); return; }
  const me = who_(m.from, st);
  const askWho = () => reply_(chat, 'Mình chưa biết ' + (m.from.first_name || 'bạn') + ' là ' + st.ten1 + ' hay ' + st.ten2 +
                                    '. Gõ /toila ' + st.ten1 + '  hoặc  /toila ' + st.ten2 + ' rồi nhắn lại nhé.');
  if (cmd === '/xoa') {
    if (!me) { askWho(); return; }
    const last = data.entries.slice().sort((a, b) => String(b.taoluc).localeCompare(String(a.taoluc)))[0];
    if (!last) { reply_(chat, 'Chưa có khoản nào để xoá.'); return; }
    handle_({ action: 'delete', pin: PIN, id: last.id, via: me });   // notify_ tự báo vào nhóm
    return;
  }

  // Góp/Chi: "+5tr lương", "-200k ăn tối", "/gop 5tr", "/chi 200k cafe #Nam"
  let sign = 0, rest = text;
  if (cmd === '/gop' || cmd === '/góp') { sign = 1; rest = text.slice(cmd.length); }
  else if (cmd === '/chi')              { sign = -1; rest = text.slice(cmd.length); }
  else if (/^\+/.test(text))            { sign = 1; rest = text.slice(1); }
  else if (/^[-−]/.test(text))          { sign = -1; rest = text.slice(1); }
  if (!sign) { if (cmd) reply_(chat, 'Không hiểu lệnh này. Gõ /huongdan để xem cách dùng.'); return; }

  const mm = rest.trim().match(/^([\d.,]+)\s*(k|nghìn|nghin|ngàn|ngan|tr|triệu|trieu|m|tỷ|tỉ|ty|ti)?(?=\s|$|#)(.*)$/i);
  const amount = mm ? parseMoney_(mm[1], mm[2]) : NaN;
  if (!amount) { reply_(chat, 'Không đọc được số tiền. Ví dụ: +5tr lương  hoặc  -200k ăn tối'); return; }
  let note = (mm[3] || '').trim(), nguoi = me;
  const tag = note.match(/#(\S+)/);                         // #Nam, #Thu: ghi cho người kia
  if (tag && canon_(tag[1], st)) { nguoi = canon_(tag[1], st); note = note.replace(tag[0], '').replace(/\s+/g, ' ').trim(); }
  if (!nguoi) { askWho(); return; }
  const r = JSON.parse(handle_({ action: 'add', pin: PIN, ngay: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
                                 nguoi: nguoi, sotien: sign * amount, ghichu: note }).getContent());
  if (!r.ok) reply_(chat, 'Lưu không được: ' + r.error);     // thành công thì notify_ đã báo vào nhóm
}

function helpText_(st) {
  return [
    '📒 Cách ghi vào sổ mục tiêu:',
    '',
    '+5tr lương        → góp vào 5.000.000',
    '-200k ăn tối      → chi ra 200.000',
    '+1,5tr #' + st.ten2 + '      → ghi hộ ' + st.ten2,
    '/toila ' + st.ten1 + '       → cho bot biết bạn là ai (chỉ cần 1 lần)',
    '',
    '(Hoặc dùng lệnh /gop 5tr lương, /chi 200k ăn tối)',
    'Viết tắt: k = nghìn, tr = triệu, tỷ. Ngày ghi = hôm nay.',
    '',
    '/tongket: xem tiến độ',
    '/xoa: xoá khoản vừa nhập gần nhất',
    '',
    'Sửa ngày / xem chi tiết: ' + WEB_URL
  ].join('\n');
}

function who_(from, st) {
  const map = JSON.parse(PropertiesService.getScriptProperties().getProperty('NGUOI') || '{}');
  if (map[from.id] && canon_(map[from.id], st)) return canon_(map[from.id], st);
  const name = canon_([from.first_name, from.last_name, from.username].join(' '), st);
  if (name) setNguoi_(from.id, name);                       // nhớ luôn cho lần sau
  return name;                                              // '' = chưa biết là ai
}

function setNguoi_(id, name) {
  const props = PropertiesService.getScriptProperties();
  const map = JSON.parse(props.getProperty('NGUOI') || '{}');
  map[id] = name;
  props.setProperty('NGUOI', JSON.stringify(map));
}

/** Đưa mọi kiểu viết về đúng 1 trong 2 tên ("thu", "Thu Phạm", "THU" → "Thu"); không khớp → ''. */
function canon_(raw, st) {
  const squash = x => norm_(x).replace(/[^a-z0-9]+/g, ' ').replace(/([a-z])\1+/g, '$1').trim();   // "Thuuuuu 👻" → "thu"
  const n = squash(raw);
  if (!n) return '';
  const names = [st.ten1 || 'Thu', st.ten2 || 'Nam'];
  return names.find(x => squash(x) === n) ||
         names.find(x => (' ' + n + ' ').indexOf(' ' + squash(x) + ' ') >= 0) || '';
}

/** Chạy 1 lần: sửa cột "nguoi" trong Sheet về đúng tên Thu / Nam. Dòng không đoán được sẽ liệt kê trong nhật ký. */
function chuanHoaTen() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ent = ss.getSheetByName('GiaoDich'), st = readSettings_(ss.getSheetByName('CaiDat'));
  const v = ent.getDataRange().getValues();
  let fixed = 0;
  for (let i = 1; i < v.length; i++) {
    const c = canon_(v[i][2], st);
    if (c && c !== v[i][2]) { ent.getRange(i + 1, 3).setValue(c); fixed++; }
    if (!c && v[i][0]) Logger.log('Dòng ' + (i + 1) + ': "' + v[i][2] + '" không rõ là ai, sửa tay trong Sheet thành ' + st.ten1 + ' hoặc ' + st.ten2);
  }
  Logger.log('Đã sửa ' + fixed + ' dòng.');
}

/* =================== GỬI TIN TELEGRAM =================== */

function notify_(n, data, via) {
  if (!TELEGRAM_TOKEN || !chatId_()) return;
  const r = n.row, isChi = r.sotien < 0;
  const head = n.kind === 'delete'
    ? '🗑 ' + (via ? via + ' đã xoá' : 'Đã xoá') + ' khoản ' + (isChi ? 'chi ' : 'góp ') + money_(Math.abs(r.sotien)) + ' của ' + r.nguoi +
      ' (ngày ' + vn_(r.ngay) + (r.ghichu ? ', ' + r.ghichu : '') + ')'
    : (isChi ? '🔻 ' + r.nguoi + ' chi ' : '💚 ' + r.nguoi + ' góp ') + money_(Math.abs(r.sotien)) + (r.ghichu ? '\n📝 ' + r.ghichu : '');
  sendTelegram_([head, ''].concat(summaryText_(data)).join('\n'));
}

function summaryText_(data) {
  const st = data.settings, goal = Number(st.muctieu) || 1e9;
  const total = data.entries.reduce((a, e) => a + e.sotien, 0);
  const mKey = Utilities.formatDate(new Date(), TZ, 'yyyy-MM');
  let gop = 0, chi = 0;
  data.entries.forEach(e => { if (String(e.ngay).slice(0, 7) === mKey) { if (e.sotien > 0) gop += e.sotien; else chi -= e.sotien; } });
  const pct = String(Math.round(total / goal * 1000) / 10).replace('.', ',');
  const lines = ['💰 Tổng hiện có: ' + money_(total) + ' / ' + money_(goal) + ' (' + pct + '%)'];
  if (total < goal) {
    lines.push('🎯 Còn thiếu: ' + money_(goal - total));
    const eta = eta_(st, total);
    if (eta) lines.push('📅 Dự kiến đạt: ' + eta);
  } else lines.push('🎉 ĐÃ ĐẠT MỤC TIÊU!');
  lines.push('🗓 Tháng này: góp ' + money_(gop) + ', chi ' + money_(chi));
  lines.push('', WEB_URL);
  return lines;
}

function eta_(st, total) {
  if (total <= 0 || !st.batdau) return '';
  const today = new Date(Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd') + 'T00:00:00');
  const start = new Date(st.batdau + 'T00:00:00');
  const elapsed = Math.max(0, (today - start) / 864e5) + 1;
  const goal = Number(st.muctieu) || 1e9;
  const eta = new Date(today.getTime() + Math.ceil((goal - total) / (total / elapsed)) * 864e5);
  let s = Utilities.formatDate(eta, TZ, 'dd/MM/yyyy');
  if (st.ketthuc) {
    const diff = Math.round((new Date(st.ketthuc + 'T00:00:00') - eta) / 864e5 / 30.4375);
    s += diff > 0 ? ' (sớm hơn hạn ~' + diff + ' tháng)' : diff < 0 ? ' (trễ hạn ~' + (-diff) + ' tháng)' : ' (đúng hạn)';
  }
  return s;
}

function chatId_() {
  return String(TELEGRAM_CHAT_ID || PropertiesService.getScriptProperties().getProperty('CHAT_ID') || '');
}

function sendTelegram_(text) {
  if (!TELEGRAM_TOKEN || !chatId_()) return false;
  return reply_(chatId_(), text);
}

function reply_(chat, text) {
  const r = tg_('sendMessage', { chat_id: chat, text: text, disable_web_page_preview: true });
  if (!r.ok) console.error('Telegram: ' + r.description);
  return r.ok;
}

function tg_(method, payload) {
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN.trim() + '/' + method, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(payload)
  });
  try { return JSON.parse(res.getContentText()); } catch (_) { return { ok: false, description: 'HTTP ' + res.getResponseCode() }; }
}

/* =================== TIỆN ÍCH =================== */

function parseMoney_(num, unit) {
  let v;
  if (unit) {
    v = parseFloat(num.replace(',', '.'));
    const u = norm_(unit);
    v *= /^(k|ng)/.test(u) ? 1e3 : /^(tr|m)/.test(u) ? 1e6 : 1e9;
  } else v = parseFloat(num.replace(/[.,]/g, ''));
  return isFinite(v) && v > 0 ? Math.round(v) : NaN;
}

function norm_(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().trim();
}

function money_(n) { return (n < 0 ? '-' : '') + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫'; }
function vn_(ymd) { const p = String(ymd).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

/* =================== SHEET =================== */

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
  const o = { ten1: 'Thu', ten2: 'Nam', muctieu: 1e9 };   // mặc định khi Sheet chưa lưu cài đặt
  sh.getDataRange().getValues().slice(1).forEach(r => {
    if (r[0] && r[1] !== '') o[r[0]] = (r[0] === 'batdau' || r[0] === 'ketthuc') ? dateStr_(r[1]) : r[1];
  });
  return o;
}

// nếu ai đó sửa tay trong Sheet thành ô ngày thật thì vẫn đọc đúng
function dateStr_(x) {
  if (x instanceof Date) return Utilities.formatDate(x, TZ, 'yyyy-MM-dd');
  return String(x).slice(0, 10);
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
