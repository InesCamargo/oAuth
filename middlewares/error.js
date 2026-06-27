function notFoundHandler(req, res, next) {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ message: "Rota não encontrada" });
  }

  return res.status(404).send("Página não encontrada");
}

function errorHandler(error, req, res, next) {
  console.error("Erro não tratado:", error);

  if (res.headersSent) {
    return next(error);
  }

  const status = error.status || 500;
  const message = status === 500 ? "Erro interno do servidor" : error.message;

  if (req.path.startsWith("/api/")) {
    return res.status(status).json({ message });
  }

  return res.status(status).send(message);
}

module.exports = {
  notFoundHandler,
  errorHandler
};
