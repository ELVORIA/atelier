# SỢI ATELIER — Thời Trang Tối Giản & Thanh Toán Trực Tuyến

Ứng dụng web thương mại điện tử thời trang ứng dụng cao cấp tối giản **SỢI ATELIER**, tích hợp giỏ hàng, thanh toán trực tuyến đa phương thức (VietQR chuẩn NAPAS, Visa/Mastercard, PayPal, Ví MoMo), tra cứu đơn hàng, quản trị cửa hàng và các mục công khai pháp lý theo quy định TMĐT Việt Nam.

## Tính năng chính

- **Cửa hàng & Chi tiết sản phẩm (`#/`, `#/product/<id>`)**: Duyệt danh mục sản phẩm (Áo khoác, Sơ mi & Len, Quần âu, Đầm & Váy), xem thông tin chất liệu, hướng dẫn bảo quản, chọn kích thước/màu sắc và thêm nhanh vào giỏ hàng (lưu trên `localStorage`).
- **Thanh toán trực tuyến (`#/checkout`)**:
  - Minh bạch giá đã gồm VAT 8% và phí vận chuyển.
  - Hỗ trợ 4 cổng thanh toán mô phỏng qua backend Express: **VietQR (NAPAS)**, **Visa / Mastercard (3DS)**, **PayPal**, và **Ví MoMo**.
  - Ghi nhận đồng ý xử lý dữ liệu cá nhân và điều kiện giao dịch chung.
- **Tra cứu đơn hàng & Khiếu nại (`#/orders`)**: Đăng nhập Google qua Firebase Auth để xem lịch sử đơn hàng, trạng thái thanh toán và gửi yêu cầu hỗ trợ/khiếu nại.
- **Chính sách & Quyền dữ liệu cá nhân (`#/policies/...`)**: Công khai thông tin chủ sở hữu, trạng thái thông báo `online.gov.vn`, các chính sách (Bảo mật, Điều kiện giao dịch, Thanh toán & Giao nhận, Đổi trả & Hoàn tiền, Khiếu nại, Khuyến mại) và biểu mẫu rút lại đồng ý / yêu cầu xóa dữ liệu.
- **Trang Quản trị (`#/admin`)**: Quản lý đơn hàng (`#/admin`), sản phẩm & khuyến mại (`#/admin/products`), cấu hình pháp lý & VietQR (`#/admin/legal`), nhật ký đồng ý & khiếu nại (`#/admin/compliance`).

## Công nghệ sử dụng

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Motion
- **Backend (local / server)**: Express (`server.ts`, `server/payments.ts`, `server/vietqr.ts`)
- **Xác thực & Cơ sở dữ liệu**: Firebase Authentication (Google Sign-In) & Cloud Firestore (`src/firebase.ts`, `src/services/firestoreService.ts`)

## Cấu trúc thư mục

```text
atelier/
├── .github/workflows/deploy.yml   # Workflow tự động build & deploy lên GitHub Pages
├── public/.nojekyll               # Tắt Jekyll khi host trên GitHub Pages
├── server/                        # API thanh toán & tạo mã VietQR (Express)
├── src/
│   ├── components/                # Giao diện cửa hàng, giỏ hàng, thanh toán, chính sách, admin
│   ├── data/seedData.ts           # Dữ liệu mẫu sản phẩm và nội dung pháp lý
│   ├── services/                  # Kết nối Firestore và API thanh toán
│   ├── utils/router.ts            # Hash router (#/...) tương thích GitHub Pages
│   ├── App.tsx                    # Điều phối route và trạng thái ứng dụng
│   └── firebase.ts                # Cấu hình Firebase
├── server.ts                      # Express + Vite dev/production server
└── vite.config.ts                 # Cấu hình Vite (base: './' cho GitHub Pages)
```

## Chạy ở môi trường local

**Yêu cầu:** Node.js

1. Cài đặt các gói phụ thuộc:
   ```bash
   npm install --legacy-peer-deps
   ```
2. Sao chép `.env.example` thành `.env` (hoặc `.env.local`) và cấu hình các biến môi trường nếu cần (`GEMINI_API_KEY`, `APP_URL`, `PAYMENT_SIGNING_SECRET`).
3. Khởi chạy server dev (gồm cả frontend Vite và API thanh toán Express):
   ```bash
   npm run dev
   ```
4. Các lệnh khác:
   - `npm run lint`: Kiểm tra kiểu TypeScript (`tsc --noEmit`).
   - `npm run build`: Build bản tĩnh vào thư mục `dist/`.
   - `npm start`: Chạy server Express phục vụ bản build `dist/`.

## Deploy lên GitHub Pages

Repo đã được cấu hình sẵn để deploy bản tĩnh lên GitHub Pages:

1. Vào **Settings → Pages → Build and deployment → Source**, chọn **`GitHub Actions`**.
2. Mỗi lần push lên nhánh `main`, workflow `.github/workflows/deploy.yml` sẽ tự động chạy `npm run build` và deploy thư mục `dist/`.

> **Lưu ý:** GitHub Pages chỉ host file tĩnh (HTML/CSS/JS), không chạy được backend Express trong `server.ts`. Giao diện cửa hàng, điều hướng trang, giỏ hàng và dữ liệu Firebase hoạt động bình thường, nhưng các endpoint `/api/...` phục vụ thanh toán mô phỏng sẽ cần một server riêng nếu sử dụng trực tuyến.
