const mongoose = require("mongoose");

const EventoSchema = new mongoose.Schema({
  titulo: {
    type: String,
    required: true,
  },
  descricao: {
    type: String,
    required: false,
  },
  data: {
    type: Date,
    required: true,
  },
  criadoPor: {
    type: String, // googleId do usuário logado
    required: true,
  },
  criadoEm: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Evento", EventoSchema);
