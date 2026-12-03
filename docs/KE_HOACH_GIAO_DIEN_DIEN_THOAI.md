# Kế hoạch cải tiến ShareBill trên điện thoại

Ngày khảo sát: 03/12/2026. Đã chạy frontend Next.js, API Fastify và Firebase Emulator với tài khoản, chuyến đi và giao dịch thử. Giao diện được mở bằng Chrome/Playwright ở 390 × 844 px, với lượt kiểm tra bổ sung ở 320 × 568 px cho các màn hình nhỏ.

Kế hoạch áp dụng cho **giao diện điện thoại ở kích thước `max-width: 959px`** (vùng hiện ẩn sidebar máy tính và dùng điều hướng di động). Yêu cầu gỡ thanh header và logo áp dụng cho **mọi loại màn hình trên khung điện thoại** — gồm màn công khai, màn đã đăng nhập và trang quản trị — không gỡ sidebar hoặc breadcrumb của giao diện máy tính (`min-width: 960px`).

Trước triển khai, bộ kiểm thử trình duyệt có 38 ca đạt và 1 ca bỏ qua vì cần bản build PWA. Đã giải mã ảnh QR mời sinh trên bản local và đối chiếu với link mời. Luồng quay lại từ ngân hàng được mô phỏng trong trình duyệt.

## Tiến độ triển khai ngày 03/12/2026

**Bản mới nhất:** đã thêm logo VietQR và NAPAS 247 gốc từ website NAPAS dưới QR, thông tin ngân hàng/tài khoản và logo ứng dụng trong bảng chọn ngân hàng. Đã phát hành lên [ShareBill](https://sharebill-nghiep22.vercel.app), mã `a44f18ff726a90def2df885981b5bf6fa03192f6`, nhánh `codex/bank-qr-branding-20261203`. [Biên bản logo ngân hàng](reports/2026-12-03-bank-qr-branding-release.json).

Trước đó đã thu gọn khối QR cá nhân cuối trang Số dư, thêm Chia sẻ QR trên từng gợi ý và xuất thẻ QR có tiêu đề theo mẫu. Đã phát hành lên [ShareBill](https://sharebill-nghiep22.vercel.app), mã `5ab7017fbbff6ded1c7834b7152017ec457f7352`, nhánh `codex/mobile-qr-cards-20261203`. [Biên bản QR theo mẫu](reports/2026-12-03-mobile-qr-cards-release.json).

Trước đó đã thiết kế lại màn Số dư trên điện thoại và phát hành lên [ShareBill](https://sharebill-nghiep22.vercel.app), mã `e22de6d616a8dc2d56c5c95612f68d46850ba66d`, nhánh `codex/mobile-balance-layout-20261203`. Đã kiểm tra cuộn toàn trang và chi tiết thu gọn trên bản Vercel trước/sau khi chuyển địa chỉ chính. [Biên bản phát hành màn Số dư](reports/2026-12-03-mobile-balance-release.json).

Trước đó đã phát hành toàn bộ giao diện mobile người dùng và quản trị theo Stitch với mã `bb34ad3210d1ead2b52a1528245789dcf3e9a606`, nhánh `codex/stitch-all-mobile-release-20261203`. API và dữ liệu cloud giữ nguyên. [Biên bản bộ giao diện Stitch](reports/2026-12-03-stitch-all-mobile-release.json).

Bản trước đó đã phát hành phần người dùng của đợt 1 và đợt 2 với mã `2a52fc9930f713e1ab951e14ca08b52f6af5e427`, nhánh `codex/mobile-shadcn-release-20261203`. [Biên bản đợt trước](reports/2026-12-03-mobile-shadcn-release.json).

Theo yêu cầu bổ sung, chuyển toàn bộ giao diện sang shadcn/ui và kết hợp với các hạng mục bên dưới. Ưu tiên hoàn thiện các màn người dùng trước, sau đó tới quản trị. Bộ component dùng Radix, Tailwind CSS và màu xanh ngọc hiện có của ShareBill. Đã chuyển các màn người dùng sang Button, Input, Textarea, NativeSelect, Label, Checkbox, RadioGroup, Card, Badge, Avatar và Dialog. Các hộp thoại tiếp tục khóa thao tác khi đang lưu và ngăn cập nhật PWA khi đang mở. [Mã nguồn shadcn/ui](https://github.com/shadcn-ui/ui)

### Giao diện theo mẫu Stitch

#### Logo và thông tin ngân hàng dưới QR

- Thêm logo VietQR và NAPAS 247 gốc từ website NAPAS dưới các QR ngân hàng; ảnh xuất cũng có dải nhận diện.
- Hiện tên ngân hàng/người nhận, STK và nội dung thực có trong QR; giữ nguyên tài khoản, số tiền và nội dung mã hóa. QR cá nhân cuối màn Số dư tiếp tục thu gọn mặc định.
- Bảng chọn ngân hàng dùng logo ứng dụng từ API VietQR, có chữ viết tắt dự phòng khi ảnh lỗi. Giữ tìm kiếm, deeplink và quay lại xác nhận.

- TypeScript/build đạt; 4 ca luồng QR/chuyển tiền đạt, 2 ca chia sẻ và quay lại ngân hàng chạy lại sau thay logo gốc đạt. Vercel đạt 18 kiểm tra ở cả bản ứng viên và địa chỉ chính; đối chiếu hash hai file logo và tải logo ngân hàng thật. API và lịch bảo trì giữ nguyên.
- [QR với logo gốc](reports/2026-12-03-stitch-mobile/bank-details-original-logos.png) · [Logo ứng dụng ngân hàng](reports/2026-12-03-stitch-mobile/bank-picker-original-icons.png).

#### QR theo mẫu bổ sung

- Thu gọn mặc định đúng khối **QR nhận tiền của bạn ở cuối trang Số dư**. Nút QR nhận tiền đầu trang mở khối và cuộn tới đó; giữ thao tác thêm/đổi ảnh.
- Gợi ý chuyển tiền hiển thị thành từng dòng với **Chia sẻ QR**, mở đúng cặp và số tiền hiện tại; bấm phần tên/số tiền vẫn mở Chuyển khoản/Ghi nhận thay.
- QR chia sẻ là VietQR ngân hàng có sẵn số tiền như Chuyển trả. Ảnh xuất có tiêu đề, tên/ngày chuyến đi và thông tin khoản chuyển; kèm link ShareBill để xác nhận.
- QR mời có tiêu đề, tên chuyến, ngày, hạn dùng/lượt còn lại và hàng ba nút Chia sẻ ảnh / Tải ảnh / Chép link theo mẫu. Luồng tham gia, chuyển tiền, chứng minh và xác nhận giữ nguyên.

- TypeScript, build và 5 ca PWA đạt. Lượt hồi quy toàn bộ có 42 ca đạt, 4 ca cần chạy lại và 1 ca S18 bỏ qua; hai bộ chọn dòng số dư đã được cập nhật theo bố cục mới, hai lỗi timeout không lặp lại. Lượt cuối 8/8 ca liên quan đạt, gồm cả 4 ca đó. Vercel trước/sau phát hành đạt 16 kiểm tra mỗi lượt ở 320/390 px; API/lịch bảo trì giữ nguyên. Chưa thử điện thoại vật lý.
- [Khối QR cuối trang thu gọn](reports/2026-12-03-stitch-mobile/balance-compact-qr.png) · [Ảnh QR chia sẻ có tiêu đề](reports/2026-12-03-stitch-mobile/repayment-titled-qr.png).

#### Điều chỉnh màn Số dư sau phản hồi

- Màn Số dư trên điện thoại cuộn dọc theo trang, bỏ khung nội dung cuộn nhỏ bên dưới phần tóm tắt cố định.
- Thẻ số dư chỉ hiện trạng thái và số tiền; mở **Chi tiết số dư** khi cần xem đã ứng, phải chịu, đã chuyển và đã nhận.
- Tách hàng **Lịch sử / QR nhận tiền** khỏi tiêu đề, đưa **Chuyển trả** về phần khoản cần chuyển, đặt chia sẻ QR sau các khoản chuyển.
- Các thành viên hiện gọn tên, trạng thái và số dư; bấm từng dòng để mở phần phân tích. Giữ toàn bộ cách tính, quyền chuyển tiền, ảnh chứng minh và xác nhận như trước. Máy tính giữ bố cục hiện có.
- [Ảnh màn Số dư mới](reports/2026-12-03-stitch-mobile/balance-redesign.png) · [Chi tiết thành viên](reports/2026-12-03-stitch-mobile/balance-member-details.png).
- TypeScript/build đạt; 9 ca trình duyệt liên quan bố cục, phần chia, công nợ, chuyển một phần, đảo/hủy chuyển, QR và quyền thao tác đạt; 5 ca PWA đạt. Đã kiểm riêng trên Vercel ở 320/390 px và đối chiếu local tới 430/1280 px. Chưa thử trên điện thoại vật lý.

#### Bộ giao diện các màn hình

- Đã đọc 11 mẫu HTML trong `stitch_sharebill_mobile_app_redesign.zip` và dựng thành ảnh để đối chiếu. File đính kèm được dùng làm mẫu thiết kế; chức năng, dữ liệu và phân quyền tiếp tục theo ứng dụng hiện tại.
- Đã áp dụng nền `#F7FAF8`, thẻ trắng viền nhẹ, màu xanh ngọc, font Commissioner cho nội dung và Red Hat Display cho tiêu đề/số tiền; font được đóng gói cùng ứng dụng. Phần CSS mới chỉ áp dụng dưới 960 px.
- Đã chỉnh thẻ chuyến, tiêu đề có tên chuyến bấm được, tóm tắt chi tiêu hai cột, từng thẻ khoản chi, form người trả dạng ô và 6 danh mục có icon, thẻ lịch trình, số dư cá nhân kèm phân tích, thẻ thành viên, QR mời, trang thanh toán và bảng chọn ngân hàng từ đáy.
- Bộ lọc trên điện thoại đã thu gọn vào bảng từ đáy, có Áp dụng, Xóa lọc và bỏ từng điều kiện. Giữ ràng buộc Danh mục/Người trả và trạng thái theo API hiện có. Tìm kiếm toàn bộ dữ liệu API ở đợt 3 vẫn chưa triển khai; bản dùng API hiển thị nút mở bộ lọc, không hiển thị ô tìm kiếm không có tác dụng. Tìm kiếm ở chế độ dữ liệu local tiếp tục được giữ.
- Giữ các chức năng chia đều/nhập từng phần, hóa đơn, QR, chuyển tiền, xác nhận người nhận, quyền chủ chuyến/thành viên, bản nháp, ngoại tuyến và cập nhật PWA. Thứ tự bàn phím của các khối form và QR khớp với thứ tự hiển thị.
- Đã hoàn thiện riêng các màn phụ: đăng ký/quên mật khẩu, tạo chuyến, chi tiết/sửa khoản chi, lịch sử chuyển tiền, hoạt động, cài đặt, tài khoản, trợ giúp/báo lỗi, lời mời, quay lại thanh toán và các hộp thoại. Các thao tác trong menu Khác và Thông tin chuyến đi mở bằng bảng từ đáy.
- Đã chuyển đầy đủ giao diện quản trị sang shadcn/ui: đăng nhập, Tổng quan quản trị, Người dùng, Chuyến đi, Báo lỗi, Nhật ký và Hệ thống; gồm danh sách, chi tiết, bộ lọc, phân trang và hộp xác nhận. Bảng nhiều cột thành thẻ dọc trên điện thoại, giữ chức năng và quyền hiện có.
- Kiểm tra TypeScript và build production đạt. Lượt tổng có 45 ca trình duyệt đạt, 0 lỗi và 1 ca smoke bỏ qua trên máy chủ dev; 5 ca cập nhật PWA đạt. Đã kiểm tra luồng khóa/mở tài khoản (gửi tác vụ đồng bộ như cũ), tạm khóa/mở chuyến và xử lý báo lỗi quản trị. Vị trí bảng lọc/ngân hàng sát đáy đã có kiểm tra riêng để tránh lỗi chồng lớp.
- Đã xem 40 trạng thái người dùng và 6 mục quản trị, kiểm tra bổ sung ở 320/390/430/768/1280 px, không có tràn ngang. Chưa kiểm trên điện thoại vật lý. Tìm kiếm toàn bộ API tiếp tục là hạng mục đợt 3; phạm vi lần này là hoàn thiện giao diện và giữ chức năng hiện có.
- Ảnh đối chiếu: [giao diện người dùng](reports/2026-12-03-stitch-mobile/preview.png) · [quản trị](reports/2026-12-03-stitch-mobile/admin-preview.png). Bản Stitch đã lên Vercel; địa chỉ chính trả đúng mã phát hành và đã qua kiểm tra sau khi chuyển.

### Đợt 2 cho người dùng

- Đã làm nút thêm khoản chi nổi ở Chi tiêu, Số dư và Thành viên, kéo trong vùng an toàn và nhớ vị trí theo thiết bị. Menu Khác có chuyển sang trái và đặt lại bên phải. Nút ẩn khi mở biểu mẫu, hộp thoại, nhập liệu và trên chuyến chỉ đọc.
- Đã đổi lịch trình điện thoại sang chọn ngày trước, ngày sau, lịch và danh sách ngày có hoạt động. Bấm hoạt động để xem chi tiết, chủ chuyến sửa hoặc xóa bên trong. Giữ kiểm tra phiên bản khi có thay đổi từ thiết bị khác.
- Đã nâng vùng chạm và cỡ chữ ô nhập trên điện thoại, chuyển form khoản chi sang cuộn dọc của trang với nút Lưu ở đáy, thu gọn lựa chọn trạng thái lịch sử bằng dải cuộn riêng. Thẻ hướng dẫn giúp người mới chọn người trả, người chia và mời bạn, có thể mở lại trong Trợ giúp.
- Đã căn giữa QR, mở rộng vùng chọn ảnh và thêm tìm ngân hàng. QR nhận tiền ở Số dư và Thành viên tiếp tục dùng cùng bản ghi của người nhận trên máy chủ, đổi ở một màn được cập nhật khi tải lại màn còn lại.
- Đã phân biệt màu được nhận, cần trả, chờ xác nhận, cân bằng, chưa có chi phí, thiếu dữ liệu và đã hủy. Màu tóm tắt lịch sử đổi theo số dư, bổ sung màu Vé tham quan và Mua sắm, cùng nhãn trạng thái chuyến.
- Đã hoàn thành phần người dùng của đợt 2 trên bản local. Build frontend và TypeScript đạt. 5 ca cập nhật PWA đạt, gồm chờ hộp thoại shadcn đóng. Bộ trình duyệt có 44 ca, gồm 42 ca đạt trong lượt tổng và 1 ca smoke S18 bỏ qua ở máy chủ dev. Ca quản trị còn lại đã chạy riêng đạt sau khi sửa phần kiểm thử để chờ giao diện cập nhật xong khi đổi kích thước màn hình. Tổng cộng 43 ca trình duyệt đã được kiểm chứng đạt trên mã hiện tại.
- Đã sửa tình huống lệnh chuyển hướng từ link Tổng quan cũ chạy muộn khi người dùng đã chọn màn khác. Các lệnh chuyển tự động kiểm tra lại đường dẫn hiện tại trước khi áp dụng.
- Các màn quản trị đã chuyển sang shadcn/ui và thẻ dọc trên màn nhỏ trong đợt Stitch phía trên. Đợt 3 về tìm kiếm API tiếp tục theo phần bên dưới. Kiểm tra điện thoại vật lý còn mở.

### Đợt 1

Đã hoàn thành đợt 1 trên bản local. Kiểm tra TypeScript và build frontend đạt. Bộ kiểm thử trình duyệt có 41 ca đạt, 0 lỗi và 1 ca smoke S18 bỏ qua vì lượt chạy dùng máy chủ dev. Đã xem các màn điện thoại ở 320 px và 390 px, kiểm hồi quy tới 768 px, 960 px và 1280 px, cùng các trang quản trị sau đăng nhập. Nghiệm thu camera, bàn phím và ứng dụng ngân hàng trên điện thoại vật lý vẫn còn mở.

- Đã gỡ header và logo trên toàn bộ khung điện thoại, gồm trang quản trị. Đăng nhập được căn giữa, các nút đổi chuyến, trợ giúp, tải lại và đăng xuất có điểm vào mới.
- Đã chuyển điều hướng điện thoại sang Chi tiêu, Lịch trình, Số dư, Thành viên và Khác. Bấm tên chuyến để xem thông tin dạng đọc. Tổng chi và phần chi cá nhân xuất hiện trong Chi tiêu.
- Đã chuyển nút tạo chuyến xuống đáy. Tự mở chuyến duy nhất sau khi kiểm tra phân trang, có cờ danh sách cho Đổi chuyến. Tạo chuyến và link Tổng quan cũ mở đúng Chi tiêu trên điện thoại.
- Đã mở thẳng chuyến từ QR cho thành viên hiện tại. Người mới xác nhận tham gia một lần. QR mời có tên chuyến, hạn dùng, lượt còn lại và nút làm mới. Các lỗi lời mời tiếp tục hiển thị thông điệp hiện có từ API.
- Đã xử lý chuyển từ Chi tiêu sang Số dư khi ngoại tuyến và có dữ liệu đã lưu, thêm đường vào nháp khoản chi cho thiết bị tin cậy, giữ điểm quay lại của Trợ giúp.
- Đợt 2 được cập nhật trong mục riêng phía trên. Đợt 3 còn chờ triển khai.

## Các màn hình tại thời điểm khảo sát

| Nhóm màn hình | Quan sát trên bản local |
| --- | --- |
| Đăng nhập, đăng ký, quên mật khẩu | Có thanh ShareBill ở đầu trang và biểu tượng ví trong thẻ. Form nằm gần đầu màn hình. Link đổi giữa đăng nhập và đăng ký xuất hiện cả trên thanh đầu trang lẫn dưới form. |
| Chuyến đi của tôi | Có các trạng thái 0, 1, nhiều chuyến đang mở và danh sách đã chốt. Với đúng một chuyến, người dùng vẫn phải bấm thẻ để vào. Nút **Tạo chuyến đi** nằm cạnh tiêu đề. |
| Tạo chuyến đi | Form có tên chuyến, tên người tạo và nhóm ngày, địa điểm, múi giờ có thể mở. Nút gửi nằm ở cuối thẻ form, chưa bám đáy như form khoản chi. |
| Tổng quan | Là đích khi mở chuyến. Màn hình chứa tổng chi, **Phần chi của bạn**, số dư cá nhân, thẻ chuyến (địa điểm, ngày, trạng thái, ghi chú), mời bạn, lịch trình, khoản chi gần đây và gợi ý quyết toán. |
| Chi tiêu | Chỉ hiển thị tổng chi của chuyến (không có **Phần chi của bạn**), các khoản theo ngày và ba nhóm lọc hiển thị sẵn. Ở `<= 354 px`, Danh mục và Người trả xếp thành hai hàng. Khi dùng API phân trang, tổng chi theo ngày bị ẩn để tránh cộng thiếu và không có ô tìm kiếm. |
| Thêm, chi tiết và sửa khoản chi | Có người trả, người được chia, cách chia, hóa đơn và nút lưu ở đáy. Chi tiết mở được từ danh sách. Ở `<= 354 px`, nút thêm trên tiêu đề chỉ còn biểu tượng cộng. Trên màn hình nhỏ, `.money-screen` khóa `100dvh` làm vùng cuộn giữa bị ép hẹp khi mở bàn phím ảo; nhiều nút/ô chọn bị CSS thu nhỏ xuống 30–38 px và cỡ chữ ô nhập giảm xuống 13–14 px (dễ kích hoạt tự phóng to trên iOS Safari). |
| Số dư, lịch sử chuyển tiền | Số dương dùng xanh, số âm dùng hồng đỏ. Thẻ số dư ở Số dư dùng chung nền xanh nhạt cho nhiều trạng thái không âm; thẻ tóm tắt ở Lịch sử chuyển tiền (`.settlement-summary`) luôn tô chữ xanh kể cả khi **Còn cần trả**. Có danh sách gợi ý chuyển tiền, số dư từng người, QR nhận tiền và thanh `.four-segments` 4 tab bị bóp hẹp ở 320–390 px. |
| Thành viên, tài khoản truy cập | Nhóm mới (`group-equal`) hiển thị danh sách tài khoản truy cập với dòng mô tả phụ dài, không có tab người chia tiền hay số dư từng người như nhóm cũ (`per-expense`). Thẻ **QR nhận tiền của bạn** xuất hiện trùng ở cả Thành viên và Số dư. |
| Lịch trình | Chủ chuyến thấy Sửa và Xóa ngay trên từng dòng. Thành viên xem lịch và đề xuất điểm đến (khối đề xuất khá chật ở 320 px). Dải ngày cuộn ngang, đồng thời đã có ô chọn ngày. |
| Lời mời và QR mời | QR dẫn tới đường dẫn mời ngắn. Khách thấy yêu cầu đăng nhập, người mới thấy nút **Tham gia chuyến đi**, người đã tham gia vẫn thấy nút **Mở chuyến đi**. Sau thao tác, ứng dụng mở Tổng quan. Ảnh QR thử ở 390 px rộng 320 px; tiêu đề khối hiện là **Liên kết vừa tạo** (mất sau khi tải lại trang). API preview gom mọi lỗi hết hạn, hết lượt, thu hồi về một mã chung. |
| QR trả tiền và thanh toán | Có QR theo khoản chi hoặc theo số dư, trang thanh toán riêng, chọn ngân hàng, báo đã chuyển và xử lý link quay lại. `.payment-image` mặc định căn trái (trừ QR mời); `BankPicker` đổ tới 50 app lưới 2 cột không có ô tìm kiếm; `.payment-page-actions` chưa chừa vùng an toàn đáy; `PaymentImagePicker` dùng chung cho QR nhận tiền, báo chuyển tiền và trang thanh toán. |
| Hoạt động, Cài đặt chuyến đi | Hoạt động có màn riêng. Cài đặt chứa form thông tin chuyến (bị khóa xám với thành viên thường), đường dẫn quản lý, báo lỗi và thao tác chốt hoặc mở lại. Nút quay lại hiện trỏ về Tổng quan. |
| Tài khoản, Trợ giúp | Có thông tin cá nhân, đăng xuất, tin cậy thiết bị, gửi và tra cứu báo lỗi. Có màn báo lỗi chung, báo lỗi kèm chuyến và chi tiết báo lỗi; nút quay lại ở Trợ giúp trỏ cứng về Tài khoản hoặc Cài đặt. |
| Quản trị | Có màn đăng nhập riêng tại `/admin/`. Có thanh header chứa nút Đăng xuất, 6 tab `.admin-nav` cuộn ngang và bảng `.admin-table` 4–5 cột cuộn ngang trên màn nhỏ. |

## Bố cục và điều hướng đề xuất

- **Mọi màn hình điện thoại (`<= 959 px`)** — Gỡ toàn bộ thanh header hiện tại (`.app-header`), gồm biểu tượng và chữ ShareBill trong logo, breadcrumb và cụm nút trên cùng. Phạm vi gồm xác thực, danh sách và form tạo chuyến, các màn trong chuyến, tài khoản, trợ giúp, lời mời, thanh toán, quay lại thanh toán và quản trị. Cộng `env(safe-area-inset-top, 0px)` cho `PageTitle` và khối thông báo đầu trang (`workspace-notice`) để nội dung không chạm vùng khuyết tai thỏ hoặc đè lên nhau khi cuộn.
- **Xác thực và trang công khai** — Căn giữa khối đăng nhập, đăng ký và quên mật khẩu; giữ nhãn các ô nhập căn trái; đặt link qua lại dưới form; khi bàn phím mở, form cuộn tới nút gửi không bị che. Trên `#thanh-toan` (`PaymentPage`), `#quay-lai-thanh-toan` (`PaymentReturnPage` khi thiếu/hết hạn) và `#tham-gia` (khi link không còn sử dụng được), luôn giữ nút/link **Về ShareBill / Đăng nhập** hoặc **Danh sách chuyến** để không bị kẹt màn hình sau khi gỡ header.
- **Quản trị (`/admin/`)** — Gỡ header và logo `ShareBill · Quản trị` trên điện thoại. Giữ dải 6 tab `.admin-nav`, nhưng **không trộn nút Đăng xuất vào dải tab cuộn ngang**; đặt **Đăng xuất** ở hàng tiêu đề hoặc khối cuối trang (có xác nhận). Màn đăng nhập quản trị giữ đường về ứng dụng. Chuyển `.admin-table` 4–5 cột sang dạng thẻ dọc ở `<= 599 px` để đọc không cần kéo ngang.
- **Danh sách chuyến, Tạo chuyến, Tài khoản và Trợ giúp** — Giữ tiêu đề **Chuyến đi của tôi**, chuyển bộ lọc **Đang mở / Đã chốt** ngay bên dưới. Mỗi thẻ ưu tiên tên chuyến, trạng thái, ngày và địa điểm, sau đó tới số người và tổng chi. Đặt **Tạo chuyến đi** ở thanh thao tác dưới cùng (có chừa `safe-area-inset-bottom`). Đặt lối vào **Tài khoản**, **Trợ giúp** và nút **Làm mới** (trên Danh sách chuyến và Trợ giúp, vì các màn này không có `bottom-nav` hay menu Khác) ở hàng tiêu đề `PageTitle` dạng nút chạm ≥ 44 × 44 px. Nút gửi form **Tạo chuyến đi** dùng thanh đáy `.form-action`, đặt thông báo lỗi phía trên thanh đáy. Nút quay lại ở `HelpDesk` quay về đúng màn đã mở vào (`#chuyen-di`, `#tai-khoan`, `#cai-dat` hoặc trong chuyến).
- **Trong chuyến đi** — Mở vào **Chi tiêu**. Thanh dưới gồm **Chi tiêu · Lịch trình · Số dư · Thành viên · Khác**. Tên chuyến xuất hiện cạnh tiêu đề kèm nhãn trạng thái (**Đang mở** / **Đã chốt** / **Tạm khóa**), là điểm bấm mở bảng/màn **Thông tin chuyến đi** dạng đọc (hiển thị địa điểm, ngày, múi giờ, ghi chú, số người; chủ chuyến có nút đi tới **Cài đặt chuyến đi** — tách khỏi form chỉnh sửa để thành viên thường không thấy toàn ô nhập bị khóa). Đặt **Đổi chuyến** (dẫn tới `#chuyen-di?list=1`), **Hoạt động**, **Cài đặt chuyến đi**, **Tài khoản**, **Trợ giúp** và **Tải lại** trong **Khác** (đồng thời giữ **Tải lại** ngay cạnh lỗi đọc dữ liệu). Cập nhật nút quay lại của **Hoạt động**, **Lịch trình** và **Cài đặt** để không trỏ về `tong-quan`.
- **Sau khi bỏ Tổng quan và chế độ Ngoại tuyến** — Đưa **Tổng chi tiêu** và **Phần chi của bạn** (`owedMinor`) cùng danh sách khoản chi về **Chi tiêu**, **Số dư cá nhân** và **Gợi ý quyết toán** về **Số dư**, **Mời bạn** về **Thành viên**. Màn Chi tiêu rỗng đưa ra bước đầu tiên phù hợp. Đường dẫn `tong-quan` cũ trên điện thoại chuyển hướng bằng `replaceRoute` sang `chi-tieu` của đúng chuyến. Do `saveTripSnapshot` hiện chỉ lưu `TripOverview` (chưa lưu danh sách khoản chi), khi mở chuyến bằng dữ liệu ngoại tuyến trên PWA tin cậy, tự chuyển đích sang **Số dư** (hoặc hiển thị thẻ tóm tắt tổng chi/phần của bạn kèm nút sang **Số dư** và **Thêm khoản chi (nháp)**), đồng thời mở rộng allowlist ngoại tuyến để tránh rơi vào màn chặn cần kết nối mạng.

## Đề xuất theo 14 ghi chú

| # | Hạng mục | Thay đổi và tiêu chí nghiệm thu trên điện thoại |
| --- | --- | --- |
| 1 | Bấm hoặc quét QR vào chuyến | Ảnh QR mời và link bên dưới cùng dẫn tới một URL. Sau khi kiểm tra quyền, thành viên hiện tại dùng `replaceRoute` vào thẳng Chi tiêu của chuyến (tránh kẹt nút Back). Khách đăng nhập xong quay lại đúng lời mời. Người chưa là thành viên thấy thông tin chuyến và xác nhận một lần, sau đó vào thẳng Chi tiêu. Lời mời hết hạn, hết lượt hoặc đã thu hồi hiển thị lý do (dùng thông điệp thống nhất từ API `INVITE_UNAVAILABLE` hoặc mở rộng `POST /invites/preview` phân biệt từng lý do và trạng thái `409 MEMBERSHIP_REMOVED` nếu bị gỡ quyền) kèm đường về danh sách hoặc đăng nhập. |
| 2 | Tiêu đề QR | Đặt tiêu đề **QR mời tham gia chuyến đi** (tránh trùng tên màn **Thông tin chuyến đi**) ngay trên QR mời, kèm tên chuyến, hạn dùng, số lượt còn lại nếu đã tải được và nút làm mới trạng thái lượt còn lại. Tiêu đề nằm trên màn hình chia sẻ; tệp PNG tải xuống giữ mã vuông và vùng trắng để quét. |
| 3 | Bỏ header và logo trên mọi màn hình điện thoại | Gỡ `.app-header` và logo ví trùng trên khung điện thoại (`<= 959 px`) cho tất cả màn công khai, sau đăng nhập và quản trị. Giữ tiêu đề riêng, cộng vùng an toàn đỉnh (`safe-area-inset-top`), và giữ các nút thay thế cho đổi chuyến, hoạt động, tài khoản, trợ giúp, tải lại, về ứng dụng và đăng xuất quản trị. |
| 4 | Tạo chuyến đi xuống footer | Đưa nút ở danh sách vào thanh đáy có chừa vùng an toàn đáy. Ở danh sách rỗng, phần hướng dẫn dẫn tới cùng thao tác. Ở form tạo chuyến, nút gửi dùng `.form-action` luôn tới được khi nhập liệu và không che lỗi cuối form. |
| 5 | Bố trí lại chuyến đi | Dùng thẻ một cột, tên chuyến và trạng thái dễ quét. Giữ **Đang mở / Đã chốt**. Khi đã vào chuyến, điều hướng các việc chính bằng thanh dưới. Địa điểm, ngày, múi giờ, ghi chú và trạng thái xem ở **Thông tin chuyến đi** khi bấm tên chuyến; mời bạn có điểm vào ở **Thành viên**. |
| 6 | Một chuyến thì vào ngay | Tự mở Chi tiêu bằng `replaceRoute` khi vừa đăng nhập xong hoặc mở trang chính mặc định (`#` / `#chuyen-di` không có cờ danh sách), sau khi xác nhận hết phân trang `GET /trips` chỉ có đúng một chuyến đang mở, truy cập được và không tạm khóa. Hiện trạng thái chờ chuyển hướng để không nháy màn danh sách. Với 0, 2+ chuyến hoặc chuyến duy nhất đã chốt/tạm khóa, giữ danh sách. **Đổi chuyến** (`#chuyen-di?list=1`), link sâu, lời mời và link thanh toán luôn đi đúng đích riêng. |
| 7 | Nút thêm khoản chi di chuyển được | Dùng nút nổi **+** có tên trợ năng **Thêm khoản chi**, mặc định ở góc dưới bên phải phía trên thanh điều hướng. Chỉ hiển thị ở các tab **Chi tiêu, Số dư, Thành viên** khi chuyến cho phép ghi (ẩn ở **Lịch trình** để tránh nhầm với *Thêm hoạt động*, ẩn ở các màn con/form/chi tiết/cài đặt và khi chỉ đọc). Kéo trong vùng nội dung an toàn với ngưỡng phân biệt chạm/kéo, lưu vị trí theo thiết bị, có nút đặt lại và chuyển bên dễ tìm (trong menu Khác/Cài đặt hoặc nhấn giữ nút). Tăng đệm đáy `.main` để nút không che nội dung, tránh thanh điều hướng, nút lưu, bàn phím và hộp thoại. |
| 8 | Bỏ Tổng quan | Bỏ tab và màn Tổng quan khỏi luồng điện thoại; giữ **Tổng chi tiêu** và **Phần chi của bạn** ở **Chi tiêu**. Đường dẫn cũ tự chuyển sang Chi tiêu. Khi PWA tin cậy chạy ngoại tuyến (`offlineCache` chỉ có tổng chi và số dư), chuyển sang **Số dư** (hoặc màn tóm tắt Chi tiêu không cần danh sách khoản chi) và giữ đường vào nháp khoản chi. |
| 9 | Lịch trình gọn, sửa và xóa ở bên trong | Bấm một hoạt động để mở chi tiết giờ, địa điểm và ghi chú. Chỉ chủ chuyến có quyền mới thấy **Sửa** và **Xóa** trong chi tiết (Xóa có xác nhận). Bỏ dải ngày cuộn ngang, thay bằng bộ chọn ngày gọn gồm **Ngày trước / Ngày sau** (nhảy qua các ngày có hoạt động hoặc kèm danh sách nhảy nhanh ngày có lịch để hỗ trợ chuyến dài và chuyến chưa chọn ngày) cùng `<input type="date">`. Thu gọn form/nút **Đề xuất điểm đến** ở 320 px. Giữ ngày đã chọn trên URL khi đóng chi tiết, tải lại hoặc mở link. |
| 10 | Căn giữa QR, mở rộng chọn ảnh & BankPicker | Căn giữa `.payment-image`, `.transfer-qr`, `.invite-qr` và chữ/nút bên dưới trong cả thẻ và hộp thoại. Kiểm lại QR với link dài ở 320 px (cho hai nút chia sẻ/tải xuống dòng linh hoạt nếu chật). Mở rộng vùng chạm chọn ảnh trên `PaymentImagePicker` (dùng chung cho QR nhận tiền, báo chuyển tiền và trang thanh toán) thay vì ưu tiên kéo-thả trên điện thoại. Thêm ô **tìm kiếm ngân hàng** trong `BankPicker`, cộng `var(--safe-bottom)` cho thanh nút trang thanh toán. |
| 11 | Màu số dư | Dùng bảng màu ngữ nghĩa riêng cho từng trạng thái: **Được nhận**, **Cần trả**, **Chờ xác nhận**, **Đã cân bằng**, **Chưa có chi phí phải chịu** (khác nền/viền với Đã cân bằng), **Chưa đủ dữ liệu / chưa liên kết** và **Đã hủy**. Áp dụng đồng nhất ở thẻ hero **Số dư**, thẻ tóm tắt **Lịch sử chuyển tiền** (`.settlement-summary` phải đổi màu khi `net < 0`), từng thành viên và lịch sử. Khi dữ liệu thiếu hoặc đang tải, dùng nhãn tương ứng thay cho số 0. |
| 12 | Tìm kiếm và thu gọn bộ lọc | Dùng một hàng **Tìm khoản chi** và nút **Lọc**. Danh mục, Người trả và Trạng thái mở trong bảng từ đáy có **Áp dụng**, **Xóa lọc** và số lọc đang bật; giữ `q`, `category`, `payer`, `status` trong URL. Thể hiện rõ ràng buộc API: **Danh mục** và **Người trả** loại trừ nhau, và khi chọn một trong hai thì **Trạng thái** tự chuyển/khóa về `Có hiệu lực` hoặc `Đã hủy` (chặn gửi `status=all` gây lỗi `422`). Giữ ẩn tổng theo ngày khi phân trang API. Mở rộng backend (trường tìm kiếm chuẩn hóa trên khoản chi, ánh xạ tên người trả khi đổi tên thành viên, backfill và index Firestore) để tìm có dấu/không dấu nhất quán trên toàn bộ dữ liệu tới 2.000 khoản chi. |
| 13 | Gợi ý cho người mới | Khi chưa có chuyến, gợi ý tạo chuyến hoặc mở link mời. Khi chuyến mới trống hoặc chỉ có 1 người, gợi ý **Mời bạn** song song với **Thêm khoản chi đầu tiên** kèm giải thích ngắn về người trả, người được chia ngay cạnh form. Thành viên nhận lời mời thấy bước tiếp theo phù hợp với khoản chi và số dư của mình. Gợi ý có thể đóng và mở lại từ Trợ giúp. |
| 14 | Màu sắc để phân biệt | Dùng màu thương hiệu cho nút chính và tab đang chọn. Bổ sung đủ CSS màu cho cả 6 danh mục API (thêm `tickets` Vé tham quan và `shopping` Mua sắm đang thiếu trong `globals.css`). Dùng màu và chữ riêng cho trạng thái chuyến (**Đang mở**, **Đã chốt**, **Tạm khóa**), khoản đã hủy và thao tác nguy hiểm ở vị trí có nhãn. |

## Chuẩn hóa CSS và màn hình phụ trên điện thoại

- **Vùng chạm và chống tự phóng to trên iOS:** Gỡ các rule trong `@media (max-width: 959px)` và `(max-width: 599px)` của [globals.css](../fe/src/app/globals.css) đang thu nhỏ vùng bấm xuống 30–42 px (`.icon-button`, `.back`, `.primary-button`, `.secondary-button`, `.compact`, `.pill`, `.segmented button`, `.text-button`, `.payer-option`, `.split-row label`); bảo đảm tối thiểu `44 × 44 px`. Giữ `font-size >= 16px` cho mọi `<input>`, `<select>`, `<textarea>` (sửa các rule `12.5px–14px` ở form, bộ lọc và `.split-input`) để iOS Safari không tự zoom trang khi chạm nhập liệu.
- **Ổn định bố cục khi mở bàn phím ảo:** Không để `@media (max-height: 420px)` chuyển đột ngột sang chế độ cuộn khác khi bàn phím ảo Android thu nhỏ chiều cao khung nhìn; trên màn hình form nhập khoản chi (`ExpenseForm`), tránh ghim cứng khối `.money-fixed` quá cao làm hẹp vùng cuộn `.money-scroll`, và thu gọn khối `conflict` / `savedDraft` ở 320–390 px.
- **Lịch sử chuyển tiền và Thành viên:** Sửa `.four-segments` (`Chờ xác nhận · Đã xác nhận · Đã hủy · Đã hủy hiệu lực`) ở 320–390 px cho cuộn ngang hoặc pill gọn thay vì bóp 4 cột đều gây gãy chữ. Làm gọn dòng mô tả phụ ở `MemberAccounts` (`group-equal`) và thống nhất đặt thẻ **QR nhận tiền của bạn** (`PaymentQrCard`) ở một vị trí chính hoặc đồng bộ rõ giữa **Số dư** và **Thành viên**.

## Màu đề xuất

| Trạng thái / Danh mục | Chữ / nền | Cách nhận biết |
| --- | --- | --- |
| Được nhận | `#056848` / `#E6F6F1` | Nhãn **Được nhận**, số dương và biểu tượng hướng vào |
| Cần trả | `#A6364D` / `#FFF0F2` | Nhãn **Cần trả**, số âm hoặc biểu tượng hướng ra |
| Chờ xác nhận | `#855100` / `#FFF4D8` | Nhãn **Chờ xác nhận** và biểu tượng đồng hồ |
| Đã cân bằng | `#475569` / `#F1F5F9` | Nhãn **Đã cân bằng**, dấu kiểm và **0đ** sau khi đủ dữ liệu |
| Chưa có chi phí phải chịu | `#334155` / `#FFFFFF` (viền nét đứt `#CBD5E1`) | Nhãn **Chưa có chi phí phải chịu**, biểu tượng danh sách rỗng |
| Chưa đủ dữ liệu hoặc chưa liên kết | `#1D6492` / `#EAF5FF` | Nhãn theo tình huống, kèm **Tải lại** hoặc đường vào Thành viên |
| Đã chốt / Đã hủy (`void`, `cancelled`) | `#475569` / `#E2E8F0` | Nhãn **Đã chốt**, **Đã hủy** hoặc **Đã hủy hiệu lực** |
| Tạm khóa / Cảnh báo nguy hiểm | `#991B1B` / `#FEE2E2` | Nhãn **Tạm khóa** hoặc nút xác nhận thao tác nguy hiểm |
| Nút chính và tab đang chọn | `#FFFFFF` / `#006C62` | Dùng thêm độ đậm, nền hoặc chỉ báo tab đang chọn |
| Danh mục chi tiêu (6 nhóm API) | Lưu trú `#1E5C91` / `#E5EFFB` · Ăn uống `#9A3412` / `#FFF0DF` · Di chuyển `#4B567D` / `#E9EDF8` · Vé tham quan `#5B21B6` / `#F3E8FF` · Mua sắm `#9D174D` / `#FCE7F3` · Khác `#056848` / `#E8F6EF` | Mỗi nhóm có icon và nhãn riêng; bổ sung CSS cho `tickets` và `shopping` |

Mọi cặp chữ và nền trong bảng đều đạt tỷ lệ tương phản WCAG tính được từ 5,78:1 trở lên. Duy trì nhãn và icon để phân biệt được khi chỉ nhìn thang xám.

## Thứ tự triển khai

### Đợt 1 — Điều hướng, khung điện thoại và màn hình vào chuyến

1. Gỡ `.app-header` và logo trên điện thoại (`<= 959 px`) trong `WorkspaceShell` và `AdminWorkspace`; xử lý `safe-area-inset-top`, thêm nút về Đăng nhập/Danh sách trên các màn lỗi công khai và nút Tài khoản / Trợ giúp / Làm mới ở tiêu đề Danh sách chuyến; đặt Đăng xuất quản trị tách khỏi `.admin-nav`, sửa nút Back của `HelpDesk`.
2. Chuyển đích mặc định khi chọn, tạo hoặc vào chuyến từ lời mời sang **Chi tiêu**. Tách `#chuyen-di?list=1` cho **Đổi chuyến** để tránh vòng lặp redirect, dùng `replaceRoute` khi tự mở chuyến duy nhất sau khi đã kiểm tra hết phân trang `GET /trips` không lỗi. Đưa **Tạo chuyến đi** xuống thanh đáy.
3. Bỏ màn Tổng quan trên điện thoại: đưa **Tổng chi tiêu** và **Phần chi của bạn** về Chi tiêu, bổ sung nhãn trạng thái chuyến và bảng **Thông tin chuyến đi** khi bấm tên chuyến; cập nhật link `tong-quan` cũ và nút Back các màn con; xử lý luồng ngoại tuyến (`offlineCache`) khi thiếu danh sách khoản chi.
4. Cập nhật màn QR mời: đổi tiêu đề sang **QR mời tham gia chuyến đi**, hiện lượt còn lại và nút làm mới; dùng `replaceRoute` cho thành viên đã tham gia; chốt hiển thị/API lý do lời mời không dùng được và `MEMBERSHIP_REMOVED`.
5. Cập nhật các ca kiểm thử trình duyệt liên quan đến header, Tổng quan và điều hướng trong `fe/test/workspace.test.mjs`.

### Đợt 2 — Thao tác một tay, CSS nền tảng và các màn hình trong chuyến

1. Sửa CSS nền tảng trên mobile trong `globals.css`: chuẩn hóa vùng chạm `>= 44 px`, giữ `font-size >= 16px` cho `input/select/textarea`, xử lý `100dvh` và `@media (max-height: 420px)` khi mở bàn phím ảo, tối ưu khoảng trống `ExpenseForm` (`conflict`, `savedDraft`), sửa `.four-segments` ở Lịch sử chuyển tiền và chuyển `.admin-table` sang dạng thẻ trên màn nhỏ.
2. Làm nút thêm khoản chi nổi di chuyển được ở các tab Chi tiêu, Số dư, Thành viên (ẩn ở Lịch trình và màn chỉ đọc/form/chi tiết), có ngưỡng chạm-kéo, vị trí đặt lại/đổi bên và đệm đáy chống che nút.
3. Làm chi tiết hoạt động lịch trình, chuyển Sửa và Xóa vào bên trong (giữ kiểm tra phiên bản và quyền chủ chuyến), thay dải ngày cuộn ngang bằng bộ chọn ngày Trước/Sau có nhận biết ngày có hoạt động + lịch, thu gọn Đề xuất điểm đến ở 320 px.
4. Căn giữa QR mời/trả tiền/nhận tiền, mở rộng vùng chạm `PaymentImagePicker`, thêm ô tìm kiếm ngân hàng trong `BankPicker`, cộng `safe-area-inset-bottom` cho `PaymentPage`, thu gọn mô tả `MemberAccounts` và xử lý trùng lặp `PaymentQrCard`.
5. Đồng bộ bảng màu ngữ nghĩa (tách Đã cân bằng vs Chưa có chi phí, sửa `.settlement-summary`, bổ sung `tickets` và `shopping`), bổ sung gợi ý theo trạng thái rỗng và cập nhật `fe/test/workspace.test.mjs`.

### Đợt 3 — Bộ lọc và tìm kiếm theo dữ liệu API

1. Thu gọn bộ lọc vào bảng từ đáy (`category`, `payer`, `status` lưu trong URL). Thể hiện rõ ràng buộc loại trừ giữa **Danh mục** và **Người trả** và tự chuyển/khóa **Trạng thái** khỏi `Tất cả` khi có một trong hai bộ lọc đó để khớp API (`422 UNSUPPORTED_FILTERS`).
2. Thiết kế và bổ sung tìm kiếm ở Backend & Frontend theo tên khoản và người trả (tiếng Việt có dấu hoặc không dấu, giữ `q` trong URL): lưu/cập nhật khóa tìm kiếm chuẩn hóa trên khoản chi, xử lý ánh xạ `participantId` khi đổi tên thành viên, backfill dữ liệu cũ và bổ sung index Firestore trong `be/firestore.indexes.json` để truy vấn và phân trang nhất quán tới 2.000 khoản chi.
3. Kiểm tra và bổ sung test cho trạng thái tải, lỗi, không tìm thấy kết quả, xóa từng lọc, tên người trùng, đổi tên người trả và tìm kiếm sau khi sửa khoản chi.

## Kiểm tra nghiệm thu

- **Header, logo và điều hướng** — Mở đủ các màn ở bảng khảo sát gồm lời mời, thanh toán, quay lại thanh toán và quản trị ở `<= 959 px`. Xác nhận `.app-header` và logo đã gỡ, nội dung bắt đầu dưới `safe-area-inset-top`, desktop `>= 960 px` giữ nguyên sidebar/header, các nút quay lại, làm mới, tài khoản, trợ giúp và đăng xuất hoạt động đúng.
- **Điện thoại 320 × 568, 360 × 800, 390 × 844 và 430 × 932** — Kiểm tên chuyến dài, chữ phóng to, mọi nút/ô chọn có vùng chạm `>= 44 px`, `input/select/textarea >= 16 px` không gây zoom trên iOS, vùng an toàn đáy và xoay ngang. Kiểm tra nhập `ExpenseForm` và `CreateTrip` khi bàn phím ảo mở không bị nhảy layout hay che lỗi cuối form.
- **Điều hướng 1 chuyến, Tổng quan cũ và lời mời** — Kiểm 0, 1, 2+ chuyến (bao gồm nhiều trang chuyến đã chốt), chuyến đã chốt/tạm khóa, bấm **Đổi chuyến** không bị nhảy ngược lại, nút Back không kẹt vòng lặp, tải lại trang, link `tong-quan` cũ, link sâu và QR mời cho khách, người mới, người bị gỡ quyền, thành viên hiện tại. Giải mã ảnh QR ở các kích thước xuất và đối chiếu với URL nút bấm.
- **Khoản chi, lịch trình, số dư và màu sắc** — Kiểm khôi phục bộ lọc và từ khóa khi quay về danh sách, tìm kiếm sau khi đổi tên thành viên, kéo nút rồi chạm, chủ chuyến và thành viên trong lịch trình, nhảy ngày ở chuyến dài/chưa chọn ngày, phân biệt màu số dư (`Đã cân bằng` vs `Chưa có chi phí phải chịu`, `.settlement-summary` âm/dương, đủ 6 danh mục và trạng thái chuyến/hủy).
- **QR thanh toán, BankPicker và PWA** — Kiểm tìm kiếm ngân hàng trong `BankPicker`, căn giữa QR trên 320 px, quay lại từ ứng dụng ngân hàng, ảnh chọn từ thư viện trên `PaymentImagePicker`, mở PWA tin cậy khi mất mạng (không bị chặn màn hình dù chưa có danh sách khoản chi), soạn nháp và đồng bộ khi có mạng.
- **Giới hạn khảo sát hiện tại** — Giao diện đã được xem trên Chrome giả lập điện thoại. Quét từ camera, vùng an toàn iOS, hành vi không tự zoom của Safari, bàn phím thật Android/iOS và ứng dụng ngân hàng cần kiểm trên điện thoại vật lý.

## Điểm vào mã nguồn

- [Khung và thanh điều hướng](../fe/src/workspace-shell.tsx) · [Màn xác thực, danh sách và tạo chuyến](../fe/src/screens.tsx) · [Điều phối màn hình và lời mời](../fe/src/connected-workspace.tsx) · [Định tuyến theo chuyến](../fe/src/workspace-route.ts) · [Quản trị](../fe/src/admin-workspace.tsx)
- [Chi tiêu, Số dư và Lịch sử chuyển tiền](../fe/src/dashboard.tsx) · [Form và chi tiết khoản chi](../fe/src/expense.tsx) · [Lịch trình và Cài đặt](../fe/src/trip.tsx) · [Thành viên](../fe/src/members.tsx) · [Trợ giúp](../fe/src/api-support.tsx)
- [Quản lý lời mời](../fe/src/api-trip-screens.tsx) · [QR mời](../fe/src/invite-share.tsx) · [Tạo và chia sẻ ảnh QR](../fe/src/qr-share.tsx) · [Ảnh QR nhận tiền & picker](../fe/src/payments.tsx) · [Trang thanh toán](../fe/src/payment-page.tsx) · [Chọn ngân hàng](../fe/src/bank-picker.tsx)
- [Lưu trữ ngoại tuyến](../fe/src/private-device.ts) · [CSS giao diện](../fe/src/app/globals.css) · [Kiểm thử trình duyệt](../fe/test/workspace.test.mjs)
- [Cấu hình shadcn/ui](../fe/components.json) · [Nút dùng chung](../fe/src/components/ui/button.tsx) · [Hộp thoại](../fe/src/components/ui/dialog.tsx) · [Nút thêm khoản chi nổi](../fe/src/floating-expense.tsx) · [Hướng dẫn bắt đầu](../fe/src/start-guide.tsx)
- [Truy vấn chuyến, chi tiêu và phân trang](../be/src/read-routes.ts) · [Ghi chuyến và khoản chi](../be/src/routes.ts) · [Dịch vụ lời mời](../be/src/services/invites.ts) · [Chỉ mục Firestore](../be/firestore.indexes.json)
