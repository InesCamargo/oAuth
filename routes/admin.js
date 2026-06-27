const express = require("express");

function createAdminRouter({ ensureRole, listUsers, updateUserRole, getDb }) {
  const router = express.Router();

  router.get("/users", ensureRole("admin"), async (req, res, next) => {
    try {
      const users = await listUsers(getDb());
      res.json({ users });
    } catch (error) {
      next(error);
    }
  });

  router.patch("/users/:id/role", ensureRole("admin"), async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const role = req.body.role;

      if (!["user", "admin"].includes(role)) {
        return res.status(400).json({ message: "Role inválida" });
      }

      if (req.user.id === id && role !== "admin") {
        return res.status(400).json({ message: "Você não pode remover seu próprio acesso de admin" });
      }

      const updated = await updateUserRole(getDb(), id, role);
      if (!updated) return res.status(404).json({ message: "Usuário não encontrado" });

      return res.json({ user: updated });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = {
  createAdminRouter
};
