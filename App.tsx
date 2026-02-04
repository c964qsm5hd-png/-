
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Employee, Project, WorkLog, AppTab, PayType, ExceptionItem, MaterialItem } from './types';
import { getFromLocal, saveToLocal } from './utils/storage';
import Layout from './components/Layout';
import { getWorkSummary } from './services/geminiService';
import { 
  Plus, 
  Trash2, 
  Play, 
  Square, 
  MapPin, 
  DollarSign, 
  Calendar, 
  Sparkles,
  Users,
  Briefcase,
  ChevronLeft,
  Clock as ClockIcon,
  AlertCircle,
  Pencil,
  Home,
  Building2,
  CheckCircle2,
  Coins,
  Printer,
  Package,
  PlusCircle,
  X,
  TrendingUp,
  History
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  
  // Tab-specific states
  const [logViewMode, setLogViewMode] = useState<'month' | 'employee'>('month');
  
  // State for real-time updates
  const [now, setNow] = useState(Date.now());

  // Form states
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showStartWorkModal, setShowStartWorkModal] = useState(false);
  const [manualLogEmployee, setManualLogEmployee] = useState<Employee | null>(null);

  // Sub-forms for projects
  const [tempExceptions, setTempExceptions] = useState<ExceptionItem[]>([]);
  const [tempMaterialExp, setTempMaterialExp] = useState<MaterialItem[]>([]);
  const [tempMaterialRev, setTempMaterialRev] = useState<MaterialItem[]>([]);

  useEffect(() => {
    setEmployees(getFromLocal('employees', []));
    setProjects(getFromLocal('projects', []));
    setLogs(getFromLocal('logs', []));
  }, []);

  useEffect(() => {
    saveToLocal('employees', employees);
  }, [employees]);

  useEffect(() => {
    saveToLocal('projects', projects);
  }, [projects]);

  useEffect(() => {
    saveToLocal('logs', logs);
  }, [logs]);

  // Sync temp project lists when modal opens
  useEffect(() => {
    if (editingProject) {
      setTempExceptions(editingProject.exceptions || []);
      setTempMaterialExp(editingProject.materialExpenses || []);
      setTempMaterialRev(editingProject.materialRevenue || []);
    } else {
      setTempExceptions([]);
      setTempMaterialExp([]);
      setTempMaterialRev([]);
    }
  }, [editingProject, showProjectModal]);

  // Timer to drive real-time pay/clock updates
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const calculatePay = useCallback((employee: Employee, hours: number) => {
    const overtimeHours = Math.max(0, hours - 8);
    const regularHours = Math.min(hours, 8);
    
    let pay = 0;
    if (employee.payType === PayType.DAILY) {
      pay = employee.baseRate + (overtimeHours * employee.overtimeRate);
    } else {
      pay = (regularHours * employee.baseRate) + (overtimeHours * employee.overtimeRate);
    }
    
    return Number(pay.toFixed(2));
  }, []);

  const calculateSessionStats = useCallback((log: WorkLog) => {
    const employee = employees.find(e => e.id === log.employeeId);
    if (!employee) return { hours: 0, pay: 0 };

    const end = log.status === 'completed' ? (log.endTime || Date.now()) : now;
    const diffMs = end - log.startTime;
    const hours = Math.max(0, diffMs / (1000 * 60 * 60));
    
    return { 
      hours: Number(hours.toFixed(2)), 
      pay: calculatePay(employee, hours)
    };
  }, [employees, now, calculatePay]);

  const handleAddEmployee = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newEmployee: Employee = {
      id: crypto.randomUUID(),
      name: formData.get('name') as string,
      payType: formData.get('payType') as PayType,
      baseRate: Number(formData.get('baseRate')),
      overtimeRate: Number(formData.get('overtimeRate')),
      createdAt: Date.now(),
    };
    setEmployees([...employees, newEmployee]);
    setShowEmployeeModal(false);
  };

  const handleUpdateEmployee = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingEmployee) return;
    const formData = new FormData(e.currentTarget);
    const updatedEmployee: Employee = {
      ...editingEmployee,
      name: formData.get('name') as string,
      payType: formData.get('payType') as PayType,
      baseRate: Number(formData.get('baseRate')),
      overtimeRate: Number(formData.get('overtimeRate')),
    };
    setEmployees(employees.map(emp => emp.id === editingEmployee.id ? updatedEmployee : emp));
    setEditingEmployee(null);
  };

  const handleAddProject = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newProject: Project = {
      id: crypto.randomUUID(),
      name: formData.get('name') as string,
      location: formData.get('location') as string,
      type: formData.get('type') as 'home' | 'commercial',
      capacityKw: Number(formData.get('capacityKw')),
      pricePerKw: Number(formData.get('pricePerKw')),
      exceptions: tempExceptions,
      materialExpenses: tempMaterialExp,
      materialRevenue: tempMaterialRev,
      status: 'active',
      createdAt: Date.now(),
    };
    setProjects([...projects, newProject]);
    setShowProjectModal(false);
  };

  const handleUpdateProject = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProject) return;
    const formData = new FormData(e.currentTarget);
    const updatedProject: Project = {
      ...editingProject,
      name: formData.get('name') as string,
      location: formData.get('location') as string,
      type: formData.get('type') as 'home' | 'commercial',
      capacityKw: Number(formData.get('capacityKw')),
      pricePerKw: Number(formData.get('pricePerKw')),
      exceptions: tempExceptions,
      materialExpenses: tempMaterialExp,
      materialRevenue: tempMaterialRev,
    };
    setProjects(projects.map(proj => proj.id === editingProject.id ? updatedProject : proj));
    setEditingProject(null);
  };

  const finishProject = (id: string) => {
    const activeOnThis = activeSessions.filter(s => s.projectId === id);
    if (activeOnThis.length > 0) {
      alert('לא ניתן לסיים פרויקט כאשר ישנם עובדים פעילים עליו. אנא עצור את העבודה קודם.');
      return;
    }
    if (confirm('האם אתה בטוח שברצונך לסיים את הפרויקט? לא יהיה ניתן לדווח עליו שעות נוספות.')) {
      setProjects(prev => prev.map(p => p.id === id ? { ...p, status: 'completed' } : p));
    }
  };

  const startWorkSession = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const projectId = formData.get('projectId') as string;
    const employeeIds = formData.getAll('employeeIds') as string[];
    
    const startTime = Date.now();
    const newLogs: WorkLog[] = employeeIds.map(empId => ({
      id: crypto.randomUUID(),
      employeeId: empId,
      projectId: projectId,
      date: new Date().toISOString().split('T')[0],
      startTime: startTime,
      hoursWorked: 0,
      totalPay: 0,
      status: 'active'
    }));

    setLogs([...logs, ...newLogs]);
    setShowStartWorkModal(false);
  };

  const handleManualRetroactiveLog = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!manualLogEmployee) return;
    
    const formData = new FormData(e.currentTarget);
    const projectId = formData.get('projectId') as string;
    const dateStr = formData.get('date') as string; 
    const timeStr = formData.get('startTime') as string; 
    const hours = Number(formData.get('hours'));
    
    const startDateTime = new Date(`${dateStr}T${timeStr}:00`);
    const startTime = startDateTime.getTime();
    const endTime = startTime + (hours * 3600000);
    const totalPay = calculatePay(manualLogEmployee, hours);

    const newLog: WorkLog = {
      id: crypto.randomUUID(),
      employeeId: manualLogEmployee.id,
      projectId,
      date: dateStr,
      startTime,
      endTime,
      hoursWorked: hours,
      totalPay,
      status: 'completed'
    };

    setLogs([...logs, newLog]);
    setManualLogEmployee(null);
  };

  const stopWorkSession = (logId: string) => {
    const endTime = Date.now();
    setLogs(prev => prev.map(log => {
      if (log.id !== logId) return log;
      const stats = calculateSessionStats({ ...log, status: 'active' });
      return {
        ...log,
        endTime,
        hoursWorked: stats.hours,
        totalPay: stats.pay,
        status: 'completed'
      };
    }));
  };

  const stopAllSessions = () => {
    if (confirm('האם אתה בטוח שברצונך לעצור את העבודה לכל העובדים הפעילים?')) {
      const activeIds = logs.filter(l => l.status === 'active').map(l => l.id);
      activeIds.forEach(id => stopWorkSession(id));
    }
  };

  const generateAiInsights = async () => {
    setIsAiLoading(true);
    try {
      const summary = await getWorkSummary(logs, employees, projects);
      setAiSummary(summary || 'לא נמצאו נתונים מספיקים לניתוח.');
    } catch (err) {
      setAiSummary('אירעה שגיאה בייצור הדוח.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const deleteItem = <T extends { id: string }>(id: string, list: T[], setter: React.Dispatch<React.SetStateAction<T[]>>) => {
    if (confirm('האם אתה בטוח שברצונך למחוק?')) {
      setter(list.filter(item => item.id !== id));
    }
  };

  // Stats
  const activeSessions = useMemo(() => logs.filter(l => l.status === 'active'), [logs]);
  const activeEmployeesCount = useMemo(() => new Set(activeSessions.map(s => s.employeeId)).size, [activeSessions]);
  const activeProjectsCount = useMemo(() => projects.filter(p => p.status === 'active').length, [projects]);

  const totalCostsThisMonth = useMemo(() => {
    return logs.reduce((sum, l) => {
      if (l.status === 'completed') return sum + l.totalPay;
      const live = calculateSessionStats(l);
      return sum + live.pay;
    }, 0);
  }, [logs, calculateSessionStats]);

  const calculateProjectFinancials = useCallback((project: Project) => {
    const baseIncome = project.capacityKw * project.pricePerKw;
    
    // Sum Exceptions
    const totalExceptions = (project.exceptions || []).reduce((sum, item) => sum + item.amount, 0);
    // Sum Materials (Quantity * PricePerUnit)
    const totalMatExp = (project.materialExpenses || []).reduce((sum, item) => sum + (item.quantity * item.pricePerUnit), 0);
    const totalMatRev = (project.materialRevenue || []).reduce((sum, item) => sum + (item.quantity * item.pricePerUnit), 0);

    const totalIncome = baseIncome + totalExceptions + totalMatRev;
    
    const laborExpenses = logs
      .filter(l => l.projectId === project.id)
      .reduce((sum, l) => {
        if (l.status === 'completed') return sum + l.totalPay;
        return sum + calculateSessionStats(l).pay;
      }, 0);
    
    const totalExpenses = laborExpenses + totalMatExp;
    const profit = totalIncome - totalExpenses;
    
    return { 
      income: totalIncome, 
      expenses: totalExpenses, 
      profit, 
      laborExpenses, 
      baseIncome,
      exceptionsTotal: totalExceptions,
      matExpTotal: totalMatExp,
      matRevTotal: totalMatRev
    };
  }, [logs, calculateSessionStats]);

  const projectCosts = useMemo(() => {
    return projects.map(p => {
      const { expenses } = calculateProjectFinancials(p);
      return { name: p.name, cost: expenses };
    });
  }, [projects, calculateProjectFinancials]);

  // Grouped logs by month
  const groupedLogsByMonth = useMemo(() => {
    const groups: Record<string, { logs: WorkLog[]; totalHours: number; totalCost: number }> = {};
    logs.forEach(log => {
      const [year, month] = log.date.split('-');
      const key = `${year}-${month}`;
      if (!groups[key]) groups[key] = { logs: [], totalHours: 0, totalCost: 0 };
      const stats = calculateSessionStats(log);
      groups[key].logs.push(log);
      groups[key].totalHours += stats.hours;
      groups[key].totalCost += stats.pay;
    });
    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map(key => ({
        key,
        label: new Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' }).format(new Date(key + '-01')),
        ...groups[key],
        logs: groups[key].logs.sort((a, b) => b.date.localeCompare(a.date))
      }));
  }, [logs, calculateSessionStats]);

  // Grouped logs by employee
  const groupedLogsByEmployee = useMemo(() => {
    const groups: Record<string, { logs: WorkLog[]; totalHours: number; totalCost: number; employeeName: string }> = {};
    logs.forEach(log => {
      const emp = employees.find(e => e.id === log.employeeId);
      const key = log.employeeId;
      if (!groups[key]) groups[key] = { logs: [], totalHours: 0, totalCost: 0, employeeName: emp?.name || 'עובד הוסר' };
      const stats = calculateSessionStats(log);
      groups[key].logs.push(log);
      groups[key].totalHours += stats.hours;
      groups[key].totalCost += stats.pay;
    });
    return Object.values(groups).sort((a, b) => a.employeeName.localeCompare(b.employeeName));
  }, [logs, employees, calculateSessionStats]);

  const COLORS = ['#ea580c', '#18181b', '#f97316', '#3f3f46', '#fb923c'];

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handlePrint = () => {
    window.print();
  };

  // Sub-list helper functions
  const addItemToTemp = (type: 'exception' | 'matExp' | 'matRev') => {
    const id = crypto.randomUUID();
    if (type === 'exception') {
      setTempExceptions([...tempExceptions, { id, name: '', amount: 0 }]);
    } else if (type === 'matExp') {
      setTempMaterialExp([...tempMaterialExp, { id, name: '', quantity: 1, pricePerUnit: 0 }]);
    } else {
      setTempMaterialRev([...tempMaterialRev, { id, name: '', quantity: 1, pricePerUnit: 0 }]);
    }
  };

  const updateTempItem = (type: 'exception' | 'matExp' | 'matRev', id: string, field: string, value: any) => {
    if (type === 'exception') {
      setTempExceptions(tempExceptions.map(i => i.id === id ? { ...i, [field]: value } : i));
    } else if (type === 'matExp') {
      setTempMaterialExp(tempMaterialExp.map(i => i.id === id ? { ...i, [field]: value } : i));
    } else {
      setTempMaterialRev(tempMaterialRev.map(i => i.id === id ? { ...i, [field]: value } : i));
    }
  };

  const removeTempItem = (type: 'exception' | 'matExp' | 'matRev', id: string) => {
    if (type === 'exception') {
      setTempExceptions(tempExceptions.filter(i => i.id !== id));
    } else if (type === 'matExp') {
      setTempMaterialExp(tempMaterialExp.filter(i => i.id !== id));
    } else {
      setTempMaterialRev(tempMaterialRev.filter(i => i.id !== id));
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'dashboard' && (
        <div className="space-y-6 animate-fadeIn print:hidden">
          <div className="space-y-6">
            <section className="w-full">
              <button 
                onClick={() => setShowStartWorkModal(true)}
                className="w-full bg-orange-600 text-white p-6 rounded-2xl font-bold shadow-xl hover:bg-orange-700 transition-all flex items-center justify-center gap-4 text-2xl group border-4 border-orange-600/20"
              >
                <div className="bg-white/20 p-2 rounded-full group-hover:scale-110 transition-transform shadow-inner">
                  <Play size={32} fill="currentColor" />
                </div>
                התחל יום עבודה חדש
              </button>
            </section>

            {activeSessions.length > 0 && (
              <section className="bg-white rounded-2xl shadow-md border-2 border-zinc-900 overflow-hidden animate-fadeIn">
                <div className="bg-zinc-950 p-4 border-b border-zinc-800 flex justify-between items-center">
                  <h3 className="font-bold text-orange-500 flex items-center gap-2 text-lg">
                    <ClockIcon size={20} className="animate-pulse" /> עבודה בפועל כעת ({activeSessions.length})
                  </h3>
                  <button onClick={stopAllSessions} className="text-xs bg-red-600/10 text-red-500 border border-red-600/20 px-3 py-1.5 rounded-full font-bold hover:bg-red-600 hover:text-white transition-all">עצור הכל</button>
                </div>
                <div className="divide-y divide-zinc-100 max-h-[400px] overflow-y-auto">
                  {activeSessions.map(log => {
                    const stats = calculateSessionStats(log);
                    const emp = employees.find(e => e.id === log.employeeId);
                    const proj = projects.find(p => p.id === log.projectId);
                    return (
                      <div key={log.id} className="p-4 flex justify-between items-center hover:bg-zinc-50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-zinc-950 rounded-full flex items-center justify-center font-bold text-orange-500 border border-zinc-800">{emp?.name.charAt(0)}</div>
                          <div className="text-right">
                            <div className="font-bold text-zinc-900">{emp?.name}</div>
                            <div className="text-xs text-zinc-500 flex items-center justify-end gap-1"><MapPin size={12} /> {proj?.name}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-left">
                            <div className="text-lg font-mono font-bold text-orange-600">{formatTime(now - log.startTime)}</div>
                            <div className="text-xs font-bold text-zinc-900 text-right">₪{stats.pay.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                          </div>
                          <button onClick={() => stopWorkSession(log.id)} className="bg-zinc-950 text-orange-500 p-3 rounded-xl hover:bg-zinc-900"><Square size={20} fill="currentColor" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pt-4">
            <div className="text-right w-full md:w-auto">
              <h2 className="text-2xl font-bold text-zinc-900">סיכום כללי</h2>
              <p className="text-zinc-500">נתונים מצטברים (חישוב לפי 8 שעות בסיס)</p>
            </div>
            <div className="flex flex-wrap gap-2 w-full md:w-auto">
              <button onClick={() => setShowEmployeeModal(true)} className="flex-1 md:flex-none border border-zinc-200 bg-white text-zinc-900 px-4 py-2 rounded-full font-bold shadow-sm flex items-center gap-2"><Plus size={18} className="text-orange-600" /> הוסף עובד</button>
              <button onClick={() => setShowProjectModal(true)} className="flex-1 md:flex-none border border-zinc-200 bg-white text-zinc-900 px-4 py-2 rounded-full font-bold shadow-sm flex items-center gap-2"><Plus size={18} className="text-orange-600" /> הוסף פרויקט</button>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200 flex flex-col justify-between hover:shadow-md transition-shadow text-right">
              <div>
                <div className="text-zinc-400 mb-2 flex items-center justify-end gap-2 font-bold text-xs uppercase tracking-wider"><Users size={16} className="text-orange-600" /> עובדים בצוות</div>
                <div className="flex items-baseline justify-end gap-2">
                  <span className="text-4xl font-bold text-zinc-900">{activeEmployeesCount}</span>
                  <span className="text-zinc-400 font-medium">/ {employees.length} פעילים</span>
                </div>
              </div>
              <button onClick={() => setActiveTab('employees')} className="mt-6 text-zinc-900 text-sm font-bold flex items-center justify-end gap-1 hover:text-orange-600">ניהול עובדים <ChevronLeft size={14} /></button>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200 flex flex-col justify-between hover:shadow-md transition-shadow text-right">
              <div>
                <div className="text-zinc-400 mb-2 flex items-center justify-end gap-2 font-bold text-xs uppercase tracking-wider"><Briefcase size={16} className="text-orange-600" /> פרויקטים בביצוע</div>
                <div className="flex items-baseline justify-end gap-2">
                  <span className="text-4xl font-bold text-zinc-900">{activeProjectsCount}</span>
                  <span className="text-zinc-400 font-medium">/ {projects.length} פעילים</span>
                </div>
              </div>
              <button onClick={() => setActiveTab('projects')} className="mt-6 text-zinc-900 text-sm font-bold flex items-center justify-end gap-1 hover:text-orange-600">ניהול פרויקטים <ChevronLeft size={14} /></button>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200 flex flex-col justify-between hover:shadow-md transition-shadow text-right">
              <div>
                <div className="text-zinc-400 mb-2 flex items-center justify-end gap-2 font-bold text-xs uppercase tracking-wider"><DollarSign size={16} className="text-orange-600" /> עלות מצטברת החודש</div>
                <div className="text-4xl font-bold text-zinc-900 tracking-tight flex justify-end items-baseline"><span className="text-xl ml-1">₪</span>{totalCostsThisMonth.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
              </div>
              <button onClick={() => setActiveTab('logs')} className="mt-6 text-zinc-900 text-sm font-bold flex items-center justify-end gap-1 hover:text-orange-600">יומן עבודה <ChevronLeft size={14} /></button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="space-y-6 animate-fadeIn">
          <header className="flex justify-between items-center">
            <div><h2 className="text-2xl font-bold text-zinc-900 text-right">פרויקטים</h2><p className="text-zinc-500 text-right">ניהול, סיום וחישובי רווחיות</p></div>
            <button onClick={() => setShowProjectModal(true)} className="bg-orange-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-orange-700 transition-all"><Plus size={18} /> פרויקט חדש</button>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {projects.length === 0 ? (<div className="col-span-full py-12 text-center text-zinc-400 bg-white rounded-xl border border-dashed border-zinc-300">אין פרויקטים רשומים</div>) : (
              projects.map(proj => {
                const { income, expenses, profit, laborExpenses, exceptionsTotal, matExpTotal, matRevTotal } = calculateProjectFinancials(proj);
                const isCompleted = proj.status === 'completed';
                return (
                  <div key={proj.id} className={`bg-white rounded-2xl shadow-sm border p-6 group relative transition-all ${isCompleted ? 'border-green-200 bg-green-50/20' : 'border-zinc-200 hover:shadow-md'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex flex-col gap-1 text-right">
                        <div className="flex items-center gap-2 justify-end">
                          {isCompleted ? (
                            <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-[10px] font-bold uppercase flex items-center gap-1"><CheckCircle2 size={10} /> הסתיים</span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${proj.type === 'home' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>{proj.type === 'home' ? 'ביתית' : 'מסחרית'}</span>
                          )}
                          <h3 className="font-bold text-xl text-zinc-900">{proj.name}</h3>
                        </div>
                        <div className="flex items-center gap-1 text-zinc-500 text-xs justify-end"><MapPin size={12} className="text-orange-500" /> {proj.location}</div>
                      </div>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!isCompleted && (
                          <>
                            <button onClick={() => setEditingProject(proj)} className="text-zinc-300 hover:text-orange-500 p-2" title="ערוך פרויקט"><Pencil size={20} /></button>
                            <button onClick={() => finishProject(proj.id)} className="bg-green-600 text-white p-2 rounded-lg hover:bg-green-700 transition-colors" title="סיים פרויקט"><CheckCircle2 size={20} /></button>
                          </>
                        )}
                        <button onClick={() => deleteItem(proj.id, projects, setProjects)} className="text-zinc-300 hover:text-red-500 p-2"><Trash2 size={20} /></button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100 text-right">
                        <div className="text-[10px] text-zinc-400 font-bold uppercase mb-1">הספק / תעריף</div>
                        <div className="flex flex-col text-sm font-bold text-zinc-900">
                          <span>{proj.capacityKw} kW</span>
                          <span className="text-orange-600">₪{proj.pricePerKw}/kW</span>
                        </div>
                      </div>
                      <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100 text-right">
                        <div className="text-[10px] text-zinc-400 font-bold uppercase mb-1">סה"כ הכנסות</div>
                        <div className="text-lg font-bold text-zinc-900">₪{income.toLocaleString()}</div>
                      </div>
                    </div>

                    {(exceptionsTotal > 0 || matExpTotal > 0 || matRevTotal > 0) && (
                      <div className="mb-6 p-3 bg-zinc-50 rounded-xl border border-zinc-100 grid grid-cols-3 gap-2 text-[10px] text-right">
                        {exceptionsTotal > 0 && (
                          <div>
                            <div className="text-zinc-400 font-bold uppercase">חריגים ({proj.exceptions.length})</div>
                            <div className="font-bold text-green-600">+ ₪{exceptionsTotal.toLocaleString()}</div>
                          </div>
                        )}
                        {matExpTotal > 0 && (
                          <div>
                            <div className="text-zinc-400 font-bold uppercase">חומר (הוצאה)</div>
                            <div className="font-bold text-red-500">- ₪{matExpTotal.toLocaleString()}</div>
                          </div>
                        )}
                        {matRevTotal > 0 && (
                          <div>
                            <div className="text-zinc-400 font-bold uppercase">חומר (הכנסה)</div>
                            <div className="font-bold text-blue-600">+ ₪{matRevTotal.toLocaleString()}</div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className={`p-4 rounded-xl border-2 space-y-3 ${isCompleted ? 'bg-white border-green-500' : 'bg-zinc-900 text-white border-zinc-900 shadow-lg'}`}>
                      <div className="flex justify-between items-center text-sm">
                        <span className={isCompleted ? 'text-zinc-500' : 'text-zinc-400'}>הוצאות שכר:</span>
                        <span className="font-bold text-red-500">- ₪{laborExpenses.toLocaleString()}</span>
                      </div>
                      <div className="h-px bg-zinc-200 opacity-20"></div>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <Coins className={isCompleted ? 'text-green-600' : 'text-orange-500'} size={18} />
                          <span className={`font-bold ${isCompleted ? 'text-zinc-900' : 'text-white'}`}>{isCompleted ? 'רווח סופי:' : 'רווח נוכחי:'}</span>
                        </div>
                        <span className={`text-xl font-bold ${profit >= 0 ? (isCompleted ? 'text-green-600' : 'text-green-400') : 'text-red-500'}`}>₪{profit.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {activeTab === 'employees' && (
        <div className="space-y-6 animate-fadeIn">
          <header className="flex justify-between items-center">
            <div><h2 className="text-2xl font-bold text-zinc-900 text-right">ניהול עובדים</h2><p className="text-zinc-500 text-right">רשימת הצוות ותעריפי השכר</p></div>
            <button onClick={() => setShowEmployeeModal(true)} className="bg-orange-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-orange-700 transition-all"><Plus size={18} /> הוסף עובד</button>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {employees.length === 0 ? (<div className="col-span-full py-12 text-center text-zinc-400 bg-white rounded-xl border border-dashed border-zinc-300">טרם הוספת עובדים למערכת</div>) : (
              employees.map(emp => (
                <div key={emp.id} className="bg-white p-5 rounded-xl shadow-sm border border-zinc-200 relative group overflow-hidden text-right">
                  <div className="absolute top-4 left-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setManualLogEmployee(emp)} className="text-zinc-400 hover:text-blue-600 p-1.5 bg-zinc-50 rounded-lg" title="דיווח רטרואקטיבי"><History size={16} /></button>
                    <button onClick={() => setEditingEmployee(emp)} className="text-zinc-400 hover:text-orange-600 p-1.5 bg-zinc-50 rounded-lg" title="עריכת עובד"><Pencil size={16} /></button>
                    <button onClick={() => deleteItem(emp.id, employees, setEmployees)} className="text-zinc-400 hover:text-red-500 p-1.5 bg-zinc-50 rounded-lg" title="מחיקת עובד"><Trash2 size={16} /></button>
                  </div>
                  <div className="flex justify-end">
                    <div className="w-12 h-12 bg-zinc-950 text-orange-500 rounded-full flex items-center justify-center font-bold text-xl mb-4 border border-zinc-800 shadow-inner">{emp.name.charAt(0)}</div>
                  </div>
                  <h3 className="font-bold text-lg mb-1 text-zinc-900">{emp.name}</h3>
                  <div className="text-sm text-zinc-500 mb-4">תשלום {emp.payType === PayType.HOURLY ? 'שעתי' : 'יומי'}</div>
                  <div className="space-y-2 text-sm border-t border-zinc-50 pt-3">
                    <div className="flex justify-between flex-row-reverse"><span className="text-zinc-400">בסיס (8 שעות):</span><span className="font-bold">₪{emp.baseRate.toLocaleString()}</span></div>
                    <div className="flex justify-between flex-row-reverse"><span className="text-zinc-400">שעה נוספת:</span><span className="font-bold text-orange-600">₪{emp.overtimeRate.toLocaleString()}</span></div>
                  </div>
                  <button onClick={() => setManualLogEmployee(emp)} className="mt-4 w-full py-2.5 bg-zinc-50 hover:bg-zinc-100 text-zinc-600 text-xs font-bold rounded-xl border border-zinc-100 flex items-center justify-center gap-2 transition-colors"><History size={14} /> הוסף דיווח רטרואקטיבי</button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="space-y-8 animate-fadeIn">
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:mb-8 text-right">
            <div>
              <h2 className="text-2xl font-bold text-zinc-900">יומן עבודה ודוחות</h2>
              <p className="text-zinc-500 print:hidden">פירוט כל המשמרות והפקת דוחות לפי עובד או חודש</p>
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto print:hidden">
              <div className="bg-white border border-zinc-200 p-1 rounded-xl flex gap-1 shadow-sm">
                <button 
                  onClick={() => setLogViewMode('month')}
                  className={`px-4 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${logViewMode === 'month' ? 'bg-orange-600 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}
                >
                  <Calendar size={16} /> חודשי
                </button>
                <button 
                  onClick={() => setLogViewMode('employee')}
                  className={`px-4 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${logViewMode === 'employee' ? 'bg-orange-600 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}
                >
                  <Users size={16} /> לפי עובד
                </button>
              </div>
              <button 
                onClick={handlePrint}
                className="bg-zinc-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-black flex items-center gap-2 transition-all shadow-md ml-auto md:ml-0"
              >
                <Printer size={18} /> הדפס דוח
              </button>
            </div>
          </header>

          {logs.length === 0 ? (
            <div className="bg-white p-12 text-center text-zinc-400 rounded-2xl border border-dashed border-zinc-200 print:border-none">
              אין רישומים ביומן עדיין.
            </div>
          ) : (
            <div className="space-y-12">
              {(logViewMode === 'month' ? groupedLogsByMonth : groupedLogsByEmployee).map((group: any) => (
                <div key={group.key || group.employeeName} className="space-y-4 break-inside-avoid">
                  <div className="flex flex-col md:flex-row-reverse md:items-center justify-between gap-3 bg-zinc-50 p-4 rounded-xl border border-zinc-200 sticky top-0 z-10 shadow-sm print:static print:bg-white print:border-x-0 print:border-t-0 print:border-b-2 print:border-zinc-950 print:rounded-none print:shadow-none">
                    <div className="flex items-center gap-3 flex-row-reverse">
                      {logViewMode === 'month' ? <Calendar className="text-orange-600 print:hidden" size={24} /> : <Users className="text-orange-600 print:hidden" size={24} />}
                      <h3 className="text-xl font-bold text-zinc-900 uppercase tracking-wide">
                        {logViewMode === 'month' ? group.label : group.employeeName}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm font-bold justify-end">
                      <div className="bg-white px-3 py-1 rounded-full border border-zinc-200 print:border-none print:bg-transparent">
                        <span className="text-zinc-400 ml-1">סה"כ שעות:</span>
                        <span className="text-zinc-900">{group.totalHours.toFixed(2)}</span>
                      </div>
                      <div className="bg-orange-50 px-3 py-1 rounded-full border border-orange-100 print:border-none print:bg-transparent">
                        <span className="text-orange-800/60 ml-1">סה"כ שכר:</span>
                        <span className="text-orange-600">₪{group.totalCost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 overflow-hidden print:border-none print:shadow-none">
                    <div className="overflow-x-auto">
                      <table className="w-full text-right">
                        <thead className="bg-zinc-950 text-zinc-100 print:bg-zinc-100 print:text-zinc-900">
                          <tr className="border-b border-zinc-800 print:border-zinc-950">
                            {logViewMode === 'month' && <th className="px-6 py-4 font-bold text-sm">עובד</th>}
                            <th className="px-6 py-4 font-bold text-sm">פרויקט</th>
                            <th className="px-6 py-4 font-bold text-sm">תאריך</th>
                            <th className="px-6 py-4 font-bold text-sm">זמן עבודה</th>
                            <th className="px-6 py-4 font-bold text-sm">תשלום</th>
                            <th className="px-6 py-4 font-bold text-sm print:hidden">סטטוס</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 print:divide-zinc-950">
                          {group.logs.map((log: WorkLog) => {
                            const stats = calculateSessionStats(log);
                            const emp = employees.find(e => e.id === log.employeeId);
                            const proj = projects.find(p => p.id === log.projectId);
                            return (
                              <tr key={log.id} className="hover:bg-zinc-50 transition-colors">
                                {logViewMode === 'month' && <td className="px-6 py-4 font-medium text-zinc-900">{emp?.name || 'עובד הוסר'}</td>}
                                <td className="px-6 py-4 text-zinc-600">{proj?.name || 'פרויקט הוסר'}</td>
                                <td className="px-6 py-4 text-zinc-500 text-sm font-mono">{log.date}</td>
                                <td className="px-6 py-4 font-mono">
                                  {log.status === 'active' ? (
                                    <span className="text-orange-600 font-bold animate-pulse">{formatTime(now - log.startTime)}</span>
                                  ) : (
                                    <span>{log.hoursWorked.toFixed(2)} ש'</span>
                                  )}
                                </td>
                                <td className="px-6 py-4 font-bold text-zinc-900">
                                  ₪{stats.pay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                                <td className="px-6 py-4 print:hidden">
                                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                                    log.status === 'active' ? 'bg-orange-100 text-orange-700' : 'bg-zinc-100 text-zinc-500'
                                  }`}>
                                    {log.status === 'active' ? 'פעיל' : 'הושלם'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      {(showEmployeeModal || editingEmployee) && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl animate-scaleIn border border-zinc-100 text-right">
            <h3 className="text-2xl font-bold mb-6 text-zinc-900">{editingEmployee ? 'עריכת פרטי עובד' : 'הוספת עובד חדש'}</h3>
            <form onSubmit={editingEmployee ? handleUpdateEmployee : handleAddEmployee} className="space-y-5">
              <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">שם מלא</label><input required name="name" defaultValue={editingEmployee?.name || ''} className="w-full border-zinc-200 border rounded-xl p-3 focus:ring-2 focus:ring-orange-500 outline-none transition-all text-right shadow-sm" /></div>
              <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">סוג תשלום</label><select name="payType" defaultValue={editingEmployee?.payType || PayType.HOURLY} className="w-full border-zinc-200 border rounded-xl p-3 bg-white appearance-none text-right shadow-sm"><option value={PayType.HOURLY}>שעתי (בסיס עד 8 ש')</option><option value={PayType.DAILY}>יומי (בסיס עד 8 ש')</option></select></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">תעריף בסיס (₪)</label><input required name="baseRate" defaultValue={editingEmployee?.baseRate || ''} type="number" className="w-full border-zinc-200 border rounded-xl p-3 text-right shadow-sm" /></div>
                <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">שעה נוספת (₪)</label><input required name="overtimeRate" defaultValue={editingEmployee?.overtimeRate || ''} type="number" className="w-full border-zinc-200 border rounded-xl p-3 text-right shadow-sm" /></div>
              </div>
              <div className="flex gap-3 pt-4"><button type="submit" className="flex-1 bg-zinc-950 text-white py-4 rounded-xl font-bold hover:bg-black transition-colors">שמור</button><button type="button" onClick={() => { setShowEmployeeModal(false); setEditingEmployee(null); }} className="flex-1 border-2 border-zinc-100 py-4 rounded-xl font-bold text-zinc-500 hover:bg-zinc-50 transition-colors">ביטול</button></div>
            </form>
          </div>
        </div>
      )}

      {(showProjectModal || editingProject) && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-8 w-full max-w-2xl shadow-2xl animate-scaleIn border border-zinc-100 max-h-[95vh] overflow-y-auto text-right">
            <h3 className="text-2xl font-bold mb-6 text-zinc-900">{editingProject ? 'עריכת פרויקט' : 'הוספת פרויקט'}</h3>
            <form onSubmit={editingProject ? handleUpdateProject : handleAddProject} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">שם הפרויקט</label><input required name="name" defaultValue={editingProject?.name || ''} className="w-full border-zinc-200 border rounded-xl p-3 text-right shadow-sm" /></div>
                <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">מיקום</label><div className="relative"><MapPin className="absolute right-3 top-3.5 text-orange-500" size={18} /><input required name="location" defaultValue={editingProject?.location || ''} className="w-full border-zinc-200 border rounded-xl pr-10 p-3 text-right shadow-sm" /></div></div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-1.5 bg-zinc-50 rounded-2xl border border-zinc-100">
                <label className="flex items-center gap-3 p-3 cursor-pointer bg-white rounded-xl border border-zinc-200 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50 group flex-row-reverse shadow-sm">
                  <input type="radio" name="type" value="home" defaultChecked={!editingProject || editingProject.type === 'home'} className="hidden" />
                  <Home size={18} className="text-zinc-400 group-has-[:checked]:text-blue-600" />
                  <span className="text-sm font-bold text-zinc-600 group-has-[:checked]:text-blue-700">ביתית</span>
                </label>
                <label className="flex items-center gap-3 p-3 cursor-pointer bg-white rounded-xl border border-zinc-200 has-[:checked]:border-purple-500 has-[:checked]:bg-purple-50 group flex-row-reverse shadow-sm">
                  <input type="radio" name="type" value="commercial" defaultChecked={editingProject?.type === 'commercial'} className="hidden" />
                  <Building2 size={18} className="text-zinc-400 group-has-[:checked]:text-purple-600" />
                  <span className="text-sm font-bold text-zinc-600 group-has-[:checked]:text-purple-700">מסחרית</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">הספק (kW)</label><input required name="capacityKw" defaultValue={editingProject?.capacityKw || ''} type="number" step="0.1" className="w-full border-zinc-200 border rounded-xl p-3 text-right shadow-sm" /></div>
                <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">מחיר לקילו (₪)</label><input required name="pricePerKw" defaultValue={editingProject?.pricePerKw || ''} type="number" step="0.01" className="w-full border-zinc-200 border rounded-xl p-3 text-right shadow-sm" /></div>
              </div>

              {/* EXCEPTIONS SECTION */}
              <div className="border-t border-zinc-100 pt-6 space-y-4">
                <div className="flex justify-between items-center flex-row-reverse">
                  <h4 className="text-sm font-bold text-green-600 flex items-center gap-2 flex-row-reverse"><PlusCircle size={16} /> חריגים (תוספת הכנסה)</h4>
                  <button type="button" onClick={() => addItemToTemp('exception')} className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-full border border-green-200 hover:bg-green-100 transition-all font-bold">+ הוסף חריג</button>
                </div>
                <div className="space-y-2">
                  {tempExceptions.map(item => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 animate-fadeIn items-center bg-zinc-50 p-2 rounded-xl border border-zinc-100">
                      <div className="col-span-1 flex justify-center">
                        <button type="button" onClick={() => removeTempItem('exception', item.id)} className="text-zinc-300 hover:text-red-500 transition-colors"><X size={16} /></button>
                      </div>
                      <div className="col-span-3">
                        <input type="number" placeholder="סכום" value={item.amount || ''} onChange={(e) => updateTempItem('exception', item.id, 'amount', Number(e.target.value))} className="w-full text-xs p-2 border-zinc-200 border rounded-lg font-bold text-green-600 text-right shadow-sm" />
                      </div>
                      <div className="col-span-8">
                        <input placeholder="שם החריג" value={item.name} onChange={(e) => updateTempItem('exception', item.id, 'name', e.target.value)} className="w-full text-xs p-2 border-zinc-200 border rounded-lg text-right shadow-sm" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* MATERIAL EXPENSES SECTION */}
              <div className="border-t border-zinc-100 pt-6 space-y-4">
                <div className="flex justify-between items-center flex-row-reverse">
                  <h4 className="text-sm font-bold text-red-500 flex items-center gap-2 flex-row-reverse"><Package size={16} /> חומר שחור (הוצאה)</h4>
                  <button type="button" onClick={() => addItemToTemp('matExp')} className="text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded-full border border-red-200 hover:bg-red-100 transition-all font-bold">+ הוסף פריט</button>
                </div>
                <div className="space-y-2">
                  {tempMaterialExp.map(item => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 animate-fadeIn items-center bg-zinc-50 p-2 rounded-xl border border-zinc-100">
                      <div className="col-span-1 flex justify-center">
                        <button type="button" onClick={() => removeTempItem('matExp', item.id)} className="text-zinc-300 hover:text-red-500 transition-colors"><X size={16} /></button>
                      </div>
                      <div className="col-span-2 text-center text-[10px] font-bold text-red-500">
                        ₪{(item.quantity * item.pricePerUnit).toLocaleString()}
                      </div>
                      <div className="col-span-2">
                        <input type="number" placeholder="מחיר ליח'" value={item.pricePerUnit || ''} onChange={(e) => updateTempItem('matExp', item.id, 'pricePerUnit', Number(e.target.value))} className="w-full text-xs p-2 border-zinc-200 border rounded-lg text-right shadow-sm" />
                      </div>
                      <div className="col-span-2">
                        <input type="number" placeholder="כמות" value={item.quantity || ''} onChange={(e) => updateTempItem('matExp', item.id, 'quantity', Number(e.target.value))} className="w-full text-xs p-2 border-zinc-200 border rounded-lg text-right shadow-sm" />
                      </div>
                      <div className="col-span-5">
                        <input placeholder="שם החומר" value={item.name} onChange={(e) => updateTempItem('matExp', item.id, 'name', e.target.value)} className="w-full text-xs p-2 border-zinc-200 border rounded-lg text-right shadow-sm" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* MATERIAL REVENUE SECTION */}
              <div className="border-t border-zinc-100 pt-6 space-y-4">
                <div className="flex justify-between items-center flex-row-reverse">
                  <h4 className="text-sm font-bold text-blue-600 flex items-center gap-2 flex-row-reverse"><TrendingUp size={16} /> חומר שחור (הכנסה)</h4>
                  <button type="button" onClick={() => addItemToTemp('matRev')} className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full border border-blue-200 hover:bg-blue-100 transition-all font-bold">+ הוסף פריט</button>
                </div>
                <div className="space-y-2">
                  {tempMaterialRev.map(item => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 animate-fadeIn items-center bg-zinc-50 p-2 rounded-xl border border-zinc-100">
                      <div className="col-span-1 flex justify-center">
                        <button type="button" onClick={() => removeTempItem('matRev', item.id)} className="text-zinc-300 hover:text-red-500 transition-colors"><X size={16} /></button>
                      </div>
                      <div className="col-span-2 text-center text-[10px] font-bold text-blue-600">
                        ₪{(item.quantity * item.pricePerUnit).toLocaleString()}
                      </div>
                      <div className="col-span-2">
                        <input type="number" placeholder="מחיר ליח'" value={item.pricePerUnit || ''} onChange={(e) => updateTempItem('matRev', item.id, 'pricePerUnit', Number(e.target.value))} className="w-full text-xs p-2 border-zinc-200 border rounded-lg text-right shadow-sm" />
                      </div>
                      <div className="col-span-2">
                        <input type="number" placeholder="כמות" value={item.quantity || ''} onChange={(e) => updateTempItem('matRev', item.id, 'quantity', Number(e.target.value))} className="w-full text-xs p-2 border-zinc-200 border rounded-lg text-right shadow-sm" />
                      </div>
                      <div className="col-span-5">
                        <input placeholder="שם החומר" value={item.name} onChange={(e) => updateTempItem('matRev', item.id, 'name', e.target.value)} className="w-full text-xs p-2 border-zinc-200 border rounded-lg text-right shadow-sm" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-6">
                <button type="submit" className="flex-1 bg-zinc-950 text-white py-4 rounded-xl font-bold hover:bg-black shadow-lg transition-all">שמור פרויקט</button>
                <button type="button" onClick={() => { setShowProjectModal(false); setEditingProject(null); }} className="px-8 border-2 border-zinc-100 text-zinc-500 rounded-xl font-bold hover:bg-zinc-50 transition-all">ביטול</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStartWorkModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-scaleIn overflow-y-auto max-h-[90vh] border border-zinc-100 text-right">
            <h3 className="text-2xl font-bold mb-6 flex items-center justify-end gap-3 text-zinc-900"><Play size={28} className="text-orange-600" /> התחלת יום עבודה חדש</h3>
            <form onSubmit={startWorkSession} className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2.5">בחר פרויקט לביצוע</label>
                {projects.filter(p => p.status === 'active').length === 0 ? (
                  <div className="p-4 bg-orange-50 rounded-2xl flex items-center gap-2 text-orange-800 text-sm border border-orange-100 justify-end"><AlertCircle size={20} /> אין פרויקטים פעילים זמינים.</div>
                ) : (
                  <select required name="projectId" className="w-full border-zinc-200 border rounded-xl p-3.5 bg-zinc-50 appearance-none font-bold text-right shadow-sm">
                    {projects.filter(p => p.status === 'active').map(p => (<option key={p.id} value={p.id}>{p.name} ({p.type === 'home' ? 'ביתית' : 'מסחרית'})</option>))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2.5">בחר עובדים לתחילת משמרת</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto p-3 border border-zinc-50 rounded-2xl bg-zinc-50/50">
                  {employees.map(e => {
                    const isWorking = activeSessions.some(l => l.employeeId === e.id);
                    return (
                      <label key={e.id} className={`flex items-center p-3.5 border rounded-xl cursor-pointer transition-all flex-row-reverse ${isWorking ? 'opacity-40 cursor-not-allowed bg-zinc-100' : 'hover:bg-white bg-white has-[:checked]:border-orange-300 has-[:checked]:bg-orange-50 shadow-sm'}`}><input type="checkbox" name="employeeIds" value={e.id} disabled={isWorking} className="ml-3 w-5 h-5 accent-orange-600" /><span className="text-sm font-bold text-zinc-800">{e.name}</span></label>
                    );
                  })}
                </div>
              </div>
              <div className="flex gap-4 pt-6"><button type="submit" disabled={projects.filter(p => p.status === 'active').length === 0} className="flex-1 bg-orange-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-orange-200 disabled:opacity-50 transition-all">התחל עבודה</button><button type="button" onClick={() => setShowStartWorkModal(false)} className="px-8 border-2 border-zinc-100 text-zinc-500 rounded-2xl font-bold hover:bg-zinc-50 transition-all">ביטול</button></div>
            </form>
          </div>
        </div>
      )}

      {manualLogEmployee && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl animate-scaleIn border border-zinc-100 text-right">
            <h3 className="text-2xl font-bold mb-2 text-zinc-900">דיווח רטרואקטיבי</h3>
            <p className="text-zinc-500 mb-6 text-sm">עבור: <strong>{manualLogEmployee.name}</strong></p>
            <form onSubmit={handleManualRetroactiveLog} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-1.5">בחר פרויקט</label>
                <select required name="projectId" className="w-full border-zinc-200 border rounded-xl p-3 bg-white appearance-none font-bold text-right shadow-sm">
                  {projects.filter(p => p.status === 'active').map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  {projects.filter(p => p.status === 'active').length === 0 && <option disabled>אין פרויקטים פעילים</option>}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">תאריך</label><input required name="date" type="date" className="w-full border-zinc-200 border rounded-xl p-3 text-right shadow-sm" defaultValue={new Date().toISOString().split('T')[0]} /></div>
                <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">שעה</label><input required name="startTime" type="time" className="w-full border-zinc-200 border rounded-xl p-3 text-right shadow-sm" defaultValue="08:00" /></div>
              </div>
              <div><label className="block text-sm font-bold text-zinc-700 mb-1.5">שעות</label><input required name="hours" type="number" step="0.1" className="w-full border-zinc-200 border rounded-xl p-3 text-right shadow-sm" /></div>
              <div className="flex gap-3 pt-4"><button type="submit" disabled={projects.filter(p => p.status === 'active').length === 0} className="flex-1 bg-orange-600 text-white py-3.5 rounded-xl font-bold hover:bg-orange-700 transition-colors">הוסף</button><button type="button" onClick={() => setManualLogEmployee(null)} className="flex-1 border-2 border-zinc-100 rounded-xl font-bold text-zinc-500 hover:bg-zinc-50 transition-colors">ביטול</button></div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
        
        @media print {
          body { background: white; padding: 0; }
          main { padding: 0 !important; }
          nav { display: none !important; }
          .max-w-6xl { max-width: 100% !important; }
          .shadow-sm, .shadow-md, .shadow-xl { box-shadow: none !important; }
          .rounded-2xl, .rounded-xl { border-radius: 0 !important; }
          .divide-y > * + * { border-top-width: 1px !important; border-color: #000 !important; }
          table { width: 100% !important; border-collapse: collapse !important; }
          th, td { border-bottom: 1px solid #000 !important; padding: 8px !important; }
          .animate-fadeIn { animation: none !important; }
          .bg-zinc-50 { background-color: transparent !important; }
          .bg-orange-50 { background-color: transparent !important; }
        }
      `}</style>
    </Layout>
  );
};

export default App;
