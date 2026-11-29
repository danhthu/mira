/** Từ điển `app.*`. Ba ngôn ngữ phải có đúng cùng một bộ khoá (test i18n bắt). */
export const vi = {
  openingSession: 'Đang mở phiên…',
} as const satisfies Record<string, string>;

export const en: Record<keyof typeof vi, string> = {
  openingSession: 'Signing you in…',
};

export const id: Record<keyof typeof vi, string> = {
  openingSession: 'Membuka sesi…',
};
