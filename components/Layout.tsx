
import React from 'react';
import { AppTab } from '../types';
import { LayoutDashboard, Users, Briefcase, Clock, Sun } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const navItems = [
    { id: 'dashboard' as AppTab, label: 'לוח בקרה', icon: <LayoutDashboard size={20} /> },
    { id: 'projects' as AppTab, label: 'פרויקטים', icon: <Briefcase size={20} /> },
    { id: 'employees' as AppTab, label: 'עובדים', icon: <Users size={20} /> },
    { id: 'logs' as AppTab, label: 'יומן עבודה', icon: <Clock size={20} /> },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f5f5f5]">
      {/* Sidebar / Bottom Nav for Mobile */}
      <nav className="fixed bottom-0 w-full bg-zinc-950 md:relative md:w-64 md:h-screen z-50 shadow-2xl">
        <div className="hidden md:flex p-6 border-b border-zinc-800 items-center gap-2">
          <Sun className="text-orange-500" size={24} fill="currentColor" />
          <h1 className="text-xl font-bold text-white">בעזרת השמש</h1>
        </div>
        <div className="flex md:flex-col justify-around md:justify-start md:p-4 space-y-0 md:space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col md:flex-row items-center p-3 md:rounded-xl transition-all ${
                activeTab === item.id 
                ? 'text-white bg-orange-600' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
              }`}
            >
              <span className="mb-1 md:mb-0 md:ml-3">{item.icon}</span>
              <span className="text-xs md:text-sm font-bold">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
