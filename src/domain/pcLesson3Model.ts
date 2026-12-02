export type Lesson3PartId =
  | 'case_chassis'
  | 'motherboard'
  | 'ram_slots'
  | 'expansion_slots'
  | 'ide_port'
  | 'sata_ports'
  | 'cmos_battery'
  | 'southbridge'
  | 'northbridge'
  | 'rear_io'
  | 'cpu'
  | 'ram_memory'
  | 'hdd'
  | 'ssd'
  | 'psu'
  | 'input_devices'
  | 'monitor';

export type Lesson3Group = 'chassis' | 'board_detail' | 'internal' | 'peripheral';

export type Lesson3AttachTarget =
  | 'world'
  | 'placa'
  | 'cpu'
  | 'ram'
  | 'hdd'
  | 'ssd'
  | 'psu'
  | 'monitor';

export type Lesson3PhotoKey =
  | 'pc_case'
  | 'board'
  | 'msi_dimm'
  | 'msi_pcie'
  | 'ide_port'
  | 'msi_sata'
  | 'cmos_battery'
  | 'southbridge'
  | 'northbridge'
  | 'rear_io'
  | 'intel'
  | 'ddr4'
  | 'hdd'
  | 'sata'
  | 'psu'
  | 'keyboard_mouse'
  | 'monitor';

export type Lesson3Annotation = {
  stt: number;
  id: Lesson3PartId;
  english: string;
  vietnamese: string;
  group: Lesson3Group;
  attachTo: Lesson3AttachTarget;
  /**
   * For `attachTo === 'placa'`: exact REST-pose world coordinate on the motherboard
   * (automatically converted to `Placa`-local coordinates after GLB load so pins track animations).
   * For `attachTo === 'world'`: world coordinate in GLB space.
   * For animated nodes (`cpu`, `ram`, `hdd`, `ssd`, `psu`, `monitor`): local offset in node space.
   */
  anchor: readonly [number, number, number];
  photoKey: Lesson3PhotoKey;
  summary: string;
  howTo: string;
  caution: string;
};

export const lesson3GroupLabels: Record<Lesson3Group, string> = {
  chassis: 'Khung vỏ',
  board_detail: 'Chi tiết trên Mainboard',
  internal: 'Linh kiện lắp trong',
  peripheral: 'Thiết bị ngoại vi',
};

export const lesson3Annotations: readonly Lesson3Annotation[] = [
  {
    stt: 1,
    id: 'case_chassis',
    english: 'Computer Case / Chassis',
    vietnamese: 'Vỏ máy tính (Case)',
    group: 'chassis',
    attachTo: 'world',
    anchor: [0.8, 9.5, 4.8],
    photoKey: 'pc_case',
    summary: 'Khung vỏ kim loại bảo vệ toàn bộ linh kiện bên trong, định hình luồng gió tản nhiệt và chứa các khay lắp mainboard, ổ cứng, PSU.',
    howTo: 'Tháo nắp hông (TapaCase), đặt thùng máy nằm hoặc đứng vững trước khi lắp bo mạch chủ và các ổ đĩa.',
    caution: 'Kiểm tra đủ chân đỡ đồng (standoff) khớp với chuẩn mainboard để tránh chạm mạch đáy bo mạch.',
  },
  {
    stt: 2,
    id: 'motherboard',
    english: 'Motherboard',
    vietnamese: 'Bo mạch chủ (Mainboard)',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [2.25, 5.75, 5.26],
    photoKey: 'board',
    summary: 'Bản mạch trung tâm kết nối CPU, RAM, khe mở rộng PCI/PCIe, chip cầu bắc/cầu nam, cổng lưu trữ và cấp nguồn cho toàn hệ thống.',
    howTo: 'Đặt bo mạch thẳng hàng vào khay vỏ sao cho cụm cổng sau (Rear I/O) lọt khớp mặt lưng case, rồi vặn vít cố định.',
    caution: 'Cầm bo mạch theo mép cạnh hoặc cụm tản nhiệt; tránh chạm trực tiếp chân socket hay mạch tụ phía sau.',
  },
  {
    stt: 3,
    id: 'ram_slots',
    english: 'RAM Slots / Memory Slots',
    vietnamese: 'Khe cắm RAM',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [1.22, 3.85, 5.44],
    photoKey: 'msi_dimm',
    summary: 'Các khe DIMM dài nằm song song cạnh socket CPU, có ngàm khóa nhựa hai đầu và gờ chống cắm ngược phân biệt chuẩn RAM.',
    howTo: 'Bật nhẹ lẫy khóa nhựa hai đầu khe cắm RAM trước khi nhấn thanh RAM thẳng xuống vuông góc với bo mạch.',
    caution: 'Kiểm tra đúng thế hệ RAM (DDR3/DDR4/DDR5) và cắm đúng cặp khe kênh đôi (Dual Channel) theo khuyến nghị hãng.',
  },
  {
    stt: 4,
    id: 'expansion_slots',
    english: 'Expansion Slots',
    vietnamese: 'Khe mở rộng (PCI / PCIe)',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [-0.95, 2.15, 5.42],
    photoKey: 'msi_pcie',
    summary: 'Dãy khe PCI / PCI Express dùng để lắp card đồ họa rời (GPU), card mạng LAN/Wi-Fi, card âm thanh hoặc card mở rộng cổng giao tiếp.',
    howTo: 'Tháo chắn khe tương ứng ở mặt sau case, mở chốt đuôi khe PCIe rồi ấn card thẳng xuống cho tới khi lẫy khóa gài lại.',
    caution: 'Các card đồ họa dài cần bắt vít giữ chắc ở pát sắt mặt sau case để tránh xệ khe PCIe.',
  },
  {
    stt: 5,
    id: 'ide_port',
    english: 'IDE Port',
    vietnamese: 'Cổng IDE',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [1.25, 0.62, 5.38],
    photoKey: 'ide_port',
    summary: 'Cổng chuẩn PATA 40 chân (rộng, hai hàng chân kim) trên bo mạch thế hệ cổ điển dùng cáp bẹ để nối ổ HDD/CD-DVD đời cũ.',
    howTo: 'Đối chiếu gờ khuyết trên đầu cáp IDE 40-pin khớp với rãnh giữa thân cổng trên mainboard.',
    caution: 'Chân kim IDE rất mảnh, cần cắm thẳng tay để tránh gập hoặc gãy chân đồng.',
  },
  {
    stt: 6,
    id: 'sata_ports',
    english: 'SATA Ports',
    vietnamese: 'Cổng SATA',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [2.28, 2.68, 5.42],
    photoKey: 'msi_sata',
    summary: 'Các cổng hình chữ L dùng kết nối truyền dữ liệu tốc độ cao tới ổ cứng HDD 3.5", SSD SATA 2.5" hoặc ổ quang.',
    howTo: 'Cắm đầu cáp dữ liệu SATA 7-pin theo đúng ngàm chữ L vào cổng trên bo mạch và đầu còn lại vào ổ cứng.',
    caution: 'Không bẻ gập cáp SATA quá gắt; một số bo mạch chia sẻ băng thông giữa khe M.2 và cổng SATA.',
  },
  {
    stt: 7,
    id: 'cmos_battery',
    english: 'CMOS Battery',
    vietnamese: 'Pin CMOS',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [2.02, 1.45, 5.35],
    photoKey: 'cmos_battery',
    summary: 'Viên pin cúc áo CR2032 3V cấp điện duy trì đồng hồ thời gian thực (RTC) và bộ nhớ cấu hình BIOS/UEFI khi tắt nguồn máy.',
    howTo: 'Khi cần xóa thiết lập BIOS (Clear CMOS), tắt hẳn nguồn điện, tháo pin CMOS khoảng 1–3 phút rồi lắp lại đúng cực (+ hướng lên).',
    caution: 'Nhấn nhẹ lẫy giữ bằng kim loại bên cạnh khay pin; không dùng vật sắc nạy mạnh làm vỡ đế nhựa.',
  },
  {
    stt: 8,
    id: 'southbridge',
    english: 'Southbridge',
    vietnamese: 'Chip cầu nam (Southbridge)',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [0.92, 2.21, 5.42],
    photoKey: 'southbridge',
    summary: 'Chipset quản lý các giao tiếp tốc độ thấp/trung bình như SATA, IDE, USB, âm thanh, BIOS và các khe PCI mở rộng.',
    howTo: 'Quan sát khối tản nhiệt nhôm/đồng ở vùng góc dưới-phải bo mạch; giữ thông thoáng luồng gió đi qua khu vực này.',
    caution: 'Không tháo bỏ khối tản nhiệt chipset trừ khi cần thay keo/miếng đệm tản nhiệt chuyên dụng.',
  },
  {
    stt: 9,
    id: 'northbridge',
    english: 'Northbridge',
    vietnamese: 'Chip cầu bắc (Northbridge)',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [-0.58, 4.05, 5.52],
    photoKey: 'northbridge',
    summary: 'Trong kiến trúc truyền thống, chip cầu bắc nằm ngay dưới CPU, điều phối kết nối băng thông cao giữa CPU, RAM và card đồ họa.',
    howTo: 'Nhận diện qua khối tản nhiệt kích thước lớn nằm ở vùng trung tâm giữa socket CPU và các khe mở rộng.',
    caution: 'Trên CPU hiện đại phần điều khiển RAM/PCIe đã tích hợp vào trong CPU, nhưng mô hình học tập giúp hiểu rõ sơ đồ truyền thống.',
  },
  {
    stt: 10,
    id: 'rear_io',
    english: 'Rear I/O Ports',
    vietnamese: 'Cụm cổng kết nối sau',
    group: 'board_detail',
    attachTo: 'placa',
    anchor: [-2.75, 5.35, 5.75],
    photoKey: 'rear_io',
    summary: 'Tập hợp các cổng giao tiếp hướng ra mặt sau case: PS/2, USB, LAN RJ45, xuất hình VGA/HDMI/DisplayPort và giắc âm thanh.',
    howTo: 'Gắn tấm chắn I/O Shield vào ô mặt sau vỏ máy (nếu rời) trước khi đặt bo mạch vào để mọi cổng vừa khít.',
    caution: 'Kiểm tra không để ngàm kim loại của tấm I/O Shield chui vào bên trong lỗ cổng USB hay LAN gây chập.',
  },
  {
    stt: 11,
    id: 'cpu',
    english: 'Microprocessor / CPU',
    vietnamese: 'Bộ vi xử lý (CPU)',
    group: 'internal',
    attachTo: 'cpu',
    anchor: [0, 0, 0],
    photoKey: 'intel',
    summary: 'Bộ não thực thi lệnh tính toán của máy tính; trong bộ phận này còn đi kèm cụm tản nhiệt + quạt làm mát đặt ngay phía trên lưng CPU.',
    howTo: 'Mở thanh gài socket trên mainboard, căn thẳng dấu tam giác vàng ở góc CPU với ký hiệu trên socket, đặt nhẹ không ấn rồi gài khóa và gắn tản nhiệt.',
    caution: 'Tuyệt đối không thả rơi CPU lên chân socket hay làm cong chân kim; luôn bôi keo tản nhiệt trước khi lắp quạt.',
  },
  {
    stt: 12,
    id: 'ram_memory',
    english: 'RAM Memory',
    vietnamese: 'Bộ nhớ RAM',
    group: 'internal',
    attachTo: 'ram',
    anchor: [0, 0, 0],
    photoKey: 'ddr4',
    summary: 'Bộ nhớ truy cập ngẫu nhiên lưu dữ liệu và chương trình đang chạy; mất dữ liệu khi tắt nguồn. Gồm 2 thanh chạy kênh đôi.',
    howTo: 'So khớp rãnh khuyết trên hàng chân đồng với gờ nổi trong khe RAM (#3), đặt thẳng đứng và ấn đều hai đầu đến khi chốt tự bật khớp.',
    caution: 'Cầm ở cạnh trên thanh RAM, hạn chế chạm tay vào hàng chân mạ vàng để tránh oxy hóa hoặc tĩnh điện.',
  },
  {
    stt: 13,
    id: 'hdd',
    english: 'Hard Disk Drive (HDD)',
    vietnamese: 'Ổ cứng cơ (HDD)',
    group: 'internal',
    attachTo: 'hdd',
    anchor: [0, 0, 0],
    photoKey: 'hdd',
    summary: 'Ổ lưu trữ từ tính có đĩa quay cơ học bên trong (thường chuẩn 3.5 inch), dung lượng lớn dùng lưu dữ liệu, phim ảnh và phần mềm.',
    howTo: 'Trượt ổ HDD vào khay 3.5" bên trong khoang ổ đĩa của vỏ máy, bắt chặt 4 ốc hông rồi cắm dây SATA dữ liệu + dây nguồn PSU.',
    caution: 'Tránh rung lắc hoặc va đập mạnh khi ổ đang quay để không gây hỏng đầu đọc và bad sector.',
  },
  {
    stt: 14,
    id: 'ssd',
    english: 'Solid State Drive (SSD)',
    vietnamese: 'Ổ cứng thể rắn (SSD)',
    group: 'internal',
    attachTo: 'ssd',
    anchor: [0, 0, 0],
    photoKey: 'sata',
    summary: 'Ổ lưu trữ dùng chip nhớ flash bán dẫn không có bộ phận chuyển động cơ học, tốc độ đọc/ghi nhanh vượt trội giúp cài Windows và khởi động tức thì.',
    howTo: 'Gắn ổ SSD 2.5" vào khay đáy/khay gắn SSD bằng 4 ốc nhỏ rồi kết nối cáp dữ liệu tới cổng SATA (#6) và dây cấp nguồn SATA từ PSU.',
    caution: 'Nên cài hệ điều hành lên SSD để tối ưu tốc độ toàn máy; dùng đúng loại ốc ren mịn cho SSD 2.5".',
  },
  {
    stt: 15,
    id: 'psu',
    english: 'Power Supply Unit (PSU)',
    vietnamese: 'Bộ nguồn (PSU)',
    group: 'internal',
    attachTo: 'psu',
    anchor: [0, 0, 0],
    photoKey: 'psu',
    summary: 'Chuyển đổi điện xoay chiều AC 220V từ ổ cắm tường sang các đường điện một chiều DC (+12V, +5V, +3.3V) nuôi bo mạch chủ, CPU, GPU và ổ cứng.',
    howTo: 'Đặt bộ nguồn vào khoang nguồn của case sao cho mặt ổ cắm dây điện và công tắc nguồn hướng ra mặt sau, vặn 4 ốc cố định ở mặt lưng.',
    caution: 'Không tháo vỏ kim loại của bộ nguồn vì tụ điện áp cao bên trong có thể gây giật ngay cả khi đã rút điện.',
  },
  {
    stt: 16,
    id: 'input_devices',
    english: 'Input Devices (Keyboard & Mouse)',
    vietnamese: 'Thiết bị nhập (Bàn phím & Chuột)',
    group: 'peripheral',
    attachTo: 'world',
    anchor: [5.5, 0.45, -3.9],
    photoKey: 'keyboard_mouse',
    summary: 'Bàn phím và chuột là thiết bị ngoại vi tiếp nhận thao tác gõ phím, điều khiển con trỏ từ người dùng gửi vào máy tính.',
    howTo: 'Cắm đầu USB (hoặc bộ thu không dây / giắc PS/2) của bàn phím và chuột vào các cổng USB ở cụm Rear I/O (#10) phía sau vỏ máy.',
    caution: 'Nếu cắm vào mặt sau thùng máy, nên dùng các cổng USB 2.0/3.0 màu đen hoặc xanh phù hợp thay vì cắm nhầm vào cổng mạng LAN.',
  },
  {
    stt: 17,
    id: 'monitor',
    english: 'Output Device (Monitor)',
    vietnamese: 'Thiết bị xuất (Màn hình)',
    group: 'peripheral',
    attachTo: 'monitor',
    anchor: [0, 0, 0],
    photoKey: 'monitor',
    summary: 'Màn hình hiển thị giao diện đồ họa, tín hiệu BIOS/POST và kết quả xử lý hình ảnh từ bo mạch chủ hoặc card đồ họa xuất ra.',
    howTo: 'Cắm dây tín hiệu hình ảnh (HDMI / DisplayPort / VGA) từ màn hình vào cổng xuất hình ở cụm Rear I/O (#10) hoặc GPU rời, rồi cấp nguồn cho màn hình.',
    caution: 'Nếu máy có gắn card đồ họa rời ở khe mở rộng (#4), luôn cắm dây màn hình vào cổng của card rời thay vì cổng trên mainboard.',
  },
] as const;

export type Lesson3GlbGroupKey =
  | 'tapa'
  | 'placa'
  | 'cpu_group'
  | 'ram_group'
  | 'hdd'
  | 'ssd'
  | 'psu';

export type Lesson3AssemblyStep = {
  id: string;
  order: number;
  title: string;
  short: string;
  targetLabel: string;
  focusStt: number;
  partStts: readonly number[];
  animateKeys: readonly Lesson3GlbGroupKey[];
  action: string;
  tip: string;
};

export const lesson3AssemblySteps: readonly Lesson3AssemblyStep[] = [
  {
    id: 'L3_S01',
    order: 1,
    title: 'Lắp Bo mạch chủ (#2) vào khay Case (#1)',
    short: 'Mainboard',
    targetLabel: 'Khay Mainboard',
    focusStt: 2,
    partStts: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    animateKeys: ['placa'],
    action: 'Kéo Bo mạch chủ (#2) từ bàn trưng bày thả vào Khay Mainboard trong Vỏ máy tính (#1).',
    tip: 'Trên mainboard có sẵn Khe RAM (#3), Khe mở rộng (#4), IDE (#5), SATA (#6), Pin CMOS (#7), Cầu nam (#8), Cầu bắc (#9) và Cụm cổng sau (#10).',
  },
  {
    id: 'L3_S02',
    order: 2,
    title: 'Lắp Bộ vi xử lý CPU (#11) & Tản nhiệt',
    short: 'CPU + Quạt',
    targetLabel: 'Socket CPU',
    focusStt: 11,
    partStts: [11],
    animateKeys: ['cpu_group'],
    action: 'Kéo CPU & Tản nhiệt (#11) từ bàn trưng bày thả đúng vào Socket CPU trên bo mạch chủ.',
    tip: 'Đặt CPU êm nhẹ theo dấu tam giác vàng trước khi hạ cụm quạt tản nhiệt lên trên.',
  },
  {
    id: 'L3_S03',
    order: 3,
    title: 'Lắp 2 thanh Bộ nhớ RAM (#12) vào Khe RAM (#3)',
    short: 'RAM Memory',
    targetLabel: 'Khe cắm RAM',
    focusStt: 12,
    partStts: [12, 3],
    animateKeys: ['ram_group'],
    action: 'Kéo 2 thanh Bộ nhớ RAM (#12) thả vào vùng Khe cắm RAM (#3) cạnh socket CPU.',
    tip: 'So khớp rãnh khuyết lệch tâm với gờ nổi trong khe DIMM trước khi ấn xuống.',
  },
  {
    id: 'L3_S04',
    order: 4,
    title: 'Lắp Ổ cứng cơ HDD (#13) vào khay 3.5"',
    short: 'Ổ HDD',
    targetLabel: 'Khay HDD 3.5"',
    focusStt: 13,
    partStts: [13, 6],
    animateKeys: ['hdd'],
    action: 'Kéo Ổ cứng cơ HDD (#13) thả vào Khay HDD 3.5" ở khoang trước thùng máy.',
    tip: 'Đầu cổng SATA hướng vào trong để nối dây về Cổng SATA (#6) trên mainboard.',
  },
  {
    id: 'L3_S05',
    order: 5,
    title: 'Lắp Ổ cứng thể rắn SSD (#14) vào khay 2.5"',
    short: 'Ổ SSD',
    targetLabel: 'Khay SSD 2.5"',
    focusStt: 14,
    partStts: [14, 6],
    animateKeys: ['ssd'],
    action: 'Kéo Ổ cứng thể rắn SSD (#14) thả vào Khay SSD 2.5" ngay dưới khay HDD.',
    tip: 'Nên cài hệ điều hành lên SSD để tối ưu tốc độ khởi động và mở ứng dụng.',
  },
  {
    id: 'L3_S06',
    order: 6,
    title: 'Lắp Bộ nguồn PSU (#15) vào khoang nguồn',
    short: 'PSU',
    targetLabel: 'Khoang Nguồn PSU',
    focusStt: 15,
    partStts: [15],
    animateKeys: ['psu'],
    action: 'Kéo Bộ nguồn ATX (#15) thả vào Khoang Nguồn PSU ở góc trên-sau vỏ máy.',
    tip: 'Hướng mặt ổ cắm dây điện 220V và công tắc nguồn ra phía mặt lưng vỏ máy.',
  },
  {
    id: 'L3_S07',
    order: 7,
    title: 'Đóng Nắp hông Vỏ máy tính (#1)',
    short: 'Nắp hông',
    targetLabel: 'Mặt hông Case',
    focusStt: 1,
    partStts: [1],
    animateKeys: ['tapa'],
    action: 'Kéo Nắp hông Case từ bên trái thả vào Mặt hông Case để hoàn thiện thùng máy.',
    tip: 'Kiểm tra lại toàn bộ dây nguồn và ốc vít trước khi gài kín nắp hông.',
  },
  {
    id: 'L3_S08',
    order: 8,
    title: 'Kết nối Ngoại vi: Bàn phím/Chuột (#16) & Màn hình (#17)',
    short: 'Ngoại vi',
    targetLabel: 'Cụm cổng sau',
    focusStt: 17,
    partStts: [16, 17, 10],
    animateKeys: [],
    action: 'Kéo thiết bị ngoại vi hoặc chọn Cụm cổng sau (#10) để kết nối Bàn phím/Chuột (#16) và Màn hình (#17).',
    tip: 'Cắm dây hình ảnh từ Màn hình (#17) và USB Bàn phím/Chuột (#16) vào Cụm cổng kết nối sau (#10).',
  },
] as const;

export type Lesson3DropResult =
  | { ok: true; message: string }
  | { ok: false; reason: 'wrong_part' | 'wrong_slot' | 'missed'; message: string };

export function tryDropLesson3(
  stepIndex: number,
  draggedStt: number,
  targetStepIdx: number | null,
): Lesson3DropResult {
  const step = lesson3AssemblySteps[stepIndex];
  if (!step) {
    return { ok: false, reason: 'missed', message: 'Không tìm thấy bước lắp ráp.' };
  }
  const expectedStts =
    step.id === 'L3_S08'
      ? new Set([16, 17])
      : step.id === 'L3_S01'
        ? new Set([2, 3, 4, 5, 6, 7, 8, 9, 10])
        : new Set([step.focusStt]);
  if (!expectedStts.has(draggedStt)) {
    const draggedPart = lesson3PartByStt(draggedStt);
    return {
      ok: false,
      reason: 'wrong_part',
      message: `Bước ${step.order} cần lắp "${step.short}", không phải "${draggedPart.vietnamese}". Hãy kéo đúng linh kiện ở bước này.`,
    };
  }
  if (targetStepIdx === null) {
    return {
      ok: false,
      reason: 'missed',
      message: `Bạn chưa thả trúng vùng "${step.targetLabel}". Hãy kéo sát vào chốt mục tiêu đang sáng trên vỏ máy.`,
    };
  }
  if (targetStepIdx !== stepIndex) {
    const wrongStep = lesson3AssemblySteps[targetStepIdx];
    return {
      ok: false,
      reason: 'wrong_slot',
      message: `Sai vị trí! "${step.short}" không lắp vào "${wrongStep?.targetLabel ?? 'vị trí này'}", mà phải lắp vào "${step.targetLabel}".`,
    };
  }
  return {
    ok: true,
    message: `Chính xác! Đã lắp xong "${step.short}" vào "${step.targetLabel}".`,
  };
}

const byId = new Map(lesson3Annotations.map((item) => [item.id, item]));
const byStt = new Map(lesson3Annotations.map((item) => [item.stt, item]));

export const lesson3PartById = (id: Lesson3PartId) => byId.get(id) ?? lesson3Annotations[0];
export const lesson3PartByStt = (stt: number) => byStt.get(stt) ?? lesson3Annotations[0];
