import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ChiSoQuanTri } from '@mira/api-client';
import { MiraApiError, store } from '../../lib/store';
import './Admin.css';

/**
 * Trang Quản trị: Mira có bao nhiêu người dùng thật, và họ có quay lại ghi không.
 *
 * Khuôn lấy từ `AdminPage.tsx` của PUKATO (3/12/2026, theo yêu cầu Founder "làm page
 * admin như pukato đi"): cùng cách dựng — chọn cửa sổ ngày, một hàng thẻ số, một bảng
 * từng ngày có thanh, và một đoạn chú thích ở cuối nói rõ con số đếm cái gì.
 *
 * KHÁC PUKATO Ở MỘT CHỖ, VÀ ĐÓ LÀ CHỦ Ý: không có bảng liệt kê người dùng.
 *
 * PUKATO có mục "Chủ tàu" liệt kê tên và email từng người. Mira thì không, và sẽ không
 * có, vì nguồn số của trang này là `services/chiSoQuanTri.ts` — nơi luật số một là chỉ
 * trả chỉ số tổng hợp. Dữ liệu Mira giữ là nhật ký đời người viết bằng lời của chính họ;
 * một trang quản trị liệt kê được từng người là một trang đọc được nhật ký đó. Cần biết
 * về một người cụ thể thì đó là việc của truy vấn chạy tay trên máy chủ, có chủ ý, không
 * phải của một trang bấm vào là thấy.
 *
 * KHÔNG CÓ LINK NÀO DẪN TỚI ĐÂY. Giống PUKATO: route có, nhưng không nằm trong TabBar và
 * không có nút nào ở màn Thiết lập. Gõ `/quan-tri` thì vào. Cửa chặn thật nằm ở máy chủ
 * (`ADMIN_USERS`), không nằm ở việc ẩn link — ẩn link chỉ để người dùng thường không
 * bao giờ phải thấy một trang không dành cho họ.
 */

const CUA_SO = [7, 14, 28, 56, 90] as const;

const TEN_TRU: Record<ChiSoQuanTri['nam_tru'][number]['tru'], string> = {
  thoi_gian: 'Thời gian',
  tien: 'Tiền',
  hu: 'Hũ (hạt)',
  thoi_quen: 'Thói quen',
  muc_tieu: 'Mục tiêu',
};

const n = (v: number): string => v.toLocaleString('vi-VN');

/** Phần trăm chỉ hiện khi có mẫu số. Chia cho 0 mà in "0%" là nói sai, không phải làm tròn. */
const pt = (so: number, mau: number): string => (mau === 0 ? '—' : `${Math.round((so / mau) * 100)}%`);

const gio = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('vi-VN');
};

export function AdminScreen() {
  const [ngay, setNgay] = useState(28);
  const [cs, setCs] = useState<ChiSoQuanTri | null>(null);
  const [loi, setLoi] = useState<'khong-quyen' | 'het-phien' | string | null>(null);
  const [dangTai, setDangTai] = useState(true);

  const tai = useCallback(() => {
    let song = true;
    setDangTai(true);
    store
      .adminChiSo(ngay)
      .then((data) => {
        if (!song) return;
        setCs(data);
        setLoi(null);
      })
      .catch((e: unknown) => {
        if (!song) return;
        // 403 và 401 là hai chuyện khác nhau: một là "không phải việc của bạn", một là
        // "đăng nhập lại". Gộp chúng lại thì người bị hết phiên đi tìm quyền không có.
        if (e instanceof MiraApiError && e.status === 403) setLoi('khong-quyen');
        else if (e instanceof MiraApiError && e.status === 401) setLoi('het-phien');
        else setLoi(e instanceof Error ? e.message : 'Không tải được số.');
      })
      .finally(() => {
        if (song) setDangTai(false);
      });
    return () => {
      song = false;
    };
  }, [ngay]);

  useEffect(tai, [tai]);

  if (loi === 'khong-quyen') {
    return (
      <Vo>
        <p className="adm-err">
          Trang này chỉ dành cho người quản trị. Tên đăng nhập hiện tại không có trong{' '}
          <code>ADMIN_USERS</code> của máy chủ. <Link to="/">Về Nhật ký</Link>
        </p>
      </Vo>
    );
  }

  if (loi === 'het-phien') {
    return (
      <Vo>
        <p className="adm-err">
          Phiên đã hết hạn. <Link to="/">Về Nhật ký</Link> rồi đăng nhập lại.
        </p>
      </Vo>
    );
  }

  const max = Math.max(1, ...(cs?.theo_ngay ?? []).map((d) => d.nguoi));

  return (
    <Vo>
      <div className="adm-bar">
        <span>{cs === null ? 'Đang tải…' : `Số tính lúc ${gio(cs.luc)}`}</span>
        <div className="adm-actions">
          <select
            value={ngay}
            aria-label="Cửa sổ đo"
            onChange={(e) => setNgay(Number(e.target.value))}
          >
            {CUA_SO.map((d) => (
              <option key={d} value={d}>
                {d} ngày
              </option>
            ))}
          </select>
          <button type="button" className="adm-btn" onClick={tai} disabled={dangTai}>
            {dangTai ? 'Đang tải…' : 'Tải lại'}
          </button>
        </div>
      </div>

      {typeof loi === 'string' && <p className="adm-err">{loi}</p>}

      {cs !== null && (
        <>
          {cs.du_lieu_mong && (
            <p className="adm-mong">
              Mới {n(cs.nguoi_dung_that)} người dùng thật. Phần trăm trên mẫu nhỏ hơn{' '}
              {cs.toi_thieu} người chưa nói lên điều gì — đọc số tuyệt đối, đừng rút kết luận
              về tỷ lệ.
            </p>
          )}

          <div className="adm-grid">
            <O nhan="Người dùng thật" so={n(cs.nguoi_dung_that)} phu="đã bỏ tài khoản mẫu" />
            <O
              nhan="Có ghi trong kỳ"
              so={n(cs.nhip_ghi.co_ghi)}
              phu={pt(cs.nhip_ghi.co_ghi, cs.nguoi_dung_that)}
            />
            <O
              nhan="Im lặng cả kỳ"
              so={n(cs.nhip_ghi.im_lang)}
              phu={pt(cs.nhip_ghi.im_lang, cs.nguoi_dung_that)}
            />
            <O
              nhan="Chỉ ghi đúng một ngày"
              so={n(cs.nhip_ghi.chi_ghi_mot_ngay)}
              phu={pt(cs.nhip_ghi.chi_ghi_mot_ngay, cs.nguoi_dung_that)}
            />
            <O
              nhan="Đạt mốc cách ngày"
              so={n(cs.nhip_ghi.dat_moc_cach_ngay)}
              phu={`≥${cs.moc_cach_ngay}/${cs.cua_so_ngay} ngày`}
            />
            <O
              nhan="Chưa ghi gì bao giờ"
              so={n(cs.chua_ghi_gi_bao_gio)}
              phu={`${pt(cs.chua_ghi_gi_bao_gio, cs.nguoi_dung_that)} — rơi ở màn đầu`}
            />
          </div>

          <h2>Từng ngày</h2>
          <div className="adm-scroll">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th>Người có ghi</th>
                  <th>Số mục</th>
                </tr>
              </thead>
              <tbody>
                {cs.theo_ngay.map((d) => (
                  <tr key={d.ngay}>
                    <td>{d.ngay}</td>
                    <td>
                      <span className="adm-cell-bar">
                        <i style={{ width: `${(d.nguoi / max) * 100}%` }} />
                        {n(d.nguoi)}
                      </span>
                    </td>
                    <td>{n(d.muc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Năm trụ — trụ nào có người dùng</h2>
          <div className="adm-scroll">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Trụ</th>
                  <th>Người</th>
                  <th>Mục</th>
                </tr>
              </thead>
              <tbody>
                {cs.nam_tru.map((r) => (
                  <tr key={r.tru}>
                    <td>{TEN_TRU[r.tru]}</td>
                    <td>{n(r.nguoi)}</td>
                    <td>{n(r.muc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Bộ đọc câu và đường vào</h2>
          <div className="adm-two">
            <div className="adm-kv-box">
              <Dong nhan="Tổng số câu đã gõ" gia_tri={n(cs.bo_doc_cau.tong)} />
              <Dong
                nhan="Luật đọc được"
                gia_tri={`${n(cs.bo_doc_cau.luat)} · ${pt(cs.bo_doc_cau.luat, cs.bo_doc_cau.tong)}`}
              />
              <Dong
                nhan="Phải nhờ AI"
                gia_tri={`${n(cs.bo_doc_cau.ai)} · ${pt(cs.bo_doc_cau.ai, cs.bo_doc_cau.tong)}`}
              />
              <Dong
                nhan="Mira chịu — người dùng thấy lỗi"
                gia_tri={`${n(cs.bo_doc_cau.chiu)} · ${pt(cs.bo_doc_cau.chiu, cs.bo_doc_cau.tong)}`}
              />
            </div>
            <div className="adm-kv-box">
              <Dong
                nhan="Vào bằng Google"
                gia_tri={`${n(cs.duong_vao.google)} · ${pt(cs.duong_vao.google, cs.nguoi_dung_that)}`}
              />
              <Dong
                nhan="Vào bằng tên riêng"
                gia_tri={`${n(cs.duong_vao.ten_rieng)} · ${pt(cs.duong_vao.ten_rieng, cs.nguoi_dung_that)}`}
              />
              <Dong
                nhan="Trung bình số ngày ghi"
                gia_tri={`${cs.nhip_ghi.trung_binh_ngay} ngày`}
              />
              <Dong nhan="Cửa sổ đo" gia_tri={`${cs.cua_so_ngay} ngày`} />
            </div>
          </div>

          <p className="adm-note">
            <strong>"Có ghi"</strong> là có ít nhất một mục giờ, một khoản tiền, một hạt trong
            hũ, hoặc một dấu thói quen trong ngày — đúng cách KPI <code>logged</code> của app
            tính cho từng người, chỉ gộp lại cho tất cả. <strong>"Mira chịu"</strong> là lần
            người dùng gõ một câu và Mira không hiểu; họ nhìn thấy điều đó, nên đây là chỉ số
            chất lượng quan trọng nhất của khung chat. <strong>"Phải nhờ AI"</strong> mỗi lượt
            là một lần gọi Anthropic, nên nó cũng là chỉ số tiền.
          </p>
          <p className="adm-note">
            Trang này chỉ hiện chỉ số tổng hợp: không tên, không email, không nội dung câu nào
            người dùng đã viết. Tài khoản mẫu (<code>danhthu</code>, <code>demo</code>,{' '}
            <code>thunghiem</code>) đã bị loại khỏi mọi con số. Cùng những con số này chạy được
            ở terminal bằng <code>npm run do-luong -w mira-be</code>.
          </p>
        </>
      )}
    </Vo>
  );
}

function Vo({ children }: { readonly children: ReactNode }) {
  return (
    <div className="adm">
      <h1>Mira · Quản trị</h1>
      {children}
    </div>
  );
}

function O({
  nhan,
  so,
  phu,
}: {
  readonly nhan: string;
  readonly so: string;
  readonly phu?: string;
}) {
  return (
    <div className="adm-tile">
      <div className="adm-tile-label">{nhan}</div>
      <div className="adm-tile-value">{so}</div>
      {phu !== undefined && <div className="adm-tile-sub">{phu}</div>}
    </div>
  );
}

function Dong({ nhan, gia_tri }: { readonly nhan: string; readonly gia_tri: string }) {
  return (
    <div className="adm-kv">
      <span>{nhan}</span>
      <span>{gia_tri}</span>
    </div>
  );
}
