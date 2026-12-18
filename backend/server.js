const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;

// Middlewares: funciones que se ejecutan en CADA petición, antes de tus rutas
app.use(cors());          // permite que tu página (otro origen) llame a este servidor
app.use(express.json());  // convierte el JSON que llega en un objeto JavaScript (req.body)

// "Base de datos" temporal: un simple array en memoria
let notas = [];
let siguienteId = 1;

// GET /notas -> devolver todas las notas
app.get("/notas", (req, res) => {
  res.json(notas);
});

// POST /notas -> crear una nota nueva
app.post("/notas", (req, res) => {
  const { texto } = req.body;

  // Nunca confíes en lo que envía el cliente: valida siempre
  if (!texto || texto.trim() === "") {
    return res.status(400).json({ error: "El texto es obligatorio" });
  }

  const nota = { id: siguienteId++, texto: texto.trim() };
  notas.push(nota);
  res.status(201).json(nota);
});

app.listen(PORT, () => {
  console.log(`Servidor listo en http://localhost:${PORT}`);
});