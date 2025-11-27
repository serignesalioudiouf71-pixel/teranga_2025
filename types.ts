
export interface Product {
  id: string;
  name: string;
  category: string;
  stock: number;
  price: number; // Prix de vente unitaire (CFA)
  minStock: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  debt: number; // Montant dû (Crédit)
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

export interface Sale {
  id: string;
  date: string;
  customerName?: string;
  items: SaleItem[];
  total: number;
  type: 'CASH' | 'CREDIT';
}

export interface AIActionResponse {
  actionType: 'SALE' | 'STOCK_ADD' | 'CUSTOMER_UPDATE' | 'INFO' | 'ERROR';
  details?: any;
  confirmationMessage: string;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  INVENTORY = 'INVENTORY',
  CUSTOMERS = 'CUSTOMERS',
  AI_ASSISTANT = 'AI_ASSISTANT',
  SALES = 'SALES',
  SUBSCRIPTION = 'SUBSCRIPTION'
}