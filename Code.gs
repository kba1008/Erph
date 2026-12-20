
const SS_ID = "15qXW76aBfW6w2gMqUjSLOoFfJXX3emAy60jROZOn7kk"; 
const MAIN_FOLDER_ID = "1UaRu8fInaCWKgvL-Sxbo9UZKpOG4d3KU"; 
const SHEET_NAME_USER = "user";
const SHEET_NAME_GROUPS = "groups";
const SHEET_NAME_FOLDERS = "Folders"; 
const SHEET_NAME_RATINGS = "Ratings";
const SHEET_NAME_API = "API_KEY";
const MASTER_CODE = "101010"; // sama dengan kod Akses Master Admin dalam index.html
const GOOGLE_CLIENT_ID = "1069445355837-u97af72e6kh3olq6hd8tkpq6vboodn7n.apps.googleusercontent.com"; // sama dengan data-client_id dalam index.html

let _ssCache = null;
function getSS() { if (!_ssCache) _ssCache = SpreadsheetApp.openById(SS_ID); return _ssCache; }

// --- Prestasi penggunaan serentak ---
// Baca hanya kolum yang perlu, bukan seluruh tab.
function bacaTab_(name, cols) {
  const sheet = getSS().getSheetByName(name);
  if (!sheet) return [];
  const rows = sheet.getLastRow();
  if (rows < 1) return [];
  return sheet.getRange(1, 1, rows, cols).getValues();
}
// Cache bacaan pendek: ramai pengguna serentak berkongsi hasil yang sama
// dalam tempoh TTL, jadi pelayan tidak membaca tab penuh berulang kali.
// Setiap tulisan menaikkan versi cache -> bacaan seterusnya segar semula.
function versiCache_() {
  try { return CacheService.getScriptCache().get('erph_ver') || '1'; } catch (e) { return '1'; }
}
function naikkanVersiCache_() {
  try {
    const c = CacheService.getScriptCache();
    c.put('erph_ver', String((parseInt(c.get('erph_ver') || '1', 10) || 1) + 1), 21600);
  } catch (e) {}
}
function cacheBaca_(key, ttl, fn) {
  let cache = null, kunci = key + '|v' + versiCache_();
  try {
    cache = CacheService.getScriptCache();
    const ada = cache.get(kunci);
    if (ada) return JSON.parse(ada);
  } catch (e) { cache = null; }
  const hasil = fn();
  try { if (cache) cache.put(kunci, JSON.stringify(hasil), ttl); } catch (e) {}
  return hasil;
}
// Kunci tulisan: elak dua pengguna serentak bertindih baris / pendua.
function denganKunci_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { status: "error", message: "Pelayan sedang sibuk dengan pengguna lain. Sila cuba sekali lagi." };
  try { return fn(); } finally { lock.releaseLock(); }
}
function getSheetSafe(name, headers) {
  const ss = getSS();
  let sheet = ss.getSheetByName(name);
  if (!sheet) { sheet = ss.insertSheet(name); if (headers) sheet.appendRow(headers); }
  return sheet;
}

// Semakan kesihatan: buka URL Web App dalam pelayar untuk sahkan deployment aktif.
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ status: "success", message: "eRPH API aktif." })).setMimeType(ContentService.MimeType.JSON);
}

// ROUTER UTAMA
function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const action = req.action;
    const data = req.data || {};
    let result;
    const TINDAKAN_TULIS = ["signup", "createWeek", "saveGroup", "updateGroup", "deleteGroup",
      "resetUserPassword", "changePassword", "deleteUser", "reorderWeeks", "renameWeek",
      "deleteWeek", "deleteFile", "rateStar", "saveReflection", "setLicense",
      "updatePDF", "saveStickyNote", "clearStickyNote", "setMyAiUrl",
      "setMarkahTetapan", "resetMarkah"];
    const jalankan = function() {

    if (action === "login") result = verifyUserLogin(data.email || data.ic, data.password);
    else if (action === "signup") result = registerUserToDrive(data);
    else if (action === "getWeeks") result = getAvailableWeeks(data.group, data.role, data.userName);
    else if (action === "createWeek") result = backendCreateFolder(data.weekName, data.group);
    else if (action === "upload") result = backendUpload(data);
    else if (action === "saveGroup") result = saveGroup(data.groupName, data.adminEmail, data.memberEmailsStr);
    else if (action === "getAdminSubmissionsData") result = getAdminSubmissionsData(data.group, data.week);
    else if (action === "getTeacherFiles") result = getTeacherFiles(data.group, data.week, data.userName);
    
    // FUNGSI RATING & RANKING
    else if (action === "rateStar") result = backendRateStar(data);
    else if (action === "saveComment") result = backendSaveComment(data);
    else if (action === "getLeaderboard") result = backendGetLeaderboard(data);
    else if (action === "getGlobalStats") result = backendGetGlobalStats();

    // FUNGSI MASTER
    else if (action === "getAllGroups") result = backendGetAllGroups();
    else if (action === "updateGroup") result = backendUpdateGroup(data);
    else if (action === "deleteGroup") result = backendDeleteGroup(data.groupName);
    else if (action === "getAllUsers") result = backendGetAllUsers();
    else if (action === "resetUserPassword") result = backendResetPassword(data.email || data.ic);
    else if (action === "changePassword") result = backendChangePassword(data.email || data.ic, data.newPass);
    else if (action === "deleteUser") result = backendDeleteUser(data.email || data.ic);

    // FUNGSI BAHARU 2026-12-18
    else if (action === "googleLogin") result = backendGoogleLogin(data);
    else if (action === "reorderWeeks") result = backendReorderWeeks(data);
    else if (action === "getPDFContent") result = backendGetPDFContent(data);
    else if (action === "getThumbnails") result = backendGetThumbnails(data);
    else if (action === "updatePDF") result = backendUpdatePDF(data);
    else if (action === "renameWeek") result = backendRenameWeek(data);
    else if (action === "deleteWeek") result = backendDeleteWeek(data);
    else if (action === "deleteFile") result = backendDeleteFile(data);
    else if (action === "saveReflection") result = backendSaveReflection(data);
    else if (action === "getMasterData") result = backendGetMasterData();
    else if (action === "getPublicLeaderboard") result = backendGetPublicLeaderboard(data);
    else if (action === "getPublicChecklist") result = backendGetPublicChecklist(data);
    else if (action === "getPublicMatrix") result = backendGetPublicMatrix(data);
    else if (action === "getLicense") result = backendGetLicense();
    else if (action === "setLicense") result = backendSetLicense(data);
    else if (action === "saveStickyNote") result = backendSaveStickyNote(data);
    else if (action === "clearStickyNote") result = backendClearStickyNote(data);
    else if (action === "getMyGroups") result = backendGetMyGroups(data);
    else if (action === "getMyAiUrl") result = backendGetMyAiUrl(data);
    else if (action === "setMyAiUrl") result = backendSetMyAiUrl(data);
    else if (action === "getMarkahTetapan") result = backendGetMarkahTetapan();
    else if (action === "setMarkahTetapan") result = backendSetMarkahTetapan(data);
    else if (action === "resetMarkah") result = backendResetMarkah(data);
    else result = { status: "error", message: "Action tidak dikenali: " + action };
    return result;
    };
    if (TINDAKAN_TULIS.indexOf(action) !== -1) result = denganKunci_(jalankan);
    else jalankan();
    if (action === "upload" || action === "saveComment" || TINDAKAN_TULIS.indexOf(action) !== -1) naikkanVersiCache_();

    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}


// Emel sah sahaja — No. IC tidak lagi diterima di mana-mana.
function emelSah_(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || "").trim().toLowerCase()); }
function pecahSenaraiEmel_(str) {
  const sah = [], tidakSah = [], nampak = {};
  String(str || "").split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean).forEach(e => {
    if (emelSah_(e)) { if (!nampak[e]) { nampak[e] = 1; sah.push(e); } }
    else tidakSah.push(e);
  });
  return { sah: sah, tidakSah: tidakSah };
}
function sahkanSenaraiKumpulan_(adminEmail, memberEmailsStr) {
  const admin = pecahSenaraiEmel_(adminEmail);
  const ahli = pecahSenaraiEmel_(memberEmailsStr);
  const buruk = admin.tidakSah.concat(ahli.tidakSah);
  if (buruk.length) return { ralat: "Entri bukan emel sah: " + buruk.join(", ") + ". Sila guna emel guru sahaja, No. IC tidak lagi diterima." };
  if (admin.sah.length === 0) return { ralat: "Sila isi sekurang-kurangnya satu Emel Admin Kumpulan yang sah." };
  return { admin: admin.sah.join(", "), ahli: ahli.sah.join(", ") };
}

function verifyUserLogin(email, password) {
  try {
    const ss = getSS();
    const userSheet = ss.getSheetByName(SHEET_NAME_USER);
    const groupSheet = ss.getSheetByName(SHEET_NAME_GROUPS);
    
    const userData = userSheet.getDataRange().getValues();
    let validUser = null;
    const inputEmail = String(email || "").trim().toLowerCase();
    
    for (let i = 1; i < userData.length; i++) {
       let uEmail = String(userData[i][2]).trim().toLowerCase();
       if (uEmail === inputEmail) {
         if (String(userData[i][3]) === String(password)) {
           validUser = { name: userData[i][1], email: uEmail }; 
         } else {
           return { found: false, message: "Kata laluan salah." };
         }
         break;
       }
    }
    
    if (!validUser) return { found: false, message: "Emel tidak berdaftar." };

    const groupData = groupSheet ? groupSheet.getDataRange().getValues() : [];
    let accessList = [];
    
    for (let i = 1; i < groupData.length; i++) {
       let gName = groupData[i][0];
       let admins = String(groupData[i][1]).toLowerCase().split(',').map(s=>s.trim());
       let members = String(groupData[i][3]).toLowerCase().split(',').map(s=>s.trim());
       
       if (admins.includes(inputEmail)) {
         accessList.push({ group: gName, role: "ADMIN_KUMPULAN" });
       } 
       else if (members.includes(inputEmail)) {
         accessList.push({ group: gName, role: "GURU" });
       }
    }

    return { 
      found: true, 
      name: validUser.name, 
      email: validUser.email,
      groups: accessList 
    };

  } catch (err) { return { found: false, message: "Ralat: " + err.toString() }; }
}

function registerUserToDrive(data) {
  try {
    let sheet = getSheetSafe(SHEET_NAME_USER, ["Timestamp", "Nama", "Email", "Password", "Role", "Group"]);
    const allData = sheet.getDataRange().getValues();
    const nama = String((data && data.name) || "").trim();
    const kataLaluan = String((data && data.pass) || "");
    const inputEmail = String((data && (data.email || data.ic)) || "").trim().toLowerCase();
    if (!nama || !kataLaluan) {
      return { status: "error", message: "Sila lengkapkan nama penuh dan kata laluan." };
    }
    if (!emelSah_(inputEmail)) {
      return { status: "error", message: "Sila masukkan emel yang sah (Gmail/Delima). No. IC tidak digunakan lagi." };
    }
    for (let i = 1; i < allData.length; i++) {
      let sheetEmail = allData[i][2] ? allData[i][2].toString().trim().toLowerCase() : "";
      if (sheetEmail === inputEmail) {
        return { status: "error", message: "Emel ini sudah berdaftar. Sila log masuk menggunakan emel dan kata laluan anda." };
      }
    }
    sheet.appendRow([new Date(), nama, inputEmail, kataLaluan, "GURU", "PENDING"]);
    // Pulangkan objek berstatus success (bukan teks sahaja) supaya frontend
    // papar popup berjaya dan terus auto log masuk. Kumpulan turut
    // dipulangkan jika emel ini sudah ditag Admin sebelum mendaftar.
    return {
      status: "success",
      message: "Pendaftaran Berjaya!",
      name: nama,
      email: inputEmail,
      groups: senaraiKumpulanUntuk_(inputEmail)
    };
  } catch (err) {
    return { status: "error", message: "Gagal mendaftar: " + err.toString() };
  }
}

// Format nama folder minggu DIKUNCI: MINGGU 1 hingga MINGGU 44 sahaja
// (MAKLUMAT UTAMA kekal dibenarkan sebagai folder khas sedia ada).
function normalNamaMinggu_(nama) {
  const n = String(nama || "").trim().replace(/\s+/g, " ").toUpperCase();
  // Ketua hanya taip nombor sahaja: 10 -> MINGGU 10.
  if (/^\d+$/.test(n)) return "MINGGU " + parseInt(n, 10);
  return n;
}
function namaMingguSah_(nama) {
  return /^MINGGU (?:[1-9]|[1-3][0-9]|4[0-4])$/.test(nama) || nama === "MAKLUMAT UTAMA";
}
const MESEJ_FORMAT_MINGGU = "Tidak diterima. Taip nombor minggu sahaja, 1 hingga 44 (contoh: 10 untuk folder MINGGU 10).";

function backendCreateFolder(weekName, groupName) {
  weekName = normalNamaMinggu_(weekName);
  if (!namaMingguSah_(weekName)) return { status: "error", message: MESEJ_FORMAT_MINGGU };
  try {
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
    if(!groupSheet) return { status: "error", message: "Tab 'groups' tiada." };
    const groups = groupSheet.getDataRange().getValues();
    let targetParentId = MAIN_FOLDER_ID;
    for(let i=1; i<groups.length; i++) { if(groups[i][0] === groupName) { targetParentId = groups[i][2]; break; } }
    
    const folderSedia = bacaTab_(SHEET_NAME_FOLDERS, 4);
    for (let i = 1; i < folderSedia.length; i++) {
      if (folderSedia[i][3] === groupName && normalNamaMinggu_(folderSedia[i][0]) === weekName) {
        return { status: "error", message: "Folder '" + weekName + "' sudah wujud dalam kumpulan ini." };
      }
    }
    const newFolder = DriveApp.getFolderById(targetParentId).createFolder(weekName);
    newFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    let folderSheet = getSheetSafe(SHEET_NAME_FOLDERS, ["Week", "ID", "Date", "GroupName"]);
    folderSheet.appendRow([weekName, newFolder.getId(), new Date(), groupName]);
    return { status: "success", message: "Folder " + weekName + " berjaya dicipta." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function getAvailableWeeks(groupName, role, userName) {
  return cacheBaca_('weeks|' + groupName + '|' + (role || '') + '|' + (userName || ''), 15, function() {
    const data = bacaTab_(SHEET_NAME_FOLDERS, 4).slice(1);
    const weeks = data.filter(r => r[3] === groupName).map(r => r[0]).reverse();
    if (!role) return weeks;
    const rateData = bacaTab_(SHEET_NAME_RATINGS, 7);
    const kira = {};
    for (let i = 1; i < rateData.length; i++) {
      const r = rateData[i];
      if (r[1] !== groupName) continue;
      if (role === 'GURU' && r[3] !== userName) continue;
      const k = r[2];
      if (!kira[k]) kira[k] = { total: 0, verified: 0, buatSemula: 0 };
      kira[k].total++;
      const bintangM = parseInt(r[6]) || 0;
      if (bintangM >= 2) kira[k].verified++;
      else if (bintangM === 1) kira[k].buatSemula++;
    }
    return weeks.map(w => {
      const k = kira[w] || { total: 0, verified: 0, buatSemula: 0 };
      let status = 'DEFAULT';
      if (role === 'GURU') status = k.total === 0 ? 'RED' : (k.buatSemula > 0 ? 'REDO' : (k.verified < k.total ? 'YELLOW' : 'GREEN'));
      else if (role === 'ADMIN') status = (k.total > 0 && k.verified < k.total) ? 'RED' : (k.total > 0 ? 'YELLOW' : 'DEFAULT');
      return { name: w, status: status };
    });
  });
}

function backendUpload(obj) {
  try {
    const folderSheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    const folderData = folderSheet.getDataRange().getValues();
    let targetId = "";
    for(let i=1; i<folderData.length; i++) { 
      if(folderData[i][0] === obj.week && folderData[i][3] === obj.group) { targetId = folderData[i][1]; break; } 
    }
    if(!targetId) return "Ralat: Folder minggu tidak dijumpai.";
    
    const newFileName = "[" + obj.userName + "] " + obj.fileName;
    const blob = Utilities.newBlob(Utilities.base64Decode(obj.data), obj.mimeType, newFileName);
    const newFile = DriveApp.getFolderById(targetId).createFile(blob);
    newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment"]);
    const hasilAppend = denganKunci_(function() {
      rateSheet.appendRow([new Date(), obj.group, obj.week, obj.userName, newFile.getId(), newFileName, 0, ""]);
      return { status: "success" };
    });
    if (hasilAppend.status !== "success") return "Ralat Upload: pelayan sibuk, sila cuba lagi.";

    return newFile.getUrl();
  } catch(e) { return "Ralat Upload: " + e.toString(); }
}

function saveGroup(groupName, adminEmail, memberEmailsStr) {
  try {
    const semak = sahkanSenaraiKumpulan_(adminEmail, memberEmailsStr);
    if (semak.ralat) return { status: "error", message: semak.ralat };
    const userSheet = getSheetSafe(SHEET_NAME_USER, ["Timestamp", "Nama", "Email", "Password", "Role", "Group"]);
    const groupFolder = DriveApp.getFolderById(MAIN_FOLDER_ID).createFolder(groupName);
    groupFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    let groupSheet = getSheetSafe(SHEET_NAME_GROUPS, ["Nama Kumpulan", "Admin Emel", "Folder ID", "Ahli"]);
    groupSheet.appendRow([groupName, semak.admin, groupFolder.getId(), semak.ahli]);
    
    return { status: "success", message: "Kumpulan berjaya didaftarkan!" };
  } catch (e) { return { status: "error", message: "Ralat Kumpulan: " + e.toString() }; }
}

const KEPALA_RATINGS = ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating",
  "Comment", "AIRating", "Reflection", "EditedBy", "EditedAt", "StickyNote", "StickyBy", "StickyAt",
  "CommentBy", "CommentAt"];
// Link penjana AI sendiri setiap pengguna (kolum G tab user: AiUrl).
// Kosong = guna link default admin dalam index.html baris ke-6.
function barisPenggunaEmel_(email) {
  const sheet = getSheetSafe(SHEET_NAME_USER, ["Timestamp", "Nama", "Email", "Password", "Role", "Group", "AiUrl"]);
  if (sheet.getLastColumn() < 7) sheet.getRange(1, 7).setValue("AiUrl");
  const raw = sheet.getDataRange().getValues();
        const tetapanGS = tetapanMarkah_();
        const resetGS = masaResetMarkah_();
  const emel = String(email || "").toLowerCase().trim();
  for (let i = 1; i < raw.length; i++) {
    if (String(raw[i][2]).toLowerCase().trim() === emel) return { sheet: sheet, row: i + 1, aiUrl: String(raw[i][6] || "") };
  }
  return { sheet: sheet, row: -1, aiUrl: "" };
}
function backendGetMyAiUrl(data) {
  try {
    const b = barisPenggunaEmel_(data.email);
    return { status: "success", aiUrl: b.aiUrl || "" };
  } catch (e) { return { status: "error", message: e.toString() }; }
}
function backendSetMyAiUrl(data) {
  try {
    const url = String(data.aiUrl || "").trim();
    if (url && !/^https:\/\/[^\s]+\.[^\s]+/.test(url))
      return { status: "error", message: "Link tidak sah. Mesti bermula https:// dan lengkap." };
    const b = barisPenggunaEmel_(data.email);
    if (b.row === -1) return { status: "error", message: "Akaun emel tidak jumpa. Daftar akaun dahulu." };
    b.sheet.getRange(b.row, 7).setValue(url);
    return { status: "success", aiUrl: url,
      message: url ? "Link penjana AI anda dikunci pada akaun." : "Link sendiri dipadam. Kembali kepada link default admin." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function getRatingsMap(rawSediaAda) {
  const data = rawSediaAda || bacaTab_(SHEET_NAME_RATINGS, 17);
  let map = {};
  for(let i=1; i<data.length; i++) {
    map[data[i][4]] = { rating: data[i][6], comment: data[i][7], aiRating: data[i][8] || 0,
      reflection: data[i][9] || "", editedBy: data[i][10] || "",
      editedAt: data[i][11] ? new Date(data[i][11]).toISOString() : "",
      stickyNote: data[i][12] || "", stickyBy: data[i][13] || "",
      stickyAt: data[i][14] ? new Date(data[i][14]).toISOString() : "",
      commentBy: data[i][15] || "",
      commentAt: data[i][16] ? new Date(data[i][16]).toISOString() : "" };
  }
  return map;
}
// Cari baris Ratings fail ini; cipta jika belum ada (untuk rekod edit/nota ketua).
function barisRatingsFail_(data) {
  const sheet = getSheetSafe(SHEET_NAME_RATINGS, KEPALA_RATINGS);
  if (sheet.getLastColumn() < 17) sheet.getRange(1, 1, 1, 17).setValues([KEPALA_RATINGS]);
  const raw = sheet.getDataRange().getValues();
  for (let i = 1; i < raw.length; i++) if (raw[i][4] === data.fileId) return { sheet: sheet, row: i + 1 };
  sheet.appendRow([new Date(), data.group || "", data.week || "", data.teacherName || "",
    data.fileId, data.fileName || "", 0, "", 0, "", "", "", "", "", "", "", ""]);
  return { sheet: sheet, row: sheet.getLastRow() };
}
function backendSaveStickyNote(data) {
  try {
    if (!data.fileId || !String(data.note || "").trim()) return { status: "error", message: "Nota ketua kosong." };
    const b = barisRatingsFail_(data);
    b.sheet.getRange(b.row, 13, 1, 3).setValues([[String(data.note).trim(), data.stickyBy || "", new Date()]]);
    return { status: "success", message: "Nota ketua dihantar kepada cikgu." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}
function backendClearStickyNote(data) {
  try {
    const b = barisRatingsFail_(data);
    b.sheet.getRange(b.row, 13, 1, 3).setValues([["", "", ""]]);
    return { status: "success", message: "Nota ketua ditandakan selesai." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function getAdminSubmissionsData(groupName, weekName) {
  return cacheBaca_('adminData|' + groupName + '|' + weekName, 15, function() {
  try {
    const userSheet = getSS().getSheetByName(SHEET_NAME_USER);
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
    const groupData = groupSheet.getDataRange().getValues();
    let teacherEmails = [];
    
    for(let i=1; i<groupData.length; i++) {
        if(groupData[i][0] === groupName) {
            teacherEmails = String(groupData[i][3]).toLowerCase().split(',').map(s=>s.trim());
            break;
        }
    }
    
    const users = userSheet.getDataRange().getValues();
    let teachers = [];
    for(let i=1; i<users.length; i++) {
        let uEmail = String(users[i][2]).toLowerCase().trim();
        if(teacherEmails.includes(uEmail)) teachers.push(users[i][1]);
    }

    const folderSheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    const folderData = folderSheet.getDataRange().getValues();
    let targetId = "";
    for(let i=1; i<folderData.length; i++) { 
      if(folderData[i][0] === weekName && folderData[i][3] === groupName) { targetId = folderData[i][1]; break; } 
    }
    if(!targetId) return { status: "error", message: "Folder tidak wujud" };

    const folder = DriveApp.getFolderById(targetId);
    const files = folder.getFiles();
    let allFiles = [];
    while(files.hasNext()) {
      let f = files.next();
      allFiles.push({ id: f.getId(), name: f.getName(), url: f.getUrl() });
    }

    const ratingMap = getRatingsMap();
    let dashboardData = [];
    
    teachers.forEach(teacherName => {
        let teacherFiles = allFiles.filter(f => f.name.includes("[" + teacherName + "]"));
        let totalStars = 0;
        teacherFiles.forEach(f => {
           if(ratingMap[f.id]) {
             f.rating = ratingMap[f.id].rating;
             f.comment = ratingMap[f.id].comment;
             f.aiRating = ratingMap[f.id].aiRating;
             f.reflection = ratingMap[f.id].reflection || "";
             f.editedBy = ratingMap[f.id].editedBy || ""; f.editedAt = ratingMap[f.id].editedAt || "";
             f.stickyNote = ratingMap[f.id].stickyNote || ""; f.stickyBy = ratingMap[f.id].stickyBy || "";
             f.stickyAt = ratingMap[f.id].stickyAt || "";
             f.commentBy = ratingMap[f.id].commentBy || ""; f.commentAt = ratingMap[f.id].commentAt || "";
             totalStars += parseInt(f.rating || 0);
           }
        });

        dashboardData.push({ teacherName: teacherName, files: teacherFiles, totalStars: totalStars });
    });

    return { status: "success", data: dashboardData };
  } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

function getTeacherFiles(groupName, weekName, userName) {
  return cacheBaca_('teacherFiles|' + groupName + '|' + weekName + '|' + userName, 15, function() {
  try {
    const folderSheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    const folderData = folderSheet.getDataRange().getValues();
    let targetId = "";
    for(let i=1; i<folderData.length; i++) { 
      if(folderData[i][0] === weekName && folderData[i][3] === groupName) { targetId = folderData[i][1]; break; } 
    }
    if(!targetId) return { status: "error", message: "Folder minggu tidak wujud" };

    const folder = DriveApp.getFolderById(targetId);
    const files = folder.getFiles();
    let list = [];
    const rawRatings = bacaTab_(SHEET_NAME_RATINGS, 17);
    const ratingMap = getRatingsMap(rawRatings);

    while(files.hasNext()) {
        let f = files.next();
        if(f.getName().includes("[" + userName + "]")) {
             let fid = f.getId();
             let r = ratingMap[fid] ? ratingMap[fid].rating : 0;
             let c = ratingMap[fid] ? ratingMap[fid].comment : "";
             let air = ratingMap[fid] ? ratingMap[fid].aiRating : 0;
             const rm = ratingMap[fid] || {};
             list.push({ id: fid, name: f.getName(), url: f.getUrl(), rating: r, comment: c, aiRating: air,
               reflection: rm.reflection || "", editedBy: rm.editedBy || "", editedAt: rm.editedAt || "",
               stickyNote: rm.stickyNote || "", stickyBy: rm.stickyBy || "", stickyAt: rm.stickyAt || "",
               commentBy: rm.commentBy || "", commentAt: rm.commentAt || "" }); 
        }
    }
    
    let scores = calculateCumulativeScore(groupName, rawRatings);
    let myScore = scores[userName] ? parseFloat(scores[userName].toFixed(2)) : 0;
    
    return { status: "success", files: list, cumulativeScore: myScore };
  } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

// --- NEW RATING LOGIC ---

function backendRateStar(data) {
  try {
     const sheet = getSheetSafe(SHEET_NAME_RATINGS, KEPALA_RATINGS);
     if (!sheet.getRange(1, 16).getValue()) sheet.getRange(1, 16, 1, 2).setValues([["CommentBy", "CommentAt"]]);
     const raw = sheet.getDataRange().getValues();
     let rowToUpdate = -1;
     
     for(let i=1; i<raw.length; i++) {
       if(raw[i][4] === data.fileId) { rowToUpdate = i + 1; break; }
     }
     
     const komenSedia = rowToUpdate !== -1 ? String(raw[rowToUpdate - 1][7] || '').trim() : '';
     const komenBaharu = String(data.comment || '').trim();
     if ((parseInt(data.rating) || 0) < 2 && !komenSedia && !komenBaharu) {
       return { status: "error", message: "Bintang bawah 2 wajib ada komen supaya guru tahu apa yang salah dan perlu dibuat semula." };
     }
     if(rowToUpdate !== -1) {
       sheet.getRange(rowToUpdate, 7).setValue(data.rating);
       if (komenBaharu) { sheet.getRange(rowToUpdate, 8).setValue(komenBaharu);
         sheet.getRange(rowToUpdate, 16, 1, 2).setValues([[data.adminName || "", new Date()]]); }
     } else {
       sheet.appendRow([new Date(), data.group, data.week, data.teacherName, data.fileId, data.fileName, data.rating, komenBaharu, 0, "", "", "", "", "", "", komenBaharu ? (data.adminName || "") : "", komenBaharu ? new Date() : ""]);
     }
     return { status: "success", message: "Rating Disimpan" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendSaveComment(data) {
  // Ulasan manual sahaja — tiada analisis AI.
  try {
     const sheet = getSheetSafe(SHEET_NAME_RATINGS, KEPALA_RATINGS);
     if (!sheet.getRange(1, 16).getValue()) sheet.getRange(1, 16, 1, 2).setValues([["CommentBy", "CommentAt"]]);
     const hasilTulis = denganKunci_(function() {
       const segar = sheet.getDataRange().getValues();
       let baris = -1;
       for (let i = 1; i < segar.length; i++) { if (segar[i][4] === data.fileId) { baris = i + 1; break; } }
       const komen = String(data.comment || "").trim();
       if (baris !== -1) {
         sheet.getRange(baris, 8, 1, 2).setValues([[komen, 0]]);
         sheet.getRange(baris, 16, 1, 2).setValues(komen ? [[data.commentBy || data.adminName || "", new Date()]] : [["", ""]]);
       } else {
         sheet.appendRow([new Date(), data.group, data.week, data.teacherName, data.fileId, data.fileName, 0, komen, 0, "", "", "", "", "", "", komen ? (data.commentBy || data.adminName || "") : "", komen ? new Date() : ""]);
       }
       return { status: "success" };
     });
     if (hasilTulis.status !== "success") return hasilTulis;
     return { status: "success", message: "Ulasan disimpan." };
  } catch(e) { return { status: "error", message: e.toString() }; }
}




function calculateCumulativeScore(group, rawSediaAda) {
  const raw = rawSediaAda || bacaTab_(SHEET_NAME_RATINGS, 15);
  const tetapan = tetapanMarkah_();
  const reset = masaResetMarkah_();
  const final = {}, mingguGuru = {};
  for (let i = 1; i < raw.length; i++) {
    if (raw[i][1] !== group) continue;
    const masa = raw[i][0] instanceof Date ? raw[i][0] : new Date(raw[i][0]);
    if (reset && !isNaN(masa.getTime()) && masa < reset) continue;
    const t = raw[i][3];
    if (!t) continue;
    final[t] = (final[t] || 0) + pointBarisMarkah_(raw[i], tetapan);
    const kunciMinggu = t + '|' + raw[i][2];
    if (!mingguGuru[kunciMinggu]) {
      mingguGuru[kunciMinggu] = 1;
      final[t] += tetapan.konsisten;
    }
  }
  return final;
}

function backendGetLeaderboard(data) {
   return cacheBaca_('leaderboard|' + (data && data.group), 20, function() {
   try {
      let scores = calculateCumulativeScore(data.group);
      let arr = [];
      for(let k in scores) {
         arr.push({ name: k, score: parseFloat(scores[k].toFixed(2)) });
      }
      arr.sort((a, b) => b.score - a.score);
      
      return { status: "success", data: arr.slice(0, 3) };
   } catch(e) { return { status: "error", message: e.toString() }; }
   });
}

function backendGetGlobalStats() {
  return cacheBaca_('globalStats', 30, function() {
    try {
        const sheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment"]);
        const raw = sheet.getDataRange().getValues();
        let stats = {}; 
        
        for(let i=1; i<raw.length; i++) {
            let grp = raw[i][1];
            let name = raw[i][3];
            const masaGS = raw[i][0] instanceof Date ? raw[i][0] : new Date(raw[i][0]);
            if (resetGS && !isNaN(masaGS.getTime()) && masaGS < resetGS) continue;
            let key = grp + "|" + name;
            if(!stats[key]) stats[key] = 0;
            stats[key] += pointBarisMarkah_(raw[i], tetapanGS);
        }
        
        let result = [];
        for(let k in stats) {
            let parts = k.split('|');
            result.push({ group: parts[0], name: parts[1], total: stats[k] });
        }
        result.sort((a, b) => b.total - a.total);
        return { status: "success", data: result };
    } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

function backendGetAllGroups() {
  return cacheBaca_('allGroups', 30, function() {
  try {
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
    if (!groupSheet) return { status: "success", data: [] };
    const groups = groupSheet.getDataRange().getValues();
    let result = [];
    for (let i = 1; i < groups.length; i++) {
      result.push({ groupName: groups[i][0], adminEmail: groups[i][1], members: groups[i][3] });
    }
    return { status: "success", data: result };
  } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

function backendUpdateGroup(data) {
  try {
    const groupName = data.groupName;
    const semak = sahkanSenaraiKumpulan_(data.adminEmail, data.memberEmailsStr);
    if (semak.ralat) return { status: "error", message: semak.ralat };
    const newAdminEmail = semak.admin;
    const newMembersStr = semak.ahli;
    
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);

    const groupData = groupSheet.getDataRange().getValues();
    let groupRow = -1;
    for(let i = 1; i < groupData.length; i++) {
      if(groupData[i][0] === groupName) { groupRow = i + 1; break; }
    }
    if(groupRow === -1) return { status: "error", message: "Kumpulan tidak dijumpai." };
    
    groupSheet.getRange(groupRow, 2).setValue(newAdminEmail);
    groupSheet.getRange(groupRow, 4).setValue(newMembersStr);
    
    return { status: "success", message: "Kumpulan berjaya dikemaskini!" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendDeleteGroup(groupName) {
  try {
    const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
    const groupData = groupSheet.getDataRange().getValues();
    for(let i = groupData.length - 1; i >= 1; i--) {
      if(groupData[i][0] === groupName) { groupSheet.deleteRow(i + 1); break; }
    }
    
    return { status: "success", message: "Kumpulan berjaya dipadam!" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendGetAllUsers() {
  return cacheBaca_('allUsers', 30, function() {
  try {
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const data = sheet.getDataRange().getValues();
    let users = [];
    for(let i=1; i<data.length; i++) {
      users.push({ 
        name: data[i][1], 
        email: data[i][2], 
        password: data[i][3], 
        group: data[i][5] 
      });
    }
    return { status: "success", data: users };
  } catch(e) { return { status: "error", message: e.toString() }; }
  });
}

// Satu panggilan untuk seluruh panel Master (dulu 4 panggilan berasingan).
function backendGetMasterData() {
  const groups = backendGetAllGroups();
  const users = backendGetAllUsers();
  const stats = backendGetGlobalStats();
  const lesen = backendGetLicense();
  return {
    status: "success",
    groups: groups.data || [],
    users: users.data || [],
    stats: stats.data || [],
    endDate: lesen.endDate || ""
  };
}

function backendResetPassword(email) {
  try {
    const sheet = getSS().getSheetByName(SHEET_NAME_USER);
    const data = sheet.getDataRange().getValues();
    let row = -1;
    for(let i=1; i<data.length; i++) {
      if(data[i][2].toString().trim().toLowerCase() === String(email || "").trim().toLowerCase()) {
        row = i + 1;
        break;
      }
    }
    if(row !== -1) {
      sheet.getRange(row, 4).setValue("skselama1008");
      return { status: "success", message: "Kata laluan telah direset kepada: skselama1008" };
    }
    return { status: "error", message: "Pengguna tidak dijumpai" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendChangePassword(email, newPass) {
  try {
    const sheet = getSheetSafe(SHEET_NAME_USER);
    const data = sheet.getDataRange().getValues();
    let row = -1;
    for(let i=1; i<data.length; i++) {
      if(data[i][2].toString().trim().toLowerCase() === String(email || "").trim().toLowerCase()) {
        row = i + 1;
        break;
      }
    }
    if(row !== -1) {
      sheet.getRange(row, 4).setValue(newPass);
      return { status: "success", message: "Kata laluan berjaya ditukar" };
    }
    return { status: "error", message: "Pengguna tidak dijumpai" };
  } catch(e) { return { status: "error", message: e.toString() }; }
}

function backendDeleteUser(email) {
  const userSheet = getSS().getSheetByName(SHEET_NAME_USER);
  const uData = userSheet.getDataRange().getValues();
  let deleted = false;
  for(let i=uData.length-1; i>=1; i--) {
     if(String(uData[i][2]).trim().toLowerCase() === String(email || "").trim().toLowerCase()) {
       userSheet.deleteRow(i+1);
       deleted = true;
       break; 
     }
  }

  if(deleted) {
     const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
     if(groupSheet) {
         const gData = groupSheet.getDataRange().getValues();
         for(let i=1; i<gData.length; i++) {
            let members = String(gData[i][3]).split(',').map(s=>s.trim());
            if(members.map(s => s.toLowerCase()).includes(String(email || "").trim().toLowerCase())) {
                let newM = members.filter(s => s.toLowerCase() !== String(email || "").trim().toLowerCase()).join(', ');
                groupSheet.getRange(i+1, 4).setValue(newM);
            }
         }
     }
     return { status: 'success', message: 'Pengguna berjaya dipadam.' };
  }
  return { status: 'error', message: 'Emel tidak dijumpai.' };
}

// ============================================================
// FUNGSI BAHARU (2026-12-18) — 8 action yang frontend panggil
// tetapi sebelum ini tiada dalam router: googleLogin,
// reorderWeeks, getPDFContent, updatePDF, renameWeek,
// deleteWeek, deleteFile, saveReflection.
// ============================================================

function senaraiKumpulanUntuk_(email) {
  const groupSheet = getSS().getSheetByName(SHEET_NAME_GROUPS);
  const groupData = groupSheet ? groupSheet.getDataRange().getValues() : [];
  let accessList = [];
  for (let i = 1; i < groupData.length; i++) {
    let gName = groupData[i][0];
    let admins = String(groupData[i][1] || "").toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
    let members = String(groupData[i][3] || "").toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
    if (admins.includes(email)) accessList.push({ group: gName, role: "ADMIN_KUMPULAN" });
    else if (members.includes(email)) accessList.push({ group: gName, role: "GURU" });
  }
  return accessList;
}

// Semak semula kumpulan pengguna yang sudah log masuk (cth baru daftar
// dan Admin baru sahaja tag emelnya) tanpa perlu log keluar/masuk semula.
function backendGetMyGroups(data) {
  try {
    const email = String((data && data.email) || "").trim().toLowerCase();
    if (!emelSah_(email)) return { status: "error", message: "Emel tidak sah." };
    const userSheet = getSS().getSheetByName(SHEET_NAME_USER);
    const userData = userSheet ? userSheet.getDataRange().getValues() : [];
    let nama = "";
    for (let i = 1; i < userData.length; i++) {
      if (String(userData[i][2] || "").trim().toLowerCase() === email) {
        nama = String(userData[i][1] || "").trim();
        break;
      }
    }
    const groups = senaraiKumpulanUntuk_(email);
    if (!nama && groups.length === 0) {
      return { status: "error", message: "Emel ini belum berdaftar dalam sistem." };
    }
    return { status: "success", name: nama || email, email: email, groups: groups };
  } catch (err) {
    return { status: "error", message: "Ralat menyemak kumpulan: " + err.toString() };
  }
}

// Log masuk Google: sahkan token Google di pelayan, kemudian
// semak emel wujud dalam tab user ATAU senarai admin/ahli kumpulan.
function backendGoogleLogin(data) {
  try {
    const email = String((data && data.email) || "").trim().toLowerCase();
    const namaGoogle = String((data && data.name) || "").trim();
    const credential = String((data && data.credential) || "").trim();
    if (!email) return { found: false, message: "Emel Google tidak diterima. Sila cuba log masuk semula." };
    if (!credential) return { found: false, message: "Sesi Google tidak lengkap. Sila hard refresh (Ctrl+Shift+R) dan log masuk semula." };

    // Sahkan token ID Google (aud mesti Client ID app ini, emel mesti sepadan)
    const res = UrlFetchApp.fetch(
      "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential),
      { muteHttpExceptions: true }
    );
    if (res.getResponseCode() !== 200) {
      return { found: false, message: "Token Google tidak sah atau telah tamat. Sila log masuk semula." };
    }
    const info = JSON.parse(res.getContentText());
    if (info.aud !== GOOGLE_CLIENT_ID) {
      return { found: false, message: "Token Google bukan untuk aplikasi ini." };
    }
    if (String(info.email || "").trim().toLowerCase() !== email) {
      return { found: false, message: "Emel Google tidak sepadan dengan token. Sila log masuk semula." };
    }
    if (String(info.email_verified) !== "true") {
      return { found: false, message: "Emel Google belum disahkan oleh Google." };
    }

    // Cari dalam tab user (kolum C = Email)
    const userSheet = getSS().getSheetByName(SHEET_NAME_USER);
    const userData = userSheet ? userSheet.getDataRange().getValues() : [];
    let namaDaftar = "";
    for (let i = 1; i < userData.length; i++) {
      if (String(userData[i][2] || "").trim().toLowerCase() === email) {
        namaDaftar = String(userData[i][1] || "").trim();
        break;
      }
    }

    const groups = senaraiKumpulanUntuk_(email);

    if (!namaDaftar && groups.length === 0) {
      return {
        found: false,
        message: "Emel " + email + " belum didaftarkan dalam sistem. Sila daftar di tab DAFTAR dan maklumkan Admin untuk dimasukkan ke dalam kumpulan."
      };
    }

    return {
      found: true,
      name: namaDaftar || namaGoogle || email,
      email: email,
      groups: groups
    };
  } catch (err) {
    return { found: false, message: "Ralat log masuk Google: " + err.toString() };
  }
}

// Susun semula minggu: frontend hantar susunan paparan; getAvailableWeeks
// membaca baris tab Folders secara terbalik, jadi baris kumpulan ini
// ditulis semula dalam susunan songsang supaya paparan kekal seperti disusun.
function backendReorderWeeks(data) {
  try {
    const group = data.group;
    const order = (data.order || []).map(String);
    if (!group || order.length === 0) return { status: "error", message: "Susunan minggu kosong." };

    const sheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    if (!sheet) return { status: "error", message: "Tab Folders tiada." };
    const rows = sheet.getDataRange().getValues();

    const posisi = [];
    const barisKumpulan = [];
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][3] === group) { posisi.push(i); barisKumpulan.push(rows[i]); }
    }
    if (barisKumpulan.length === 0) return { status: "error", message: "Kumpulan tidak dijumpai." };

    const songsang = order.slice().reverse();
    barisKumpulan.sort((a, b) => {
      let ia = songsang.indexOf(String(a[0])); if (ia === -1) ia = 9999;
      let ib = songsang.indexOf(String(b[0])); if (ib === -1) ib = 9999;
      return ia - ib;
    });
    posisi.forEach((rowIdx, k) => {
      sheet.getRange(rowIdx + 1, 1, 1, 4).setValues([barisKumpulan[k].slice(0, 4)]);
    });
    return { status: "success", message: "Susunan minggu disimpan." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function backendGetPDFContent(data) {
  try {
    const file = DriveApp.getFileById(data.fileId);
    const blob = file.getBlob();
    const bytes = blob.getBytes();
    if (bytes.length > 20 * 1024 * 1024) {
      return { status: "error", message: "Fail PDF terlalu besar untuk dibuka dalam app (melebihi 20MB). Sila buka di tab baru." };
    }
    return {
      status: "success",
      data: Utilities.base64Encode(bytes),
      name: file.getName(),
      mimeType: blob.getContentType()
    };
  } catch (e) { return { status: "error", message: "Gagal muat turun PDF: " + e.toString() }; }
}

// Simpan PDF yang disunting tanpa tukar ID fail (rekod rating kekal terikat).
function backendUpdatePDF(data) {
  try {
    const bytes = Utilities.base64Decode(data.data);
    const res = UrlFetchApp.fetch(
      "https://www.googleapis.com/upload/drive/v3/files/" + encodeURIComponent(data.fileId) + "?uploadType=media",
      {
        method: "patch",
        contentType: "application/pdf",
        headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
        payload: bytes,
        muteHttpExceptions: true
      }
    );
    if (res.getResponseCode() !== 200) {
      return { status: "error", message: "Gagal simpan PDF (kod " + res.getResponseCode() + "): " + res.getContentText().substring(0, 200) };
    }
    // Fail Word/gambar yang disunting disimpan sebagai PDF: tukar nama
    // fail (ID sama) dan kemas kini nama dalam rekod Ratings.
    if (data.newName) {
      try {
        const fail = DriveApp.getFileById(data.fileId);
        if (fail.getName() !== data.newName) {
          fail.setName(data.newName);
          const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
          const rate = rateSheet.getDataRange().getValues();
          for (let i = 1; i < rate.length; i++) {
            if (rate[i][4] === data.fileId) rateSheet.getRange(i + 1, 6).setValue(data.newName);
          }
          naikkanVersiCache_();
        }
      } catch (e2) { /* nama gagal tukar tidak batalkan simpanan */ }
    }
    // Rekod siapa yang edit (ketua kumpulan / guru sendiri) + nota pelekat ketua.
    try {
      if (data.editedBy || (data.stickyNotes && data.stickyNotes.length)) {
        const b = barisRatingsFail_(data);
        if (data.editedBy) b.sheet.getRange(b.row, 11, 1, 2).setValues([[data.editedBy, new Date()]]);
        if (data.stickyNotes && data.stickyNotes.length) {
          b.sheet.getRange(b.row, 13, 1, 3).setValues([[
            data.stickyNotes.join("\n"), data.editedBy || "", new Date()]]);
        }
      }
    } catch (e3) { /* rekod gagal tidak batalkan simpanan fail */ }
    return { status: "success", message: "PDF berjaya disimpan." };
  } catch (e) { return { status: "error", message: "Gagal simpan PDF: " + e.toString() }; }
}

function cariBarisFolder_(sheet, weekName, groupName) {
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === weekName && rows[i][3] === groupName) return { row: i + 1, id: rows[i][1] };
  }
  return null;
}

function backendRenameWeek(data) {
  try {
    const oldName = String(data.oldName || "").trim();
    const newName = normalNamaMinggu_(data.newName);
    const group = data.group;
    if (!oldName || !newName) return { status: "error", message: "Nama minggu tidak lengkap." };
    if (!namaMingguSah_(newName)) return { status: "error", message: MESEJ_FORMAT_MINGGU };

    const sheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    if (!sheet) return { status: "error", message: "Tab Folders tiada." };
    if (cariBarisFolder_(sheet, newName, group)) {
      return { status: "error", message: "Folder '" + newName + "' sudah wujud dalam kumpulan ini." };
    }
    const jumpa = cariBarisFolder_(sheet, oldName, group);
    if (!jumpa) return { status: "error", message: "Folder '" + oldName + "' tidak dijumpai." };

    DriveApp.getFolderById(jumpa.id).setName(newName);
    sheet.getRange(jumpa.row, 1).setValue(newName);

    // Kemas kini rekod rating minggu lama
    const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
    const rate = rateSheet.getDataRange().getValues();
    for (let i = 1; i < rate.length; i++) {
      if (rate[i][1] === group && rate[i][2] === oldName) rateSheet.getRange(i + 1, 3).setValue(newName);
    }
    return { status: "success", message: "Folder ditukar nama kepada '" + newName + "'." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function backendDeleteWeek(data) {
  try {
    const weekName = String(data.weekName || "").trim();
    const group = data.group;
    if (weekName === "MAKLUMAT UTAMA") {
      return { status: "error", message: "Folder MAKLUMAT UTAMA dilindungi dan tidak boleh dipadam." };
    }
    const sheet = getSS().getSheetByName(SHEET_NAME_FOLDERS);
    if (!sheet) return { status: "error", message: "Tab Folders tiada." };
    const jumpa = cariBarisFolder_(sheet, weekName, group);
    if (!jumpa) return { status: "error", message: "Folder '" + weekName + "' tidak dijumpai." };

    DriveApp.getFolderById(jumpa.id).setTrashed(true);
    sheet.deleteRow(jumpa.row);

    // Buang rekod rating minggu ini
    const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
    const rate = rateSheet.getDataRange().getValues();
    for (let i = rate.length - 1; i >= 1; i--) {
      if (rate[i][1] === group && rate[i][2] === weekName) rateSheet.deleteRow(i + 1);
    }
    return { status: "success", message: "Folder '" + weekName + "' berjaya dipadam." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}

function backendDeleteFile(data) {
  try {
    DriveApp.getFileById(data.fileId).setTrashed(true);
    const rateSheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
    const rate = rateSheet.getDataRange().getValues();
    for (let i = rate.length - 1; i >= 1; i--) {
      if (rate[i][4] === data.fileId) rateSheet.deleteRow(i + 1);
    }
    return { status: "success", message: "Fail berjaya dipadam." };
  } catch (e) { return { status: "error", message: "Gagal padam fail: " + e.toString() }; }
}

// Refleksi guru disimpan di kolum J (Reflection) tab Ratings.
function backendSaveReflection(data) {
  try {
    const sheet = getSheetSafe(SHEET_NAME_RATINGS, ["Timestamp", "Group", "Week", "TeacherName", "FileID", "FileName", "Rating", "Comment", "AIRating", "Reflection"]);
    if (!sheet.getRange(1, 10).getValue()) sheet.getRange(1, 10).setValue("Reflection");
    const raw = sheet.getDataRange().getValues();
    for (let i = 1; i < raw.length; i++) {
      if (raw[i][4] === data.fileId) {
        sheet.getRange(i + 1, 10).setValue(data.reflection || "");
        return { status: "success", message: "Refleksi disimpan." };
      }
    }
    return { status: "error", message: "Rekod fail tidak dijumpai untuk refleksi." };
  } catch (e) { return { status: "error", message: e.toString() }; }
}


// Tarikh tamat lesen disimpan dalam Script Properties dan boleh
// diejas oleh Master Admin dari panel KAWALAN PUSAT.
const LESEN_TAMAT_LALAI = "2026-12-31";

function backendGetLicense() {
  try {
    const endDate = PropertiesService.getScriptProperties().getProperty("LESEN_TAMAT") || LESEN_TAMAT_LALAI;
    return { status: "success", startDate: "2023-01-01", endDate: endDate };
  } catch (e) { return { status: "error", message: e.toString(), endDate: LESEN_TAMAT_LALAI }; }
}

function backendSetLicense(data) {
  try {
    if (!data || String(data.masterCode || "") !== MASTER_CODE) {
      return { status: "error", message: "Kod Master Admin tidak sah." };
    }
    const endDate = String(data.endDate || "").trim();
    const padan = endDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!padan) return { status: "error", message: "Format tarikh tidak sah. Guna YYYY-MM-DD." };
    const d = new Date(Number(padan[1]), Number(padan[2]) - 1, Number(padan[3]));
    if (d.getFullYear() !== Number(padan[1]) || d.getMonth() !== Number(padan[2]) - 1 || d.getDate() !== Number(padan[3])) {
      return { status: "error", message: "Tarikh tidak wujud dalam kalendar." };
    }
    PropertiesService.getScriptProperties().setProperty("LESEN_TAMAT", endDate);
    return { status: "success", message: "Tarikh tamat lesen dikemas kini kepada " + endDate + ".", endDate: endDate };
  } catch (e) { return { status: "error", message: e.toString() }; }
}


// ============================================================
// PAPAN PENDAHULU AWAM (paparan hadapan sebelum log masuk)
// Tapisan: kumpulan / keseluruhan + minggu ini / bulan ini /
// sepanjang tahun (ikut tarikh rekod RPH, zon Asia/Kuala_Lumpur).
// Semua pengguna berdaftar dipaparkan, termasuk 0 bintang.
// ============================================================
function backendGetPublicLeaderboard(data) {
  const kumpulan = String((data && data.group) || "");
  const tempoh = ["minggu", "bulan", "tahun"].indexOf(data && data.tempoh) !== -1 ? data.tempoh : "tahun";
  return cacheBaca_('leaderboardAwam|' + kumpulan + '|' + tempoh, 30, function() {
    try {
      const zon = "Asia/Kuala_Lumpur";
      const kini = new Date();
      const bahagian = Utilities.formatDate(kini, zon, "yyyy-MM-dd").split("-").map(Number);
      const hariIni = new Date(bahagian[0], bahagian[1] - 1, bahagian[2]);
      let mula, label;
      if (tempoh === "minggu") {
        const offsetIsnin = (hariIni.getDay() + 6) % 7;
        mula = new Date(hariIni); mula.setDate(hariIni.getDate() - offsetIsnin);
        label = "Minggu Ini";
      } else if (tempoh === "bulan") {
        mula = new Date(bahagian[0], bahagian[1] - 1, 1);
        label = "Bulan Ini";
      } else {
        mula = new Date(bahagian[0], 0, 1);
        label = "Sepanjang Tahun " + bahagian[0];
      }
      const akhir = new Date(hariIni); akhir.setDate(hariIni.getDate() + 1);

      const kumpulanData = bacaTab_(SHEET_NAME_GROUPS, 4);
      const senaraiKumpulan = [];
      const ahliKumpulan = {};
      for (let i = 1; i < kumpulanData.length; i++) {
        const namaK = String(kumpulanData[i][0] || "").trim();
        if (!namaK) continue;
        senaraiKumpulan.push(namaK);
        ahliKumpulan[namaK] = pecahSenaraiEmel_(String(kumpulanData[i][1] || "") + "," + String(kumpulanData[i][3] || "")).sah;
      }

      const penggunaData = bacaTab_(SHEET_NAME_USER, 6);
      const peta = {};
      for (let i = 1; i < penggunaData.length; i++) {
        const nama = String(penggunaData[i][1] || "").trim();
        const emel = String(penggunaData[i][2] || "").trim().toLowerCase();
        if (!nama || !emelSah_(emel)) continue;
        const kumpulanPengguna = senaraiKumpulan.filter(k => ahliKumpulan[k].indexOf(emel) !== -1);
        if (kumpulan && kumpulanPengguna.indexOf(kumpulan) === -1) continue;
        peta[nama.toLowerCase()] = {
          name: nama,
          group: kumpulan || kumpulanPengguna[0] || "",
          total: 0, files: 0, rated: 0
        };
      }

      const rekod = bacaTab_(SHEET_NAME_RATINGS, 15);
      const tetapanLB = tetapanMarkah_();
      const resetLB = masaResetMarkah_();
      const mingguLB = {};
      for (let i = 1; i < rekod.length; i++) {
        const r = rekod[i];
        if (kumpulan && String(r[1]) !== kumpulan) continue;
        const masa = r[0] instanceof Date ? r[0] : new Date(r[0]);
        if (isNaN(masa.getTime())) continue;
        const masaKL = new Date(Utilities.formatDate(masa, zon, "yyyy-MM-dd'T'HH:mm:ss"));
        if (masaKL < mula || masaKL >= akhir) continue;
        if (resetLB && masa < resetLB) continue;
        const nama = String(r[3] || "").trim();
        if (!nama) continue;
        const kunci = nama.toLowerCase();
        if (!peta[kunci]) {
          if (kumpulan && String(r[1]) !== kumpulan) continue;
          peta[kunci] = { name: nama, group: String(r[1] || ""), total: 0, files: 0, rated: 0 };
        }
        const bintang = parseInt(r[6]) || 0;
        peta[kunci].total += pointBarisMarkah_(r, tetapanLB);
        const kunciMingguLB = kunci + '|' + r[2];
        if (!mingguLB[kunciMingguLB]) { mingguLB[kunciMingguLB] = 1; peta[kunci].total += tetapanLB.konsisten; }
        peta[kunci].files++;
        if (bintang > 0) peta[kunci].rated++;
      }

      const senarai = Object.keys(peta).map(k => peta[k])
        .sort((a, b) => (b.total - a.total) || (b.rated - a.rated) || a.name.localeCompare(b.name));
      return { status: "success", group: kumpulan, tempoh: tempoh, label: label,
               groups: senaraiKumpulan, data: senarai };
    } catch (e) { return { status: "error", message: e.toString() }; }
  });
}

// ============================================================
// DASHBOARD SENARAI SEMAK HANTARAN RPH (paparan hadapan)
// Siapa sudah hantar / belum hantar RPH pada minggu dipilih,
// mengikut kumpulan. Lalai: kumpulan pertama + minggu terkini.
// ============================================================
function backendGetPublicChecklist(data) {
  const kumpulanDiminta = String((data && data.group) || "");
  const mingguDiminta = normalNamaMinggu_(data && data.week);
  return cacheBaca_('checklistAwam|' + kumpulanDiminta + '|' + mingguDiminta, 30, function() {
    try {
      const kumpulanData = bacaTab_(SHEET_NAME_GROUPS, 4);
      const senaraiKumpulan = [];
      const emelAhli = {};
      for (let i = 1; i < kumpulanData.length; i++) {
        const namaK = String(kumpulanData[i][0] || "").trim();
        if (!namaK) continue;
        senaraiKumpulan.push(namaK);
        emelAhli[namaK] = pecahSenaraiEmel_(String(kumpulanData[i][3] || "")).sah;
      }
      const kumpulan = senaraiKumpulan.indexOf(kumpulanDiminta) !== -1
        ? kumpulanDiminta : (senaraiKumpulan[0] || "");

      const folderData = bacaTab_(SHEET_NAME_FOLDERS, 4);
      const mingguKumpulan = [];
      for (let i = 1; i < folderData.length; i++) {
        if (folderData[i][3] === kumpulan) mingguKumpulan.push(String(folderData[i][0]));
      }
      const mingguSah = mingguKumpulan.filter(m => /^MINGGU \d+$/.test(normalNamaMinggu_(m)))
        .sort((a, b) => parseInt(a.replace(/\D/g, ""), 10) - parseInt(b.replace(/\D/g, ""), 10));
      const minggu = mingguKumpulan.indexOf(mingguDiminta) !== -1
        ? mingguDiminta : (mingguSah[mingguSah.length - 1] || mingguKumpulan[mingguKumpulan.length - 1] || "");

      const penggunaData = bacaTab_(SHEET_NAME_USER, 6);
      const namaIkutEmel = {};
      for (let i = 1; i < penggunaData.length; i++) {
        const emel = String(penggunaData[i][2] || "").trim().toLowerCase();
        if (emel) namaIkutEmel[emel] = String(penggunaData[i][1] || "").trim();
      }

      const hantaran = {};
      const rekod = bacaTab_(SHEET_NAME_RATINGS, 7);
      for (let i = 1; i < rekod.length; i++) {
        if (String(rekod[i][1]) !== kumpulan || String(rekod[i][2]) !== minggu) continue;
        const nama = String(rekod[i][3] || "").trim();
        if (!nama) continue;
        const kunci = nama.toLowerCase();
        if (!hantaran[kunci]) hantaran[kunci] = { files: 0, total: 0, reviewed: 0, pendingReview: 0 };
        const bintang = parseInt(rekod[i][6]) || 0;
        hantaran[kunci].files++;
        hantaran[kunci].total += bintang;
        // Disemak ketua kumpulan = sudah diberi bintang; 0 bintang = belum disemak.
        if (bintang > 0) hantaran[kunci].reviewed++;
        else hantaran[kunci].pendingReview++;
      }

      const ahli = (emelAhli[kumpulan] || []).map(emel => {
        const nama = namaIkutEmel[emel] || emel;
        const h = hantaran[nama.toLowerCase()] || { files: 0, total: 0, reviewed: 0, pendingReview: 0 };
        return { name: nama, email: emel, submitted: h.files > 0, files: h.files, total: h.total,
                 reviewed: h.reviewed, pendingReview: h.pendingReview,
                 fullyReviewed: h.files > 0 && h.pendingReview === 0 };
      }).sort((a, b) => (b.submitted - a.submitted) || a.name.localeCompare(b.name));

      const sudah = ahli.filter(a => a.submitted).length;
      const failBelumSemak = ahli.reduce((j, a) => j + a.pendingReview, 0);
      const guruBelumSemak = ahli.filter(a => a.pendingReview > 0).length;
      return { status: "success", groups: senaraiKumpulan, group: kumpulan,
               weeks: mingguKumpulan.slice().reverse(), week: minggu,
               data: ahli, submitted: sudah, totalMembers: ahli.length,
               pendingReviewFiles: failBelumSemak, pendingReviewTeachers: guruBelumSemak,
               percent: ahli.length ? Math.round(sudah / ahli.length * 100) : 0 };
    } catch (e) { return { status: "error", message: e.toString() }; }
  });
}

// ============================================================
// MATRIK HANTARAN RPH: baris guru x lajur MINGGU 1 hingga
// minggu terkini kumpulan dipilih. Sel: sudah disemak /
// belum disemak ketua / belum hantar / tiada folder minggu.
// ============================================================
function backendGetPublicMatrix(data) {
  const kumpulanDiminta = String((data && data.group) || "");
  return cacheBaca_('matrikAwam|' + kumpulanDiminta, 30, function() {
    try {
      const kumpulanData = bacaTab_(SHEET_NAME_GROUPS, 4);
      const senaraiKumpulan = [];
      const emelAhli = {};
      for (let i = 1; i < kumpulanData.length; i++) {
        const namaK = String(kumpulanData[i][0] || "").trim();
        if (!namaK) continue;
        senaraiKumpulan.push(namaK);
        emelAhli[namaK] = pecahSenaraiEmel_(String(kumpulanData[i][3] || "")).sah;
      }
      const kumpulan = senaraiKumpulan.indexOf(kumpulanDiminta) !== -1
        ? kumpulanDiminta : (senaraiKumpulan[0] || "");

      const folderData = bacaTab_(SHEET_NAME_FOLDERS, 4);
      const folderMinggu = {};
      let mingguTerkini = 0;
      for (let i = 1; i < folderData.length; i++) {
        if (folderData[i][3] !== kumpulan) continue;
        const m = normalNamaMinggu_(folderData[i][0]).match(/^MINGGU (\d+)$/);
        if (!m) continue;
        const n = parseInt(m[1], 10);
        if (n >= 1 && n <= 44) { folderMinggu[n] = true; if (n > mingguTerkini) mingguTerkini = n; }
      }

      const penggunaData = bacaTab_(SHEET_NAME_USER, 6);
      const namaIkutEmel = {};
      for (let i = 1; i < penggunaData.length; i++) {
        const emel = String(penggunaData[i][2] || "").trim().toLowerCase();
        if (emel) namaIkutEmel[emel] = String(penggunaData[i][1] || "").trim();
      }

      // sel[nama kecil][nombor minggu] = {files, reviewed, pendingReview, total}
      const sel = {};
      const rekod = bacaTab_(SHEET_NAME_RATINGS, 7);
      for (let i = 1; i < rekod.length; i++) {
        if (String(rekod[i][1]) !== kumpulan) continue;
        const m = normalNamaMinggu_(rekod[i][2]).match(/^MINGGU (\d+)$/);
        if (!m) continue;
        const n = parseInt(m[1], 10);
        const nama = String(rekod[i][3] || "").trim().toLowerCase();
        if (!nama) continue;
        if (!sel[nama]) sel[nama] = {};
        if (!sel[nama][n]) sel[nama][n] = { files: 0, reviewed: 0, pendingReview: 0, total: 0 };
        const bintang = parseInt(rekod[i][6]) || 0;
        sel[nama][n].files++;
        sel[nama][n].total += bintang;
        if (bintang > 0) sel[nama][n].reviewed++; else sel[nama][n].pendingReview++;
      }

      const ahli = (emelAhli[kumpulan] || []).map(emel => {
        const nama = namaIkutEmel[emel] || emel;
        const selGuru = sel[nama.toLowerCase()] || {};
        const cells = [];
        let jumlahHantar = 0, jumlahSemak = 0;
        for (let n = 1; n <= mingguTerkini; n++) {
          const c = selGuru[n] || { files: 0, reviewed: 0, pendingReview: 0, total: 0 };
          cells.push({ week: n, exists: !!folderMinggu[n], files: c.files,
                       reviewed: c.reviewed, pendingReview: c.pendingReview, total: c.total });
          if (folderMinggu[n] && c.files > 0) jumlahHantar++;
          if (folderMinggu[n] && c.files > 0 && c.pendingReview === 0) jumlahSemak++;
        }
        return { name: nama, email: emel, cells: cells,
                 submittedWeeks: jumlahHantar, reviewedWeeks: jumlahSemak };
      }).sort((a, b) => a.name.localeCompare(b.name));

      const ringkasanMinggu = [];
      for (let n = 1; n <= mingguTerkini; n++) {
        let hantar = 0, belumSemak = 0;
        ahli.forEach(a => {
          const c = a.cells[n - 1];
          if (c.files > 0) hantar++;
          belumSemak += c.pendingReview;
        });
        ringkasanMinggu.push({ week: n, exists: !!folderMinggu[n], submitted: hantar,
          pendingReviewFiles: belumSemak,
          percent: ahli.length && folderMinggu[n] ? Math.round(hantar / ahli.length * 100) : 0 });
      }
      const terkini = ringkasanMinggu[ringkasanMinggu.length - 1] ||
        { week: 0, exists: false, submitted: 0, pendingReviewFiles: 0, percent: 0 };

      return { status: "success", groups: senaraiKumpulan, group: kumpulan,
               maxWeek: mingguTerkini, data: ahli, weekSummary: ringkasanMinggu,
               submitted: terkini.submitted, totalMembers: ahli.length,
               pendingReviewFiles: terkini.pendingReviewFiles, percent: terkini.percent };
    } catch (e) { return { status: "error", message: e.toString() }; }
  });
}

/* Thumbnail muka pertama fail untuk kad Sejarah Hantaran / panel ketua.
   DriveApp.getThumbnail() kerap pulang kosong untuk PDF/DOCX, jadi guna
   thumbnailLink Drive API v3 (token skrip sendiri) dan ambil imejnya;
   getThumbnail kekal sebagai sandaran. Cache 6 jam ikut masa kemas kini. */
function backendGetThumbnails(data) {
  const ids = (data && data.ids) || [];
  const thumbnails = {};
  const cache = CacheService.getScriptCache();
  const token = ScriptApp.getOAuthToken();
  const kepala = { Authorization: 'Bearer ' + token };
  ids.slice(0, 24).forEach(function(id) {
    try {
      const fail = DriveApp.getFileById(String(id));
      const kunci = 'thumb2_' + id + '_' + fail.getLastUpdated().getTime();
      let url = cache.get(kunci);
      if (!url) {
        // 1) thumbnailLink rasmi Drive API
        try {
          const meta = UrlFetchApp.fetch(
            'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) +
            '?fields=thumbnailLink,hasThumbnail',
            { headers: kepala, muteHttpExceptions: true });
          if (meta.getResponseCode() === 200) {
            const info = JSON.parse(meta.getContentText());
            if (info.thumbnailLink) {
              const pautan = info.thumbnailLink.replace(/=s\d+$/, '=s600');
              const imej = UrlFetchApp.fetch(pautan,
                { headers: kepala, muteHttpExceptions: true });
              if (imej.getResponseCode() === 200) {
                const blob = imej.getBlob();
                url = 'data:' + (blob.getContentType() || 'image/png') + ';base64,' +
                      Utilities.base64Encode(blob.getBytes());
              }
            }
          }
        } catch (e) {}
        // 2) Sandaran: thumbnail terbina DriveApp
        if (!url) {
          const blob2 = fail.getThumbnail();
          if (blob2) {
            url = 'data:' + (blob2.getContentType() || 'image/png') + ';base64,' +
                  Utilities.base64Encode(blob2.getBytes());
          }
        }
        if (!url) { thumbnails[id] = null; return; }
        try { cache.put(kunci, url, 21600); } catch (e) {}
      }
      thumbnails[id] = url;
    } catch (e) { thumbnails[id] = null; }
  });
  return { status: "success", thumbnails: thumbnails };
}

/* ============================================================
   PENGIRAAN MARKAH (point) — tetapan Master Admin + reset
   Aspek dinilai (point boleh diedit Master Admin):
   1. hantar    — setiap fail RPH dihantar
   2. bintang   — setiap bintang penilaian ketua (1-5)
   3. refleksi  — refleksi guru ditulis pada fail
   4. konsisten — bonus setiap minggu yang ada hantaran
   5. awal      — bonus hantar awal minggu (Isnin-Selasa)
   Reset: rekod sebelum masa reset tidak dikira lagi
   (fail dan bintang asal tidak dipadam).
   ============================================================ */
const MARKAH_LALAI = { hantar: 10, bintang: 5, refleksi: 5, konsisten: 5, awal: 3 };
function tetapanMarkah_() {
  try {
    const simpanan = PropertiesService.getScriptProperties().getProperty('MARKAH_TETAPAN');
    if (simpanan) {
      const t = JSON.parse(simpanan), hasil = {};
      Object.keys(MARKAH_LALAI).forEach(k => {
        const v = Number(t[k]);
        hasil[k] = isFinite(v) && v >= 0 ? v : MARKAH_LALAI[k];
      });
      return hasil;
    }
  } catch (e) {}
  return Object.assign({}, MARKAH_LALAI);
}
function masaResetMarkah_() {
  const v = PropertiesService.getScriptProperties().getProperty('MARKAH_RESET_PADA');
  const masa = v ? new Date(v) : null;
  return masa && !isNaN(masa.getTime()) ? masa : null;
}
function pointBarisMarkah_(r, tetapan) {
  // r: baris Ratings (A masa, G bintang, I AI, J refleksi)
  let point = tetapan.hantar;
  point += (parseInt(r[6]) || 0) * tetapan.bintang;
  if (String(r[9] || '').trim()) point += tetapan.refleksi;
  const masa = r[0] instanceof Date ? r[0] : new Date(r[0]);
  if (!isNaN(masa.getTime())) {
    try {
      const hari = Number(Utilities.formatDate(masa, 'Asia/Kuala_Lumpur', 'u')); // 1 Isnin .. 7 Ahad
      if (hari <= 2) point += tetapan.awal;
    } catch (e) {}
  }
  return point;
}
function backendGetMarkahTetapan() {
  const reset = masaResetMarkah_();
  return { status: 'success', tetapan: tetapanMarkah_(),
           resetPada: reset ? reset.toISOString() : '' };
}
function backendSetMarkahTetapan(data) {
  if (!data || String(data.masterCode || '') !== MASTER_CODE) {
    return { status: 'error', message: 'Kata laluan Master Admin salah.' };
  }
  const masuk = data.tetapan || {}, bersih = {};
  for (const k of Object.keys(MARKAH_LALAI)) {
    const v = Number(masuk[k]);
    if (!isFinite(v) || v < 0 || v > 1000) {
      return { status: 'error', message: 'Point ' + k + ' mesti nombor 0 hingga 1000.' };
    }
    bersih[k] = v;
  }
  PropertiesService.getScriptProperties().setProperty('MARKAH_TETAPAN', JSON.stringify(bersih));
  return { status: 'success', tetapan: bersih, message: 'Tetapan markah disimpan.' };
}
function backendResetMarkah(data) {
  if (!data || String(data.masterCode || '') !== MASTER_CODE) {
    return { status: 'error', message: 'Kata laluan Master Admin salah. Markah TIDAK direset.' };
  }
  const kini = new Date();
  PropertiesService.getScriptProperties().setProperty('MARKAH_RESET_PADA', kini.toISOString());
  return { status: 'success', resetPada: kini.toISOString(),
           message: 'Semua markah direset kepada kosong.' };
}
