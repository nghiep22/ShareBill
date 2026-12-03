# QR nhận tiền và ảnh chuyển khoản

**26/11/2026:** QR trong **Chi tiết khoản chi** dùng phần chia của chính khoản đó; QR ở **Số dư** dùng công nợ còn lại toàn chuyến. QR theo khoản chưa trừ các lượt đã chuyển, có hướng dẫn kiểm Số dư trước khi trả. [Chọn người, số tiền từng phần và ví dụ](EXPENSE_SHARING.md).

Luồng nằm trong **Số dư & quyết toán** và **Lịch sử chuyển tiền**. QR nhận tiền cũng có thể cập nhật từ **Thành viên & phân quyền**.

1. Mỗi tài khoản đã liên kết thành viên tải ảnh QR ngân hàng của mình lên, xem lại rồi bấm **Lưu QR nhận tiền**. QR được quản lý riêng trong từng nhóm; chỉ chính tài khoản đó được sửa.
2. Người cần trả bấm **Chuyển khoản** ở gợi ý của mình. Hộp thoại hiện **Số tiền cần chuyển** và tên hai người ngay trước QR, điền sẵn số tiền vào ô ghi nhận, kể cả khi chọn **Chuyển trả**. Xem QR người nhận, kiểm tra tài khoản và thực hiện chuyển bằng ứng dụng ngân hàng. Nếu chưa có QR, liên hệ người nhận để lấy thông tin.
3. Chọn số tiền đã chuyển, tải ảnh giao dịch thành công và bấm **Gửi báo đã chuyển khoản** ở cuối cửa sổ. Nút luôn hiện bên ngoài vùng cuộn ảnh; cần thêm bill trước khi gửi. Ứng dụng lưu giao dịch ở trạng thái **Chờ xác nhận**, chưa giảm công nợ.
4. Người nhận mở **Lịch sử chuyển tiền → Chờ xác nhận → Xem ảnh chuyển khoản**, kiểm tra tài khoản thực nhận rồi bấm **Xác nhận đã nhận tiền**. Công nợ, số đã chuyển và đã nhận cập nhật nguyên tử đúng một lần.
5. Ảnh và giao dịch vẫn xem lại được sau khi xác nhận hoặc hủy. Người chuyển có thể hủy báo chuyển đang chờ nếu gửi nhầm.

**Phân biệt công nợ và khoản chuyển:** số **Còn được nhận / Còn cần trả** trong lịch sử là tổng công nợ hiện tại, sau các giao dịch đã xác nhận. Số tiền trên một khoản chờ là số đã nhập lúc tạo khoản đó, không tự đổi theo công nợ mới. Hộp xác nhận hiện riêng **Số tiền xác nhận cho khoản này** và ngày ghi nhận. Trả một phần chỉ giảm đúng số đã ghi nhận; khoản nhập sai cần hủy và ghi nhận lại theo giao dịch thực tế.

Trong **Thành viên & phân quyền**, thẻ **QR nhận tiền của bạn** nằm ngay dưới tiêu đề trang, trước phần Quyền trong chuyến. Trên môi trường Vercel, ảnh dùng kho Blob riêng tư trong gói Hobby; xem cấu hình và kiểm thử kho thật trong [RECEIPTS.md](RECEIPTS.md).

Ảnh là bằng chứng do người dùng cung cấp. Ứng dụng không tự chuyển tiền hay kiểm chứng giao dịch với ngân hàng.

## Chia sẻ QR qua Zalo

Trên điện thoại, trong **Số dư**, bấm **Chia sẻ QR** ở đúng dòng gợi ý. Máy tính và **Chi tiết khoản chi** giữ nút **Chia sẻ ảnh QR**, rồi chọn **Tạo QR cho [tên người trả]**. Ảnh từ **Số dư** dùng công nợ toàn chuyến. Ảnh từ **Chi tiết khoản chi** dùng phần chia của khoản đó. Cặp đang chờ xác nhận cần xử lý khoản cũ trước khi tạo QR yêu cầu chuyển thêm.

Ảnh PNG rộng 768 px có tiêu đề Thanh toán chuyến đi, tên/ngày chuyến, người chuyển/nhận, số tiền và tài khoản ngân hàng. QR trong ảnh là VietQR được gắn đúng số tiền theo cùng cách Chuyển trả. **Chia sẻ ảnh** gửi PNG kèm link thanh toán; **Tải ảnh QR** lưu ảnh để gửi thủ công; **Chép link** sao chép link ShareBill để quay lại xác nhận. Ảnh là bản chụp khi tạo; mở link để kiểm lại công nợ trước khi trả.

Link mới dùng `/#p/<mã-22-ký-tự>`. Mã ngắn ngẫu nhiên được lưu theo SHA-256 trong `paymentLinkTokens` và trỏ tới token có chữ ký gốc. Cùng thời hạn và các kiểm tra quyền/QR/công nợ được áp dụng cho cả hai mã. Link cũ `/#thanh-toan/<token>` vẫn mở được.

Người nhận quét ảnh bằng camera hoặc Zalo để xem ngay người chuyển, người nhận, số tiền và QR ngân hàng. **Chuyển tiền** mở danh sách ứng dụng ngân hàng qua VietQR Deeplink. Khả năng điền sẵn phụ thuộc ứng dụng ngân hàng hỗ trợ. **Xác nhận đã chuyển** yêu cầu đăng nhập bằng tài khoản liên kết người chuyển, đính kèm ảnh giao dịch và gửi khoản chờ người nhận xác nhận. Luồng đăng nhập giữ trang thanh toán qua tải lại và quên mật khẩu. [Công nghệ và các hàm QR](QR_SHARING.md).

Liên kết thanh toán có chữ ký riêng, hết hạn sau 7 ngày và được kiểm quyền, công nợ, trạng thái nhóm cùng QR hiện tại khi mở. Trang cập nhật số tiền tối đa theo công nợ còn lại. Thay QR nhận tiền làm liên kết cũ hết hiệu lực. Trang lấy ảnh qua URL xem có hạn, đọc QR, kiểm CRC và tạo QR ngân hàng có số tiền ngay trong trình duyệt. Khoản đang chờ hoặc đã cân bằng hiện trạng thái tương ứng.

Danh sách ứng dụng và mã ngân hàng lấy từ VietQR. Chỉ khi người dùng chọn ngân hàng, trình duyệt mở `dl.vietqr.io` trong cùng tab với tài khoản nhận, ngân hàng nhận, số tiền và nội dung để giữ phiên đăng nhập. Tham số `url` trỏ tới `/#quay-lai-thanh-toan/<id>` trên cùng đường dẫn ShareBill đã mở. `payment-return.ts` lưu ánh xạ ID ngẫu nhiên → token thanh toán trong `localStorage`, tối đa 20 khoản, hết hạn sau 24 giờ hoặc khi liên kết thanh toán hết hạn (mốc nào đến trước). Token trang ShareBill không được gửi tới VietQR. [Hợp đồng VietQR Deeplink](https://www.vietqr.io/deeplink).

Bấm **Quay lại App trước** trên VietQR khôi phục đúng `/#thanh-toan/<token>`, tải lại công nợ và hiện nút **Xác nhận đã chuyển** nếu khoản còn cần trả. Cùng trình duyệt có thể khôi phục cả khi callback mở ở tab mới; tab mới vẫn phải đăng nhập nếu chưa có phiên. Khi trở về tab cũ qua `visibilitychange`/`pageshow`, trang cũng đóng danh sách ngân hàng và đọc lại trạng thái, trừ lúc đang đính kèm/gửi xác nhận. Quay lại không tự tạo hay xác nhận khoản chuyển.

Trước khi mở ngân hàng có nút **Sao chép liên kết thanh toán**, kèm ô sao chép thủ công nếu clipboard bị chặn. Nếu điện thoại chuyển từ Zalo sang trình duyệt khác, mất dữ liệu hoặc callback hết hạn, màn hình quay lại hướng dẫn mở trình duyệt ban đầu, dùng liên kết đã sao chép hoặc quét lại QR. Nếu không lưu được dữ liệu trang web, danh sách ngân hàng hướng dẫn cho phép lưu dữ liệu hoặc tải QR để chuyển bằng ứng dụng ngân hàng.

## Hợp đồng API và dữ liệu

- Dùng quy trình ảnh riêng tư hiện có: `upload-intents → upload → finalize`. JPG/PNG/WebP, tối đa 5 MiB; backend kiểm ảnh thực, xử lý và loại bỏ metadata. Không lưu URL ký sẵn trong dữ liệu nghiệp vụ.
- `PATCH /api/v1/trips/:tripId/participants/:id/payment-qr` nhận `{ receiptId: UUID | null }`, cần `Idempotency-Key` và `If-Match` phiên bản thành viên. Ghi `participants.paymentQrReceiptId` và claim ảnh với `attachedParticipantId`. Đổi QR loại ảnh cũ với thời gian giữ 7 ngày. QR chỉ được xem khi tài khoản liên kết vẫn là người đã tải ảnh.
- `POST /api/v1/trips/:tripId/settlements` nhận thêm `receiptIds` tối đa 3 UUID khác nhau. Ảnh phải `ready`, thuộc nhóm và do actor tải; actor phải là người chuyển. Claim `attachedSettlementId` và settlement được tạo trong cùng transaction. Mỗi cặp người chuyển/người nhận chỉ có một khoản pending, áp dụng cả giao dịch không ảnh và ghi nhận thay. Transaction trả `409 PAYMENT_ALREADY_PENDING` nếu ghi thêm bằng key/tài khoản khác hoặc gửi đồng thời. Cùng key cũ trả kết quả cũ, không tạo bản ghi thứ hai.
- `GET .../settlement-suggestions` trả thêm `revision` và `pendingTransfers` đầy đủ trong cùng snapshot với số dư. Frontend chỉ mở ghi nhận khi dữ liệu cùng revision. Cặp có pending hiện liên kết **Xem khoản đang chờ** thay cho nút gửi bị khóa, kể cả sau tải trang hoặc mở tab khác. Nếu mở **Chuyển trả** và chọn cặp đang chờ, cửa sổ hiện số tiền đã ghi cùng nút **Xem và xử lý khoản đang chờ**; chưa cho nhập hay tải bill cho khoản mới. Khi hủy khoản pending, hoặc xác nhận khoản trả một phần và còn nợ, có thể ghi khoản tiếp theo.
- `settlements.receiptIds` mặc định `[]` khi đọc dữ liệu cũ. Ảnh đã dùng không thể dùng lại hoặc xóa trực tiếp. Hủy/đảo giao dịch giữ ảnh để tra cứu.
- `POST .../settlements/:id/confirm`: giao dịch có ảnh chỉ người nhận được xác nhận. Chủ chuyến cũng là người nhận thì nút và bản ghi dùng `recipient` (**Xác nhận đã nhận tiền**), kể cả khi chính chủ chuyến đã ghi khoản chuyển thủ công. Khi chủ chuyến xác nhận cho một người nhận khác trong giao dịch không ảnh, dùng `owner_on_behalf` (**Xác nhận thay**). Giữ kiểm phiên bản và ledger hiện tại; idempotency ngăn cập nhật tiền hai lần.
- `GET .../receipts/:id/view-url`: ảnh QR cho thành viên đang có quyền trong nhóm; ảnh chuyển khoản chỉ cho người chuyển/người nhận. URL riêng tư hết hạn sau 60 giây, có nút lấy lại khi hết hạn. Chủ nhóm không mặc nhiên có quyền xem ảnh chuyển khoản của hai người khác.
- Một ảnh `attached` có đúng một đích trong `attachedExpenseId`, `attachedSettlementId`, `attachedParticipantId`. Database checker kiểm cả hai chiều cho ba loại liên kết. Các trường mới tương thích với bản ghi cũ, không cần backfill trước khi chạy.

Frontend yêu cầu một ảnh trước khi gửi báo chuyển khoản của chính mình. Chủ chuyến vẫn có **Ghi nhận thay** cho giao dịch của người khác; đây là ghi sổ thủ công, không gửi ảnh thay người chuyển. API giữ hỗ trợ các lệnh ghi nhận thủ công cũ không có ảnh.

## Kiểm thử

`be/test/payments.emulator.test.ts` kiểm quyền QR, thay QR, URL riêng tư, claim ảnh nguyên tử, từ chối ảnh người khác/ảnh trùng/ảnh đã dùng, chống gửi pending lặp, quyền xác nhận đúng người nhận, idempotency, cập nhật công nợ sau xác nhận và giữ ảnh sau hủy. Dùng Auth/Firestore emulators và kho ảnh trong bộ nhớ; việc ký URL/upload trên bucket thật cần môi trường Storage được cấu hình theo `RECEIPTS.md`.

Ca hai tài khoản trong `fe/test/workspace.test.mjs` kiểm thêm QR, xem QR người nhận, chặn báo chuyển khi thiếu ảnh, gửi bằng chứng và xác nhận trên viewport điện thoại. Chỉ transport upload/xem ảnh được giả lập; API attach ảnh, giao dịch và số dư chạy thật với Firestore Emulator.

Ca trang thanh toán mô phỏng trang VietQR và nút quay lại để kiểm cùng tab, tab mới, reload, hai liên kết thanh toán, giữ phiên đăng nhập, sao chép thủ công, trạng thái pending/settled và không tự ghi khoản chuyển khi quay về. Ca callback riêng kiểm dữ liệu thiếu/hỏng/hết hạn/bị chặn. Chuyển ứng dụng ngân hàng và Zalo thực tế vẫn cần kiểm trên điện thoại.
