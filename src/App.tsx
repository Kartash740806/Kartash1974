import React, { useState, useEffect } from "react";
import { Product, User, AdminManager, TrackingLink, ConsultationRequest, BotSettings } from "./types";
import ClientCatalog from "./components/ClientCatalog";
import AdminPanel from "./components/AdminPanel";
import BotSimulator from "./components/BotSimulator";
import { Shield, BookOpen, Cpu, RefreshCw, Send, AlertCircle, Sparkles } from "lucide-react";

export default function App() {
  // Products, Users, Admins state
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [admins, setAdmins] = useState<AdminManager[]>([]);
  const [trackingLinks, setTrackingLinks] = useState<TrackingLink[]>([]);
  const [consultationRequests, setConsultationRequests] = useState<ConsultationRequest[]>([]);
  const [botSettings, setBotSettings] = useState<BotSettings>({ botToken: "", managerChatId: "", botUsername: "ltc_autosvet_bot" });
  
  // App views: 'client' or 'admin' 
  const [currentView, setCurrentView] = useState<"client" | "admin">("client");
  
  // Simulated / Real TG Environment State
  const [isTgMode, setIsTgMode] = useState<boolean>(false);
  const [simulatedTgId, setSimulatedTgId] = useState<string>("87654321");
  const [simulatedName, setSimulatedName] = useState<string>("Александр");
  const [simulatedUsername, setSimulatedUsername] = useState<string>("shura_lights_dev");
  
  // Registered User Context
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeCategory, setActiveCategory] = useState<"12V" | "24V" | null>(null);
  const [trackingToken, setTrackingToken] = useState<string | null>(null);

  // App log console
  const [logs, setLogs] = useState<string[]>([]);
  const [lastConsultation, setLastConsultation] = useState<ConsultationRequest | null>(null);

  const addLog = (msg: string) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev]);
  };

  // Fetch complete state from our REST API on backend
  const fetchData = async () => {
    try {
      const res = await fetch("/api/db-state");
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        setUsers(data.users || []);
        setAdmins(data.admins || []);
        setTrackingLinks(data.trackingLinks || []);
        setConsultationRequests(data.consultationRequests || []);
        setBotSettings(data.botSettings || { botToken: "", managerChatId: "", botUsername: "ltc_autosvet_bot" });
      }
    } catch (err: any) {
      console.error("Error loading server DB state:", err);
      addLog(`Ошибка связи с сервером базы: ${err.message}`);
    }
  };

  // On mount: Load database and inspect Telegram App environment
  useEffect(() => {
    fetchData();

    // Check for real Telegram Web App injection
    const tgWebApp = (window as any).Telegram?.WebApp;
    if (tgWebApp && tgWebApp.initDataUnsafe && tgWebApp.initDataUnsafe.user) {
      const user = tgWebApp.initDataUnsafe.user;
      setIsTgMode(true);
      setSimulatedTgId(String(user.id));
      setSimulatedName(user.first_name || "Пользователь");
      setSimulatedUsername(user.username || "");
      addLog(`🌐 Обнаружена нативная среда Telegram Mini App! Выполнена бесшовная авторизация.`);
      
      // Tell Telegram WebApp it is ready
      tgWebApp.ready();
      tgWebApp.expand();
    } else {
      addLog(`ℹ️ Приложение запущено в браузере. Включен демонстрационный гостевой режим.`);
    }

    // Check query params for tracking token (e.g. ?start=start_24v)
    const params = new URLSearchParams(window.location.search);
    const startParam = params.get("start");
    if (startParam) {
      setTrackingToken(startParam);
      addLog(`🎯 Обнаружена партнерская/трекинговая ссылка: ${startParam}`);
      registerLinkClick(startParam);
    }
  }, []);

  // Trigger registration on backend whenever identity mode or credentials change
  useEffect(() => {
    if (isTgMode && simulatedTgId) {
      registerUserOnBackend(simulatedTgId, simulatedName, simulatedUsername);
    } else {
      setCurrentUser(null);
    }
  }, [isTgMode, simulatedTgId, simulatedName, simulatedUsername]);

  // Register track link click
  const registerLinkClick = async (linkId: string) => {
    try {
      const res = await fetch(`/api/links/${linkId}/click`, { method: "POST" });
      if (res.ok) {
        const linkData = await res.json();
        addLog(`📈 Клик успешно зарегистрирован для метки "${linkId}". Количество переходов: ${linkData.link?.clicks}`);
        
        // Auto land category if preset matched
        if (linkData.link?.category === "12V") {
          setActiveCategory("12V");
          addLog(`⚡ Мягкая посадка: Предустановлен раздел Легковых (12V)`);
        } else if (linkData.link?.category === "24V") {
          setActiveCategory("24V");
          addLog(`⚡ Мягкая посадка: Предустановлен раздел Грузовых (24V)`);
        }
        
        // Refresh link clicks list
        fetchData();
      } else {
        addLog(`⚠ Партнерская метка "${linkId}" не найдена на сервере.`);
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  // Register user on server
  const registerUserOnBackend = async (id: string, name: string, usernameStr?: string) => {
    try {
      const res = await fetch("/api/users/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegramId: id,
          firstName: name,
          username: usernameStr || undefined
        })
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        addLog(`✓ Пользователь ${name} [@${usernameStr || "id_" + id}] зарегистрирован/авторизован в users.`);
        fetchData(); // sync users list
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  // Trigger a consultation request
  const handleConsultationRequest = async (productId: string, contextCategory: "12V" | "24V") => {
    if (!isTgMode || !simulatedTgId) {
      addLog(`✗ Получить консультацию невозможно: требуется авторизация через Telegram.`);
      return { success: false, sentToTelegram: false, request: null as any };
    }

    try {
      const res = await fetch("/api/consultation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegramId: simulatedTgId,
          firstName: simulatedName,
          username: simulatedUsername || undefined,
          productId,
          categoryContext: contextCategory
        })
      });

      if (res.ok) {
        const data = await res.json();
        setLastConsultation(data.request);
        addLog(`💬 Отправлена заявка менеджерам! Товар ID: ${productId}. Категория: ${contextCategory}.`);
        if (data.sentToTelegram) {
          addLog(`🚀 [REAL TELEGRAM] Сообщение успешно доставлено в рабочий чат менеджеров!`);
        } else {
          addLog(`ℹ [SIMULATOR] Заявка сохранена. Ознакомьтесь с шаблоном уведомления во второй вкладке симулятора.`);
        }
        fetchData(); // refresh requests in admin
        return data;
      }
    } catch (err: any) {
      addLog(`Ошика при отправке запроса: ${err.message}`);
    }
    return { success: false, sentToTelegram: false, request: null as any };
  };

  // Reset entire application
  const handleResetApplication = async () => {
    localStorage.clear();
    try {
      const res = await fetch("/api/db-state/reset", { method: "POST" });
      if (res.ok) {
        addLog("🧹 Все локальные данные и база данных успешно сброшены в исходное состояние.");
        setIsTgMode(false);
        setActiveCategory(null);
        setTrackingToken(null);
        setLastConsultation(null);
        fetchData();
      }
    } catch (err) {
      addLog("Ошибка сброса базы");
    }
  };

  // CRUD Product Actions
  const handleAddProduct = async (newProd: Product) => {
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProd)
      });
      if (res.ok) {
        addLog(`✓ Товар "${newProd.title}" сохранен/обновлен.`);
        fetchData();
      }
    } catch (err) {
      addLog("Ошибка сохранения товара");
    }
  };

  const handleUpdateProduct = async (id: string, updates: Partial<Product>) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        addLog(`✓ Обновлен статус товара.`);
        fetchData();
      }
    } catch (err) {
       addLog("Ошибка обновления товара");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        addLog(`✓ Товар удален.`);
        fetchData();
      }
    } catch (err) {
       addLog("Ошибка удаления товара");
    }
  };

  const handleImportProducts = async (importedList: any[]) => {
    try {
      const res = await fetch("/api/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: importedList })
      });
      if (res.ok) {
        addLog(`✓ Успешно запущен массовый импорт товаров.`);
        fetchData();
      }
    } catch (err) {
      addLog("Ошибка импорта");
    }
  };

  const handleAddLink = async (linkData: Partial<TrackingLink>) => {
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(linkData)
      });
      if (res.ok) {
        addLog(`✓ Новая партнерская ссылка с меткой "${linkData.id}" успешно создана.`);
        fetchData();
      } else {
        const errData = await res.json();
        addLog(`✗ Сбой генерации: ${errData.error || "Ошибка ID"}`);
      }
    } catch (err) {
      addLog("Ошибка сохранения ссылки");
    }
  };

  const handleAddAdmin = async (adminData: Partial<AdminManager>) => {
    try {
      const res = await fetch("/api/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminData)
      });
      if (res.ok) {
        addLog(`✓ Права сотрудника успешно изменены/выданы.`);
        fetchData();
      } else {
        addLog("✗ Не удалось добавить сотрудника");
      }
    } catch (err) {
      addLog("Ошибка добавления администратора");
    }
  };

  const handleDeleteAdmin = async (telegramId: string) => {
    try {
      const res = await fetch(`/api/admins/${telegramId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        addLog(`✓ Сотрудник удален из списка доступа.`);
        fetchData();
      } else {
        addLog("✗ Не удалось удалить сотрудника");
      }
    } catch (err) {
      addLog("Ошибка удаления администратора");
    }
  };

  const handleUpdateBotSettings = async (settings: BotSettings) => {
    try {
      const res = await fetch("/api/bot-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        addLog("✓ Настройки Telegram-интеграции обновлены.");
        fetchData();
      }
    } catch (err) {
      addLog("Ошибка настроек");
    }
  };

  const checkIsAdmin = () => {
    return admins.some(a => a.telegramId === simulatedTgId);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased selection:bg-slate-900 selection:text-white">
      {/* Top beautiful header navigation */}
      <header className="bg-white/95 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => { setCurrentView("client"); setActiveCategory(null); }}>
            <span className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse shadow-[0_0_10px_#f59e0b]"></span>
            <div className="text-left">
              <span className="text-sm font-black text-slate-900 font-display tracking-wide uppercase">LTC Автосвет</span>
              <span className="text-[10px] text-slate-500 block -mt-1 font-mono uppercase tracking-wider">Professional Lighting</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* View Catalog */}
            <button
              onClick={() => setCurrentView("client")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 border cursor-pointer ${
                currentView === "client" 
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm" 
                  : "bg-white border-slate-205 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <BookOpen size={13} />
              Каталог
            </button>

            {/* View Admin Panel */}
            <button
              onClick={() => setCurrentView("admin")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 border cursor-pointer ${
                currentView === "admin" 
                  ? "bg-amber-500 text-white border-amber-500 shadow-sm" 
                  : checkIsAdmin() 
                    ? "bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50" 
                    : "bg-white border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Shield size={13} />
              Панель Менеджера
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow max-w-6xl w-full mx-auto px-4 py-6">
        
        {/* Helper Top simulator for testing and checking live bots */}
        <BotSimulator
          simulatedTgId={simulatedTgId}
          setSimulatedTgId={setSimulatedTgId}
          simulatedName={simulatedName}
          setSimulatedName={setSimulatedName}
          simulatedUsername={simulatedUsername}
          setSimulatedUsername={setSimulatedUsername}
          isTgMode={isTgMode}
          setIsTgMode={setIsTgMode}
          botSettings={botSettings}
          onUpdateBotSettings={handleUpdateBotSettings}
          lastConsultation={lastConsultation}
          logs={logs}
          onClearLogs={() => setLogs([])}
          onSimulateRegister={() => registerUserOnBackend(simulatedTgId, simulatedName, simulatedUsername)}
        />

        {/* Dynamic Views switching */}
        {currentView === "client" ? (
          <ClientCatalog
            products={products}
            currentUser={currentUser}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            onConsult={handleConsultationRequest}
            onResetApp={handleResetApplication}
            trackingToken={trackingToken}
            isTgMode={isTgMode}
          />
        ) : (
          <AdminPanel
            products={products}
            users={users}
            admins={admins}
            trackingLinks={trackingLinks}
            consultationRequests={consultationRequests}
            currentUserTgId={simulatedTgId}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onImportProducts={handleImportProducts}
            onAddAdmin={handleAddAdmin}
            onDeleteAdmin={handleDeleteAdmin}
            onAddLink={handleAddLink}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-6 text-center text-xs text-slate-400 font-mono">
        <div className="text-slate-200 font-bold">LTC Автосвет © {new Date().getFullYear()} — Цифровая розничная Среда</div>
        <div className="mt-1 text-slate-400 text-[10px]">Компактные Bi-LED модули, линзы, 12V и 24V системы</div>
      </footer>
    </div>
  );
}
