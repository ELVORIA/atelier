import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { buildLegalPolicies } from '../data/seedData';
import { fetchConsentLogs, submitPrivacyRequest } from '../services/firestoreService';
import type { ConsentLogRecord, PolicyKey, StoreLegalConfig } from '../types/store';
import { formatDateTime } from '../utils/format';
import { buildHash } from '../utils/router';

interface PoliciesViewProps {
  legalConfig: StoreLegalConfig;
  initialPolicy: PolicyKey;
  onSelectPolicy?: (policy: PolicyKey) => void;
  user: User | null;
  onSignIn: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const POLICY_ORDER: PolicyKey[] = [
  'privacy',
  'terms',
  'payment_shipping',
  'return_refund',
  'complaints',
  'promotions',
];

export function PoliciesView({
  legalConfig,
  initialPolicy,
  onSelectPolicy,
  user,
  onSignIn,
  onNotify,
}: PoliciesViewProps) {
  const [selectedKey, setSelectedKey] = useState<PolicyKey>(initialPolicy);
  const [consentLogs, setConsentLogs] = useState<ConsentLogRecord[]>([]);
  const [requestType, setRequestType] = useState<'withdraw_consent' | 'delete_data_request'>(
    'withdraw_consent'
  );
  const [requestNote, setRequestNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedKey(initialPolicy);
  }, [initialPolicy]);

  useEffect(() => {
    if (!user) {
      setConsentLogs([]);
      return;
    }
    fetchConsentLogs(false, user.uid)
      .then(setConsentLogs)
      .catch(() => {});
  }, [user]);

  const policies = buildLegalPolicies(legalConfig);
  const currentDoc = policies[selectedKey];

  const handleSubmitPrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      await submitPrivacyRequest({
        userUid: user.uid,
        userEmail: user.email || '',
        actionType: requestType,
        note: requestNote,
      });
      setRequestNote('');
      onNotify('Đã ghi nhận yêu cầu quyền dữ liệu cá nhân. Hệ thống sẽ phản hồi trong 72 giờ.');
      const updated = await fetchConsentLogs(false, user.uid);
      setConsentLogs(updated);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể gửi yêu cầu quyền riêng tư.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="pb-8 border-b border-zinc-200 mb-10">
        <p className="text-xs text-zinc-500 mb-2">
          Công khai pháp lý TMĐT & Bảo vệ dữ liệu cá nhân
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-zinc-950">
          Chính sách, Điều khoản & Quyền Dữ liệu Cá nhân
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Navigation */}
        <aside className="lg:col-span-4 space-y-6">
          <nav aria-label="Danh mục chính sách" className="border border-zinc-200 divide-y divide-zinc-200">
            {POLICY_ORDER.map((key) => {
              const doc = policies[key];
              const active = selectedKey === key;
              return (
                <a
                  key={key}
                  href={buildHash({ route: 'policies', policy: key })}
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedKey(key);
                    onSelectPolicy?.(key);
                  }}
                  className={`block w-full text-left px-4 py-3.5 text-sm transition-colors ${
                    active
                      ? 'bg-zinc-950 text-white font-medium'
                      : 'bg-white text-zinc-700 hover:bg-[#FAFAFA] hover:text-zinc-950'
                  }`}
                >
                  {doc.title}
                </a>
              );
            })}
          </nav>

          {/* Business Owner & online.gov.vn Transparency Box */}
          <div className="border border-zinc-200 bg-[#FAFAFA] p-5 text-xs text-zinc-600 space-y-2 leading-relaxed">
            <h2 className="text-sm font-semibold text-zinc-950 font-sans">
              Thông tin chủ sở hữu website
            </h2>
            <p className="font-medium text-zinc-900">{legalConfig.legalEntityName}</p>
            <p>
              MST / ĐKKD: <span className="font-mono text-zinc-900">{legalConfig.taxCode}</span>
            </p>
            <p>
              Cấp ngày {legalConfig.licenseIssuedDate} tại {legalConfig.licenseIssuedBy}
            </p>
            <p>Địa chỉ: {legalConfig.address}</p>
            <p>
              Hotline: <span className="font-mono text-zinc-900">{legalConfig.hotline}</span> ·
              Email: {legalConfig.supportEmail}
            </p>
            <div className="pt-2 border-t border-zinc-200">
              <p className="font-medium text-zinc-950">
                Thông báo Website TMĐT bán hàng (online.gov.vn):
              </p>
              <p className="mt-0.5">
                Trạng thái:{' '}
                <strong className="text-zinc-900">
                  {legalConfig.moitStatus === 'notified'
                    ? 'Đã thông báo Bộ Công Thương'
                    : 'Đang hoàn tất hồ sơ xác nhận'}
                </strong>
              </p>
              {legalConfig.moitRegistrationCode && (
                <p className="font-mono text-[11px] mt-0.5">{legalConfig.moitRegistrationCode}</p>
              )}
            </div>
          </div>
        </aside>

        {/* Right Policy Document Content + Data Subject Rights Tool */}
        <div className="lg:col-span-8 space-y-10">
          <article className="border border-zinc-200 bg-white p-6 sm:p-10">
            <p className="text-xs text-zinc-500 mb-2">
              {currentDoc.legalBasis} · Cập nhật: {currentDoc.updatedDate}
            </p>
            <h2 className="font-serif text-3xl font-medium text-zinc-950 pb-5 border-b border-zinc-200 mb-6">
              {currentDoc.title}
            </h2>

            <div className="space-y-6">
              {currentDoc.sections.map((section) => (
                <div key={section.heading}>
                  <h3 className="text-sm font-semibold text-zinc-950 mb-2">{section.heading}</h3>
                  <div className="space-y-2.5 text-sm text-zinc-700 leading-relaxed">
                    {section.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* Personal Data Rights Management Panel (Item #4 & #5) */}
          <div className="border border-zinc-200 bg-[#FAFAFA] p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-1">
                Quản lý Dữ liệu Cá nhân & Rút lại Sự đồng ý
              </h2>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Thực hiện quyền của chủ thể dữ liệu theo Điều 9 Luật Bảo vệ dữ liệu cá nhân
                91/2025/QH15. Website không chạy mã theo dõi quảng cáo Google Analytics / Google
                Ads.
              </p>
            </div>

            {!user ? (
              <div className="flex items-center justify-between gap-4 flex-wrap bg-white border border-zinc-200 p-4">
                <p className="text-xs text-zinc-700">
                  Đăng nhập để xem lịch sử đồng ý xử lý dữ liệu của bạn hoặc gửi yêu cầu rút lại
                  đồng ý / xóa dữ liệu.
                </p>
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="px-4 py-2 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 whitespace-nowrap"
                >
                  Đăng nhập Google
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <form onSubmit={(e) => void handleSubmitPrivacy(e)} className="bg-white border border-zinc-200 p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 p-3 border border-zinc-200 cursor-pointer text-xs">
                      <input
                        type="radio"
                        name="privacyAction"
                        checked={requestType === 'withdraw_consent'}
                        onChange={() => setRequestType('withdraw_consent')}
                        className="accent-zinc-950"
                      />
                      <span>Rút lại sự đồng ý xử lý dữ liệu</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 border border-zinc-200 cursor-pointer text-xs">
                      <input
                        type="radio"
                        name="privacyAction"
                        checked={requestType === 'delete_data_request'}
                        onChange={() => setRequestType('delete_data_request')}
                        className="accent-zinc-950"
                      />
                      <span>Yêu cầu xóa dữ liệu cá nhân</span>
                    </label>
                  </div>

                  <input
                    type="text"
                    maxLength={300}
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="Ghi chú phạm vi yêu cầu (tùy chọn)..."
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-zinc-950"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {submitting ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu quyền riêng tư'}
                  </button>
                </form>

                {consentLogs.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-950 mb-2.5">
                      Lịch sử xác nhận đồng ý & yêu cầu dữ liệu của bạn
                    </h3>
                    <div className="border border-zinc-200 bg-white divide-y divide-zinc-100 text-xs">
                      {consentLogs.map((log) => (
                        <div key={log.id} className="p-3.5 flex items-start justify-between gap-4">
                          <div>
                            <p className="font-medium text-zinc-950">{log.scope}</p>
                            <p className="text-zinc-500 mt-0.5">
                              {formatDateTime(log.createdAtMs)} · Phiên bản {log.policyVersion}
                              {log.orderCode ? ` · Đơn ${log.orderCode}` : ''}
                            </p>
                          </div>
                          <span className="font-mono text-[11px] text-zinc-700 shrink-0">
                            {log.status === 'recorded'
                              ? 'Đã ghi nhận'
                              : log.status === 'processed'
                                ? 'Đã xử lý'
                                : 'Đang chờ duyệt'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
