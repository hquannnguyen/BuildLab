export const categories = ['cpu', 'board', 'memory', 'storage', 'psu'] as const;
export type Category = typeof categories[number];
export const optionalCategories = ['cooler', 'gpu', 'case'] as const;
export type OptionalCategory = typeof optionalCategories[number];
export type Selection = Partial<Record<Category | OptionalCategory, string>>;
export type RuleId = 'C01' | 'C02' | 'C03' | 'C04' | 'C05' | 'C06';
export const ruleIds: readonly RuleId[] = ['C01', 'C02', 'C03', 'C04', 'C05', 'C06'];

export const categoryInfo = {
  cpu: { label: 'Bộ xử lý', short: 'CPU', icon: 'cpu-64-bit' },
  board: { label: 'Bo mạch chủ', short: 'Bo mạch', icon: 'expansion-card-variant' },
  memory: { label: 'Bộ nhớ RAM', short: 'RAM', icon: 'memory' },
  storage: { label: 'Ổ lưu trữ', short: 'SSD', icon: 'harddisk' },
  psu: { label: 'Bộ nguồn', short: 'PSU', icon: 'power-plug-outline' },
} as const;

export type Part =
  | { id: string; category: 'cpu'; name: string; summary: string; socket: string; cores: number; tdp?: number }
  | { id: string; category: 'board'; name: string; summary: string; socket: string; formFactor: BoardFormFactor; memory: string[]; interfaces: string[] }
  | { id: string; category: 'memory'; name: string; summary: string; memoryType: string; capacity: string }
  | { id: string; category: 'storage'; name: string; summary: string; storageInterface: string; capacity: string; format: string }
  | { id: string; category: 'psu'; name: string; summary: string; watts: number };

export type BoardFormFactor = 'ATX' | 'microATX' | 'Mini-ITX';

export const catalogVersion = 'sample-2';
export const parts: readonly Part[] = [
  // CPUs
  { id: 'CPU_A', category: 'cpu', name: 'CPU Alder A', socket: 'LGA1700', cores: 6, tdp: 65, summary: 'CPU mẫu dùng socket LGA1700. So mã socket với bo mạch trước khi lắp.' },
  { id: 'CPU_I5_13400', category: 'cpu', name: 'Intel Core i5-13400', socket: 'LGA1700', cores: 10, tdp: 65, summary: 'CPU Intel thế hệ 13 socket LGA1700 (chân phẳng), tương thích tốt với MSI PRO B660M-A DDR4.' },
  { id: 'CPU_I7_13700K', category: 'cpu', name: 'Intel Core i7-13700K', socket: 'LGA1700', cores: 16, tdp: 125, summary: 'CPU hiệu năng cao socket LGA1700 công suất 125W+, cần bộ nguồn từ 650W trở lên.' },
  { id: 'CPU_CEDAR', category: 'cpu', name: 'CPU Cedar B', socket: 'AM4', cores: 6, tdp: 65, summary: 'CPU mẫu dùng socket AM4 (chân kim PGA), phù hợp với bo mạch Board Cedar hoặc B550.' },
  { id: 'CPU_R5_5600', category: 'cpu', name: 'AMD Ryzen 5 5600', socket: 'AM4', cores: 6, tdp: 65, summary: 'CPU AMD AM4 dùng chân kim PGA ở mặt dưới, lắp đúng dấu tam giác trên góc socket.' },
  { id: 'CPU_R5_7600', category: 'cpu', name: 'AMD Ryzen 5 7600', socket: 'AM5', cores: 6, tdp: 65, summary: 'CPU AMD thế hệ mới dùng socket AM5 (chân LGA) và chỉ chạy với bo mạch AM5 hỗ trợ DDR5.' },

  // Motherboards
  { id: 'BOARD_ATLAS4', category: 'board', formFactor: 'ATX', name: 'Board Atlas 4', socket: 'LGA1700', memory: ['DDR4'], interfaces: ['SATA', 'NVMe'], summary: 'Bo mạch LGA1700 dùng bộ nhớ DDR4. Cấu hình mẫu hỗ trợ cả SATA và NVMe.' },
  { id: 'BOARD_MSI_B660M', category: 'board', formFactor: 'microATX', name: 'MSI PRO B660M-A DDR4', socket: 'LGA1700', memory: ['DDR4'], interfaces: ['SATA', 'NVMe'], summary: 'Bo mạch microATX dùng Intel B660, 4 khe DDR4 (ưu tiên DIMMA2), 2 khe M.2 và PCI_E1 x16.' },
  { id: 'BOARD_ORION5', category: 'board', formFactor: 'ATX', name: 'Board Orion 5', socket: 'LGA1700', memory: ['DDR5'], interfaces: ['NVMe'], summary: 'Bo mạch LGA1700 dùng bộ nhớ DDR5 và hỗ trợ ổ NVMe trong bộ dữ liệu mẫu.' },
  { id: 'BOARD_CEDAR', category: 'board', formFactor: 'microATX', name: 'Board Cedar', socket: 'AM4', memory: ['DDR4'], interfaces: ['SATA'], summary: 'Bo mạch AM4 với khe DDR4 và giao tiếp SATA trong bài học.' },
  { id: 'BOARD_ASUS_B550M', category: 'board', formFactor: 'microATX', name: 'ASUS Prime B550M-A', socket: 'AM4', memory: ['DDR4'], interfaces: ['SATA', 'NVMe'], summary: 'Bo mạch AM4 hỗ trợ CPU Ryzen 5000, RAM DDR4 và đầy đủ khe M.2 NVMe lẫn cổng SATA.' },
  { id: 'BOARD_MSI_B650M', category: 'board', formFactor: 'microATX', name: 'MSI B650M Gaming Plus', socket: 'AM5', memory: ['DDR5'], interfaces: ['SATA', 'NVMe'], summary: 'Bo mạch AM5 thế hệ mới dành riêng cho CPU Ryzen 7000 và RAM DDR5.' },

  // Memory
  { id: 'RAM_D4', category: 'memory', name: 'Memory 16 D4', memoryType: 'DDR4', capacity: '16 GB', summary: 'Thanh RAM DDR4. Hãy ghép với bo mạch có danh sách hỗ trợ DDR4.' },
  { id: 'RAM_D5', category: 'memory', name: 'Memory 16 D5', memoryType: 'DDR5', capacity: '16 GB', summary: 'Thanh RAM DDR5. Khe và thế hệ bộ nhớ phải phù hợp với bo mạch.' },
  { id: 'RAM_D5_32', category: 'memory', name: 'Corsair 32GB DDR5-5600', memoryType: 'DDR5', capacity: '32 GB (2x16GB)', summary: 'Bộ kit 2 thanh RAM DDR5 kênh đôi (Dual Channel), dùng cho bo mạch hỗ trợ DDR5.' },

  // Storage
  { id: 'DRIVE_SATA', category: 'storage', name: 'Drive SATA 500', storageInterface: 'SATA', capacity: '500 GB', format: '2.5 inch', summary: 'Ổ mẫu giao tiếp SATA. Kích thước 2.5 inch mô tả dạng vật lý của ổ.' },
  { id: 'DRIVE_SATA_1TB', category: 'storage', name: 'Crucial MX500 1TB SATA', storageInterface: 'SATA', capacity: '1 TB', format: '2.5 inch', summary: 'Ổ SSD SATA 2,5 inch gắn trên khay vỏ, cần cả dây SATA Data và dây nguồn PSU.' },
  { id: 'DRIVE_NVME', category: 'storage', name: 'Drive NVMe 1000', storageInterface: 'NVMe', capacity: '1 TB', format: 'M.2', summary: 'Ổ mẫu dùng giao tiếp NVMe và có dạng M.2. Kiểm tra giao tiếp bo mạch hỗ trợ.' },
  { id: 'DRIVE_NVME_2TB', category: 'storage', name: 'Samsung 980 Pro 2TB NVMe', storageInterface: 'NVMe', capacity: '2 TB', format: 'M.2', summary: 'Ổ SSD M.2 2280 chuẩn PCIe NVMe gắn trực tiếp vào khe M2_1 có tản nhiệt trên mainboard.' },

  // PSUs
  { id: 'PSU_450', category: 'psu', name: 'Corsair CV450 450W', watts: 450, summary: 'Bộ nguồn phổ thông 450W phù hợp cấu hình văn phòng hoặc CPU tiết kiệm điện.' },
  { id: 'PSU_550', category: 'psu', name: 'Power 550', watts: 550, summary: 'Bộ nguồn mẫu 550 W dùng để nhận diện nhóm nguồn trong cấu hình.' },
  { id: 'PSU_650', category: 'psu', name: 'Power 650', watts: 650, summary: 'Bộ nguồn mẫu 650 W. Phù hợp cấu hình tầm trung hoặc CPU công suất cao.' },
  { id: 'PSU_750', category: 'psu', name: 'Corsair RM750e 750W', watts: 750, summary: 'Bộ nguồn công suất cao 750W dạng Full-Modular, dư dả cho CPU i7 và card đồ họa rời.' },
];

export type BuildPreset = {
  id: string;
  label: string;
  tone: 'ok' | 'conflict';
  summary: string;
  selection: Selection;
};

export const buildPresets: readonly BuildPreset[] = [
  {
    id: 'msi-b660m-valid',
    label: 'MSI B660M-A chuẩn',
    tone: 'ok',
    summary: 'i5-13400 + MSI PRO B660M-A DDR4 + 16GB DDR4 + NVMe 2TB + 650W',
    selection: { cpu: 'CPU_I5_13400', board: 'BOARD_MSI_B660M', memory: 'RAM_D4', storage: 'DRIVE_NVME_2TB', psu: 'PSU_650' },
  },
  {
    id: 'amd-am5-ddr5',
    label: 'AMD AM5 DDR5',
    tone: 'ok',
    summary: 'Ryzen 5 7600 + MSI B650M + 32GB DDR5 + NVMe 1TB + 750W',
    selection: { cpu: 'CPU_R5_7600', board: 'BOARD_MSI_B650M', memory: 'RAM_D5_32', storage: 'DRIVE_NVME', psu: 'PSU_750' },
  },
  {
    id: 'faulty-socket-am5',
    label: 'Lỗi Socket AM5/LGA1700',
    tone: 'conflict',
    summary: 'Thử nghiệm lỗi C01 khi ghép Ryzen 5 7600 (AM5) với MSI B660M-A (LGA1700)',
    selection: { cpu: 'CPU_R5_7600', board: 'BOARD_MSI_B660M', memory: 'RAM_D4', storage: 'DRIVE_NVME', psu: 'PSU_650' },
  },
  {
    id: 'faulty-ram-ddr5',
    label: 'Lỗi RAM DDR5/DDR4',
    tone: 'conflict',
    summary: 'Thử nghiệm lỗi C02 khi ghép 32GB DDR5 với MSI B660M-A DDR4',
    selection: { cpu: 'CPU_I5_13400', board: 'BOARD_MSI_B660M', memory: 'RAM_D5_32', storage: 'DRIVE_NVME', psu: 'PSU_650' },
  },
  {
    id: 'faulty-storage-nvme',
    label: 'Lỗi ổ NVMe trên Cedar',
    tone: 'conflict',
    summary: 'Thử nghiệm lỗi C03 khi ghép ổ M.2 NVMe với Board Cedar chỉ hỗ trợ SATA',
    selection: { cpu: 'CPU_R5_5600', board: 'BOARD_CEDAR', memory: 'RAM_D4', storage: 'DRIVE_NVME_2TB', psu: 'PSU_550' },
  },
];

const byId = new Map(parts.map((part) => [part.id, part]));
export const getPart = (id?: string) => id ? byId.get(id) : undefined;

export type ExtraCategory = 'cooler' | 'gpu' | 'case' | 'cable';
export type CatalogCategory = Category | ExtraCategory;

export const catalogCategories = ['cpu', 'board', 'memory', 'storage', 'psu', 'cooler', 'gpu', 'case', 'cable'] as const;

export const catalogCategoryInfo = {
  ...categoryInfo,
  cooler: { label: 'Tản nhiệt', short: 'Tản nhiệt', icon: 'fan' },
  gpu: { label: 'Card đồ họa', short: 'GPU', icon: 'expansion-card' },
  case: { label: 'Vỏ & Quạt', short: 'Vỏ & Quạt', icon: 'desktop-tower' },
  cable: { label: 'Dây nguồn & Tín hiệu', short: 'Dây cáp', icon: 'cable-data' },
} as const;

export type ExtraPart =
  | {
      id: string;
      category: 'cooler';
      name: string;
      summary: string;
      coolerType: 'Tản khí' | 'Tản tháp đôi' | 'Tản nước AIO';
      socketSupport: string;
      sockets: string[];
      maxTdp: number;
      header: string;
      tdpRating: string;
      variant: 'stock' | 'tower' | 'aio';
    }
  | {
      id: string;
      category: 'gpu';
      name: string;
      summary: string;
      busInterface: string;
      vram: string;
      powerPin: string;
      tdpWatts: number;
      variant: 'dual' | 'triple';
    }
  | {
      id: string;
      category: 'case';
      name: string;
      summary: string;
      formFactor: string;
      formFactors: BoardFormFactor[];
      detailSpec: string;
      variant: 'case' | 'fan';
    }
  | {
      id: string;
      category: 'cable';
      name: string;
      summary: string;
      connector: string;
      targetHeader: string;
      variant: 'atx24' | 'eps8' | 'pcie8' | 'sata' | 'frontio';
    };

export type AnyPart = Part | ExtraPart;

export const extraParts: ExtraPart[] = [
  {
    id: 'COOLER_AIR_STOCK',
    category: 'cooler',
    name: 'Tản nhiệt khí Stock Laminar',
    summary:
      'Tản khí đi kèm CPU tầm phổ thông, dùng đế nhôm tiếp xúc keo tản nhiệt sẵn và quạt hướng xuống mặt bo mạch. Dây 4-pin PWM cắm vào chân CPU_FAN1.',
    coolerType: 'Tản khí',
    socketSupport: 'LGA1700',
    sockets: ['LGA1700'],
    maxTdp: 95,
    header: 'CPU_FAN1 (4-pin PWM)',
    tdpRating: '65–95 W',
    variant: 'stock',
  },
  {
    id: 'COOLER_DUAL_TOWER',
    category: 'cooler',
    name: 'Tản nhiệt tháp đôi 6 Heatpipe',
    summary:
      'Gồm 6 ống đồng dẫn nhiệt nối từ mặt đế lên hai khối lá nhôm lớn kèm 2 quạt 120mm đẩy gió ra phía sau vỏ. Cần kiểm tra chiều cao tản và độ cấn thanh RAM cao.',
    coolerType: 'Tản tháp đôi',
    socketSupport: 'LGA1700 / AM4 / AM5',
    sockets: ['LGA1700', 'AM4', 'AM5'],
    maxTdp: 220,
    header: 'CPU_FAN1 (4-pin PWM + Splitter)',
    tdpRating: '220 W',
    variant: 'tower',
  },
  {
    id: 'COOLER_AIO_240',
    category: 'cooler',
    name: 'Tản nhiệt nước AIO 240mm',
    summary:
      'Gồm block bơm áp trực tiếp lên CPU nối qua hai ống dẫn tới két nước (Radiator) 240mm gắn ở nóc vỏ. Dây bơm cắm vào PUMP_FAN1, hai quạt radiator cắm vào CPU_FAN1.',
    coolerType: 'Tản nước AIO',
    socketSupport: 'LGA1700 / AM4 / AM5',
    sockets: ['LGA1700', 'AM4', 'AM5'],
    maxTdp: 250,
    header: 'PUMP_FAN1 + CPU_FAN1',
    tdpRating: '250 W',
    variant: 'aio',
  },
  {
    id: 'GPU_RTX4060',
    category: 'gpu',
    name: 'Card đồ họa Dual-Fan 8GB',
    summary:
      'Lắp vào khe PCI_E1 x16 bọc thép gần CPU nhất trên bo mạch chủ, ấn nhẹ tới khi ngàm khóa kêu tách. Cần cắm thêm dây nguồn phụ 8-pin PCIe (6+2) từ PSU và xuất hình qua cổng trên card.',
    busInterface: 'PCIe 4.0 x16',
    vram: '8 GB GDDR6',
    powerPin: '1x 8-pin PCIe',
    tdpWatts: 115,
    variant: 'dual',
  },
  {
    id: 'GPU_RTX4070S',
    category: 'gpu',
    name: 'Card đồ họa Tri-Fan 12GB',
    summary:
      'Card đồ họa hiệu năng cao ba quạt tản nhiệt chiều dài lớn; cần kiểm tra khoảng trống chiều dài VGA trong vỏ case và ghép với bộ nguồn 650W trở lên có đủ đầu cấp nguồn PCIe.',
    busInterface: 'PCIe 4.0 x16',
    vram: '12 GB GDDR6X',
    powerPin: '1x 16-pin (hoặc 2x 8-pin)',
    tdpWatts: 220,
    variant: 'triple',
  },
  {
    id: 'CASE_AIRFLOW',
    category: 'case',
    name: 'Vỏ Case Mid-Tower Mesh',
    summary:
      'Khung vỏ máy chuẩn ATX/microATX có mặt lưới thoáng khí phía trước, khoang riêng cho bộ nguồn ở đáy và khay lắp trụ đồng (Standoff). Cần kiểm tra vị trí standoff khớp lỗ ốc mainboard trước khi siết vít.',
    formFactor: 'ATX / microATX / Mini-ITX',
    formFactors: ['ATX', 'microATX', 'Mini-ITX'],
    detailSpec: 'Tản ≤ 165 mm · GPU ≤ 330 mm',
    variant: 'case',
  },
  {
    id: 'CASE_ITX_MINI',
    category: 'case',
    name: 'Vỏ Case Mini-ITX Compact',
    summary:
      'Vỏ nhỏ gọn chỉ nhận bo mạch Mini-ITX. Tiết kiệm không gian nhưng không đủ chỗ cho bo mạch microATX hoặc ATX và hạn chế chiều cao tản nhiệt.',
    formFactor: 'Mini-ITX',
    formFactors: ['Mini-ITX'],
    detailSpec: 'Tản ≤ 70 mm · GPU ≤ 240 mm',
    variant: 'case',
  },
  {
    id: 'FAN_SYS_120',
    category: 'case',
    name: 'Quạt vỏ máy 120mm PWM',
    summary:
      'Quạt tản nhiệt gắn khung trước (hút gió mát vào) hoặc mặt sau/nóc (thổi khí nóng ra). Quan sát mũi tên chỉ hướng gió khắc trên cạnh khung quạt và cắm dây 4-pin vào SYS_FAN1~2.',
    formFactor: '120 × 120 × 25 mm',
    formFactors: [],
    detailSpec: 'SYS_FAN1~2 (4-pin PWM/DC)',
    variant: 'fan',
  },
  {
    id: 'CABLE_ATX_24',
    category: 'cable',
    name: 'Dây nguồn chính 24-pin ATX',
    summary:
      'Bó dây nguồn lớn nhất từ PSU cấp điện 3.3V, 5V và 12V cho bo mạch chủ. Cần căn đúng ngàm khóa nhựa hướng ra ngoài và ấn khít hoàn toàn vào chân ATX_PWR1.',
    connector: '24-pin (20+4) ATX',
    targetHeader: 'ATX_PWR1 (cạnh phải mainboard)',
    variant: 'atx24',
  },
  {
    id: 'CABLE_EPS_8',
    category: 'cable',
    name: 'Dây nguồn CPU 8-pin (4+4) EPS',
    summary:
      'Cấp điện riêng cho mạch VRM nuôi CPU ở góc trên-trái bo mạch (CPU_PWR1). Tuyệt đối không cắm nhầm đầu 6+2 PCIe của card đồ họa vào chân CPU vì khác sơ đồ chân 12V/Ground.',
    connector: '8-pin (4+4) EPS 12V',
    targetHeader: 'CPU_PWR1 (góc trên-trái mainboard)',
    variant: 'eps8',
  },
  {
    id: 'CABLE_PCIE_8',
    category: 'cable',
    name: 'Dây nguồn VGA 8-pin (6+2) PCIe',
    summary:
      'Dây cấp nguồn phụ 12V công suất cao từ PSU lên cạnh hông card đồ họa. Khối 6+2 pin cho phép ghép thành 8-pin hoặc tách 6-pin tùy chuẩn VGA.',
    connector: '8-pin (6+2) PCIe',
    targetHeader: 'Cổng nguồn phụ trên VGA',
    variant: 'pcie8',
  },
  {
    id: 'CABLE_SATA_SET',
    category: 'cable',
    name: 'Bộ dây SATA Data & Nguồn 15-pin',
    summary:
      'Ổ SSD/HDD 2,5" và 3,5" cần đủ 2 sợi: dây SATA Data 7-pin hình chữ L nhỏ cắm vào cổng SATA5~8 trên mainboard và dây SATA Power 15-pin dẹt kéo từ bộ nguồn PSU.',
    connector: 'SATA Data 7-pin + Power 15-pin',
    targetHeader: 'SATA5~8 & Nguồn PSU',
    variant: 'sata',
  },
  {
    id: 'CABLE_FRONT_IO',
    category: 'cable',
    name: 'Cụm dây mặt trước JFP1 & USB 3.0',
    summary:
      'Bó dây nối nút nguồn (POWER SW), nút Reset, đèn LED vỏ máy vào chân cắm JFP1 ở góc dưới-phải bo mạch, cùng giắc 19-pin xanh dương cho cổng USB 3.0 mặt trước.',
    connector: 'JFP1 9-pin + JUSB3 19-pin',
    targetHeader: 'JFP1 & JUSB3 (mép dưới mainboard)',
    variant: 'frontio',
  },
];

export const allCatalogParts: AnyPart[] = [...parts, ...extraParts];
const allById = new Map(allCatalogParts.map((part) => [part.id, part]));
export const getCatalogPart = (id?: string) => (id ? allById.get(id) : undefined);

export const isCategory = (value: unknown): value is Category =>
  typeof value === 'string' && categories.some((category) => category === value);
export const isCatalogCategory = (value: unknown): value is CatalogCategory =>
  typeof value === 'string' && catalogCategories.some((category) => category === value);
export const isRuleId = (value: unknown): value is RuleId => ruleIds.some((id) => id === value);
export const isOptionalCategory = (value: unknown): value is OptionalCategory =>
  typeof value === 'string' && optionalCategories.some((category) => category === value);

/** Parts offered for an optional builder slot (fans are accessories, not cases). */
export const optionalChoices = (category: OptionalCategory): ExtraPart[] =>
  extraParts.filter((part) => part.category === category && !(part.category === 'case' && part.variant === 'fan'));

export const atlas: Selection = {
  cpu: 'CPU_A', board: 'BOARD_ATLAS4', memory: 'RAM_D4', storage: 'DRIVE_NVME', psu: 'PSU_550',
};
export const faultyMemory: Selection = { ...atlas, memory: 'RAM_D5' };
export const selectionKey = (selection: Selection) =>
  [...categories, ...optionalCategories].map((key) => selection[key] ?? '').join('|');

export function cleanSelection(value: unknown): Selection | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const selection: Selection = {};
  for (const [category, id] of Object.entries(value)) {
    if (typeof id !== 'string') return null;
    if (isCategory(category)) {
      if (getPart(id)?.category !== category) return null;
      selection[category] = id;
    } else if (isOptionalCategory(category)) {
      if (getCatalogPart(id)?.category !== category) return null;
      selection[category] = id;
    } else {
      return null;
    }
  }
  return selection;
}

export function specs(part: Part): { label: string; value: string }[] {
  return catalogSpecs(part);
}

export function catalogSpecs(part: AnyPart): { label: string; value: string }[] {
  switch (part.category) {
    case 'cpu':
      return [
        { label: 'Socket', value: part.socket },
        { label: 'Số nhân mẫu', value: String(part.cores) },
        ...(part.tdp ? [{ label: 'TDP tham chiếu', value: `${part.tdp} W` }] : []),
      ];
    case 'board': return [{ label: 'Socket', value: part.socket }, { label: 'RAM hỗ trợ', value: part.memory.join(', ') }, { label: 'Lưu trữ', value: part.interfaces.join(', ') }, { label: 'Kích thước', value: part.formFactor }];
    case 'memory': return [{ label: 'Thế hệ', value: part.memoryType }, { label: 'Dung lượng', value: part.capacity }];
    case 'storage': return [{ label: 'Giao tiếp', value: part.storageInterface }, { label: 'Dung lượng', value: part.capacity }, { label: 'Dạng ổ', value: part.format }];
    case 'psu': return [{ label: 'Công suất', value: `${part.watts} W` }];
    case 'cooler':
      return [
        { label: 'Loại tản', value: part.coolerType },
        { label: 'Socket hỗ trợ', value: part.socketSupport },
        { label: 'Chân cắm', value: part.header },
        { label: 'Công suất tản', value: part.tdpRating },
      ];
    case 'gpu':
      return [
        { label: 'Khe cắm', value: part.busInterface },
        { label: 'VRAM', value: part.vram },
        { label: 'Nguồn phụ', value: part.powerPin },
        { label: 'TDP tham chiếu', value: `${part.tdpWatts} W` },
      ];
    case 'case':
      return [
        { label: 'Chuẩn hỗ trợ', value: part.formFactor },
        { label: 'Thông số lắp đặt', value: part.detailSpec },
      ];
    case 'cable':
      return [
        { label: 'Chuẩn đầu cắm', value: part.connector },
        { label: 'Vị trí cắm', value: part.targetHeader },
      ];
  }
}
