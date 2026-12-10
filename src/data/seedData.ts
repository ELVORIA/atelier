import type { PolicyKey, Product, StoreLegalConfig } from '../types/store';

export const POLICY_VERSION = '2026.12-VN';

export const DEFAULT_LEGAL_CONFIG: StoreLegalConfig = {
  brandName: 'SỢI ATELIER',
  legalEntityName: 'Công ty TNHH Thời Trang Ứng Dụng Sợi Atelier',
  taxCode: '0318924510',
  businessLicenseNumber: '0318924510',
  licenseIssuedDate: '14/03/2025',
  licenseIssuedBy: 'Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh',
  address: 'Số 48 Nguyễn Thị Minh Khai, Phường Đa Kao, Quận 1, TP. Hồ Chí Minh',
  hotline: '028 3829 4510',
  supportEmail: 'hotro@soiatelier.vn',
  moitStatus: 'pending_verification',
  moitRegistrationCode: 'Đang chờ cấp mã xác nhận trên online.gov.vn',
  moitVerificationUrl: 'http://online.gov.vn',
  bankBin: '970436',
  bankShortName: 'Vietcombank',
  bankAccountNumber: '102899001122',
  bankAccountName: 'CONG TY TNHH THOI TRANG UNG DUNG SOI ATELIER',
};

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'soi-trench-01',
    sku: 'SOI-AW26-001',
    name: 'Áo Khoác Măng Tô Len Dạ Hai Hàng Khuy',
    category: 'ao-khoac',
    categoryLabel: 'Áo khoác',
    shortDescription:
      'Phom dáng kiến trúc vai dựng mềm, đai thắt lưng đồng bộ và lớp lót lụa viscose thoáng nhẹ cho khí hậu chuyển mùa.',
    material: '80% Len cừu nguyên chất (Virgin Wool), 20% Polyamide tái chế; lót 100% Viscose',
    careInstructions: 'Giặt khô chuyên dụng. Ủi hơi nước nhiệt độ thấp dưới 110°C. Treo bằng móc bản rộng.',
    priceVnd: 3490000,
    originalPriceVnd: 3990000,
    vatIncluded: true,
    vatRate: 0.08,
    promoStartDate: '01/12/2026',
    promoEndDate: '31/12/2026',
    promoTerms:
      'Ưu đãi ra mắt Bộ sưu tập Thu – Đông 2026, áp dụng giảm trực tiếp 500.000đ trên đơn giá đã gồm VAT 8% cho khách đặt trực tuyến từ 01/12/2026 đến 23:59 ngày 31/12/2026 hoặc khi hết tồn kho đợt 1 (30 sản phẩm). Không quy đổi thành tiền mặt.',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Xám Than', 'Đen Mực'],
    stock: 18,
    imageUrl: './src/assets/images/hero_wool_trench_1796911232188.jpg',
    featured: true,
    active: true,
  },
  {
    id: 'soi-shirt-02',
    sku: 'SOI-AW26-002',
    name: 'Áo Sơ Mi Linen Lụa Phom Suông Cổ Đứng',
    category: 'so-mi-len',
    categoryLabel: 'Sơ mi & Len',
    shortDescription:
      'Chất vải dệt thoi từ sợi lanh hữu cơ pha lụa tự nhiên, ít nhăn, đường may cuốn sườn phẳng và nút vỏ trai tự nhiên.',
    material: '70% Linen hữu cơ, 30% Lụa tơ tằm tự nhiên (155 gsm)',
    careInstructions: 'Giặt tay nước lạnh cùng xà phòng trung tính. Phơi trong bóng râm, tránh vắt xoắn mạnh.',
    priceVnd: 1290000,
    originalPriceVnd: 0,
    vatIncluded: true,
    vatRate: 0.08,
    promoStartDate: '',
    promoEndDate: '',
    promoTerms: '',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Trắng Ngà', 'Xám Đá'],
    stock: 32,
    imageUrl: './src/assets/images/product_linen_shirt_1796911232291.jpg',
    featured: true,
    active: true,
  },
  {
    id: 'soi-knit-03',
    sku: 'SOI-AW26-003',
    name: 'Áo Len Merino Cổ Lọ Dệt Gân Nổi',
    category: 'so-mi-len',
    categoryLabel: 'Sơ mi & Len',
    shortDescription:
      'Kỹ thuật dệt gân dọc liền mạch tạo độ co giãn tự nhiên, giữ ấm ổn định và mềm mịn khi tiếp xúc trực tiếp với da.',
    material: '100% Len Merino siêu mảnh (19.5 micron, đạt chuẩn chứng nhận nguồn gốc sợi)',
    careInstructions: 'Giặt tay nước mát dưới 30°C bằng nước giặt chuyên cho len. Phơi phẳng trên bề mặt lưới.',
    priceVnd: 1650000,
    originalPriceVnd: 1890000,
    vatIncluded: true,
    vatRate: 0.08,
    promoStartDate: '05/12/2026',
    promoEndDate: '25/12/2026',
    promoTerms:
      'Chương trình ưu đãi mùa lễ hội 2026, áp dụng giảm trực tiếp 240.000đ trên giá niêm yết đã gồm VAT 8% từ 05/12/2026 đến 23:59 ngày 25/12/2026. Áp dụng đồng thời chính sách miễn phí giao hàng cho đơn từ 2.000.000đ.',
    sizes: ['S', 'M', 'L'],
    colors: ['Ghi Đá Nhạt', 'Xám Khói'],
    stock: 24,
    imageUrl: './src/assets/images/product_merino_knit_1796911230680.jpg',
    featured: true,
    active: true,
  },
  {
    id: 'soi-trouser-04',
    sku: 'SOI-AW26-004',
    name: 'Quần Âu Ống Rộng Xếp Ly Đôi Lưng Cao',
    category: 'quan-au',
    categoryLabel: 'Quần âu',
    shortDescription:
      'Hai đường ly trước sâu giữ nếp thẳng dọc thân ống, cạp lưng cân chỉnh tôn tỷ lệ cơ thể và túi chéo ẩn tinh gọn.',
    material: '62% Len pha, 34% Polyester tái chế, 4% Elastane co giãn nhẹ',
    careInstructions: 'Giặt máy chế độ nhẹ trong túi giặt hoặc giặt khô. Ủi mặt trái theo nếp ly sẵn.',
    priceVnd: 1490000,
    originalPriceVnd: 0,
    vatIncluded: true,
    vatRate: 0.08,
    promoStartDate: '',
    promoEndDate: '',
    promoTerms: '',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Xám Chì', 'Đen Tuyền'],
    stock: 29,
    imageUrl: './src/assets/images/product_pleated_trouser_1796911232850.jpg',
    featured: true,
    active: true,
  },
  {
    id: 'soi-dress-05',
    sku: 'SOI-AW26-005',
    name: 'Đầm Midi Lụa Cupro Cổ Vuông Tay Dài',
    category: 'dam-vay',
    categoryLabel: 'Đầm & Váy',
    shortDescription:
      'Thiết kế cổ vuông tối giản, đường cắt dọc thân trước tạo độ rũ mềm mại và khóa kéo giọt nước chìm sau lưng.',
    material: '65% Cupro thực vật mờ bề mặt, 35% Viscose cao cấp',
    careInstructions: 'Giặt tay riêng bằng nước lạnh. Không dùng chất tẩy clo. Ủi hơi nước mặt trái.',
    priceVnd: 2190000,
    originalPriceVnd: 0,
    vatIncluded: true,
    vatRate: 0.08,
    promoStartDate: '',
    promoEndDate: '',
    promoTerms: '',
    sizes: ['S', 'M', 'L'],
    colors: ['Đen Mực'],
    stock: 15,
    imageUrl: './src/assets/images/product_silk_dress_1796911231627.jpg',
    featured: true,
    active: true,
  },
  {
    id: 'soi-blazer-06',
    sku: 'SOI-AW26-006',
    name: 'Áo Blazer Len Nguyên Chất Một Khuy Ve Nhọn',
    category: 'ao-khoac',
    categoryLabel: 'Áo khoác',
    shortDescription:
      'Kết cấu dựng nửa canvas giúp phom ngực và vai giữ dáng tự nhiên sau nhiều giờ mặc, hai túi nắp và xẻ tà sau.',
    material: '100% Len nguyên chất (Super 110s); lót toàn thân 100% Bemberg Cupro',
    careInstructions: 'Giặt khô. Chải bụi nhẹ bằng bàn chải lông mềm sau khi sử dụng.',
    priceVnd: 2890000,
    originalPriceVnd: 0,
    vatIncluded: true,
    vatRate: 0.08,
    promoStartDate: '',
    promoEndDate: '',
    promoTerms: '',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Nâu Đá Lạnh', 'Xám Than'],
    stock: 14,
    imageUrl: './src/assets/images/product_structured_blazer_1796911233042.jpg',
    featured: true,
    active: true,
  },
];

export interface PolicyDocument {
  key: PolicyKey;
  title: string;
  legalBasis: string;
  updatedDate: string;
  sections: { heading: string; paragraphs: string[] }[];
}

export function buildLegalPolicies(config: StoreLegalConfig): Record<PolicyKey, PolicyDocument> {
  return {
    privacy: {
      key: 'privacy',
      title: 'Chính sách Bảo mật & Bảo vệ Dữ liệu Cá nhân',
      legalBasis: 'Tuân thủ Nghị định 330/2026/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15',
      updatedDate: '08/12/2026',
      sections: [
        {
          heading: '1. Bên kiểm soát và xử lý dữ liệu cá nhân',
          paragraphs: [
            `Đơn vị chịu trách nhiệm: ${config.legalEntityName} (Mã số thuế / Số ĐKKD: ${config.taxCode}, cấp ngày ${config.licenseIssuedDate} tại ${config.licenseIssuedBy}).`,
            `Trụ sở: ${config.address}. Điện thoại: ${config.hotline}. Email tiếp nhận yêu cầu quyền riêng tư: ${config.supportEmail}.`,
          ],
        },
        {
          heading: '2. Loại dữ liệu cá nhân thu thập & Mục đích xử lý',
          paragraphs: [
            'Chúng tôi chỉ thu thập các dữ liệu tối thiểu cần thiết khi khách hàng chủ động đăng nhập hoặc đặt mua hàng: Họ và tên, địa chỉ Email Google (khi đăng nhập), Số điện thoại liên hệ, Địa chỉ giao nhận hàng hóa và lịch sử giao dịch đơn hàng.',
            'Mục đích xử lý: Xác nhận và thực hiện hợp đồng mua bán, giao nhận hàng hóa, xuất hóa đơn/biên nhận thuế GTGT (VAT), xử lý đổi trả/hoàn tiền và giải quyết khiếu nại. Website KHÔNG tự động cài đặt mã theo dõi quảng cáo Google Analytics / Google Ads trái phép khi chưa có sự đồng ý minh thị của khách hàng.',
          ],
        },
        {
          heading: '3. Nguyên tắc đồng ý & Chuyển dữ liệu cá nhân xuyên biên giới',
          paragraphs: [
            'Mọi sự đồng ý xử lý dữ liệu đều được tách biệt rõ ràng (không đánh dấu sẵn) và lưu vết thời điểm xác nhận cùng phiên bản chính sách.',
            'Lưu ý chuyển dữ liệu xuyên biên giới: Khi khách hàng chọn phương thức thanh toán quốc tế (Thẻ Visa/Mastercard hoặc PayPal), hoặc sử dụng hạ tầng xác thực/lưu trữ đám mây có máy chủ đặt ngoài lãnh thổ Việt Nam, dữ liệu tối thiểu phục vụ xác thực và xử lý giao dịch có thể được chuyển ra nước ngoài. Trước khi thực hiện thanh toán qua cổng quốc tế, hệ thống hiển thị thông báo riêng và yêu cầu sự đồng ý minh thị của khách hàng. Doanh nghiệp thực hiện lập và nộp Hồ sơ đánh giá tác động chuyển dữ liệu cá nhân ra nước ngoài trong thời hạn 60 ngày theo Điều 20 Luật 91/2025/QH15 và Điều 56 Nghị định 330/2026/NĐ-CP.',
          ],
        },
        {
          heading: '4. Thời gian lưu trữ & Quyền của chủ thể dữ liệu',
          paragraphs: [
            'Dữ liệu đơn hàng và chứng từ kế toán được lưu trữ theo thời hạn pháp luật kế toán – thuế (tối đa 10 năm đối với chứng từ tài chính) hoặc cho đến khi khách hàng yêu cầu xóa đối với dữ liệu không thuộc diện lưu trữ bắt buộc.',
            'Khách hàng có đầy đủ quyền được biết, quyền đồng ý/rút lại sự đồng ý, quyền truy cập, chỉnh sửa và yêu cầu xóa dữ liệu cá nhân trực tiếp tại mục "Quản lý dữ liệu cá nhân" ở chân trang hoặc qua email ' +
              config.supportEmail +
              '. Yêu cầu hợp lệ được phản hồi trong vòng 72 giờ làm việc.',
          ],
        },
      ],
    },
    terms: {
      key: 'terms',
      title: 'Điều kiện Giao dịch chung & Quyền lợi Người tiêu dùng',
      legalBasis: 'Tuân thủ Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15 & Luật 122/2025/QH15',
      updatedDate: '08/12/2026',
      sections: [
        {
          heading: '1. Quy trình giao kết hợp đồng đặt hàng trực tuyến',
          paragraphs: [
            'Quy trình đặt hàng gồm 4 bước minh bạch: (1) Nhập thông tin giao nhận và xác nhận quyền riêng tư; (2) Lựa chọn phương thức thanh toán; (3) Rà soát toàn bộ nội dung đơn hàng (sản phẩm, kích cỡ, màu sắc, số lượng, giá trước thuế, thuế VAT 8%, phí vận chuyển, tổng thanh toán) với quyền chỉnh sửa trực tiếp trước khi đặt mua; (4) Xác nhận Điều kiện giao dịch chung và thực hiện thanh toán.',
            'Hợp đồng mua bán chỉ được xác lập sau khi khách hàng chủ động xác nhận đồng ý Điều kiện giao dịch chung tại Bước 3 và hệ thống cấp mã đơn hàng kèm biên nhận giao dịch.',
          ],
        },
        {
          heading: '2. Minh bạch giá bán & Thuế giá trị gia tăng (VAT)',
          paragraphs: [
            'Toàn bộ giá niêm yết trên website đã bao gồm thuế giá trị gia tăng (VAT 8%) theo quy định hiện hành. Tại bước giỏ hàng, rà soát đơn hàng và biên nhận điện tử, hệ thống tách rõ phần tạm tính trước thuế, tiền thuế VAT 8% và phí vận chuyển (nếu có) để khách hàng đối chiếu trước khi trả tiền.',
          ],
        },
        {
          heading: '3. Cam kết bảo vệ quyền lợi người tiêu dùng',
          paragraphs: [
            'SỢI ATELIER tuyệt đối KHÔNG áp dụng bất kỳ điều khoản nào loại trừ trách nhiệm hoàn tiền/đổi trả của người bán. Khách hàng luôn được bảo vệ toàn diện theo Điều 25 Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15 trong các trường hợp sản phẩm lỗi kỹ thuật, không đúng mô tả, hư hại khi vận chuyển hoặc người bán không thể giao hàng đúng hẹn.',
          ],
        },
      ],
    },
    payment_shipping: {
      key: 'payment_shipping',
      title: 'Chính sách Thanh toán & Giao nhận Hàng hóa',
      legalBasis: 'Tuân thủ Nghị định 98/2020/NĐ-CP & Nghị định 248/2026/NĐ-CP',
      updatedDate: '08/12/2026',
      sections: [
        {
          heading: '1. Các phương thức thanh toán trực tuyến được hỗ trợ',
          paragraphs: [
            'Chuyển khoản VietQR 24/7 (chuẩn EMVCo/NAPAS): Sinh mã QR động kèm chính xác số tiền và nội dung mã đơn hàng.',
            'Thẻ thanh toán quốc tế Visa / Mastercard: Xác thực bảo mật 3D-Secure (OTP). Hệ thống không lưu trữ số thẻ đầy đủ hoặc mã CVV của khách hàng.',
            'Cổng thanh toán PayPal: Quy đổi minh bạch từ VND sang USD theo tỷ giá niêm yết tại bước thanh toán trước khi khách hàng xác nhận.',
            'Ví điện tử MoMo: Quét mã QR trực tiếp và nhận xác nhận trạng thái thanh toán tức thì.',
          ],
        },
        {
          heading: '2. Biểu phí & Thời gian giao nhận',
          paragraphs: [
            'Miễn phí vận chuyển toàn quốc cho đơn hàng có tổng giá trị sản phẩm từ 2.000.000đ trở lên. Đơn hàng dưới 2.000.000đ áp dụng mức phí đồng giá 35.000đ (đã gồm VAT).',
            'Thời gian giao hàng dự kiến: 1 – 2 ngày làm việc tại nội thành TP. Hồ Chí Minh và Hà Nội; 3 – 5 ngày làm việc tại các tỉnh/thành phố khác. Khách hàng được kiểm tra ngoại quan kiện hàng và đúng mẫu/size trước khi ký nhận.',
          ],
        },
      ],
    },
    return_refund: {
      key: 'return_refund',
      title: 'Chính sách Đổi trả & Hoàn tiền',
      legalBasis: 'Tuân thủ Điều 25 Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15',
      updatedDate: '08/12/2026',
      sections: [
        {
          heading: '1. Hoàn tiền 100% đối với lỗi từ người bán hoặc không giao được hàng',
          paragraphs: [
            'Khách hàng được quyền yêu cầu đổi sản phẩm mới hoặc hoàn tiền 100% giá trị thanh toán (bao gồm cả phí vận chuyển hai chiều) trong các trường hợp: sản phẩm bị lỗi đường may/vải/phụ liệu từ nhà sản xuất; giao sai mẫu mã, kích cỡ hoặc màu sắc; hàng hóa bị hư hại trong quá trình vận chuyển; hoặc SỢI ATELIER không thể giao hàng đúng cam kết.',
            'SỢI ATELIER không áp dụng quy định "không hoàn tiền sau khi mua" dưới bất kỳ hình thức nào đối với các trường hợp nêu trên.',
          ],
        },
        {
          heading: '2. Chính sách đổi kích cỡ / đổi mẫu theo nhu cầu cá nhân',
          paragraphs: [
            'Trong vòng 14 ngày kể từ ngày nhận hàng, khách hàng có thể yêu cầu đổi kích cỡ hoặc đổi sang sản phẩm khác có giá trị tương đương hoặc cao hơn (sản phẩm còn nguyên nhãn mác, chưa qua sử dụng, chưa giặt là).',
          ],
        },
        {
          heading: '3. Thời hạn & Phương thức hoàn tiền',
          paragraphs: [
            'Hoàn tiền qua chuyển khoản ngân hàng hoặc ví MoMo trong vòng 1 – 3 ngày làm việc sau khi xác nhận yêu cầu hợp lệ; hoàn tiền về thẻ Visa/Mastercard hoặc tài khoản PayPal trong vòng 5 – 7 ngày làm việc theo chu kỳ xử lý của ngân hàng phát hành.',
          ],
        },
      ],
    },
    complaints: {
      key: 'complaints',
      title: 'Chính sách Tiếp nhận & Giải quyết Khiếu nại',
      legalBasis: 'Tuân thủ Nghị định 248/2026/NĐ-CP & Luật BVQLNTD',
      updatedDate: '08/12/2026',
      sections: [
        {
          heading: '1. Kênh tiếp nhận khiếu nại chính thức',
          paragraphs: [
            `Trực tuyến: Gửi yêu cầu trực tiếp gắn với mã đơn hàng ngay tại trang "Tra cứu đơn hàng" trên website.`,
            `Hotline: ${config.hotline} (08:30 – 20:00 từ Thứ Hai đến Chủ Nhật). Email: ${config.supportEmail}. Trực tiếp tại trụ sở: ${config.address}.`,
          ],
        },
        {
          heading: '2. Quy trình & Thời hạn xử lý 3 bước',
          paragraphs: [
            'Bước 1 (Tiếp nhận): Xác nhận đã tiếp nhận khiếu nại và cấp mã hồ sơ trong vòng 24 giờ làm việc.',
            'Bước 2 (Xác minh & Đối chiếu): Kiểm tra hình ảnh, chứng từ đơn hàng và đề xuất phương án khắc phục (đổi mới, hoàn tiền hoặc bồi hoàn phí vận chuyển) trong vòng 03 ngày làm việc.',
            'Bước 3 (Hoàn tất & Bảo lưu quyền pháp lý): Thực hiện giải quyết dứt điểm trong tối đa 07 ngày làm việc. Trường hợp hai bên không đạt thỏa thuận, khách hàng có toàn quyền đề nghị cơ quan bảo vệ quyền lợi người tiêu dùng hoặc Tòa án có thẩm quyền giải quyết theo pháp luật Việt Nam.',
          ],
        },
      ],
    },
    promotions: {
      key: 'promotions',
      title: 'Thể lệ & Công khai Chương trình Khuyến mại',
      legalBasis: 'Tuân thủ Điều 33 Nghị định 98/2020/NĐ-CP & Luật Thương mại',
      updatedDate: '08/12/2026',
      sections: [
        {
          heading: '1. Nguyên tắc công khai giá khuyến mại',
          paragraphs: [
            'Mọi sản phẩm có hiển thị giá gốc gạch ngang trên website đều công khai rõ ràng: (a) Giá bán trước khuyến mại và giá sau khuyến mại đã gồm thuế VAT 8%; (b) Ngày bắt đầu và ngày kết thúc cụ thể; (c) Điều kiện áp dụng và giới hạn số lượng (nếu có).',
          ],
        },
        {
          heading: '2. Danh sách chương trình đang áp dụng (Tháng 12/2026)',
          paragraphs: [
            'Chương trình 1 — Ra mắt BST Thu – Đông 2026 (Áo Khoác Măng Tô Len Dạ): Giảm trực tiếp 500.000đ (từ 3.990.000đ xuống 3.490.000đ đã gồm VAT 8%). Thời gian: 01/12/2026 – 23:59 ngày 31/12/2026. Áp dụng cho 30 sản phẩm đầu tiên đặt trên website.',
            'Chương trình 2 — Ưu đãi Len Merino Mùa Lễ Hội: Giảm trực tiếp 240.000đ (từ 1.890.000đ xuống 1.650.000đ đã gồm VAT 8%). Thời gian: 05/12/2026 – 23:59 ngày 25/12/2026. Áp dụng cho mọi khách hàng đặt hàng trực tuyến.',
            'Các ưu đãi trên không quy đổi thành tiền mặt và luôn giữ nguyên đầy đủ quyền lợi đổi trả/hoàn tiền 100% khi sản phẩm lỗi hoặc không giao được hàng.',
          ],
        },
      ],
    },
  };
}
