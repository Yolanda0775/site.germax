require("dotenv").config();
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === "production";
if (isProduction) app.set("trust proxy", 1);

const db = new Database(path.join(__dirname, "data", "germax.db"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    category TEXT NOT NULL,
    city TEXT,
    message TEXT,
    status TEXT NOT NULL DEFAULT 'Nova',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
  );
`);

const adminEmail = (process.env.GERMAX_ADMIN_EMAIL || "germax@gmail.com").toLowerCase();
const adminPassword = process.env.GERMAX_ADMIN_PASSWORD || "germax123";
const existing = db.prepare("SELECT id FROM admin_users WHERE email = ?").get(adminEmail);
if (!existing) {
  db.prepare("INSERT INTO admin_users (email, password_hash) VALUES (?, ?)").run(
    adminEmail, bcrypt.hashSync(adminPassword, 12)
  );
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "30kb" }));
app.use(express.urlencoded({ extended: false, limit: "30kb" }));
app.use(session({
  name: "germax.sid",
  secret: process.env.SESSION_SECRET || "dev-only-change-this-secret-before-deploying",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: isProduction, maxAge: 1000 * 60 * 60 * 4 }
}));
app.use(express.static(path.join(__dirname, "public")));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false });
const quoteLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false });
const clean = (v, max=500) => String(v || "").trim().slice(0, max);
const validEmail = v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const requireAuth = (req, res, next) => req.session.admin ? next() : res.status(401).json({ error: "Faça login para continuar." });

app.post("/api/quotes", quoteLimiter, (req, res) => {
  const name = clean(req.body.name, 120);
  const phone = clean(req.body.phone, 40);
  const email = clean(req.body.email, 160);
  const category = clean(req.body.category, 80);
  const city = clean(req.body.city, 100);
  const message = clean(req.body.message, 1200);
  const consent = req.body.consent === true;
  if (!name || !phone || !category || !consent || !validEmail(email)) {
    return res.status(400).json({ error: "Confira os campos obrigatórios e aceite o contato." });
  }
  const result = db.prepare(`INSERT INTO quotes (name, phone, email, category, city, message)
    VALUES (?, ?, ?, ?, ?, ?)`).run(name, phone, email, category, city, message);
  res.status(201).json({ ok: true, id: result.lastInsertRowid, message: "Solicitação recebida. A GERMAX entrará em contato." });
});

app.post("/api/login", loginLimiter, (req, res) => {
  const email = clean(req.body.email, 160).toLowerCase();
  const password = String(req.body.password || "");
  const user = db.prepare("SELECT * FROM admin_users WHERE email = ?").get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "E-mail ou senha incorretos." });
  }
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Não foi possível iniciar a sessão." });
    req.session.admin = { id: user.id, email: user.email };
    res.json({ ok: true, email: user.email });
  });
});
app.post("/api/logout", requireAuth, (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get("/api/session", (req, res) => res.json({ authenticated: !!req.session.admin, email: req.session.admin?.email || null }));

app.get("/api/quotes", requireAuth, (req, res) => {
  const search = clean(req.query.search, 100);
  const status = clean(req.query.status, 30);
  let sql = "SELECT * FROM quotes WHERE 1=1";
  const args = [];
  if (search) {
    sql += " AND (name LIKE ? OR phone LIKE ? OR email LIKE ? OR category LIKE ?)";
    args.push(...Array(4).fill(`%${search}%`));
  }
  if (status && status !== "Todas") { sql += " AND status = ?"; args.push(status); }
  sql += " ORDER BY datetime(created_at) DESC, id DESC";
  res.json(db.prepare(sql).all(...args));
});
app.patch("/api/quotes/:id", requireAuth, (req, res) => {
  const status = clean(req.body.status, 30);
  if (!["Nova", "Em atendimento", "Concluída", "Arquivada"].includes(status)) {
    return res.status(400).json({ error: "Status inválido." });
  }
  const result = db.prepare("UPDATE quotes SET status = ? WHERE id = ?").run(status, Number(req.params.id));
  if (!result.changes) return res.status(404).json({ error: "Cotação não encontrada." });
  res.json({ ok: true });
});
app.get("/api/quotes.csv", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT id,name,phone,email,category,city,message,status,created_at FROM quotes ORDER BY id DESC").all();
  const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = ["ID,Nome,Telefone,E-mail,Categoria,Cidade,Mensagem,Status,Criada em",
    ...rows.map(r => [r.id,r.name,r.phone,r.email,r.category,r.city,r.message,r.status,r.created_at].map(esc).join(","))].join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="germax-cotacoes.csv"');
  res.send("\uFEFF" + csv);
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`GERMAX disponível em http://localhost:${PORT}`));
