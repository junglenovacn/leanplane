import type { StationConfig, ProductionMode } from '../../shared/types';

export const STATION_CONFIGS: StationConfig[] = [
  {
    type: "marking",
    label: "划线",
    icon: "PencilLine",
    standardTime: 3,
    defectRate: 0.05,
    description: "在纸飞机上划出折线标记",
  },
  {
    type: "cutting",
    label: "裁剪",
    icon: "Scissors",
    standardTime: 2,
    defectRate: 0.03,
    description: "沿标记线裁剪纸张",
  },
  {
    type: "folding",
    label: "折叠",
    icon: "FoldVertical",
    standardTime: 4,
    defectRate: 0.10,
    description: "按步骤折叠纸飞机",
  },
  {
    type: "labeling",
    label: "贴标",
    icon: "Tag",
    standardTime: 3,
    defectRate: 0.05,
    description: "贴上品牌标签",
  },
  {
    type: "testing",
    label: "试飞",
    icon: "Plane",
    standardTime: 5,
    defectRate: 0.08,
    description: "测试飞行性能",
  },
  {
    type: "inspection",
    label: "质检",
    icon: "ShieldCheck",
    standardTime: 2,
    defectRate: 0,
    description: "检查质量是否合格",
  },
];

export interface ProductionModeConfig {
  mode: ProductionMode;
  label: string;
  description: string;
  defaultBatchSize: number;
  defaultKanbanLimit: number;
  defaultRoundDuration: number;
  defaultTotalRounds: number;
}

export const PRODUCTION_MODE_CONFIG: ProductionModeConfig[] = [
  {
    mode: "push",
    label: "推式生产",
    description: "按计划批量推送，各工位尽可能快地生产",
    defaultBatchSize: 10,
    defaultKanbanLimit: 999,
    defaultRoundDuration: 120,
    defaultTotalRounds: 3,
  },
  {
    mode: "pull",
    label: "拉式生产",
    description: "按需求拉动，使用看板限制在制品数量",
    defaultBatchSize: 5,
    defaultKanbanLimit: 6,
    defaultRoundDuration: 120,
    defaultTotalRounds: 3,
  },
  {
    mode: "improvement",
    label: "持续改善",
    description: "在拉式生产基础上优化工位配置和流程",
    defaultBatchSize: 5,
    defaultKanbanLimit: 4,
    defaultRoundDuration: 120,
    defaultTotalRounds: 3,
  },
];

export const COLORS = {
  industrialBlue: "#1E3A5F",
  productionOrange: "#FF6B35",
  lightGray: "#F5F5F0",
  darkGray: "#2D2D2D",
  warningRed: "#E53E3E",
} as const;
