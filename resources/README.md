# Tài liệu và tài nguyên của BuildLab

## Hướng dẫn chính thức tải về

| Tệp | Dùng để tra cứu | Nguồn chính thức |
|---|---|---|
| `manuals/Intel-LGA1700-Processor-Install.pdf` | Hướng và quy trình đặt CPU vào socket LGA1700 | [Intel](https://cdrdv2-public.intel.com/841798/Instructions-LGA-1700_with-Integrated-Graphics_without-Fan-Heat-Sink.pdf) |
| `manuals/MSI-PRO-B660M-A-DDR4-User-Guide.pdf` | Sơ đồ bo mạch, DIMM A2, M.2 và các đầu cắm | [MSI](https://download-2.msi.com/archive/mnu_exe/mb/PROB660M-AWIFIDDR4_PROB660M-ADDR4100x150.pdf) |
| `manuals/Corsair-4000D-Quick-Start-Guide.pdf` | Chân đỡ bo mạch, khay SSD và vị trí nguồn | [Corsair](https://assets.corsair.com/image/upload/v1684779868/corsairmedia/sys_master/productcontent/WW_4000D_4000D_Airflow_QSG_AB.pdf) |

Các tệp gốc được lưu để tra cứu trong thư mục dự án. Trong app, mục **Tài liệu lắp ráp** mở bản trực tuyến của nhà sản xuất. Khi cấu hình mẫu dùng AM4, app gắn [hướng dẫn CPU Ryzen](https://www.amd.com/en/resources/support-articles/faqs/CPU-Install.html) và [hướng dẫn tản AM4](https://www.amd.com/en/resources/support-articles/faqs/CPU-7.html). Đối chiếu hướng dẫn của linh kiện thực tế trước khi lắp.

## Mô hình 3D

- `desktop-processor.glb`, `ram-kit.glb`, `nvme-ssd.glb`, `sata-ssd.glb`, `power-supply.glb` và `pc-case.glb` từ [PC Parts của vinish.dev](https://vinish.dev/free-3d-models/pc-parts), giấy phép [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Xem thêm điều khoản và credit gốc trong `models/`.
- `cpu-with-cooler.glb` từ [Innerscene](https://www.innerscene.com/tools/library/3d-parts/cpu-with-cooler-6590ab40), giấy phép [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Các phần tử CPU, RAM, tản, SSD và PSU trong `assets/lab-meshes.json` lấy từ những GLB trên. Mesh đã được trích nhóm, đổi trục, đơn giản hóa và chuyển màu vật liệu để chạy trong trình mô phỏng. Khung vỏ và bo mạch trong mô phỏng là thiết kế riêng giúp vị trí lắp dễ quan sát. Mô hình vỏ nguyên bản có thể mở riêng từ tệp GLB.

## Ảnh linh kiện thật

Xem `../assets/photos/credits.json` để biết nguồn, tác giả và giấy phép của từng ảnh Wikimedia Commons. Bản trong app đã được thu nhỏ và mã hóa lại. Giấy phép của từng ảnh tiếp tục áp dụng cho bản này, gồm điều kiện chia sẻ tương tự khi có. App hiển thị rõ ảnh minh họa và thông số cấu hình mẫu.
