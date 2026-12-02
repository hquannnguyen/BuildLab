export type Lesson4PartId =
  | 'case'
  | 'psu'
  | 'motherboard'
  | 'cpu'
  | 'm2'
  | 'ram'
  | 'ssd'
  | 'gpu'
  | 'radiator'
  | 'fans'
  | 'watercooling'
  | 'glass';

export type Lesson4Group = 'chassis' | 'core' | 'liquid' | 'enclosure';

export type Lesson4PhotoKey =
  | 'pc_case'
  | 'psu'
  | 'board'
  | 'intel'
  | 'm2_nvme_pro'
  | 'ddr5'
  | 'sata'
  | 'gpu'
  | 'aio'
  | 'case_fan'
  | 'custom_loop'
  | 'case_glass';

export type Lesson4Part = {
  stt: number;
  id: Lesson4PartId;
  english: string;
  vietnamese: string;
  short: string;
  targetLabel: string;
  group: Lesson4Group;
  nodeNames: readonly string[];
  /** World-space explode offset vector in GLB units */
  explodeOffset: readonly [number, number, number];
  photoKey: Lesson4PhotoKey;
  summary: string;
  howTo: string;
  caution: string;
};

export const lesson4GroupLabels: Record<Lesson4Group, string> = {
  chassis: 'Khung & Nguồn',
  core: 'Linh kiện cốt lõi',
  liquid: 'Tản nước Custom & GPU',
  enclosure: 'Hoàn thiện kính',
};

export const lesson4Parts: readonly Lesson4Part[] = [
  {
    stt: 1,
    id: 'case',
    english: 'Open-Glass Gaming Chassis',
    vietnamese: 'Khung Vỏ Case Kính Cỡ Lớn',
    short: 'Khung Vỏ',
    targetLabel: 'Bệ lắp đặt PC',
    group: 'chassis',
    nodeNames: ['Case'],
    explodeOffset: [0, 2.2, -5.5],
    photoKey: 'pc_case',
    summary: 'Khung sườn kim loại cỡ lớn (Full-Tower) hỗ trợ gắn bo mạch ATX, két tản nhiệt nước 360mm ở cạnh bên và 3 mặt kính cường lực.',
    howTo: 'Tháo rời các tấm kính trước, đỉnh và hông để tạo không gian lắp đặt rộng rãi cho hệ thống tản nước custom.',
    caution: 'Đặt khung vỏ lên mặt bàn phẳng, chắc chắn vì hệ thống tản nước custom sau khi lắp rất nặng.',
  },
  {
    stt: 2,
    id: 'psu',
    english: 'High-Wattage PSU',
    vietnamese: 'Bộ Nguồn Công Suất Cao (PSU)',
    short: 'Nguồn PSU',
    targetLabel: 'Khoang PSU đáy vỏ',
    group: 'chassis',
    nodeNames: ['PSU'],
    explodeOffset: [-9.0, -2.5, 2.0],
    photoKey: 'psu',
    summary: 'Bộ nguồn công suất lớn (750W–1000W+) cấp điện ổn định cho CPU, GPU RTX 2080 Ti, bơm tản nước và 3 quạt RGB.',
    howTo: 'Đặt PSU vào khoang đáy bên trái vỏ máy, hướng quạt hút gió xuống khe đáy có lưới lọc bụi và bắt 4 vít mặt sau.',
    caution: 'Luôn kiểm tra đủ đầu cấp nguồn 24-pin ATX, 8-pin CPU và 2 đầu 8-pin PCIe rời cho card đồ họa.',
  },
  {
    stt: 3,
    id: 'motherboard',
    english: 'Gaming ATX Motherboard',
    vietnamese: 'Bo Mạch Chủ Gaming (Mainboard)',
    short: 'Mainboard',
    targetLabel: 'Khay Mainboard ATX',
    group: 'core',
    nodeNames: ['MotherBoard'],
    explodeOffset: [-10.5, 1.5, 4.5],
    photoKey: 'board',
    summary: 'Bo mạch chủ gaming với cụm tản nhiệt VRM kích thước lớn, tấm chắn I/O tích hợp, 4 khe RAM, khe M.2 và khe PCIe x16 bọc thép.',
    howTo: 'Đặt bo mạch chủ khớp lên hệ thống chân đồng (spacer) trên vách vỏ và siết ốc đều tay theo thứ tự từ giữa ra mép.',
    caution: 'Cắm sẵn dây nguồn 8-pin CPU phía góc trên trước khi lắp két tản nhiệt nước để tránh vướng tay.',
  },
  {
    stt: 4,
    id: 'cpu',
    english: 'Desktop Microprocessor (CPU)',
    vietnamese: 'Bộ Vi Xử Lý (CPU)',
    short: 'CPU',
    targetLabel: 'Socket CPU',
    group: 'core',
    nodeNames: ['CPU'],
    explodeOffset: [-8.0, 5.5, 7.5],
    photoKey: 'intel',
    summary: 'CPU đa nhân hiệu năng cao nằm trong khung giữ socket trên bo mạch chủ, được làm mát trực tiếp bằng block nước đồng.',
    howTo: 'Mở thanh gài socket, đặt CPU đúng dấu tam giác định vị, hạ nắp giữ và gài lại lẫy kim loại.',
    caution: 'Lau sạch bề mặt lưng CPU (IHS) và tra keo tản nhiệt trước khi ốp block nước lên trên.',
  },
  {
    stt: 5,
    id: 'm2',
    english: 'M.2 NVMe Solid State Drive',
    vietnamese: 'Ổ Cứng SSD M.2 NVMe',
    short: 'SSD M.2',
    targetLabel: 'Khe M.2 NVMe',
    group: 'core',
    nodeNames: ['M2'],
    explodeOffset: [-5.5, -1.0, 8.2],
    photoKey: 'm2_nvme_pro',
    summary: 'Ổ SSD chuẩn M.2 NVMe cắm trực tiếp lên bề mặt mainboard ngay dưới khe card đồ họa, cho tốc độ đọc/ghi hàng nghìn MB/s.',
    howTo: 'Đưa đầu ổ M.2 vào khe ở góc nghiêng ~20°, ấn nhẹ xuống trụ giữ và vặn ốc hoặc khóa ngàm cố định.',
    caution: 'Tháo lớp seal nilon dưới tấm tản nhiệt M.2 (nếu có) trước khi ép lên chip nhớ SSD.',
  },
  {
    stt: 6,
    id: 'ram',
    english: '4x RGB Memory Modules (RAM)',
    vietnamese: 'Bộ 4 Thanh RAM RGB (Quad-DIMM)',
    short: '4x RAM',
    targetLabel: '4 Khe cắm RAM',
    group: 'core',
    nodeNames: ['RAM', 'RAM1', 'RAM2', 'RAM3'],
    explodeOffset: [-3.5, 6.2, 8.5],
    photoKey: 'ddr5',
    summary: '4 thanh RAM tản nhiệt RGB lắp kín cả 4 khe DIMM bên phải socket CPU, tối đa hóa dung lượng và băng thông bộ nhớ.',
    howTo: 'Mở chốt hai đầu 4 khe DIMM, so đúng rãnh khuyết lệch tâm và nhấn từng thanh thẳng xuống đến khi ngàm tự khóa.',
    caution: 'Không lắp lẫn lộn kit RAM khác bus/latency khi chạy đủ cả 4 khe ở tốc độ XMP/EXPO cao.',
  },
  {
    stt: 7,
    id: 'ssd',
    english: '2.5" SATA Solid State Drive',
    vietnamese: 'Ổ Cứng SSD SATA 2.5"',
    short: 'SSD 2.5"',
    targetLabel: 'Khay SSD 2.5"',
    group: 'core',
    nodeNames: ['SSD'],
    explodeOffset: [1.5, 4.8, -4.8],
    photoKey: 'sata',
    summary: 'Ổ lưu trữ SSD chuẩn SATA 2.5 inch gắn gọn trên khay đứng cạnh bo mạch chủ để mở rộng kho lưu game và dữ liệu.',
    howTo: 'Cố định SSD 2.5" vào khay gắn cạnh mainboard rồi đi dây cáp SATA dữ liệu & dây nguồn xuống PSU.',
    caution: 'Giữ dây cáp đi vòng gọn qua lỗ luồn cao su của vỏ máy để không lộ dây mặt trước.',
  },
  {
    stt: 8,
    id: 'gpu',
    english: 'GeForce RTX 2080 Ti Graphics Card',
    vietnamese: 'Card Đồ Họa RTX 2080 Ti',
    short: 'RTX 2080 Ti',
    targetLabel: 'Khe PCIe RTX 2080 Ti',
    group: 'liquid',
    nodeNames: ['RTX2080ti'],
    explodeOffset: [-2.8, -2.0, 9.8],
    photoKey: 'gpu',
    summary: 'Card đồ họa rời 2 quạt tản nhiệt (LeftFan & RightFan quay liên tục khi hoạt động), gắn vào khe PCIe x16 chính.',
    howTo: 'Tháo 2 chắn khe PCIe sau vỏ máy, mở lẫy đuôi khe PCIe_1, ấn card thẳng vào khe, bắt vít giữ và cắm 2 dây nguồn PCIe.',
    caution: 'Do card nặng, kiểm tra card ngồi khít hoàn toàn vào khe PCIe trước khi siết ốc mặt sau.',
  },
  {
    stt: 9,
    id: 'radiator',
    english: '360mm Liquid Cooling Radiator',
    vietnamese: 'Két Tản Nhiệt Nước 360mm (Radiator)',
    short: 'Két Nước 360',
    targetLabel: 'Khung Két Nước 360',
    group: 'liquid',
    nodeNames: ['Radiator'],
    explodeOffset: [10.5, 0, -5.5],
    photoKey: 'aio',
    summary: 'Két trao đổi nhiệt lá nhôm/đồng kích thước 360mm lắp đứng phía cạnh hông phải vỏ máy, tỏa nhiệt dung dịch ra ngoài qua 3 quạt.',
    howTo: 'Ốp két tản nhiệt vào khung bắt quạt 360mm bên cạnh khay mainboard với hai cổng ren ống (fitting) hướng vào trong.',
    caution: 'Súc rửa sạch két nước bằng nước cất trước khi lắp vào vòng lặp custom để tránh cặn bám block CPU.',
  },
  {
    stt: 10,
    id: 'fans',
    english: '3x RGB Cooling Fans (Corsair)',
    vietnamese: 'Bộ 3 Quạt Tản Nhiệt RGB',
    short: '3 Quạt RGB',
    targetLabel: 'Mặt gắn 3 Quạt RGB',
    group: 'liquid',
    nodeNames: ['Corsair_Fan', 'Corsair_Fan1', 'Corsair_Fan2'],
    explodeOffset: [9.5, 0, 6.2],
    photoKey: 'case_fan',
    summary: '3 quạt 120mm vòng sáng RGB gắn đồng trục trên bề mặt két nước 360mm để thổi luồng khí áp suất tĩnh cao qua các lá tản nhiệt.',
    howTo: 'Cố định 3 quạt sát lên mặt két nước bằng bộ 12 vít dài chuyên dụng rồi gom dây PWM & RGB ra khoang sau.',
    caution: 'Không dùng vít quá dài xuyên thủng ống dẫn nước bên trong lõi két Radiator.',
  },
  {
    stt: 11,
    id: 'watercooling',
    english: 'Custom Water-Cooling Loop (Block, Pump & Hard Tubes)',
    vietnamese: 'Hệ Thống Tản Nước Custom (Block, Bơm & Ống Cứng)',
    short: 'Tản Nước Custom',
    targetLabel: 'Khớp Tản Nước Custom',
    group: 'liquid',
    nodeNames: ['WaterCooling'],
    explodeOffset: [2.5, 2.0, 12.2],
    photoKey: 'custom_loop',
    summary: 'Cụm tuần hoàn dung dịch hoàn chỉnh gồm Block tản CPU, bình chứa kiêm bơm áp lực cao (Reservoir/Pump) và hệ thống ống cứng uốn góc 90°.',
    howTo: 'Gắn CPU Waterblock lên socket, cố định chân bơm/bình nước lên khung, lắp ống cứng vào các khớp nối nén (compression fitting) rồi chạy test rò rỉ 24h.',
    caution: 'Tuyệt đối kiểm tra kín khí/kín nước bằng bơm mồi PSU trước khi cấp điện vào mainboard và GPU.',
  },
  {
    stt: 12,
    id: 'glass',
    english: '3x Tempered Glass Panels (Front, Top, Side)',
    vietnamese: 'Bộ 3 Tấm Kính Cường Lực',
    short: '3 Tấm Kính',
    targetLabel: 'Khung 3 Tấm Kính',
    group: 'enclosure',
    nodeNames: ['GlassFront', 'GlassTop', 'GlassSide'],
    explodeOffset: [10.8, 1.5, 3.2],
    photoKey: 'case_glass',
    summary: 'Ba tấm kính cường lực trong suốt bao phủ mặt trước, mặt đỉnh và mặt hông giúp khoe trọn hệ thống tản nước custom & đèn RGB.',
    howTo: 'Lắp lần lượt tấm kính đỉnh (GlassTop), mặt trước (GlassFront) và cuối cùng là mặt hông (GlassSide) kèm đệm cao su chống rung.',
    caution: 'Đặt kính lên bề mặt mềm như vải hoặc thảm khi tháo rời; tránh gõ góc kính xuống nền gạch men.',
  },
] as const;

const byId = new Map(lesson4Parts.map((item) => [item.id, item]));
const byStt = new Map(lesson4Parts.map((item) => [item.stt, item]));

export const lesson4PartById = (id: Lesson4PartId) => byId.get(id) ?? lesson4Parts[0];
export const lesson4PartByStt = (stt: number) => byStt.get(stt) ?? lesson4Parts[0];

export type Lesson4DropResult =
  | { ok: true; message: string }
  | { ok: false; reason: 'wrong_part' | 'wrong_slot' | 'missed'; message: string };

export function tryDropLesson4(
  stepIndex: number,
  draggedStt: number,
  droppedTargetStt: number | null,
): Lesson4DropResult {
  const expected = lesson4Parts[stepIndex];
  if (!expected) {
    return { ok: false, reason: 'missed', message: 'Không tìm thấy bước lắp ráp.' };
  }
  if (draggedStt !== expected.stt) {
    const picked = lesson4PartByStt(draggedStt);
    return {
      ok: false,
      reason: 'wrong_part',
      message: `Bước ${expected.stt} cần lắp "${expected.short}", không phải "${picked.short}". Hãy kéo đúng linh kiện ở bước này.`,
    };
  }
  if (droppedTargetStt === null) {
    return {
      ok: false,
      reason: 'missed',
      message: `Bạn chưa thả trúng chốt "${expected.targetLabel}". Hãy kéo sát vào vòng tròn mục tiêu.`,
    };
  }
  if (droppedTargetStt !== expected.stt) {
    const wrongTarget = lesson4PartByStt(droppedTargetStt);
    return {
      ok: false,
      reason: 'wrong_slot',
      message: `Sai vị trí! "${expected.short}" không lắp vào "${wrongTarget.targetLabel}", mà phải lắp vào "${expected.targetLabel}".`,
    };
  }
  return {
    ok: true,
    message: `Chính xác! Đã lắp "${expected.short}" vào "${expected.targetLabel}".`,
  };
}
