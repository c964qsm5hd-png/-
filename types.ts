
export enum PayType {
  HOURLY = 'HOURLY',
  DAILY = 'DAILY'
}

export interface Employee {
  id: string;
  name: string;
  payType: PayType;
  baseRate: number;
  overtimeRate: number;
  createdAt: number;
}

export interface ExceptionItem {
  id: string;
  name: string;
  amount: number;
}

export interface MaterialItem {
  id: string;
  name: string;
  quantity: number;
  pricePerUnit: number; // מחיר ליחידה
}

export interface Project {
  id: string;
  name: string;
  location: string;
  type: 'home' | 'commercial';
  capacityKw: number;
  pricePerKw: number;
  
  // Financial Lists
  exceptions: ExceptionItem[];       // חריגים (תוספת כסף)
  materialExpenses: MaterialItem[];  // הוצאה חומר שחור
  materialRevenue: MaterialItem[];   // הכנסה חומר שחור
  
  status: 'active' | 'completed';
  createdAt: number;
}

export interface WorkLog {
  id: string;
  employeeId: string;
  projectId: string;
  date: string;
  startTime: number;
  endTime?: number;
  hoursWorked: number;
  totalPay: number;
  status: 'active' | 'completed';
}

export type AppTab = 'dashboard' | 'employees' | 'projects' | 'logs';
