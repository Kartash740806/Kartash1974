import React, { useState } from "react";
import { MessageSquare, Settings, CheckCircle2, ShieldAlert, Cpu, Bot, Send, UserCheck, RefreshCw } from "lucide-react";
import { BotSettings, ConsultationRequest } from "../types";

interface BotSimulatorProps {
  simulatedTgId: string;
  setSimulatedTgId: (val: string) => void;
  simulatedName: string;
  setSimulatedName: (val: string) => void;
  simulatedUsername: string;
  setSimulatedUsername: (val: string) => void;
  isTgMode: boolean;
  setIsTgMode: (val: boolean) => void;
  botSettings: BotSettings;
  onUpdateBotSettings: (settings: BotSettings) => void;
  lastConsultation: ConsultationRequest | null;
  logs: string[];
  onClearLogs: () => void;
  onSimulateRegister: () => void;
}

export default function BotSimulator({
  simulatedTgId,
  setSimulatedTgId,
  simulatedName,
  setSimulatedName,
  simulatedUsername,
  setSimulatedUsername,
  isTgMode,
  setIsTgMode,
  botSettings,
  onUpdateBotSettings,
  lastConsultation,
  logs,
  onClearLogs,
  onSimulateRegister
}: BotSimulatorProps) {
  const [activeTab, setActiveTab] = useState<"env" | "log" | "config">("env");
  const [isSaved, setIsSaved] = useState(false);
  const [token, setToken] = useState(botSettings.botToken || "");
  const [chatId, setChatId] = useState(botSettings.managerChatId || "");
  const [botUser, setBotUser] = useState(botSettings.botUsername || "ltc_autosvet_bot");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateBotSettings({
      botToken: token.trim(),
      managerChatId: chatId.trim(),
      botUsername: botUser.trim()
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm mb-8 font-sans transition-all duration-300">
      {/* Header */}
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-slate-900 rounded-lg text-amber-400">
            <Cpu size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Симулятор Среды & Настройка Telegram-Бота</h3>
            <p className="text-xs text-slate-500">Панель тестирования Mini App без выгрузки из браузера</p>
          </div>
        </div>
        <div className="flex bg-slate-200/60 p-1 rounded-xl border border-slate-200/80">
          <button
            onClick={() => setActiveTab("env")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === "env" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Окружение TG
          </button>
          <button
            onClick={() => setActiveTab("log")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === "log" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Лог заявки ({logs.length})
          </button>
          <button
            onClick={() => setActiveTab("config")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === "config" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Settings size={13} />
            Ключи Бота
          </button>
        </div>
      </div>

      {/* Mode Status Block */}
      <div className="bg-slate-50/50 p-3 px-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-500 font-medium">Режим:</span>
          <button
            onClick={() => {
              setIsTgMode(!isTgMode);
            }}
            className={`px-3 py-1 font-bold rounded-full transition-all ${
              isTgMode 
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm" 
                : "bg-amber-50 text-amber-700 border border-amber-200 shadow-sm"
            }`}
          >
            {isTgMode ? "📱 Telegram Mini App (Авторизован)" : "🌐 Обычный Браузер (Гость)"}
          </button>
        </div>
        {isTgMode && (
          <div className="flex items-center gap-2 text-slate-600">
            <span className="bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-indigo-600 font-mono text-[11px]">ID: {simulatedTgId}</span>
            <span className="bg-slate-100 border border-slate-200 px-2 py-0.5 rounded font-mono text-[11px]">@{simulatedUsername}</span>
          </div>
        )}
      </div>

      <div className="p-4">
        {/* TAB 1: ENVIRONMENT SETUP */}
        {activeTab === "env" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">Отображаемое имя вошедшего</label>
                <input
                  type="text"
                  value={simulatedName}
                  onChange={(e) => {
                    setSimulatedName(e.target.value);
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">Никнейм в Telegram (@)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-slate-400 text-xs">@</span>
                  <input
                    type="text"
                    value={simulatedUsername}
                    onChange={(e) => {
                      setSimulatedUsername(e.target.value.replace("@", ""));
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-7 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">Индивидуальный Telegram ID</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={simulatedTgId}
                    onChange={(e) => {
                      setSimulatedTgId(e.target.value);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 font-mono focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-400"
                  />
                  <button
                    onClick={() => {
                      const newId = Math.floor(10000000 + Math.random() * 90000000).toString();
                      setSimulatedTgId(newId);
                    }}
                    title="Сгенерировать случайный ID"
                    className="px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg border border-slate-200 transition"
                  >
                    <RefreshCw size={13} />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <UserCheck size={16} className="text-slate-700" />
                <span className="text-xs text-slate-600">
                  Сохраните тестовые данные, чтобы симулировать бесшовный вход в Mini App.
                </span>
              </div>
              <button
                onClick={onSimulateRegister}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center gap-1.5"
              >
                Войти с этими данными
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE NOTIFICATION LOG */}
        {activeTab === "log" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-1.5">
                <Bot size={14} className="text-slate-900" /> Стрим событий и бот-логи
              </span>
              {logs.length > 0 && (
                <button
                  onClick={onClearLogs}
                  className="text-[11px] text-slate-500 hover:text-slate-800 transition underline underline-offset-4"
                >
                  Очистить логи
                </button>
              )}
            </div>

            {logs.length === 0 ? (
              <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 text-center">
                <MessageSquare size={28} className="mx-auto text-slate-400 mb-2" />
                <p className="text-xs text-slate-700 font-medium">Лог отправки заявок пуст.</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Перейдите в каталог как клиент, откройте товар и нажмите «Получить консультацию»
                </p>
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-2.5 font-mono text-[11px] pr-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
                {logs.map((log, index) => {
                  let parsedMsg = log;
                  let isSuccess = log.includes("отправлен") || log.includes("успешно");
                  let isError = log.includes("Ошибка") || log.includes("fail") || log.includes("Error");
                  
                  return (
                    <div
                      key={index}
                      className={`p-3 rounded-lg border text-left leading-relaxed ${
                        isError 
                          ? "bg-rose-50 text-rose-800 border-rose-200" 
                          : isSuccess 
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      <div className={`font-semibold text-xs border-b pb-1 mb-1.5 flex justify-between items-center ${
                        isError ? "border-rose-100" : isSuccess ? "border-emerald-100" : "border-slate-200"
                      }`}>
                        <span className="flex items-center gap-1">
                          {isError && <ShieldAlert size={12} className="text-rose-600" />}
                          {isSuccess && <CheckCircle2 size={12} className="text-emerald-600" />}
                          {!isError && !isSuccess && <Bot size={12} className="text-slate-700" />}
                          {isError ? "System Alert" : isSuccess ? "Telegram Bot Dispatch Passed" : "Notification Dispatcher"}
                        </span>
                        <span className="text-slate-400 text-[9px]">{new Date().toLocaleTimeString()}</span>
                      </div>
                      <pre className="whitespace-pre-wrap font-mono text-[11px] font-medium max-h-40 overflow-auto">{parsedMsg}</pre>
                    </div>
                  );
                })}
              </div>
            )}

            {lastConsultation && (
              <div className="mt-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-xs text-slate-500 font-bold mb-2 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  Что реально видит менеджер в рабочем чате:
                </div>
                <div className="bg-[#182533] text-white p-3.5 rounded-lg max-w-sm border border-[#243447] text-left relative overflow-hidden shadow-md">
                  <div className="absolute top-0 right-0 p-1 bg-sky-500 text-[8px] font-bold tracking-wider px-2 font-sans rounded-bl uppercase text-white">
                    LTC BOT
                  </div>
                  <div className="font-sans whitespace-pre-wrap text-xs leading-relaxed text-[#f5f5f5]">
                    📌 <strong>Новая заявка LTC Автосвет!</strong>{"\n\n"}
                    👤 <strong>Клиент:</strong> {lastConsultation.firstName} ({lastConsultation.username ? `@${lastConsultation.username}` : `[ID: ${lastConsultation.telegramId}]`}){"\n"}
                    📦 <strong>Товар:</strong> {lastConsultation.productTitle}{"\n"}
                    💰 <strong>Цена:</strong> {lastConsultation.productPrice.toLocaleString("ru-RU")} руб.{"\n"}
                    ⚡ <strong>Категория при подборе:</strong> {lastConsultation.categoryContext === "24V" ? "🚚 Грузовые (24V)" : "🚗 Легковые (12V)"}{"\n\n"}
                    💡 <em>Менеджер, свяжитесь с клиентом в Telegram!</em>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: REAL TELEGRAM BOT CONFIG */}
        {activeTab === "config" && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-800 font-bold leading-relaxed mb-1.5 font-sans flex items-center gap-1.5">
                <span>💡</span> Реальная интеграция с Telegram:
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed mb-0 font-sans">
                Вы можете указать токен созданного вами бота у <strong>@BotFather</strong> и ID вашего личного
                чата (или группы менеджеров), чтобы бот присылал реальные мгновенные сообщения с заявками! Если поля пустые, система продолжит работу в симуляторе.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-600 font-bold mb-1">Токен Telegram-бота (Bot Token)</label>
                <input
                  type="password"
                  placeholder="5523192039:AAFTXv8f..."
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-450"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 font-bold mb-1">ID Рабочего чата менеджеров (Chat ID)</label>
                <input
                  type="text"
                  placeholder="123456789 или -100123456789"
                  value={chatId}
                  onChange={(e) => setChatId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-450"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-600 font-bold mb-1">Имя пользователя бота (Bot @username)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-slate-400 text-xs">@</span>
                  <input
                    type="text"
                    placeholder="ltc_autosvet_bot"
                    value={botUser}
                    onChange={(e) => setBotUser(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-7 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-100 focus:border-slate-450"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-2 shadow"
                >
                  <Send size={13} />
                  Сохранить Конфигурацию
                </button>
              </div>
            </div>

            {isSaved && (
              <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-sans text-center font-semibold shadow-sm animate-fade-in">
                ✓ Настройки успешно сохранены. Теперь заявки будут дублироваться в реальный Telegram!
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
