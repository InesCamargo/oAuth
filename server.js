require("dotenv").config();

const express = require("express");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const path = require("path");
const { initDb, upsertGoogleUser, findUserByGoogleId, listUsers, updateUserRole } = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || "dev-secret-change-this";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_CALLBACK_URL =
  process.env.GOOGLE_CALLBACK_URL ||
  "http://localhost:3000/auth/google/callback";
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  console.warn("[WARN] GOOGLE_CLIENT_ID ou GOOGLE_CLIENT_SECRET nao definidos no .env");
}

const isGoogleAuthConfigured = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);
let db;

function ensureAuthenticatedApi(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  return res.status(401).json({ authenticated: false });
}

function ensureAuthenticatedPage(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  return res.redirect("/");
}

function ensureRole(role) {
  return (req, res, next) => {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({ authenticated: false });
    }

    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: "Acesso negado para este perfil." });
    }

    return next();
  };
}

app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());
app.use(express.json());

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

if (isGoogleAuthConfigured) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: GOOGLE_CALLBACK_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const existingUser = await findUserByGoogleId(db, profile.id);
          const email = profile.emails && profile.emails[0] ? profile.emails[0].value : "";
          const isAdminEmail = ADMIN_EMAILS.includes(String(email).toLowerCase());
          const role = existingUser ? existingUser.role : isAdminEmail ? "admin" : "user";
          const user = await upsertGoogleUser(db, profile, role);
          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );
}

app.use(express.static(path.join(__dirname, "public")));

app.get("/auth/google", (req, res, next) => {
  if (!isGoogleAuthConfigured) {
    return res.status(503).send("Google OAuth nao configurado. Preencha o arquivo .env.");
  }

  return passport.authenticate("google", { scope: ["profile", "email"] })(req, res, next);
});

app.get(
  "/auth/google/callback",
  (req, res, next) => {
    if (!isGoogleAuthConfigured) {
      return res.status(503).send("Google OAuth nao configurado. Preencha o arquivo .env.");
    }

    return passport.authenticate("google", {
      failureRedirect: "/?error=auth_failed",
    })(req, res, next);
  },
  (req, res) => {
    res.redirect("/");
  }
);

app.get("/api/me", ensureAuthenticatedApi, (req, res) => {
  return res.json({
    authenticated: true,
    user: req.user,
  });
});

app.get("/dashboard", ensureAuthenticatedPage, (req, res) => {
  return res.sendFile(path.join(__dirname, "views", "dashboard.html"));
});

app.get("/api/admin/users", ensureRole("admin"), async (req, res, next) => {
  try {
    const users = await listUsers(db);
    return res.json({ users });
  } catch (error) {
    return next(error);
  }
});

app.patch("/api/admin/users/:id/role", ensureRole("admin"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const role = req.body && req.body.role;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID de usuario invalido." });
    }

    if (role !== "user" && role !== "admin") {
      return res.status(400).json({ message: "Role invalida. Use 'user' ou 'admin'." });
    }

    if (req.user && Number(req.user.id) === id && role !== req.user.role) {
      return res.status(403).json({ message: "Voce nao pode alterar seu proprio perfil." });
    }

    const updated = await updateUserRole(db, id, role);
    if (!updated) {
      return res.status(404).json({ message: "Usuario nao encontrado." });
    }

    return res.json({ user: updated });
  } catch (error) {
    return next(error);
  }
});

app.post("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);

    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.status(204).send();
    });
  });
});

async function start() {
  db = await initDb();
  app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Falha ao iniciar servidor:", error);
  process.exit(1);
});
