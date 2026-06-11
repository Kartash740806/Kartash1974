import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DBState, Product, User, AdminManager, TrackingLink, ConsultationRequest, BotSettings } from "./src/types";

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to persistent data
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

// Default initial database state with pre-seeded high-quality items
const defaultState: DBState = {
  products: [
    {
      id: "prod_ltc_compact_3.0",
      title: "Bi-LED линзы LTC Compact 3.0",
      price: 14500,
      description: "Компактные светодиодные модули 3 дюйма с двойным чипом и ультрасовременной оптикой. Характеризуются высокой яркостью, ровной светотеневой границей, а также широким и плотным пучком света. Эффективно работают в любых погодных условиях и отлично заменяют штатный свет в легковых полупроводниковых фарах.",
      category: "12V",
      power: "55W (ближний) / 65W (дальний)",
      chips: "Genesis Custom LED Dual Chip",
      compatibility: "Ford Focus 2/3, Kia Rio 3/4, Hyundai Solaris, Toyota RAV4, Mazda 6",
      is_active: true,
      imageUrl: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&q=80&w=600"
    },
    {
      id: "prod_ltc_heavy_duty_24v",
      title: "Bi-LED линзы LTC Heavy Duty 24V",
      price: 18900,
      description: "Сверхмощный светодиодный модуль, созданный специально для суровых условий эксплуатации в коммерческом транспорте. Оснащен усиленным драйвером для работы от бортовой сети 24 Вольта с надежными медными тепловыми трубками радиатора и чипами повышенной термостойкости. Гарантирует превосходную видимость на трассе.",
      category: "24V",
      power: "60W (ближний) / 70W (дальний)",
      chips: "OSRAM Ostar Headlamp Professional",
      compatibility: "Volvo FH/FM, Scania R/S, DAF XF, Mercedes-Benz Actros, КАМАЗ Neo",
      is_active: true,
      imageUrl: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&q=80&w=600"
    },
    {
      id: "prod_ltc_ultra_h7",
      title: "Светодиодные лампы LTC Ultra H7",
      price: 4200,
      description: "Серия ламп премиум-класса с гибридной системой охлаждения (активный вентилятор + медная плата). Благодаря невероятно широкому диапазону входящего напряжения (9-32V) идеально подходят как для легковых седанов, так и для суровых магистральных тягачей. Дают чистый белый свет 5500K без мерцания.",
      category: "Universal",
      power: "45W на лампу",
      chips: "LTC Smart CSP Core 3570",
      compatibility: "Универсальный разъем H7 (Легковые и грузовые автомобили)",
      is_active: true,
      imageUrl: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600"
    },
    {
      id: "prod_ltc_fog_3.0",
      title: "Двухрежимные LED ПТФ LTC Fog 3.0",
      price: 7500,
      description: "Универсальные противотуманные фары диаметром 3 дюйма с двумя режимами свечения: холодный белый свет (5500K) для ясной погоды и теплый лимонно-желтый (3000K) для сильного тумана, дождя или снегопада. Переключение режимов производится простым включением/выключением штатной кнопки ПТФ.",
      category: "12V",
      power: "35W / 40W",
      chips: "LTC Multi-color Custom LED",
      compatibility: "Lada Vesta/Granta, Toyota Camry, Toyota Land Cruiser, Nissan X-Trail, Lexus RX",
      is_active: true,
      imageUrl: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&q=80&w=600"
    },
    {
      id: "prod_ltc_truck_h4",
      title: "Лампы LTC Truck Line H4 24V",
      price: 4800,
      description: "Набор ламп головного света с цоколем H4, оптимизированный для работы в грузовиках при повышенном вибрационном и термическом фоне. Четкая граница ближнего света исключает ослепление встречных водителей, а мощный режим дальнего света позволяет безопасно контролировать загородную трассу ночью.",
      category: "24V",
      power: "50W / 55W",
      chips: "LTC Heavy Duty CSP Chip",
      compatibility: "Грузовые автомобили с цоколем H4 (MAN, Scania, Isuzu, ГАЗон Next)",
      is_active: true,
      imageUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=600"
    },
    {
      id: "prod_ltc_neon_t10",
      title: "Светодиоды T10 LTC Neon W5W",
      price: 950,
      description: "Премиальные светодиоды в габариты, подсветку номера или салон. Работают в широком диапазоне напряжения (12-24V) благодаря встроенному интеллектуальному стабилизатору (IC Driver) и обманке Canbus, исключающей ошибки на приборной панели большинства современных автомобилей.",
      category: "Universal",
      power: "5W",
      chips: "Samsung SMD 3030",
      compatibility: "Любые посадочные места под цоколь T10/W5W (12-24V)",
      is_active: true,
      imageUrl: "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&q=80&w=600"
    }
  ],
  users: [
    {
      telegramId: "12345678",
      firstName: "Александр (Demo)",
      username: "shura_demo",
      firstActiveAt: new Date(Date.now() - 3600000 * 24).toISOString(),
      lastActiveAt: new Date().toISOString()
    },
    {
      telegramId: "6314291903",
      firstName: "Менеджер LTC",
      firstActiveAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString()
    }
  ],
  admins: [
    {
      telegramId: "12345678",
      firstName: "Александр (Demo)",
      username: "shura_demo",
      role: "superadmin",
      createdAt: new Date().toISOString()
    },
    {
      telegramId: "6314291903",
      firstName: "Менеджер LTC",
      role: "superadmin",
      createdAt: new Date().toISOString()
    }
  ],
  trackingLinks: [
    {
      id: "start_12v",
      category: "12V",
      label: "Ссылка для Владельцев Легковых (12V)",
      clicks: 14,
      createdAt: new Date(Date.now() - 3600000 * 48).toISOString()
    },
    {
      id: "start_24v",
      category: "24V",
      label: "Реклама для Грузоперевозчиков (24V)",
      clicks: 42,
      createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
    }
  ],
  consultationRequests: [
    {
      id: "req_demo_1",
      telegramId: "12345678",
      firstName: "Александр (Demo)",
      username: "shura_demo",
      productId: "prod_ltc_heavy_duty_24v",
      productTitle: "Bi-LED линзы LTC Heavy Duty 24V",
      productPrice: 18900,
      categoryContext: "24V",
      requestedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      status: "pending"
    }
  ],
  botSettings: {
    botToken: "8196737081:AAGkuvjeE2x0t6fGgKHtfq2_Eb2Jtoroi4w",
    managerChatId: "6314291903",
    botUsername: "LTCpotborbot"
  }
};

// Ensure data file and directory exist
function loadDatabase(): DBState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(defaultState, null, 2), "utf8");
      return defaultState;
    }
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const data = JSON.parse(raw) as DBState;
    
    // Ensure critical tables exist
    if (!data.products) data.products = defaultState.products;
    if (!data.users) data.users = defaultState.users;
    if (!data.admins) data.admins = defaultState.admins;
    if (!data.trackingLinks) data.trackingLinks = defaultState.trackingLinks;
    if (!data.consultationRequests) data.consultationRequests = defaultState.consultationRequests;
    if (!data.botSettings) data.botSettings = defaultState.botSettings;
    
    return data;
  } catch (err) {
    console.error("Failed to load local DB, using in-memory fallbacks:", err);
    return defaultState;
  }
}

function saveDatabase(data: DBState) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to save database:", err);
  }
}

// -------------------------------------------------------------
// Database Endpoints & Operations
// -------------------------------------------------------------

// Load DB
let database = loadDatabase();

// Polling and live update helper
const getDB = () => {
  // Always reload from file to allow cross-turn or disk persistence
  database = loadDatabase();
  return database;
};

// 1. Get complete DB (with access checks if needed, but we keep it open for preview API simplicity or check headers/req)
app.get("/api/db-state", (req, res) => {
  res.json(getDB());
});

// App resetting endpoint
app.post("/api/db-state/reset", (req, res) => {
  database = JSON.parse(JSON.stringify(defaultState));
  saveDatabase(database);
  res.json({ success: true, message: "Database reset to defaults", state: database });
});

// 2. Products API
app.get("/api/products", (req, res) => {
  const db = getDB();
  // Return all items. Client UI will filter active ones for clients, and ALL for admin.
  res.json(db.products);
});

// Save or edit a product
app.post("/api/products", (req, res) => {
  const db = getDB();
  const newProd: Product = req.body;
  if (!newProd.id) {
    newProd.id = "prod_" + Math.random().toString(36).substring(2, 9);
  }
  
  // Clean values
  newProd.price = Number(newProd.price) || 0;
  newProd.is_active = newProd.is_active !== false;

  const idx = db.products.findIndex(p => p.id === newProd.id);
  if (idx > -1) {
    db.products[idx] = { ...db.products[idx], ...newProd };
  } else {
    // Seed an image placeholder if empty
    if (!newProd.imageUrl) {
      newProd.imageUrl = "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600";
    }
    db.products.push(newProd);
  }
  saveDatabase(db);
  res.json({ success: true, product: newProd });
});

app.put("/api/products/:id", (req, res) => {
  const db = getDB();
  const { id } = req.params;
  const idx = db.products.findIndex(p => p.id === id);
  if (idx > -1) {
    db.products[idx] = { ...db.products[idx], ...req.body };
    saveDatabase(db);
    res.json({ success: true, product: db.products[idx] });
  } else {
    res.status(404).json({ error: "Product not found" });
  }
});

app.delete("/api/products/:id", (req, res) => {
  const db = getDB();
  const { id } = req.params;
  const initialLength = db.products.length;
  db.products = db.products.filter(p => p.id !== id);
  if (db.products.length < initialLength) {
    saveDatabase(db);
    res.json({ success: true, id });
  } else {
    res.status(404).json({ error: "Product not found" });
  }
});

// Mass import CSV/JSON
app.post("/api/products/import", (req, res) => {
  const db = getDB();
  const { products: rawProducts } = req.body;
  if (!Array.isArray(rawProducts)) {
    return res.status(400).json({ error: "Invalid payload. Expected an array of products." });
  }
  
  let importedCount = 0;
  rawProducts.forEach((item: any) => {
    if (!item.title) return;
    
    const id = item.id || "prod_" + Math.random().toString(36).substring(2, 9);
    const product: Product = {
      id,
      title: String(item.title).trim(),
      price: Number(item.price) || 0,
      description: String(item.description || "Без описания").trim(),
      category: (item.category === "12V" || item.category === "24V" || item.category === "Universal") ? item.category : "Universal",
      power: String(item.power || "Не указана").trim(),
      chips: String(item.chips || "Не указаны").trim(),
      compatibility: String(item.compatibility || "Универсальная").trim(),
      is_active: item.is_active !== false,
      imageUrl: item.imageUrl || "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600"
    };

    // Upsert
    const idx = db.products.findIndex(p => p.id === id || p.title.toLowerCase() === product.title.toLowerCase());
    if (idx > -1) {
      db.products[idx] = product;
    } else {
      db.products.push(product);
    }
    importedCount++;
  });

  saveDatabase(db);
  res.json({ success: true, count: importedCount, products: db.products });
});

// 3. User Register API (Seamless TG Auth / Guest Mode login)
app.post("/api/users/register", (req, res) => {
  const db = getDB();
  const { telegramId, firstName, username } = req.body;
  
  if (!telegramId) {
    return res.status(400).json({ error: "telegramId is required" });
  }

  const tgIdStr = String(telegramId).trim();
  const existingUser = db.users.find(u => u.telegramId === tgIdStr);
  const nowStr = new Date().toISOString();

  let registeredUser: User;
  if (existingUser) {
    existingUser.firstName = firstName || existingUser.firstName;
    existingUser.username = username || existingUser.username;
    existingUser.lastActiveAt = nowStr;
    registeredUser = existingUser;
  } else {
    registeredUser = {
      telegramId: tgIdStr,
      firstName: firstName || "Гость",
      username: username || undefined,
      firstActiveAt: nowStr,
      lastActiveAt: nowStr
    };
    db.users.push(registeredUser);
  }

  saveDatabase(db);
  res.json({ success: true, user: registeredUser });
});

app.get("/api/users", (req, res) => {
  const db = getDB();
  res.json(db.users);
});

// 4. Admins & Roles
app.get("/api/admins", (req, res) => {
  const db = getDB();
  res.json(db.admins);
});

app.post("/api/admins", (req, res) => {
  const db = getDB();
  const { telegramId, firstName, username, role } = req.body;
  
  if (!telegramId) {
    return res.status(400).json({ error: "telegramId is required" });
  }

  const tgIdStr = String(telegramId).trim();
  const idx = db.admins.findIndex(a => a.telegramId === tgIdStr);
  
  const admin: AdminManager = {
    telegramId: tgIdStr,
    firstName: firstName || "Менеджер",
    username: username || "",
    role: (role === "superadmin" || role === "manager") ? role : "manager",
    createdAt: new Date().toISOString()
    // Default system seed user
  };

  if (idx > -1) {
    db.admins[idx] = admin;
  } else {
    db.admins.push(admin);
  }

  saveDatabase(db);
  res.json({ success: true, admin });
});

app.delete("/api/admins/:telegramId", (req, res) => {
  const db = getDB();
  const { telegramId } = req.params;
  const initialLength = db.admins.length;
  
  // Protect default superadmin demo just so developers don't accidentally block themselves
  if (telegramId === "12345678" && db.admins.filter(a => a.role === "superadmin").length <= 1) {
    return res.status(400).json({ error: "Cannot delete the last remaining demo superadmin" });
  }

  db.admins = db.admins.filter(a => a.telegramId !== telegramId);
  if (db.admins.length < initialLength) {
    saveDatabase(db);
    res.json({ success: true, telegramId });
  } else {
    res.status(404).json({ error: "Admin not found" });
  }
});

// 5. Tracking Links
app.get("/api/links", (req, res) => {
  const db = getDB();
  res.json(db.trackingLinks);
});

app.post("/api/links", (req, res) => {
  const db = getDB();
  const { id, category, label } = req.body;
  
  if (!id || !category) {
    return res.status(400).json({ error: "ID and category are required" });
  }

  const cleanId = String(id).trim().toLowerCase().replace(/[^a-z0-9_\-]/g, "");
  if (!cleanId) {
    return res.status(400).json({ error: "Invalid link ID format" });
  }

  const existingIdx = db.trackingLinks.findIndex(l => l.id === cleanId);
  if (existingIdx > -1) {
    return res.status(400).json({ error: "Link ID already exists" });
  }

  const newLink: TrackingLink = {
    id: cleanId,
    category: category,
    label: label || `Ссылка ${cleanId}`,
    clicks: 0,
    createdAt: new Date().toISOString()
  };

  db.trackingLinks.push(newLink);
  saveDatabase(db);
  res.json({ success: true, link: newLink });
});

app.post("/api/links/:id/click", (req, res) => {
  const db = getDB();
  const { id } = req.params;
  const link = db.trackingLinks.find(l => l.id === id);
  if (link) {
    link.clicks++;
    saveDatabase(db);
    res.json({ success: true, link });
  } else {
    res.status(404).json({ error: "Tracking link not found" });
  }
});

// 6. Request consultation (Send Telegram notification + Save Log)
app.post("/api/consultation", async (req, res) => {
  const db = getDB();
  const { telegramId, firstName, username, productId, categoryContext } = req.body;
  
  if (!telegramId || !productId || !categoryContext) {
    return res.status(400).json({ error: "Missing required fields for consultation request" });
  }

  const product = db.products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const newReq: ConsultationRequest = {
    id: "req_" + Math.random().toString(36).substring(2, 9),
    telegramId: String(telegramId),
    firstName: firstName || "Клиент",
    username: username || undefined,
    productId,
    productTitle: product.title,
    productPrice: product.price,
    categoryContext: categoryContext === "24V" ? "24V" : "12V",
    requestedAt: new Date().toISOString(),
    status: "pending"
  };

  db.consultationRequests.unshift(newReq);
  saveDatabase(db);

  // Attempt real Telegram Message Dispatch if bot is configured
  let sentToTelegram = false;
  let telegramError = null;

  const { botToken, managerChatId } = db.botSettings;
  if (botToken && managerChatId) {
    try {
      const clientContact = username ? `@${username}` : `[ID: ${telegramId}]`;
      const messageText = 
        `🔥 *Новая заявка LTC Автосвет!*\n\n` +
        `👤 *Клиент:* ${firstName} (${clientContact})\n` +
        `📦 *Товар:* ${product.title}\n` +
        `💰 *Цена:* ${product.price.toLocaleString("ru-RU")} руб.\n` +
        `⚡ *Категория при подборе:* ${categoryContext === "24V" ? "🚚 Грузовые (24V)" : "🚗 Легковые (12V)"}\n\n` +
        `💡 _Менеджер, свяжитесь с клиентом в Telegram!_`;

      const tgUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
      const response = await fetch(tgUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: managerChatId,
          text: messageText,
          parse_mode: "Markdown"
        })
      });

      if (response.ok) {
        sentToTelegram = true;
      } else {
        const errorText = await response.text();
        telegramError = `TG API Error status: ${response.status}. Body: ${errorText}`;
        console.error("Telegram API message failed:", errorText);
      }
    } catch (err: any) {
      telegramError = err.message || String(err);
      console.error("Failed to fetch to Telegram API:", err);
    }
  }

  res.json({ 
    success: true, 
    request: newReq, 
    sentToTelegram, 
    telegramError,
    payloadLogged: true 
  });
});

app.get("/api/consultation", (req, res) => {
  const db = getDB();
  res.json(db.consultationRequests);
});

app.put("/api/consultation/:id", (req, res) => {
  const db = getDB();
  const { id } = req.params;
  const { status } = req.body;
  const reqItem = db.consultationRequests.find(r => r.id === id);
  if (reqItem) {
    reqItem.status = status === "completed" ? "completed" : "pending";
    saveDatabase(db);
    res.json({ success: true, request: reqItem });
  } else {
    res.status(404).json({ error: "Request not found" });
  }
});

// 7. Bot settings configuration
app.get("/api/bot-settings", (req, res) => {
  const db = getDB();
  res.json(db.botSettings);
});

app.put("/api/bot-settings", (req, res) => {
  const db = getDB();
  const { botToken, managerChatId, botUsername } = req.body;
  
  db.botSettings = {
    botToken: botToken !== undefined ? String(botToken).trim() : db.botSettings.botToken,
    managerChatId: managerChatId !== undefined ? String(managerChatId).trim() : db.botSettings.managerChatId,
    botUsername: botUsername !== undefined ? String(botUsername).trim() : db.botSettings.botUsername
  };

  saveDatabase(db);
  res.json({ success: true, botSettings: db.botSettings });
});


// -------------------------------------------------------------
// Dev & Build Static File Serving with Vite Sandbox
// -------------------------------------------------------------

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA catch-all
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
