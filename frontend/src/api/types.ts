export type UserRole = 'ADMIN' | 'USER';

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: SafeUser;
  accessToken: string;
}

export interface Garden {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    name: string;
    email: string;
  };
  _count?: {
    vegetables: number;
    devices: number;
    sales: number;
  };
}

export interface Vegetable {
  id: string;
  name: string;
  gardenId: string;
  quantityImported: number;
  quantitySold: number;
  sellingPrice: string;
  createdAt: string;
  updatedAt: string;
  garden?: {
    id: string;
    name: string;
    ownerId: string;
  };
}

export interface VegetablePriceRecord {
  id: string;
  vegetableId: string | null;
  vegetableName: string;
  price: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
}

export interface VegetablePriceHistoryResponse {
  vegetableId: string;
  vegetableName: string;
  currentPrice: string;
  history: VegetablePriceRecord[];
}

export interface SaleItem {
  id: string;
  saleId: string;
  vegetableId: string | null;
  vegetableName: string;
  quantity: number;
  unitPrice: string;
}

export interface Sale {
  id: string;
  gardenId: string | null;
  gardenName: string;
  totalAmount: string;
  soldAt: string;
  items: SaleItem[];
}

export type RevenuePeriod = 'day' | 'week' | 'month';

export interface RevenueSummary {
  period: RevenuePeriod;
  range: { from: string; to: string };
  gardenId: string | null;
  totalRevenue: string;
  saleCount: number;
}

export interface RevenueBreakdownItem {
  bucket: string;
  totalRevenue: string;
  saleCount: number;
}

export interface RevenueBreakdown {
  groupBy: RevenuePeriod;
  range: { from: string; to: string };
  gardenId: string | null;
  items: RevenueBreakdownItem[];
}

export interface RevenueByGardenItem {
  gardenId: string | null;
  gardenName: string;
  totalRevenue: string;
  saleCount: number;
}

export interface RevenueByGardenResponse {
  range: { from: string | null; to: string | null };
  items: RevenueByGardenItem[];
}

export interface IoTDevice {
  id: string;
  gardenId: string;
  deviceIdentifier: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    sensorData: number;
  };
}

export interface SensorReading {
  id: string;
  deviceId: string | null;
  deviceIdentifier: string;
  temperature: string;
  humidity: string;
  recordedAt: string;
}

export interface TelemetryEvent {
  id: string;
  gardenId: string;
  ownerId: string;
  deviceId: string;
  deviceIdentifier: string;
  temperature: string;
  humidity: string;
  recordedAt: string;
}

export interface SensorStats {
  range: { from: string; to: string };
  count: number;
  temperature: { avg: string | null; min: string | null; max: string | null };
  humidity: { avg: string | null; min: string | null; max: string | null };
}

export type LedState = 'ON' | 'OFF';

export interface LedControlInput {
  red?: LedState;
  yellow?: LedState;
  green?: LedState;
}
