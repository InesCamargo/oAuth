// ----------------------
// IMPORTS
// ----------------------
const express = require("express");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const path = require("path");
const mongoose = require("mongoose");
const cron = require("node-cron");
const nodemailer = require("nodemailer");

const agendaRoutes = require("./routes/agenda");
const { createAuthRouter } = require("./routes/auth");
const { createPagesRouter } = require("./routes/pages");
const { createAdminRouter } = require("./routes/admin");
const { createHealthRouter } = require("./routes/health");
const { ensureAuthenticatedPage, ensureRole } = require("./middlewares/auth");
const { notFoundHandler, errorHandler } = require("./middlewares/error");
const { env } = require("./config/env");
const Evento = require("./models/Evento");
const {
  initDb,
  upsertGoogleUser,
  findUserByGoogleId,
  listUsers,
  updateUserRole
} = require("./db");

// ----------------------
// CONFIGURAÇÕES BÁSICAS
// ----------------------
const app = express();
const PORT = env.port;
const SESSION_SECRET = env.sessionSecret;

const GOOGLE_CLIENT_ID = env.googleClientId;
const GOOGLE_CLIENT_SECRET = env.googleClientSecret;
const GOOGLE_CALLBACK_URL = env.googleCallbackUrl;

const ADMIN_EMAILS = env.adminEmails;

let db;

// ----------------------
// MIDDLEWARES EXPRESS
// ----------------------
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ----------------------
// SESSÃO
// ----------------------
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      maxAge: 1000 * 60 * 60 * 24
    }
  })
);

// ----------------------
// PASSPORT
// ----------------------
app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => {
  done(null, user.googleId);
});

passport.deserializeUser(async (googleId, done) => {
  try {
    const user = await findUserByGoogleId(db, googleId);
    done(null, user || false);
  } catch (error) {
    done(error);
  }
});

// ----------------------
// GOOGLE STRATEGY
// ----------------------
if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  console.warn("⚠ GOOGLE_CLIENT_ID ou GOOGLE_CLIENT_SECRET não definidos no .env");
}

passport.use(
  new GoogleStrategy(
    {
      clientID: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      callbackURL: GOOGLE_CALLBACK_URL
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value || "";
        const existingUser = await findUserByGoogleId(db, profile.id);

        const isAdminEmail = ADMIN_EMAILS.includes(email.toLowerCase());
        const role = existingUser ? existingUser.role : isAdminEmail ? "admin" : "user";

        const user = await upsertGoogleUser(db, profile, role);
        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

// ----------------------
// VIEW ENGINE
// ----------------------
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ----------------------
// ROTAS
// ----------------------
app.use(createAuthRouter());
app.use("/api", createHealthRouter());
app.use(
  createPagesRouter({
    ensureAuthenticatedPage,
    publicDir: path.join(__dirname, "public")
  })
);

// ----------------------
// AGENDA (API)
// ----------------------
app.use("/api/agenda", agendaRoutes);

// ----------------------
// ADMIN
// ----------------------
app.use(
  "/api/admin",
  createAdminRouter({
    ensureRole,
    listUsers,
    updateUserRole,
    getDb: () => db
  })
);

// ----------------------
// EMAIL
// ----------------------
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: env.emailUser,
    pass: env.emailPass
  }
});

// ----------------------
// CRON DIÁRIO
// ----------------------
cron.schedule("0 7 * * *", async () => {
  try {
    console.log("⏰ Executando cron diário...");

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const amanha = new Date(hoje);
    amanha.setDate(amanha.getDate() + 1);

    const eventos = await Evento.find({
      data: { $gte: hoje, $lt: amanha }
    });

    if (eventos.length === 0) return;

    const lista = eventos
      .map(ev => `• ${ev.titulo} — ${new Date(ev.data).toLocaleString()}`)
      .join("\n");

    await transporter.sendMail({
      from: env.emailUser,
      to: env.emailUser,
      subject: "Compromissos de hoje",
      text: lista
    });

    console.log("📧 E-mail enviado!");
  } catch (error) {
    console.error("Erro no cron diário:", error);
  }
});

// ----------------------
// MONGO + SQLITE + START
// ----------------------
async function conectarMongo() {
  try {
    await mongoose.connect(env.mongoUri);
    console.log("🍃 MongoDB conectado!");
  } catch (error) {
    console.error("Erro ao conectar no MongoDB:", error);
    process.exit(1);
  }
}

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  await conectarMongo();
  db = await initDb();

  app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  });
}

start();

