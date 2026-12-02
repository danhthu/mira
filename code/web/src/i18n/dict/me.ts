/** Từ điển `me.*`. Ba ngôn ngữ phải có đúng cùng một bộ khoá (test i18n bắt). */
export const vi = {
  // MeScreen
  signOut: 'Thoát',
  jarLink: 'Hạt đường, hạt muối và câu hỏi lại sau 42 ngày nằm ở tab Hũ ›',
  kpiLink: 'Chỉ số quản trị bản thân và mục tiêu của bạn ›',
  language: 'Ngôn ngữ',
  currency: 'Đơn vị tiền',
  currencyNote: 'Đổi đơn vị chỉ đổi cách hiện. Số đã ghi giữ nguyên, không quy đổi.',
  privacy: 'Riêng tư',
  privacyBody:
    'Dữ liệu của bạn nằm trên máy chủ Mira, gắn với tài khoản này. Không tài khoản nào khác đọc được.',
  hourglassOff: 'Đồng hồ cát đang tắt. Mira không đếm ngược đời bạn trừ khi bạn tự bật.',
  // Đo lường (GA4) — chỉ hiện trong app Android, web không gửi gì
  analyticsTitle: 'Giúp Mira tốt hơn',
  analyticsBody:
    'Mira đếm xem màn nào được mở, bao nhiêu câu bộ đọc hiểu được, trụ nào có người dùng. Không gửi câu bạn gõ, không gửi tên mục, không gửi số tiền. Không ai đọc được nhật ký của bạn từ đây.',
  analyticsOnNow: 'Đang bật. Cảm ơn bạn — số này là thứ cho Mira biết nên sửa chỗ nào.',
  analyticsOffNow: 'Đang tắt. Mira không gửi gì về cách bạn dùng app.',
  analyticsRestart: 'Đổi xong thì có hiệu lực đầy đủ từ lần mở app sau.',
  // DeleteAccount
  deleteTitle: 'Xoá tài khoản',
  deleteFailed: 'Không xoá được. Thử lại sau.',
  deleteIntro:
    'Xoá hẳn tài khoản và mọi thứ bạn đã ghi: giờ, tiền, hạt, mục tiêu, thói quen, nhật ký chat. Không lấy lại được.',
  deleteOpen: 'Tôi muốn xoá tài khoản',
  deleteExportFirst:
    'Muốn giữ một bản thì xuất file ở thẻ phía trên trước. Sau khi xoá, Mira không còn gì để xuất.',
  deleteTypeBefore: 'Gõ',
  deleteTypeAfter: 'để xác nhận:',
  never: 'Thôi',
  deleting: 'Đang xoá…',
  deleteConfirm: 'Xoá hẳn tài khoản',
  // ImportExport
  counts:
    '{gio} mục giờ · {hat} hạt · {thang} tháng tiền · {mucTieu} mục tiêu · {thoiQuen} thói quen',
  notMiraFile:
    'File không phải dữ liệu Mira. Cần một object JSON có timeEntries, moments hoặc money.',
  notJson: 'File này không phải JSON, Mira không đọc được.',
  imported:
    'Đã nhập {gio} mục giờ, {hat} hạt, {thang} tháng tiền, {mucTieu} mục tiêu, {thoiQuen} thói quen và {lan} lần đánh dấu.',
  importFailed: 'Không nhập được.',
  downloaded: 'Đã tải về {what}.',
  exportFailed: 'Không xuất được.',
  dataInOut: 'Mang dữ liệu vào và ra',
  importFile: 'Nhập từ file',
  exportFile: 'Xuất ra file',
  importWarnBefore: 'Nhập sẽ',
  importWarnBold: 'thay toàn bộ',
  importWarnAfter: 'dữ liệu đang có của tài khoản này. Xuất ra file trước nếu còn cần.',
  confirmReplace: 'Xác nhận trước khi thay',
  replaceWarn: 'Toàn bộ dữ liệu đang có của tài khoản này sẽ bị thay. Không lấy lại được.',
  importing: 'Đang nhập…',
  replaceOpen: 'Thay và mở',
  // InstallCard
  installTitle: 'Cài Mira',
  installBody: 'Đặt Mira lên màn hình chính: mở một chạm, toàn màn hình, nhận được thông báo nhắc.',
  installButton: 'Cài lên màn hình chính',
  iosStep1: 'Mở mira.joybit.one bằng Safari.',
  iosStep2: 'Bấm nút Chia sẻ (ô vuông có mũi tên lên).',
  iosStep3: 'Chọn “Thêm vào MH chính”, rồi “Thêm”.',
  iosStep4: 'Mở Mira từ biểu tượng mới. Thông báo nhắc chỉ bật được khi mở theo cách này.',
  installManual:
    'Trình duyệt chưa đề nghị cài. Trên Chrome hoặc Edge, mở menu ⋮ rồi chọn “Cài đặt Mira” hoặc “Thêm vào màn hình chính”.',
  // PushCard
  pushUnsupported:
    'Trình duyệt này không nhận được thông báo đẩy. Lời nhắc vẫn hiện trong tab Hôm nay.',
  pushIosInstall:
    'Trên iPhone, cài Mira lên màn hình chính trước (thẻ Cài Mira bên dưới), rồi mở Mira từ biểu tượng đó để bật thông báo.',
  pushServerOff: 'Máy chủ chưa bật thông báo đẩy.',
  pushDenied:
    'Bạn đã chặn thông báo cho Mira. Mở cài đặt trang của trình duyệt, cho phép Thông báo, rồi quay lại đây.',
  pushOff: 'Đang tắt trên thiết bị này.',
  pushOn: 'Đang bật trên thiết bị này. Tới giờ nhắc mà hôm đó bạn chưa ghi gì, điện thoại sẽ rung.',
  pushToggleFailed: 'Không đổi được. Thử lại sau.',
  pushTestSent: 'Đã gửi thử tới {n} thiết bị. Không thấy gì thì kiểm chế độ Không làm phiền.',
  pushTestNone: 'Chưa gửi được tới thiết bị nào. Tắt rồi bật lại thông báo.',
  pushSendFailed: 'Không gửi được.',
  pushTitle: 'Thông báo đẩy',
  pushTurnOff: 'Tắt thông báo',
  pushTurnOn: 'Bật thông báo',
  pushChecking: 'Đang kiểm…',
  pushSendTest: 'Gửi thử một thông báo',
  pushServerNote:
    'Thông báo đi từ máy chủ Mira. Máy chủ tắt thì không có thông báo; lời nhắc trong tab Hôm nay vẫn còn khi bạn mở app.',
  // ReminderSettings
  reminderSaveFailed: 'Không lưu được lời nhắc.',
  remindersTitle: 'NHẮC GHI',
  remindersIntroBefore: 'Lời nhắc hiện',
  remindersIntroBold: 'trong tab Hôm nay',
  remindersIntroAfter:
    'khi bạn mở Mira, và thành thông báo trên điện thoại nếu bạn bật bên dưới. Ghi được một mục trong ngày thì hôm đó Mira thôi nhắc.',
  noReminders: 'Chưa có lời nhắc nào.',
  reminderOffTag: ' · đang tắt',
  turnOff: 'Tắt',
  turnOn: 'Bật',
  remove: 'Xoá',
  reminderTime: 'Giờ nhắc',
  reminderTextPlaceholder: 'Lời nhắc (không bắt buộc)',
  reminderText: 'Lời nhắc',
  pickADay: 'Chọn ít nhất một thứ.',
  addReminder: '+ Thêm lời nhắc',
  reminderCap: 'Tối đa {n} lời nhắc. Nhiều hơn thì nó thành tiếng ồn.',
} as const satisfies Record<string, string>;

export const en: Record<keyof typeof vi, string> = {
  signOut: 'Sign out',
  jarLink: 'Sugar grains, salt grains and the 42-day check-in live in the Jar tab ›',
  kpiLink: 'Your self-management metrics and goals ›',
  language: 'Language',
  currency: 'Currency',
  currencyNote: 'Changing currency only changes how amounts show. Nothing you logged is converted.',
  privacy: 'Privacy',
  privacyBody:
    'Your data lives on the Mira server, tied to this account. No other account can read it.',
  hourglassOff: "The hourglass is off. Mira won't count down your life unless you turn it on.",
  analyticsTitle: 'Help make Mira better',
  analyticsBody:
    "Mira counts which screens get opened, how many lines the reader understands, which parts get used. It never sends what you typed, never the names you gave things, never any amount. Nobody can read your journal from this.",
  analyticsOnNow: "On. Thank you — these counts are how Mira learns what to fix.",
  analyticsOffNow: "Off. Mira sends nothing about how you use the app.",
  analyticsRestart: 'Changes take full effect the next time you open the app.',
  deleteTitle: 'Delete account',
  deleteFailed: "Couldn't delete. Try again later.",
  deleteIntro:
    'Permanently delete your account and everything you logged: time, money, grains, goals, habits, chat history. This cannot be undone.',
  deleteOpen: 'I want to delete my account',
  deleteExportFirst:
    'Want to keep a copy? Export a file from the card above first. After deleting, there is nothing left to export.',
  deleteTypeBefore: 'Type',
  deleteTypeAfter: 'to confirm:',
  never: 'Never mind',
  deleting: 'Deleting…',
  deleteConfirm: 'Delete account for good',
  counts:
    'Time entries: {gio} · Grains: {hat} · Months of money: {thang} · Goals: {mucTieu} · Habits: {thoiQuen}',
  notMiraFile: "This isn't Mira data. It needs a JSON object with timeEntries, moments or money.",
  notJson: "This file isn't JSON. Mira can't read it.",
  imported:
    'Imported time entries: {gio}, grains: {hat}, months of money: {thang}, goals: {mucTieu}, habits: {thoiQuen}, check-offs: {lan}.',
  importFailed: "Couldn't import.",
  downloaded: 'Downloaded. {what}.',
  exportFailed: "Couldn't export.",
  dataInOut: 'Import and export',
  importFile: 'Import from file',
  exportFile: 'Export to file',
  importWarnBefore: 'Importing',
  importWarnBold: 'replaces all',
  importWarnAfter: 'data in this account. Export a file first if you still need it.',
  confirmReplace: 'Confirm before replacing',
  replaceWarn: 'All data in this account will be replaced. This cannot be undone.',
  importing: 'Importing…',
  replaceOpen: 'Replace and open',
  installTitle: 'Install Mira',
  installBody:
    'Put Mira on your home screen: one tap to open, full screen, and reminder notifications.',
  installButton: 'Add to home screen',
  iosStep1: 'Open mira.joybit.one in Safari.',
  iosStep2: 'Tap the Share button (the square with an up arrow).',
  iosStep3: 'Choose “Add to Home Screen”, then “Add”.',
  iosStep4: 'Open Mira from the new icon. Reminder notifications only work when opened this way.',
  installManual:
    'Your browser hasn’t offered to install yet. In Chrome or Edge, open the ⋮ menu and choose “Install Mira” or “Add to home screen”.',
  pushUnsupported:
    "This browser can't receive push notifications. Reminders still show in the Today tab.",
  pushIosInstall:
    'On iPhone, add Mira to your home screen first (Install Mira card below), then open Mira from that icon to turn on notifications.',
  pushServerOff: "The server hasn't turned on push notifications yet.",
  pushDenied:
    "You've blocked notifications for Mira. Open your browser's site settings, allow Notifications, then come back here.",
  pushOff: 'Off on this device.',
  pushOn:
    "On for this device. If you haven't logged anything by reminder time, your phone will buzz.",
  pushToggleFailed: "Couldn't change it. Try again later.",
  pushTestSent: 'Test sent to {n} device(s). If nothing shows up, check Do Not Disturb.',
  pushTestNone: "Couldn't reach any device. Turn notifications off and on again.",
  pushSendFailed: "Couldn't send.",
  pushTitle: 'Push notifications',
  pushTurnOff: 'Turn off notifications',
  pushTurnOn: 'Turn on notifications',
  pushChecking: 'Checking…',
  pushSendTest: 'Send a test notification',
  pushServerNote:
    'Notifications come from the Mira server. If the server is off, none arrive; reminders in the Today tab are still there when you open the app.',
  reminderSaveFailed: "Couldn't save the reminder.",
  remindersTitle: 'REMINDERS',
  remindersIntroBefore: 'Reminders show',
  remindersIntroBold: 'in the Today tab',
  remindersIntroAfter:
    "when you open Mira, and as phone notifications if you turn them on below. Once you've logged something that day, Mira stops reminding.",
  noReminders: 'No reminders yet.',
  reminderOffTag: ' · off',
  turnOff: 'Turn off',
  turnOn: 'Turn on',
  remove: 'Delete',
  reminderTime: 'Reminder time',
  reminderTextPlaceholder: 'Reminder text (optional)',
  reminderText: 'Reminder text',
  pickADay: 'Pick at least one day.',
  addReminder: '+ Add reminder',
  reminderCap: 'Up to {n} reminders. Any more and they turn into noise.',
};

export const id: Record<keyof typeof vi, string> = {
  signOut: 'Keluar',
  jarLink: 'Butir gula, butir garam, dan pertanyaan ulang setelah 42 hari ada di tab Toples ›',
  kpiLink: 'Indikator diri dan tujuan Anda ›',
  language: 'Bahasa',
  currency: 'Mata uang',
  currencyNote:
    'Mengganti mata uang hanya mengubah tampilan. Angka yang sudah dicatat tidak dikonversi.',
  privacy: 'Privasi',
  privacyBody:
    'Data Anda tersimpan di server Mira, terikat pada akun ini. Akun lain tidak bisa membacanya.',
  hourglassOff:
    'Jam pasir sedang mati. Mira tidak menghitung mundur hidup Anda kecuali Anda sendiri menyalakannya.',
  analyticsTitle: 'Bantu Mira jadi lebih baik',
  analyticsBody:
    'Mira menghitung layar mana yang dibuka, berapa kalimat yang terbaca, bagian mana yang dipakai. Tidak pernah mengirim kalimat yang Anda ketik, tidak nama yang Anda beri, tidak nominal apa pun. Tidak ada yang bisa membaca catatan Anda dari sini.',
  analyticsOnNow: 'Aktif. Terima kasih — angka inilah yang memberi tahu Mira apa yang perlu diperbaiki.',
  analyticsOffNow: 'Mati. Mira tidak mengirim apa pun tentang cara Anda memakai aplikasi.',
  analyticsRestart: 'Perubahan berlaku penuh saat Anda membuka aplikasi berikutnya.',
  deleteTitle: 'Hapus akun',
  deleteFailed: 'Gagal menghapus. Coba lagi nanti.',
  deleteIntro:
    'Hapus permanen akun dan semua yang Anda catat: waktu, uang, butir, tujuan, kebiasaan, riwayat chat. Tidak bisa dikembalikan.',
  deleteOpen: 'Saya ingin menghapus akun',
  deleteExportFirst:
    'Ingin menyimpan salinan? Ekspor file di kartu atas dulu. Setelah dihapus, tidak ada lagi yang bisa diekspor.',
  deleteTypeBefore: 'Ketik',
  deleteTypeAfter: 'untuk konfirmasi:',
  never: 'Batal',
  deleting: 'Menghapus…',
  deleteConfirm: 'Hapus akun permanen',
  counts:
    '{gio} catatan waktu · {hat} butir · {thang} bulan keuangan · {mucTieu} tujuan · {thoiQuen} kebiasaan',
  notMiraFile:
    'File ini bukan data Mira. Perlu objek JSON berisi timeEntries, moments, atau money.',
  notJson: 'File ini bukan JSON, Mira tidak bisa membacanya.',
  imported:
    'Berhasil diimpor: {gio} catatan waktu, {hat} butir, {thang} bulan keuangan, {mucTieu} tujuan, {thoiQuen} kebiasaan, dan {lan} tanda centang.',
  importFailed: 'Gagal mengimpor.',
  downloaded: 'Sudah diunduh: {what}.',
  exportFailed: 'Gagal mengekspor.',
  dataInOut: 'Impor dan ekspor data',
  importFile: 'Impor dari file',
  exportFile: 'Ekspor ke file',
  importWarnBefore: 'Impor akan',
  importWarnBold: 'mengganti semua',
  importWarnAfter: 'data di akun ini. Ekspor ke file dulu jika masih perlu.',
  confirmReplace: 'Konfirmasi sebelum mengganti',
  replaceWarn: 'Semua data di akun ini akan diganti. Tidak bisa dikembalikan.',
  importing: 'Mengimpor…',
  replaceOpen: 'Ganti dan buka',
  installTitle: 'Pasang Mira',
  installBody:
    'Taruh Mira di layar utama: buka sekali ketuk, layar penuh, dan bisa menerima notifikasi pengingat.',
  installButton: 'Pasang di layar utama',
  iosStep1: 'Buka mira.joybit.one di Safari.',
  iosStep2: 'Ketuk tombol Bagikan (kotak dengan panah ke atas).',
  iosStep3: 'Pilih “Tambah ke Layar Utama”, lalu “Tambah”.',
  iosStep4:
    'Buka Mira dari ikon baru. Notifikasi pengingat hanya bisa aktif jika dibuka dengan cara ini.',
  installManual:
    'Browser belum menawarkan pemasangan. Di Chrome atau Edge, buka menu ⋮ lalu pilih “Instal Mira” atau “Tambahkan ke layar utama”.',
  pushUnsupported:
    'Browser ini tidak bisa menerima notifikasi push. Pengingat tetap muncul di tab Hari ini.',
  pushIosInstall:
    'Di iPhone, pasang Mira di layar utama dulu (kartu Pasang Mira di bawah), lalu buka Mira dari ikon itu untuk menyalakan notifikasi.',
  pushServerOff: 'Server belum menyalakan notifikasi push.',
  pushDenied:
    'Anda memblokir notifikasi untuk Mira. Buka pengaturan situs di browser, izinkan Notifikasi, lalu kembali ke sini.',
  pushOff: 'Mati di perangkat ini.',
  pushOn:
    'Aktif di perangkat ini. Jika sampai jam pengingat Anda belum mencatat apa pun hari itu, ponsel akan bergetar.',
  pushToggleFailed: 'Gagal mengubah. Coba lagi nanti.',
  pushTestSent: 'Tes terkirim ke {n} perangkat. Jika tidak muncul, periksa mode Jangan Ganggu.',
  pushTestNone: 'Belum terkirim ke perangkat mana pun. Matikan lalu nyalakan lagi notifikasi.',
  pushSendFailed: 'Gagal mengirim.',
  pushTitle: 'Notifikasi push',
  pushTurnOff: 'Matikan notifikasi',
  pushTurnOn: 'Nyalakan notifikasi',
  pushChecking: 'Memeriksa…',
  pushSendTest: 'Kirim notifikasi tes',
  pushServerNote:
    'Notifikasi dikirim dari server Mira. Jika server mati, tidak ada notifikasi; pengingat di tab Hari ini tetap ada saat Anda membuka aplikasi.',
  reminderSaveFailed: 'Gagal menyimpan pengingat.',
  remindersTitle: 'PENGINGAT',
  remindersIntroBefore: 'Pengingat muncul',
  remindersIntroBold: 'di tab Hari ini',
  remindersIntroAfter:
    'saat Anda membuka Mira, dan jadi notifikasi di ponsel jika Anda nyalakan di bawah. Begitu ada satu catatan hari itu, Mira berhenti mengingatkan.',
  noReminders: 'Belum ada pengingat.',
  reminderOffTag: ' · mati',
  turnOff: 'Matikan',
  turnOn: 'Nyalakan',
  remove: 'Hapus',
  reminderTime: 'Jam pengingat',
  reminderTextPlaceholder: 'Teks pengingat (opsional)',
  reminderText: 'Teks pengingat',
  pickADay: 'Pilih minimal satu hari.',
  addReminder: '+ Tambah pengingat',
  reminderCap: 'Maksimal {n} pengingat. Lebih dari itu jadi kebisingan.',
};
