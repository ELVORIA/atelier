import { ExternalLink, ShieldCheck } from 'lucide-react';
import type { PolicyKey, StoreLegalConfig } from '../types/store';
import { buildHash } from '../utils/router';

interface FooterProps {
  legalConfig: StoreLegalConfig;
  onOpenPolicy: (policy: PolicyKey) => void;
  onNavigateOrders: () => void;
}

export function Footer({ legalConfig, onOpenPolicy, onNavigateOrders }: FooterProps) {
  const safeMoitUrl = /^https?:\/\//i.test(legalConfig.moitVerificationUrl)
    ? legalConfig.moitVerificationUrl
    : 'http://online.gov.vn';

  return (
    <footer className="border-t border-zinc-200 bg-white text-zinc-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-zinc-200">
          {/* Column 1: Business Owner Legal Disclosure (Compliance Item #2) */}
          <div className="md:col-span-5 space-y-2.5 text-xs leading-relaxed">
            <p className="font-serif text-xl font-semibold text-zinc-950 tracking-wide">
              {legalConfig.brandName}
            </p>
            <p className="font-medium text-zinc-900">{legalConfig.legalEntityName}</p>
            <p>
              Mã số thuế / Giấy CNĐKDN:{' '}
              <span className="font-mono text-zinc-900">{legalConfig.taxCode}</span> · Cấp ngày{' '}
              {legalConfig.licenseIssuedDate} tại {legalConfig.licenseIssuedBy}.
            </p>
            <p>Trụ sở: {legalConfig.address}</p>
            <p>
              Điện thoại:{' '}
              <span className="font-mono text-zinc-900">{legalConfig.hotline}</span> · Email:{' '}
              <span className="text-zinc-900">{legalConfig.supportEmail}</span>
            </p>
            <p className="text-[11px] text-zinc-500 pt-1">
              Mọi giá niêm yết trên website đều đã bao gồm thuế giá trị gia tăng (VAT 8%).
            </p>
          </div>

          {/* Column 2: Mandatory Legal Policies (Compliance Items #2, #4, #6, #7) */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold text-zinc-950 mb-3">
              Chính sách & Quyền lợi người tiêu dùng
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href={buildHash({ route: 'policies', policy: 'privacy' })}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenPolicy('privacy');
                  }}
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Chính sách Bảo mật & Bảo vệ Dữ liệu Cá nhân
                </a>
              </li>
              <li>
                <a
                  href={buildHash({ route: 'policies', policy: 'terms' })}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenPolicy('terms');
                  }}
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Điều kiện Giao dịch chung & Quyền Người tiêu dùng
                </a>
              </li>
              <li>
                <a
                  href={buildHash({ route: 'policies', policy: 'payment_shipping' })}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenPolicy('payment_shipping');
                  }}
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Chính sách Thanh toán & Giao nhận
                </a>
              </li>
              <li>
                <a
                  href={buildHash({ route: 'policies', policy: 'return_refund' })}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenPolicy('return_refund');
                  }}
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Chính sách Đổi trả & Hoàn tiền (Điều 25 Luật BVQLNTD)
                </a>
              </li>
              <li>
                <a
                  href={buildHash({ route: 'policies', policy: 'complaints' })}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenPolicy('complaints');
                  }}
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Chính sách Tiếp nhận & Giải quyết Khiếu nại
                </a>
              </li>
              <li>
                <a
                  href={buildHash({ route: 'policies', policy: 'promotions' })}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenPolicy('promotions');
                  }}
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Thể lệ Chương trình Khuyến mại
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: online.gov.vn Notice & Privacy Control (Compliance Item #1 & #4) */}
          <div className="md:col-span-3 space-y-4">
            <div className="border border-zinc-200 bg-[#FAFAFA] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-950">
                <ShieldCheck className="w-4 h-4 text-zinc-900 shrink-0" aria-hidden="true" />
                <span>
                  {legalConfig.moitStatus === 'notified'
                    ? 'Đã thông báo Bộ Công Thương'
                    : 'Hồ sơ thông báo online.gov.vn'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 leading-relaxed">
                {legalConfig.moitStatus === 'notified'
                  ? `Website thương mại điện tử bán hàng đã xác nhận trên cổng thông tin online.gov.vn (Mã: ${legalConfig.moitRegistrationCode}).`
                  : `${legalConfig.moitRegistrationCode || 'Chủ cửa hàng cập nhật mã xác nhận từ online.gov.vn trong mục Quản trị.'}`}
              </p>
              <a
                href={safeMoitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-950 underline underline-offset-2"
              >
                <span>Tra cứu tại online.gov.vn</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>

            <div className="flex flex-col gap-1.5 text-xs">
              <a
                href={buildHash({ route: 'policies', policy: 'privacy' })}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenPolicy('privacy');
                }}
                className="text-left text-zinc-700 hover:text-zinc-950 underline underline-offset-4"
              >
                Quản lý dữ liệu cá nhân & Rút lại đồng ý
              </a>
              <a
                href={buildHash({ route: 'orders' })}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateOrders();
                }}
                className="text-left text-zinc-700 hover:text-zinc-950 underline underline-offset-4"
              >
                Tra cứu đơn hàng & Gửi khiếu nại
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <p>© 2026 {legalConfig.legalEntityName}. Bảo lưu mọi quyền.</p>
          <p>Thanh toán hỗ trợ: VietQR · Visa / Mastercard · PayPal · Ví MoMo</p>
        </div>
      </div>
    </footer>
  );
}
