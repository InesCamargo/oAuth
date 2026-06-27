const express = require("express");
const router = express.Router();
const Evento = require("../models/Evento");
const { ensureAuthenticatedApi } = require("../middlewares/auth");

// Criar evento
router.post("/", ensureAuthenticatedApi, async (req, res, next) => {
  try {
    const { titulo, descricao, data } = req.body;

    const evento = await Evento.create({
      titulo,
      descricao,
      data,
      criadoPor: req.user.googleId,
    });

    return res.status(201).json(evento);
  } catch (error) {
    return next(error);
  }
});

// Listar eventos do usuário logado
router.get("/", ensureAuthenticatedApi, async (req, res, next) => {
  try {
    const eventos = await Evento.find({ criadoPor: req.user.googleId }).sort({
      data: 1,
    });

    return res.json(eventos);
  } catch (error) {
    return next(error);
  }
});

// Atualizar evento
router.put("/:id", ensureAuthenticatedApi, async (req, res, next) => {
  try {
    const { id } = req.params;

    const evento = await Evento.findOneAndUpdate(
      { _id: id, criadoPor: req.user.googleId },
      req.body,
      { new: true }
    );

    if (!evento) {
      return res.status(404).json({ message: "Evento não encontrado" });
    }

    return res.json(evento);
  } catch (error) {
    return next(error);
  }
});

// Excluir evento
router.delete("/:id", ensureAuthenticatedApi, async (req, res, next) => {
  try {
    const { id } = req.params;

    const evento = await Evento.findOneAndDelete({
      _id: id,
      criadoPor: req.user.googleId,
    });

    if (!evento) {
      return res.status(404).json({ message: "Evento não encontrado" });
    }

    return res.json({ message: "Evento removido com sucesso" });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
