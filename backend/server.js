require("dotenv").config(); // carga el .env ANTES de usar process.env

const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Pool: un grupo de conexiones reutilizables a PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// GET /notas -> leer todas las notas de la base
app.get("/notas", async (req, res) => {
  try {
    const resultado = await pool.query(
      "SELECT id, texto, creada_en FROM notas ORDER BY id"
    );
    res.json(resultado.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error del servidor" });
  }
});

// POST /notas -> guardar una nota nueva
app.post("/notas", async (req, res) => {
  const { texto } = req.body;

  if (!texto || texto.trim() === "") {
    return res.status(400).json({ error: "El texto es obligatorio" });
  }

  try {
    const resultado = await pool.query(
      "INSERT INTO notas (texto) VALUES ($1) RETURNING id, texto, creada_en",
      [texto.trim()]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error del servidor" });
  }
});

// DELETE /notas/:id -> borrar una nota
app.delete("/notas/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "ID inválido" });
  }

  try {
    const resultado = await pool.query(
      "DELETE FROM notas WHERE id = $1 RETURNING id",
      [id]
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({ error: "Nota no encontrada" });
    }

    res.json({ mensaje: "Nota borrada" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error del servidor" });
  }
});

// POST /registro -> crear una cuenta nueva
app.post("/registro", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email y contraseña son obligatorios" });
  }

  const emailLimpio = email.trim().toLowerCase();

  if (!emailLimpio.includes("@")) {
    return res.status(400).json({ error: "Email no válido" });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: "La contraseña debe tener al menos 8 caracteres" });
  }

  try {
    const hash = await bcrypt.hash(password, 10);

    const resultado = await pool.query(
      "INSERT INTO usuarios (email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [emailLimpio, hash]
    );

    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    // 23505 = violación de UNIQUE en PostgreSQL (email repetido)
    if (error.code === "23505") {
      return res.status(409).json({ error: "Ese email ya está registrado" });
    }
    console.error(error);
    res.status(500).json({ error: "Error del servidor" });
  }
});

// POST /login -> comprobar credenciales y entregar un token
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email y contraseña son obligatorios" });
  }

  try {
    const resultado = await pool.query(
      "SELECT id, email, password_hash FROM usuarios WHERE email = $1",
      [email.trim().toLowerCase()]
    );

    const usuario = resultado.rows[0];

    // Mismo mensaje si el email no existe o la clave es incorrecta
    const credencialesOk =
      usuario && (await bcrypt.compare(password, usuario.password_hash));

    if (!credencialesOk) {
      return res.status(401).json({ error: "Email o contraseña incorrectos" });
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error del servidor" });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor listo en http://localhost:${PORT}`);
});