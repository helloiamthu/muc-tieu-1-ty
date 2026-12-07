/**
 * Backend cho web "Mục tiêu 1 tỷ" — dán toàn bộ file này vào Apps Script của Google Sheet.
 * Xem HUONG-DAN.md để biết cách cài.
 */
const PIN = '2468';   // ĐỔI mã này, rồi nhập đúng mã này trong Cài đặt của web

function doGet(e)  { return handle_((e && e.parameter) || {}); }
function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (_) {}
  return handle_(p);
}

/** Chọn hàm này rồi bấm "Chạy" để cấp quyền + tạo sẵn 2 tab GiaoDich, CaiDat. */
function kiemTra() {
  const kq = JSON.parse(handle_({ action: 'list', pin: PIN }).getContent());
  Logger.log(kq.ok ? 'OK — có ' + kq.entries.length + ' khoản trong Sheet' : 'Lỗi: ' + kq.error);
}

function handle_(p) {
  if (String(p.pin || '') !== PIN) return out_({ ok: false, error: 'Sai mã PIN' });
  const ss  = SpreadsheetApp.getActiveSpreadsheet();
  const ent = sheet_(ss, 'GiaoDich', ['id', 'ngay', 'nguoi', 'sotien', 'ghichu', 'taoluc']);
  const cfg = sheet_(ss, 'CaiDat', ['khoa', 'giatri']);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (p.action === 'add') {
      const amount = Number(p.sotien);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p.ngay) || !isFinite(amount)) return out_({ ok: false, error: 'Dữ liệu không hợp lệ' });
      // dấu ' giữ ngày ở dạng chữ, tránh Sheet tự đổi múi giờ
      ent.appendRow([Utilities.getUuid(), "'" + p.ngay, String(p.nguoi || '').slice(0, 40), amount,
                     String(p.ghichu || '').slice(0, 200), new Date().toISOString()]);
    } else if (p.action === 'delete') {
      const ids = ent.getRange(1, 1, ent.getLastRow(), 1).getValues();
      for (let i = ids.length - 1; i >= 1; i--) if (ids[i][0] === p.id) { ent.deleteRow(i + 1); break; }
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
    return out_({ ok: true, entries: readEntries_(ent), settings: readSettings_(cfg) });
  } finally {
    lock.releaseLock();
  }
}

function sheet_(ss, name, header) {
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); sh.setFrozenRows(1); }
  return sh;
}

function readEntries_(sh) {
  const v = sh.getDataRange().getValues();
  return v.slice(1).filter(r => r[0]).map(r => ({
    id: r[0], ngay: dateStr_(r[1]), nguoi: r[2], sotien: Number(r[3]) || 0, ghichu: r[4], taoluc: String(r[5])
  }));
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
