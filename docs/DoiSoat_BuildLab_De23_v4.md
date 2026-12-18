# Đối soát báo cáo BuildLab đề 23, bản v4

Ngày 18/12/2026 · Tài liệu làm việc của nhóm

**Ưu tiên trước khi nộp** là đưa bản Word về 20–30 trang A4, làm cho ảnh khớp với ca kiểm thử và chốt bảng đóng góp ở cuối bài. Đã có đủ ba minh chứng trọng tâm của đề 23. Nên giữ Hình 7.5, 7.6, 7.12 và 7.13 khi rút gọn.

## 1. Đối chiếu với hướng dẫn chấm

Căn cứ vào [hướng dẫn học phần](../Final%20group%20assignment%20guidelines%20on%20mobile%20programming.pdf), mục I và Topic 23. Số hình, mục và bảng dưới đây theo [bản Word v4](BaoCao_BuildLab_De23_v4.docx). Số trang đối chiếu với [bản PDF v4](BaoCao_BuildLab_De23_v4.pdf).

| Nội dung | Kết quả đối chiếu và việc cần làm |
|---|---|
| Hình thức nộp | Hướng dẫn yêu cầu mỗi nhóm nộp một tệp DOCX, 20–30 trang A4. Hai phần của v4 đều đúng khổ A4. Word lưu số trang là 41 và PDF cũng có 41 trang. Cần giảm ít nhất 11 trang nếu tính toàn bộ tệp. Hướng dẫn không nêu phần nào được miễn tính. |
| Bài toán, người dùng, công nghệ, điều hướng, dữ liệu | Đã có ở Chương I–III. Ví dụ C04 tại mục 3.2 tính đúng 650 W. Giữ ví dụ này và gắn thêm một đoạn ngắn mô tả C02 ngay cạnh ảnh. |
| Danh mục và tóm tắt cấu hình | Hình 7.3, 4.2, 7.6 thể hiện danh mục, thuộc tính và cả 5 linh kiện đã chọn. Bảng 1.1 nên ghi “23 linh kiện thuộc 5 nhóm lõi và 13 mục bổ sung” thay cho “23 nhóm lõi”. |
| Lỗi và cách sửa | Hình 7.5 cho thấy hai linh kiện và lỗi C02. Hình 7.6 cho thấy RAM mới, 4/4 quy tắc đạt. Dẫn thêm Hình 7.8 nếu nhắc đến nút bắt đầu lắp ráp vì ảnh 7.6 chưa cuộn tới nút. |
| Mở bước theo điều kiện | Hình 7.12–7.13 cho thấy S01 đã xong, S02, S03 và S05 khả dụng, S04 còn khóa. Hình 7.11 còn cho thấy có thể chọn vị trí bằng nút. Nên nêu rõ cách thao tác này để đáp ứng yêu cầu sử dụng qua giao diện chuẩn. |
| Luyện tập, ngoại lệ, lưu và khôi phục | Hình 7.15–7.17 chứng minh nộp thiếu đáp án, làm sai rồi sửa đúng vẫn giữ 0/1. Hình 7.20–7.22 chứng minh cấu hình, tiến độ, ngôn ngữ và giao diện. Nên chụp thêm tab Luyện tập sau khi mở lại để chứng minh điểm đã lưu. |
| Môi trường kiểm thử | Bảng 7.1 đã ghi trình giả lập, hệ điều hành và công cụ. Giữ giới hạn đã thử Android Emulator và Web. Chưa có căn cứ kết luận chạy đạt trên iOS, điện thoại thật hay bản phát hành. |
| Bảng đóng góp | Bảng 9.2 đủ cột, 33,33% + 33,33% + 33,34% = 100%. Trang 39 còn ghi chú đỏ cho biết số liệu đang là đề xuất. Ba thành viên cần thống nhất nhiệm vụ và tỷ lệ thực tế, bỏ ghi chú sau khi chốt, đặt bảng sau kết luận và mọi phụ lục để kết thúc bài theo yêu cầu. |

### Đoạn đề xuất đặt cạnh Hình 7.5–7.6 và 7.12–7.13

> Cấu hình mẫu dùng RAM Corsair 32GB DDR5-5600 với bo mạch MSI PRO B660M-A DDR4. Do bo mạch chỉ hỗ trợ DDR4, quy tắc C02 báo xung đột và ứng dụng khóa chức năng lắp ráp. Khi người học thay RAM bằng Memory 16 D4, cả bốn kiểm tra đang áp dụng đều đạt. Sau khi người học đặt bo mạch đúng khay và hoàn tất S01, ứng dụng mở đồng thời S02, S03 và S05. Bước lắp tản nhiệt S04 vẫn khóa vì cần hoàn thành S02 trước.

## 2. Các hình và ca kiểm thử cần sửa

| Vị trí | Vấn đề | Cách xử lý |
|---|---|---|
| Hình 3.1, trang 16 | Dòng cuối sơ đồ ghi “Bước 2/7”. | Sửa sơ đồ thành “Đã xong 1/9 bước, tiếp tục S02”. Thay cả [ảnh nguồn](report-assets/diagrams/d10_persist_seq.png) khi cập nhật Word. |
| Hình 5.4 và 5.5, trang 20–21 | Thanh trạng thái ghi 1/7 bước. Hình 5.5 còn ghi S01–S07. | Chụp lại trên bản 9 bước hoặc bỏ hai hình và điều chỉnh TC-16, TC-17. |
| Hình 7.7 và TC-07 | [Ảnh hiện tại](report-assets/android_p/a_build_named.jpg) cho thấy “Lỗi RAM DDR5/DDR4PC BuildLab 01”. Chú thích lại nói đã xóa tên mẫu. | Chụp lại khi trường tên chỉ còn “PC BuildLab 01”. Nếu không chụp lại, dùng Hình 7.22 để chứng minh tên đã lưu và đổi phạm vi TC-07 tương ứng. |
| TC-08 và TC-09 | Hình 7.10 chỉ chứng minh lỗi C06 và gợi ý. TC-08 ghi đã sửa đạt 5/5, TC-09 lại dùng 4/4. | Chụp kết quả sau khi chọn vỏ Mid-Tower hoặc giới hạn TC-08 ở trạng thái lỗi. Ghi rõ TC-09 sử dụng cấu hình cơ bản không chọn vỏ nếu đã thử như vậy. |
| Hình 7.20–7.22 và TC-22 | 1/9 là số bước đã xong, 2/9 là bước tiếp theo. Cùng một mức 0% trên trang chủ có thể tương ứng chưa làm bài nào hoặc đã sai lần đầu. | Ghi “Đã hoàn thành S01 (1/9), tiếp tục tại S02 (bước 2/9)”. Dùng số đúng trên tổng số bài ở tab Luyện tập để chứng minh dữ liệu điểm. |
| Bảng 8.1 | Một số ô thực tế chỉ ghi “Đúng”. | Thay bằng trạng thái đọc được trên ảnh, chẳng hạn TC-14 ghi “Thông báo Đúng, chỉ số lần đầu vẫn 0/1”. |

## 3. Sai lệch giữa mô tả và mã nguồn

| Vị trí | Kết quả kiểm tra |
|---|---|
| Bảng 2.3, Hình 2.4 | C04 so công suất PSU với nhu cầu CPU, GPU và phần còn lại của máy, có dự phòng 30% và làm tròn lên bội số 50 W. C05 so tản với socket và TDP của CPU. Nên đổi tên cột thành “Đối tượng kiểm tra”. [Thẻ xung đột](../src/ui/Tutor.tsx#L190) hiện luôn đặt bo mạch bên phải, dễ gây hiểu nhầm ở C04 và C05. Đề xuất sửa cả nhãn UI khi cập nhật ứng dụng. |
| Mục 2.5 | Đề yêu cầu tối thiểu ba quy tắc và nêu ví dụ. BuildLab luôn đánh giá C01–C04, thêm C05 khi chọn tản và C06 khi chọn vỏ. Trạng thái thiếu dữ liệu là pending. GPU thay đổi phép tính C04. |
| Mục 3.4 | Mỗi tình huống thuộc một trong hai dạng. Trong [6 tình huống](../src/domain/learning.ts#L455) có 4 bài thay linh kiện và 2 bài nhận diện. |
| Mục 3.5, Bảng 9.1 | Đếm trực tiếp [từ điển](../src/domain/i18n.ts) được 349 khóa ở mỗi ngôn ngữ. Hai chỗ trong v4 ghi 344. |
| Bảng 4.1, mục 4.3 và 9.1 | Thư mục ảnh có 30 ảnh và 1 tệp JSON. Có 19 khóa ghi nguồn. [PartTile](../src/ui/kit.tsx#L462) hiển thị ảnh, tên, nhóm và thông số. Trang chi tiết có dòng tác giả và giấy phép. [Trên điện thoại](../src/ui/GuideMedia.tsx), video và PDF mở qua liên kết hệ thống. [Trên Web](../src/ui/GuideMedia.web.tsx) có trình xem nhúng. |
| Mục 5.4 | Tuyến chat bỏ qua lựa chọn sai nhóm và vẫn có thể trả HTTP 200. Hai tuyến review và explanations từ chối lựa chọn sai với HTTP 400. Thu hẹp mô tả kiểm tra đầu vào theo từng tuyến. |
| Mục 6.2, 6.6 | [Scene3D](../src/ui/Scene3D.tsx#L9) đợi tối đa 120 giây ở bản phát triển, 30 giây ở bản phát hành trước khi chuyển hẳn sang SVG nếu cảnh chưa sẵn sàng. Với con số khoảng 50 FPS, nên ghi cách đo, cảnh và thời lượng lấy mẫu hoặc lược bỏ nếu không có số liệu gốc. |
| Mục 7.3 | Chỉ đặt EXPO_PUBLIC_TUTOR_URL giúp ứng dụng gọi backend. Muốn thử mô hình thật còn cần AI_ENDPOINT, AI_MODEL và AI_API_KEY ở máy chủ. Giữ nguyên giới hạn chưa kiểm thử nhà cung cấp thật. |

### Hai dòng ghi công có thể dùng ở Bảng 4.1

Thông tin đọc trực tiếp từ trường `asset.extras` trong hai GLB của dự án. Địa chỉ nguồn do tác giả khai trong tệp.

- Bài 3 dùng [Computer parts](https://sketchfab.com/3d-models/computer-parts-cabaa663fff44b69af7a4f2008664e7a) của Gio Cruz, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Tệp [computer-parts.glb](../assets/models/computer-parts.glb) khác với mô hình tham khảo của Daniel Cardona được nhắc trong báo cáo.
- Bài 4 dùng [Dream Computer Setup](https://sketchfab.com/3d-models/dream-computer-setup-82f78bbaf2d34f01af854a52151dbf49) của Daniel Cardona, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Nguồn nằm trong [dream-computer-setup.glb](../assets/models/dream-computer-setup.glb).

Khi ghi công, mô tả việc nhóm tách cụm và thêm chú thích tương tác trong ứng dụng. Đồng bộ thông tin với [màn Tài liệu](../app/guides.tsx#L170) và [danh mục tài nguyên](../resources/README.md). Rà lại nguồn của chín ảnh phần cứng trong `hardwareVisuals` trước khi khẳng định mọi ảnh đều có tác giả và giấy phép.

## 4. Minh chứng nên bổ sung theo thứ tự ưu tiên

Các dòng sau là **kịch bản đề xuất, chưa chạy trên thiết bị**. Chỉ điền kết quả thực tế, ảnh và tổng số ca đạt sau khi chạy. Ưu tiên dòng đầu nếu giới hạn trang.

| Thao tác | Kết quả mong đợi | Minh chứng nên lấy |
|---|---|---|
| Trên hồ sơ chưa có điểm, làm sai bài RAM, sửa đúng, làm đúng bài giao tiếp ổ ngay lần đầu. Đóng hẳn ứng dụng rồi mở lại. | RAM giữ kết quả sai lần đầu. Bài ổ lưu trữ đúng lần đầu. Tổng vẫn là 1/2 = 50%. | Hai ảnh tab Luyện tập trước và sau khởi động lại, thấy số bài đã làm và kết quả từng bài. |
| Lưu cấu hình đã xong S01. Đổi riêng tên rồi lưu. Tiếp theo đổi linh kiện, thử hủy và sau đó xác nhận. | Đổi tên vẫn giữ S01. Hủy giữ bản lưu cũ. Xác nhận đổi linh kiện đưa tiến độ về 0/9. | Hộp xác nhận và tiến độ sau lưu. Xem [updateBuild](../src/domain/learning.ts#L537). |
| Nếu còn chỗ, làm cùng một quiz hai lần, lần đầu 8/10 rồi lần sau 5/10. | Điểm gần nhất 50%, cao nhất 80%, số lần làm 2. Ngưỡng đạt là 70%. | Chụp kết quả và điểm cao nhất. Ghi rõ quiz khác với luyện tập chỉ tính lần đầu. |

## 5. Kết quả kiểm tra độc lập và lưu ý khi demo

- Node.js 24.19.0, `npm test` đạt 56/56 ca trên 12 tệp, không có ca bị bỏ qua. `npm run typecheck` kết thúc với mã 0. Đã kiểm tra 7 bài lý thuyết, mỗi bài 10 câu, và quiz tổng 10 câu. Sơ đồ lý thuyết có 8 bước thuộc 4 giai đoạn, còn luồng lắp cấu hình có 9 bước.
- Chạy trực tiếp [nghiệp vụ](../src/domain/learning.ts) cho mẫu lỗi RAM cho kết quả 3/4, thay RAM_D4 đạt 4/4. Chọn CASE_ITX_MINI làm C06 xung đột, đổi sang CASE_AIRFLOW đạt 5/5. Sau S01, ba bước mở là S02, S03, S05 và bước tiếp tục là S02. Đây là kiểm tra logic, chưa xác minh lại 27 ca trên Android.
- **Lỗi tiến độ khi dùng máy chủ trợ giảng.** Với cấu hình đã xong S01, hỏi “cau hinh hien tai cua toi on chua”. Hàm cục bộ trả 1/9 và liên kết đến S02 với mã cấu hình thật. Khi gọi POST /v1/tutor/chat trên máy cục bộ, chưa cấu hình nhà cung cấp AI, phản hồi là 0/9, S01, mã `active`. [Ứng dụng](../src/ui/FloatingChatbot.tsx#L157) chỉ gửi các linh kiện, [máy chủ](../server/tutor.ts#L130) tạo cấu hình với tiến độ rỗng. [Màn lắp ráp](../app/assembly/%5Bid%5D.tsx#L18) tìm bản lưu theo mã thật. Nên giữ hành động điều hướng và tiến độ do ứng dụng tính, đồng thời kiểm tra lại trường hợp này khi bật backend. TC-15 hiện chỉ chứng minh nhánh ngoại tuyến.
- **Đồng bộ trước khi demo.** [README](../README.md) vẫn mô tả ba quy tắc. [Cài đặt](../src/domain/i18n.ts#L36) hiện v2.0, trong khi [app.json](../app.json) và [package.json](../package.json) ghi 1.0.0. Chọn đúng phiên bản nhóm phát hành để thống nhất.

## 6. Phương án rút còn khoảng 28 trang

| Phần | Số trang dự kiến | Cách biên tập |
|---|---:|---|
| Bìa, mục lục, mở đầu | 3 | Chỉ đưa tiêu đề chính vào mục lục. Lược các danh mục hình, bảng và viết tắt nếu không có yêu cầu riêng của khoa. |
| Bài toán, yêu cầu, kiến trúc và dữ liệu | 6 | Gộp Bảng 1.1, 2.1 và Phụ lục A thành một bảng có cột hình và ca thử. Bỏ danh sách mã linh kiện ở Phụ lục B nếu thiếu chỗ. |
| Quy tắc, các bước, lưu trữ và tính điểm | 4 | Giữ đồ thị điều kiện tiên quyết, ví dụ C04, mô tả điểm lần đầu và cách khôi phục. |
| Media, chatbot và 3D | 4 | Gộp Chương IV–VI. Giữ ảnh chọn socket, một ảnh chatbot và kết quả S09. Bỏ bớt ảnh góc máy Web, thông số ánh sáng và phần kể lịch sử phát triển. |
| Môi trường và ảnh luồng chính | 6 | Ưu tiên ảnh Android. Tận dụng khoảng trống trang 32–33, 35 cho mô tả ca thử và bằng chứng lưu điểm. |
| Kiểm thử | 3 | Giữ đầu vào, mong đợi, thực tế và hình. Có thể tóm tắt các ca mở rộng khi lược ảnh và ghi rõ phạm vi bảng. |
| Kết quả, giới hạn, nguồn và đóng góp | 2 | Đưa kết luận và nguồn lên trước bảng đóng góp. Kiểm tra lại số hình, tham chiếu và mục lục sau dàn trang. |

Tổng 28 trang là mục tiêu biên tập. Bản v4 và mã nguồn được giữ nguyên trong đợt đối soát này.
