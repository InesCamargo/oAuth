const express = require("express");
const passport = require("passport");

function handleLogout(req, res, next, onDone) {
  req.logout((error) => {
    if (error) return next(error);

    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      onDone();
    });
  });
}

function createAuthRouter() {
  const router = express.Router();

  router.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));

  router.get(
    "/auth/google/callback",
    passport.authenticate("google", { failureRedirect: "/?error=auth_failed" }),
    (req, res) => res.redirect("/dashboard")
  );

  router.get("/api/me", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ authenticated: false });
    }

    return res.json({
      authenticated: true,
      user: req.user
    });
  });

  router.post("/logout", (req, res, next) => {
    handleLogout(req, res, next, () => res.status(204).send());
  });

  router.get("/logout", (req, res, next) => {
    handleLogout(req, res, next, () => res.redirect("/?logged_out=1"));
  });

  return router;
}

module.exports = {
  createAuthRouter
};
