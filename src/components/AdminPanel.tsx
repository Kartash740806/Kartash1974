import React, { useState, useEffect } from "react";
import { Product, User, AdminManager, TrackingLink, ConsultationRequest, BotSettings } from "../types";
import {
  Shield,
  Filter,
  Users,
  Link as LinkIcon,
  Plus,
  Trash2,
  Edit,
  Upload,
  UserPlus,
  ArrowUpRight,
  Sparkles,
  Clipboard,
  Check,
  Power,
  TrendingUp,
  AlertTriangle,
  Bot,
  Cloud,
  Database,
  RefreshCw,
  Download
} from "lucide-react";

import { 
  initAuth, 
  googleSignIn, 
  logoutGoogle 
} from "../lib/firebaseAuth";
import { 
  getOrCreateFolderId, 
  uploadBackupFile, 
  listBackupFiles, 
  downloadFileContent, 
  deleteDriveFile,
  DriveFileInfo
} from "../lib/googleDrive";

interface AdminPanelProps {
  products: Product[];
  users: User[];
  admins: AdminManager[];
  trackingLinks: TrackingLink[];
  consultationRequests: ConsultationRequest[];
  currentUserTgId: string;
  onAddProduct: (prod: Product) => Promise<void>;
  onUpdateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onImportProducts: (products: any[]) => Promise<void>;
  onAddAdmin: (adm: Partial<AdminManager>) => Promise<void>;
  onDeleteAdmin: (tgId: string) => Promise<void>;
  onAddLink: (link: Partial<TrackingLink>) => Promise<void>;
}

export default function AdminPanel({
  products,
  users,
  admins,
  trackingLinks,
  consultationRequests,
  currentUserTgId,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onImportProducts,
  onAddAdmin,
  onDeleteAdmin,
  onAddLink
}: AdminPanelProps) {
  // Determine if the current user is authorized as manager or superadmin
  const adminProfile = admins.find(a => a.telegramId === currentUserTgId);
  const isAuthorized = !!adminProfile;
  const isSuperadmin = adminProfile?.role === "superadmin";

  const [activeTab, setActiveTab] = useState<"catalog" | "admins" | "users" | "links" | "requests" | "drive">("catalog");
  const [filterCategory, setFilterCategory] = useState<"all" | "12V" | "24V" | "Universal">("all");

  // Google Drive Integration States
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [driveFolderId, setDriveFolderId] = useState<string | null>(null);
  const [driveBackups, setDriveBackups] = useState<DriveFileInfo[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveStatusMsg, setDriveStatusMsg] = useState("");
  const [driveLogs, setDriveLogs] = useState<string[]>([]);

  const addDriveLog = (msg: string) => {
    setDriveLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev]);
  };

  // Google OAuth Auth State Listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setDriveToken(token);
        addDriveLog(`🟢 Google Диск успешно подключен: ${user.email}`);
        // Fetch files automatically on connect
        loadDriveFiles(token);
      },
      () => {
        setGoogleUser(null);
        setDriveToken(null);
        setDriveBackups([]);
      }
    );
    return () => unsubscribe();
  }, []);

  const loadDriveFiles = async (token: string) => {
    try {
      setDriveLoading(true);
      setDriveStatusMsg("Загрузка файлов из облака...");
      const folderId = await getOrCreateFolderId(token);
      setDriveFolderId(folderId);
      const files = await listBackupFiles(token, folderId);
      setDriveBackups(files);
      setDriveStatusMsg("");
    } catch (err: any) {
      console.error(err);
      addDriveLog(`❌ Ошибка загрузки бэкапов: ${err.message}`);
    } finally {
      setDriveLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setDriveLoading(true);
      addDriveLog("🔑 Запуск аутентификации через Google Popup...");
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setDriveToken(result.accessToken);
        addDriveLog(`🟢 Успешный вход в аккаунт: ${result.user.email}`);
        await loadDriveFiles(result.accessToken);
      }
    } catch (err: any) {
      console.error(err);
      addDriveLog(`❌ Ошибка авторизации Google: ${err.message}`);
    } finally {
      setDriveLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    try {
      setDriveLoading(true);
      await logoutGoogle();
      setGoogleUser(null);
      setDriveToken(null);
      setDriveBackups([]);
      addDriveLog("🔴 Отключение сессий Google выполнено.");
    } catch (err: any) {
      addDriveLog(`❌ Ошибка при выходе: ${err.message}`);
    } finally {
      setDriveLoading(false);
    }
  };

  const handleBackupToDrive = async () => {
    if (!driveToken) {
      alert("Сначала подключите Google Диск.");
      return;
    }
    try {
      setDriveLoading(true);
      addDriveLog("🚀 Запуск процесса резервного копирования в облако...");
      setDriveStatusMsg("Поиск/Создание папки автобэкапов...");
      const folderId = await getOrCreateFolderId(driveToken);
      setDriveFolderId(folderId);

      setDriveStatusMsg("Сборка пакетных данных каталога...");
      const backupData = {
        app: "LTC_Autosvet",
        version: "1.0",
        backup_type: "full_catalog",
        metadata: {
          created_at: new Date().toISOString(),
          products_count: products.length,
          consultations_count: consultationRequests.length,
        },
        products,
        consultationRequests,
        trackingLinks,
      };

      const dateStr = new Date().toISOString().replace(/T/, "_").replace(/\..+/, "").replace(/:/g, "-");
      const fileName = `LTC_Catalog_Backup_${dateStr}.json`;

      setDriveStatusMsg(`Отправка файла "${fileName}" в Google Диск...`);
      const responseFile = await uploadBackupFile(driveToken, fileName, backupData, folderId);
      addDriveLog(`✅ Резервная копия каталога успешно создана в Google Диск! ID: ${responseFile.id}`);
      
      // Reload backups
      await loadDriveFiles(driveToken);
    } catch (err: any) {
      console.error(err);
      addDriveLog(`❌ Ошибка при создании бэкапа: ${err.message}`);
    } finally {
      setDriveLoading(false);
    }
  };

  const handleRequestBackupToDrive = async () => {
    if (!driveToken) {
      alert("Сначала подключите Google Диск.");
      return;
    }
    try {
      setDriveLoading(true);
      addDriveLog("🚀 Экспорт заявок на подбор в Google Drive...");
      const folderId = await getOrCreateFolderId(driveToken);
      
      const backupData = {
        app: "LTC_Autosvet",
        backup_type: "consultation_requests",
        metadata: {
          created_at: new Date().toISOString(),
          requests_count: consultationRequests.length
        },
        requests: consultationRequests
      };

      const dateStr = new Date().toISOString().replace(/T/, "_").replace(/\..+/, "").replace(/:/g, "-");
      const fileName = `LTC_Requests_Export_${dateStr}.json`;

      setDriveStatusMsg(`Загрузка файла заявок "${fileName}"...`);
      const responseFile = await uploadBackupFile(driveToken, fileName, backupData, folderId);
      addDriveLog(`✅ Список заявок экспортирован в Google Диск! ID: ${responseFile.id}`);

      await loadDriveFiles(driveToken);
    } catch (err: any) {
      console.error(err);
      addDriveLog(`❌ Ошибка при экспорте заявок: ${err.message}`);
    } finally {
      setDriveLoading(false);
    }
  };

  const handleRestoreFromDrive = async (fileId: string, fileName: string) => {
    if (!driveToken) return;
    
    const userConfirmed = window.confirm(
      `⚠ ВНИМАНИЕ: Вы хотите восстановить каталог товаров из файла "${fileName}"?\n\n` +
      `Это действие добавит и обновит товары на сервере. Предыдущие товары с такими же названиями будут полностью перезаписаны.\n` +
      `Товары, которых нет в резервной копии, останутся нетронутыми.\n\n` +
      `Вы уверены, что хотите продолжить?`
    );

    if (!userConfirmed) {
      addDriveLog("ℹ Восстановление отменено пользователем.");
      return;
    }

    try {
      setDriveLoading(true);
      addDriveLog(`📥 Скачивание файла бэкапа "${fileName}"...`);
      setDriveStatusMsg("Подключение к хранилищу...");
      const backupContent = await downloadFileContent(driveToken, fileId);
      
      if (!backupContent || (!backupContent.products && !Array.isArray(backupContent))) {
        throw new Error("Неверный формат резервной копии. Файл должен содержать список товаров в ключе 'products' или быть массивом.");
      }

      const productsToImport = Array.isArray(backupContent) ? backupContent : (backupContent.products || []);
      
      addDriveLog(`📦 Найдено товаров для импорта: ${productsToImport.length}`);
      setDriveStatusMsg("Запись данных каталога на сервер...");
      
      if (productsToImport.length > 0) {
        await onImportProducts(productsToImport);
        addDriveLog(`⭐ Успешно импортировано/обновлено ${productsToImport.length} товаров из резервной копии!`);
      } else {
        addDriveLog("⚠ В резервной копии отсутствуют товары.");
      }
    } catch (err: any) {
      console.error(err);
      addDriveLog(`❌ Ошибка восстановления: ${err.message}`);
    } finally {
      setDriveLoading(false);
    }
  };

  const handleDeleteDriveFile = async (fileId: string, fileName: string) => {
    if (!driveToken) return;

    const userConfirmed = window.confirm(
      `🗑 ВНИМАНИЕ: Вы действительно хотите навсегда удалить файл резервной копии "${fileName}" из Google Диска?\n\n` +
      `Это действие сотрет файл в облачном хранилище. Его невозможно будет восстановить.\n\n` +
      `Вы действительно хотите удалить этот файл?`
    );

    if (!userConfirmed) {
      addDriveLog("ℹ Udление файла из облака отменено.");
      return;
    }

    try {
      setDriveLoading(true);
      addDriveLog(`🗑 Удаление файла "${fileName}" с облачного хранилища...`);
      await deleteDriveFile(driveToken, fileId);
      addDriveLog(`✓ Файл резервной копии "${fileName}" успешно удален.`);
      
      await loadDriveFiles(driveToken);
    } catch (err: any) {
      console.error(err);
      addDriveLog(`❌ Ошибка удаления файла: ${err.message}`);
    } finally {
      setDriveLoading(false);
    }
  };

  // Product CRUD states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);

  // Edit product form state
  const [formData, setFormData] = useState<Partial<Product>>({
    title: "",
    price: 0,
    description: "",
    category: "12V",
    power: "",
    chips: "",
    compatibility: "",
    is_active: true,
    imageUrl: ""
  });

  // Import state
  const [csvText, setCsvText] = useState("");
  const [importLogs, setImportLogs] = useState("");
  const [showImportBlock, setShowImportBlock] = useState(false);

  // Admin and Link creation states
  const [newAdminId, setNewAdminId] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminUsername, setNewAdminUsername] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<"manager" | "superadmin">("manager");

  const [newLinkId, setNewLinkId] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkCat, setNewLinkCat] = useState<"all" | "12V" | "24V" | "Universal">("all");

  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  // Open modal for editing or adding
  const openEditModal = (prod: Product | null) => {
    if (prod) {
      setEditingProduct(prod);
      setIsNewProduct(false);
      setFormData(prod);
    } else {
      setEditingProduct(null);
      setIsNewProduct(true);
      setFormData({
        title: "",
        price: 0,
        description: "",
        category: "12V",
        power: "55W",
        chips: "LTC Custom CSP",
        compatibility: "",
        is_active: true,
        imageUrl: ""
      });
    }
    setShowEditModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    try {
      const prodToSave = {
        ...formData,
        price: Number(formData.price) || 0
      } as Product;
      
      await onAddProduct(prodToSave);
      setShowEditModal(false);
    } catch (err) {
      alert("Error saving product");
    }
  };

  // Mass CSV Parser
  // Standard format CSV or simplified semicolon lines
  // Title; Price; Category; Power; Chips; Compatibility; Description
  const handleCsvImport = async () => {
    if (!csvText.trim()) {
      setImportLogs("Поле импорта пустое.");
      return;
    }

    try {
      const lines = csvText.trim().split("\n");
      const parsedProducts: any[] = [];
      let skippedLines = 0;

      lines.forEach((line, index) => {
        // Skip header if typical
        if (index === 0 && (line.toLowerCase().includes("title") || line.toLowerCase().includes("название"))) {
          return;
        }

        const parts = line.split(/[;|\t]/); // Split by semicolon, vertical line or tab
        if (parts.length >= 2) {
          const title = parts[0]?.trim();
          const price = parseFloat(parts[1]?.trim().replace(/\s/g, "")) || 0;
          const categoryRaw = parts[2]?.trim() || "Universal";
          
          let category: "12V" | "24V" | "Universal" = "Universal";
          if (categoryRaw.includes("12")) category = "12V";
          else if (categoryRaw.includes("24")) category = "24V";

          const power = parts[3]?.trim() || "55W";
          const chips = parts[4]?.trim() || "LTC Core";
          const compatibility = parts[5]?.trim() || "Универсальная";
          const description = parts[6]?.trim() || "Премиальное качество автосвета";

          if (title) {
            parsedProducts.push({
              title,
              price,
              category,
              power,
              chips,
              compatibility,
              description,
              is_active: true
            });
          }
        } else {
          skippedLines++;
        }
      });

      if (parsedProducts.length > 0) {
        await onImportProducts(parsedProducts);
        setImportLogs(`✓ Успешно импортировано/обновлено: ${parsedProducts.length} позиций.\nПропущено пустых строк: ${skippedLines}`);
        setCsvText("");
        setTimeout(() => setShowImportBlock(false), 3000);
      } else {
        setImportLogs("✗ Не удалось распарсить ни одной строчки. Формат должен быть:\nНазвание; Цена; Категория(12V/24V/Universal); Мощность; Чипы; Совместимость; Описание");
      }
    } catch (err: any) {
      setImportLogs(`✗ Ошибка парсинга: ${err.message}`);
    }
  };

  // Save new admin
  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminId.trim()) return;
    await onAddAdmin({
      telegramId: newAdminId.trim(),
      firstName: newAdminName.trim() || undefined,
      username: newAdminUsername.trim() || undefined,
      role: newAdminRole
    });
    setNewAdminId("");
    setNewAdminName("");
    setNewAdminUsername("");
  };

  // Save new link
  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkId.trim()) return;
    await onAddLink({
      id: newLinkId.trim().toLowerCase().replace(/[^a-z0-9_\-]/g, ""),
      label: newLinkLabel.trim() || `Promo ${newLinkId}`,
      category: newLinkCat
    });
    setNewLinkId("");
    setNewLinkLabel("");
  };

  const copyToClipboard = (linkId: string) => {
    // Generate simulated routing URL that pre-sets category or starts tracing
    const cleanUrl = `${window.location.protocol}//${window.location.host}?start=${linkId}`;
    navigator.clipboard.writeText(cleanUrl);
    setCopiedLink(linkId);
    setTimeout(() => setCopiedLink(null), 2500);
  };

  // Pre-seed table with CSV example
  const loadExampleCsv = () => {
    setCsvText(
      "Bi-LED линзы LTC Matrix Light H4; 16200; 12V; 65W; Matrix Hybrid LED; Lada, Hyundai, VW Polo; Новейшие светодиодные матричные линзы повышенной детализации.\n" +
      "Bi-LED ПТФ LTC Cargo 24V; 8900; 24V; 40W; Samsung High-Power; MAN, DAF, КАМАЗ; Противотуманки высокого вольтажа для большегрузов.\n" +
      "Галогеновые лампы LTC XenonLook H7; 1100; Universal; 55W; Xenon Blue Quartz; Универсальное крепление; Лампы под штатный ксеноновый оттенок."
    );
  };

  // Access restriction cover
  if (!isAuthorized) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto text-center font-sans mt-8 shadow-sm">
        <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mx-auto border border-rose-100 mb-4">
          <Shield size={26} />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2 leading-tight">Доступ ограничен</h2>
        <p className="text-xs text-slate-600 leading-relaxed mb-6">
          Ваш текущий Telegram ID (<strong className="text-indigo-600 font-mono">{currentUserTgId}</strong>) отсутствует в списке авторизованных менеджеров LTC.
        </p>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left space-y-3">
          <p className="text-[11px] text-slate-500 leading-relaxed font-sans mb-0">
            Для мгновенного ознакомления в режиме тестирования вы можете <strong>добавить свой ID в список менеджеров</strong> в один клик:
          </p>
          <button
            onClick={() => {
              onAddAdmin({
                telegramId: currentUserTgId,
                firstName: "Тестовый Разработчик",
                username: "dev_reviewer",
                role: "superadmin"
              });
            }}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-sm transition-all"
          >
            ✓ Добавить мой ID как Superadmin
          </button>
        </div>
      </div>
    );
  }

  // Filter lists
  const filteredProducts = products.filter(p => {
    if (filterCategory === "all") return true;
    return p.category === filterCategory;
  });

  return (
    <div className="font-sans text-slate-800 max-w-6xl mx-auto py-4">
      {/* Admin header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-100 rounded-xl text-slate-800 border border-slate-200">
            <Shield size={22} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Панель управления LTC</span>
              <span className={`px-2 py-0.5 text-[9px] font-bold tracking-wider rounded-lg uppercase ${
                isSuperadmin ? "bg-rose-50 text-rose-700 border border-rose-200" : "bg-slate-100 text-slate-700 border border-slate-200"
              }`}>
                {adminProfile.role === "superadmin" ? "Суперадмин" : "Менеджер"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Операционные показатели, редактирование базы, подписчики</p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 flex-wrap">
          <button
            onClick={() => setActiveTab("catalog")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === "catalog" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Каталог товаров
          </button>
          
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "requests" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Заявки подбора
            {consultationRequests.filter(r => r.status === "pending").length > 0 && (
              <span className="bg-amber-100 text-amber-805 font-mono font-bold text-[9px] px-1.5 py-0.2 rounded-full border border-amber-200 shadow-sm">
                {consultationRequests.filter(r => r.status === "pending").length}
              </span>
            )}
          </button>

          {isSuperadmin && (
            <>
              <button
                onClick={() => setActiveTab("users")}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                  activeTab === "users" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Users size={12} />
                База подписчиков ({users.length})
              </button>
              <button
                onClick={() => setActiveTab("admins")}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === "admins" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Сотрудники ({admins.length})
              </button>
              <button
                onClick={() => setActiveTab("links")}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                  activeTab === "links" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LinkIcon size={12} />
                Генератор ссылок
              </button>
            </>
          )}

          {/* Google Drive Tab for all managers */}
          <button
            onClick={() => setActiveTab("drive")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === "drive" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Cloud size={13} />
            Google Диск бэкап
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* TAB 1: PRODUCT CATALOG MANAGEMENT */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "catalog" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Quick Filters */}
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-slate-500" />
              <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                <button
                  onClick={() => setFilterCategory("all")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    filterCategory === "all" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Все товары ({products.length})
                </button>
                <button
                  onClick={() => setFilterCategory("12V")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    filterCategory === "12V" ? "bg-white text-slate-900 shadow-sm border border-slate-200/10" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Легковые 12V
                </button>
                <button
                  onClick={() => setFilterCategory("24V")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    filterCategory === "24V" ? "bg-white text-slate-900 shadow-sm border border-slate-200/10" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Грузовые 24V
                </button>
                <button
                  onClick={() => setFilterCategory("Universal")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    filterCategory === "Universal" ? "bg-white text-slate-900 shadow-sm border border-slate-200/10" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Универсальные
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowImportBlock(!showImportBlock)}
                className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-250 text-slate-700 font-bold text-xs rounded-lg transition flex items-center gap-1.5 cursor-pointer"
              >
                <Upload size={13} />
                Массовый импорт (CSV)
              </button>
              <button
                onClick={() => openEditModal(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} />
                Добавить товар
              </button>
            </div>
          </div>

          {/* Mass CSV Import Block */}
          {showImportBlock && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 animate-fade-in relative shadow-sm">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Upload size={16} className="text-slate-700" /> Импорт списка товаров из CSV
              </div>
              <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                Скопируйте строки таблицы Excel/CSV и вставьте их в поле ниже. Разделитель полей — точка с запятой (<strong>;</strong>).
                Формат строки: <code className="font-mono bg-slate-50 px-1.5 py-0.5 rounded text-indigo-700 text-[10px] border border-slate-100">Название; Цена; Вольтаж(12V/24V/Universal); Мощность; Чип; Применимость; Описание</code>
              </p>
              
              <div className="space-y-1.5">
                <textarea
                  rows={4}
                  placeholder="Вставьте CSV здесь..."
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 font-mono text-[11px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-400"
                />
                <button
                  onClick={loadExampleCsv}
                  className="text-[10px] text-indigo-600 hover:text-indigo-805 hover:underline font-bold cursor-pointer"
                >
                  Заполнить примером для LTC Автосвет
                </button>
              </div>

              {importLogs && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono text-[10px] whitespace-pre-wrap text-slate-700 text-left">
                  {importLogs}
                </div>
              )}

              <div className="flex justify-end gap-2.5">
                <button
                  onClick={() => setShowImportBlock(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-150 text-slate-605 border border-slate-200 rounded-lg text-xs transition cursor-pointer"
                >
                  Закрыть
                </button>
                <button
                  onClick={handleCsvImport}
                  className="px-4 py-1.5 bg-slate-900 hover:bg-slate-850 text-white font-bold text-xs rounded-lg transition shadow-sm cursor-pointer"
                >
                  Запустить импорт в базу
                </button>
              </div>
            </div>
          )}

          {/* Table list */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="p-4 font-bold">Название & Категория</th>
                    <th className="p-4 font-bold">Параметры (Вт / Чипы)</th>
                    <th className="p-4 font-bold">Цена</th>
                    <th className="p-4 font-bold text-center">Статус (Тумблер)</th>
                    <th className="p-4 font-bold text-right">Управление</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-405 text-xs">
                        Нет товаров в выбранной фильтрации. Нажмите «Добавить товар» выше.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50/50 transition duration-150">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-100">
                              <img src={prod.imageUrl} alt="" className="w-full h-full object-cover" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 text-sm leading-snug">{prod.title}</div>
                              <span className={`inline-block text-[9px] font-extrabold px-1.5 py-0.2 rounded mt-1.5 ${
                                prod.category === "Universal" 
                                  ? "bg-indigo-50 text-indigo-700 border border-indigo-100" 
                                  : prod.category === "24V" 
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-100" 
                                    : "bg-sky-50 text-sky-800 border border-sky-100"
                              }`}>
                                {prod.category === "Universal" ? "Universal 🌐" : prod.category}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 leading-normal">
                          <div className="text-slate-900 font-mono font-bold">{prod.power}</div>
                          <div className="text-slate-500 text-[11px] mt-0.5">{prod.chips}</div>
                        </td>
                        <td className="p-4 font-extrabold text-slate-900 font-sans text-sm">
                          {prod.price.toLocaleString("ru-RU")} ₽
                        </td>
                        <td className="p-4 text-center">
                          {/* Animated interactive Switch Button */}
                          <div className="flex items-center justify-center">
                            <button
                              onClick={() => onUpdateProduct(prod.id, { is_active: !prod.is_active })}
                              className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                prod.is_active ? "bg-slate-900" : "bg-slate-205"
                              }`}
                            >
                              <span
                                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                                  prod.is_active ? "translate-x-5" : "translate-x-0"
                                }`}
                              />
                            </button>
                            <span className="text-[10px] ml-2 font-mono font-bold text-slate-550">
                              {prod.is_active ? "АКТИВЕН" : "СКРЫТ"}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openEditModal(prod)}
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg hover:text-slate-950 transition cursor-pointer"
                              title="Редактировать"
                            >
                              <Edit size={13} />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`Вы действительно хотите безвозвратно удалить товар: "${prod.title}"?`)) {
                                  onDeleteProduct(prod.id);
                                }
                              }}
                              className="p-1.5 bg-rose-50 hover:bg-rose-105 text-rose-600 rounded-lg transition cursor-pointer"
                              title="Удалить"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 2: REQUESTS VIEW */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "requests" && (
        <div className="space-y-4 animate-fade-in text-left">
          <div className="text-sm font-bold text-slate-900 mb-2 uppercase tracking-wide flex items-center gap-1.5 font-sans">
            <Bot size={16} className="text-slate-700" /> Заявки на подбор по товарам ({consultationRequests.length})
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm text-left">
            <div className="overflow-x-auto font-sans">
              <table className="w-full text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="p-4 font-bold">Клиент (User)</th>
                    <th className="p-4 font-bold">Выбранный товар</th>
                    <th className="p-4 font-bold">Категория при подборе</th>
                    <th className="p-4 font-bold">Дата создания</th>
                    <th className="p-4 font-bold text-right">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {consultationRequests.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-405">
                        Обращения от клиентов ещё отсутствуют.
                      </td>
                    </tr>
                  ) : (
                    consultationRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/50 transition">
                        <td className="p-4">
                          <div className="font-bold text-slate-900">{req.firstName}</div>
                          {req.username ? (
                            <a
                              href={`https://t.me/${req.username}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-indigo-605 hover:text-indigo-805 hover:underline flex items-center gap-1 mt-1 font-mono text-[11px]"
                            >
                              @{req.username} <ArrowUpRight size={11} className="inline" />
                            </a>
                          ) : (
                            <div className="text-slate-400 font-mono text-[10px] mt-1">ID: {req.telegramId}</div>
                          )}
                        </td>
                        <td className="p-4 font-bold leading-normal">
                          <div className="text-slate-800">{req.productTitle}</div>
                          <div className="text-slate-950 font-mono text-[11px] mt-1">
                            {req.productPrice.toLocaleString("ru-RU")} ₽
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${
                            req.categoryContext === "24V" 
                              ? "bg-emerald-50 text-emerald-805 border-emerald-100" 
                              : "bg-sky-50 text-sky-850 border border-sky-100"
                          }`}>
                            {req.categoryContext === "24V" ? "🚚 Грузовые 24V" : "🚗 Легковые 12V"}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500 font-mono">
                          {new Date(req.requestedAt).toLocaleString("ru-RU")}
                        </td>
                        <td className="p-4 text-right">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                            req.status === "completed" 
                              ? "bg-emerald-50 text-emerald-805 border-emerald-100" 
                              : "bg-amber-50 text-amber-805 border border-amber-105"
                          }`}>
                            {req.status === "completed" ? "Связались" : "В ожидании"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 3: USERS LIST (SUPERADMIN ONLY) */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "users" && isSuperadmin && (
        <div className="space-y-4 animate-fade-in text-left">
          <div className="text-sm font-bold text-slate-900 mb-2 uppercase tracking-wide">
            База пользователей Mini App ({users.length})
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm text-left">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="p-4 font-bold">Имя в Telegram</th>
                    <th className="p-4 font-bold">Никнейм (@)</th>
                    <th className="p-4 font-bold">Telegram ID</th>
                    <th className="p-4 font-bold">Первый коннект</th>
                    <th className="p-4 font-bold text-right">Последний визит</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((usr) => (
                    <tr key={usr.telegramId} className="hover:bg-slate-50/50 transition">
                      <td className="p-4 font-bold text-slate-900">{usr.firstName}</td>
                      <td className="p-4">
                        {usr.username ? (
                          <a
                            href={`https://t.me/${usr.username}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-650 hover:text-indigo-805 hover:underline inline-flex items-center gap-1 font-mono font-bold"
                          >
                            @{usr.username} <ArrowUpRight size={11} className="inline" />
                          </a>
                        ) : (
                          <span className="text-slate-400 italic font-medium">не указан</span>
                        )}
                      </td>
                      <td className="p-4 font-mono text-slate-705 font-bold">{usr.telegramId}</td>
                      <td className="p-4 text-slate-500 font-mono">
                        {new Date(usr.firstActiveAt).toLocaleString("ru-RU")}
                      </td>
                      <td className="p-4 text-right text-slate-500 font-mono">
                        {new Date(usr.lastActiveAt).toLocaleString("ru-RU")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 4: ADMINS & MANAGERS CONTROL */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "admins" && isSuperadmin && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in font-sans">
          {/* New employee form */}
          <div className="md:col-span-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm h-fit text-left">
            <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-1.5 uppercase tracking-wide">
              <UserPlus size={16} className="text-slate-705" /> Добавить сотрудника
            </h3>
            <form onSubmit={handleAddAdmin} className="space-y-4">
              <div>
                <label className="block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Telegram ID сотрудника *</label>
                <input
                  type="number"
                  required
                  placeholder="873219022"
                  value={newAdminId}
                  onChange={(e) => setNewAdminId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Имя в системе</label>
                <input
                  type="text"
                  placeholder="Василий Светотехник"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Имя пользователя (@username)</label>
                <input
                  type="text"
                  placeholder="vasya_lights"
                  value={newAdminUsername}
                  onChange={(e) => setNewAdminUsername(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Роль / Права</label>
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="manager">Менеджер (База товаров)</option>
                  <option value="superadmin">Суперадмин (Менеджеры + Листы)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition shadow-sm cursor-pointer"
              >
                Сохранить сотрудника
              </button>
            </form>
          </div>

          {/* List admins */}
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm text-left">
            <h3 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wide">
              Список административного персонала ({admins.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-slate-700">
                <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="p-3 text-left font-bold">Сотрудник</th>
                    <th className="p-3 text-left font-bold">Роль</th>
                    <th className="p-3 text-left font-bold">Telegram ID</th>
                    <th className="p-3 text-right font-bold">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {admins.map((adm) => (
                    <tr key={adm.telegramId} className="hover:bg-slate-50/50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{adm.firstName || "Неизвестный"}</div>
                        {adm.username && (
                          <span className="text-slate-400 text-[10px] font-mono font-medium">@{adm.username}</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                          adm.role === "superadmin" 
                            ? "bg-rose-50 text-rose-850 border border-rose-100" 
                            : "bg-indigo-50 text-indigo-850 border border-indigo-100"
                        }`}>
                          {adm.role === "superadmin" ? "Суперадмин" : "Менеджер"}
                        </span>
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-705">{adm.telegramId}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteAdmin(adm.telegramId)}
                          disabled={adm.telegramId === "12345678" && admins.filter(a => a.role === "superadmin").length === 1}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold border border-rose-200 rounded-lg transition disabled:opacity-40 text-[11px] cursor-pointer"
                        >
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 5: TRACKING LINKS GENERATOR (SUPERADMIN ONLY) */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "links" && isSuperadmin && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in font-sans">
          {/* New link form */}
          <div className="md:col-span-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm h-fit text-left">
            <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-1.5 uppercase tracking-wide">
              <LinkIcon size={16} className="text-slate-705" /> Создать маркер
            </h3>
            <form onSubmit={handleAddLink} className="space-y-4">
              <div>
                <label className="block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Код метки (Slug) *</label>
                <input
                  type="text"
                  required
                  placeholder="cargo_forum_id"
                  value={newLinkId}
                  onChange={(e) => setNewLinkId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-450 mt-1.5 block leading-normal">
                  Только маленькие буквы латиницы и цифры (появится в параметре start)
                </span>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Понятное описание ярлыка</label>
                <input
                  type="text"
                  placeholder="Пост у блогера Дальнобойщика"
                  value={newLinkLabel}
                  onChange={(e) => setNewLinkLabel(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Целевой пресет каталога</label>
                <select
                  value={newLinkCat}
                  onChange={(e) => setNewLinkCat(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">Полный каталог (Все товары)</option>
                  <option value="12V">Легковые 12V (Сразу)</option>
                  <option value="24V">Грузовые 24V (Сразу)</option>
                  <option value="Universal">Только универсальные</option>
                </select>
                <span className="text-[10px] text-slate-450 mt-1.5 block leading-normal">
                  У пользователя автоматически открывается выбранный раздел при входе!
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition shadow-sm cursor-pointer"
              >
                ✓ Сгенерировать Ссылку
              </button>
            </form>
          </div>

          {/* Links grid list */}
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm text-left">
            <h3 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wide flex justify-between items-center family-sans">
              <span>Список трекинговых ссылок ({trackingLinks.length})</span>
              <span className="text-[10px] text-slate-400 lowercase normal-case">Кликните «Копировать» для рассылки</span>
            </h3>
            <div className="space-y-3">
              {trackingLinks.map((link) => {
                const targetUrl = `${window.location.protocol}//${window.location.host}?start=${link.id}`;
                return (
                  <div key={link.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <strong className="text-slate-900 text-xs font-bold font-sans">{link.label}</strong>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                          link.category === "24V" ? "bg-emerald-50 text-emerald-800 border-emerald-100" : link.category === "12V" ? "bg-sky-50 text-sky-850 border-sky-100" : "bg-slate-100 text-slate-650 border border-slate-200"
                        }`}>
                          Пресет: {link.category}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-sm font-mono">
                        {targetUrl}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                      {/* Metric clicks scale */}
                      <div className="text-left py-1 pr-1 border-r border-slate-200 sm:pr-4">
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Клики</div>
                        <div className="text-base font-extrabold text-indigo-650 font-mono tracking-tight">{link.clicks}</div>
                      </div>

                      <button
                        onClick={() => copyToClipboard(link.id)}
                        className={`text-[11px] font-bold px-3 py-1.5 rounded-lg transition border flex items-center gap-1.5 cursor-pointer ${
                          copiedLink === link.id
                            ? "bg-emerald-50 text-emerald-805 border-emerald-200"
                            : "bg-white text-slate-705 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {copiedLink === link.id ? (
                          <>
                            <Check size={11} />
                            Скопировано!
                          </>
                        ) : (
                          <>
                            <Clipboard size={11} />
                            Копировать
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* TAB 6: GOOGLE DRIVE BACKUPS & SYNC */}
      {/* ----------------------------------------------------------------- */}
      {activeTab === "drive" && (
        <div className="space-y-6 animate-fade-in text-left font-sans">
          {/* Header Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl text-indigo-600 border border-indigo-100">
                  <Cloud size={24} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Интеграция с Google Drive</h3>
                  <p className="text-xs text-slate-500 mt-1">Организуйте резервное копирование и синхронизацию каталога товаров в реальном времени</p>
                </div>
              </div>

              {/* Status Pill & Auth trigger */}
              {googleUser ? (
                <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-xl border border-slate-200">
                  <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold font-sans">
                    {googleUser.photoURL ? (
                      <img src={googleUser.photoURL} alt="" className="w-full h-full rounded-full" referrerPolicy="no-referrer" />
                    ) : (
                      (googleUser.displayName || googleUser.email || "G").charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-slate-900 leading-tight">{googleUser.displayName || "Google Аккаунт"}</div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">{googleUser.email}</div>
                  </div>
                  <button
                    onClick={handleGoogleLogout}
                    className="p-1.5 hover:bg-rose-50 text-slate-500 hover:text-rose-600 rounded-lg transition duration-200 cursor-pointer"
                    title="Выйти из Google"
                  >
                    <Power size={14} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-medium">Облако не подключено:</span>
                  <button
                    onClick={handleGoogleLogin}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-bold rounded-lg transition shadow-sm cursor-pointer"
                  >
                    <Cloud size={14} className="text-slate-600" />
                    Подключить аккаунт
                  </button>
                </div>
              )}
            </div>
          </div>

          {!googleUser ? (
            /* Unauthenticated state guidance card */
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 max-w-2xl mx-auto text-center space-y-5">
              <div className="w-16 h-16 bg-indigo-50 border border-indigo-100 rounded-full flex items-center justify-center text-indigo-600 mx-auto">
                <Cloud size={32} className="animate-bounce" />
              </div>
              <div className="space-y-2">
                <h4 className="text-lg font-bold text-slate-900">Синхронизируйте каталог LTC на Google Диск</h4>
                <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                  Авторизуйтесь через Google для автоматического создания папки <strong className="text-indigo-600 font-mono">LTC_Autosvet_Backups</strong> во внутреннем хранилище Диска. Вы сможете сохранять полную копию каталога и восстанавливать её в случае сброса.
                </p>
              </div>

              {/* High precision authentic-looking Google sign-in button according to guidelines */}
              <div className="flex justify-center">
                <button 
                  onClick={handleGoogleLogin} 
                  className="flex items-center gap-3 px-5 py-2.5 bg-white border border-slate-250 hover:bg-slate-50 hover:border-slate-400 text-slate-700 text-xs font-bold rounded-xl shadow-xs transition duration-150 cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                  <span>Войти с Google и предоставить доступ</span>
                </button>
              </div>
            </div>
          ) : (
            /* Connected state main content panel */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Backups file explorer (2 cols) */}
              <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-left font-sans">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Database size={15} /> Облачные резервные копии ({driveBackups.length})
                  </h4>
                  <button
                    onClick={() => loadDriveFiles(driveToken)}
                    disabled={driveLoading}
                    className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-605 hover:text-slate-800 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                  >
                    <RefreshCw size={11} className={driveLoading ? "animate-spin" : ""} /> Обновить
                  </button>
                </div>

                {driveLoading && driveStatusMsg && (
                  <div className="p-3 bg-indigo-50 border border-indigo-150 rounded-xl text-indigo-805 text-xs font-medium flex items-center gap-2">
                    <RefreshCw size={14} className="animate-spin text-indigo-600" />
                    {driveStatusMsg}
                  </div>
                )}

                <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                  {driveBackups.length === 0 ? (
                    <div className="p-12 text-center text-slate-405 border rounded-2xl border-dashed leading-loose text-xs">
                      Ни одного файла резервной копии не найдено на Диске. <br />
                      Нажмите кнопку «Резервная копия товаров (JSON)» справа для записи.
                    </div>
                  ) : (
                    driveBackups.map((file) => {
                      const sizeKb = file.size ? (Number(file.size) / 1024).toFixed(1) : "Unknown";
                      return (
                        <div key={file.id} className="p-4 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl transition flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-left">
                          <div className="space-y-1">
                            <div className="font-bold text-slate-900 text-xs sm:text-sm font-mono truncate max-w-xs sm:max-w-md">{file.name}</div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-550">
                              <span>Размер: <strong className="font-semibold text-indigo-650 font-mono">{sizeKb} KB</strong></span>
                              <span>Дата создания: <strong className="font-medium text-slate-700">{new Date(file.createdTime).toLocaleString("ru-RU")}</strong></span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                            <button
                              onClick={() => handleRestoreFromDrive(file.id, file.name)}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-250 rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                              title="Восстановить товары из этого бэкапа"
                            >
                              <Download size={11} /> Восстановить товары
                            </button>
                            <button
                              onClick={() => handleDeleteDriveFile(file.id, file.name)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg transition cursor-pointer font-bold shrink-0"
                              title="Удалить файл из облака"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Actions panel & cloud log console */}
              <div className="space-y-6 select-none font-sans">
                
                {/* Export triggers */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-left">
                  <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Панель управления копированием</h4>
                  
                  <div className="space-y-2.5">
                    <button
                      onClick={handleBackupToDrive}
                      disabled={driveLoading}
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Database size={13} />
                      Резервная копия товаров (JSON)
                    </button>
                    <button
                      onClick={handleRequestBackupToDrive}
                      disabled={driveLoading}
                      className="w-full py-2.5 bg-white hover:bg-slate-50 border border-slate-250 text-slate-755 font-bold text-xs rounded-xl transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download size={13} />
                      Экспорт заявок на подбор
                    </button>
                  </div>
                  
                  <div className="text-[10px] text-slate-550 leading-relaxed border-t border-slate-100 pt-3">
                    Все бэкапы сохраняются в директорию <strong className="font-mono text-indigo-600 text-[10px]">LTC_Autosvet_Backups</strong> вашего Google Диска.
                  </div>
                </div>

                {/* Cloud Logging Console (Charcoal sleek terminal) */}
                <div className="bg-slate-900 text-slate-200 border border-slate-950 rounded-2xl p-4 shadow-sm text-left font-mono">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Лог Диска</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  </div>
                  <div className="h-44 bg-slate-950 rounded-xl p-2.5 text-[10px] leading-relaxed overflow-y-auto space-y-1.5 text-emerald-400 scrollbar-thin">
                    {driveLogs.length === 0 ? (
                      <div className="text-slate-500 italic">Ожидание команд...</div>
                    ) : (
                      driveLogs.map((logStr, lIdx) => (
                        <div key={lIdx} className="border-b border-white/5 pb-1 max-w-full truncate">{logStr}</div>
                      ))
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}
        </div>
      )}

      {/* Edit modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto text-left font-sans">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              {isNewProduct ? "Создание товара" : `Редактирование: ${editingProduct?.title}`}
            </h3>

            <form onSubmit={handleSaveProduct} className="space-y-3 font-sans text-xs">
              <div>
                <label className="block text-slate-500 font-bold uppercase tracking-wider mb-1 text-[11px]">Название товара *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-bold uppercase tracking-wider mb-1 text-[11px]">Цена (RUB) *</label>
                  <input
                    type="number"
                    required
                    value={formData.price || ""}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-bold uppercase tracking-wider mb-1 text-[11px]">Бортвольтаж *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                  >
                    <option value="12V">Легковые (12V)</option>
                    <option value="24V">Грузовые (24V)</option>
                    <option value="Universal">Универсальные (12-24V)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-bold uppercase tracking-wider mb-1 text-[11px]">Мощность</label>
                  <input
                    type="text"
                    placeholder="55W / 65W"
                    value={formData.power}
                    onChange={(e) => setFormData({ ...formData, power: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-bold uppercase tracking-wider mb-1 text-[11px]">Используемые чипы</label>
                  <input
                    type="text"
                    placeholder="Genesis Custom LED"
                    value={formData.chips}
                    onChange={(e) => setFormData({ ...formData, chips: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-bold uppercase tracking-wider mb-1 text-[11px]">Совместимость авто (Примеры)</label>
                <input
                  type="text"
                  placeholder="Ford Focus, Kia Rio, Toyota RAV4"
                  value={formData.compatibility}
                  onChange={(e) => setFormData({ ...formData, compatibility: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-bold uppercase tracking-wider mb-1 text-[11px]">Фото URL (Ссылка на изображение)</label>
                <input
                  type="text"
                  value={formData.imageUrl}
                  placeholder="https://images.unsplash.com/..."
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono text-[10px]"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-bold uppercase tracking-wider mb-1 text-[11px]">Описание характеристик товара</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="chk-active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 bg-slate-50 border-slate-200 focus:ring-indigo-500"
                />
                <label htmlFor="chk-active" className="text-slate-700 font-bold text-xs select-none cursor-pointer">
                  Активен в каталоге (Показывать пользователям)
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-205 text-slate-705 rounded-lg font-bold transition duration-150 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg shadow-sm transition duration-150 cursor-pointer"
                >
                  ✓ Сохранить Товар
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
