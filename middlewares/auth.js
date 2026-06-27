function ensureAuthenticatedPage(req, res, next) {
  if (req.isAuthenticated()) return next();
  return res.redirect("/");
}

function ensureAuthenticatedApi(req, res, next) {
  if (req.isAuthenticated()) return next();
  return res.status(401).json({ authenticated: false });
}

function ensureRole(role) {
  return (req, res, next) => {
    if (!req.isAuthenticated()) return res.status(401).json({ authenticated: false });
    if (req.user.role !== role) return res.status(403).json({ message: "Acesso negado" });
    return next();
  };
}

module.exports = {
  ensureAuthenticatedPage,
  ensureAuthenticatedApi,
  ensureRole
};
