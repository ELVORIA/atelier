# SỢI ATELIER — Website Đặt Hàng Thời Trang & Thanh Toán Trực Tuyến Chuẩn Pháp Lý TMĐT

Xây dựng hoàn chỉnh nền tảng thương mại điện tử thời trang ứng dụng cao cấp theo phong cách tối giản hiện đại (**SỢI ATELIER**), tích hợp đầy đủ giao diện bán hàng, giỏ hàng, 4 cổng thanh toán trực tuyến trên backend (**Visa/Mastercard**, **PayPal**, **Ví MoMo**, **VietQR chuẩn NAPAS**), trang tra cứu đơn hàng, bảng điều khiển **Admin**, và hệ thống tuân thủ trọn bộ **8 hạng mục pháp lý thương mại điện tử & bảo vệ dữ liệu cá nhân tại Việt Nam**.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Dưới đây là các lựa chọn bạn đã xác nhận ở bước trao đổi cùng các quyết định kỹ thuật mặc định cần bạn duyệt trước khi bắt đầu triển khai mã nguồn.

- **Phong cách thương hiệu (Đã xác nhận)**: Thời trang ứng dụng cao cấp tối giản hiện đại (**SỢI ATELIER**) — bố cục thoáng chuẩn tạp chí, bảng màu trung tính kiến trúc, tập trung vào phom dáng và chất liệu.
- **Mức độ tuân thủ pháp lý (Đã xác nhận)**: Tích hợp đầy đủ toàn bộ 8 hạng mục từ bảng rà soát đính kèm (thông tin chủ sở hữu & cấu hình thông báo `online.gov.vn`, bộ 5 chính sách bắt buộc, giá minh bạch gồm VAT 8%, quy trình đặt hàng có bước rà soát & sửa đổi trước khi thanh toán, đồng ý xử lý dữ liệu cá nhân & chuyển dữ liệu xuyên biên giới tách bạch, chính sách hoàn tiền có ngoại lệ bắt buộc khi hàng lỗi/không giao được, công khai thời gian & thể lệ khuyến mại cho mọi giá gạch ngang, và kiểm soát ngôn từ quảng cáo không dùng từ khẳng định tuyệt đối chưa chứng minh).
- **Hệ thống thanh toán (Đã xác nhận)**: Backend Express xử lý toàn bộ nghiệp vụ thanh toán — sinh mã **VietQR thật chuẩn EMVCo/NAPAS 247** (có thể quét trực tiếp bằng app ngân hàng Việt Nam), kết hợp mô phỏng đầy đủ luồng **Visa/Mastercard (kiểm tra Luhn + xác thực 3D-Secure OTP)**, **PayPal (quy đổi VND–USD minh bạch + phiên duyệt giao dịch)** và **MoMo (mã QR + xác nhận webhook)** có chữ ký xác thực biên nhận từ server.
- **Phạm vi & Lưu trữ dữ liệu (Đề xuất mặc định)**: Kết hợp **Backend Express** (xử lý tính giá/thuế VAT, sinh QR và mô phỏng cổng thanh toán) với **Firebase Firestore & Firebase Authentication** để lưu trữ bền vững danh mục sản phẩm, đơn hàng, nhật ký bằng chứng đồng ý dữ liệu cá nhân, cấu hình pháp lý và phân quyền **Admin** (tự động cấp quyền quản trị cho tài khoản chủ sở hữu). Khi bạn duyệt kế hoạch, hệ thống sẽ mở hộp thoại xác nhận thiết lập Firebase trước khi viết mã.

---

## 1. Overview & Core Concept

- **Chức năng cốt lõi**: Cung cấp trải nghiệm mua sắm quần áo trực tuyến liền mạch từ xem bộ sưu tập, chọn kích cỡ/màu sắc, quản lý giỏ hàng, rà soát và đặt hàng chuẩn quy trình pháp lý, thanh toán qua 4 phương thức trực tuyến, tra cứu trạng thái đơn hàng đến gửi yêu cầu đổi trả/khiếu nại và quản trị vận hành toàn diện.
- **Đối tượng sử dụng**:
  - *Khách mua hàng*: Cần xem rõ sản phẩm, giá đã bao gồm thuế VAT, kiểm tra lại đơn trước khi thanh toán, thanh toán nhanh qua VietQR/MoMo/Visa/PayPal và theo dõi hành trình đơn hàng.
  - *Chủ cửa hàng (Admin)*: Cần quản lý danh mục sản phẩm & chương trình khuyến mại hợp lệ, xử lý đơn hàng/hoàn tiền, cập nhật thông tin pháp lý doanh nghiệp & mã xác nhận `online.gov.vn`, và lưu trữ bằng chứng đồng ý xử lý dữ liệu khách hàng.
- **Giá trị nổi bật**: Kết hợp trải nghiệm thẩm mỹ tối giản chuẩn boutique với sự an toàn pháp lý ngay trong kiến trúc sản phẩm (Compliance-by-Design), loại bỏ hoàn toàn các lỗi vi phạm phổ biến khi vận hành web bán hàng tại Việt Nam.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Khám phá & Chọn mua sản phẩm**:
   - Người dùng vào trang chủ với 1 khung Hero chiến dịch tối giản (bố cục 2 cột cân bằng), tiếp nối ngay bởi lưới **Bộ sưu tập 6 thiết kế chủ đạo** có bộ lọc danh mục (`Tất cả`, `Áo khoác`, `Sơ mi & Len`, `Quần âu`, `Đầm & Váy`), tìm kiếm và sắp xếp giá.
   - Mỗi thẻ sản phẩm hiển thị rõ giá bán kèm chú thích `Đã gồm VAT 8%`. Với sản phẩm đang giảm giá (giá gạch ngang), hiển thị ngay thời hạn áp dụng cụ thể và nút xem thể lệ khuyến mại — không sử dụng popup "Ưu đãi có hạn" gây hiểu nhầm.
   - Nhấn vào sản phẩm mở trang/hộp chi tiết với module mua hàng liền mạch: chọn kích cỡ (`S`, `M`, `L`, `XL`), chọn màu, bảng thông số size, chất liệu/bảo quản, tồn kho thực tế và nút **Thêm vào giỏ hàng**.

2. **Giỏ hàng trượt ngang (Cart Drawer)**:
   - Mở từ thanh điều hướng trên cùng, hiển thị danh sách sản phẩm đã chọn, nút tăng/giảm số lượng, xóa món, phân tách tạm tính trước thuế & thuế VAT 8% đã bao gồm, ngưỡng miễn phí vận chuyển và nút **Tiến hành đặt hàng**.

3. **Quy trình đặt hàng & thanh toán 4 bước chuẩn pháp lý**:
   - **Bước 1 — Thông tin giao nhận & Dữ liệu cá nhân**: Nhập Họ tên, SĐT, Email, Địa chỉ giao hàng. Hiển thị khung **Đồng ý xử lý dữ liệu cá nhân** (tách riêng, không đánh dấu sẵn) ghi rõ mục đích, thời gian lưu trữ và quyền rút lại đồng ý theo NĐ 330/2026 & Luật 91/2025/QH15.
   - **Bước 2 — Phương thức thanh toán**: Chọn 1 trong 4 cổng: **VietQR (Chuyển khoản 24/7)**, **Thẻ Visa / Mastercard**, **Ví MoMo**, hoặc **PayPal**. Riêng khi chọn cổng quốc tế (**Visa** hoặc **PayPal**), hệ thống hiển thị bổ sung **Thông báo & Xác nhận đồng ý chuyển dữ liệu giao dịch xuyên biên giới** riêng biệt.
   - **Bước 3 — Rà soát & Sửa đổi đơn hàng (Bắt buộc trước khi đặt mua)**: Tổng hợp toàn bộ mặt hàng kèm nút chỉnh sửa số lượng/xóa trực tiếp hoặc quay lại chỉnh thông tin giao nhận/thanh toán; hiển thị bảng tính chi tiết (Tạm tính trước thuế, VAT 8%, Phí vận chuyển, Giảm giá, Tổng thanh toán); hiển thị tóm tắt **Điều kiện giao dịch chung** (nêu rõ quyền hoàn tiền 100% khi sản phẩm lỗi hoặc không giao được hàng) và ô tích xác nhận đồng ý trước khi bấm **Xác nhận đặt hàng & Thanh toán**.
   - **Bước 4 — Cổng thanh toán trực tuyến & Biên nhận**:
     - *VietQR*: Hiển thị mã QR EMVCo/NAPAS sinh từ backend, thông tin tài khoản thụ hưởng, số tiền khớp đơn, nội dung chuyển khoản tự động (`SOI-...`), nút sao chép nhanh, bộ đếm 15 phút và nút xác nhận giao dịch ngân hàng (sandbox) để cập nhật trạng thái đơn sang `Đã thanh toán`.
     - *Visa / Mastercard*: Biểu mẫu thẻ có kiểm tra thuật toán Luhn phía server, sau đó chuyển sang hộp xác thực **3D-Secure OTP** (sandbox) trước khi xác nhận giao dịch và chỉ lưu 4 số cuối thẻ.
     - *PayPal*: Hiển thị tỷ giá quy đổi VND → USD minh bạch, mở phiên duyệt thanh toán PayPal (sandbox) và xác nhận thu tiền (capture) trên backend.
     - *MoMo*: Sinh mã QR thanh toán MoMo + mã giao dịch + nút xác nhận thanh toán MoMo (sandbox) gọi webhook backend.
     - Hoàn tất: Xuất **Biên nhận điện tử** (Mã đơn hàng, Mã giao dịch cổng thanh toán, chi tiết VAT, mã bản ghi đồng ý dữ liệu cá nhân) kèm nút in biên nhận và liên kết sang trang tra cứu đơn.

4. **Tra cứu đơn hàng & Quyền riêng tư**:
   - Khách đăng nhập Google xem toàn bộ lịch sử đơn hàng, tiến trình xử lý (`Chờ thanh toán` → `Đã thanh toán` → `Đang chuẩn bị` → `Đang giao` → `Hoàn tất`), và có thể gửi **Yêu cầu đổi trả / Hoàn tiền / Khiếu nại** trực tiếp trên đơn hàng.
   - Từ chân trang, người dùng có thể đọc đủ 5 chính sách bắt buộc và mở mục **Quản lý dữ liệu cá nhân** để gửi yêu cầu xem/sửa/xóa hoặc rút lại đồng ý xử lý dữ liệu.

5. **Trang Quản trị (Admin)**:
   - Bảo vệ theo phân quyền Firebase Auth (chỉ tài khoản Admin được phép ghi/duyệt).
   - 4 phân khu chức năng: **Đơn hàng** (duyệt & cập nhật trạng thái giao vận/hoàn tiền), **Sản phẩm & Khuyến mại** (thêm/sửa/xóa sản phẩm; bắt buộc nhập ngày bắt đầu, ngày kết thúc và thể lệ nếu đặt giá khuyến mại), **Cấu hình Pháp lý & `online.gov.vn`** (cập nhật MST/ĐKKD, địa chỉ, hotline, trạng thái/mã thông báo Bộ Công Thương, tài khoản ngân hàng VietQR), và **Nhật ký Đồng ý & Khiếu nại** (tra cứu bằng chứng đồng ý dữ liệu và xử lý yêu cầu khách hàng).

### Visual Identity & Theme

- **Aesthetic Direction**: Tối giản hiện đại kiểu gallery thời trang cao cấp (Minimalist Contemporary Ready-to-Wear) — khoảng trắng rộng rãi, đường kẻ hairline `1px`, độ nổi bề mặt tối đa 1 cấp, không hộp pill bọc metadata, không popup khuyến mại khi mới vào trang, ngôn từ mô tả chân thực (loại bỏ hoàn toàn các từ ngữ cấm như "hàng đầu", "số 1", "tốt nhất").
- **Color Palette & Mood (Tỷ lệ 60-30-10)**:
  - `--background` (60%): Trắng phòng trưng bày `#FFFFFF` và nền trung tính nhẹ `#FAFAFA`.
  - `--surface` (30%): Xám đá tinh tế `#F4F4F5` với đường viền hairline `#E4E4E7`, chữ phụ `#52525B`.
  - `--primary` / `--accent` (10%): Đen mực kiến trúc `#09090B` cho nút hành động chính, liên kết đang chọn và tiêu đề trọng tâm; màu trạng thái ngữ nghĩa (`#15803D` cho đã thanh toán/hoàn tất, `#B45309` cho chờ xử lý, `#B91C1C` cho lỗi/hủy) luôn đi kèm nhãn chữ rõ ràng.
- **Typography & Hierarchy (Quy tắc 2+1 Font hỗ trợ đầy đủ tiếng Việt)**:
  - *Display & Brand*: `Cormorant Garamond` (serif tương phản cao, tỉ lệ thanh lịch cho tên thương hiệu `SỢI ATELIER` và tiêu đề chiến dịch, áp dụng `text-wrap: balance`).
  - *Body & UI*: `Plus Jakarta Sans` (sans-serif hình học hiện đại, dễ đọc cho toàn bộ điều hướng, thẻ sản phẩm, quy trình checkout và văn bản pháp lý).
  - *Số liệu, Giá & Mã giao dịch*: `IBM Plex Mono` với `tabular-nums` giúp cột giá tiền, VAT, mã đơn hàng và bảng Admin căn thẳng hàng tuyệt đối.
- **Component Styling & Layout**:
  - *Thanh điều hướng trên cùng (Top Bar)*: Đúng 3 vùng cách nhau `gap-8`, 1 dòng duy nhất (`whitespace-nowrap`): Logo chữ `SỢI ATELIER` — 4 liên kết (`Bộ sưu tập`, `Tra cứu đơn`, `Chính sách`, `Quản trị`) — 1 nút hành động chính (`Giỏ hàng`).
  - *Hình ảnh sản phẩm*: Tạo 6 ảnh studio thời trang tối giản bằng `generate_image` (1 ảnh chiến dịch Hero kết hợp áo khoác trench len + 5 ảnh studio sản phẩm cho trọn bộ lưới 3×2 cân đối, tỷ lệ đồng nhất `3:4`, có nền dự phòng chống vỡ ảnh).
  - *Trang chủ tinh gọn*: Tối đa 4 phần (Hero → Bộ sưu tập → Cam kết Chất liệu & Minh bạch mua sắm → Chân trang Pháp lý đầy đủ).

### Interactive Feedback & Motion

- Phản hồi vi tương tác (hover thẻ sản phẩm nâng `2px`, chọn size/màu, mở ngăn giỏ hàng, chuyển bước checkout) dùng chuyển động mượt dưới `200ms` chỉ trên thuộc tính `transform` và `opacity`.
- Đầy đủ trạng thái tải (skeleton/spinner khi sinh QR hoặc xử lý cổng thanh toán), trạng thái trống (giỏ hàng trống, chưa có đơn hàng) và thông báo toast xác nhận rõ ràng khi thêm vào giỏ, sao chép STK hoặc hoàn tất thanh toán.

---

## 3. Key Product Decisions & Trade-Offs

- **Quyết định 1: Kiến trúc kết hợp Backend Express (Thanh toán & VietQR) + Firebase Firestore (Lưu trữ & Phân quyền)**
  - *Phương án chọn*: Express server xử lý tính toán giá/VAT độc lập, sinh mã VietQR chuẩn EMVCo/NAPAS bằng thư viện `qrcode` ngay trên server, mô phỏng 4 cổng thanh toán và ký xác thực biên nhận bằng HMAC; Firebase Firestore + Google Auth lưu trữ bền vững sản phẩm, đơn hàng, nhật ký đồng ý dữ liệu và bảo vệ quyền Admin.
  - *Lý do*: Đảm bảo dữ liệu đơn hàng và sản phẩm không bị mất khi khởi động lại máy chủ, đồng thời vẫn có backend thanh toán thực thụ (không phụ thuộc đường dẫn ảnh QR bên thứ ba dễ lỗi và không để lộ logic tính tiền/xác thực thẻ ở trình duyệt).
  - *Phương án đã cân nhắc*: Dùng SQLite nội bộ trên container (dễ mất dữ liệu khi hệ thống khởi động lại trên môi trường cloud) hoặc làm hoàn toàn trên trình duyệt (không đạt yêu cầu backend thanh toán hoàn chỉnh).

- **Quyết định 2: Tuân thủ pháp lý TMĐT tích hợp ngay trong cấu trúc dữ liệu (Compliance-by-Design)**
  - *Phương án chọn*: Lưu dấu vết đồng ý xử lý dữ liệu cá nhân và chuyển dữ liệu xuyên biên giới (kèm phiên bản chính sách và mốc thời gian) vào mỗi đơn hàng; khóa nút đặt mua nếu chưa rà soát đơn hoặc chưa xác nhận điều kiện giao dịch chung; ràng buộc form Admin bắt buộc nhập ngày áp dụng và thể lệ khi tạo giá khuyến mại gạch ngang.
  - *Lý do*: Biến bảng kiểm pháp lý từ văn bản tĩnh thành quy trình vận hành chuẩn xác, giúp chủ cửa hàng có bằng chứng tuân thủ rõ ràng khi kiểm tra thực tế.
  - *Phương án đã cân nhắc*: Chỉ đặt các trang chính sách tĩnh ở chân trang (sẽ vẫn thiếu bằng chứng đồng ý dữ liệu, thiếu bước rà soát đơn và dễ sót thể lệ khuyến mại).

- **Quyết định 3: Sinh mã VietQR chuẩn EMVCo/NAPAS trực tiếp trên Backend**
  - *Phương án chọn*: Cài đặt bộ mã hóa chuẩn EMVCo QR (kèm checksum CRC-16/CCITT-FALSE theo chuẩn NAPAS 247) trên Express và xuất ảnh SVG trực tiếp cho trình duyệt.
  - *Lý do*: Mã QR luôn hiển thị sắc nét, không bị chặn bởi bộ lọc tên miền ngoài, tự động điền đúng ngân hàng, số tài khoản, số tiền và nội dung chuyển khoản khi quét thực tế, và dễ dàng đổi tài khoản thụ hưởng từ trang Admin.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                     TRÌNH DUYỆT KHÁCH HÀNG & QUẢN TRỊ (React + Vite)         │
├──────────────────────────────────────────────────────────────────────────────┤
│  ┌────────────────┐  ┌──────────────────┐  ┌──────────────────────────────┐  │
│  │  Storefront    │  │  Cart & 4-Step   │  │  Order Lookup & Privacy Hub  │  │
│  │  Hero + Grid   │  │  Legal Checkout  │  │  (Lịch sử, Khiếu nại, Quyền) │  │
│  │  + PDP Modal   │  │  (Review + Pay)  │  └──────────────────────────────┘  │
│  └───────┬────────┘  └────────┬─────────┘                                    │
│          │                    │            ┌──────────────────────────────┐  │
│          │                    │            │  Admin Dashboard (RBAC)      │  │
│          │                    │            │  Orders / Catalog / Legal    │  │
│          ▼                    ▼            └──────────────┬───────────────┘  │
│  ┌────────────────────────────────────────────────────────┴───────────────┐  │
│  │            Client Services (Cart Context, Firebase SDK, API Client)    │  │
│  └──────────────────┬───────────────────────────────────┬─────────────────┘  │
└─────────────────────┼───────────────────────────────────┼────────────────────┘
                      │ REST API (/api/*)                 │ Firestore SDK + Auth
                      ▼                                   ▼
┌─────────────────────────────────────────┐ ┌──────────────────────────────────┐
│      BACKEND EXPRESS (server.ts)        │ │    FIREBASE CLOUD SERVICES       │
├─────────────────────────────────────────┤ ├──────────────────────────────────┤
│ • POST /api/checkout/quote              │ │ • Auth: Google Sign-In + Admin   │
│   (Tính tạm tính, VAT 8%, phí ship)     │ │ • /products/{productId}          │
│ • POST /api/payments/vietqr             │ │ • /orders/{orderId}              │
│   (Sinh EMVCo NAPAS QR SVG + CRC16)     │ │ • /consent_logs/{logId}          │
│ • POST /api/payments/visa/process       │ │ • /support_tickets/{ticketId}    │
│ • POST /api/payments/visa/verify-3ds    │ │ • /store_config/legal            │
│ • POST /api/payments/paypal/create      │ │ • Hardened firestore.rules       │
│ • POST /api/payments/paypal/capture     │ │   (Owner & Admin RBAC)           │
│ • POST /api/payments/momo/create        │ └──────────────────────────────────┘
│ • POST /api/payments/momo/confirm       │
│ • POST /api/payments/vietqr/confirm     │
│ • GET  /api/payments/session/:txId      │
└─────────────────────────────────────────┘
```

### Data Model & State

- **Product (`/products/{productId}`)**: Tên sản phẩm, danh mục, mô tả chất liệu & bảo quản, giá bán đã bao gồm VAT (`priceVnd`), giá gốc trước khuyến mại (`originalPriceVnd`, tùy chọn), thời gian bắt đầu/kết thúc khuyến mại & thể lệ (`promoStartDate`, `promoEndDate`, `promoTerms`), danh sách size & màu sắc, tồn kho, đường dẫn ảnh và trạng thái hiển thị.
- **Order (`/orders/{orderId}`)**: Mã đơn (`SOI-...`), `customerUid`, thông tin giao nhận, danh sách sản phẩm mua (tên, size, màu, số lượng, đơn giá), chi tiết tài chính (tạm tính trước thuế, VAT 8%, phí vận chuyển, tổng thanh toán), phương thức thanh toán (`vietqr` | `visa` | `paypal` | `momo`), trạng thái thanh toán & mã giao dịch có chữ ký xác thực từ backend, trạng thái đơn hàng, và thông tin bằng chứng đồng ý (xử lý dữ liệu cá nhân, chuyển dữ liệu xuyên biên giới, điều kiện giao dịch chung + mốc thời gian).
- **Consent Log (`/consent_logs/{logId}`)**: Lưu lịch sử xác nhận đồng ý dữ liệu cá nhân, phạm vi (nội địa / xuyên biên giới), phiên bản chính sách và các yêu cầu rút lại đồng ý / xóa dữ liệu của khách hàng.
- **Support Ticket (`/support_tickets/{ticketId}`)**: Lưu yêu cầu đổi trả, hoàn tiền (lỗi sản phẩm/giao sai/không giao được hàng) và khiếu nại gắn với mã đơn hàng.
- **Store Legal Config (`/store_config/legal`)**: Lưu thông tin chủ sở hữu (Tên hộ KD/DN, MST/ĐKKD, ngày cấp, nơi cấp, địa chỉ, SĐT, email), cấu hình trạng thái & mã xác nhận `online.gov.vn`, và thông tin tài khoản ngân hàng thụ hưởng dùng cho bộ sinh mã VietQR.

### Interactive Component & State Mapping

- **Lọc & Chọn biến thể sản phẩm**: Thay đổi danh mục, từ khóa tìm kiếm hoặc bộ sắp xếp cập nhật lưới sản phẩm tức thì; chọn size/màu trong chi tiết sản phẩm kiểm tra tồn kho và mở khóa nút thêm vào giỏ kèm phản hồi số lượng trên thanh điều hướng.
- **Luồng Checkout 4 bước**: State machine kiểm soát chặt chẽ điều kiện chuyển bước — Bước 1 chặn tiếp tục nếu thiếu thông tin bắt buộc hoặc chưa đánh dấu đồng ý xử lý dữ liệu; Bước 2 yêu cầu xác nhận chuyển dữ liệu xuyên biên giới nếu chọn Visa/PayPal; Bước 3 cho phép sửa trực tiếp số lượng sản phẩm và gọi lại `/api/checkout/quote` để cập nhật VAT/tổng tiền tức thì, chỉ bật nút thanh toán khi đã đánh dấu đồng ý Điều kiện giao dịch chung; Bước 4 gọi API khởi tạo phiên thanh toán tương ứng, quản lý trạng thái tải/lỗi/hết hạn QR và lưu đơn hàng cùng nhật ký đồng ý vào Firestore ngay khi thanh toán được backend xác nhận.
- **Quản trị Admin**: Xác thực quyền Admin qua Firebase Auth trước khi hiển thị dữ liệu nhạy cảm; mọi thao tác cập nhật trạng thái đơn hàng, chỉnh sửa sản phẩm/khuyến mại (kiểm tra ràng buộc thời hạn & thể lệ khuyến mại) hoặc cập nhật cấu hình pháp lý đều đồng bộ trực tiếp lên Firestore kèm thông báo kết quả rõ ràng.

### Key Security Safeguards

- **Bảo vệ dữ liệu thẻ & xác thực phía server**: Không lưu số thẻ đầy đủ hay mã CVV trên trình duyệt hay cơ sở dữ liệu; mọi bước kiểm tra thẻ, tính toán tổng tiền/VAT và xác nhận phiên thanh toán đều thực hiện trên Express backend với chữ ký HMAC sinh từ biến môi trường (kèm khóa dự phòng an toàn trong bộ nhớ).
- **Kiểm soát truy cập & Cô lập thông tin cá nhân (PII)**: Quy tắc bảo mật Firestore (`firestore.rules`) giới hạn khách hàng chỉ đọc/tạo đơn hàng và yêu cầu hỗ trợ gắn với tài khoản của chính mình; chỉ tài khoản Admin được phép xem toàn bộ đơn hàng, nhật ký đồng ý và chỉnh sửa danh mục/cấu hình pháp lý.
- **Kiểm tra đầu vào & An toàn hiển thị**: Mọi dữ liệu đầu vào từ form đặt hàng, cổng thanh toán và bảng quản trị đều được xác thực định dạng và giới hạn độ dài đồng bộ giữa frontend, backend và luật bảo mật; toàn bộ giao diện sử dụng ràng buộc văn bản an toàn, không chèn HTML thô từ dữ liệu người dùng.
