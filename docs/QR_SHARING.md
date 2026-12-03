# QR và chia sẻ qua Zalo

ShareBill có hai loại QR: **lời mời tham gia chuyến đi** và **QR chuyển khoản ngân hàng**. Chúng dùng chung thư viện tạo ảnh QR, nhưng nội dung được mã hóa khác nhau.

## QR mời vào nhóm

Vào **Thành viên → Mời bạn → Tạo liên kết**. Giao diện hiện thẻ QR có tiêu đề, tên/ngày chuyến đi, hạn dùng và lượt còn lại; bên dưới là ba nút chia sẻ ảnh, tải ảnh và chép link. Người nhận quét bằng camera điện thoại hoặc Zalo, mở liên kết, đăng nhập ShareBill và xác nhận tham gia. Quét QR chỉ mở lời mời; việc tham gia vẫn do API kiểm tra.

- Nội dung QR mới là toàn bộ URL `https://<domain>/#i/<mã-22-ký-tự>`; mã nằm trong fragment. Link cũ `/#tham-gia/<token>` vẫn mở được.
- `prepareInviteQrShare()` dùng Canvas và `new File()` tạo thẻ PNG rộng 768 px, chiều cao theo nội dung. Ảnh gồm tiêu đề, tên chuyến, ngày, người mời, QR có khoảng trắng an toàn, hạn dùng và lượt còn lại tại lúc tạo ảnh. Hiệu lực thực tế vẫn được API kiểm tra khi mở link.
- `InviteShare()` và `QrShareActions()` hiển thị QR, chia sẻ/tải ảnh và sao chép link ngắn.
- `InviteManager()` trong `fe/src/api-trip-screens.tsx` tạo và thu hồi lời mời qua API. Khi tạo liên kết mới, ảnh cũ được thay; khi thu hồi, hết hạn hoặc API báo hết lượt, giao diện ngừng cung cấp ảnh/link đó để chia sẻ.
- Backend giữ token gốc 32 byte và tạo thêm mã ngắn ngẫu nhiên 16 byte. Chỉ lưu SHA-256 của hai mã trong `inviteTokens`, cùng trỏ đến một lời mời. Cả hai mã chỉ trả ở lần tạo mới. `resolveInvite()` kiểm tra thời hạn, thu hồi, trạng thái chuyến và epoch; API accept kiểm tra lượt sử dụng chung trong transaction.
- Token chỉ trả ở lần tạo mới, không đọc lại từ danh sách. Tải lại trang sẽ mất bản link/QR vừa tạo trong bộ nhớ; có thể dùng ảnh đã tải hoặc tạo lời mời mới. Khi mở QR đã gửi, tài khoản còn là thành viên có thể chọn **Mở chuyến đi**, kể cả khi lời mời đã hết hạn, hết lượt hoặc bị thu hồi. Việc cấp quyền cho thành viên mới vẫn phụ thuộc vào hiệu lực của lời mời.

## QR chuyển khoản

| Chức năng | Công nghệ và hàm trong mã nguồn |
| --- | --- |
| Lưu QR ngân hàng của thành viên | `PaymentQrCard()` và `PaymentImagePicker()` trong `fe/src/payments.tsx`; upload ảnh qua API rồi lưu `paymentQrReceiptId`. |
| Hiển thị ảnh QR gốc | `PaymentImage()` lấy URL xem ảnh có hạn từ `ReceiptActions.view()`; kho ảnh Vercel Blob riêng tư trên môi trường hiện tại. |
| Đọc QR từ ảnh ngân hàng | `readQr()` trong `fe/src/transfer-qr.tsx`: tải ảnh, vẽ lên Canvas, lấy pixel bằng `getImageData()`, giải mã bằng thư viện `jsqr` qua `jsQR()`. |
| Gắn số tiền cần chuyển | `withVietQrAmount()` trong `fe/src/vietqr.ts`: đọc VietQR NAPAS theo EMV TLV, kiểm CRC, giữ ngân hàng/tài khoản nhận, thay trường `54` bằng số tiền VND, đặt trường `01` thành `12`, tính lại CRC-16/CCITT-FALSE bằng `crc16()`. Chỉ hỗ trợ VietQR chuyển vào tài khoản NAPAS hợp lệ. |
| Tạo QR chuyển khoản mới | `TransferQr()` gọi `qrcode.toDataURL(payload, { width: 512, margin: 4, errorCorrectionLevel: 'M' })`. |
| Tạo ảnh gửi nhóm | `PaymentLinkQr()` xin link thanh toán và số tiền API cho phép, đọc QR nhận tiền bằng cùng `readQr()`/`withVietQrAmount()` như Chuyển trả. `prepareQrShare()` xuất thẻ PNG rộng 768 px có tiêu đề, tên/ngày chuyến đi, người chuyển/nhận, số tiền và thông tin từ VietQR. QR trong ảnh là VietQR ngân hàng, link `/#p/<mã-22-ký-tự>` được gửi kèm để mở lại ShareBill xác nhận. |
| Chọn người và số cần trả | `ShareRepaymentQrs()` lấy công nợ hiện tại từ `financialSnapshot()` và `validSuggestions()`. Điện thoại mở trực tiếp đúng cặp bằng nút Chia sẻ QR ở từng dòng; máy tính và Chi tiết khoản chi giữ bộ chọn. Chi tiết khoản chi dùng `expenseRepayments()` và số tiền cuối cùng vẫn được API giới hạn. |

Frontend hiện dùng `qrcode@1.5.4`, `jsqr@1.4.0`, React và TypeScript. Không gọi dịch vụ tạo QR bên ngoài. Ảnh QR chỉ mang thông tin chuyển khoản; việc chuyển tiền thực hiện trong ứng dụng ngân hàng. ShareBill cập nhật công nợ qua luồng ghi nhận và xác nhận đã nhận tiền.

## Chia sẻ qua Zalo dùng gì?

`QrShareActions()` trong `fe/src/qr-share.tsx` được dùng cho cả QR lời mời và QR chuyển khoản:

| Thao tác | Hàm/API |
| --- | --- |
| Chia sẻ ảnh | `navigator.share({ files, text })` gửi đúng thẻ PNG có tiêu đề và một dòng link ngắn. Thiết bị chỉ nhận file sẽ gửi riêng ảnh. |
| Tải ảnh QR | Thẻ `<a download>` lưu PNG để đính kèm trong Zalo. |
| Sao chép liên kết | `navigator.clipboard.writeText()` sao chép đúng link ngắn. Khi bị chặn hiện ô để chọn và sao chép thủ công. |

**Không dùng Zalo SDK, Zalo OA API hay Zalo Mini App.** Nút chia sẻ dùng [Web Share API của trình duyệt](https://www.w3.org/TR/web-share/). API mở danh sách ứng dụng do thiết bị cung cấp, không có tham số ép chọn Zalo; Zalo cần xuất hiện như một ứng dụng nhận chia sẻ trên thiết bị. Web Share cần secure context (HTTPS, hoặc localhost khi phát triển) và thao tác bấm của người dùng. Không thể bảo đảm mọi trình duyệt, Zalo WebView hay Zalo trên Windows đều hỗ trợ nhận file qua API này.

Với QR thanh toán chia sẻ, bấm **Chia sẻ ảnh** rồi chọn Zalo nếu thiết bị hỗ trợ, hoặc **Tải ảnh QR** rồi đính kèm. Người nhận quét QR trong ảnh bằng ứng dụng ngân hàng để chuyển khoản; mở link đi kèm để vào trang thanh toán ShareBill. Trang hiện QR ngân hàng có số tiền cùng hai nút **Chuyển tiền** và **Xác nhận đã chuyển**. Bước xác nhận yêu cầu đúng tài khoản người chuyển và ảnh giao dịch. [Luồng trang thanh toán](PAYMENTS.md).

Link thanh toán ngắn dùng mã ngẫu nhiên 16 byte, lưu theo SHA-256 trong `paymentLinkTokens`, trỏ tới token có chữ ký gốc. Mã ngắn và token gốc đều kiểm chữ ký, hạn 7 ngày, quyền hiện tại, QR hiện tại và công nợ mỗi lần mở. Không dùng dịch vụ rút gọn bên thứ ba. Link cũ vẫn hoạt động; ảnh đã tải là bản chụp tại thời điểm xuất và không tự cập nhật số tiền; nên mở link đi kèm để kiểm công nợ mới nhất trước khi trả.

Kiểm thử trình duyệt giải mã ảnh QR tải xuống để đối chiếu đúng URL lời mời và VietQR có đúng số tiền/tài khoản; thử mở QR lời mời bằng tài khoản khác và tham gia thật trên Firebase Emulator. Các nhánh Web Share/clipboard được mô phỏng để kiểm hỗ trợ, bị chặn và hủy; việc Zalo nhận ảnh trên từng điện thoại/máy tính cần nghiệm thu trên thiết bị đó.

## Khối QR cá nhân trên điện thoại

Chỉ khối **QR nhận tiền của bạn ở cuối màn Số dư** thu gọn mặc định thành một hàng. Bấm hàng này hoặc nút **QR nhận tiền** ở đầu trang để mở xem, thêm hoặc đổi ảnh. Thẻ trên màn Thành viên và QR chuyển khoản trong hộp thoại vẫn hiện như bình thường. Chia sẻ, tải hoặc sao chép QR không tạo hay xác nhận giao dịch. Bấm phần tên/số tiền bên trái dòng gợi ý vẫn mở Chuyển khoản/Ghi nhận thay; nút Chuyển trả giữ nguyên.

## Nhận diện ngân hàng và thông tin dưới QR (03/12/2026)

- QR nhận tiền cá nhân, QR trong Chuyển khoản, QR chia sẻ và trang thanh toán hiện logo VietQR/NAPAS 247 gốc tải trực tiếp từ website NAPAS. Ảnh chia sẻ/tải xuống cũng có dải này. Không đặt logo lên các ô QR hoặc khoảng trắng an toàn.
- Dòng ngân hàng/người nhận, số tài khoản và nội dung chuyển tiền lấy từ VietQR. Tên người nhận dùng tên thành viên khi QR không chứa trường tên chủ tài khoản; không sao chép thông tin minh họa trong ảnh mẫu. Không thay đổi nội dung, tài khoản hay số tiền được mã hóa chỉ để trang trí.
- `fe/src/bank-names.ts` đóng gói 76 tên ngân hàng theo BIN từ [API Banks](https://www.vietqr.io/api-bank), lấy ngày 03/12/2026, để hiển thị được cả khi thiếu mạng; BIN chưa biết vẫn hiện mã. Cần cập nhật danh sách khi nhà cung cấp đổi tên/bổ sung ngân hàng.
- Bảng chọn ngân hàng dùng `appLogo` trong danh sách deeplink VietQR hiện có. Ảnh hỏng hoặc thiếu logo quay về chữ viết tắt, giữ nguyên nút chọn, tìm kiếm và đường dẫn chuyển tiền. Logo không được gửi kèm token thanh toán.
