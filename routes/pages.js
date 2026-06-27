const express = require("express");
const path = require("path");

function createPagesRouter({ ensureAuthenticatedPage, publicDir }) {
  const router = express.Router();

  router.get("/", (req, res) => {
    if (req.isAuthenticated()) return res.redirect("/dashboard");
    res.sendFile(path.join(publicDir, "index.html"));
  });

  router.get("/dashboard", ensureAuthenticatedPage, (req, res) => {
    res.render("dashboard", { user: req.user });
  });

  router.get("/agenda", ensureAuthenticatedPage, (req, res) => {
    res.render("agenda");
  });

  router.get("/admin", ensureAuthenticatedPage, (req, res) => {
    const isAdmin = req.user?.role === "admin";

    if (!isAdmin) {
      return res.status(403).render("admin", {
        user: req.user,
        forbidden: true
      });
    }

    return res.render("admin", {
      user: req.user,
      forbidden: false
    });
  });

  return router;
}

module.exports = {
  createPagesRouter
};
