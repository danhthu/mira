/**
 * Chữ máy chủ nói với người dùng, bằng ba tiếng: Việt, Anh, Indonesia (29/11/2026).
 *
 * Bản `vi` là bản gốc và GIỮ NGUYÊN chữ đã có: bài kiểm cũ so đúng từng chữ, và người dùng
 * tiếng Việt không được thấy gì đổi khác.
 *
 * Lỗi nghiệp vụ mang KHOÁ chứ không mang câu (xem `DomainError`): câu được dựng lúc trả về,
 * theo ngôn ngữ của request. Nhờ thế service không phải biết request nói tiếng gì.
 *
 * Chèn biến: `tr('en', 'err.habitCap', { n: 3, max: 3 })` với chữ "…{n}…{max}…".
 */

export type Lang = 'vi' | 'en' | 'id';
export const LANGS: readonly Lang[] = ['vi', 'en', 'id'];
export const DEFAULT_LANG: Lang = 'vi';

export type MsgVars = Readonly<Record<string, string | number>>;

const vi = {
  // ── tầng HTTP
  'err.missingParam': 'Thiếu tham số {name}',
  'err.bodyNotObject': 'Body phải là một object JSON',
  'err.badRequest': 'Yêu cầu không hợp lệ',
  'err.internal': 'Lỗi máy chủ',
  'err.tooManyLogin': 'Sai quá nhiều lần. Thử lại sau {con} phút.',
  'err.tooFast': 'Gõ hơi nhanh rồi. Nghỉ {con} phút nữa nhé.',

  // ── đọc tham số chung
  'err.oneOf': '{field} phải là một trong: {list}',
  'err.oneOfPeriod': '{field} phải là một trong: {list}.',
  'err.positiveMinutes': '{field} phải là số phút nguyên dương',
  'err.vndOrNull': '{field} phải là số VND nguyên hoặc null',
  'err.mustBeString': '{field} phải là chuỗi',
  'err.mustBeStringPeriod': '{field} phải là chuỗi.',
  'err.badDate': '{field} phải có dạng YYYY-MM-DD',
  'err.badMonth': 'month phải có dạng YYYY-MM',
  'err.intRange': '{field} phải là số nguyên từ 0 đến {max}, hoặc null để bỏ.',

  // ── tài khoản
  'err.accountGone': 'Tài khoản không còn tồn tại',
  'err.badLogin': 'Sai tên đăng nhập hoặc mật khẩu.',
  'err.needLogin': 'Cần đăng nhập.',
  'err.notAdmin': 'Trang này chỉ dành cho người quản trị.',
  'err.badToken': 'Token không hợp lệ.',
  'err.sessionExpired': 'Phiên đã hết hạn, đăng nhập lại.',
  'err.confirmUsername': 'Gõ đúng tên đăng nhập để xác nhận xoá.',
  'err.googleOff': 'Máy chủ chưa cấu hình GOOGLE_CLIENT_ID nên chưa nhận đăng nhập Google.',
  'err.missingIdToken': 'Thiếu idToken.',
  'err.googleBadToken': 'Token Google không hợp lệ.',
  'err.googleUnverified': 'Tài khoản Google chưa xác minh email.',
  'err.googleNoSub': 'Token Google thiếu định danh người dùng.',
  'err.importNotObject': 'Bộ dữ liệu phải là một object JSON.',

  // ── khung chat
  'err.noSentence': 'Chưa có câu nào để đọc.',
  'err.sentenceTooLong': 'Câu dài quá 500 ký tự.',

  // ── giờ
  'err.noTimeEntry': 'Không có mục giờ với id này',

  // ── hạt
  'err.badTag': 'tag phải là joy, moment, challenge hoặc sadness',
  'err.badKind': 'kind phải là candy, salt hoặc seed',
  'err.tagMismatch': 'tag "{tag}" không hợp với hạt {kind}',
  'err.grainLocked': 'Không sửa được hạt này. Hạt muối đã trả lời câu hỏi lại thì khoá.',
  'err.noGrain': 'Không có hạt nào như vậy.',
  'err.badAnswer': 'answer phải là same, lighter hoặc gone',
  'err.noSalt': 'Không có hạt muối với id này',
  'err.alreadyAsked': 'Hạt muối này đã được hỏi rồi. Mira không hỏi lần hai.',

  // ── tiền
  'err.flowCellsDirect': '{cells} là ô tổng từ các khoản, không ghi thẳng được. Dùng POST /money-entries.',
  'err.flowCellOnly':
    'cell phải là một trong: {list}. Dư nợ và tài sản ròng là ô mức, khai thẳng một con số chứ không có khoản lẻ.',
  'err.budgetCellOnly': 'Chỉ danh mục chi tiêu và lãng phí mới đặt được ngân sách.',
  'err.budgetValue': 'Ngân sách phải là số VND nguyên dương, hoặc null để bỏ.',
  'err.amountPositive': 'Số tiền phải là số nguyên dương.',
  'err.amountHuge': 'Số tiền lớn bất thường. Kiểm lại số chữ số.',
  'err.noteLong': 'Ghi chú dài quá 120 ký tự.',
  'err.noMoneyEntry': 'Không có khoản tiền nào với id này.',

  // ── danh mục
  'err.nameTaken': 'Ô này đã có danh mục tên như vậy rồi.',
  'err.categoryNeedsName': 'Danh mục phải có tên.',
  'err.categoryNameLong': 'Tên danh mục dài quá 60 ký tự.',
  'err.categoryCap': 'Ô này đã có {n} danh mục, tối đa {max}. Cất bớt một cái trước.',
  'err.noCategory': 'Không có danh mục nào như vậy.',
  'err.noCategoryOrArchived': 'Không có danh mục nào như vậy, hoặc nó đã cất rồi.',

  // ── mục tiêu, thói quen
  'err.badTier': 'tier phải là long, quarter hoặc rhythm',
  'err.goalIdType': 'goalId phải là chuỗi hoặc null',
  'err.goalNeedsName': 'Mục tiêu phải có tên',
  'err.goalCapLong': 'Tầng dài hạn đang có {n} mục tiêu, tối đa {max}. Bỏ bớt một cái trước.',
  'err.goalCapQuarter': 'Tầng quý đang có {n} mục tiêu, tối đa {max}. Bỏ bớt một cái trước.',
  'err.goalCapRhythm': 'Tầng nhịp tuần đang có {n} mục tiêu, tối đa {max}. Bỏ bớt một cái trước.',
  'err.noActiveGoal': 'Không có mục tiêu đang chạy với id này',
  'err.noGoal': 'Không có mục tiêu với id này',
  'err.handoverSelf': 'Không thể chuyển giờ cho chính mục tiêu đang bỏ',
  'err.handoverEnded': 'Mục tiêu nhận lại số giờ này không còn chạy',
  'err.noActiveHabit': 'Không có thói quen đang chạy với id này',
  'err.habitNeedsName': 'Thói quen phải có tên',
  'err.habitPerWeek': 'Số lần mỗi tuần phải là số nguyên từ 1 đến 7',
  'err.habitCap': 'Đang có {n} thói quen, tối đa {max}. Bỏ bớt một cái trước.',

  // ── nếp
  'err.routineNeedsName': 'Nếp phải có tên.',
  'err.routineNameLong': 'Tên nếp dài quá 120 ký tự.',
  'err.routineMinutes': 'Số phút phải là số nguyên dương.',
  'err.routineTooLong': 'Một nếp không dài hơn một ngày.',
  'err.routineDays': 'days phải là chuỗi các số 1–7, ví dụ "1234567" cho mỗi ngày.',
  'err.routineCap': 'Đang có {n} nếp, tối đa {max}. Dừng bớt một cái trước.',
  'err.noRoutineOrEnded': 'Không có nếp nào như vậy, hoặc nó đã dừng rồi.',
  'err.noRoutine': 'Không có nếp nào như vậy.',

  // ── nhắc, đẩy
  'err.badClock': 'Giờ phải có dạng HH:MM, ví dụ 21:00.',
  'err.badDays': 'Thứ phải là các số 1–7, ví dụ "12345".',
  'err.reminderLong': 'Lời nhắc dài quá 120 ký tự.',
  'err.reminderCap': 'Đã có {n} lời nhắc, tối đa {max}. Xoá bớt một cái trước.',
  'err.noReminder': 'Không có lời nhắc nào như vậy.',
  'err.pushOff': 'Máy chủ chưa bật thông báo đẩy',
  'err.missingEndpoint': 'Thiếu endpoint',
  'err.endpointHttps': 'endpoint phải là URL https',
  'err.missingKeys': 'Thiếu keys.p256dh hoặc keys.auth',
  'err.badTimeZone': 'timeZone phải là múi giờ IANA, ví dụ Asia/Ho_Chi_Minh',
  'push.test': 'Thông báo thử. Tới giờ nhắc, Mira sẽ gửi như thế này.',
  'push.defaultReminder': 'Hôm nay chưa ghi gì. Một câu thôi cũng được.',

  // ── tầng đọc câu
  'parse.manualName': 'Ghi tay',
} as const;

export type MsgKey = keyof typeof vi;
type Dict = Readonly<Record<MsgKey, string>>;

const en: Dict = {
  'err.missingParam': 'Missing parameter {name}',
  'err.bodyNotObject': 'Body must be a JSON object',
  'err.badRequest': 'Invalid request',
  'err.internal': 'Server error',
  'err.tooManyLogin': 'Too many failed attempts. Try again in {con} minutes.',
  'err.tooFast': "You're typing a bit fast. Take a {con}-minute break.",

  'err.oneOf': '{field} must be one of: {list}',
  'err.oneOfPeriod': '{field} must be one of: {list}.',
  'err.positiveMinutes': '{field} must be a positive whole number of minutes',
  'err.vndOrNull': '{field} must be a whole amount or null',
  'err.mustBeString': '{field} must be a string',
  'err.mustBeStringPeriod': '{field} must be a string.',
  'err.badDate': '{field} must look like YYYY-MM-DD',
  'err.badMonth': 'month must look like YYYY-MM',
  'err.intRange': '{field} must be a whole number from 0 to {max}, or null to clear it.',

  'err.accountGone': 'This account no longer exists',
  'err.badLogin': 'Wrong username or password.',
  'err.needLogin': 'Please sign in.',
  'err.notAdmin': 'This page is for administrators only.',
  'err.badToken': 'Invalid token.',
  'err.sessionExpired': 'Your session has expired. Please sign in again.',
  'err.confirmUsername': 'Type your username exactly to confirm deletion.',
  'err.googleOff': 'The server has no GOOGLE_CLIENT_ID yet, so Google sign-in is not available.',
  'err.missingIdToken': 'Missing idToken.',
  'err.googleBadToken': 'Invalid Google token.',
  'err.googleUnverified': 'This Google account has not verified its email.',
  'err.googleNoSub': 'The Google token has no user id.',
  'err.importNotObject': 'The data set must be a JSON object.',

  'err.noSentence': 'There is nothing to read yet.',
  'err.sentenceTooLong': 'That sentence is longer than 500 characters.',

  'err.noTimeEntry': 'No time entry with this id',

  'err.badTag': 'tag must be joy, moment, challenge or sadness',
  'err.badKind': 'kind must be candy, salt or seed',
  'err.tagMismatch': 'tag "{tag}" does not fit a {kind} grain',
  'err.grainLocked': 'This grain can’t be edited. A salt grain is locked once its check-in is answered.',
  'err.noGrain': 'No such grain.',
  'err.badAnswer': 'answer must be same, lighter or gone',
  'err.noSalt': 'No salt grain with this id',
  'err.alreadyAsked': 'This salt grain was already asked about. Mira never asks twice.',

  'err.flowCellsDirect': '{cells} are totals of individual entries and can’t be set directly. Use POST /money-entries.',
  'err.flowCellOnly':
    'cell must be one of: {list}. Debt balance and net worth are level cells: state one number, no individual entries.',
  'err.budgetCellOnly': 'Only spending and waste categories can have a budget.',
  'err.budgetValue': 'Budget must be a positive whole amount, or null to clear it.',
  'err.amountPositive': 'Amount must be a positive whole number.',
  'err.amountHuge': 'That amount is unusually large. Check the number of digits.',
  'err.noteLong': 'Note is longer than 120 characters.',
  'err.noMoneyEntry': 'No money entry with this id.',

  'err.nameTaken': 'This cell already has a category with that name.',
  'err.categoryNeedsName': 'A category needs a name.',
  'err.categoryNameLong': 'Category name is longer than 60 characters.',
  'err.categoryCap': 'This cell already has {n} categories, the maximum is {max}. Archive one first.',
  'err.noCategory': 'No such category.',
  'err.noCategoryOrArchived': 'No such category, or it is already archived.',

  'err.badTier': 'tier must be long, quarter or rhythm',
  'err.goalIdType': 'goalId must be a string or null',
  'err.goalNeedsName': 'A goal needs a name',
  'err.goalCapLong': 'The long-term tier already has {n} goals, the maximum is {max}. Drop one first.',
  'err.goalCapQuarter': 'The quarter tier already has {n} goals, the maximum is {max}. Drop one first.',
  'err.goalCapRhythm': 'The weekly-rhythm tier already has {n} goals, the maximum is {max}. Drop one first.',
  'err.noActiveGoal': 'No running goal with this id',
  'err.noGoal': 'No goal with this id',
  'err.handoverSelf': 'You can’t hand the hours over to the goal you are dropping',
  'err.handoverEnded': 'The goal receiving these hours is no longer running',
  'err.noActiveHabit': 'No running habit with this id',
  'err.habitNeedsName': 'A habit needs a name',
  'err.habitPerWeek': 'Times per week must be a whole number from 1 to 7',
  'err.habitCap': 'You already have {n} habits, the maximum is {max}. Drop one first.',

  'err.routineNeedsName': 'A routine needs a name.',
  'err.routineNameLong': 'Routine name is longer than 120 characters.',
  'err.routineMinutes': 'Minutes must be a positive whole number.',
  'err.routineTooLong': 'A routine can’t be longer than a day.',
  'err.routineDays': 'days must be a string of digits 1–7, e.g. "1234567" for every day.',
  'err.routineCap': 'You already have {n} routines, the maximum is {max}. Stop one first.',
  'err.noRoutineOrEnded': 'No such routine, or it has already stopped.',
  'err.noRoutine': 'No such routine.',

  'err.badClock': 'Time must look like HH:MM, e.g. 21:00.',
  'err.badDays': 'Days must be digits 1–7, e.g. "12345".',
  'err.reminderLong': 'Reminder is longer than 120 characters.',
  'err.reminderCap': 'You already have {n} reminders, the maximum is {max}. Delete one first.',
  'err.noReminder': 'No such reminder.',
  'err.pushOff': 'Push notifications are not enabled on the server',
  'err.missingEndpoint': 'Missing endpoint',
  'err.endpointHttps': 'endpoint must be an https URL',
  'err.missingKeys': 'Missing keys.p256dh or keys.auth',
  'err.badTimeZone': 'timeZone must be an IANA time zone, e.g. Asia/Jakarta',
  'push.test': 'Test notification. When a reminder is due, Mira will send one like this.',
  'push.defaultReminder': 'Nothing logged today yet. One sentence is enough.',

  'parse.manualName': 'Manual entry',
};

const id: Dict = {
  'err.missingParam': 'Parameter {name} belum ada',
  'err.bodyNotObject': 'Body harus berupa objek JSON',
  'err.badRequest': 'Permintaan tidak valid',
  'err.internal': 'Kesalahan server',
  'err.tooManyLogin': 'Terlalu banyak percobaan gagal. Coba lagi dalam {con} menit.',
  'err.tooFast': 'Kamu mengetik agak cepat. Istirahat {con} menit dulu ya.',

  'err.oneOf': '{field} harus salah satu dari: {list}',
  'err.oneOfPeriod': '{field} harus salah satu dari: {list}.',
  'err.positiveMinutes': '{field} harus berupa jumlah menit bulat positif',
  'err.vndOrNull': '{field} harus berupa jumlah bulat atau null',
  'err.mustBeString': '{field} harus berupa teks',
  'err.mustBeStringPeriod': '{field} harus berupa teks.',
  'err.badDate': '{field} harus berformat YYYY-MM-DD',
  'err.badMonth': 'month harus berformat YYYY-MM',
  'err.intRange': '{field} harus bilangan bulat dari 0 sampai {max}, atau null untuk menghapus.',

  'err.accountGone': 'Akun ini sudah tidak ada',
  'err.badLogin': 'Nama pengguna atau kata sandi salah.',
  'err.needLogin': 'Silakan masuk dulu.',
  'err.notAdmin': 'Halaman ini hanya untuk administrator.',
  'err.badToken': 'Token tidak valid.',
  'err.sessionExpired': 'Sesi sudah berakhir, silakan masuk lagi.',
  'err.confirmUsername': 'Ketik nama pengguna dengan tepat untuk konfirmasi penghapusan.',
  'err.googleOff': 'Server belum mengatur GOOGLE_CLIENT_ID, jadi belum bisa masuk dengan Google.',
  'err.missingIdToken': 'idToken belum ada.',
  'err.googleBadToken': 'Token Google tidak valid.',
  'err.googleUnverified': 'Akun Google ini belum memverifikasi email.',
  'err.googleNoSub': 'Token Google tidak memuat identitas pengguna.',
  'err.importNotObject': 'Data harus berupa objek JSON.',

  'err.noSentence': 'Belum ada kalimat untuk dibaca.',
  'err.sentenceTooLong': 'Kalimat lebih dari 500 karakter.',

  'err.noTimeEntry': 'Tidak ada catatan waktu dengan id ini',

  'err.badTag': 'tag harus joy, moment, challenge atau sadness',
  'err.badKind': 'kind harus candy, salt atau seed',
  'err.tagMismatch': 'tag "{tag}" tidak cocok untuk butir {kind}',
  'err.grainLocked': 'Butir ini tidak bisa diubah. Butir garam terkunci setelah pertanyaan ulangnya dijawab.',
  'err.noGrain': 'Butir itu tidak ada.',
  'err.badAnswer': 'answer harus same, lighter atau gone',
  'err.noSalt': 'Tidak ada butir garam dengan id ini',
  'err.alreadyAsked': 'Butir garam ini sudah pernah ditanyakan. Mira tidak bertanya dua kali.',

  'err.flowCellsDirect': '{cells} adalah total dari catatan-catatan, tidak bisa diisi langsung. Pakai POST /money-entries.',
  'err.flowCellOnly':
    'cell harus salah satu dari: {list}. Sisa utang dan kekayaan bersih adalah nilai saat ini: isi satu angka, bukan catatan satu per satu.',
  'err.budgetCellOnly': 'Hanya kategori pengeluaran dan pemborosan yang bisa diberi anggaran.',
  'err.budgetValue': 'Anggaran harus jumlah bulat positif, atau null untuk menghapus.',
  'err.amountPositive': 'Jumlah uang harus bilangan bulat positif.',
  'err.amountHuge': 'Jumlahnya besar sekali. Periksa lagi jumlah digitnya.',
  'err.noteLong': 'Catatan lebih dari 120 karakter.',
  'err.noMoneyEntry': 'Tidak ada catatan uang dengan id ini.',

  'err.nameTaken': 'Kolom ini sudah punya kategori dengan nama itu.',
  'err.categoryNeedsName': 'Kategori harus punya nama.',
  'err.categoryNameLong': 'Nama kategori lebih dari 60 karakter.',
  'err.categoryCap': 'Kolom ini sudah punya {n} kategori, maksimal {max}. Arsipkan satu dulu.',
  'err.noCategory': 'Kategori itu tidak ada.',
  'err.noCategoryOrArchived': 'Kategori itu tidak ada, atau sudah diarsipkan.',

  'err.badTier': 'tier harus long, quarter atau rhythm',
  'err.goalIdType': 'goalId harus berupa teks atau null',
  'err.goalNeedsName': 'Tujuan harus punya nama',
  'err.goalCapLong': 'Tingkat jangka panjang sudah punya {n} tujuan, maksimal {max}. Lepaskan satu dulu.',
  'err.goalCapQuarter': 'Tingkat kuartal sudah punya {n} tujuan, maksimal {max}. Lepaskan satu dulu.',
  'err.goalCapRhythm': 'Tingkat ritme mingguan sudah punya {n} tujuan, maksimal {max}. Lepaskan satu dulu.',
  'err.noActiveGoal': 'Tidak ada tujuan aktif dengan id ini',
  'err.noGoal': 'Tidak ada tujuan dengan id ini',
  'err.handoverSelf': 'Jam tidak bisa dipindahkan ke tujuan yang sedang dilepas',
  'err.handoverEnded': 'Tujuan penerima jam ini sudah tidak aktif',
  'err.noActiveHabit': 'Tidak ada kebiasaan aktif dengan id ini',
  'err.habitNeedsName': 'Kebiasaan harus punya nama',
  'err.habitPerWeek': 'Jumlah kali per minggu harus bilangan bulat dari 1 sampai 7',
  'err.habitCap': 'Sudah ada {n} kebiasaan, maksimal {max}. Lepaskan satu dulu.',

  'err.routineNeedsName': 'Rutinitas harus punya nama.',
  'err.routineNameLong': 'Nama rutinitas lebih dari 120 karakter.',
  'err.routineMinutes': 'Menit harus bilangan bulat positif.',
  'err.routineTooLong': 'Satu rutinitas tidak bisa lebih dari sehari.',
  'err.routineDays': 'days harus deretan angka 1–7, misalnya "1234567" untuk setiap hari.',
  'err.routineCap': 'Sudah ada {n} rutinitas, maksimal {max}. Hentikan satu dulu.',
  'err.noRoutineOrEnded': 'Rutinitas itu tidak ada, atau sudah dihentikan.',
  'err.noRoutine': 'Rutinitas itu tidak ada.',

  'err.badClock': 'Jam harus berformat HH:MM, misalnya 21:00.',
  'err.badDays': 'Hari harus angka 1–7, misalnya "12345".',
  'err.reminderLong': 'Pengingat lebih dari 120 karakter.',
  'err.reminderCap': 'Sudah ada {n} pengingat, maksimal {max}. Hapus satu dulu.',
  'err.noReminder': 'Pengingat itu tidak ada.',
  'err.pushOff': 'Server belum mengaktifkan notifikasi push',
  'err.missingEndpoint': 'endpoint belum ada',
  'err.endpointHttps': 'endpoint harus URL https',
  'err.missingKeys': 'keys.p256dh atau keys.auth belum ada',
  'err.badTimeZone': 'timeZone harus zona waktu IANA, misalnya Asia/Jakarta',
  'push.test': 'Notifikasi percobaan. Saat pengingat tiba, Mira akan mengirim seperti ini.',
  'push.defaultReminder': 'Hari ini belum ada catatan. Satu kalimat saja sudah cukup.',

  'parse.manualName': 'Catatan manual',
};

const DICTS: Readonly<Record<Lang, Dict>> = { vi, en, id };

export const isLang = (v: unknown): v is Lang => v === 'vi' || v === 'en' || v === 'id';
export const isMsgKey = (v: unknown): v is MsgKey => typeof v === 'string' && v in vi;

/** Dựng câu. Thiếu biến thì để nguyên `{tên}` cho dễ thấy, không ném lỗi. */
export function tr(lang: Lang, key: MsgKey, vars?: MsgVars): string {
  const mau = DICTS[lang][key] ?? vi[key];
  if (vars === undefined) return mau;
  return mau.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
}

/**
 * Ngôn ngữ ghi rõ trong header `accept-language`, hoặc null nếu header không nói rõ.
 *
 * Web gửi đúng một mã (`vi`, `en`, `id`). Trình duyệt tự gửi dạng "en-US,en;q=0.9" thì lấy
 * thẻ ĐẦU TIÊN, cắt phần vùng. Thẻ đầu không phải ba tiếng này thì null — không đoán tiếp
 * xuống các thẻ sau, vì đoán sai là đổi cả ngôn ngữ của thông báo đẩy.
 */
export function explicitLang(header: string | undefined): Lang | null {
  if (header === undefined) return null;
  const dau = header.split(',')[0]?.split(';')[0]?.trim().toLowerCase() ?? '';
  const chinh = dau.split('-')[0] ?? '';
  // "in" là mã cũ của tiếng Indonesia, vài máy Android vẫn gửi.
  if (chinh === 'in') return 'id';
  return isLang(chinh) ? chinh : null;
}

/** Ngôn ngữ của một request. Không nói rõ thì tiếng Việt. */
export const langFromHeader = (header: string | undefined): Lang => explicitLang(header) ?? DEFAULT_LANG;
