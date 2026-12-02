# BuildLab

Ứng dụng học lắp ráp máy tính cho Đề 23. Một codebase Expo và React Native cho Android và iOS, có bản web để xem và kiểm thử nhanh.

## Chạy ứng dụng

Yêu cầu Node.js 22 trở lên. Mở terminal ở thư mục dự án.

```powershell
npm ci
npm start
```

Dùng bản Expo Go tương thích Expo SDK 55 hoặc chạy bản dựng phát triển. Với Android emulator đã bật, nhấn `a` trong terminal Expo. Với iOS Simulator, chạy trên macOS có Xcode rồi nhấn `i`. Để xem trên trình duyệt, dùng `npm run web`. Nếu cần tạo build Android cục bộ, chuẩn bị Android SDK và JDK rồi dùng `npx expo run:android`.

## Luồng demo

1. Tại trang chính, bấm **Kiểm tra rồi lắp ráp 3D**. Màn hình hiện Memory 16 D5 xung đột với Board Atlas 4.
2. Bấm **Giải thích bằng AI** để mở trợ giảng hoặc lời giải cục bộ. Bấm **Thay bằng Memory 16 D4** và kiểm tra ba quy tắc đã đạt.
3. Bấm **Bắt đầu lắp ráp 3D** sau khi đạt cả ba kiểm tra. Xoay cảnh, chọn linh kiện rồi chạm vị trí lắp trên mô hình. Thử một vị trí sai để xem gợi ý, rồi chọn đúng để thấy linh kiện vào chỗ. Có lựa chọn bằng nút dưới mô hình.
4. Đóng hẳn rồi mở lại app. Trang chính tiếp tục từ bước khả dụng đầu tiên. Cấu hình đã lưu, điểm luyện tập và giao diện được giữ lại.
5. Mở **Luyện tập**. Nộp sai bài DDR4/DDR5, sửa lại, rồi nộp đúng ngay lần đầu ở một bài khác. Chỉ số lần đầu sẽ là 1/2.
6. Mở **Lý thuyết linh kiện** để xem ảnh thật và thông số mẫu. Mở **Tài liệu lắp ráp** để đối chiếu hướng dẫn Intel, MSI và Corsair.

## Cấu trúc

- `app/` điều hướng và các màn hình.
- `src/domain/` danh mục có ảnh, ba quy tắc tương thích, điều kiện mở bước và chấm luyện tập.
- `src/data/` SQLite trên Android/iOS và localStorage cho bản web. Kết quả lần đầu được bảo vệ bằng khóa duy nhất. Lưu cấu hình và cập nhật cấu hình hiện hành diễn ra cùng giao dịch.
- `src/ui/BoardScene.tsx` hình học 3D dựng bằng phép chiếu và đa giác, với góc quay thay đổi theo chạm. Hình học đơn giản được đóng gói trong app.
- `src/ui/LabViewport.tsx` và `src/ui/WorkshopStep.tsx` lắp bo mạch, CPU, RAM, tản, SSD và PSU vào các vị trí trong mô phỏng. Mesh đã tối ưu nằm trong `assets/lab-meshes.json`.
- `resources/` lưu 3 PDF của hãng, các GLB gốc và thông tin giấy phép. `assets/photos/` lưu ảnh linh kiện thật dùng trong phần lý thuyết.
- `server/tutor.ts` API giải thích bằng AI.

## AI Tutor

Chép `.env.example` thành `.env.local`. Cài `EXPO_PUBLIC_TUTOR_URL` thành URL gốc của backend Tutor có thể truy cập từ thiết bị. Trình duyệt có thể dùng `http://127.0.0.1:8790` trong lúc chạy cục bộ. Ưu tiên HTTPS khi thử trên điện thoại. Khởi động lại Metro sau khi đổi biến công khai.

Khởi động backend bằng `npm run tutor`. Có thể thử `GET /health` để xem tình trạng cấu hình. Để bật giải thích từ mô hình, cấu hình `AI_ENDPOINT` là URL đầy đủ của API hỗ trợ Chat Completions, `AI_MODEL` và `AI_API_KEY` trong môi trường backend. Với bản web ở tên miền khác, đặt `TUTOR_ORIGINS` thành danh sách origin được phép, phân cách bằng dấu phẩy. Cổng mặc định là 8790 và bind mặc định ở loopback. Dùng reverse proxy HTTPS với quyền truy cập giới hạn khi cho điện thoại hoặc Internet kết nối.

API xác thực mã phiên bản, linh kiện và quy tắc từ danh mục mẫu. App hiển thị nhãn **AI Tutor** khi nhận được nội dung từ mô hình, hoặc **Lời giải tại thiết bị** khi dùng dữ liệu sẵn có. Lựa chọn thay thế và phán quyết tương thích luôn được tính bằng quy tắc cục bộ. Giữ khóa API trong biến backend.

## Tài nguyên và kiểm thử

```powershell
npm run typecheck
npm test
npx expo export --platform all
```

Xem nguồn ảnh, mô hình và tài liệu trong [resources/README.md](resources/README.md). Tham khảo bố trí phần cứng từ [Computer Parts (Built PC), Daniel Cardona trên Sketchfab](https://sketchfab.com/3d-models/computer-parts-built-pc-bd6fb0ed93f3475b890a099fedecf351). Mô phỏng dùng linh kiện mẫu và ba quy tắc tương thích. Khi lắp phần cứng thực tế, tra tài liệu của mẫu phần cứng đang dùng.
