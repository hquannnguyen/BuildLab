export type PcPartId =
  | 'bottom'
  | 'rear'
  | 'moboMount'
  | 'standoffs'
  | 'psu'
  | 'motherboard'
  | 'cpu'
  | 'nvme'
  | 'ram'
  | 'cooler'
  | 'gpu'
  | 'fans'
  | 'front'
  | 'top'
  | 'sidePanel'
  | 'glassPanel';

export type Vec3 = readonly [number, number, number];
export type PartGroup = 'chassis' | 'core' | 'cooling' | 'enclosure';

export type DesktopPcPart = {
  id: PcPartId;
  order: number;
  code: string;
  name: string;
  short: string;
  qty: number;
  group: PartGroup;
  anchor: Vec3;
  explodeOffset: Vec3;
  summary: string;
  howTo: string;
  caution: string;
  fasteners: string;
};

export const groupLabels: Record<PartGroup, string> = {
  chassis: 'Khung vỏ',
  core: 'Linh kiện chính',
  cooling: 'Tản nhiệt & GPU',
  enclosure: 'Hoàn thiện vỏ',
};

/**
 * Ordered assembly sequence derived from `desktop-pc/pc_exploded.jpg` BOM
 * and `desktop-pc/pc_cad.jpg` layout.
 */
export const desktopPcParts: readonly DesktopPcPart[] = [
  {
    id: 'bottom',
    order: 1,
    code: 'PC-P-001',
    name: 'Khung đáy & 4 chân đế',
    short: 'Đáy vỏ',
    qty: 1,
    group: 'chassis',
    anchor: [0, 0, -17.4],
    explodeOffset: [0, 0, -12],
    summary: 'Đế chịu lực chính của thùng máy, tích hợp lưới lọc bụi nguồn và 4 chân chống trượt.',
    howTo: 'Đặt khung đáy lên mặt bàn phẳng, hướng mặt có rãnh lưới hút gió nguồn về phía sau.',
    caution: 'Kiểm tra đủ 4 chân đệm cao su trước khi dựng khung nặng lên trên.',
    fasteners: 'Đúc liền khối + đệm chân đế',
  },
  {
    id: 'rear',
    order: 2,
    code: 'PC-P-019 · PC-P-002',
    name: 'Mặt sau & ngàm PCIe',
    short: 'Mặt sau',
    qty: 1,
    group: 'chassis',
    anchor: [-19.4, 0, 1.5],
    explodeOffset: [-17, 0, 0],
    summary: 'Khung sau chứa cửa I/O bo mạch chủ, vị trí quạt hút sau, khe mở rộng PCIe và khoang PSU.',
    howTo: 'Ghép mặt sau vuông góc với khung đáy và cố định vào gờ dưới bằng ốc vỏ máy.',
    caution: 'Chỉ tháo đúng các ngàm PCIe (PC-P-002) tương ứng với khe cắm card đồ họa sẽ lắp.',
    fasteners: 'Ốc khung vỏ (PC-P-020)',
  },
  {
    id: 'moboMount',
    order: 3,
    code: 'PC-P-014',
    name: 'Khay đỡ bo mạch chủ',
    short: 'Khay main',
    qty: 1,
    group: 'chassis',
    anchor: [0, -5.2, 3.0],
    explodeOffset: [0, -12, 0],
    summary: 'Tấm vách dựng đứng ngăn khoang linh kiện với khoang đi dây phía sau, có ô khoét sau socket CPU.',
    howTo: 'Bắt khay vào khung đáy và cạnh mặt sau; hướng các lỗ đi dây có gioăng cao su sang bên phải.',
    caution: 'Ô khoét lớn phía sau socket giúp thay gá tản nhiệt về sau mà không cần tháo bo mạch.',
    fasteners: 'Ốc khung vỏ (PC-P-020)',
  },
  {
    id: 'standoffs',
    order: 4,
    code: 'PC-P-015',
    name: '7 chân đồng đỡ bo mạch',
    short: 'Chân đồng',
    qty: 7,
    group: 'chassis',
    anchor: [-6.5, -4.4, 5.5],
    explodeOffset: [0, 5.5, 0],
    summary: 'Các trụ đồng tạo khoảng hở cách điện giữa mặt lưng PCB bo mạch chủ và khay thép.',
    howTo: 'Vặn chặt đủ 7 trụ đồng vào các lỗ ren khớp đúng chuẩn bo mạch (ATX / mATX).',
    caution: 'Không lắp dư trụ đồng ở vị trí không có lỗ vít trên bo mạch vì có thể gây chập mạch mặt lưng PCB.',
    fasteners: '7 trụ ren đồng M3',
  },
  {
    id: 'psu',
    order: 5,
    code: 'PC-P-017',
    name: 'Bộ nguồn PSU Modular',
    short: 'Nguồn PSU',
    qty: 1,
    group: 'core',
    anchor: [-11.8, 0.5, -12.2],
    explodeOffset: [-12, 7, -5],
    summary: 'Cung cấp điện áp DC ổn định cho bo mạch chủ, CPU, GPU và ổ lưu trữ.',
    howTo: 'Đưa bộ nguồn vào khoang dưới, hướng quạt hút xuống lưới lọc đáy và mặt cổng cắm modular hướng ra ngoài để dễ cắm dây.',
    caution: 'Tắt công tắc nguồn (O) và chưa cắm dây điện lưới trong suốt quá trình lắp ráp.',
    fasteners: '4 ốc PSU mặt sau',
  },
  {
    id: 'motherboard',
    order: 6,
    code: 'PC-P-016',
    name: 'Bo mạch chủ (Motherboard)',
    short: 'Bo mạch',
    qty: 1,
    group: 'core',
    anchor: [-7.0, -3.5, 5.2],
    explodeOffset: [0, 8.5, 0],
    summary: 'Bảng mạch trung tâm kết nối CPU, RAM, khe M.2, khe PCIe x16 cho GPU và các đầu cấp nguồn.',
    howTo: 'Đưa cụm cổng I/O áp sát lỗ mặt sau trước, rồi hạ nhẹ các lỗ bắt vít khớp đúng lên 7 chân đồng.',
    caution: 'Siết vít vừa tay theo thứ tự đối xứng, không tì tay mạnh vào tụ điện hay chân socket.',
    fasteners: '7 vít bo mạch (PC-P-020)',
  },
  {
    id: 'cpu',
    order: 7,
    code: 'PC-P-004',
    name: 'Bộ vi xử lý CPU',
    short: 'CPU',
    qty: 1,
    group: 'core',
    anchor: [-8.0, -1.8, 9.5],
    explodeOffset: [0, 12.5, 0],
    summary: 'Bộ xử lý trung tâm đặt vào socket trên bo mạch chủ với điểm đánh dấu tam giác định hướng.',
    howTo: 'Mở ngàm giữ socket, căn dấu tam giác góc CPU trùng đúng dấu trên góc socket, đặt nhẹ thẳng xuống rồi gài khóa.',
    caution: 'Tuyệt đối không ấn mạnh hoặc trượt CPU trên mặt chân tiếp xúc (pin) của socket.',
    fasteners: 'Khóa ngàm socket tích hợp',
  },
  {
    id: 'nvme',
    order: 8,
    code: 'M.2 NVMe',
    name: 'Ổ cứng SSD M.2 NVMe',
    short: 'SSD M.2',
    qty: 1,
    group: 'core',
    anchor: [-6.6, -2.0, 3.6],
    explodeOffset: [0, 11.5, 0],
    summary: 'Ổ lưu trữ tốc độ cao chuẩn M.2 cắm trực tiếp lên bo mạch chủ, không cần dây nguồn rời.',
    howTo: 'Cắm đầu chân vàng (key M) nghiêng khoảng 20° vào khe M.2, ấn nhẹ đầu còn lại xuống trụ ốc và khóa chặt.',
    caution: 'Kiểm tra đúng chiều rãnh khuyết trên chân cắm trước khi đẩy vào khe.',
    fasteners: '1 vít nhỏ M2 hoặc chốt gài nhanh',
  },
  {
    id: 'ram',
    order: 9,
    code: 'PC-P-018',
    name: 'Bộ nhớ RAM (4 thanh)',
    short: 'RAM x4',
    qty: 4,
    group: 'core',
    anchor: [-0.4, -0.5, 10.2],
    explodeOffset: [0, 14.0, 0],
    summary: 'Các thanh bộ nhớ truy cập ngẫu nhiên gắn vào dãy khe DIMM đứng cạnh socket CPU.',
    howTo: 'Bật chốt hai đầu khe DIMM, căn rãnh khuyết dưới chân RAM khớp với gờ trong khe rồi nhấn đều hai đầu tới khi nghe tiếng tách.',
    caution: 'Nếu chỉ lắp 2 thanh, ưu tiên khe A2 và B2 theo sơ đồ bo mạch; kiểm tra đúng thế hệ DDR4/DDR5.',
    fasteners: 'Ngàm khóa 2 đầu khe DIMM',
  },
  {
    id: 'cooler',
    order: 10,
    code: 'PC-P-013',
    name: 'Tản nhiệt tháp đôi CPU',
    short: 'Tản CPU',
    qty: 1,
    group: 'cooling',
    anchor: [-7.8, 2.2, 9.8],
    explodeOffset: [0, 18.5, 0],
    summary: 'Cụm tản nhiệt 2 tháp lá nhôm, ống đồng dẫn nhiệt và quạt giữa giúp hạ nhiệt cho CPU.',
    howTo: 'Thoa một lượng nhỏ keo tản nhiệt lên lưng CPU (nếu chưa có sẵn), đặt đế đồng áp đều lên CPU, siết luân phiên hai ốc gá và cắm dây quạt vào đầu CPU_FAN.',
    caution: 'Nhớ bóc lớp nilon bảo vệ mặt đế đồng trước khi đặt lên CPU.',
    fasteners: 'Khung gá & 2 ốc lò xo',
  },
  {
    id: 'gpu',
    order: 11,
    code: 'PC-A-002',
    name: 'Card đồ họa rời (GPU)',
    short: 'Card GPU',
    qty: 1,
    group: 'cooling',
    anchor: [-6.2, 1.5, -0.4],
    explodeOffset: [0, 16.5, -2],
    summary: 'Cụm đồ họa gồm tấm backplate trên, khối lá tản nhiệt, vỏ quạt kép và đầu cấp nguồn PCIe.',
    howTo: 'Mở chốt cuối khe PCIe x16 trên bo mạch, đưa chân card thẳng vào khe tới khi khóa bật lại, bắt vít cố định đuôi card vào khung sau và cắm dây nguồn PCIe.',
    caution: 'Đảm bảo ngàm PCIe ở mặt sau đã tháo đủ 2 khe trước khi hạ card vào vị trí.',
    fasteners: '2 vít cố định ở ngàm sau',
  },
  {
    id: 'fans',
    order: 12,
    code: 'PC-A-001',
    name: '4 quạt tản nhiệt vỏ máy',
    short: '4 Quạt vỏ',
    qty: 4,
    group: 'cooling',
    anchor: [17.6, 0.5, 3.2],
    explodeOffset: [12, 0, 0],
    summary: 'Hệ thống đối lưu gió: 2 quạt trước hút khí mát, 1 quạt hông dưới bổ trợ luồng khí và 1 quạt sau thổi khí nóng ra ngoài.',
    howTo: 'Bắt 2 quạt mặt trước theo chiều hút gió vào trong, 1 quạt mặt sau theo chiều thổi gió ra sau, sau đó cắm dây vào chân SYS_FAN.',
    caution: 'Quan sát mũi tên hướng gió đúc trên cạnh khung quạt để tránh lắp ngược chiều đối lưu.',
    fasteners: '16 vít ren thô chuyên dụng cho quạt',
  },
  {
    id: 'front',
    order: 13,
    code: 'PC-P-007',
    name: 'Mặt nạ trước & cụm nút nguồn',
    short: 'Mặt trước',
    qty: 1,
    group: 'enclosure',
    anchor: [20.4, 0, 2.0],
    explodeOffset: [19, 0, 0],
    summary: 'Mặt nạ lưới tổ ong thoáng khí phía trước tích hợp cụm công tắc nguồn vát góc phía trên.',
    howTo: 'Cắm dây nút nguồn (POWER SW) và LED vào cụm chân Front Panel trên bo mạch trước khi ốp mặt nạ vào khung.',
    caution: 'Ấn đều các chấu gài dọc hai bên mặt trước để không gãy lẫy nhựa.',
    fasteners: 'Chấu gài + vít giữ mặt trước',
  },
  {
    id: 'top',
    order: 14,
    code: 'PC-P-022',
    name: 'Nắp trên vỏ máy',
    short: 'Nắp trên',
    qty: 1,
    group: 'enclosure',
    anchor: [0, 0, 19.3],
    explodeOffset: [0, 0, 14],
    summary: 'Nắp che phía trên khung máy có khe thoát khí nóng hướng lên trên.',
    howTo: 'Đặt nắp trên khớp với gờ khung mặt trước và mặt sau, trượt nhẹ vào ngàm rồi bắt vít giữ phía sau.',
    caution: 'Kiểm tra dây cấp nguồn CPU 8-pin phía góc trên không bị kẹt dưới mép nắp.',
    fasteners: 'Ốc vỏ máy (PC-P-020)',
  },
  {
    id: 'sidePanel',
    order: 15,
    code: 'PC-P-021',
    name: 'Nắp hông thép (khoang đi dây)',
    short: 'Nắp phải',
    qty: 1,
    group: 'enclosure',
    anchor: [0, -9.8, 0.5],
    explodeOffset: [0, -18, 0],
    summary: 'Tấm thép che kín toàn bộ phần dây nguồn đi sau khay bo mạch chủ.',
    howTo: 'Gom gọn và buộc cố định bó dây nguồn sau khay main trước khi trượt nắp thép vào rãnh và vặn 2 ốc sau.',
    caution: 'Không ép mạnh nếu bó dây bị cộm để tránh cong nắp hoặc đứt dây.',
    fasteners: '2 ốc vặn tay phía sau',
  },
  {
    id: 'glassPanel',
    order: 16,
    code: 'PC-P-008 · PC-P-003',
    name: 'Mặt kính cường lực & ốc vặn tay',
    short: 'Mặt kính',
    qty: 1,
    group: 'enclosure',
    anchor: [0, 9.8, 0.5],
    explodeOffset: [0, 23, 0],
    summary: 'Mặt kính cường lực trong suốt giúp quan sát toàn bộ linh kiện bên trong sau khi hoàn thiện.',
    howTo: 'Đặt mặt kính áp nhẹ vào 4 đệm cao su ở góc khung trái, giữ bằng một tay rồi vặn 4 ốc đầu lớn (PC-P-003) vào từng góc.',
    caution: 'Thao tác trên bề mặt mềm, tránh để cạnh kính chạm trực tiếp xuống nền gạch cứng.',
    fasteners: '4 ốc vặn tay có đệm cao su (PC-P-003)',
  },
];

export function partById(id: PcPartId): DesktopPcPart {
  return desktopPcParts.find((part) => part.id === id) ?? desktopPcParts[0];
}

/**
 * Computes each part's 3D translation offset given an `explode` factor [0..1]
 * and optional guided-assembly state (`visibleCount`, `activeOffset`).
 */
export function partTransform(
  part: DesktopPcPart,
  explode: number,
  activeId?: PcPartId,
  activeFraction = 1,
): Vec3 {
  const [ex, ey, ez] = part.explodeOffset;
  if (activeId === part.id) {
    const remaining = Math.max(0, 1 - activeFraction);
    return [ex * remaining, ey * remaining, ez * remaining];
  }
  return [ex * explode, ey * explode, ez * explode];
}

export type PcBuildProfile = 'standard' | 'pro';

export type ProPcPartId =
  | 'bottom'
  | 'rear'
  | 'moboMount'
  | 'standoffs'
  | 'psu'
  | 'motherboard'
  | 'cpu'
  | 'nvme'
  | 'nvmeHeatsink'
  | 'ram'
  | 'sataSsd'
  | 'aioBlock'
  | 'radiator'
  | 'gpu'
  | 'screwSet'
  | 'cableAtx'
  | 'cableEps'
  | 'cablePcie'
  | 'cableSataIo'
  | 'fans'
  | 'frontMesh'
  | 'glassPanel';

export type ProPartGroup = PartGroup | 'wiring';

export type ProDesktopPcPart = Omit<DesktopPcPart, 'id' | 'group'> & {
  id: ProPcPartId;
  group: ProPartGroup;
};

export const proGroupLabels: Record<ProPartGroup, string> = {
  ...groupLabels,
  wiring: 'Bó dây nguồn & tín hiệu',
};

export const proDesktopPcParts: readonly ProDesktopPcPart[] = [
  ...desktopPcParts.slice(0, 4).map((p) => ({ ...p, id: p.id as ProPcPartId, group: p.group as ProPartGroup })),
  {
    id: 'psu',
    order: 5,
    code: 'PRO-05',
    name: 'Bộ nguồn Full-Modular 750W',
    short: 'Nguồn PSU',
    qty: 1,
    group: 'core',
    anchor: [-11.8, 0.5, -12.2],
    explodeOffset: [-12, 7, -5],
    summary: 'Bộ nguồn modular công suất lớn cho phép chỉ cắm đúng những dây nguồn cần dùng, giữ khoang máy gọn gàng.',
    howTo: 'Cắm sẵn dây 24-pin ATX, 8-pin EPS, 8-pin PCIe và SATA Power vào PSU trước khi đưa nguồn vào khoang đáy.',
    caution: 'Chỉ dùng đúng dây modular đi kèm theo hãng PSU, không trộn dây khác dòng nguồn.',
    fasteners: '4 ốc 6-32 cố định mặt sau',
  },
  {
    id: 'motherboard',
    order: 6,
    code: 'PRO-06',
    name: 'Bo mạch chủ mATX (VRM Heatsink & Headers)',
    short: 'Mainboard',
    qty: 1,
    group: 'core',
    anchor: [-5.5, -3.5, 4.5],
    explodeOffset: [0, 12, 0],
    summary: 'Trang bị tản nhiệt VRM nhôm phay, khe PCI_E1 bọc thép, khe M2_1, CPU_FAN1/PUMP_FAN1 và cụm chân nguồn ATX_PWR1/CPU_PWR1.',
    howTo: 'Đặt mainboard khớp tấm chắn I/O sau rồi hạ đều lên 7 chân đồng định vị.',
    caution: 'Không trượt đáy mạch lên đầu trụ đồng để tránh xước đường mạch.',
    fasteners: '7 ốc ren M3',
  },
  {
    id: 'cpu',
    order: 7,
    code: 'PRO-07',
    name: 'Bộ xử lý CPU LGA1700',
    short: 'CPU',
    qty: 1,
    group: 'core',
    anchor: [-7.2, -1.8, 7.2],
    explodeOffset: [0, 14, 0],
    summary: 'Chip xử lý trung tâm đặt vào socket LGA1700 trước khi gắn block tản nhiệt nước.',
    howTo: 'Căn dấu tam giác vàng góc CPU trùng góc khung socket rồi khóa cần thép.',
    caution: 'Tuyệt đối không chạm tay vào chân tiếp xúc bên dưới CPU.',
    fasteners: 'Khung khóa ILM socket',
  },
  {
    id: 'nvme',
    order: 8,
    code: 'PRO-08',
    name: 'Ổ SSD NVMe M.2 2280 (PCB trần)',
    short: 'SSD M.2',
    qty: 1,
    group: 'core',
    anchor: [-6.5, -1.6, 0.2],
    explodeOffset: [0, 13, 0],
    summary: 'Bảng mạch M.2 2280 chứa controller và chip NAND Flash tốc độ cao PCIe 4.0.',
    howTo: 'Đưa nghiêng 20° vào khe M2_1 rồi ấn nhẹ đuôi ổ xuống chốt giữ EZ M.2 Clip.',
    caution: 'Chừa mặt trên sạch sẽ để áp thermal pad của thanh tản nhiệt.',
    fasteners: 'Chốt EZ M.2 Clip',
  },
  {
    id: 'nvmeHeatsink',
    order: 9,
    code: 'PRO-09',
    name: 'Thanh tản nhiệt nhôm SSD M.2',
    short: 'Tản M.2',
    qty: 1,
    group: 'core',
    anchor: [-6.5, -0.5, 0.2],
    explodeOffset: [0, 18, 0],
    summary: 'Khối tản nhiệt rãnh nhôm M.2 Shield giúp SSD duy trì hiệu năng khi đọc/ghi dung lượng lớn.',
    howTo: 'Bóc màng nilon trên miếng thermal pad rồi ép thanh tản nhiệt khít lên bề mặt SSD M.2.',
    caution: 'Quên bóc màng bảo vệ thermal pad sẽ làm nhiệt truyền kém hơn.',
    fasteners: 'Ngàm cài / 2 ốc giữ M.2',
  },
  {
    id: 'ram',
    order: 10,
    code: 'PRO-10',
    name: 'Bộ 4 thanh RAM tản nhiệt Dual-Channel',
    short: '4x RAM',
    qty: 4,
    group: 'core',
    anchor: [0.4, -1.4, 7.6],
    explodeOffset: [0, 17, 0],
    summary: 'Lắp kín cả 4 khe DIMM A1/A2/B1/B2 với vỏ tản nhiệt nhôm đồng bộ.',
    howTo: 'Mở lẫy hai đầu khe DIMM, so rãnh khuyết lệch tâm rồi ấn thẳng tới khi lẫy sập tách.',
    caution: 'Không lắp ngược rãnh khuyết; kiểm tra lẫy chốt đã khóa phẳng.',
    fasteners: 'Lẫy khóa trên khe DIMM',
  },
  {
    id: 'sataSsd',
    order: 11,
    code: 'PRO-11',
    name: 'Ổ SSD SATA 2,5 inch (Khay phụ)',
    short: 'SSD 2.5"',
    qty: 1,
    group: 'core',
    anchor: [11, -2.5, -5.5],
    explodeOffset: [0, 12, 0],
    summary: 'Ổ lưu trữ phụ 2,5 inch gắn trên khay riêng cạnh khoang trước bo mạch chủ.',
    howTo: 'Đặt ổ SSD 2,5" hướng 2 cổng SATA về phía khoang dây rồi bắt 4 ốc đáy.',
    caution: 'Cần đủ 2 dây (SATA Data nối mainboard và SATA Power từ PSU).',
    fasteners: '4 ốc nhỏ M3 đáy ổ',
  },
  {
    id: 'aioBlock',
    order: 12,
    code: 'PRO-12',
    name: 'Block bơm tản nước AIO & ống dẫn',
    short: 'Block AIO',
    qty: 1,
    group: 'cooling',
    anchor: [-7.2, 2.2, 7.2],
    explodeOffset: [0, 21, 0],
    summary: 'Mặt đồng tích hợp máy bơm ép thẳng lên CPU, nối 2 ống dù dẫn dung dịch lên két nước nóc.',
    howTo: 'Bắt gá lưng socket, siết đều 4 ốc chéo trên block rồi cắm dây bơm vào chân PUMP_FAN1.',
    caution: 'Siết 4 ốc theo hình chữ X từng vòng một để mặt đồng áp phẳng lên CPU.',
    fasteners: '4 ốc lò xo + backplate sau main',
  },
  {
    id: 'radiator',
    order: 13,
    code: 'PRO-13',
    name: 'Két nước 240mm AIO & 2 quạt nóc',
    short: 'Radiator 240',
    qty: 1,
    group: 'cooling',
    anchor: [-2, 0, 16],
    explodeOffset: [0, 0, 12],
    summary: 'Két lá nhôm 240mm kèm 2 quạt PWM gắn áp lên mặt trong nóc vỏ để thổi khí nóng ra ngoài.',
    howTo: 'Gắn 2 quạt lên radiator trước, sau đó áp cả cụm lên lỗ bắt vít nóc case và cắm dây vào CPU_FAN1.',
    caution: 'Dùng đúng ốc dài kèm bộ AIO, không siết đâm thủng ống dẫn nước bên trong lá nhôm.',
    fasteners: '8 ốc ngắn lên nóc vỏ',
  },
  {
    id: 'gpu',
    order: 14,
    code: 'PRO-14',
    name: 'Card đồ họa Tri-Fan RTX (Backplate + Heatsink)',
    short: 'GPU Tri-Fan',
    qty: 1,
    group: 'cooling',
    anchor: [-4.5, 4.0, -3.5],
    explodeOffset: [0, 22, 0],
    summary: 'Card đồ họa 3 quạt chiều dài lớn có backplate kim loại bảo vệ PCB và cụm 22 lá tản nhiệt.',
    howTo: 'Cắm thẳng vào khe PCI_E1 x16 tới khi khóa khe bật tách rồi vặn ốc giữ vào ngàm sau.',
    caution: 'Nên kê chốt chống xệ hoặc siết chặt cả 2 ốc ngàm PCIe với VGA 3 quạt nặng.',
    fasteners: '2 ốc ngàm PCIe mặt sau',
  },
  {
    id: 'screwSet',
    order: 15,
    code: 'PRO-15',
    name: 'Bộ ốc siết phần cứng (Main M3 · PSU · PCIe)',
    short: 'Bộ ốc siết',
    qty: 13,
    group: 'core',
    anchor: [-6.5, -2, 4.5],
    explodeOffset: [0, 14, 0],
    summary: 'Gồm 7 ốc M3 bắt mainboard lên chân đồng, 4 ốc lục giác 6-32 giữ bộ nguồn PSU và 2 ốc ngàm PCIe giữ VGA.',
    howTo: 'Dùng đúng bước ren (ốc M3 ren mịn cho mainboard/SSD; ốc 6-32 ren thô cho PSU và khung vỏ).',
    caution: 'Vặn nhầm ốc ren thô vào chân đồng M3 sẽ làm tuôn ren và kẹt cứng.',
    fasteners: '7x M3 + 4x 6-32 + 2x Thumbscrew',
  },
  {
    id: 'cableAtx',
    order: 16,
    code: 'PRO-16',
    name: 'Bó dây nguồn chính 24-pin ATX_PWR1',
    short: 'Dây 24-pin',
    qty: 1,
    group: 'wiring',
    anchor: [6, 1.5, 6],
    explodeOffset: [0, 10, 0],
    summary: 'Bó dây bện có lược giữ dây (cable comb) kéo từ nguồn PSU vòng sau khay main lên chân ATX_PWR1.',
    howTo: 'Luồn qua gioăng cao su cạnh phải mainboard và ấn chặt tới khi ngàm nhựa gài khớp.',
    caution: 'Giữ nhẹ mặt sau PCB bo mạch quanh vùng ATX_PWR1 khi ấn giắc 24-pin xuống.',
    fasteners: 'Ngàm khóa nhựa trên giắc ATX',
  },
  {
    id: 'cableEps',
    order: 17,
    code: 'PRO-17',
    name: 'Dây nguồn CPU 8-pin EPS (CPU_PWR1)',
    short: 'Dây CPU 8-pin',
    qty: 1,
    group: 'wiring',
    anchor: [-14, 1.5, 13],
    explodeOffset: [0, 8, 5],
    summary: 'Cấp nguồn 12V cho dàn VRM CPU, đi từ PSU qua khe trên đỉnh khay main cắm vào góc trên-trái.',
    howTo: 'Luồn dây 4+4 pin lên góc trên-trái trước khi lắp radiator nóc để dễ thao tác.',
    caution: 'Phân biệt rõ nhãn CPU (4+4) và PCIe (6+2) trên đầu cắm.',
    fasteners: 'Lẫy cài trên CPU_PWR1',
  },
  {
    id: 'cablePcie',
    order: 18,
    code: 'PRO-18',
    name: 'Dây nguồn VGA 8-pin PCIe (6+2)',
    short: 'Dây VGA 8-pin',
    qty: 1,
    group: 'wiring',
    anchor: [-2, 6, -4],
    explodeOffset: [0, 15, 0],
    summary: 'Kéo từ khoang PSU qua lỗ mặt trên tấm che nguồn lên cấp điện trực tiếp cho card đồ họa.',
    howTo: 'Ghép gọn phần 6-pin và 2-pin khớp ngàm rồi ấn thẳng vào cổng nguồn phụ trên cạnh GPU.',
    caution: 'Đảm bảo đầu 2-pin không bị tụt lệch ra ngoài khi cắm.',
    fasteners: 'Ngàm khóa nhựa 6+2 pin',
  },
  {
    id: 'cableSataIo',
    order: 19,
    code: 'PRO-19',
    name: 'Bộ dây SATA Data/Power & Mặt trước JFP1/USB3',
    short: 'Dây SATA & IO',
    qty: 1,
    group: 'wiring',
    anchor: [6, 1, -4],
    explodeOffset: [0, 9, 0],
    summary: 'Gồm cáp dữ liệu SATA đỏ, cáp nguồn SATA 15-pin, cáp xanh dương JUSB3, dây JFP1 nút nguồn và dây CPU_FAN1.',
    howTo: 'Cắm JFP1 theo đúng sơ đồ chân trên cạnh dưới mainboard, rồi kết nối USB 3.0 19-pin và bộ đôi dây ổ SATA 2,5".',
    caution: 'Chân JUSB3 có nhiều kim mảnh — căn đúng khuyết định vị trước khi ấn thẳng xuống.',
    fasteners: 'Chốt khóa SATA & JUSB3',
  },
  {
    id: 'fans',
    order: 20,
    code: 'PRO-20',
    name: 'Hệ thống 4 quạt thông gió Case (3 trước + 1 sau)',
    short: '4 Quạt Case',
    qty: 4,
    group: 'cooling',
    anchor: [19, 0, 1],
    explodeOffset: [10, 0, 0],
    summary: '3 quạt trước hút gió mát qua lưới mesh; 1 quạt sau thổi gió nóng cùng khí nóng từ radiator ra ngoài.',
    howTo: 'Cắm dây PWM vào các chân SYS_FAN1~2 trên mainboard hoặc bộ chia quạt đi kèm vỏ.',
    caution: 'Kiểm tra hướng gió mũi tên để tránh tất cả quạt đều hút hoặc đều thổi.',
    fasteners: '16 ốc quạt ren thô',
  },
  {
    id: 'frontMesh',
    order: 21,
    code: 'PRO-21',
    name: 'Mặt lưới Mesh trước & lọc bụi nóc tháo rời',
    short: 'Lưới Mesh',
    qty: 2,
    group: 'enclosure',
    anchor: [21, 0, 1],
    explodeOffset: [20, 0, 6],
    summary: 'Tấm lưới trước thông thoáng và tấm lọc bụi nam châm trên nóc giúp vệ sinh nhanh không cần mở ốc.',
    howTo: 'Ép khít ngàm nhựa mặt lưới trước và đặt tấm lọc bụi từ tính lên mặt trên radiator.',
    caution: 'Vệ sinh lớp lọc bụi định kỳ 1–2 tháng/lần để giữ luồng gió mát.',
    fasteners: 'Chốt bấm & viền nam châm',
  },
  {
    id: 'glassPanel',
    order: 22,
    code: 'PRO-22',
    name: 'Mặt kính cường lực & 4 ốc vặn tay',
    short: 'Mặt kính',
    qty: 1,
    group: 'enclosure',
    anchor: [0, 9.8, 0.5],
    explodeOffset: [0, 24, 0],
    summary: 'Mặt kính hông trong suốt bảo vệ toàn bộ linh kiện và phô bày bộ tản nhiệt nước cùng bó dây đi gọn.',
    howTo: 'Lắp kính cuối cùng sau khi kiểm tra hệ thống lên hình POST ổn định.',
    caution: 'Đặt trên bàn phẳng có lót vải/xốp khi tháo ra vệ sinh.',
    fasteners: '4 ốc vặn tay đệm cao su',
  },
];

export function proPartById(id: ProPcPartId): ProDesktopPcPart {
  return proDesktopPcParts.find((part) => part.id === id) ?? proDesktopPcParts[0];
}
