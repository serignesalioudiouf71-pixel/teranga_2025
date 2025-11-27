
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Assistant from './components/Assistant';
import Customers from './components/Customers';
import Subscription from './components/Subscription';
import Sales from './components/Sales';
import { Product, Sale, Customer, AppView, AIActionResponse } from './types';
import { storageService } from './services/storageService';

// Mock Data Initializers (Fallbacks)
const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'Riz Brisé (Sac 50kg)', category: 'Alimentation', stock: 12, price: 17500, minStock: 5 },
  { id: '2', name: 'Lait Concentré', category: 'Alimentation', stock: 45, price: 800, minStock: 20 },
  { id: '3', name: 'Huile (Bidon 5L)', category: 'Alimentation', stock: 8, price: 6500, minStock: 3 },
  { id: '4', name: 'Savon Morceau', category: 'Hygiène', stock: 120, price: 300, minStock: 50 },
  { id: '5', name: 'Jus Local Bissap', category: 'Boissons', stock: 2, price: 500, minStock: 10 },
];

const INITIAL_CUSTOMERS: Customer[] = [
  { id: '1', name: 'Moussa Diop', phone: '77 123 45 67', debt: 15000 },
  { id: '2', name: 'Fatou Ndiaye', phone: '70 987 65 43', debt: 0 },
  { id: '3', name: 'Aliou Sow', phone: '76 555 44 33', debt: 3500 },
];

const INITIAL_SALES: Sale[] = [
  { id: '101', date: new Date().toISOString(), total: 8500, type: 'CASH', items: [] },
  { id: '102', date: new Date(Date.now() - 86400000).toISOString(), total: 17500, type: 'CASH', items: [] },
  { id: '103', date: new Date(Date.now() - 172800000).toISOString(), total: 3200, type: 'CREDIT', items: [] },
];

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // App State with Persistence Loading
  const [products, setProducts] = useState<Product[]>(() => storageService.loadProducts(INITIAL_PRODUCTS));
  const [customers, setCustomers] = useState<Customer[]>(() => storageService.loadCustomers(INITIAL_CUSTOMERS));
  const [sales, setSales] = useState<Sale[]>(() => storageService.loadSales(INITIAL_SALES));

  // Persistence Effects (Auto-Save)
  useEffect(() => {
    storageService.saveProducts(products);
  }, [products]);

  useEffect(() => {
    storageService.saveCustomers(customers);
  }, [customers]);

  useEffect(() => {
    storageService.saveSales(sales);
  }, [sales]);

  // Helpers
  const updateProduct = (updated: Product) => {
    setProducts(products.map(p => p.id === updated.id ? updated : p));
  };

  const addProduct = (newProduct: Product) => {
    setProducts([...products, newProduct]);
  };

  // AI Logic Handler
  const handleAIAction = (response: AIActionResponse) => {
    if (response.actionType === 'SALE' && response.details) {
      // Process Sale
      const details = response.details;
      const newSale: Sale = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        total: details.total || 0,
        type: details.isCredit ? 'CREDIT' : 'CASH',
        customerName: details.customerName,
        items: details.items || []
      };

      // Update Sales
      setSales(prev => [newSale, ...prev]);

      // Update Stock
      if (details.items) {
        const updatedProducts = [...products];
        details.items.forEach((item: any) => {
          // Fuzzy match or ID match logic (simplified here)
          const productIndex = updatedProducts.findIndex(p => p.name.toLowerCase() === item.productName.toLowerCase());
          if (productIndex > -1) {
            updatedProducts[productIndex].stock = Math.max(0, updatedProducts[productIndex].stock - item.quantity);
          }
        });
        setProducts(updatedProducts);
      }

      // Update Customer Debt if Credit
      if (details.isCredit && details.customerName) {
        const existingCustomer = customers.find(c => c.name.toLowerCase().includes(details.customerName.toLowerCase()));
        if (existingCustomer) {
          setCustomers(customers.map(c => c.id === existingCustomer.id ? { ...c, debt: c.debt + (details.total || 0) } : c));
        } else {
          const newCustomer: Customer = {
            id: Date.now().toString(),
            name: details.customerName,
            phone: '',
            debt: details.total || 0
          };
          setCustomers(prev => [...prev, newCustomer]);
        }
      }
    }
    
    if (response.actionType === 'STOCK_ADD' && response.details) {
      const details = response.details;
      const existingProduct = products.find(p => p.name.toLowerCase() === details.productName.toLowerCase());
      
      if (existingProduct) {
        updateProduct({ ...existingProduct, stock: existingProduct.stock + details.quantity });
      } else {
          // Si le produit n'existe pas, l'IA pourrait suggérer une création, 
          // mais pour l'instant on ajoute juste au stock si trouvé
      }
    }

    if (response.actionType === 'CUSTOMER_UPDATE' && response.details) {
       const details = response.details;
       if (details.action === 'PAYMENT' && details.customerName) {
          const cust = customers.find(c => c.name.toLowerCase().includes(details.customerName.toLowerCase()));
          if (cust) {
            setCustomers(customers.map(c => c.id === cust.id ? { ...c, debt: Math.max(0, c.debt - details.amount) } : c));
          }
       }
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar 
        currentView={currentView} 
        setCurrentView={setCurrentView}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
      />

      <main className="flex-1 flex flex-col overflow-hidden relative w-full">
        {/* Top Mobile Bar */}
        <div className="md:hidden h-16 bg-white border-b border-slate-200 flex items-center justify-end px-4">
          <span className="font-bold text-teal-700">TerangaFlow</span>
        </div>

        <div className="flex-1 overflow-auto">
          {currentView === AppView.DASHBOARD && (
            <Dashboard products={products} sales={sales} customers={customers} />
          )}
          {currentView === AppView.INVENTORY && (
            <Inventory 
              products={products} 
              onUpdateProduct={updateProduct} 
              onAddProduct={addProduct} 
            />
          )}
          {currentView === AppView.CUSTOMERS && (
            <Customers customers={customers} />
          )}
          {currentView === AppView.AI_ASSISTANT && (
            <Assistant 
              products={products} 
              customers={customers} 
              onAction={handleAIAction} 
            />
          )}
          {currentView === AppView.SALES && (
             <Sales sales={sales} />
          )}
          {currentView === AppView.SUBSCRIPTION && (
            <Subscription />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;