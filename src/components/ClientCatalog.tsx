import React, { useState, useEffect } from "react";
import { Product, User, TrackingLink, ConsultationRequest } from "../types";
import { Car, Truck, RotateCcw, AlertTriangle, ExternalLink, Moon, Sparkles, HelpCircle, ArrowRight, Zap, CheckCircle2 } from "lucide-react";

interface ClientCatalogProps {
  products: Product[];
  currentUser: User | null;
  activeCategory: "12V" | "24V" | null;
  setActiveCategory: (cat: "12V" | "24V" | null) => void;
  onConsult: (prodId: string, category: "12V" | "24V") => Promise<{ success: boolean; sentToTelegram: boolean; request: ConsultationRequest }>;
  onResetApp: () => void;
  trackingToken: string | null;
  isTgMode: boolean;
}

export default function ClientCatalog({
  products,
  currentUser,
  activeCategory,
  setActiveCategory,
  onConsult,
  onResetApp,
  trackingToken,
  isTgMode
}: ClientCatalogProps) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [loadingConsult, setLoadingConsult] = useState<string | null>(null);
  const [consultSuccess, setConsultSuccess] = useState<ConsultationRequest | null>(null);
  const [closedAppSimulated, setClosedAppSimulated] = useState(false);

  // Filter products based on is_active and the activeCategory category
  const activeProducts = products.filter(p => {
    if (!p.is_active) return false;
    if (!activeCategory) return true;
    
    // Universal items show in both categories
    if (p.category === "Universal") return true;
    return p.category === activeCategory;
  });

  const handleConsult = async (prod: Product) => {
    if (!currentUser) return;
    
    // Must capture current category context (if null, fallback to product's category, or 12V if Universal)
    const context: "12V" | "24V" = activeCategory || (prod.category === "24V" ? "24V" : "12V");
    
    setLoadingConsult(prod.id);
    try {
      const res = await onConsult(prod.id, context);
      if (res.success) {
        setConsultSuccess(res.request);
        setSelectedProduct(null);
        
        // If real TG Mini App, try to close
        if (typeof window !== "undefined" && (window as any).Telegram?.WebApp) {
          setTimeout(() => {
            (window as any).Telegram.WebApp.close();
          }, 3500);
        } else if (isTgMode) {
          // Simulate self closing
          setClosedAppSimulated(true);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingConsult(null);
    }
  };

  return (
    <div className="font-sans text-slate-100 max-w-4xl mx-auto py-4">
      {/* Closed App Overlay */}
      {closedAppSimulated && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
          <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mb-4 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 size={36} />
          </div>
          <h2 className="text-xl font-bold text-slate-100 mb-2">Заявка успешно отправлена!</h2>
          <p className="text-sm text-slate-400 max-w-md mb-6 leading-relaxed">
            Симулировано событие <code className="font-mono bg-slate-900 px-1.5 py-0.5 rounded text-sky-400">Telegram.WebApp.close()</code>.
            Приложение закрылось бы в чате Telegram у пользователя, а менеджер LTC уже получил структурированную заявку.
          </p>
          <button
            onClick={() => {
              setClosedAppSimulated(false);
              setConsultSuccess(null);
            }}
            className="px-5 py-2 bg-sky-500 hover:bg-sky-450 font-semibold text-xs rounded-lg shadow-lg"
          >
            Вернуться для теста
          </button>
        </div>
      )}

      {/* Start screen (if category not chosen) */}
      {!activeCategory && (
        <div className="text-center py-8">
          {/* Welcome Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-xl text-left relative overflow-hidden mb-8">
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-sky-500/5 rounded-full blur-2xl"></div>
            <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-amber-500/5 rounded-full blur-2xl"></div>
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
              <div>
                <span className="text-[10px] font-bold tracking-widest text-sky-400 uppercase bg-sky-950 border border-sky-800/50 px-2.5 py-1 rounded-full">
                  LTC АВТОСВЕТ
                </span>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white mt-3 font-display">
                  Профессиональный подбор головного света
                </h1>
                <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
                  Курируем подбор Bi-LED линз, ламп и светодиодных противотуманных фар. Настройте правильную границу дорожной видимости с напряжением 12V или 24V.
                </p>
              </div>
              
              <div className="flex flex-col gap-2 min-w-[200px]">
                <button
                  onClick={() => setShowConfirmReset(true)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-850 text-slate-300 rounded-lg text-xs font-semibold border border-slate-800 transition flex items-center justify-center gap-1.5 shadow"
                >
                  <RotateCcw size={13} />
                  Сброс приложения
                </button>
              </div>
            </div>

            {/* Seamless User Greeting */}
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-850 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-sky-500/10 rounded-full text-sky-400">
                  <Sparkles size={16} />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400">Цифровой профиль клиента:</div>
                  <div className="text-sm font-bold text-slate-200">
                    {currentUser ? currentUser.firstName : "Гость"} {currentUser?.username ? `@${currentUser.username}` : ""}
                  </div>
                </div>
              </div>
              <div className="text-right text-[11px] text-slate-500">
                {currentUser ? (
                  <span className="text-emerald-400 font-semibold">✓ Бесшовная TG-регистрация</span>
                ) : (
                  <span className="text-amber-400 font-semibold">🌐 Браузерный режим</span>
                )}
              </div>
            </div>

            {/* Tracking Link Info */}
            {trackingToken && (
              <div className="mt-4 p-3 bg-indigo-500/5 border border-indigo-500/15 rounded-lg text-[11px] text-indigo-300 flex items-center gap-2">
                <span className="animate-pulse w-2 h-2 rounded-full bg-indigo-400"></span>
                Вход осуществлен по трекинговому коду: <strong className="font-mono bg-slate-950 px-1.5 py-0.5 rounded text-indigo-200">{trackingToken}</strong>
              </div>
            )}
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-left">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-sky-500/30 transition shadow duration-300">
              <div className="p-3 bg-sky-500/10 rounded-lg text-sky-400 w-12 h-12 flex items-center justify-center mb-4">
                <Car size={24} />
              </div>
              <h3 className="text-base font-bold text-slate-200 mb-1">Легковые автомобили</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Новейшее световое оборудование Bi-LED с бортовым напряжением 12V. Bi-LED линзы высокой плотности, компактные цоколи, ПТФ для сложных климатических условий.
              </p>
              <button
                onClick={() => setActiveCategory("12V")}
                className="w-full py-2 bg-sky-500 hover:bg-sky-450 font-bold text-xs rounded text-white flex items-center justify-center gap-1.5 shadow-lg shadow-sky-500/5 transition"
              >
                Выбрать Легковые 12V 
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-emerald-500/30 transition shadow duration-300">
              <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-400 w-12 h-12 flex items-center justify-center mb-4">
                <Truck size={24} />
              </div>
              <h3 className="text-base font-bold text-slate-200 mb-1">Грузовой транспорт</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Тяжелый неубиваемый свет. Оборудование полностью адаптировано к повышенному вольтажу 24V. Усиленные радиаторы охлаждения для дальнобойных трасс.
              </p>
              <button
                onClick={() => setActiveCategory("24V")}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-555 font-bold text-xs rounded text-white flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/5 transition"
              >
                Выбрать Грузовые 24V
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main catalog view (when activeCategory is specified) */}
      {activeCategory && (
        <div>
          {/* Header Controls */}
          <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveCategory(null)}
                className="text-xs bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-lg font-semibold transition"
              >
                ← На главную
              </button>
              <h2 className="text-lg font-bold text-white flex items-center gap-1.5">
                {activeCategory === "12V" ? (
                  <>
                    <Car size={18} className="text-sky-400" /> Легковые (12V)
                  </>
                ) : (
                  <>
                    <Truck size={18} className="text-emerald-400" /> Грузовые (24V)
                  </>
                )}
              </h2>
            </div>

            {/* Switch tabs quickly */}
            <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-850">
              <button
                onClick={() => setActiveCategory("12V")}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                  activeCategory === "12V" ? "bg-sky-500 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                12V
              </button>
              <button
                onClick={() => setActiveCategory("24V")}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                  activeCategory === "24V" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                24V
              </button>
            </div>
          </div>

          {/* Success Notification Alert */}
          {consultSuccess && (
            <div className="mb-6 p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-300 text-xs">
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <CheckCircle2 size={15} /> Заявка отправлена менеджеру!
              </div>
              <div>
                Вы проявили интерес к модели <strong>{consultSuccess.productTitle}</strong>. Наш светотехник уже уведомлен и
                свяжется с вами по контактам вашего профиля {currentUser?.username ? `@${currentUser.username}` : `[ID: ${currentUser?.telegramId}]`}.
              </div>
              <button
                onClick={() => setConsultSuccess(null)}
                className="mt-3 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/10 px-2.5 py-1 rounded font-medium transition"
              >
                ОК, продолжить осмотр
              </button>
            </div>
          )}

          {/* Product grid */}
          {activeProducts.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
              <AlertTriangle className="mx-auto text-slate-500 mb-2" size={32} />
              <p className="text-sm text-slate-400">В данной категории пока нет активных товаров или все распроданы.</p>
              <p className="text-xs text-slate-500 mt-1">Вернитесь позже или переключите категорию.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activeProducts.map((prod) => {
                const isUniversal = prod.category === "Universal";
                return (
                  <div
                    key={prod.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 transition duration-300 flex flex-col group h-full shadow-lg"
                  >
                    {/* Img Container */}
                    <div className="h-44 relative bg-slate-950 overflow-hidden">
                      <img
                        src={prod.imageUrl}
                        alt={prod.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      {/* Floating Badges */}
                      <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
                        {isUniversal ? (
                          <span className="bg-gradient-to-r from-blue-600 to-sky-500 text-white text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-full shadow-lg animate-pulse flex items-center gap-1">
                            <Sparkles size={11} /> Universal 🌐
                          </span>
                        ) : prod.category === "24V" ? (
                          <span className="bg-gradient-to-r from-emerald-600 to-green-500 text-white text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-full shadow-lg">
                            24V 🚚
                          </span>
                        ) : (
                          <span className="bg-gradient-to-r from-sky-600 to-indigo-500 text-white text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-full shadow-lg">
                            12V 🚗
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Content Detail */}
                    <div className="p-4 flex-grow flex flex-col justify-between">
                      <div>
                        <h4 className="text-base font-bold text-white mb-1.5 leading-snug group-hover:text-amber-400 transition">
                          {prod.title}
                        </h4>
                        
                        {/* Price */}
                        <div className="text-amber-400 font-bold text-sm mb-3">
                          {prod.price.toLocaleString("ru-RU")} руб.
                        </div>

                        {/* Specifications brief */}
                        <div className="space-y-1.5 text-xs text-slate-300 bg-slate-950/50 p-2.5 rounded border border-slate-850 mb-3">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Мощность:</span>
                            <span className="font-mono text-slate-300 font-medium">{prod.power}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">LED Чип:</span>
                            <span className="text-slate-300">{prod.chips}</span>
                          </div>
                          <div className="text-slate-500 mt-1">
                            Применимость: <span className="text-slate-300 italic block mt-0.5">{prod.compatibility}</span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed mb-4">
                          {prod.description}
                        </p>
                      </div>

                      <div className="space-y-2 mt-auto">
                        <button
                          onClick={() => setSelectedProduct(prod)}
                          className="w-full py-1.5 bg-slate-800 hover:bg-slate-750 text-xs font-semibold rounded text-slate-200 transition"
                        >
                          Подробные характеристики →
                        </button>
                        
                        {currentUser ? (
                          <button
                            disabled={loadingConsult === prod.id}
                            onClick={() => handleConsult(prod)}
                            className={`w-full py-2 ${
                              activeCategory === "24V" 
                                ? "bg-emerald-600 hover:bg-emerald-555" 
                                : "bg-sky-500 hover:bg-sky-450"
                            } text-white text-xs font-bold rounded flex items-center justify-center gap-1.5 shadow-md shadow-slate-950/20 transition`}
                          >
                            {loadingConsult === prod.id ? (
                              <>
                                <span className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full"></span>
                                Оформление...
                              </>
                            ) : (
                              <>
                                <Zap size={13} />
                                Получить консультацию / Наличие
                              </>
                            )}
                          </button>
                        ) : (
                          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 text-center rounded">
                            ⚠️ Для получения консультации перейдите в каталог через Telegram
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Confirmation Reset Modal */}
      {showConfirmReset && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-sm w-full font-sans text-left shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
              <AlertTriangle className="text-amber-500" size={16} /> Подтвердите сброс приложения
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Это полностью очистит вашу локальную память (localStorage) на телефоне, вернет базу товаров на сервере к исходному состоянию и перезапустит систему с чистого листа.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setShowConfirmReset(false)}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded text-xs font-medium transition"
              >
                Отмена
              </button>
              <button
                onClick={() => {
                  onResetApp();
                  setShowConfirmReset(false);
                }}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-xs font-bold transition shadow"
              >
                Да, сбросить все
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-850 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="h-48 bg-slate-950 overflow-hidden relative">
              <img
                src={selectedProduct.imageUrl}
                alt={selectedProduct.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 w-7 h-7 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center text-slate-300 hover:text-white transition font-sans text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-grow text-left space-y-4 font-sans">
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight leading-snug">
                  {selectedProduct.title}
                </h3>
                <div className="text-amber-400 font-bold text-base mt-1">
                  {selectedProduct.price.toLocaleString("ru-RU")} руб.
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Описание</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedProduct.description}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Технические характеристики</h4>
                <div className="bg-slate-950/80 border border-slate-850 rounded-lg overflow-hidden text-xs">
                  <div className="flex border-b border-slate-850 p-2 px-3">
                    <span className="w-1/3 text-slate-500">Вольтаж</span>
                    <span className="w-2/3 text-slate-300 font-medium">
                      {selectedProduct.category === "Universal" ? "Универсальный (12V - 24V)" : selectedProduct.category}
                    </span>
                  </div>
                  <div className="flex border-b border-slate-850 p-2 px-3">
                    <span className="w-1/3 text-slate-500">Мощность</span>
                    <span className="w-2/3 text-slate-300 font-mono">{selectedProduct.power}</span>
                  </div>
                  <div className="flex border-b border-slate-850 p-2 px-3">
                    <span className="w-1/3 text-slate-500">Световой чип</span>
                    <span className="w-2/3 text-slate-300">{selectedProduct.chips}</span>
                  </div>
                  <div className="flex p-2 px-3">
                    <span className="w-1/3 text-slate-500">Применимость</span>
                    <span className="w-2/3 text-slate-300 italic">{selectedProduct.compatibility}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="w-1/3 py-2 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded text-xs font-semibold transition"
                >
                  Закрыть
                </button>
                {currentUser ? (
                  <button
                    disabled={loadingConsult === selectedProduct.id}
                    onClick={() => handleConsult(selectedProduct)}
                    className="w-2/3 py-2 bg-sky-500 hover:bg-sky-450 text-white text-xs font-bold rounded flex items-center justify-center gap-1.5 shadow"
                  >
                    <Zap size={13} />
                    Получить консультацию
                  </button>
                ) : (
                  <div className="w-2/3 p-2.5 bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-300 text-center rounded">
                    Войдите через Telegram
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
