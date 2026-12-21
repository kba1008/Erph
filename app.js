/* ================================================================
   eRPH SK SELAMA (K) — app.js
   Semua fungsi app. CONFIG (API_URL baris 5 index.html dan pautan
   penjana AI baris 6) kekal dalam index.html dan dibaca di sini.
   Fail ini mesti diletak sebelah index.html dalam repo yang sama.
   ================================================================ */
        /* -------------------------------------------------------------------------- */
        /*             ZONA PERTAHANAN KOD RAHSIA (OBFUSCATE BLOK INI)                */
        /* -------------------------------------------------------------------------- */
        const SECURE_CORE = {
            // CONFIG UTAMA — nilai diambil dari baris ke-5 di atas fail
            API_URL: CONFIG.API_URL,
            
            // SISTEM LESEN (TARIKH MATI)
            LICENSE: {
                START_DATE: "2023-01-01",
                END_DATE: "2026-12-31", // lalai sahaja — tarikh sebenar diejas Master Admin dalam panel KAWALAN PUSAT
                ACTIVE: true
            },

            // PERTAHANAN ANTI-CURI
            SECURITY: {
                DISABLE_RIGHT_CLICK: true,
                DISABLE_DEV_TOOLS: true,
                DISABLE_SELECTION: true
            }
        };

        // INITIATE SECURITY PROTOCOLS
        (function initDefenseSystem() {
            // 1. Semak tarikh tamat lesen. Tarikh sebenar disimpan di pelayan
            //    dan boleh diejas Master Admin; nilai dalam kod hanya lalai
            //    jika pelayan tidak dapat dihubungi.
            window.paparLesenTamat = function(endDate) {
                if (document.getElementById('lesenTamatOverlay')) return;
                const overlay = document.createElement('div');
                overlay.id = 'lesenTamatOverlay';
                overlay.innerHTML = '<div class="kad">'
                    + '<h1>LESEN TAMAT</h1>'
                    + '<p>Aplikasi ini telah melepasi tarikh sah penggunaan (' + endDate + ').<br>'
                    + 'Sila hubungi pentadbir sekolah untuk pembaharuan lesen.</p>'
                    + '<button type="button" class="btn-simpan-lesen" style="margin-top:18px" onclick="accessMaster()">AKSES MASTER ADMIN</button>'
                    + '</div>';
                document.body.appendChild(overlay);
            };
            window.semakLesen = function(endDate) {
                const p = String(endDate || '').split('-').map(Number);
                if (p.length !== 3 || p.some(isNaN)) return;
                const end = new Date(p[0], p[1] - 1, p[2], 23, 59, 59);
                if (new Date() > end) window.paparLesenTamat(endDate);
            };
            try {
                const cache = localStorage.getItem('erph_lesen_tamat');
                window.semakLesen(cache || SECURE_CORE.LICENSE.END_DATE);
            } catch (e) { window.semakLesen(SECURE_CORE.LICENSE.END_DATE); }
            document.addEventListener('DOMContentLoaded', function() {
                fetch(CONFIG.API_URL, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'getLicense', data: {} }),
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    redirect: 'follow'
                }).then(r => r.text()).then(t => {
                    const res = JSON.parse(t);
                    if (res && res.endDate) {
                        SECURE_CORE.LICENSE.END_DATE = res.endDate;
                        try { localStorage.setItem('erph_lesen_tamat', res.endDate); } catch (e) {}
                        const overlay = document.getElementById('lesenTamatOverlay');
                        if (overlay) overlay.remove();
                        window.semakLesen(res.endDate);
                    }
                }).catch(function() { /* senyap: guna tarikh cache/lalai */ });
            });

            // 2. Anti-Right Click (DISABLED FOR THIS UPDATE TO ALLOW CONTEXT MENU)
            // if (SECURE_CORE.SECURITY.DISABLE_RIGHT_CLICK) {
            //    document.addEventListener('contextmenu', e => e.preventDefault());
            // }

            // 3. Anti-DevTools Keys
            if (SECURE_CORE.SECURITY.DISABLE_DEV_TOOLS) {
                document.addEventListener('keydown', function(e) {
                    // F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U
                    if (e.key === 'F12' || 
                       (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J')) || 
                       (e.ctrlKey && e.key === 'u')) {
                        e.preventDefault();
                        return false;
                    }
                });
            }
        })();
        /* -------------------------------------------------------------------------- */
        /*                        TAMAT ZONA PERTAHANAN                               */
        /* -------------------------------------------------------------------------- */

        const API_URL = SECURE_CORE.API_URL;
        

        // Semua notifikasi app jadi popup timbul menarik
        (function () {
            if (typeof Swal === 'undefined' || Swal.__popupMenarik) return;
            const asal = Swal.fire.bind(Swal);
            Swal.fire = function (...args) {
                let pilihan;
                if (typeof args[0] === 'object' && args[0] !== null) pilihan = { ...args[0] };
                else pilihan = { title: args[0], text: args[1], icon: args[2] };
                pilihan.showClass = { popup: 'popup-timbul', ...(pilihan.showClass || {}) };
                pilihan.hideClass = { popup: 'popup-tenggelam', ...(pilihan.hideClass || {}) };
                // Semua popup timbul di TENGAH skrin, bukan di bawah halaman.
                if (!pilihan.position) pilihan.position = 'center';
                if (pilihan.heightAuto === undefined) pilihan.heightAuto = false;
                // Semua pemberitahuan jadi popup timbul 3D epoxy di tengah.
                pilihan.customClass = { ...(pilihan.customClass || {}),
                    popup: ((pilihan.customClass && pilihan.customClass.popup) || '') + ' popup-3d',
                    confirmButton: ((pilihan.customClass && pilihan.customClass.confirmButton) || '') + ' butang-popup-3d',
                    cancelButton: ((pilihan.customClass && pilihan.customClass.cancelButton) || '') + ' butang-popup-3d' };
                if (pilihan.input && !pilihan.icon) pilihan.icon = 'question';
                if (!pilihan.confirmButtonText) pilihan.confirmButtonText = pilihan.input ? 'SIMPAN' : 'OK';
                if (pilihan.showCancelButton && !pilihan.cancelButtonText) pilihan.cancelButtonText = 'Batal';
                pilihan.buttonsStyling = true;
                pilihan.reverseButtons = pilihan.reverseButtons !== false;
                return asal(pilihan);
            };
            Swal.__popupMenarik = true;
        })();

        let user = { email: "", groups: [], activeGroup: "", activeRole: "", name: "" };
        // --- DATA ADMIN VARIABLES ---
        let currentAdminData = [];
        let viewingTeacherName = null;

        // --- DRAG AND DROP GLOBALS ---
        let draggedItem = null;


        // --- SESI KEKAL: refresh tidak log keluar; hanya butang Keluar menamatkan sesi ---
        const KOD_MASTER = "101010";
        function simpanSesiPengguna() {
            try {
                localStorage.setItem('erph_session', JSON.stringify(user));
                localStorage.setItem('erph_last_session', 'user');
            } catch (e) {}
        }
        // --- POPUP LOG MASUK / DAFTAR TIMBUL 3D ---
        function sudahLogMasuk() {
            try {
                return !!(localStorage.getItem('erph_session') ||
                          localStorage.getItem('erph_master_session') ||
                          (typeof user !== 'undefined' && user && user.email));
            } catch (e) { return false; }
        }
        function bukaPopupLogMasuk() {
            const overlay = document.getElementById('popupLoginOverlay');
            const kad = document.getElementById('loginSection');
            const btn = document.getElementById('btnPopupLogin');
            if (overlay) overlay.classList.remove('hidden');
            if (kad) kad.style.display = '';
            if (btn) btn.classList.add('hidden');
            document.body.style.overflow = 'hidden';
        }
        function tutupPopupLogMasuk(lihatDahulu) {
            const overlay = document.getElementById('popupLoginOverlay');
            const kad = document.getElementById('loginSection');
            const btn = document.getElementById('btnPopupLogin');
            if (overlay) overlay.classList.add('hidden');
            if (kad) kad.style.display = 'none';
            document.body.style.overflow = '';
            // Jika belum log masuk, butang Log Masuk kekal pada navigasi
            if (btn) btn.classList.toggle('hidden', !lihatDahulu || sudahLogMasuk());
            if (typeof kemasKiniHadapan === 'function') kemasKiniHadapan();
        }
        // Rekod log masuk Google sebenar untuk peringatan aktiviti DELIMa.
        // Aktiviti dalam app (hantar RPH dll.) berjalan melalui akaun
        // pelayan app, BUKAN akaun guru, jadi ia tidak dikira Google
        // sebagai aktiviti akaun DELIMa guru. Yang dikira ialah log
        // masuk Google sebenar dan penggunaan Portal DELIMa/Gmail.
        function rekodLogMasukGoogle(emel) {
            try {
                localStorage.setItem('erph_delima_log_masuk', JSON.stringify(
                    { email: String(emel || '').toLowerCase(), masa: Date.now() }));
            } catch (e) {}
        }
        function semakPeringatanDelima() {
            try {
                const emel = String((user && user.email) || '').toLowerCase();
                if (!emel.endsWith('@moe-dl.edu.my')) return;
                const rekod = JSON.parse(localStorage.getItem('erph_delima_log_masuk') || 'null');
                const masa = rekod && rekod.email === emel ? Number(rekod.masa || 0) : 0;
                const hari = masa ? Math.floor((Date.now() - masa) / 86400000) : 999;
                if (hari < 6) return;
                const ingat = Number(localStorage.getItem('erph_delima_ingat') || 0);
                if (Date.now() - ingat < 86400000) return;
                localStorage.setItem('erph_delima_ingat', String(Date.now()));
                Swal.fire({
                    icon: 'info',
                    title: 'Kekalkan Akaun DELIMa Aktif',
                    html: '<div style="text-align:left;font-size:14px;line-height:1.65">' +
                        'Log masuk Google terakhir yang direkod app ini ialah <b>' +
                        (masa ? hari + ' hari lalu' : 'belum direkod') + '</b>.<br><br>' +
                        'Cukup log masuk akaun DELIMa anda secara berkala supaya akaun kekal aktif. ' +
                        'Setiap hantaran fail RPH juga ping akaun Google anda secara senyap.</div>',
                    showCancelButton: true,
                    confirmButtonText: 'FAHAM',
                    cancelButtonText: 'NANTI'
                });
            } catch (e) {}
        }

        // Satu laluan masuk untuk log masuk biasa, Google dan auto log masuk
        // selepas daftar: popup berjaya, simpan sesi, terus ke pilihan kumpulan.
        function masukSelepasLogMasuk(res, tajuk, teks) {
            Swal.fire({
                icon: 'success',
                title: tajuk,
                text: teks,
                timer: 2600,
                showConfirmButton: false
            });
            user = {
                name: res.name,
                email: res.email,
                groups: res.groups || []
            };
            simpanSesiPengguna();
            tutupPopupLogMasuk(false);
            document.getElementById('logoutBtn').classList.remove('hidden');
            document.getElementById('changePassBtn').classList.remove('hidden');
            showGroupSelection();
        }
        function bukaPanelMaster(code) {
            window.masterCodeSession = code;
            try {
                localStorage.setItem('erph_master_session', JSON.stringify({ master: true, sejak: Date.now() }));
                localStorage.setItem('erph_last_session', 'master');
            } catch (e) {}
            const overlay = document.getElementById('lesenTamatOverlay');
            if (overlay) overlay.remove();
            tutupPopupLogMasuk(false);
            document.getElementById('masterPanel').classList.add('active-tab');
            document.getElementById('logoutBtn').classList.remove('hidden');
            fetchMasterData();
        }


        // Format nama folder minggu dikunci: MINGGU 1 hingga MINGGU 44.
        function normalNamaMinggu(nama) {
            const n = String(nama || '').trim().replace(/\s+/g, ' ').toUpperCase();
            // Ketua hanya taip nombor sahaja: 10 -> MINGGU 10.
            if (/^\d+$/.test(n)) return 'MINGGU ' + parseInt(n, 10);
            return n;
        }
        function namaMingguSah(nama) {
            const n = normalNamaMinggu(nama);
            return /^MINGGU (?:[1-9]|[1-3][0-9]|4[0-4])$/.test(n) || n === 'MAKLUMAT UTAMA';
        }

        // --- PAPAN PENDAHULU AWAM (sebelum log masuk) ---
        let lbKumpulan = '';
        let lbTempoh = 'tahun';
        function lbEsc(s) {
            return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
                ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        }
        function tetapLeaderboard(kumpulan, tempoh) {
            if (kumpulan !== null) lbKumpulan = kumpulan;
            if (tempoh !== null) lbTempoh = tempoh;
            muatLeaderboardAwam();
        }
        async function muatLeaderboardAwam() {
            const senaraiEl = document.getElementById('lbSenarai');
            if (!senaraiEl) return;
            document.querySelectorAll('#lbTempohBaris .lb-cip').forEach(b =>
                b.classList.toggle('aktif', b.dataset.tempoh === lbTempoh));
            const res = await runAPI('getPublicLeaderboard', { group: lbKumpulan, tempoh: lbTempoh });
            if (!res || res.status !== 'success') {
                senaraiEl.innerHTML = '<div class="lb-kosong">Papan pendahulu belum dapat dimuatkan. Sila cuba sebentar lagi.</div>';
                return;
            }
            const barisK = document.getElementById('lbKumpulanBaris');
            barisK.innerHTML = '<button type="button" class="lb-cip' + (lbKumpulan === '' ? ' aktif' : '')
                + '" onclick="tetapLeaderboard(\'\',null)">Keseluruhan</button>'
                + (res.groups || []).map(k =>
                    '<button type="button" class="lb-cip' + (lbKumpulan === k ? ' aktif' : '')
                    + '" onclick="tetapLeaderboard(this.dataset.k,null)" data-k="' + lbEsc(k) + '">'
                    + lbEsc(k) + '</button>').join('');
            document.getElementById('lbLabel').innerText =
                (lbKumpulan || 'Keseluruhan') + ' • ' + res.label + ' • ' + res.data.length + ' pengguna';

            const podium = res.data.slice(0, 3);
            const susunPodium = [podium[1], podium[0], podium[2]].filter(Boolean);
            const kelasPodium = podium.length > 1 ? ['perak', 'emas', 'gangsa'] : ['emas'];
            const trofi = { emas: '1', perak: '2', gangsa: '3' };
            document.getElementById('lbPodium').innerHTML = podium.some(p => p.total > 0)
                ? '<div class="lb-podium">' + susunPodium.map((p, i) => {
                    const kelas = kelasPodium[i] || 'gangsa';
                    const awal = (p.name || '?').split(/\s+/).filter(Boolean).slice(0, 2)
                        .map(w => w.charAt(0).toUpperCase()).join('');
                    return '<div class="lb-podium-kad ' + kelas + '">'
                        + '<div class="lb-trofi">' + trofi[kelas] + '</div>'
                        + '<div class="lb-avatar">' + lbEsc(awal) + '</div>'
                        + '<div class="lb-podium-nama">' + lbEsc(p.name) + '</div>'
                        + '<div class="lb-podium-kumpulan">' + lbEsc(p.group || '') + '</div>'
                        + '<div class="lb-podium-bintang">' + p.total + ' ★</div></div>';
                }).join('') + '</div>'
                : '';

            senaraiEl.innerHTML = res.data.length
                ? res.data.map((p, i) =>
                    '<div class="lb-baris' + (i < 3 && p.total > 0 ? ' atas' : '') + '">'
                    + '<span class="lb-kedudukan">' + (i + 1) + '</span>'
                    + '<span class="lb-info"><span class="lb-nama">' + lbEsc(p.name) + '</span>'
                    + '<span class="lb-sub" style="display:block">' + lbEsc(p.group || '—')
                    + ' • ' + p.rated + ' RPH dinilai</span></span>'
                    + '<span class="lb-bintang">' + p.total + ' ★<small>BINTANG</small></span></div>'
                ).join('')
                : '<div class="lb-kosong">Tiada pengguna dalam tapisan ini lagi.</div>';
        }

        // --- MATRIK HANTARAN RPH: MINGGU 1 hingga minggu terkini ---
        let ckKumpulan = '';
        function tetapChecklist(kumpulan) {
            ckKumpulan = kumpulan;
            muatChecklistAwam();
        }
        function selMatrik(c, nama) {
            if (!c.exists) return '<span class="ck-sel tiada" title="MINGGU ' + c.week + ': tiada folder minggu">–</span>';
            if (c.files === 0) return '<span class="ck-sel belum" title="' + lbEsc(nama) + ' — MINGGU ' + c.week + ': belum hantar">✕</span>';
            if (c.pendingReview > 0) return '<span class="ck-sel semak" title="' + lbEsc(nama) + ' — MINGGU ' + c.week
                + ': ' + c.files + ' fail, ' + c.pendingReview + ' belum dicerap ketua">!</span>';
            return '<span class="ck-sel sudah" title="' + lbEsc(nama) + ' — MINGGU ' + c.week
                + ': ' + c.files + ' fail, sudah dicerap, ' + c.total + ' point">✓</span>';
        }
        async function muatChecklistAwam() {
            const senaraiEl = document.getElementById('ckSenarai');
            if (!senaraiEl) return;
            const res = await runAPI('getPublicMatrix', { group: ckKumpulan });
            if (!res || res.status !== 'success') {
                senaraiEl.innerHTML = '<div class="lb-kosong">Jadual matrik belum dapat dimuatkan. Sila cuba sebentar lagi.</div>';
                return;
            }
            ckKumpulan = res.group;
            document.getElementById('ckKumpulan').innerHTML = (res.groups || []).map(k =>
                '<option value="' + lbEsc(k) + '"' + (k === res.group ? ' selected' : '') + '>' + lbEsc(k) + '</option>').join('');
            document.getElementById('ckLabel').innerText = res.maxWeek
                ? res.group + ' • MINGGU 1 hingga MINGGU ' + res.maxWeek + ' (terkini) • ' + res.totalMembers + ' ahli'
                : res.group + ' • Tiada folder minggu lagi • ' + res.totalMembers + ' ahli';
            document.getElementById('ckSudah').innerText = res.submitted;
            document.getElementById('ckBelum').innerText = res.totalMembers - res.submitted;
            document.getElementById('ckPeratus').innerText = res.percent + '%';
            document.getElementById('ckBelumSemak').innerText = res.pendingReviewFiles || 0;
            document.getElementById('ckBarIsi').style.width = res.percent + '%';
            if (!res.maxWeek) {
                senaraiEl.innerHTML = '<div class="lb-kosong">Ketua kumpulan belum cipta folder minggu. '
                    + 'Sila cipta folder <b>MINGGU 1</b> dahulu supaya matrik dapat dipaparkan.</div>';
                return;
            }
            if (!res.data.length) {
                senaraiEl.innerHTML = '<div class="lb-kosong">Tiada ahli dalam kumpulan ini lagi.</div>';
                return;
            }
            let kepala = '<tr><th class="nama-guru">NAMA GURU</th>';
            for (let n = 1; n <= res.maxWeek; n++) {
                kepala += '<th' + (n === res.maxWeek ? ' class="terkini"' : '') + '>M' + n + '</th>';
            }
            kepala += '<th>JUMLAH<br>HANTAR</th></tr>';
            const baris = res.data.map(p =>
                '<tr><td class="nama-guru"><b>' + lbEsc(p.name) + '</b><small>' + lbEsc(p.email) + '</small></td>'
                + p.cells.map(c => '<td>' + selMatrik(c, p.name) + '</td>').join('')
                + '<td class="ck-jumlah">' + p.submittedWeeks + '/' + res.maxWeek + '</td></tr>'
            ).join('');
            const kaki = '<tr><td class="nama-guru">% SUDAH HANTAR</td>'
                + res.weekSummary.map(w => '<td>' + (w.exists ? w.percent + '%' : '–') + '</td>').join('')
                + '<td></td></tr>';
            senaraiEl.innerHTML = '<table class="ck-matrik"><thead>' + kepala + '</thead>'
                + '<tbody>' + baris + '</tbody><tfoot>' + kaki + '</tfoot></table>';
        }


        // --- DASHBOARD UTAMA dari mana-mana paparan ---
        // Seksyen papan pendahulu + matrik dipindah masuk overlay semasa
        // dibuka dan dikembalikan ke tempat asal semasa ditutup, jadi
        // pengguna tidak perlu log keluar untuk melihat dashboard utama.
        let tempatAsalDashboard = null;
        function bukaDashboardUtama() {
            const overlay = document.getElementById('overlayDashboard');
            const ruang = document.getElementById('ruangDashboard');
            const lb = document.getElementById('leaderboardAwam');
            const ck = document.getElementById('checklistAwam');
            if (!overlay || !ruang || !lb || !ck) return;
            if (!tempatAsalDashboard) {
                tempatAsalDashboard = { parent: lb.parentNode, next: lb.nextSibling };
            }
            ruang.appendChild(lb);
            ruang.appendChild(ck);
            lb.style.display = '';
            ck.style.display = '';
            overlay.classList.remove('hidden');
            overlay.scrollTop = 0;
            document.body.style.overflow = 'hidden';
            muatLeaderboardAwam();
            muatChecklistAwam();
        }
        function tutupDashboardUtama() {
            const overlay = document.getElementById('overlayDashboard');
            const lb = document.getElementById('leaderboardAwam');
            const ck = document.getElementById('checklistAwam');
            if (tempatAsalDashboard && lb && ck) {
                tempatAsalDashboard.parent.insertBefore(lb, tempatAsalDashboard.next);
                tempatAsalDashboard.parent.insertBefore(ck, tempatAsalDashboard.next);
            }
            if (overlay) overlay.classList.add('hidden');
            document.body.style.overflow = '';
            kemasKiniHadapan();
        }
        document.addEventListener('keydown', function(e) {
            const overlay = document.getElementById('overlayDashboard');
            if (e.key === 'Escape' && overlay && !overlay.classList.contains('hidden')) tutupDashboardUtama();
            const popupLogin = document.getElementById('popupLoginOverlay');
            if (e.key === 'Escape' && popupLogin && !popupLogin.classList.contains('hidden') && !sudahLogMasuk())
                tutupPopupLogMasuk(true);
        });

        // Papan pendahulu hanya pada paparan hadapan; sembunyi selepas log masuk.
        function kemasKiniHadapan() {
            const login = document.getElementById('loginSection');
            const lb = document.getElementById('leaderboardAwam');
            const ck = document.getElementById('checklistAwam');
            const dalamOverlay = lb && lb.parentNode && lb.parentNode.id === 'ruangDashboard';
            if (dalamOverlay) return;
            const sembunyi = sudahLogMasuk();
            if (lb) lb.style.display = sembunyi ? 'none' : '';
            if (ck) ck.style.display = sembunyi ? 'none' : '';
        }
        document.addEventListener('DOMContentLoaded', () => {
            kemasKiniHadapan();
            const login = document.getElementById('loginSection');
            if (login) new MutationObserver(kemasKiniHadapan)
                .observe(login, { attributes: true, attributeFilter: ['style'] });
            if (!localStorage.getItem('erph_session') && !localStorage.getItem('erph_master_session')) {
                muatLeaderboardAwam();
                muatChecklistAwam();
                bukaPopupLogMasuk();
            } else {
                setTimeout(semakPeringatanDelima, 1800);
            }
        });

        // --- SESSION RESTORE LOGIC ---
        try {
            // CHECK SAVED CREDENTIALS (LOCK MECHANISM)
            const savedCreds = localStorage.getItem('erph_saved_creds');
            if (savedCreds) {
                const c = JSON.parse(savedCreds);
                if (c && c.locked) {
                     document.addEventListener("DOMContentLoaded", () => {
                        const iEmel = document.getElementById('loginEmail');
                        const iPass = document.getElementById('loginPass');
                        const chk = document.getElementById('chkRemember');
                        const icon = document.getElementById('lockIcon');
                        const cnt = document.getElementById('lockContainer');
                        const txt = document.getElementById('lockText');

                        if(iEmel && iPass && chk) {
                            iEmel.value = c.email || c.ic || "";
                            iPass.value = c.pass || "";
                            iEmel.readOnly = true;
                            iPass.readOnly = true;
                            iEmel.classList.add('bg-slate-200', 'text-slate-500', 'cursor-not-allowed');
                            iPass.classList.add('bg-slate-200', 'text-slate-500', 'cursor-not-allowed');
                            
                            chk.checked = true;
                            icon.innerText = "lock";
                            txt.innerText = "DIKUNCI";
                            cnt.classList.remove('text-gray-400');
                            cnt.classList.add('text-indigo-600', 'bg-indigo-50');
                        }
                     });
                }
            }

            const sesiTerakhir = localStorage.getItem('erph_last_session');
            const sesiMaster = localStorage.getItem('erph_master_session');
            const savedSess = localStorage.getItem('erph_session');
            if (sesiTerakhir === 'master' && sesiMaster) {
                document.addEventListener("DOMContentLoaded", () => bukaPanelMaster(KOD_MASTER));
            } else if (savedSess) {
                const s = JSON.parse(savedSess);
                if (s && (s.email || s.ic)) {
                    if (!s.email) s.email = s.ic; delete s.ic;
                    user = s;
                    document.addEventListener("DOMContentLoaded", () => {
                        tutupPopupLogMasuk(false);
                        document.getElementById('logoutBtn').classList.remove('hidden');
                        document.getElementById('changePassBtn').classList.remove('hidden');
                        const kumpulanAktif = (user.groups || []).find(g => g.group === user.activeGroup);
                        if (kumpulanAktif) {
                            const paparanAsal = user.activeView;
                            selectGroup(kumpulanAktif.group, kumpulanAktif.role);
                            if (paparanAsal === 'guru' && kumpulanAktif.role === 'ADMIN_KUMPULAN') switchRoleView();
                        } else {
                            showGroupSelection();
                        }
                    });
                }
            }
        } catch(e) { console.log("No session"); }

        function showLoading(s, txt="SEDANG MEMPROSES...") { 
            document.getElementById('loading').style.display = s ? 'flex' : 'none'; 
            document.getElementById('loadText').innerText = txt;
        }

        function googleLoginMsg() {
            const currentOrigin = window.location.origin;
            Swal.fire({
                title: 'Masalah Login Google?',
                html: '<div class="text-left text-xs space-y-2"><p><b>PENTING:</b> Jika anda nampak Error 400, anda perlu:</p>' +
                      '<ol class="list-decimal ml-4">' +
                      '<li>Buka Google Cloud Console > Credentials.</li>' +
                      '<li>Edit OAuth Client ID anda.</li>' +
                      '<li>Di bahagian <b>Authorized JavaScript origins</b>, pastikan anda tambah URL ini:</li>' +
                      '</ol>' +
                      '<div class="bg-gray-100 p-2 rounded mt-2 font-mono break-all border border-gray-300 select-all">' + currentOrigin + '</div>' +
                      '<p class="mt-2 text-red-500 font-bold">PERHATIAN: Origin Apps Script sering berubah (script.googleusercontent.com). Pastikan URL di atas ada dalam senarai Console.</p></div>',
                icon: 'warning'
            });
        }
        
        // ADDED: Google Credential Callback - FIXED TO PROCESS LOGIN
        function handleCredentialResponse(response) {
            try {
                const responsePayload = decodeJwtResponse(response.credential);
                const email = responsePayload.email;
                const name = responsePayload.name;
                
                showLoading(true, "MENGESAHKAN GOOGLE...");
                
                runAPI('googleLogin', { email: email, name: name, credential: response.credential }).then(res => {
                     showLoading(false);
                     if (res && res.found) {
                          rekodLogMasukGoogle(email);
                          masukSelepasLogMasuk(res, `Selamat Datang, ${res.name}!`, 'Log masuk Google berjaya.');
                     } else {
                         Swal.fire("Akses Ditolak", res ? res.message : "Sila cuba lagi.", "error");
                     }
                });
            } catch (e) {
                showLoading(false);
                console.error(e);
                Swal.fire("Ralat", "Gagal memproses token Google.", "error");
            }
        }
        
        // UTILITY: DECODE JWT
        function decodeJwtResponse(token) {
            var base64Url = token.split('.')[1];
            var base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            var jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload);
        }
        
        function toggleRemember() {
            const chk = document.getElementById('chkRemember');
            const icon = document.getElementById('lockIcon');
            const cnt = document.getElementById('lockContainer');
            const txt = document.getElementById('lockText');
            const iEmel = document.getElementById('loginEmail');
            const iPass = document.getElementById('loginPass');
            
            chk.checked = !chk.checked;
            
            if(chk.checked) {
                // LOCK MODE
                icon.innerText = "lock";
                txt.innerText = "DIKUNCI";
                cnt.classList.remove('text-gray-400');
                cnt.classList.add('text-indigo-600', 'bg-indigo-50');
                
                iEmel.readOnly = true;
                iPass.readOnly = true;
                iEmel.classList.add('bg-slate-200', 'text-slate-500', 'cursor-not-allowed');
                iPass.classList.add('bg-slate-200', 'text-slate-500', 'cursor-not-allowed');

                localStorage.setItem('erph_saved_creds', JSON.stringify({
                    email: iEmel.value,
                    pass: iPass.value,
                    locked: true
                }));
            } else {
                // UNLOCK MODE
                icon.innerText = "lock_open";
                txt.innerText = "KUNCI MAKLUMAT";
                cnt.classList.add('text-gray-400');
                cnt.classList.remove('text-indigo-600', 'bg-indigo-50');

                iEmel.readOnly = false;
                iPass.readOnly = false;
                iEmel.classList.remove('bg-slate-200', 'text-slate-500', 'cursor-not-allowed');
                iPass.classList.remove('bg-slate-200', 'text-slate-500', 'cursor-not-allowed');
                
                localStorage.removeItem('erph_saved_creds');
            }
        }

        function doLogout() {
            // Log masuk Google DELIMa ialah aktiviti sebenar akaun.
            // Keluar di sini menamatkan sesi app dan mematikan pilihan
            // automatik Google, supaya log masuk seterusnya ialah klik
            // log masuk Google yang segar pada akaun DELIMa guru.
            try {
                if (window.google && google.accounts && google.accounts.id &&
                    google.accounts.id.disableAutoSelect) {
                    google.accounts.id.disableAutoSelect();
                }
            } catch (e) {}
            try {
                localStorage.setItem('erph_delima_log_keluar', String(Date.now()));
            } catch (e) {}
            localStorage.removeItem('erph_session');
            localStorage.removeItem('erph_master_session');
            localStorage.removeItem('erph_last_session');
            window.masterCodeSession = '';
            location.reload();
        }

        function toggleAuth(mode) {
            document.getElementById('divLogin').classList.toggle('hidden', mode === 'signup');
            document.getElementById('divSignup').classList.toggle('hidden', mode === 'login');
            document.getElementById('btnTabLogin').className = mode === 'login' ? "font-bold text-indigo-900 border-b-4 border-indigo-600 pb-2 transition-all" : "font-bold text-gray-400 pb-2 hover:text-indigo-500 transition-all";
            document.getElementById('btnTabSignup').className = mode === 'signup' ? "font-bold text-indigo-900 border-b-4 border-indigo-600 pb-2 transition-all" : "font-bold text-gray-400 pb-2 hover:text-indigo-500 transition-all";
        }

        // Sambungan laju & stabil semasa ramai pengguna serentak:
        // - panggilan bacaan yang sama digabung (dedupe), tidak dihantar berulang
        // - hasil bacaan dicache 10 saat dalam peranti; tulisan membersihkan cache
        // - bacaan gagal rangkaian dicuba semula automatik (senyap), tulisan tidak
        //   diulang automatik supaya tiada rekod pendua
        // - had masa 45 saat supaya app tidak tergantung tanpa maklum balas
        const API_BACA = ['getWeeks', 'getTeacherFiles', 'getAdminSubmissionsData', 'getLeaderboard',
            'getGlobalStats', 'getAllGroups', 'getAllUsers', 'getMasterData', 'getLicense', 'getPublicLeaderboard', 'getPublicChecklist', 'getPublicMatrix', 'getMyAiUrl', 'getThumbnails', 'getMarkahTetapan', 'getMyGroups'];
        const apiCache = new Map();
        const apiTerbang = new Map();

        async function runAPI(actionName, payloadData) {
            const baca = API_BACA.includes(actionName);
            const kunci = actionName + '|' + JSON.stringify(payloadData || {});
            if (baca) {
                const ada = apiCache.get(kunci);
                if (ada && Date.now() - ada.masa < 10000) return ada.hasil;
                if (apiTerbang.has(kunci)) return apiTerbang.get(kunci);
            }
            const janji = laksanaAPI(actionName, payloadData, baca).then(hasil => {
                apiTerbang.delete(kunci);
                if (baca && hasil) apiCache.set(kunci, { masa: Date.now(), hasil: hasil });
                if (!baca) apiCache.clear();
                return hasil;
            });
            if (baca) apiTerbang.set(kunci, janji);
            return janji;
        }

        async function laksanaAPI(actionName, payloadData, baca) {
            const percubaanMaks = baca ? 3 : 1;
            let ralatTerakhir = null;
            for (let cuba = 1; cuba <= percubaanMaks; cuba++) {
                try {
                    if (!API_URL) throw new Error("API URL tidak dijumpai/kosong.");
                    const kawalan = new AbortController();
                    const pemasa = setTimeout(() => kawalan.abort(), 45000);
                    let res;
                    try {
                        res = await fetch(API_URL, {
                            method: 'POST',
                            body: JSON.stringify({ action: actionName, data: payloadData }),
                            headers: { "Content-Type": "text/plain;charset=utf-8" },
                            redirect: 'follow',
                            signal: kawalan.signal
                        });
                    } finally { clearTimeout(pemasa); }
                    if (!res.ok) throw new Error(`Server Error: ${res.status} ${res.statusText}`);
                    const text = await res.text();
                    try {
                        return JSON.parse(text);
                    } catch (e) {
                        if (text.includes("<!DOCTYPE html>") || text.includes("google.com/accounts")) {
                            throw new Error("RALAT DEPLOYMENT: App ini WAJIB set 'Who has access' = 'Anyone'. Jangan guna 'Restricted' kerana ia menghalang PWA menghubungi server.");
                        }
                        throw new Error("Respon pelayan bukan JSON: " + text.substring(0, 50) + "...");
                    }
                } catch (err) {
                    ralatTerakhir = err && err.name === 'AbortError'
                        ? new Error("Pelayan mengambil masa terlalu lama. Sila cuba sekali lagi.")
                        : err;
                    if (cuba < percubaanMaks) {
                        await new Promise(r => setTimeout(r, 700 * cuba + Math.random() * 500));
                    }
                }
            }
            console.error("DEBUG RALAT:", ralatTerakhir);
            Swal.fire({
                title: "Masalah Sambungan",
                html: `<div class="text-left text-xs"><p class="mb-2 font-bold">Butiran Ralat:</p><code class="block bg-red-50 p-2 rounded border border-red-100 text-red-600 font-mono break-all">${ralatTerakhir.message}</code><p class="mt-2 text-gray-500">Sila screenshot ini dan hantar kepada Admin jika berlarutan.</p></div>`,
                icon: "error"
            });
            return null;
        }

        async function doAction(action) {
            try {
                if (action === 'login') {
                    const emelLogin = document.getElementById('loginEmail').value.trim().toLowerCase();
                    const p = document.getElementById('loginPass').value;
                    if(!emelLogin || !p) return Swal.fire("Ralat", "Sila isi emel dan kata laluan!", "warning");
                    
                    showLoading(true, "MENGESAHKAN AKAUN...");
                    const res = await runAPI('login', { email: emelLogin, password: p });
                    showLoading(false);
                    
                    if(!res) return;
                    if (res.error) return Swal.fire("Ralat Server", res.error, "error");
                    if (!res.found) return Swal.fire("GAGAL", res.message, "error");

                    masukSelepasLogMasuk(res, `Selamat Datang, ${res.name}!`, 'Sistem sedang memuatkan data...');
                } 
                else if (action === 'signup') {
                    const d = { name: document.getElementById('regName').value.trim(), email: document.getElementById('regEmail').value.trim().toLowerCase(), pass: document.getElementById('regPass').value };
                    if(!d.name || !d.email || !d.pass) return Swal.fire("Ralat", "Lengkapkan maklumat.", "warning");
                    if(!emelSah(d.email)) return Swal.fire("Ralat", "Sila masukkan emel yang sah (Gmail/Delima). No. IC tidak digunakan lagi.", "warning");
                    showLoading(true, "MENDAFTAR...");
                    const res = await runAPI('signup', d);
                    // Backend baharu pulangkan {status:'success', name, email, groups}.
                    // Backend lama pulangkan teks "Pendaftaran Berjaya! ..." sahaja —
                    // teks itu juga dikira berjaya, bukan ralat.
                    const daftarBerjaya = !!res && (res.status === 'success' ||
                        (typeof res === 'string' && /pendaftaran berjaya/i.test(res)));
                    if (daftarBerjaya) {
                        let akaun = (res && typeof res === 'object' && res.name) ? res : null;
                        if (!akaun) {
                            // Respon lama tiada senarai kumpulan: auto log masuk
                            // dengan emel + kata laluan yang baru didaftarkan.
                            const masuk = await runAPI('login', { email: d.email, password: d.pass });
                            if (masuk && masuk.found) akaun = masuk;
                        }
                        showLoading(false);
                        if (!akaun) akaun = { name: d.name, email: d.email, groups: [] };
                        document.getElementById('regPass').value = '';
                        const adaKumpulan = (akaun.groups || []).length > 0;
                        masukSelepasLogMasuk(akaun, 'Pendaftaran Berjaya!',
                            'Selamat datang, ' + akaun.name + '. Anda telah log masuk secara automatik.' +
                            (adaKumpulan ? ' Sila pilih kumpulan anda.'
                                         : ' Sila maklumkan Admin untuk dimasukkan ke dalam kumpulan.'));
                    } else {
                        showLoading(false);
                        if (res) Swal.fire("Ralat", (res && res.message) || res, "error");
                    }
                }
                else if (action === 'getWeeksGuru') {
                    // PASS role and userName for coloring logic
                    const weeks = await runAPI('getWeeks', { group: user.activeGroup, role: 'GURU', userName: user.name });
                    if(!weeks) return;
                    const cont = document.getElementById('weekList');
                    cont.innerHTML = weeks.length ? "" : "<p class='mesej-kosong-3d col-span-2'>Tiada folder.</p>";
                    weeks.forEach(wObj => {
                        let w = typeof wObj === 'string' ? wObj : wObj.name;
                        let status = wObj.status || 'DEFAULT';
                        let colorClass = "bg-white text-gray-700 border-gray-200 hover:shadow-md transition-all"; // Default
                        
                        // CHECK IF MAIN FOLDER FOR LAYOUT
                        let isMain = w === "MAKLUMAT UTAMA";
                        let layoutClass = isMain ? "col-span-2 justify-self-center w-full" : "";

                        // SPECIAL COLOR FOR MAKLUMAT UTAMA
                        if(isMain) {
                            colorClass = "bg-purple-100 text-purple-900 border-purple-300 ring-2 ring-purple-200 shadow-lg";
                        } else {
                            // GURU LOGIC COLORS FOR NORMAL WEEKS
                            if(status === 'RED') colorClass = "bg-red-100 text-red-900 border-red-400 shadow-sm"; // Belum hantar
                            else if(status === 'REDO') colorClass = "bg-red-600 text-white border-red-700 shadow-lg"; // Bos minta buat semula
                            else if(status === 'YELLOW') colorClass = "bg-yellow-100 text-yellow-900 border-yellow-400 shadow-sm"; // Menunggu dicerap
                            else if(status === 'GREEN' || status === 'BLUE') colorClass = "bg-green-500 text-white border-green-600 shadow-lg"; // RPH OK
                        }

                        const btn = document.createElement('div');
                        btn.className = `p-4 border-2 rounded-xl text-center text-sm font-bold cursor-pointer card-week status-${String(status).toLowerCase()} ${colorClass} ${layoutClass}`;
                        const labelStatus = isMain ? '' : (status === 'GREEN' || status === 'BLUE' ? '✓ RPH OK' :
                            status === 'REDO' ? '⚠ SILA BUAT SEMULA' :
                            status === 'YELLOW' ? '⏳ MENUNGGU DICERAP' :
                            status === 'RED' ? '✕ BELUM HANTAR' : '');
                        btn.innerHTML = w + (labelStatus ? '<span class="minggu-status">' + labelStatus + '</span>' : '');
                        btn.onclick = () => { document.getElementById('selectedWeek').value = w; Array.from(cont.children).forEach(c => c.classList.remove('selected')); btn.classList.add('selected'); fetchTeacherFiles(w); fetchLeaderboard(w); };
                        cont.appendChild(btn);
                    });
                }
                else if (action === 'getWeeksAdmin') {
                    // PASS role 'ADMIN' for coloring logic
                    const weeks = await runAPI('getWeeks', { group: user.activeGroup, role: 'ADMIN' });
                    if(!weeks) return;
                    const cont = document.getElementById('adminWeekList');
                    cont.innerHTML = weeks.length ? "" : "<p class='text-xs text-gray-500 col-span-2'>Sila cipta minggu.</p>";
                    weeks.forEach((wObj, idx) => {
                        let w = typeof wObj === 'string' ? wObj : wObj.name;
                        let status = wObj.status || 'DEFAULT';
                        
                        let colorClass = "bg-yellow-50 text-yellow-900 border-yellow-200";
                        
                        // CHECK IF MAIN FOLDER FOR LAYOUT (Preserve styling for compatibility)
                        let isMain = w === "MAKLUMAT UTAMA";
                        // ALSO check if it's the very first item AND there are multiple items, treat as header if user wants
                        // But for now strict to name to prevent confusion.
                        let layoutClass = isMain ? "col-span-2 justify-self-center w-full" : "";

                        if(isMain) {
                            colorClass = "bg-purple-100 text-purple-900 border-purple-300 ring-2 ring-purple-200 shadow-md";
                        } else {
                            if(status === 'RED') colorClass = "bg-red-50 text-red-900 border-red-200"; // Ada belum sah
                            else if(status === 'YELLOW') colorClass = "bg-blue-50 text-blue-900 border-blue-200"; // Semua sah
                        }

                        const btn = document.createElement('div');
                        btn.className = `p-3 border rounded-xl font-bold shadow-sm text-sm text-center cursor-pointer hover:shadow-md transition-all card-week status-${String(status).toLowerCase()} ${colorClass} ${layoutClass}`;
                        const labelStatus = isMain ? '' : (status === 'GREEN' || status === 'BLUE' ? '✓ RPH OK' :
                            status === 'REDO' ? '⚠ SILA BUAT SEMULA' :
                            status === 'YELLOW' ? '⏳ MENUNGGU DICERAP' :
                            status === 'RED' ? '✕ BELUM HANTAR' : '');
                        btn.innerHTML = w + (labelStatus ? '<span class="minggu-status">' + labelStatus + '</span>' : '');
                        btn.onclick = () => { fetchAdminDashboard(w); }; 
                        // CONTEXT MENU
                        btn.oncontextmenu = (e) => { e.preventDefault(); showAdminWeekOptions(w); return false; };
                        
                        // DRAG ATTRIBUTES
                        btn.setAttribute('draggable', 'true');
                        btn.setAttribute('data-week', w);
                        btn.ondragstart = (e) => drag(e);
                        btn.ondrop = (e) => drop(e);
                        btn.ondragover = (e) => allowDrop(e);
                        
                        cont.appendChild(btn);
                    });
                }
                else if (action === 'createWeek') {
                    const { value: n } = await Swal.fire({
                        title: "Nombor Minggu",
                        text: "Taip nombor sahaja, 1 hingga 44. Contoh taip 10, folder MINGGU 10 akan dicipta automatik.",
                        input: "number", inputPlaceholder: "10", showCancelButton: true,
                        inputAttributes: { min: 1, max: 44, step: 1, inputmode: "numeric" },
                        inputValidator: (v) => namaMingguSah(v) ? null
                            : "Tidak diterima. Taip nombor minggu 1 hingga 44 sahaja."
                    });
                    if(!n) return;
                    showLoading(true, "MENCIPTA FOLDER...");
                    const res = await runAPI('createWeek', { weekName: normalNamaMinggu(n), group: user.activeGroup });
                    showLoading(false); 
                    if(res) { Swal.fire("Info", res.message, res.status === 'success' ? "success" : "info"); if(res.status === 'success') doAction('getWeeksAdmin'); }
                }
            } catch (error) { showLoading(false); }
        }

        // --- DRAG AND DROP FUNCTIONS ---
        function drag(ev) {
            draggedItem = ev.target;
            ev.dataTransfer.effectAllowed = 'move';
            ev.target.classList.add('dragging');
        }

        function allowDrop(ev) {
            ev.preventDefault();
        }

        function drop(ev) {
            ev.preventDefault();
            draggedItem.classList.remove('dragging');
            
            if (draggedItem && draggedItem !== ev.target) {
                // Find closest draggable target (in case dropped on child text)
                let target = ev.target.closest('[draggable="true"]');
                if (target && target !== draggedItem) {
                    // Reorder DOM
                    const container = document.getElementById('adminWeekList');
                    const children = Array.from(container.children);
                    const idxA = children.indexOf(draggedItem);
                    const idxB = children.indexOf(target);
                    
                    if(idxA < idxB) {
                        target.after(draggedItem);
                    } else {
                        target.before(draggedItem);
                    }
                    
                    // Save Order
                    const newOrder = Array.from(container.children).map(c => c.getAttribute('data-week'));
                    
                    // Popup kecil di tengah skrin, hilang sendiri
                    Swal.fire({ icon: 'info', title: 'Menyimpan susunan...', showConfirmButton: false, timer: 1600 });
                    
                    runAPI('reorderWeeks', { group: user.activeGroup, order: newOrder });
                }
            }
        }

        function showGroupSelection() {
            document.getElementById('guruPanel').classList.remove('active-tab');
            document.getElementById('adminPanel').classList.remove('active-tab');
            document.getElementById('groupSelectionPanel').classList.add('active-tab');
            document.getElementById('groupBtn').classList.add('hidden');
            document.getElementById('switchRoleBtn').classList.add('hidden');

            const list = document.getElementById('groupListContainer');
            const namaSelamat = lbEsc(user.name || 'Pengguna');
            const emelSelamat = lbEsc(user.email || '-');
            if (user.groups.length === 0) {
                list.innerHTML =
                    "<div class='kad-belum-kumpulan'>" +
                      "<div class='lencana-masuk'><span class='material-icons'>check_circle</span> Anda sudah log masuk</div>" +
                      "<div class='ikon-belum-kumpulan' aria-hidden='true'><span class='material-icons'>hourglass_top</span></div>" +
                      "<h3>Selamat datang, " + namaSelamat + "</h3>" +
                      "<p class='teks-belum-kumpulan'>Emel anda belum dimasukkan ke dalam mana-mana kumpulan. " +
                      "Maklumkan Admin emel di bawah supaya Admin dapat memasukkan anda ke kumpulan yang betul.</p>" +
                      "<div class='pil-emel-saya'><span class='material-icons'>alternate_email</span><b>" + emelSelamat + "</b></div>" +
                      "<div class='langkah-kumpulan'>" +
                        "<div class='langkah siap'><span>1</span><b>Log masuk berjaya</b><small>Akaun anda sudah disahkan</small></div>" +
                        "<div class='langkah kini'><span>2</span><b>Admin masukkan emel</b><small>Admin tag emel anda ke kumpulan</small></div>" +
                        "<div class='langkah'><span>3</span><b>Semak semula</b><small>Tidak perlu log keluar</small></div>" +
                      "</div>" +
                      "<div class='tindakan-kumpulan'>" +
                        "<button type='button' onclick='salinEmelSaya()' class='butang-salin-emel'>" +
                        "<span class='material-icons'>content_copy</span> SALIN EMEL</button>" +
                        "<button type='button' onclick='semakSemulaKumpulan()' class='butang-semak-kumpulan'>" +
                        "<span class='material-icons'>refresh</span> SEMAK SEMULA KUMPULAN</button>" +
                      "</div>" +
                    "</div>";
                return;
            }
            list.innerHTML = "<p class='salam-kumpulan'>Selamat datang, <b>" + namaSelamat +
                "</b>. Anda mempunyai <b>" + user.groups.length + " kumpulan</b> — tekan kad kumpulan untuk masuk.</p>";
            user.groups.forEach(g => {
               const admin = g.role === 'ADMIN_KUMPULAN';
               const roleLabel = admin ? 'ADMIN KUMPULAN' : 'GURU';
               const ikon = admin ? 'admin_panel_settings' : 'school';
               const kad = document.createElement('button');
               kad.type = 'button';
               kad.className = 'kad-pilih-kumpulan' + (admin ? ' admin' : ' guru');
               kad.innerHTML =
                   "<span class='ikon-pilih-kumpulan'><span class='material-icons'>" + ikon + "</span></span>" +
                   "<span class='info-pilih-kumpulan'><b>" + lbEsc(g.group) + "</b>" +
                   "<small>" + (admin ? 'Semak RPH, bintang dan ulasan guru' : 'Hantar dan urus RPH mingguan anda') + "</small></span>" +
                   "<span class='lencana-peranan'>" + roleLabel + "</span>" +
                   "<span class='material-icons anak-panah-kumpulan'>arrow_forward_ios</span>";
               kad.addEventListener('click', () => selectGroup(g.group, g.role));
               list.appendChild(kad);
            });
        }

        async function salinEmelSaya() {
            const emel = user.email || '';
            if (!emel) return Swal.fire('Tiada Emel', 'Emel akaun tidak dijumpai. Sila log keluar dan log masuk semula.', 'warning');
            try {
                await navigator.clipboard.writeText(emel);
            } catch (e) {
                const kotak = document.createElement('textarea');
                kotak.value = emel; kotak.style.position = 'fixed'; kotak.style.opacity = '0';
                document.body.appendChild(kotak); kotak.select();
                try { document.execCommand('copy'); } catch (e2) {}
                kotak.remove();
            }
            Swal.fire({ icon: 'success', title: 'Emel Disalin',
                text: emel + ' sudah disalin. Hantar emel ini kepada Admin untuk dimasukkan ke kumpulan.',
                showConfirmButton: false, timer: 2600 });
        }

        async function semakSemulaKumpulan() {
            showLoading(true, "MENYEMAK KUMPULAN...");
            const res = await runAPI('getMyGroups', { email: user.email });
            showLoading(false);
            if (res && res.status === 'success') {
                user.name = res.name || user.name;
                user.groups = res.groups || [];
                simpanSesiPengguna();
                showGroupSelection();
                if (user.groups.length === 0) {
                    Swal.fire("Belum Ada Kumpulan", "Admin belum memasukkan emel anda ke dalam kumpulan. Sila maklumkan Admin dahulu.", "info");
                } else {
                    Swal.fire("Berjaya", "Kumpulan anda sudah dikemas kini. Sila pilih kumpulan.", "success");
                }
            } else if (res) {
                Swal.fire("Ralat", res.message || "Gagal menyemak kumpulan. Sila log keluar dan log masuk semula.", "error");
            }
        }

        function selectGroup(gName, gRole) {
            setTimeout(muatLinkAISendiri, 300);
            user.activeGroup = gName;
            user.activeRole = gRole;
            user.activeView = gRole === "ADMIN_KUMPULAN" ? 'admin' : 'guru';
            simpanSesiPengguna();
            document.getElementById('groupSelectionPanel').classList.remove('active-tab');
            document.getElementById('groupBtn').classList.remove('hidden');

            if (gRole === "ADMIN_KUMPULAN") {
                document.getElementById('adminPanel').classList.add('active-tab');
                document.getElementById('adminGroupName').innerText = gName;
                document.getElementById('switchRoleBtn').classList.remove('hidden');
                doAction('getWeeksAdmin');
            } else {
                document.getElementById('guruPanel').classList.add('active-tab');
                document.getElementById('welcomeGuru').innerText = user.name;
                document.getElementById('guruGroup').innerText = gName;
                document.getElementById('switchRoleBtn').classList.add('hidden'); // Guru cannot switch
                doAction('getWeeksGuru');
            }
        }

        let linkAISendiri = '';
        function paparStatusLinkAI() {
            const el = document.getElementById('statusLinkAI');
            const btnPadam = document.getElementById('btnPadamLinkAI');
            if (!el) return;
            if (linkAISendiri) {
                // URL dikaburkan sebagai rahsia — alamat sebenar tidak dipapar
                el.innerHTML = '🔒 Link semasa: <b>Link Sendiri Terkunci</b> — ' +
                    '<span aria-label="Link rahsia" style="filter:blur(5px);user-select:none;' +
                    '-webkit-user-select:none;letter-spacing:1px">https://penjana-ai.rahsia</span>';
                if (btnPadam) btnPadam.classList.remove('hidden');
            } else {
                el.innerHTML = 'Link semasa: <b>Default Admin</b>';
                if (btnPadam) btnPadam.classList.add('hidden');
            }
        }
        async function muatLinkAISendiri() {
            linkAISendiri = '';
            try {
                const simpanan = localStorage.getItem('erph_link_ai_' + (user.email || ''));
                if (simpanan) linkAISendiri = simpanan;
            } catch (e) {}
            paparStatusLinkAI();
            if (!user.email) return;
            const res = await runAPI('getMyAiUrl', { email: user.email });
            if (res && res.status === 'success') {
                // Jika pelayan belum ada link tetapi peranti ada, hantar ke akaun.
                if (!res.aiUrl && linkAISendiri) {
                    runAPI('setMyAiUrl', { email: user.email, aiUrl: linkAISendiri });
                    paparStatusLinkAI();
                    return;
                }
                linkAISendiri = res.aiUrl || '';
                try {
                    if (linkAISendiri) localStorage.setItem('erph_link_ai_' + user.email, linkAISendiri);
                    else localStorage.removeItem('erph_link_ai_' + user.email);
                } catch (e) {}
                paparStatusLinkAI();
            }
        }
        async function tetapkanLinkAISendiri() {
            const { value: url } = await Swal.fire({
                title: '🔒 Link Penjana AI Saya',
                html: '<div style="text-align:left;font-size:13px;color:#475569">Tampal URL penjana AI anda sendiri. Link ini dikunci pada akaun anda dan digunakan setiap kali anda tekan BUKA PENJANA RPH AI. Padam link ini untuk kembali kepada link default admin.</div>',
                input: 'url', inputValue: linkAISendiri || '',
                inputPlaceholder: 'https://...',
                showCancelButton: true, confirmButtonText: 'KUNCI LINK INI', cancelButtonText: 'BATAL',
                confirmButtonColor: '#6D28D9',
                inputValidator: v => {
                    if (!v || !v.trim()) return 'Tampal link dahulu';
                    if (!/^https:\/\/[^\s]+\.[^\s]+/.test(v.trim())) return 'Link mesti bermula https:// dan lengkap';
                    return undefined;
                }
            });
            if (!url) return;
            const bersih = url.trim();
            const res = await runAPI('setMyAiUrl', { email: user.email, aiUrl: bersih });
            if (res && res.status === 'success') {
                linkAISendiri = bersih;
                try { localStorage.setItem('erph_link_ai_' + user.email, bersih); } catch (e) {}
                paparStatusLinkAI();
                Swal.fire('Link Dikunci 🔒', 'Penjana AI anda sendiri akan dibuka selepas ini.', 'success');
            } else if (res && String(res.message || '').includes('tidak dikenali')) {
                // Pelayan masih versi lama: kunci pada peranti ini dahulu.
                linkAISendiri = bersih;
                try { localStorage.setItem('erph_link_ai_' + user.email, bersih); } catch (e) {}
                paparStatusLinkAI();
                Swal.fire('Link Dikunci Pada Peranti Ini 🔒',
                    'Penjana AI anda sendiri akan dibuka selepas ini. Untuk link kekal pada akaun di semua peranti, admin perlu deploy code.gs baharu sebagai New version.', 'success');
            } else Swal.fire('Ralat', res ? res.message : 'Gagal simpan link', 'error');
        }
        async function padamLinkAISendiri() {
            const sah = await Swal.fire({
                title: 'Padam link sendiri?',
                text: 'App akan kembali menggunakan link default admin.',
                icon: 'warning', showCancelButton: true,
                confirmButtonText: 'YA, PADAM', cancelButtonText: 'BATAL',
                confirmButtonColor: '#DC2626'
            });
            if (!sah.isConfirmed) return;
            const res = await runAPI('setMyAiUrl', { email: user.email, aiUrl: '' });
            if ((res && res.status === 'success') ||
                (res && String(res.message || '').includes('tidak dikenali'))) {
                linkAISendiri = '';
                try { localStorage.removeItem('erph_link_ai_' + user.email); } catch (e) {}
                paparStatusLinkAI();
                Swal.fire('Siap', 'Link sendiri dipadam. Kembali kepada link default admin.', 'success');
            } else Swal.fire('Ralat', res ? res.message : 'Gagal padam link', 'error');
        }
        function bukaGeminiRPH() {
            const url = linkAISendiri || ((typeof CONFIG !== 'undefined' && CONFIG.GEMINI_RPH_URL) || '');
            if (!url) return Swal.fire('Info', 'Link penjana AI belum ditetapkan pada baris ke-6 index.html.', 'warning');
            window.open(url, '_blank', 'noopener');
        }


        function popupTahniahHantar(bilFail, minggu) {
            const pop = document.getElementById('popupTahniah');
            const kad = document.getElementById('tahniahKad');
            if (!pop || !kad) return;
            document.getElementById('tahniahBilFail').innerText = bilFail + ' fail';
            document.getElementById('tahniahMinggu').innerText = minggu || '-';
            document.getElementById('tahniahSub').innerText =
                bilFail + ' fail RPH anda berjaya dihantar ke folder ' + (minggu || 'minggu ini') +
                (window.delimaHantarDisahkan ?
                    ' Akaun DELIMa anda turut disahkan log masuk secara senyap untuk hantaran ini.' : '');
            kad.querySelectorAll('.konfeti').forEach(k => k.remove());
            const warna = ['#FACC15', '#38BDF8', '#F472B6', '#4ADE80', '#fff', '#FB923C'];
            for (let i = 0; i < 64; i++) {
                const k = document.createElement('span');
                k.className = 'konfeti';
                k.style.left = (Math.random() * 100) + '%';
                k.style.background = warna[i % warna.length];
                k.style.animationDuration = (1.7 + Math.random() * 1.8) + 's';
                k.style.animationDelay = (Math.random() * 0.7) + 's';
                k.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
                if (i % 3 === 0) k.style.borderRadius = '50%';
                kad.appendChild(k);
            }
            pop.classList.add('buka');
        }
        function tutupPopupTahniah() {
            document.getElementById('popupTahniah').classList.remove('buka');
            const sejarah = document.getElementById('teacherFilesArea');
            if (sejarah) sejarah.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        // Pengesahan DELIMa senyap sebelum hantar fail: Google
        // log masuk automatik (auto sign-in) tanpa popup dan tanpa
        // mengganggu guru, selagi sesi Google DELIMa guru aktif
        // dalam pelayar. Jika Google tidak benarkan senyap (sesi
        // tamat atau perlu klik), fail TETAP dihantar seperti
        // biasa — guru tidak diganggu sama sekali.
        function sahkanDelimaSenyap() {
            return new Promise(resolve => {
                const emelSaya = String((user && user.email) || '').toLowerCase();
                const config = document.getElementById('g_id_onload');
                const clientId = config && config.dataset ? config.dataset.client_id : '';
                if (!emelSaya || !clientId ||
                    !(window.google && google.accounts && google.accounts.id &&
                      google.accounts.id.prompt)) {
                    resolve(false);
                    return;
                }
                let selesai = false;
                const tamat = nilai => {
                    if (selesai) return;
                    selesai = true;
                    try {
                        google.accounts.id.initialize({
                            client_id: clientId, callback: handleCredentialResponse,
                            context: 'signin', ux_mode: 'popup', auto_prompt: false
                        });
                    } catch (e) {}
                    resolve(nilai);
                };
                const pemasa = setTimeout(() => tamat(false), 6000);
                try {
                    google.accounts.id.initialize({
                        client_id: clientId,
                        context: 'signin',
                        ux_mode: 'popup',
                        auto_select: true,
                        login_hint: emelSaya,
                        callback: async response => {
                            clearTimeout(pemasa);
                            try {
                                const payload = decodeJwtResponse(response.credential);
                                const emel = String(payload.email || '').toLowerCase();
                                if (emel !== emelSaya) { tamat(false); return; }
                                const res = await runAPI('googleLogin', {
                                    email: emel, name: payload.name || user.name,
                                    credential: response.credential
                                });
                                if (res && res.found &&
                                    String(res.email || emel).toLowerCase() === emelSaya) {
                                    rekodLogMasukGoogle(emel);
                                    tamat(true);
                                } else {
                                    tamat(false);
                                }
                            } catch (e) {
                                tamat(false);
                            }
                        }
                    });
                    google.accounts.id.prompt(notification => {
                        try {
                            if (notification &&
                                ((notification.isNotDisplayed && notification.isNotDisplayed()) ||
                                 (notification.isSkippedMoment && notification.isSkippedMoment()) ||
                                 (notification.isDismissedMoment && notification.isDismissedMoment()))) {
                                clearTimeout(pemasa);
                                tamat(false);
                            }
                        } catch (e) {}
                    });
                } catch (e) {
                    clearTimeout(pemasa);
                    tamat(false);
                }
            });
        }

        async function uploadRPH() {
            const wk = document.getElementById('selectedWeek').value;
            const fileInput = document.getElementById('fileInp');
            const files = fileInput.files;
            
            if(!wk) return Swal.fire("Info", "Sila pilih MINGGU dahulu.", "warning");
            if(files.length === 0) return Swal.fire("Info", "Sila pilih sekurang-kurangnya satu FAIL RPH.", "warning");

            // Ping akaun Google DELIMa berjalan selari di belakang
            // tabir — muat naik TIDAK menunggu ping ini, jadi guru
            // langsung tidak terganggu atau tertunggu (ping senyap
            // boleh mengambil masa sehingga beberapa saat).
            window.delimaHantarDisahkan = false;
            sahkanDelimaSenyap()
                .then(nilai => { window.delimaHantarDisahkan = !!nilai; })
                .catch(() => {});

            let success = 0;
            let errors = [];
            
            showLoading(true, "MENYEDIAKAN MUAT NAIK...");

            for (let i = 0; i < files.length; i++) {
                const f = files[i];
                const progressTxt = `MENGHANTAR FAIL (${i+1}/${files.length}):\n${f.name}`;
                document.getElementById('loadText').innerText = progressTxt;
                
                try {
                    await uploadSingleFile(f, wk);
                    success++;
                } catch(e) {
                    errors.push(`${f.name}: ${e}`);
                }
            }
            
            showLoading(false);
            
            if(errors.length === 0) {
                 popupTahniahHantar(success, wk);
                 fileInput.value = "";
                 fetchTeacherFiles(wk);
                 doAction('getWeeksGuru');
            } else {
                 let msg = `Berjaya: ${success}\nGagal: ${errors.length}\n\n`;
                 msg += errors.join('\n');
                 Swal.fire({
                     title: "Laporan Muat Naik",
                     text: msg,
                     icon: "warning",
                     customClass: { popup: 'text-xs' }
                 });
                 if(success > 0) {
                    fileInput.value = "";
                    fetchTeacherFiles(wk);
                    doAction('getWeeksGuru');
                 }
            }
        }

        function uploadSingleFile(f, wk) {
            return new Promise((resolve, reject) => {
                if(f.size > 10 * 1024 * 1024) {
                    reject("Fail terlalu besar (>10MB)");
                    return;
                }
                const reader = new FileReader();
                reader.onload = function(e) {
                    const base64 = e.target.result.split(',')[1];
                    const payload = { 
                        data: base64, 
                        mimeType: f.type, 
                        fileName: f.name, 
                        week: wk, 
                        group: user.activeGroup, 
                        userName: user.name 
                    };
                    
                    const xhr = new XMLHttpRequest();
                    xhr.open("POST", API_URL);
                    xhr.setRequestHeader("Content-Type", "text/plain;charset=utf-8");

                    xhr.onload = () => {
                        if (xhr.status !== 200) {
                             reject(`HTTP Error ${xhr.status}`);
                             return;
                        }
                        try {
                            let res = xhr.responseText;
                            try { res = JSON.parse(res); } catch(e){}
                            if (typeof res === 'string' && res.includes("http")) {
                                resolve(res);
                            } else if (res && res.error) {
                                reject(res.error);
                            } else {
                                reject(typeof res === 'object' ? JSON.stringify(res) : res);
                            }
                        } catch (e) { reject("Gagal memproses respon server."); }
                    };
                    xhr.onerror = () => reject("Ralat Rangkaian");
                    xhr.send(JSON.stringify({ action: 'upload', data: payload }));
                };
                reader.onerror = () => reject("Gagal membaca fail tempatan.");
                reader.readAsDataURL(f);
            });
        }


        function formatTarikhMasa(iso) {
            if (!iso) return '';
            const d = new Date(iso); if (isNaN(d)) return '';
            return d.toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' +
                   d.toLocaleTimeString('ms-MY', { hour: 'numeric', minute: '2-digit' });
        }
        function htmlInfoKetua(f) {
            let h = '';
            if (f.editedBy) h += `<div class="info-ketua"><span class="material-icons" style="font-size:17px">edit_note</span><span>Diedit oleh: ${f.editedBy}${f.editedAt ? ' • ' + formatTarikhMasa(f.editedAt) : ''}</span></div>`;
            return h;
        }

        function htmlStickerUlasan(f, untukGuru) {
            if (!f.comment && !f.stickyNote) return '';
            const esc = t => String(t || '').replace(/</g, '&lt;');
            const bersihNama = t => String(t || '').replace(/\s*\(Ketua Kumpulan\)\s*$/i, '').trim();
            const buatSemula = (parseInt(f.rating) || 0) === 1;
            // Nama kecil di atas ialah pentadbir yang beri ulasan; jika tiada
            // ulasan, nama ketua yang tinggalkan pesanan. Nama lama ulasan
            // yang sudah dikosongkan tidak boleh menimpa nama pesanan ketua.
            const namaPentadbir = esc(bersihNama(f.comment ? f.commentBy : f.stickyBy) || 'Pentadbir');
            const namaKetua = bersihNama(f.stickyBy);
            let isi = '';
            if (f.comment) isi += `<div class="isi">${esc(f.comment)}</div>`;
            if (f.stickyNote) {
                const labelKetua = (f.comment && namaKetua && namaKetua !== bersihNama(f.commentBy))
                    ? `📌 Pesanan Ketua — ${esc(namaKetua)} — Sila Baiki`
                    : '📌 Pesanan Ketua — Sila Baiki';
                isi += `<div class="pesanan-ketua"><span>${labelKetua}</span><div class="isi">${esc(f.stickyNote)}</div>${f.comment && f.stickyAt ? `<div class="masa-ulasan">${formatTarikhMasa(f.stickyAt)}</div>` : ''}</div>`;
            }
            const masa = f.comment ? f.commentAt : f.stickyAt;
            return `<div class="sticker-ulasan${buatSemula ? ' buat-semula' : ''}">
                <div class="nama-pentadbir">${namaPentadbir}${buatSemula ? ' — sila buat semula' : ''}</div>
                ${isi}
                ${masa ? `<div class="masa-ulasan">${formatTarikhMasa(masa)}</div>` : ''}
                ${untukGuru && f.stickyNote ? `<button onclick="selesaiSticky('${f.id}')" class="mt-2 bg-green-600 text-white text-[11px] font-black px-3 py-1.5 rounded-full shadow hover:bg-green-500">✓ SUDAH BAIKI</button>` : ''}
            </div>`;
        }
        function htmlKadSticky(f, untukGuru) { return ''; }
        async function selesaiSticky(fid) {
            const res = await runAPI('clearStickyNote', { fileId: fid, group: user.activeGroup,
                week: document.getElementById('lblTeacherWeek').innerText, teacherName: user.name });
            if (res && res.status === 'success') {
                Swal.fire('Terima Kasih', 'Pesanan ketua ditandakan selesai.', 'success');
                fetchTeacherFiles(document.getElementById('lblTeacherWeek').innerText);
            } else Swal.fire('Ralat', res ? res.message : 'Gagal', 'error');
        }
        async function notaKetua(fid, cleanName, teacherName) {
            const { value: nota } = await Swal.fire({
                title: '📌 Nota Pelekat Ketua',
                html: '<div style="text-align:left;font-size:13px;color:#475569">Pesanan kuning ini akan naik pada RPH <b>' +
                      cleanName + '</b> (' + teacherName + ') supaya cikgu baiki kesilapan.</div>',
                input: 'textarea', inputPlaceholder: 'Contoh: Objektif minggu ini salah, sila betulkan dan hantar semula.',
                showCancelButton: true, confirmButtonText: 'HANTAR NOTA', cancelButtonText: 'BATAL',
                confirmButtonColor: '#D97706',
                inputValidator: v => !v || !v.trim() ? 'Tulis pesanan dahulu' : undefined
            });
            if (!nota) return;
            const res = await runAPI('saveStickyNote', { fileId: fid, note: nota.trim(),
                stickyBy: user.name + ' (Ketua Kumpulan)', group: user.activeGroup,
                week: document.getElementById('viewingWeek').innerText,
                teacherName: teacherName, fileName: cleanName });
            if (res && res.status === 'success') {
                Swal.fire('Nota Dihantar', 'Cikgu akan nampak nota kuning pada RPH tersebut.', 'success');
                fetchAdminDashboard(document.getElementById('viewingWeek').innerText);
            } else Swal.fire('Ralat', res ? res.message : 'Gagal hantar nota', 'error');
        }


        // Thumbnail muka pertama fail (Sejarah Hantaran + panel ketua)
        const cacheThumbnail = {};
        function htmlThumbnail(f, cleanName, pemilik) {
            const ikon = /\.docx?$/i.test(cleanName) ? 'description' :
                (/\.(png|jpe?g|gif|webp)$/i.test(cleanName) ? 'image' : 'picture_as_pdf');
            return `<div class="thumb-fail" data-thumb-id="${f.id}" title="Klik untuk lihat fail"
                onclick="openSuperEditor('${f.id}', '${cleanName}', 'view', ${pemilik})">
                <div class="thumb-placeholder"><span class="material-icons">${ikon}</span><span>Memuatkan muka pertama...</span></div>
            </div>`;
        }
        async function muatThumbnail(bekas, cubaSemula) {
            const kotak = Array.from(bekas.querySelectorAll('[data-thumb-id]'));
            // Unik sahaja; hanya thumbnail yang BERJAYA dicache. Kegagalan
            // (backend lama, rangkaian, thumbnail fail baharu belum siap)
            // tidak dicache kekal — jika tidak kad tersangkut "Tiada
            // thumbnail" sepanjang sesi walaupun sebabnya sementara.
            const perlu = [...new Set(kotak.map(k => k.dataset.thumbId)
                .filter(id => !cacheThumbnail[id]))];
            const papar = () => kotak.forEach(k => {
                const url = cacheThumbnail[k.dataset.thumbId];
                if (url && !k.querySelector('img'))
                    k.innerHTML = `<img src="${url}" alt="Muka pertama fail" loading="lazy">`;
            });
            papar();
            if (!perlu.length) return;
            // Batch kecil berperingkat: semua fail dimuat (bukan 24 pertama
            // sahaja — panel ketua boleh ada jauh lebih banyak kad), dan
            // satu batch perlahan tidak menahan thumbnail batch lain.
            for (let i = 0; i < perlu.length; i += 8) {
                const batch = perlu.slice(i, i + 8);
                try {
                    const res = await runAPI('getThumbnails', { ids: batch });
                    const data = (res && res.thumbnails) || {};
                    batch.forEach(id => { if (data[id]) cacheThumbnail[id] = data[id]; });
                } catch (e) { /* cuba semula pada paparan seterusnya */ }
                papar();
            }
            const belum = perlu.filter(id => !cacheThumbnail[id]);
            if (!belum.length) return;
            kotak.forEach(k => {
                if (cacheThumbnail[k.dataset.thumbId]) return;
                const ph = k.querySelector('.thumb-placeholder span:last-child');
                if (ph) ph.textContent = 'Tiada thumbnail';
            });
            // Fail yang baru dimuat naik: thumbnailnya mungkin belum siap
            // di pelayan. Cuba sekali lagi senyap selepas cache bacaan
            // 10 saat luput, selagi senarai ini masih di skrin.
            if (!cubaSemula) setTimeout(() => {
                if (bekas.isConnected) muatThumbnail(bekas, true);
            }, 12000);
        }
        async function fetchTeacherFiles(weekName) {
            document.getElementById('teacherFilesArea').classList.remove('hidden');
            document.getElementById('lblTeacherWeek').innerText = weekName;
            const cont = document.getElementById('teacherFileList');
            cont.innerHTML = "<p class='text-xs text-gray-400 italic animate-pulse'>Menyemak fail anda...</p>";

            const res = await runAPI('getTeacherFiles', { group: user.activeGroup, week: weekName, userName: user.name });

            if(!res || res.status === "error") return cont.innerHTML = `<p class='mesej-kosong-3d'>Tiada folder.</p>`;
            
            // Update Cumulative Score Display
            document.getElementById('myWeeklyStars').innerText = res.cumulativeScore || 0;

            if(res.files.length === 0) return cont.innerHTML = `<p class='mesej-kosong-3d'>Belum ada fail dihantar.</p>`;

            cont.innerHTML = "";
            res.files.forEach(f => {
                let r = f.rating || 0;
                let reflection = f.reflection ? `<div class='text-[10px] text-indigo-700 italic mt-1 bg-indigo-50 p-2 rounded-lg border border-indigo-100'><span class="font-bold">Refleksi:</span> ${f.reflection}</div>` : "";
                let starHtml = "";
                for(let i=1; i<=5; i++) { starHtml += i <= r ? "<span class='text-yellow-500'>★</span>" : "<span class='text-gray-200'>★</span>"; }
                
                let statusBadge = r >= 2 ? `<span class="bg-green-500 text-white text-[9px] px-2 py-0.5 rounded ml-2 font-bold">SUDAH DICERAP (${r}★)</span>` : (r === 1 ? `<span class="bg-red-600 text-white text-[9px] px-2 py-0.5 rounded ml-2 font-bold">SILA BUAT SEMULA (1★)</span>` : `<span class="bg-yellow-400 text-yellow-900 text-[9px] px-2 py-0.5 rounded ml-2 shadow-sm font-bold">MENUNGGU DICERAP</span>`);
                let cleanName = f.name.replace(`[${user.name}] `, '');

                // VERIFIER TEXT
                let verifierText = f.verifier ? `<div class="mt-2 pt-2 border-t border-gray-50 flex justify-end items-center"><span class="material-icons text-[10px] text-green-500 mr-1">verified</span><p class="text-[9px] text-gray-500 italic uppercase tracking-wider">Disahkan oleh: <span class="text-indigo-600 font-bold">${f.verifier}</span></p></div>` : "";

                cont.innerHTML += `
                <div class="p-3 rounded-xl border bg-white border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                    ${htmlThumbnail(f, cleanName, 'user.name')}
                    <div class="flex justify-between items-center">
                        <div class="flex-1 overflow-hidden">
                            <p class="text-xs font-bold text-gray-700 truncate">${cleanName}</p>
                            <div class="mt-1 flex items-center">${statusBadge}</div>
                        </div>
                        <div class="flex space-x-1">
                           <button onclick="openSuperEditor('${f.id}', '${cleanName}', 'view', user.name)" class="bg-indigo-50 text-indigo-700 p-2 rounded-lg hover:bg-indigo-100" title="Lihat Selak Buku"><span class="material-icons text-sm">visibility</span></button>
                           <button onclick="openPDFForGrading('${f.id}', '${cleanName}', user.name)" class="bg-pink-50 text-pink-700 p-2 rounded-lg hover:bg-pink-100 border border-pink-100" title="Edit/Annotate">
                              <span class="material-icons text-sm">edit</span>
                           </button>
                           <button onclick="saveRefleksi('${f.id}', '${f.reflection||''}')" class="bg-green-50 text-green-700 p-2 rounded-lg hover:bg-green-100 border border-green-100" title="Tulis Refleksi">
                              <span class="material-icons text-sm">edit_note</span>
                           </button>
                           <button onclick="deleteRPH('${f.id}', '${cleanName}')" class="bg-red-50 text-red-700 p-2 rounded-lg hover:bg-red-100 border border-red-100" title="Padam">
                              <span class="material-icons text-sm">delete</span>
                           </button>
                        </div>
                    </div>
                    <div class="mt-2">${starHtml}</div>
                    ${htmlStickerUlasan(f, true)}
                    ${reflection}
                    ${htmlInfoKetua(f)}
                    ${htmlKadSticky(f, true)}
                    ${verifierText}
                </div>`;
            });
            muatThumbnail(cont);
        }

        async function fetchLeaderboard(weekName) {
            document.getElementById('leaderboardArea').classList.add('hidden');
            const res = await runAPI('getLeaderboard', { group: user.activeGroup, week: weekName });
            if(res && res.data && res.data.length > 0) {
                 const list = document.getElementById('leaderboardList');
                 list.innerHTML = "";
                 res.data.forEach((t, idx) => {
                     let medal = idx===0 ? "🥇" : (idx===1 ? "🥈" : "🥉");
                     list.innerHTML += `<div class="flex justify-between items-center text-xs font-bold bg-white p-2 rounded-lg shadow-sm border border-indigo-50">
                        <span>${medal} ${t.name}</span>
                        <span class="text-yellow-600 flex items-center">${t.score} <span class="material-icons text-[10px] ml-0.5">star</span></span>
                     </div>`;
                 });
                 document.getElementById('leaderboardArea').classList.remove('hidden');
            }
        }

        async function fetchAdminDashboard(weekName) {
            document.getElementById('submissionArea').classList.remove('hidden');
            document.getElementById('viewingWeek').innerText = weekName;
            
            const grid = document.getElementById('adminTeacherGrid');
            const fileView = document.getElementById('adminTeacherFileView');
            const bread = document.getElementById('adminBreadcrumb');

            // Setup UI based on state
            if(!viewingTeacherName) {
                grid.classList.remove('hidden');
                fileView.classList.add('hidden');
                bread.innerText = "FOLDER GURU";
                grid.innerHTML = "<p class='text-xs text-center text-gray-500 animate-pulse col-span-2'>Menyusun fail guru...</p>";
            }

            const res = await runAPI('getAdminSubmissionsData', { group: user.activeGroup, week: weekName });
            if(!res || res.status === "error") {
                grid.innerHTML = `<p class='text-red-500 text-xs col-span-2'>${res?res.message:'Ralat sistem'}</p>`;
                return;
            }
            
            currentAdminData = res.data;
            grid.innerHTML = "";

            if(res.data.length === 0) {
                 grid.innerHTML = "<p class='mesej-kosong-3d col-span-2'>Tiada cikgu berdaftar.</p>";
                 return;
            }

            // Render Folder Grid
            res.data.forEach((teacher, idx) => {
                let hasFiles = teacher.files.length > 0;
                let allReviewed = hasFiles && teacher.files.every(f => (f.rating && parseInt(f.rating) > 0));
                
                let cardClass = "bg-gray-50 border-gray-200 text-gray-400";
                let iconClass = "text-gray-300";
                let status = "TIADA FAIL";

                if(hasFiles) {
                    if(allReviewed) {
                        cardClass = "bg-blue-50 border-blue-200 text-blue-900";
                        iconClass = "text-blue-500";
                        status = "SELESAI";
                    } else {
                        cardClass = "bg-red-50 border-red-200 text-red-900";
                        iconClass = "text-red-500";
                        status = "PERLU SEMAKAN";
                    }
                }

                grid.innerHTML += `
                <div onclick="openTeacherFiles(${idx})" class="${cardClass} border p-4 rounded-xl flex items-center justify-between cursor-pointer shadow-sm hover:shadow-md transition-all w-full">
                    <div class="flex items-center space-x-3 overflow-hidden">
                        <span class="material-icons ${iconClass} text-3xl">folder</span>
                        <div class="flex flex-col min-w-0">
                            <h4 class="font-bold text-sm truncate">${teacher.teacherName}</h4>
                            <span class="text-[9px] font-bold opacity-80 uppercase tracking-wide">${status}</span>
                        </div>
                    </div>
                    <div class="shrink-0 pl-2">
                        <span class="text-[10px] font-bold bg-white/50 px-3 py-1 rounded-full border border-black/5">${teacher.files.length} Fail</span>
                    </div>
                </div>`;
            });

            // Auto Restore View
            if(viewingTeacherName) {
                const idx = currentAdminData.findIndex(t => t.teacherName === viewingTeacherName);
                if(idx >= 0) openTeacherFiles(idx);
                else backToTeacherGrid();
            }
        }

        function openTeacherFiles(idx) {
            const teacher = currentAdminData[idx];
            if(!teacher) return;

            viewingTeacherName = teacher.teacherName;
            document.getElementById('adminTeacherGrid').classList.add('hidden');
            document.getElementById('adminTeacherFileView').classList.remove('hidden');
            document.getElementById('adminBreadcrumb').innerText = "FAIL: " + teacher.teacherName;

            const cont = document.getElementById('adminFilesContainer');
            cont.innerHTML = "";

            if(teacher.files.length === 0) {
                cont.innerHTML = "<p class='mesej-kosong-3d'>Tiada fail dimuat naik.</p>";
                return;
            }

            teacher.files.forEach(f => {
                let cleanName = f.name.replace(`[${teacher.teacherName}] `, '');
                let currentRating = f.rating || 0;
                let stars = "";
                for(let i=1; i<=5; i++) {
                    let color = i <= currentRating ? "text-yellow-500" : "text-gray-300";
                    stars += `<span class="material-icons text-xl ${color} star-icon" onclick="rateFile('${f.id}', ${i}, '${teacher.teacherName}', '${cleanName}', '${(f.comment||'').replace(/'/g, "\\'")}')">star</span>`;
                }

                let cardBg = currentRating >= 2 ? "bg-green-50 border-green-300" : (currentRating === 1 ? "bg-red-50 border-red-300" : "bg-yellow-50 border-yellow-300");

                cont.innerHTML += `
                <div class="${cardBg} p-4 rounded-xl border shadow-sm">
                    ${htmlThumbnail(f, cleanName, "'" + teacher.teacherName + "'")}
                    <div class="flex justify-between items-start mb-2">
                        <div class="flex items-center space-x-2">
                            <span class="material-icons text-red-500">picture_as_pdf</span>
                            <span class="text-sm font-bold text-gray-800 break-all">${cleanName}</span>
                        </div>
                        <div class="flex space-x-1 shrink-0">
                            <button onclick="openSuperEditor('${f.id}', '${cleanName}', 'view', '${teacher.teacherName}')" class="bg-indigo-50 text-indigo-700 p-2 rounded-lg hover:bg-indigo-100" title="Lihat Selak Buku"><span class="material-icons text-sm">visibility</span></button>
                            <button onclick="openPDFForGrading('${f.id}', '${cleanName}', '${teacher.teacherName}')" class="bg-pink-50 text-pink-700 p-2 rounded-lg hover:bg-pink-100 border border-pink-100" title="Edit RPH Cikgu"><span class="material-icons text-sm">edit</span></button>
                            <button onclick="notaKetua('${f.id}', '${cleanName}', '${teacher.teacherName}')" class="bg-yellow-300 text-yellow-900 p-2 rounded-lg hover:bg-yellow-200 border border-yellow-400 shadow" title="Tinggalkan Nota Pelekat Ketua"><span class="material-icons text-sm">sticky_note_2</span></button>
                        </div>
                    </div>
                    
                    <div class="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <div class="flex space-x-1">${stars}</div>
                        <button onclick="commentFile('${f.id}', '${(f.comment||'').replace(/'/g, "\\'")}', '${teacher.teacherName}', '${cleanName}')" class="btn-ulasan ${f.comment ? (currentRating === 1 ? 'buat-semula' : 'ada-ulasan') : ''}" title="${f.comment ? 'Ulasan sudah diberikan — tekan untuk edit' : 'Letak ulasan'}">
                            <span class="material-icons">${f.comment ? 'rate_review' : 'add_comment'}</span>${f.comment ? 'ADA ULASAN' : 'ULASAN'}
                        </button>
                    </div>
                    ${htmlStickerUlasan(f, false)}
                    ${f.reflection ? `<div class="mt-2 text-xs text-indigo-700 italic bg-indigo-50 p-2 rounded border border-indigo-100"><span class="font-bold">Refleksi:</span> ${f.reflection}</div>` : ''}
                    ${htmlInfoKetua(f)}
                    ${htmlKadSticky(f, false)}
                </div>`;
            });
            muatThumbnail(cont);
        }

        function backToTeacherGrid() {
            viewingTeacherName = null;
            document.getElementById('adminTeacherGrid').classList.remove('hidden');
            document.getElementById('adminTeacherFileView').classList.add('hidden');
            document.getElementById('adminBreadcrumb').innerText = "FOLDER GURU";
        }

        async function rateFile(fid, rating, tName, fName, komenSedia) {
            const wk = document.getElementById('viewingWeek').innerText;
            let komenWajib = '';
            if (rating < 2 && !String(komenSedia || '').trim()) {
                const { value: c } = await Swal.fire({ title: "Bintang Bawah 2 — Komen Wajib", icon: "warning",
                    html: "Guru kena buat semula RPH ini.<br>Tulis komen supaya guru tahu <b>apa yang salah</b> dan <b>apa perlu dibetulkan</b>.",
                    input: "textarea", inputPlaceholder: "Contoh: Objektif tidak ikut DSKP. Sila betulkan objektif dan aktiviti, kemudian hantar semula.",
                    inputAttributes: { rows: 4, maxlength: 500 },
                    confirmButtonText: "SIMPAN BINTANG + KOMEN", showCancelButton: true,
                    inputValidator: v => !String(v || '').trim() ? 'Komen wajib diisi untuk bintang bawah 2.' : undefined });
                if (!c) return;
                komenWajib = c.trim();
            }
            // Bintang berubah serta-merta (optimistik) — tiada skrin menunggu,
            // tiada muat semula dashboard penuh untuk setiap penilaian.
            const bintang = Array.from(document.querySelectorAll('.star-icon'))
                .filter(el => (el.getAttribute('onclick') || '').includes("'" + fid + "'"));
            bintang.forEach((el, i) => {
                el.classList.toggle('text-yellow-500', i < rating);
                el.classList.toggle('text-gray-300', i >= rating);
            });
            const res = await runAPI('rateStar', { fileId: fid, rating: rating, comment: komenWajib, group: user.activeGroup, week: wk, teacherName: tName, fileName: fName, adminName: user.name });
            if (res && res.status === "success") {
                if (komenWajib || rating < 2) fetchAdminDashboard(wk);
                clearTimeout(window.__segarMingguTimer);
                window.__segarMingguTimer = setTimeout(() => doAction('getWeeksAdmin'), 1500);
            } else {
                fetchAdminDashboard(wk);
            }
        }

        async function commentFile(fid, oldComment, tName, fName) {
            const { value: c } = await Swal.fire({ title: "Ulasan Admin", icon: "question",
                    html: "Tulis ulasan untuk RPH ini.<br>Ulasan akan dipapar kepada guru.",
                    input: "textarea", inputValue: oldComment,
                    inputPlaceholder: "Contoh: RPH lengkap dan tersusun. Tahniah!",
                    inputAttributes: { rows: 4, maxlength: 500 },
                    confirmButtonText: "SIMPAN ULASAN", showCancelButton: true });
            if(c === null || c === undefined) return;
            showLoading(true, "MENYIMPAN ULASAN...");
            const wk = document.getElementById('viewingWeek').innerText;
            const res = await runAPI('saveComment', { fileId: fid, comment: c, commentBy: user.name, group: user.activeGroup, week: wk, teacherName: tName, fileName: fName });
            showLoading(false);
            if(res && res.status === "success") { 
                Swal.fire("Berjaya", "Ulasan disimpan.", "success").then(() => fetchAdminDashboard(wk));
            }
            else if (res && res.status === 'error') {
                Swal.fire("Ralat", res.message, "error");
            }
        }

        function kemasKiniPaparanLesen(endDate) {
            document.getElementById('licStart').innerText = SECURE_CORE.LICENSE.START_DATE;
            document.getElementById('licEnd').innerText = endDate;
            const input = document.getElementById('licEndInput');
            if (input) input.value = endDate;
            const p = String(endDate || '').split('-').map(Number);
            const bakiEl = document.getElementById('licBaki');
            if (bakiEl && p.length === 3) {
                const end = new Date(p[0], p[1] - 1, p[2], 23, 59, 59);
                const hari = Math.ceil((end - new Date()) / 86400000);
                bakiEl.innerText = hari >= 0 ? hari + ' hari lagi' : 'telah tamat ' + Math.abs(hari) + ' hari lalu';
                bakiEl.style.color = hari < 0 ? '#B91C1C' : (hari <= 30 ? '#92400E' : '#15803D');
            }
        }

        async function muatTarikhLesen() {
            kemasKiniPaparanLesen(SECURE_CORE.LICENSE.END_DATE);
            const res = await runAPI('getLicense', {});
            if (res && res.endDate) {
                SECURE_CORE.LICENSE.END_DATE = res.endDate;
                try { localStorage.setItem('erph_lesen_tamat', res.endDate); } catch (e) {}
                kemasKiniPaparanLesen(res.endDate);
            }
        }


        // ---------- PENGIRAAN MARKAH (Master Admin) ----------
        const MEDAN_MARKAH = { hantar: 'markahHantar', bintang: 'markahBintang',
            refleksi: 'markahRefleksi', konsisten: 'markahKonsisten', awal: 'markahAwal' };
        async function muatTetapanMarkah() {
            try {
                const res = await runAPI('getMarkahTetapan', {});
                if (!res || res.status !== 'success') return;
                Object.keys(MEDAN_MARKAH).forEach(k => {
                    const el = document.getElementById(MEDAN_MARKAH[k]);
                    if (el && res.tetapan) el.value = res.tetapan[k];
                });
                const st = document.getElementById('statusResetMarkah');
                if (st && res.resetPada) {
                    st.textContent = 'Markah terakhir direset pada ' +
                        new Date(res.resetPada).toLocaleString('ms-MY') +
                        '. Kiraan point bermula dari masa itu.';
                }
            } catch (e) {}
        }
        async function simpanTetapanMarkah() {
            const tetapan = {};
            for (const k of Object.keys(MEDAN_MARKAH)) {
                const v = Number(document.getElementById(MEDAN_MARKAH[k]).value);
                if (!isFinite(v) || v < 0 || v > 1000) {
                    return Swal.fire('Semak Point', 'Point mesti nombor 0 hingga 1000.', 'warning');
                }
                tetapan[k] = v;
            }
            const res = await runAPI('setMarkahTetapan',
                { tetapan: tetapan, masterCode: window.masterCodeSession || '' });
            if (res && res.status === 'success') {
                Swal.fire('Berjaya', 'Tetapan markah disimpan. Papan pendahulu kini guna point baharu.', 'success');
                muatLeaderboardAwam();
            } else {
                Swal.fire('Gagal', (res && res.message) || 'Tetapan tidak dapat disimpan.', 'error');
            }
        }
        async function resetSemuaMarkah() {
            const { value: kod } = await Swal.fire({
                title: 'Reset Semua Markah?',
                html: 'Semua markah guru akan jadi <b>kosong (0 point)</b> kembali.<br>' +
                      'Fail dan bintang asal tidak dipadam.<br><br>' +
                      'Masukkan <b>kata laluan Master Admin</b> untuk sahkan:',
                input: 'password',
                inputPlaceholder: 'Kata laluan Master Admin',
                showCancelButton: true,
                confirmButtonText: 'RESET MARKAH',
                confirmButtonColor: '#DC2626'
            });
            if (!kod) return;
            const res = await runAPI('resetMarkah', { masterCode: kod });
            if (res && res.status === 'success') {
                Swal.fire('Berjaya', 'Semua markah telah direset kepada kosong.', 'success');
                muatTetapanMarkah();
                muatLeaderboardAwam();
            } else {
                Swal.fire('Gagal', (res && res.message) || 'Markah tidak dapat direset.', 'error');
            }
        }

        async function simpanTarikhTamat() {
            const input = document.getElementById('licEndInput');
            const endDate = input ? input.value : '';
            if (!endDate) return Swal.fire("Ralat", "Sila pilih tarikh tamat baharu dahulu.", "warning");
            const p = endDate.split('-').map(Number);
            const end = new Date(p[0], p[1] - 1, p[2], 23, 59, 59);
            const lepas = end < new Date();
            const sah = await Swal.fire({
                title: lepas ? 'Tarikh Sudah Lepas!' : 'Sahkan Tarikh Tamat',
                html: lepas
                    ? 'Tarikh <b>' + endDate + '</b> sudah lepas. App akan berhenti untuk semua pengguna sebaik sahaja disimpan. Teruskan?'
                    : 'Tetapkan tarikh tamat lesen kepada <b>' + endDate + '</b> untuk semua pengguna?',
                icon: lepas ? 'warning' : 'question',
                showCancelButton: true,
                confirmButtonText: 'YA, SIMPAN',
                cancelButtonText: 'BATAL'
            });
            if (!sah.isConfirmed) return;
            showLoading(true, "MENYIMPAN TARIKH TAMAT...");
            const res = await runAPI('setLicense', { endDate: endDate, masterCode: window.masterCodeSession || '' });
            showLoading(false);
            if (res && res.status === 'success') {
                SECURE_CORE.LICENSE.END_DATE = res.endDate;
                try { localStorage.setItem('erph_lesen_tamat', res.endDate); } catch (e) {}
                kemasKiniPaparanLesen(res.endDate);
                const overlay = document.getElementById('lesenTamatOverlay');
                if (overlay && !lepas) overlay.remove();
                Swal.fire("Berjaya", res.message, "success");
            } else {
                Swal.fire("Gagal", res ? res.message : "Gagal menyimpan tarikh tamat.", "error");
            }
        }

        async function accessMaster() { 
            const { value: code } = await Swal.fire({ title: "_o0o_(0..o)_o0o_", input: "password" });
            if (code === KOD_MASTER) {
                bukaPanelMaster(code);
            } else if (code) {
                Swal.fire("Akses Ditolak", "Kod Master Admin tidak sah.", "error");
            }
        }

        async function changeOwnPassword() {
            const { value: newP } = await Swal.fire({ title: "Masukkan Kata Laluan Baharu:", input: "password", showCancelButton: true });
            if(!newP) return;
            showLoading(true, "MENUKAR KATA LALUAN...");
            const res = await runAPI('changePassword', { email: user.email, newPass: newP });
            showLoading(false);
            if(res && res.status === 'success') { await Swal.fire("Berjaya", "Kata laluan berjaya ditukar! Sila log masuk semula.", "success"); doLogout(); }
            else { Swal.fire("Gagal", "Gagal menukar kata laluan.", "error"); }
        }

        // Seluruh panel Master dalam SATU panggilan (dulu 4 panggilan serentak).
        async function fetchMasterData() {
            muatTetapanMarkah();
            const res = await runAPI('getMasterData', {});
            if (res && res.status === 'success' && Array.isArray(res.groups)) {
                if (res.endDate) kemasKiniPaparanLesen(res.endDate);
                fetchMasterGroups(res.groups);
                fetchMasterUsers(res.users);
                fetchGlobalStats(res.stats);
                return;
            }
            // Backend lama belum deploy: guna panggilan berasingan seperti dahulu.
            muatTarikhLesen();
            const g = await runAPI('getAllGroups', {});
            if (g) fetchMasterGroups(g.data || []);
            const u = await runAPI('getAllUsers', {});
            if (u) fetchMasterUsers(u.data || []);
            const s = await runAPI('getGlobalStats', {});
            if (s) fetchGlobalStats(s.data || []);
        }

        async function fetchMasterGroups(dataSedia) {
            if (!dataSedia) return fetchMasterData();
            const cont = document.getElementById('masterGroupList');
            const res = { status: 'success', data: dataSedia };

            if (!res || res.status === "error") return cont.innerHTML = `<p class='text-xs text-red-500'>Ralat muat turun data.</p>`;
            window.masterGroupsCache = res.data || [];
            binaDropdownEmel();
            if (res.data.length === 0) return cont.innerHTML = `<p class='text-xs text-gray-500 italic'>Sistem kosong. Sila daftar sekolah pertama.</p>`;

            cont.innerHTML = "";
            res.data.forEach(g => {
                let memberCount = g.members ? String(g.members).split(',').filter(m=>m.trim()!=='').length : 0;
                cont.innerHTML += `
                <div class="bg-slate-800 p-4 rounded-xl border border-slate-600 flex justify-between items-center shadow-md hover:bg-slate-700 transition-colors">
                    <div class="overflow-hidden pr-2">
                        <h4 class="font-bold text-white text-sm truncate uppercase">${g.groupName}</h4>
                        <p class="text-[10px] text-gray-300 mt-1 truncate"><span class="text-green-400 font-bold">A:</span> ${g.adminEmail}</p>
                        <p class="text-[10px] text-gray-400"><span class="text-blue-400 font-bold">G:</span> ${memberCount} ahli</p>
                    </div>
                    <div class="flex flex-col space-y-2">
                        <button onclick="editMasterGroup('${g.groupName}', '${g.adminEmail}', '${g.members}')" class="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold hover:bg-blue-500 shadow flex items-center justify-center transition-colors"><span class="material-icons text-[12px] mr-1">edit</span>EDIT</button>
                        <button onclick="deleteMasterGroup('${g.groupName}')" class="bg-red-900 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold hover:bg-red-700 shadow flex items-center justify-center transition-colors"><span class="material-icons text-[12px] mr-1">delete</span>PADAM</button>
                    </div>
                </div>`;
            });
        }

        async function fetchMasterUsers(dataSedia) {
            if (!dataSedia) return fetchMasterData();
            const cont = document.getElementById('masterUserList');
            const res = { status: 'success', data: dataSedia };
            if(res && res.status === 'success') {
                window.masterUsersCache = res.data || [];
                binaDropdownEmel();
                cont.innerHTML = "";
                res.data.forEach(u => {
                    let gColor = u.group === 'PENDING' ? 'text-red-400' : 'text-green-400';
                    cont.innerHTML += `
                    <div class="flex justify-between items-center text-xs bg-slate-700 p-3 rounded-lg mb-2 border border-slate-600 hover:bg-slate-650 transition-colors">
                        <div class="truncate mr-2 flex-1">
                            <p class="font-bold text-white text-sm mb-1">${u.name}</p>
                            <div class="flex items-center space-x-2 text-[10px] text-gray-400">
                                <span class="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-600">EMEL: ${u.email || u.ic}</span>
                                <span>Pass: <span class="text-yellow-300 font-mono tracking-wider">${u.password}</span></span>
                            </div>
                            <p class="text-[10px] text-gray-400 mt-1">Group: <span class="${gColor} font-bold tracking-wide">${u.group}</span></p>
                        </div>
                        <div class="flex space-x-1">
                           <button onclick="resetUserPassword('${u.email || u.ic}')" class="bg-yellow-600 text-white p-2 rounded-lg hover:bg-yellow-500 shadow-lg" title="Reset Pass"><span class="material-icons text-[14px]">lock_reset</span></button>
                           <button onclick="deleteUser('${u.email || u.ic}', '${u.name}')" class="bg-red-600 text-white p-2 rounded-lg hover:bg-red-500 shadow-lg" title="Padam"><span class="material-icons text-[14px]">delete_forever</span></button>
                        </div>
                    </div>`;
                });
            }
        }

        async function resetUserPassword(email) {
            const r = await Swal.fire({ title: 'Reset Kata Laluan?', text: "Reset kepada 'skselama1008'?", icon: 'warning', showCancelButton: true });
            if(!r.isConfirmed) return;
            showLoading(true, "RESET PASSWORD...");
            const res = await runAPI('resetUserPassword', { email: email });
            showLoading(false);
            if(res && res.status === 'success') { Swal.fire("Info", res.message, "success"); fetchMasterUsers(); }
        }

        async function deleteUser(email, name) {
            const r = await Swal.fire({ title: "AMARAN!", text: "Anda pasti mahu memadam pengguna '"+name+"' (Emel: "+email+")? Data ini akan dipadam kekal.", icon: "error", showCancelButton: true, confirmButtonColor: "#d33", confirmButtonText: "Ya, Padam" });
            if(!r.isConfirmed) return;
            showLoading(true, "MEMADAM PENGGUNA...");
            const res = await runAPI('deleteUser', { email: email });
            showLoading(false);
            if(res && res.status === 'success') { Swal.fire("Berjaya", res.message, "success"); fetchMasterData(); }
            else { Swal.fire("Gagal", res ? res.message : "Unknown", "error"); }
        }
        
        async function fetchGlobalStats(dataSedia) {
            if (!dataSedia) return fetchMasterData();
            const cont = document.getElementById('masterStatsList');
            const res = { status: 'success', data: dataSedia };
            if(res && res.status === 'success') {
                cont.innerHTML = "";
                res.data.forEach(d => {
                   cont.innerHTML += `<div class="flex justify-between text-xs border-b border-slate-700 pb-1 mb-1">
                       <span class="text-gray-300">${d.name} (${d.group})</span>
                       <span class="text-yellow-400 font-bold">${d.total} ★</span>
                   </div>`; 
                });
            }
        }

        function editMasterGroup(gName, gAdmin, gMembers) {
            document.getElementById('mGMode').value = "edit";
            document.getElementById('mGName').value = gName;
            document.getElementById('mGName').readOnly = true; 
            document.getElementById('mGName').classList.add('opacity-50', 'cursor-not-allowed'); 
            document.getElementById('mGAdmin').value = gAdmin;
            document.getElementById('mGMembers').value = gMembers;

            document.getElementById('masterFormTitle').innerHTML = `<span class="material-icons text-sm mr-1">build</span> KEMASKINI: ${gName}`;
            document.getElementById('masterFormTitle').className = "text-sm font-bold text-blue-400 mb-4 flex items-center uppercase";
            document.getElementById('btnSaveGroup').innerText = "SIMPAN PERUBAHAN";
            document.getElementById('btnSaveGroup').className = "flex-1 bg-blue-600 text-white py-4 rounded-xl font-black shadow-lg hover:bg-blue-500 transition-colors";
            document.getElementById('btnCancelEdit').classList.remove('hidden');

            semakSenaraiEmel();
            paparStatusEmelPilihan();
            document.getElementById('mGAdmin').focus();
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        }


        // --- EMEL SAHAJA (No. IC tidak digunakan lagi) ---
        function emelSah(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim().toLowerCase()); }
        function pecahSenaraiEmel(str) {
            const sah = [], tidakSah = [], nampak = {};
            String(str || '').split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean).forEach(e => {
                if (emelSah(e)) { if (!nampak[e]) { nampak[e] = 1; sah.push(e); } }
                else tidakSah.push(e);
            });
            return { sah: sah, tidakSah: tidakSah };
        }
        function semakSenaraiEmel() {
            const adminEl = document.getElementById('mGAdmin');
            const ahliEl = document.getElementById('mGMembers');
            const kotak = document.getElementById('mGAmaranEmel');
            if (!adminEl || !ahliEl || !kotak) return { admin: {sah:[],tidakSah:[]}, ahli: {sah:[],tidakSah:[]} };
            const admin = pecahSenaraiEmel(adminEl.value);
            const ahli = pecahSenaraiEmel(ahliEl.value);
            const buruk = admin.tidakSah.concat(ahli.tidakSah);
            if (buruk.length) {
                document.getElementById('mGAmaranEmelTeks').innerText =
                    buruk.length + ' entri bukan emel sah (contoh No. IC lama) dan tidak akan dapat log masuk Google: ' + buruk.join(', ');
                kotak.classList.remove('hidden');
            } else {
                kotak.classList.add('hidden');
            }
            return { admin: admin, ahli: ahli };
        }
        function buangEntriBukanEmel() {
            const adminEl = document.getElementById('mGAdmin');
            const ahliEl = document.getElementById('mGMembers');
            const sebelum = pecahSenaraiEmel(adminEl.value).tidakSah.length + pecahSenaraiEmel(ahliEl.value).tidakSah.length;
            adminEl.value = pecahSenaraiEmel(adminEl.value).sah.join(', ');
            ahliEl.value = pecahSenaraiEmel(ahliEl.value).sah.join(', ');
            semakSenaraiEmel();
            Swal.fire("Dibersihkan", sebelum + " entri bukan emel telah dibuang. Semak senarai, kemudian tekan SIMPAN PERUBAHAN.", "success");
        }


        // --- DROPDOWN EMEL BERDAFTAR + STATUS TAGGING ---
        window.masterUsersCache = window.masterUsersCache || [];
        window.masterGroupsCache = window.masterGroupsCache || [];

        function statusTagEmel(email) {
            const e = String(email || '').trim().toLowerCase();
            const tag = [];
            (window.masterGroupsCache || []).forEach(g => {
                if (pecahSenaraiEmel(g.adminEmail).sah.includes(e)) tag.push('Admin: ' + g.groupName);
                if (pecahSenaraiEmel(g.members).sah.includes(e)) tag.push('Ahli: ' + g.groupName);
            });
            return tag;
        }

        function getEmelPilihan() {
            const el = document.getElementById('mGPilihEmel');
            return el ? el.value : '';
        }

        function toggleDropdownEmel(ev) {
            if (ev) ev.stopPropagation();
            const kotak = document.getElementById('mGDropdownEmel');
            if (kotak) kotak.classList.toggle('buka');
        }

        function tutupDropdownEmel() {
            const kotak = document.getElementById('mGDropdownEmel');
            if (kotak) kotak.classList.remove('buka');
        }

        if (!window.__dropdownEmelDitutup) {
            window.__dropdownEmelDitutup = true;
            document.addEventListener('click', function(ev) {
                const kotak = document.getElementById('mGDropdownEmel');
                if (kotak && !kotak.contains(ev.target)) kotak.classList.remove('buka');
            });
            document.addEventListener('keydown', function(ev) {
                if (ev.key === 'Escape') tutupDropdownEmel();
            });
        }

        function pilihEmelDropdown(email) {
            const el = document.getElementById('mGPilihEmel');
            if (el) el.value = email;
            tutupDropdownEmel();
            binaDropdownEmel();
        }

        function binaDropdownEmel() {
            const panel = document.getElementById('mGPanelEmel');
            const teksButang = document.getElementById('mGPilihEmelTeks');
            if (!panel || !teksButang) return;
            const pilihanSemasa = getEmelPilihan();
            const cari = (document.getElementById('mGCariEmel') || {}).value || '';
            const kata = cari.trim().toLowerCase();

            const semua = (window.masterUsersCache || [])
                .map(u => ({ name: String(u.name || '').trim(), email: String(u.email || u.ic || '').trim().toLowerCase() }))
                .filter(u => emelSah(u.email));
            const bukanEmel = (window.masterUsersCache || []).length - semua.length;
            const unik = [];
            const nampak = {};
            semua.forEach(u => { if (!nampak[u.email]) { nampak[u.email] = 1; unik.push(u); } });
            unik.forEach(u => { u.tag = statusTagEmel(u.email); });
            const belumTag = unik.filter(u => u.tag.length === 0).length;

            const senarai = unik
                .filter(u => !kata || (u.name + ' ' + u.email + ' ' + u.tag.join(' ')).toLowerCase().includes(kata))
                .sort((a, b) => (a.tag.length - b.tag.length) || a.name.localeCompare(b.name));

            panel.innerHTML = '';
            const kepala = document.createElement('div');
            kepala.className = 'dropdown-emel-kepala';
            kepala.textContent = 'Pilih emel berdaftar (' + senarai.length + ')';
            panel.appendChild(kepala);

            if (!senarai.length) {
                const kosong = document.createElement('div');
                kosong.className = 'dropdown-emel-kosong';
                kosong.textContent = 'Tiada emel berdaftar sepadan.';
                panel.appendChild(kosong);
            }

            senarai.forEach(u => {
                const jenis = u.tag.some(t => t.indexOf('Admin:') === 0) ? 'admin'
                    : (u.tag.length ? 'ahli' : 'belum');
                const item = document.createElement('button');
                item.type = 'button';
                item.className = 'pilihan-emel-item' + (u.email === pilihanSemasa ? ' terpilih' : '');
                item.setAttribute('role', 'option');
                item.dataset.email = u.email;
                item.onclick = function() { pilihEmelDropdown(u.email); };

                const avatar = document.createElement('span');
                avatar.className = 'avatar-emel ' + jenis;
                avatar.textContent = (u.name || u.email).split(/\s+/).filter(Boolean)
                    .slice(0, 2).map(w => w.charAt(0).toUpperCase()).join('') || '@';
                item.appendChild(avatar);

                const info = document.createElement('span');
                info.className = 'pilihan-emel-info';
                const nama = document.createElement('span');
                nama.className = 'pilihan-emel-nama';
                nama.textContent = u.name || u.email;
                const alamat = document.createElement('span');
                alamat.className = 'pilihan-emel-alamat';
                alamat.textContent = u.email;
                const lencana = document.createElement('span');
                lencana.className = 'pilihan-emel-lencana';
                (u.tag.length ? u.tag : ['BELUM DITAG']).forEach(t => {
                    const pill = document.createElement('span');
                    pill.className = 'lencana-tag ' + (t === 'BELUM DITAG' ? 'belum'
                        : (t.indexOf('Admin:') === 0 ? 'admin' : 'ahli'));
                    pill.textContent = t;
                    lencana.appendChild(pill);
                });
                info.appendChild(nama);
                info.appendChild(alamat);
                info.appendChild(lencana);
                item.appendChild(info);

                const tanda = document.createElement('span');
                tanda.className = 'pilihan-emel-tanda';
                tanda.textContent = '✓';
                item.appendChild(tanda);
                panel.appendChild(item);
            });

            const terpilih = unik.find(u => u.email === pilihanSemasa);
            teksButang.textContent = terpilih
                ? (terpilih.name || terpilih.email) + ' — ' + terpilih.email
                    + (terpilih.tag.length ? '  [' + terpilih.tag.join(' • ') + ']' : '  [BELUM DITAG]')
                : '— Pilih emel berdaftar (' + senarai.length + ') —';

            const ringkasan = document.getElementById('mGRingkasanEmel');
            if (ringkasan) {
                ringkasan.innerText = unik.length + ' emel berdaftar • ' + belumTag + ' belum ditag'
                    + (bukanEmel > 0 ? ' • ' + bukanEmel + ' rekod lama bukan emel tidak dipaparkan' : '')
                    + '. Emel belum ditag disenaraikan dahulu.';
            }
            paparStatusEmelPilihan();
        }

        function paparStatusEmelPilihan() {
            const el = document.getElementById('mGStatusEmel');
            if (!el) return;
            const email = getEmelPilihan();
            if (!email) { el.innerText = 'Pilih satu emel untuk lihat status taggingnya.'; return; }
            const pengguna = (window.masterUsersCache || []).find(u =>
                String(u.email || u.ic || '').trim().toLowerCase() === email);
            const tag = statusTagEmel(email);
            const dalamAdmin = pecahSenaraiEmel((document.getElementById('mGAdmin') || {}).value).sah.includes(email);
            const dalamAhli = pecahSenaraiEmel((document.getElementById('mGMembers') || {}).value).sah.includes(email);
            let teks = (pengguna && pengguna.name ? pengguna.name + ' — ' : '') + email + ': '
                + (tag.length ? 'sudah ditag sebagai ' + tag.join(', ') + '.' : 'BELUM DITAG dalam mana-mana kumpulan.');
            if (dalamAdmin || dalamAhli) {
                teks += ' Dalam borang ini sekarang: '
                    + [dalamAdmin ? 'Admin' : '', dalamAhli ? 'Ahli' : ''].filter(Boolean).join(' + ')
                    + ' (belum disimpan).';
            }
            el.innerText = teks;
        }

        function tambahEmelPilihan(peranan) {
            const email = getEmelPilihan();
            if (!email) return Swal.fire("Pilih Emel", "Sila pilih emel berdaftar dalam dropdown dahulu.", "warning");
            const medan = document.getElementById(peranan === 'admin' ? 'mGAdmin' : 'mGMembers');
            const senarai = pecahSenaraiEmel(medan.value);
            if (senarai.sah.includes(email)) {
                return Swal.fire("Sudah Ada", email + " sudah ada dalam senarai "
                    + (peranan === 'admin' ? 'Emel Admin' : 'Emel Ahli') + " borang ini.", "info");
            }
            senarai.sah.push(email);
            medan.value = senarai.sah.concat(senarai.tidakSah).join(', ');
            semakSenaraiEmel();
            paparStatusEmelPilihan();
            Swal.fire({ icon: 'success', title: 'Berjaya Ditambah',
                text: email + (peranan === 'admin' ? ' ditambah sebagai Admin.' : ' ditambah sebagai Ahli.'),
                showConfirmButton: false, timer: 2200 });
        }

        function resetMasterForm() {
            document.getElementById('mGMode').value = "new";
            document.getElementById('mGName').value = "";
            document.getElementById('mGName').readOnly = false;
            document.getElementById('mGName').classList.remove('opacity-50', 'cursor-not-allowed');
            document.getElementById('mGAdmin').value = "";
            document.getElementById('mGMembers').value = "";

            document.getElementById('masterFormTitle').innerHTML = `<span class="material-icons text-sm mr-1">add_circle</span> DAFTAR KUMPULAN BAHARU`;
            document.getElementById('masterFormTitle').className = "text-sm font-bold text-green-400 mb-4 flex items-center";
            semakSenaraiEmel();
            paparStatusEmelPilihan();
            document.getElementById('btnSaveGroup').innerText = "DAFTAR KUMPULAN";
            document.getElementById('btnSaveGroup').className = "flex-1 bg-red-600 text-white py-4 rounded-xl font-black shadow-lg hover:bg-red-500 transition-colors";
            document.getElementById('btnCancelEdit').classList.add('hidden');
        }

        async function submitMasterGroup() {
            const mode = document.getElementById('mGMode').value;
            const name = document.getElementById('mGName').value.trim();
            const semak = semakSenaraiEmel();
            const admin = semak.admin.sah.join(', ');
            const members = semak.ahli.sah.join(', ');

            if (!name) return Swal.fire("Ralat", "Sila isi Nama Kumpulan.", "warning");
            if (semak.admin.tidakSah.length || semak.ahli.tidakSah.length) {
                return Swal.fire("Entri Bukan Emel", "Senarai mengandungi entri bukan emel sah: "
                    + semak.admin.tidakSah.concat(semak.ahli.tidakSah).join(', ')
                    + ". Gantikan dengan emel guru, atau tekan BUANG ENTRI BUKAN EMEL.", "error");
            }
            if (!admin) return Swal.fire("Ralat", "Sila isi sekurang-kurangnya satu Emel Admin Kumpulan yang sah.", "warning");

            if (mode === "new") {
                showLoading(true, "MENDAFTAR KUMPULAN...");
                const res = await runAPI('saveGroup', { groupName: name, adminEmail: admin, memberEmailsStr: members });
                showLoading(false);
                if (res && res.status === "success") { Swal.fire("Berjaya", res.message, "success"); resetMasterForm(); fetchMasterData(); }
                else if (res) { Swal.fire("Info", typeof res === 'string' ? res : res.message, "info"); }
            } else if (mode === "edit") {
                showLoading(true, "MENGEMASKINI DATA...");
                const res = await runAPI('updateGroup', { groupName: name, adminEmail: admin, memberEmailsStr: members });
                showLoading(false); 
                if (res && res.status === "success") { Swal.fire("Berjaya", res.message, "success"); resetMasterForm(); fetchMasterData(); }
                else if (res) { Swal.fire("Info", res.message, "info"); }
            }
        }

        async function deleteMasterGroup(gName) {
            const r = await Swal.fire({ title: "AMARAN!", html: "Anda pasti mahu memadam sekolah/kumpulan '"+gName+"'?<br>Semua guru di bawah kumpulan ini akan ditarik akses sistem dengan serta merta.<br><br>(Nota: Fail dalam Google Drive kekal selamat dan tidak dibuang)", icon: "warning", showCancelButton: true, confirmButtonColor: "#d33", confirmButtonText: "Ya, Padam" });
            if (r.isConfirmed) {
                showLoading(true, "MEMADAM KUMPULAN...");
                const res = await runAPI('deleteGroup', { groupName: gName });
                showLoading(false);
                if (res && res.status === "success") { Swal.fire("Berjaya", res.message, "success"); resetMasterForm(); fetchMasterData(); }
                else if (res) { Swal.fire("Info", res.message, "info"); }
            }
        }

        function switchRoleView() {
            const adminPanel = document.getElementById('adminPanel');
            const guruPanel = document.getElementById('guruPanel');
            const btn = document.getElementById('switchRoleBtn');
            
            if (adminPanel.classList.contains('active-tab')) {
                user.activeView = 'guru';
                simpanSesiPengguna();
                adminPanel.classList.remove('active-tab');
                guruPanel.classList.add('active-tab');
                
                // Set button to indicate possibility to switch to Admin
                btn.innerHTML = '<span class="material-icons text-[16px] md:text-lg">admin_panel_settings</span><span class="hidden md:inline ml-1">Mod Admin</span>';
                btn.className = "bg-indigo-600 p-2 md:px-3 md:py-2 rounded-full text-xs font-bold text-white shadow-lg hover:bg-indigo-500 hover:scale-105 transition-transform flex items-center";
                
                document.getElementById('welcomeGuru').innerText = user.name;
                document.getElementById('guruGroup').innerText = user.activeGroup;
                muatLinkAISendiri();
                doAction('getWeeksGuru');
            } else {
                user.activeView = 'admin';
                simpanSesiPengguna();
                guruPanel.classList.remove('active-tab');
                adminPanel.classList.add('active-tab');
                
                // Set button to indicate possibility to switch to Guru
                btn.innerHTML = '<span class="material-icons text-[16px] md:text-lg">school</span><span class="hidden md:inline ml-1">Mod Guru</span>';
                btn.className = "bg-green-500 p-2 md:px-3 md:py-2 rounded-full text-xs font-bold text-white shadow-lg hover:bg-green-600 hover:scale-105 transition-transform flex items-center";
                
                doAction('getWeeksAdmin');
            }
        }


        // ============================================================
        // SUPER EDITOR skrin penuh (PDF / Word .docx / gambar) +
        // paparan VIEW selak buku gaya flash (flipbook 3D).
        // Semua fail ditukar jadi muka surat; suntingan dilapis,
        // disimpan semula sebagai PDF ke fail asal (ID sama).
        // ============================================================
        const SE = {
            fid: null, nama: '', mod: 'edit', muka: [], kini: 0, alat: 'pilih',
            warna: '#12233F', saiz: 4, fon: 16, tebal: true, bentuk: 'kotak', cop: '✓',
            zum: 1, terpilih: null, undo: [], redo: [], melukis: null, seret: null,
            flipSibuk: false, kotor: false
        };
        const SE_CDN = {
            pdfjs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
            pdfworker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
            pdflib: 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
            mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
            h2c: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'
        };
        function seMuatSkrip(src) {
            return new Promise((ok, gagal) => {
                if (document.querySelector('script[src="' + src + '"]')) return ok();
                const s = document.createElement('script'); s.src = src;
                s.onload = ok; s.onerror = () => gagal(new Error('Gagal muat pustaka editor. Semak internet.'));
                document.head.appendChild(s);
            });
        }
        function seEsc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
        function seB64KeBytes(b64) {
            const bin = atob(b64), b = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
            return b;
        }
        function seBytesKeB64(bytes) {
            let s = ''; const CH = 32768;
            for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
            return btoa(s);
        }

        function seBinaUI() {
            if (document.getElementById('superEditor')) return;
            const alat = [
                ['pilih','near_me','Pilih'], ['editteks','edit_note','Edit Teks Asal'], ['teks','text_fields','Teks Baharu'], ['lukis','draw','Lukis'],
                ['serlah','highlight','Serlah'], ['bentuk','category','Bentuk'], ['nota','sticky_note_2','Nota'],
                ['cop','verified','Cop'], ['sticky','sticky_note_2','Nota Ketua'], ['gambar','add_photo_alternate','Gambar'],
                ['tandatangan','gesture','Tandatangan'], ['putih','rectangle','Tutup Putih'],
                ['padam','delete','Padam Objek']
            ];
            const warna = ['#DC2626','#2563EB','#059669','#D97706','#7C3AED','#111827','#FFFFFF','#FACC15'];
            const el = document.createElement('div');
            el.id = 'superEditor';
            el.innerHTML =
            '<div class="se-top">' +
              '<div class="se-tajuk"><span id="seNama">Fail</span><small id="seSub">SUPER EDITOR</small></div>' +
              '<button class="se-btn" id="seBtnMod" onclick="seTukarMod()"></button>' +
              '<button class="se-btn" onclick="seUndo()" title="Undur"><span class="material-icons">undo</span></button>' +
              '<button class="se-btn" onclick="seRedo()" title="Buat semula"><span class="material-icons">redo</span></button>' +
              '<button class="se-btn" onclick="seZum(-0.15)" title="Kecilkan"><span class="material-icons">zoom_out</span></button>' +
              '<button class="se-btn" onclick="seZum(0.15)" title="Besarkan"><span class="material-icons">zoom_in</span></button>' +
              '<button class="se-btn" onclick="seMuatTurun()"><span class="material-icons">download</span><span class="hidden md:inline">Muat Turun</span></button>' +
              '<button class="se-btn utama" id="seBtnSimpan" onclick="seSimpan()"><span class="material-icons">save</span>SIMPAN</button>' +
              '<button class="se-btn bahaya" onclick="seTutup()"><span class="material-icons">close</span>TUTUP</button>' +
            '</div>' +
            '<div class="se-props" id="seProps">' +
              '<span>WARNA</span>' + warna.map(w => '<button class="se-swatch' + (w === SE.warna ? ' aktif' : '') + '" data-warna="' + w + '" style="background:' + w + '" onclick="sePilihWarna(\'' + w + '\',this)"></button>').join('') +
              '<input type="color" value="#DC2626" onchange="sePilihWarna(this.value,null)" title="Warna sendiri">' +
              '<span>SAIZ</span><input type="range" min="1" max="24" value="4" oninput="SE.saiz=+this.value;seSapuProps()">' +
              '<span>FON</span><input type="range" min="10" max="64" value="20" oninput="SE.fon=+this.value;seSapuProps()">' +
              '<button class="se-btn aktif" id="seBtnTebal" onclick="SE.tebal=!SE.tebal;this.classList.toggle(\'aktif\',SE.tebal);seSapuProps()" style="padding:6px 12px">B</button>' +
              '<span>BENTUK</span><select onchange="SE.bentuk=this.value">' +
                '<option value="kotak">Kotak</option><option value="bulat">Bulat</option>' +
                '<option value="garis">Garis</option><option value="anakpanah">Anak Panah</option></select>' +
              '<span>COP</span><select onchange="SE.cop=this.value">' +
                '<option>✓</option><option>✕</option><option>★</option><option>DISEMAK</option><option>TAHNIAH</option></select>' +
            '</div>' +
            '<div class="se-badan">' +
              '<div class="se-tools" id="seTools"><div class="se-label">ALATAN</div>' +
                alat.map(a => '<button class="se-tool' + (a[0] === 'pilih' ? ' aktif' : '') + '" data-alat="' + a[0] + '" onclick="sePilihAlat(\'' + a[0] + '\')"><span class="material-icons">' + a[1] + '</span>' + a[2] + '</button>').join('') +
                '<div class="se-label">MUKA SURAT</div>' +
                '<button class="se-tool" onclick="seMukaBaharu()"><span class="material-icons">note_add</span>Muka Kosong</button>' +
                '<button class="se-tool" onclick="seMukaSalin()"><span class="material-icons">content_copy</span>Salin Muka</button>' +
                '<button class="se-tool" onclick="seMukaPutar()"><span class="material-icons">rotate_right</span>Putar Muka</button>' +
                '<button class="se-tool" onclick="seMukaPadam()"><span class="material-icons">delete_forever</span>Padam Muka</button>' +
              '</div>' +
              '<div class="se-kawasan" id="seKawasan"></div>' +
              '<div class="se-thumb-bar" id="seThumbs"></div>' +
            '</div>' +
            '<div class="se-bawah">' +
              '<button class="se-btn" onclick="seNav(-1)"><span class="material-icons">chevron_left</span>Sebelum</button>' +
              '<span id="seInfoMuka">Muka 1 / 1</span>' +
              '<button class="se-btn" onclick="seNav(1)">Seterus<span class="material-icons">chevron_right</span></button>' +
              '<span id="sePetunjuk" style="color:#7DD3FC"></span>' +
            '</div>' +
            '<input type="file" id="seFailGambar" accept="image/*" class="hidden">';
            document.body.appendChild(el);
            document.getElementById('seFailGambar').addEventListener('change', seGambarDipilih);
            document.addEventListener('keydown', seKunci);
        }
        function seKunci(e) {
            const ed = document.getElementById('superEditor');
            if (!ed || !ed.classList.contains('buka')) return;
            const tag = (document.activeElement || {}).tagName;
            if (e.key === 'Escape') {
                const sedangTaip = document.querySelector('.se-obj.mengedit');
                if (sedangTaip) { sedangTaip.classList.remove('mengedit'); if (document.activeElement) document.activeElement.blur(); return; }
                seTutup(); return;
            }
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement.isContentEditable) return;
            if (e.key === 'ArrowRight' || e.key === 'PageDown') seNav(1);
            else if (e.key === 'ArrowLeft' || e.key === 'PageUp') seNav(-1);
            else if ((e.key === 'Delete' || e.key === 'Backspace') && SE.terpilih) sePadamObjek(SE.terpilih);
            else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); seUndo(); }
            else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); seRedo(); }
            else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); seSimpan(); }
        }

        async function openSuperEditor(fid, fname, mod, pemilik) {
            seBinaUI();
            SE.fid = fid; SE.nama = fname || 'Fail'; SE.mod = mod || 'edit'; SE.pemilik = pemilik || '';
            SE.muka = []; SE.kini = 0; SE.undo = []; SE.redo = []; SE.terpilih = null; SE.kotor = false; SE.zum = 1;
            const ed = document.getElementById('superEditor');
            ed.classList.add('buka');
            document.getElementById('seNama').innerText = SE.nama;
            showLoading(true, 'MEMBUKA FAIL...');
            try {
                let res;
                if (fid === '__test__' && window.__SE_TEST__) res = window.__SE_TEST__;
                else res = await runAPI('getPDFContent', { fileId: fid });
                if (!res || res.status === 'error') throw new Error(res ? res.message : 'Gagal muat turun fail.');
                const mime = res.mimeType || '';
                const namaFail = (res.name || fname || '').toLowerCase();
                const bytes = seB64KeBytes(res.data);
                if (mime.includes('pdf') || namaFail.endsWith('.pdf')) await seMuatPDF(bytes);
                else if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/.test(namaFail)) await seMuatGambar(bytes, mime);
                else if (namaFail.endsWith('.docx') || mime.includes('wordprocessingml')) await seMuatWord(bytes);
                else if (namaFail.endsWith('.doc')) throw new Error('Fail Word lama (.doc) tidak boleh diedit terus. Sila simpan semula sebagai .docx atau PDF, kemudian muat naik semula.');
                else throw new Error('Jenis fail ini belum disokong untuk edit dalam app. Sokongan: PDF, Word (.docx) dan gambar.');
                if (!SE.muka.length) throw new Error('Fail kosong atau tidak dapat dibaca.');
                seSnapshot();
                sePapar();
            } catch (err) {
                showLoading(false);
                Swal.fire('Ralat Fail', err.message, 'error');
                seTutup(true);
                return;
            }
            showLoading(false);
        }
        // Keserasian: butang pensil lama
        function openPDFForGrading(fid, fname, pemilik) { openSuperEditor(fid, fname, 'edit', pemilik); }
        function closePDF() { seTutup(true); }

        async function seMuatPDF(bytes) {
            await seMuatSkrip(SE_CDN.pdfjs);
            pdfjsLib.GlobalWorkerOptions.workerSrc = SE_CDN.pdfworker;
            const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
            for (let i = 1; i <= doc.numPages; i++) {
                const page = await doc.getPage(i);
                const vp1 = page.getViewport({ scale: 1 });
                const lebarRender = doc.numPages > 30 ? 1600 : (doc.numPages > 10 ? 2000 : 2400);
                const skala = Math.min(4.2, lebarRender / vp1.width);
                const vp = page.getViewport({ scale: skala });
                const c = document.createElement('canvas');
                c.width = Math.round(vp.width); c.height = Math.round(vp.height);
                await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
                let teksAsal = [];
                try { teksAsal = seKelompokTeks(await page.getTextContent(), vp1); } catch (e) {}
                SE.muka.push({ img: c.toDataURL('image/jpeg', 0.96), w: vp1.width, h: vp1.height, objek: [], lukis: [], teksAsal: teksAsal });
            }
        }
        function seMuatGambar(bytes, mime) {
            return new Promise((ok, gagal) => {
                const url = URL.createObjectURL(new Blob([bytes], { type: mime || 'image/png' }));
                const im = new Image();
                im.onload = () => {
                    const nisbah = Math.min(1, 2400 / Math.max(im.width, im.height));
                    const c = document.createElement('canvas');
                    c.width = Math.round(im.width * nisbah); c.height = Math.round(im.height * nisbah);
                    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
                    x.drawImage(im, 0, 0, c.width, c.height);
                    const lebarPt = 595, tinggiPt = Math.round(595 * c.height / c.width);
                    SE.muka.push({ img: c.toDataURL('image/jpeg', 0.94), w: lebarPt, h: tinggiPt, objek: [], lukis: [], teksAsal: [] });
                    URL.revokeObjectURL(url); ok();
                };
                im.onerror = () => gagal(new Error('Gambar tidak dapat dibaca.'));
                im.src = url;
            });
        }
        async function seMuatWord(bytes) {
            const kemajuan = async teks => {
                const el = document.getElementById('loadText');
                if (el) el.innerText = teks;
                await new Promise(r => requestAnimationFrame(() => setTimeout(r, 10)));
            };
            await kemajuan('MEMBUKA FAIL WORD...');
            await Promise.all([seMuatSkrip(SE_CDN.mammoth), seMuatSkrip(SE_CDN.h2c)]);
            await kemajuan('MENUKAR WORD KEPADA MUKA SURAT...');
            const hasil = await mammoth.convertToHtml({ arrayBuffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
            const gayaMuka = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;overflow:hidden;background:#fff;color:#111;' +
                'font-family:Arial,sans-serif;font-size:15px;line-height:1.55;padding:64px 72px;box-sizing:border-box';
            const gayaDalam = '<style>table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:6px}img{max-width:100%}h1,h2,h3{color:#0A1E42}</style>';
            const bekas = document.createElement('div');
            bekas.style.cssText = gayaMuka.replace('height:1123px;overflow:hidden;', '');
            bekas.innerHTML = gayaDalam + hasil.value;
            document.body.appendChild(bekas);
            const mukaDiv = [];
            try {
                await Promise.all([...bekas.querySelectorAll('img')].map(im =>
                    im.complete ? Promise.resolve() : new Promise(r => { im.onload = im.onerror = r; })));
                // Bahagikan kandungan kepada muka surat sebenar dahulu.
                // Setiap muka dirender berasingan (DOM kecil) — dokumen 100+
                // muka tidak melebihi had ketinggian kanvas dan tidak lag.
                const tinggiMuka = 1123, tinggiIsi = tinggiMuka - 128;
                const nod = [...bekas.childNodes].filter(n =>
                    n.nodeType === 1 || (n.textContent || '').trim());
                let kini = null, tinggiKini = 0;
                const mukaBaharu = () => {
                    kini = document.createElement('div');
                    kini.style.cssText = gayaMuka;
                    kini.innerHTML = gayaDalam;
                    document.body.appendChild(kini);
                    mukaDiv.push(kini);
                    tinggiKini = 0;
                    return kini;
                };
                mukaBaharu();
                const tinggiNod = n => {
                    if (n.nodeType !== 1) return 24;
                    const r = n.getBoundingClientRect();
                    const cs = getComputedStyle(n);
                    return r.height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
                };
                for (const n of nod) {
                    if (n.tagName === 'STYLE') continue;
                    const h = tinggiNod(n);
                    if (h > tinggiIsi && n.tagName === 'TABLE') {
                        // Jadual panjang: pecah ikut baris merentas muka
                        const baris = [...n.querySelectorAll('tr')];
                        let jadual = null;
                        for (const tr of baris) {
                            const hr = tinggiNod(tr);
                            if (!jadual || (tinggiKini + hr > tinggiIsi && tinggiKini > 0)) {
                                if (tinggiKini > 0) mukaBaharu();
                                jadual = document.createElement('table');
                                kini.appendChild(jadual);
                            }
                            jadual.appendChild(tr.cloneNode(true));
                            tinggiKini += hr;
                        }
                        continue;
                    }
                    if (tinggiKini + h > tinggiIsi && tinggiKini > 0) mukaBaharu();
                    kini.appendChild(n.cloneNode(true));
                    tinggiKini += h;
                }
                bekas.remove();
                const jumlah = mukaDiv.length;
                const skala = jumlah > 30 ? 1.15 : (jumlah > 6 ? 1.45 : 1.9);
                const tempatLetak = 'data:image/svg+xml;utf8,' + encodeURIComponent(
                    '<svg xmlns="http://www.w3.org/2000/svg" width="595" height="842">' +
                    '<rect width="100%" height="100%" fill="#ffffff"/>' +
                    '<text x="50%" y="50%" font-family="Arial" font-size="22" fill="#64748B" ' +
                    'text-anchor="middle">Menyediakan muka surat...</text></svg>');
                for (let i = 0; i < jumlah; i++) {
                    const entri = { img: tempatLetak, w: 595, h: 842, objek: [], lukis: [],
                        teksAsal: [], htmlMuka: mukaDiv[i].outerHTML, skalaMuka: skala };
                    SE.muka.push(entri);
                    mukaDiv[i].remove();
                }
                // Render 3 muka pertama dahulu; muka lain dirender bila dibuka.
                for (let i = 0; i < Math.min(3, jumlah); i++) {
                    await kemajuan('MENYEDIAKAN MUKA ' + (i + 1) + ' / ' + jumlah + '...');
                    await seRenderMukaWord(i);
                }
            } finally {
                bekas.remove();
                mukaDiv.forEach(d => d.remove());
            }
        }

        async function seRenderMukaWord(i) {
            const m = SE.muka[i];
            if (!m || !m.htmlMuka || m._render) return m ? m._render : null;
            m._render = (async () => {
                await seMuatSkrip(SE_CDN.h2c);
                const bekas = document.createElement('div');
                bekas.innerHTML = m.htmlMuka;
                const div = bekas.firstElementChild;
                document.body.appendChild(div);
                try {
                    const c = await html2canvas(div, { scale: m.skalaMuka || 1, windowWidth: 794,
                        backgroundColor: '#ffffff', logging: false });
                    m.img = c.toDataURL('image/jpeg', 0.95);
                    delete m.htmlMuka;
                } finally { div.remove(); delete m._render; }
            })();
            return m._render;
        }
        function sePastikanMuka() {
            [SE.kini, SE.kini + 1].forEach(i => {
                const m = SE.muka[i];
                if (m && m.htmlMuka) seRenderMukaWord(i).then(() => {
                    if (SE.kini === i || SE.kini + 1 === i) { sePapar(); }
                });
            });
        }
        function seSnapshot() {
            // Imej muka dikongsi rujukan (tidak disalin) supaya dokumen
            // banyak muka tidak membebankan memori setiap suntingan.
            SE.undo.push(SE.muka.map(m => ({ img: m.img, w: m.w, h: m.h,
                objek: JSON.parse(JSON.stringify(m.objek)),
                lukis: JSON.parse(JSON.stringify(m.lukis)),
                teksAsal: JSON.parse(JSON.stringify(m.teksAsal || [])),
                htmlMuka: m.htmlMuka, skalaMuka: m.skalaMuka })));
            if (SE.undo.length > 40) SE.undo.shift();
            SE.redo = [];
        }
        function sePulih(simpanan) {
            SE.muka = typeof simpanan === 'string' ? JSON.parse(simpanan) : simpanan;
            SE.kini = Math.min(SE.kini, SE.muka.length - 1);
            SE.terpilih = null; SE.kotor = true; sePapar();
        }
        function seUndo() {
            if (SE.undo.length < 2) return;
            SE.redo.push(SE.undo.pop());
            sePulih(SE.undo[SE.undo.length - 1]);
        }
        function seRedo() {
            if (!SE.redo.length) return;
            const j = SE.redo.pop(); SE.undo.push(j); sePulih(j);
        }
        function seUbah() { SE.kotor = true; seSnapshot(); seThumbs(true); }

        function sePilihAlat(alat) {
            if (alat === 'gambar') { document.getElementById('seFailGambar').click(); return; }
            if (alat === 'tandatangan') { sePadTandatangan(); return; }
            SE.alat = alat;
            if (alat === 'editteks') {
                const m = SE.muka[SE.kini];
                if (!m.teksAsal || !m.teksAsal.length) {
                    Swal.fire({ title: 'Tiada lapisan teks', text: 'Fail ini tiada teks asal yang boleh diklik (mungkin gambar imbasan). Mahu app baca teks dengan OCR?',
                        icon: 'question', showCancelButton: true, confirmButtonText: 'YA, BACA OCR', cancelButtonText: 'TIDAK',
                        confirmButtonColor: '#059669' }).then(r => { if (r.isConfirmed) seOCR(); });
                }
                seLukisTeksAsal();
            } else document.body.classList.remove('se-mod-editteks');
            document.querySelectorAll('.se-tool[data-alat]').forEach(b => b.classList.toggle('aktif', b.dataset.alat === alat));
            const petunjuk = {
                pilih: 'Seret objek untuk alih • klik 2x teks untuk taip • penjuru untuk ubah saiz • Delete untuk padam',
                editteks: 'Klik ayat sedia ada pada RPH untuk edit teks asal itu',
                teks: 'Klik untuk letak teks dan taip • klik di luar, kemudian seret kotak untuk alih • klik 2x untuk taip semula',
                lukis: 'Tekan dan seret untuk melukis', serlah: 'Seret untuk menyerlahkan',
                bentuk: 'Seret untuk lukis bentuk', nota: 'Klik untuk letak nota pelekat',
                cop: 'Klik untuk letak cop', sticky: 'Klik untuk letak nota pelekat kuning ketua — cikgu akan nampak pesanan ini', putih: 'Seret kotak putih untuk tutup bahagian',
                padam: 'Klik objek untuk padam'
            };
            document.getElementById('sePetunjuk').innerText = petunjuk[alat] || '';
        }
        function sePilihWarna(w, btn) {
            SE.warna = w;
            document.querySelectorAll('.se-swatch').forEach(b => b.classList.toggle('aktif', b.dataset.warna === w));
            seSapuProps();
        }
        function seObjekKini() {
            const m = SE.muka[SE.kini]; if (!m || !SE.terpilih) return null;
            return m.objek.find(o => o.id === SE.terpilih) || null;
        }
        function seSapuProps() {
            const o = seObjekKini(); if (!o) return;
            o.warna = SE.warna; o.saiz = SE.saiz; o.fon = SE.fon; o.tebal = SE.tebal;
            seLukisObjek(); SE.kotor = true;
        }
        function seZum(d) { SE.zum = Math.max(0.4, Math.min(2.6, SE.zum + d)); sePapar(); }
        function seNav(d) {
            const langkah = (SE.mod === 'view' && window.innerWidth >= 760) ? 2 : 1;
            const baharu = Math.max(0, Math.min(SE.muka.length - 1, SE.kini + d * langkah));
            if (baharu === SE.kini) return;
            if (SE.mod === 'view') seSelak(d, baharu);
            else { SE.kini = baharu; SE.terpilih = null; sePapar(); }
        }
        function seTukarMod() {
            SE.mod = SE.mod === 'edit' ? 'view' : 'edit';
            SE.terpilih = null; sePapar();
        }

        function sePapar() {
            const edit = SE.mod === 'edit';
            document.getElementById('seSub').innerText = edit ? 'SUPER EDITOR • SKRIN PENUH' : 'PAPARAN SELAK BUKU';
            document.getElementById('seBtnMod').innerHTML = edit
                ? '<span class="material-icons">menu_book</span>Lihat Buku'
                : '<span class="material-icons">edit</span>Edit';
            document.getElementById('seTools').style.display = edit ? '' : 'none';
            document.getElementById('seProps').style.display = edit ? '' : 'none';
            document.getElementById('seBtnSimpan').style.display = edit ? '' : 'none';
            document.getElementById('seInfoMuka').innerText = 'Muka ' + (SE.kini + 1) + ' / ' + SE.muka.length;
            if (edit) sePaparEdit(); else sePaparBuku();
            seThumbs();
            sePastikanMuka();
        }
        function seSaizPapar(m, maksLebar) {
            const kawasan = document.getElementById('seKawasan');
            const lebarAda = Math.max(280, kawasan.clientWidth - 40);
            const tinggiAda = Math.max(320, kawasan.clientHeight - 76);
            const w = Math.min(maksLebar || 860, lebarAda, tinggiAda * m.w / m.h) * SE.zum;
            return { w: w, h: w * m.h / m.w, skala: w / m.w };
        }
        function sePaparEdit() {
            const m = SE.muka[SE.kini]; if (!m) return;
            const s = seSaizPapar(m);
            const kawasan = document.getElementById('seKawasan');
            kawasan.innerHTML =
                '<div class="se-muka-wrap" id="seWrap" style="width:' + s.w + 'px;height:' + s.h + 'px">' +
                '<img class="se-latar" src="' + m.img + '" alt="">' +
                '<canvas class="se-lukis" id="seKanvas" width="' + Math.round(s.w * 2) + '" height="' + Math.round(s.h * 2) + '"></canvas>' +
                '<div id="seTeksAsalLapisan" style="position:absolute;inset:0"></div>' +
                '<div id="seObjekLapisan" style="position:absolute;inset:0"></div></div>';
            seLukisTeksAsal();
            seLukisSemula();
            seLukisObjek();
            const wrap = document.getElementById('seWrap');
            wrap.addEventListener('pointerdown', seTekanMuka);
        }

        function seKelompokTeks(kandungan, vp1) {
            const item = (kandungan.items || []).filter(i => i.str && i.str.trim()).map(i => {
                const t = i.transform;
                const fon = Math.hypot(t[2], t[3]) || i.height || 12;
                return { teks: i.str, x: t[4], y: vp1.height - t[5] - fon, w: i.width || i.str.length * fon * 0.5, h: fon * 1.25, fon: fon };
            }).sort((a, b) => (a.y - b.y) || (a.x - b.x));
            const baris = [];
            item.forEach(it => {
                let b = baris.find(b => Math.abs(b.y - it.y) < Math.max(3, it.fon * 0.45) &&
                    it.x > b.x + b.w - it.fon && it.x - (b.x + b.w) < it.fon * 1.7);
                if (!b) { b = { teks: '', x: it.x, y: it.y, w: 0, h: it.h, fon: it.fon, hujung: it.x }; baris.push(b); }
                const jarak = it.x - b.hujung;
                b.teks += (b.teks && jarak > it.fon * 0.22 ? ' ' : '') + it.teks;
                b.w = Math.max(b.w, it.x + it.w - b.x);
                b.h = Math.max(b.h, it.h); b.fon = Math.max(b.fon, it.fon);
                b.hujung = it.x + it.w;
            });
            const bersih = baris.filter(b => b.teks.trim())
                .sort((a, b) => (a.y - b.y) || (a.x - b.x));
            // RPH padat: item bernombor/berbullet, tajuk dan baris label ialah
            // blok sendiri — klik satu ayat tidak boleh menampal seluruh lajur.
            const mulaBaharu = t => /^\s*(\d{1,2}[.)]|•|·|✓|✔|★|[-–]\s)/.test(t) ||
                /^[A-Z][A-Za-z0-9/&(). ]{1,28}\s*:/.test(t);
            const perenggan = [];
            bersih.forEach(b => {
                const p = mulaBaharu(b.teks) ? null : perenggan
                    .map(p => ({ p: p, jarakY: b.y - (p.y + p.h) }))
                    .filter(c => {
                        const bertindihX = Math.min(c.p.x + c.p.w, b.x + b.w) - Math.max(c.p.x, b.x);
                        return c.jarakY > -b.fon * 0.4 && c.jarakY < b.fon * 0.65 &&
                            Math.abs(b.x - c.p.x) < b.fon * 2.4 && bertindihX > Math.min(c.p.w, b.w) * 0.45 &&
                            b.fon / c.p.fon > 0.88 && b.fon / c.p.fon < 1.14;
                    })
                    .sort((a, c) => (a.jarakY - c.jarakY) || (Math.abs(b.x - a.p.x) - Math.abs(b.x - c.p.x)))
                    .map(c => c.p)[0];
                if (!p) { perenggan.push({ teks: b.teks.trim(), x: b.x, y: b.y, w: b.w, h: b.h, fon: b.fon }); return; }
                p.teks += '\n' + b.teks.trim();
                p.w = Math.max(p.x + p.w, b.x + b.w) - p.x;
                p.h = (b.y + b.h) - p.y;
            });
            return perenggan.map((b, i) => ({
                id: 'ta' + i, teks: b.teks, x: b.x, y: b.y, w: b.w, h: b.h,
                fon: Math.round(b.fon * 10) / 10, diganti: false
            }));
        }
        function seLukisTeksAsal() {
            const lapisan = document.getElementById('seTeksAsalLapisan'); if (!lapisan) return;
            const m = SE.muka[SE.kini], s = seSaizPapar(m);
            document.body.classList.toggle('se-mod-editteks', SE.alat === 'editteks');
            lapisan.innerHTML = (m.teksAsal || []).filter(t => !t.diganti).map(t =>
                '<div class="se-teks-asal" data-ta="' + t.id + '" title="Klik untuk edit: ' + seEsc(t.teks.slice(0, 60)) + '"' +
                ' style="left:' + (t.x * s.skala) + 'px;top:' + (t.y * s.skala) + 'px;width:' + (t.w * s.skala) + 'px;height:' + (t.h * s.skala) + 'px"></div>').join('');
            lapisan.querySelectorAll('.se-teks-asal').forEach(el => {
                el.addEventListener('pointerdown', e => {
                    e.stopPropagation(); e.preventDefault();
                    if (SE.alat !== 'editteks') sePilihAlat('editteks');
                    seEditTeksAsal(el.dataset.ta);
                });
            });
        }
        function seSampelWarna(m, t) {
            return new Promise(ok => {
                const im = new Image();
                im.onload = () => {
                    try {
                        const c = document.createElement('canvas');
                        c.width = im.width; c.height = im.height;
                        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
                        const sx = im.width / m.w, sy = im.height / m.h;
                        const kira = {}, kiraDalam = {};
                        const ambil = (px, py, bekas) => {
                            px = Math.max(0, Math.min(im.width - 1, Math.round(px)));
                            py = Math.max(0, Math.min(im.height - 1, Math.round(py)));
                            const d = x.getImageData(px, py, 1, 1).data;
                            const kunci = [d[0], d[1], d[2]].map(v => Math.round(v / 16) * 16).join(',');
                            bekas[kunci] = (bekas[kunci] || 0) + 1;
                        };
                        for (let i = 0; i <= 24; i++) {
                            const fx = (t.x + (t.w * i / 24)) * sx;
                            ambil(fx, (t.y - 3) * sy, kira);
                            ambil(fx, (t.y + t.h + 3) * sy, kira);
                        }
                        for (let i = 0; i <= 12; i++) {
                            const fy = (t.y + (t.h * i / 12)) * sy;
                            ambil((t.x - 3) * sx, fy, kira);
                            ambil((t.x + t.w + 3) * sx, fy, kira);
                        }
                        for (let i = 0; i < 500; i++) {
                            ambil((t.x + Math.random() * t.w) * sx,
                                  (t.y + Math.random() * t.h) * sy, kiraDalam);
                        }
                        const paling = bekas => Object.entries(bekas)
                            .sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
                        const latar = paling(kira);
                        let teks = [18, 35, 63], terbaik = -1;
                        Object.entries(kiraDalam).forEach(([kunci, bil]) => {
                            const rgb = kunci.split(',').map(Number);
                            const jarak = Math.hypot(rgb[0] - latar[0], rgb[1] - latar[1], rgb[2] - latar[2]);
                            const skor = bil * Math.min(jarak, 220);
                            if (jarak > 70 && skor > terbaik) { terbaik = skor; teks = rgb; }
                        });
                        const hex = rgb => '#' + rgb.map(v =>
                            Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('').toUpperCase();
                        ok({ latar: hex(latar), teks: hex(teks) });
                    } catch (e) { ok({ latar: '#FFFFFF', teks: '#12233F' }); }
                };
                im.onerror = () => ok({ latar: '#FFFFFF', teks: '#12233F' });
                im.src = m.img;
            });
        }
        async function seEditTeksAsal(id) {
            const m = SE.muka[SE.kini];
            const t = (m.teksAsal || []).find(x => x.id === id); if (!t || t.diganti) return;
            t.diganti = true;
            const warna = await seSampelWarna(m, t);
            // Tampal ikut warna latar asal, kotak tepat pada kedudukan perenggan asal
            m.objek.push({ id: 'o' + Date.now() + 'p', jenis: 'putih', x: t.x - 2, y: t.y - 1,
                w: t.w + 5, h: t.h + 3, warna: warna.latar, fon: t.fon, saiz: 4 });
            const o = seTambahObjek({ jenis: 'teks', asal: true, x: t.x, y: t.y,
                w: t.w + 6, h: t.h + 10, teks: t.teks, warna: warna.teks,
                fon: Math.max(5.5, Math.round(t.fon * 0.94 * 10) / 10), tebal: false, saiz: 4 });
            seLukisTeksAsal();
            setTimeout(() => {
                const kotak = document.querySelector('.se-obj[data-id="' + o.id + '"]');
                const el = kotak && kotak.querySelector('.se-teks');
                if (el) { kotak.classList.add('mengedit'); el.focus();
                    const julat = document.createRange(); julat.selectNodeContents(el); julat.collapse(false);
                    const pilihan = window.getSelection(); pilihan.removeAllRanges(); pilihan.addRange(julat); }
            }, 40);
        }
        async function seOCR() {
            const m = SE.muka[SE.kini];
            showLoading(true, 'MEMBACA TEKS (OCR)...');
            try {
                await seMuatSkrip('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
                const hasil = await Tesseract.recognize(m.img, 'msa+eng');
                const perkataan = (hasil.data.words || []).filter(w => w.text && w.text.trim() && w.confidence > 35);
                if (!perkataan.length) throw new Error('OCR tidak jumpa teks yang jelas pada muka ini.');
                const im = new Image();
                await new Promise(ok => { im.onload = ok; im.src = m.img; });
                const sx = m.w / im.width, sy = m.h / im.height;
                m.teksAsal = perkataan.map((w, i) => ({
                    id: 'ocr' + i, teks: w.text.trim(),
                    x: w.bbox.x0 * sx, y: w.bbox.y0 * sy,
                    w: (w.bbox.x1 - w.bbox.x0) * sx, h: (w.bbox.y1 - w.bbox.y0) * sy,
                    fon: Math.max(9, Math.round((w.bbox.y1 - w.bbox.y0) * sy * 0.85)), diganti: false
                }));
                showLoading(false);
                seLukisTeksAsal(); seUbah();
                Swal.fire('OCR Siap', m.teksAsal.length + ' perkataan dikesan. Klik perkataan untuk edit.', 'success');
            } catch (err) {
                showLoading(false);
                Swal.fire('OCR Gagal', err.message + ' Guna alatan Tutup Putih kemudian Teks Baharu.', 'warning');
            }
        }
        function seLukisSemula() {
            const c = document.getElementById('seKanvas'); if (!c) return;
            const m = SE.muka[SE.kini], x = c.getContext('2d');
            x.clearRect(0, 0, c.width, c.height);
            x.lineCap = 'round'; x.lineJoin = 'round';
            m.lukis.forEach(p => {
                x.strokeStyle = p.warna; x.globalAlpha = p.alpha; x.lineWidth = p.saiz * (c.width / m.w);
                x.beginPath();
                p.titik.forEach((t, i) => { const px = t[0] * c.width, py = t[1] * c.height; i ? x.lineTo(px, py) : x.moveTo(px, py); });
                x.stroke();
            });
            x.globalAlpha = 1;
        }
        function seHTMLObjek(o, skala) {
            const gaya = 'left:' + (o.x * skala) + 'px;top:' + (o.y * skala) + 'px;width:' + (o.w * skala) + 'px;height:' + (o.h * skala) + 'px;';
            let isi = '';
            if (o.jenis === 'sticky') {
                isi = '<div class="se-sticky"><div class="se-teks" contenteditable="true" spellcheck="false" style="color:#713F12;font-size:' +
                    (o.fon * skala) + 'px;font-weight:700">' + seEsc(o.teks) + '</div>' +
                    '<div class="se-sticky-kaki">📌 ' + seEsc(o.penulis || 'Ketua Kumpulan') + '</div></div>';
            } else if (o.jenis === 'teks' || o.jenis === 'nota') {
                const latar = o.jenis === 'nota' ? 'background:#FEF08A;box-shadow:0 10px 22px -10px rgba(0,0,0,.5);padding:8px;border-radius:3px;' : (o.asal ? 'padding:0;line-height:1.18;overflow:visible;' : 'padding:2px;');
                isi = '<div class="se-teks" contenteditable="true" spellcheck="false" style="' + latar +
                    'color:' + o.warna + ';font-size:' + (o.fon * skala) + 'px;font-weight:' + (o.tebal ? 800 : 500) + '">' + seEsc(o.teks) + '</div>';
            } else if (o.jenis === 'gambar') isi = '<img src="' + o.src + '" alt="">';
            else if (o.jenis === 'putih') isi = '<div style="width:100%;height:100%;background:' + (o.warna || '#fff') + '"></div>';
            else if (o.jenis === 'cop') {
                const bulat = o.teks.length <= 2;
                isi = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:' + o.warna +
                    ';border:' + Math.max(2, 3 * skala) + 'px solid ' + o.warna + ';border-radius:' + (bulat ? '50%' : '10px') +
                    ';font-weight:900;font-size:' + (o.fon * skala) + 'px;transform:rotate(-8deg);background:rgba(255,255,255,.25)">' + seEsc(o.teks) + '</div>';
            } else if (o.jenis === 'bentuk') {
                const w = o.w * skala, h = o.h * skala, lw = Math.max(1.5, o.saiz * skala);
                let bentuk = '';
                if (o.bentuk === 'kotak') bentuk = '<rect x="' + lw + '" y="' + lw + '" width="' + Math.max(1, w - 2 * lw) + '" height="' + Math.max(1, h - 2 * lw) + '" fill="none" stroke="' + o.warna + '" stroke-width="' + lw + '" rx="6"/>';
                else if (o.bentuk === 'bulat') bentuk = '<ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + Math.max(1, w / 2 - lw) + '" ry="' + Math.max(1, h / 2 - lw) + '" fill="none" stroke="' + o.warna + '" stroke-width="' + lw + '"/>';
                else if (o.bentuk === 'garis') bentuk = '<line x1="0" y1="' + h + '" x2="' + w + '" y2="0" stroke="' + o.warna + '" stroke-width="' + lw + '" stroke-linecap="round"/>';
                else bentuk = '<defs><marker id="ah' + o.id + '" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="' + o.warna + '"/></marker></defs>' +
                    '<line x1="2" y1="' + (h - 2) + '" x2="' + (w - 8) + '" y2="8" stroke="' + o.warna + '" stroke-width="' + lw + '" stroke-linecap="round" marker-end="url(#ah' + o.id + ')"/>';
                isi = '<svg width="' + w + '" height="' + h + '" style="display:block;overflow:visible">' + bentuk + '</svg>';
            }
            return '<div class="se-obj' + (SE.terpilih === o.id ? ' terpilih' : '') + '" data-id="' + o.id + '" style="' + gaya + '">' +
                isi + '<div class="se-seret">✥ SERET • klik 2x taip</div><div class="se-ubah" data-ubah="1"></div></div>';
        }
        function seLukisObjek() {
            const lapisan = document.getElementById('seObjekLapisan'); if (!lapisan) return;
            const m = SE.muka[SE.kini], s = seSaizPapar(m);
            lapisan.innerHTML = m.objek.map(o => seHTMLObjek(o, s.skala)).join('');
            lapisan.querySelectorAll('.se-obj').forEach(el => {
                el.addEventListener('pointerdown', e => seTekanObjek(e, el));
                el.addEventListener('dblclick', e => {
                    const teks = el.querySelector('.se-teks'); if (!teks) return;
                    e.preventDefault(); SE.terpilih = el.dataset.id;
                    el.classList.add('mengedit'); teks.focus();
                    document.execCommand('selectAll', false, null);
                });
                const teks = el.querySelector('.se-teks');
                if (teks) {
                    teks.addEventListener('input', () => {
                        const o = m.objek.find(x => x.id === el.dataset.id);
                        if (o) { o.teks = teks.innerText; SE.kotor = true; }
                    });
                    teks.addEventListener('blur', () => {
                        el.classList.remove('mengedit');
                        const o = SE.muka[SE.kini].objek.find(x => x.id === el.dataset.id);
                        if (o && (o.jenis === 'teks' || o.jenis === 'nota') &&
                            (!o.teks.trim() || o.teks.trim() === 'Taip teks di sini' || o.teks.trim() === 'Nota...')) {
                            SE.muka[SE.kini].objek = SE.muka[SE.kini].objek.filter(x => x.id !== o.id);
                            if (SE.terpilih === o.id) SE.terpilih = null;
                            seLukisObjek();
                        }
                        seUbah();
                    });
                }
            });
        }
        function seKoord(e) {
            const wrap = document.getElementById('seWrap'), r = wrap.getBoundingClientRect(), m = SE.muka[SE.kini];
            return { x: (e.clientX - r.left) / r.width * m.w, y: (e.clientY - r.top) / r.height * m.h,
                     nx: (e.clientX - r.left) / r.width, ny: (e.clientY - r.top) / r.height, r: r };
        }
        function seTambahObjek(o) {
            o.id = 'o' + Date.now() + Math.floor(Math.random() * 999);
            SE.muka[SE.kini].objek.push(o);
            SE.terpilih = o.id; seLukisObjek(); seUbah();
            return o;
        }
        function seTekanMuka(e) {
            if (e.target.closest('.se-obj')) return;
            const m = SE.muka[SE.kini], k = seKoord(e);
            if (SE.alat === 'pilih') { SE.terpilih = null; seLukisObjek(); return; }
            if (SE.alat === 'sticky') {
                const penulis = (typeof user !== 'undefined' && user && user.name) ? user.name : 'Ketua Kumpulan';
                const o = seTambahObjek({ jenis: 'sticky', x: k.x, y: k.y, w: 230, h: 170,
                    teks: 'Sila baiki bahagian ini.', penulis: penulis,
                    warna: '#713F12', fon: 17, tebal: true, saiz: SE.saiz });
                setTimeout(() => {
                    const kotak = document.querySelector('.se-obj[data-id="' + o.id + '"]');
                    const el = kotak && kotak.querySelector('.se-teks');
                    if (el) { kotak.classList.add('mengedit'); el.focus(); document.execCommand('selectAll', false, null); }
                }, 30);
                return;
            }
            if (SE.alat === 'teks' || SE.alat === 'nota') {
                const o = seTambahObjek({ jenis: SE.alat, x: k.x, y: k.y, w: 220, h: SE.alat === 'nota' ? 110 : 60,
                    teks: SE.alat === 'nota' ? 'Nota...' : 'Taip teks di sini', warna: SE.alat === 'nota' ? '#713F12' : SE.warna,
                    fon: SE.fon, tebal: SE.tebal, saiz: SE.saiz });
                setTimeout(() => {
                    const kotak = document.querySelector('.se-obj[data-id="' + o.id + '"]');
                    const el = kotak && kotak.querySelector('.se-teks');
                    if (el) { kotak.classList.add('mengedit'); el.focus(); document.execCommand('selectAll', false, null); }
                }, 30);
                return;
            }
            if (SE.alat === 'cop') {
                seTambahObjek({ jenis: 'cop', x: k.x - 45, y: k.y - 30, w: SE.cop.length <= 2 ? 70 : 170, h: 62,
                    teks: SE.cop, warna: SE.warna === '#FFFFFF' ? '#059669' : SE.warna, fon: SE.cop.length <= 2 ? 34 : 24, tebal: true, saiz: SE.saiz });
                return;
            }
            if (SE.alat === 'lukis' || SE.alat === 'serlah') {
                const laluan = { warna: SE.alat === 'serlah' ? '#FACC15' : SE.warna,
                    alpha: SE.alat === 'serlah' ? 0.45 : 1, saiz: SE.alat === 'serlah' ? Math.max(10, SE.saiz * 4) : SE.saiz,
                    titik: [[k.nx, k.ny]] };
                m.lukis.push(laluan); SE.melukis = laluan;
                const gerak = ev => { const kk = seKoord(ev); laluan.titik.push([kk.nx, kk.ny]); seLukisSemula(); };
                const lepas = () => { window.removeEventListener('pointermove', gerak); window.removeEventListener('pointerup', lepas); SE.melukis = null; seUbah(); };
                window.addEventListener('pointermove', gerak); window.addEventListener('pointerup', lepas);
                return;
            }
            if (SE.alat === 'bentuk' || SE.alat === 'putih') {
                const o = { jenis: SE.alat, bentuk: SE.bentuk, x: k.x, y: k.y, w: 4, h: 4,
                    warna: SE.warna, fon: SE.fon, tebal: SE.tebal, saiz: SE.saiz };
                o.id = 'o' + Date.now(); m.objek.push(o); SE.terpilih = o.id;
                const mula = { x: k.x, y: k.y };
                const gerak = ev => {
                    const kk = seKoord(ev);
                    o.x = Math.min(mula.x, kk.x); o.y = Math.min(mula.y, kk.y);
                    o.w = Math.max(4, Math.abs(kk.x - mula.x)); o.h = Math.max(4, Math.abs(kk.y - mula.y));
                    seLukisObjek();
                };
                const lepas = () => { window.removeEventListener('pointermove', gerak); window.removeEventListener('pointerup', lepas); seUbah(); };
                window.addEventListener('pointermove', gerak); window.addEventListener('pointerup', lepas);
            }
        }
        function seTekanObjek(e, el) {
            const id = el.dataset.id, m = SE.muka[SE.kini];
            const o = m.objek.find(x => x.id === id); if (!o) return;
            if (SE.alat === 'padam') { e.preventDefault(); sePadamObjek(id); return; }
            // Klik dua kali (dikesan manual kerana elemen dilukis semula):
            // masuk mod taip untuk objek teks/nota.
            const kiniMs = Date.now();
            if ((o.jenis === 'teks' || o.jenis === 'nota') && SE._klikAkhir &&
                SE._klikAkhir.id === id && kiniMs - SE._klikAkhir.ms < 450) {
                SE._klikAkhir = null; SE.terpilih = id; seLukisObjek();
                const kotak = document.querySelector('.se-obj[data-id="' + id + '"]');
                const teksEl2 = kotak && kotak.querySelector('.se-teks');
                if (teksEl2) { kotak.classList.add('mengedit'); teksEl2.focus(); document.execCommand('selectAll', false, null); }
                e.preventDefault(); return;
            }
            SE._klikAkhir = { id: id, ms: kiniMs };
            SE.terpilih = id;
            SE.warna = o.warna || SE.warna; if (o.fon) SE.fon = o.fon; if (o.saiz) SE.saiz = o.saiz;
            seLukisObjek();
            const ubah = e.target.dataset && e.target.dataset.ubah;
            if (el.classList.contains('mengedit') && !ubah) return;
            e.preventDefault();
            const mula = seKoord(e), asal = { x: o.x, y: o.y, w: o.w, h: o.h };
            let bergerak = false;
            const gerak = ev => {
                const kk = seKoord(ev); bergerak = true;
                if (ubah) { o.w = Math.max(24, asal.w + (kk.x - mula.x)); o.h = Math.max(18, asal.h + (kk.y - mula.y)); }
                else { o.x = asal.x + (kk.x - mula.x); o.y = asal.y + (kk.y - mula.y); }
                seLukisObjek();
            };
            const lepas = () => {
                window.removeEventListener('pointermove', gerak); window.removeEventListener('pointerup', lepas);
                if (bergerak) seUbah();
            };
            window.addEventListener('pointermove', gerak); window.addEventListener('pointerup', lepas);
        }
        function sePadamObjek(id) {
            const m = SE.muka[SE.kini];
            m.objek = m.objek.filter(o => o.id !== id);
            if (SE.terpilih === id) SE.terpilih = null;
            seLukisObjek(); seUbah();
        }
        function seGambarDipilih(e) {
            const f = e.target.files[0]; e.target.value = '';
            if (!f) return;
            const r = new FileReader();
            r.onload = () => {
                const im = new Image();
                im.onload = () => {
                    const m = SE.muka[SE.kini];
                    const w = Math.min(260, m.w * 0.45), h = w * im.height / im.width;
                    seTambahObjek({ jenis: 'gambar', x: (m.w - w) / 2, y: (m.h - h) / 2, w: w, h: h, src: r.result, warna: SE.warna, fon: SE.fon, saiz: SE.saiz });
                };
                im.src = r.result;
            };
            r.readAsDataURL(f);
        }
        function sePadTandatangan() {
            Swal.fire({
                title: 'Tandatangan',
                html: '<canvas id="seSig" class="se-sig-pad" width="640" height="360"></canvas>' +
                      '<div style="margin-top:8px;font-size:12px;color:#64748B">Lukis tandatangan dengan tetikus atau jari</div>',
                showCancelButton: true, confirmButtonText: 'LETAK PADA MUKA', cancelButtonText: 'BATAL',
                confirmButtonColor: '#059669', width: 560,
                didOpen: () => {
                    const c = document.getElementById('seSig'), x = c.getContext('2d');
                    x.lineWidth = 4; x.lineCap = 'round'; x.strokeStyle = '#111827';
                    let lukis = false;
                    const pos = e => { const r = c.getBoundingClientRect();
                        return [(e.clientX - r.left) / r.width * c.width, (e.clientY - r.top) / r.height * c.height]; };
                    c.addEventListener('pointerdown', e => { lukis = true; const p = pos(e); x.beginPath(); x.moveTo(p[0], p[1]); });
                    c.addEventListener('pointermove', e => { if (!lukis) return; const p = pos(e); x.lineTo(p[0], p[1]); x.stroke(); });
                    window.addEventListener('pointerup', () => lukis = false, { once: true });
                }
            }).then(res => {
                if (!res.isConfirmed) return;
                const c = document.getElementById('seSig'); if (!c) return;
                const m = SE.muka[SE.kini];
                seTambahObjek({ jenis: 'gambar', x: m.w - 230, y: m.h - 140, w: 200, h: 112,
                    src: c.toDataURL('image/png'), warna: SE.warna, fon: SE.fon, saiz: SE.saiz });
            });
        }
        function seMukaKosong() {
            const c = document.createElement('canvas'); c.width = 1190; c.height = 1684;
            const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
            return { img: c.toDataURL('image/jpeg', 0.9), w: 595, h: 842, objek: [], lukis: [], teksAsal: [] };
        }
        function seMukaBaharu() { SE.muka.splice(SE.kini + 1, 0, seMukaKosong()); SE.kini++; sePapar(); seUbah(); }
        function seMukaSalin() {
            const salin = JSON.parse(JSON.stringify(SE.muka[SE.kini]));
            salin.objek.forEach(o => o.id = 'o' + Date.now() + Math.floor(Math.random() * 9999));
            SE.muka.splice(SE.kini + 1, 0, salin); SE.kini++; sePapar(); seUbah();
        }
        function seMukaPadam() {
            if (SE.muka.length <= 1) { Swal.fire('Tidak Boleh', 'Fail mesti ada sekurang-kurangnya satu muka surat.', 'warning'); return; }
            Swal.fire({ title: 'Padam muka ' + (SE.kini + 1) + '?', icon: 'warning', showCancelButton: true,
                confirmButtonText: 'PADAM', cancelButtonText: 'BATAL', confirmButtonColor: '#DC2626' }).then(r => {
                if (!r.isConfirmed) return;
                SE.muka.splice(SE.kini, 1);
                SE.kini = Math.max(0, SE.kini - 1); sePapar(); seUbah();
            });
        }
        function seMukaPutar() {
            const m = SE.muka[SE.kini], im = new Image();
            im.onload = () => {
                const c = document.createElement('canvas'); c.width = im.height; c.height = im.width;
                const x = c.getContext('2d');
                x.translate(c.width / 2, c.height / 2); x.rotate(Math.PI / 2);
                x.drawImage(im, -im.width / 2, -im.height / 2);
                const w = m.w; m.w = m.h; m.h = w; m.img = c.toDataURL('image/jpeg', 0.92);
                m.objek = []; m.lukis = []; SE.terpilih = null;
                sePapar(); seUbah();
            };
            im.src = m.img;
        }
        function seThumbs(paksa) {
            const bar = document.getElementById('seThumbs'); if (!bar) return;
            // Dokumen banyak muka: papar thumbnail sekitar muka semasa sahaja.
            // Julat sama tidak dibina semula setiap selak (imej muka kini tajam
            // dan besar — bina semula 41 thumbnail setiap muka buat lag dan
            // skrol panel melompat balik ke atas, thumbnail aktif hilang).
            const jumlah = SE.muka.length, had = 41;
            let mula = 0, akhir = jumlah;
            if (jumlah > had) {
                // Julat kekal stabil semasa selak muka demi muka; hanya
                // beralih bila muka semasa hampir keluar julat. Jika julat
                // ikut muka semasa, thumbnail dibina semula SETIAP selak.
                const lama = (bar.dataset.kunci || '').split('-').map(Number);
                if (lama.length === 3 && lama[2] === jumlah && SE.kini >= lama[0] && SE.kini < lama[1]
                    && (SE.kini - lama[0] >= 4 || lama[0] === 0)
                    && (lama[1] - 1 - SE.kini >= 4 || lama[1] === jumlah)) {
                    mula = lama[0]; akhir = lama[1];
                } else {
                    mula = Math.max(0, Math.min(SE.kini - 20, jumlah - had));
                    akhir = mula + had;
                }
            }
            const kunci = mula + '-' + akhir + '-' + jumlah;
            if (!paksa && bar.dataset.kunci === kunci && bar.children.length) {
                bar.querySelectorAll('.se-thumb[data-i]').forEach(el => {
                    const i = +el.dataset.i;
                    el.classList.toggle('aktif', i === SE.kini);
                    // Muka yang baru siap dirender (placeholder -> imej sebenar)
                    const im = el.querySelector('img');
                    if (im && SE.muka[i] && +im.dataset.panjang !== SE.muka[i].img.length) {
                        im.src = SE.muka[i].img; im.dataset.panjang = SE.muka[i].img.length;
                    }
                });
            } else {
                let html = '';
                if (mula > 0) html += '<div class="se-thumb" onclick="SE.kini=' + Math.max(0, mula - 20) +
                    ';SE.terpilih=null;sePapar()"><span>▲ MUKA 1–' + mula + '</span></div>';
                for (let i = mula; i < akhir; i++) {
                    html += '<div class="se-thumb' + (i === SE.kini ? ' aktif' : '') + '" data-i="' + i +
                        '" onclick="SE.kini=' + i + ';SE.terpilih=null;sePapar()">' +
                        '<img loading="lazy" data-panjang="' + SE.muka[i].img.length + '" src="' + SE.muka[i].img +
                        '" alt=""><span>MUKA ' + (i + 1) + '</span></div>';
                }
                if (akhir < jumlah) html += '<div class="se-thumb" onclick="SE.kini=' + Math.min(jumlah - 1, akhir + 20) +
                    ';SE.terpilih=null;sePapar()"><span>▼ MUKA ' + (akhir + 1) + '–' + jumlah + '</span></div>';
                bar.innerHTML = html;
                bar.dataset.kunci = kunci;
            }
            // Thumbnail muka semasa mesti sentiasa nampak dalam panel
            const aktif = bar.querySelector('.se-thumb.aktif');
            if (aktif && bar.clientHeight) {
                const rb = bar.getBoundingClientRect(), ra = aktif.getBoundingClientRect();
                if (ra.top < rb.top || ra.bottom > rb.bottom)
                    bar.scrollTop += ra.top - rb.top - (bar.clientHeight - aktif.offsetHeight) / 2;
            }
        }

        // ---------- FLIPBOOK ----------
        function sePaparBuku() {
            const kawasan = document.getElementById('seKawasan');
            // Fail satu muka: papar besar satu muka penuh, bukan spread kosong
            const lebar = window.innerWidth >= 760 && SE.muka.length > 1;
            const m = SE.muka[SE.kini];
            const s = seSaizPapar(m, lebar ? 520 : 860);
            const kiri = lebar ? SE.muka[SE.kini] : null;
            const kanan = lebar ? SE.muka[SE.kini + 1] : SE.muka[SE.kini];
            const halaman = (mm, kelas) => mm
                ? '<div class="se-halaman ' + kelas + '" style="width:' + s.w + 'px;height:' + s.h + 'px"><img src="' + mm.img + '" alt=""></div>'
                : '<div class="se-halaman ' + kelas + '" style="width:' + s.w + 'px;height:' + s.h + 'px;background:linear-gradient(140deg,#0A1E42,#123B82)"></div>';
            kawasan.innerHTML =
                '<div class="se-buku" id="seBuku"><div class="se-spread">' +
                (lebar ? halaman(kiri, 'kiri') + halaman(kanan, 'kanan') : halaman(kanan, 'kanan')) +
                '</div>' +
                '<div class="se-zon kiri" onclick="seNav(-1)"><span class="material-icons">chevron_left</span></div>' +
                '<div class="se-zon kanan" onclick="seNav(1)"><span class="material-icons">chevron_right</span></div></div>' +
                '<div style="margin-top:16px;color:#BFDBFE;font-weight:700;font-size:12.5px">' +
                (SE.muka.length > 1 ? 'Klik tepi buku, guna butang Sebelum/Seterus, atau kekunci anak panah untuk selak' : 'Fail satu muka surat') + '</div>';
            const buku = document.getElementById('seBuku');
            let mulaX = null;
            buku.addEventListener('pointerdown', e => mulaX = e.clientX);
            buku.addEventListener('pointerup', e => {
                if (mulaX === null) return;
                const dx = e.clientX - mulaX; mulaX = null;
                if (dx < -50) seNav(1); else if (dx > 50) seNav(-1);
            });
        }
        function seSelak(arah, baharu) {
            if (SE.flipSibuk) return;
            const buku = document.getElementById('seBuku');
            const lebar = window.innerWidth >= 760;
            if (!buku) { SE.kini = baharu; sePapar(); return; }
            SE.flipSibuk = true;
            const m = SE.muka[SE.kini], s = seSaizPapar(m, lebar ? 520 : 860);
            const flip = document.createElement('div');
            flip.className = 'se-flip';
            const mukaDepan = arah > 0 ? (lebar ? SE.muka[SE.kini + 1] : SE.muka[SE.kini]) : SE.muka[SE.kini];
            const mukaBelakang = arah > 0 ? SE.muka[baharu] : (lebar ? SE.muka[baharu + 1] : SE.muka[baharu]);
            flip.style.width = s.w + 'px';
            if (lebar) { flip.style.left = (arah > 0 ? s.w : 0) + 'px'; flip.style.transformOrigin = arah > 0 ? 'left center' : 'right center'; }
            else { flip.style.left = '0'; flip.style.transformOrigin = arah > 0 ? 'left center' : 'right center'; }
            flip.innerHTML =
                '<div class="se-muka">' + (mukaDepan ? '<img src="' + mukaDepan.img + '">' : '') + '</div>' +
                '<div class="se-muka se-belakang">' + (mukaBelakang ? '<img src="' + mukaBelakang.img + '">' : '') + '</div>';
            flip.style.animation = (arah > 0 ? 'seSelakKanan' : 'seSelakKiri') + ' .62s cubic-bezier(.3,.6,.4,1) forwards';
            buku.appendChild(flip);
            setTimeout(() => { SE.kini = baharu; SE.flipSibuk = false; sePapar(); }, 630);
        }

        // ---------- SIMPAN ----------
        function seRenderMuka(m) {
            return new Promise(ok => {
                const skala = 2.4;
                const c = document.createElement('canvas');
                c.width = Math.round(m.w * skala); c.height = Math.round(m.h * skala);
                const x = c.getContext('2d');
                x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
                const im = new Image();
                im.onload = async () => {
                    x.drawImage(im, 0, 0, c.width, c.height);
                    x.lineCap = 'round'; x.lineJoin = 'round';
                    m.lukis.forEach(p => {
                        x.strokeStyle = p.warna; x.globalAlpha = p.alpha; x.lineWidth = p.saiz * skala;
                        x.beginPath();
                        p.titik.forEach((t, i) => { const px = t[0] * c.width, py = t[1] * c.height; i ? x.lineTo(px, py) : x.moveTo(px, py); });
                        x.stroke();
                    });
                    x.globalAlpha = 1;
                    for (const o of m.objek) await seRenderObjek(x, o, skala);
                    ok(c.toDataURL('image/jpeg', 0.95));
                };
                im.src = m.img;
            });
        }
        function seRenderObjek(x, o, skala) {
            return new Promise(ok => {
                const X = o.x * skala, Y = o.y * skala, W = o.w * skala, H = o.h * skala;
                if (o.jenis === 'gambar') {
                    const im = new Image();
                    im.onload = () => { x.drawImage(im, X, Y, W, H); ok(); };
                    im.onerror = () => ok();
                    im.src = o.src; return;
                }
                if (o.jenis === 'putih') { x.fillStyle = o.warna || '#fff'; x.fillRect(X, Y, W, H); return ok(); }
                if (o.jenis === 'nota' || o.jenis === 'sticky') {
                    const grad = x.createLinearGradient(X, Y, X + W, Y + H);
                    grad.addColorStop(0, '#FEF9C3'); grad.addColorStop(0.55, '#FDE047'); grad.addColorStop(1, '#FACC15');
                    x.fillStyle = grad; x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 18; x.shadowOffsetY = 8;
                    x.fillRect(X, Y, W, H); x.shadowBlur = 0; x.shadowOffsetY = 0;
                    if (o.jenis === 'sticky') {
                        x.beginPath(); x.arc(X + W / 2, Y, 9 * skala / 1.4, 0, 7);
                        x.fillStyle = '#DC2626'; x.fill();
                        x.fillStyle = '#92400E';
                        x.font = '900 ' + (9.5 * skala) + 'px "Plus Jakarta Sans", Arial, sans-serif';
                        x.textBaseline = 'bottom';
                        x.fillText(('📌 ' + (o.penulis || 'KETUA KUMPULAN')).toUpperCase(), X + 12 * skala / 1.4, Y + H - 5 * skala);
                    }
                }
                if (o.jenis === 'teks' || o.jenis === 'nota' || o.jenis === 'sticky') {
                    const pad = (o.jenis === 'nota' || o.jenis === 'sticky' ? 12 : (o.asal ? 0 : 2)) * skala / 1.2;
                    x.fillStyle = o.warna;
                    x.font = (o.tebal ? '800 ' : '500 ') + (o.fon * skala) + 'px "Plus Jakarta Sans", Arial, sans-serif';
                    x.textBaseline = 'top';
                    let yy = Y + pad;
                    const tulis = t => { x.fillText(t, X + pad, yy); yy += o.fon * skala * (o.asal ? 1.18 : 1.3); };
                    String(o.teks || '').split('\n').forEach(perenggan => {
                        const perkataan = perenggan.split(/\s+/).filter(Boolean);
                        let baris = '';
                        perkataan.forEach(p => {
                            const cuba = baris ? baris + ' ' + p : p;
                            if (x.measureText(cuba).width > W - pad * 2 && baris) { tulis(baris); baris = p; }
                            else baris = cuba;
                        });
                        if (baris) tulis(baris);
                    });
                    return ok();
                }
                if (o.jenis === 'cop') {
                    x.save();
                    x.translate(X + W / 2, Y + H / 2); x.rotate(-8 * Math.PI / 180);
                    x.strokeStyle = o.warna; x.lineWidth = 3 * skala;
                    x.fillStyle = 'rgba(255,255,255,.25)';
                    if (o.teks.length <= 2) { x.beginPath(); x.arc(0, 0, Math.min(W, H) / 2, 0, 7); x.fill(); x.stroke(); }
                    else { x.beginPath(); x.roundRect(-W / 2, -H / 2, W, H, 10 * skala); x.fill(); x.stroke(); }
                    x.fillStyle = o.warna;
                    x.font = '900 ' + (o.fon * skala) + 'px "Plus Jakarta Sans", Arial, sans-serif';
                    x.textAlign = 'center'; x.textBaseline = 'middle';
                    x.fillText(o.teks, 0, 2);
                    x.restore();
                    return ok();
                }
                if (o.jenis === 'bentuk') {
                    x.strokeStyle = o.warna; x.lineWidth = Math.max(1.5, o.saiz * skala); x.lineCap = 'round';
                    if (o.bentuk === 'kotak') { x.beginPath(); x.roundRect(X, Y, W, H, 6 * skala); x.stroke(); }
                    else if (o.bentuk === 'bulat') { x.beginPath(); x.ellipse(X + W / 2, Y + H / 2, W / 2, H / 2, 0, 0, 7); x.stroke(); }
                    else {
                        x.beginPath(); x.moveTo(X, Y + H); x.lineTo(X + W, Y); x.stroke();
                        if (o.bentuk === 'anakpanah') {
                            const sudut = Math.atan2(-H, W);
                            x.beginPath();
                            x.moveTo(X + W, Y);
                            x.lineTo(X + W - 18 * skala * Math.cos(sudut - 0.45), Y - 18 * skala * Math.sin(sudut - 0.45));
                            x.moveTo(X + W, Y);
                            x.lineTo(X + W - 18 * skala * Math.cos(sudut + 0.45), Y - 18 * skala * Math.sin(sudut + 0.45));
                            x.stroke();
                        }
                    }
                    return ok();
                }
                ok();
            });
        }
        async function seBinaPDF() {
            for (let i = 0; i < SE.muka.length; i++) {
                if (SE.muka[i].htmlMuka) {
                    const el = document.getElementById('loadText');
                    if (el) el.innerText = 'MENYEDIAKAN MUKA ' + (i + 1) + ' / ' + SE.muka.length + '...';
                    await seRenderMukaWord(i);
                }
            }
            await seMuatSkrip(SE_CDN.pdflib);
            const doc = await PDFLib.PDFDocument.create();
            for (const m of SE.muka) {
                const dataUrl = await seRenderMuka(m);
                const jpg = await doc.embedJpg(seB64KeBytes(dataUrl.split(',')[1]));
                const page = doc.addPage([m.w, m.h]);
                page.drawImage(jpg, { x: 0, y: 0, width: m.w, height: m.h });
            }
            return await doc.save();
        }
        async function seSimpan() {
            if (SE.fid === '__test__') { Swal.fire('Ujian', 'Mod ujian — tidak disimpan.', 'info'); return; }
            const btnSimpan = document.querySelector('.se-btn.utama');
            if (btnSimpan) { btnSimpan.disabled = true; btnSimpan.dataset.asal = btnSimpan.innerHTML;
                btnSimpan.innerHTML = '<span class="material-icons" style="font-size:17px">hourglass_top</span> MENYIMPAN...'; }
            showLoading(true, 'MENYIMPAN FAIL...');
            try {
                const bytes = await seBinaPDF();
                const namaPdf = SE.nama.replace(/\.[^.]+$/, '') + '.pdf';
                const ketua = (typeof user !== 'undefined' && user && user.activeRole === 'ADMIN_KUMPULAN');
                const namaPengedit = (typeof user !== 'undefined' && user && user.name)
                    ? user.name + (ketua ? ' (Ketua Kumpulan)' : '') : '';
                const notaKetuaSenarai = [];
                SE.muka.forEach((m, i) => (m.objek || []).forEach(o => {
                    if (o.jenis === 'sticky' && o.teks && o.teks.trim())
                        notaKetuaSenarai.push('(Muka ' + (i + 1) + ') ' + o.teks.trim());
                }));
                const res = await runAPI('updatePDF', { fileId: SE.fid, data: seBytesKeB64(bytes), newName: namaPdf,
                    editedBy: namaPengedit, stickyNotes: notaKetuaSenarai,
                    group: (typeof user !== 'undefined' && user) ? user.activeGroup : '',
                    week: ketua ? (document.getElementById('viewingWeek') || {}).innerText || ''
                                : (document.getElementById('lblTeacherWeek') || {}).innerText || '',
                    teacherName: SE.pemilik || namaPengedit, fileName: namaPdf });
                showLoading(false);
                if (res && res.status === 'success') {
                    SE.kotor = false; SE.nama = namaPdf;
                    document.getElementById('seNama').innerText = namaPdf;
                    Swal.fire('Berjaya', 'Fail berjaya disimpan sebagai PDF. Rekod bintang dan komen kekal.', 'success');
                    if (typeof user !== 'undefined' && user) {
                        if (user.activeRole === 'ADMIN_KUMPULAN') fetchAdminDashboard(document.getElementById('viewingWeek').innerText);
                        else fetchTeacherFiles(document.getElementById('lblTeacherWeek').innerText);
                    }
                } else Swal.fire('Ralat', res ? res.message : 'Gagal simpan', 'error');
            } catch (err) {
                showLoading(false);
                Swal.fire('Ralat Simpan', err.message, 'error');
            } finally {
                const b = document.querySelector('.se-btn.utama');
                if (b) { b.disabled = false; if (b.dataset.asal) b.innerHTML = b.dataset.asal; }
            }
        }
        async function seMuatTurun() {
            showLoading(true, 'MENYEDIAKAN PDF...');
            try {
                const bytes = await seBinaPDF();
                const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
                const a = document.createElement('a');
                a.href = url; a.download = SE.nama.replace(/\.[^.]+$/, '') + '.pdf';
                document.body.appendChild(a); a.click(); a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 4000);
                Swal.fire({ icon: 'success', title: 'Muat Turun Siap',
                    text: 'Fail PDF sedang dimuat turun ke peranti anda.',
                    showConfirmButton: false, timer: 2200 });
            } catch (err) { Swal.fire('Ralat', err.message, 'error'); }
            showLoading(false);
        }
        function seTutup(paksa) {
            const ed = document.getElementById('superEditor');
            if (!ed) return;
            const tutup = () => {
                ed.classList.remove('buka');
                if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
            };
            if (!paksa && SE.kotor && SE.mod === 'edit') {
                Swal.fire({ title: 'Suntingan belum disimpan', text: 'Tutup tanpa simpan?', icon: 'warning',
                    showCancelButton: true, confirmButtonText: 'TUTUP TANPA SIMPAN', cancelButtonText: 'KEMBALI EDIT',
                    confirmButtonColor: '#DC2626' }).then(r => { if (r.isConfirmed) tutup(); });
            } else tutup();
        }

        // --- NEW ADMIN WEEK MENU FUNCTIONS ---
        function showAdminWeekOptions(weekName) {
            // PREVENT DELETION FOR 'MAKLUMAT UTAMA'
            const isProtected = weekName === "MAKLUMAT UTAMA";
            
            Swal.fire({
                title: 'Pilihan Folder: ' + weekName,
                showDenyButton: !isProtected, // HIDE DELETE BUTTON IF PROTECTED
                showCancelButton: true,
                confirmButtonText: '<span class="material-icons">edit</span> RENAME',
                denyButtonText: '<span class="material-icons">delete</span> DELETE',
                cancelButtonText: 'BATAL',
                confirmButtonColor: '#4f46e5',
                denyButtonColor: '#d33'
            }).then((result) => {
                if (result.isConfirmed) {
                    renameWeekPrompt(weekName);
                } else if (result.isDenied && !isProtected) {
                    deleteWeekPrompt(weekName);
                }
            });
        }

        async function renameWeekPrompt(weekName) {
            const { value: newName } = await Swal.fire({
                title: 'Nombor Minggu Baharu',
                text: "Taip nombor sahaja, 1 hingga 44. Contoh taip 10, folder akan jadi MINGGU 10 automatik.",
                input: 'number',
                inputValue: (String(weekName).match(/\d+/) || [''])[0],
                showCancelButton: true,
                inputAttributes: { min: 1, max: 44, step: 1, inputmode: 'numeric' },
                inputValidator: (v) => namaMingguSah(v) ? null
                    : "Tidak diterima. Taip nombor minggu 1 hingga 44 sahaja."
            });
            if (newName && normalNamaMinggu(newName) !== normalNamaMinggu(weekName)) {
                showLoading(true, "RENAME FOLDER & DRIVE...");
                const res = await runAPI('renameWeek', { oldName: weekName, newName: normalNamaMinggu(newName), group: user.activeGroup });
                showLoading(false);
                if(res && res.status==='success') {
                     Swal.fire("Berjaya", res.message, "success");
                     doAction('getWeeksAdmin');
                } else {
                     Swal.fire("Gagal", res?res.message:'Ralat', "error");
                }
            }
        }

        async function deleteWeekPrompt(weekName) {
            const r = await Swal.fire({
                title: 'AMARAN PADAM FOLDER!',
                html: "Anda pasti mahu memadam folder <b>"+weekName+"</b> dari Google Drive?<br>Semua data berkaitan akan hilang dari sistem ini.",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#d33',
                confirmButtonText: 'YA, PADAM TERUS!'
            });
            if(r.isConfirmed) {
                showLoading(true, "MEMADAM FOLDER DRIVE...");
                const res = await runAPI('deleteWeek', { weekName: weekName, group: user.activeGroup });
                showLoading(false);
                if(res && res.status==='success') {
                     Swal.fire("Berjaya", res.message, "success");
                     doAction('getWeeksAdmin');
                } else {
                     Swal.fire("Gagal", res?res.message:'Ralat', "error");
                }
            }
        }

        // --- NEW TEACHER FILE FUNCTIONS ---
        async function deleteRPH(fileId, fileName) {
             const r = await Swal.fire({
                title: 'Padam Fail?',
                text: "Fail '"+fileName+"' akan dipadam dari Google Drive.",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#d33',
                confirmButtonText: 'Ya, Padam'
             });
             if(r.isConfirmed) {
                 showLoading(true, "MEMADAM FAIL...");
                 const wk = document.getElementById('lblTeacherWeek').innerText;
                 const res = await runAPI('deleteFile', { fileId: fileId, group: user.activeGroup, week: wk });
                 showLoading(false);
                 if(res && res.status==='success') {
                     Swal.fire("Berjaya", res.message, "success");
                     fetchTeacherFiles(wk);
                     doAction('getWeeksGuru');
                 } else {
                     Swal.fire("Gagal", res?res.message:'Ralat', "error");
                 }
             }
        }

        async function saveRefleksi(fileId, currentRef) {
             const { value: text } = await Swal.fire({
                 title: 'Refleksi Guru',
                 input: 'textarea',
                 inputLabel: 'Tulis refleksi anda untuk fail ini:',
                 inputValue: currentRef,
                 showCancelButton: true
             });
             if(text !== undefined && text !== null) {
                 showLoading(true, "MENYIMPAN REFLEKSI...");
                 const res = await runAPI('saveReflection', { fileId: fileId, reflection: text });
                 showLoading(false);
                 if(res && res.status==='success') {
                     Swal.fire("Berjaya", "Refleksi disimpan!", "success");
                     fetchTeacherFiles(document.getElementById('lblTeacherWeek').innerText);
                 } else {
                     Swal.fire("Gagal", res?res.message:'Ralat', "error");
                 }
             }
        }
