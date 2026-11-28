import { Link, useNavigate } from 'react-router-dom';

/**
 * Thanh điều hướng trong tab Hành trình (28/11/2026, theo ý Founder).
 *
 * Tab cuối đổi nhãn từ "Tôi" thành "Hành trình" và gom những màn nhìn lại đã có: Hũ và
 * Chỉ số. Nguyên tắc là KẾ THỪA: không màn nào bị bỏ hay viết lại, chỉ thêm đường đi
 * giữa chúng. Màn Chỉ số trước đây chỉ vào được qua hai dòng chữ nhỏ.
 *
 * Nút ⋯ bên phải vào Thiết lập, như cũ.
 */
const MUC = [
  { to: '/hu', ten: 'Hũ' },
  { to: '/chi-so', ten: 'Chỉ số' },
] as const;

export function JourneyNav({ here }: { readonly here: (typeof MUC)[number]['to'] }) {
  const navigate = useNavigate();
  return (
    <div className="ht-nav">
      <div className="seg" role="tablist" aria-label="Hành trình">
        {MUC.map((m) => (
          <button
            key={m.to}
            type="button"
            role="tab"
            aria-selected={m.to === here}
            onClick={() => {
              if (m.to !== here) navigate(m.to);
            }}
          >
            {m.ten}
          </button>
        ))}
      </div>
      <Link to="/toi" className="nut-them" aria-label="Thiết lập">
        <span aria-hidden="true">⋯</span>
      </Link>
    </div>
  );
}
