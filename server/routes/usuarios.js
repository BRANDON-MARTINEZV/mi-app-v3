// routes/usuarios.js
import express from "express";
import pool from "../db.js";
import bcrypt from "bcrypt";
import { body, validationResult, param } from "express-validator";
import { verifyToken, requireRole } from "../middleware/auth.js";

const router = express.Router();

// Crear usuario (solo admin)
router.post(
  "/",
  verifyToken,
  requireRole("administrador"),
  [
    body("nombre_usuario").isString().trim().isLength({ min: 3, max: 100 }),
    body("contrasena").isString().isLength({ min: 8 }),
    body("rol").isIn(["administrador", "usuario"])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { nombre_usuario, contrasena, rol } = req.body;
    try {
      const saltRounds = Number(process.env.BCRYPT_ROUNDS || 10);
      const hashed = await bcrypt.hash(contrasena, saltRounds);
      const [result] = await pool.query(
        "INSERT INTO usuarios (nombre_usuario, contrasena, rol) VALUES (?, ?, ?)",
        [nombre_usuario, hashed, rol]
      );
      res.status(201).json({ id: result.insertId, nombre_usuario, rol });
    } catch (err) {
      console.error("Crear usuario:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

// Listar usuarios (admin)
router.get("/", verifyToken, requireRole("administrador"), async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, nombre_usuario, rol, created_at FROM usuarios");
    res.json(rows);
  } catch (err) {
    console.error("Listar usuarios:", err);
    res.status(500).json({ msg: "Error interno" });
  }
});

// Obtener usuario por id (admin)
router.get(
  "/:id",
  verifyToken,
  requireRole("administrador"),
  [param("id").isInt({ min: 1 })],
  async (req, res) => {
    const id = Number(req.params.id);
    try {
      const [rows] = await pool.query("SELECT id, nombre_usuario, rol, created_at FROM usuarios WHERE id = ?", [id]);
      if (rows.length === 0) return res.status(404).json({ msg: "No encontrado" });
      res.json(rows[0]);
    } catch (err) {
      console.error("Get user:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

// Actualizar (solo admin)
router.put(
  "/:id",
  verifyToken,
  requireRole("administrador"),
  [
    param("id").isInt({ min: 1 }),
    body("nombre_usuario").optional().isString().isLength({ min: 3, max: 100 }),
    body("contrasena").optional().isString().isLength({ min: 8 }),
    body("rol").optional().isIn(["administrador", "usuario"])
  ],
  async (req, res) => {
    const id = Number(req.params.id);
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { nombre_usuario, contrasena, rol } = req.body;
    try {
      const updates = [];
      const params = [];
      if (nombre_usuario) {
        updates.push("nombre_usuario = ?");
        params.push(nombre_usuario);
      }
      if (contrasena) {
        const saltRounds = Number(process.env.BCRYPT_ROUNDS || 10);
        const hashed = await bcrypt.hash(contrasena, saltRounds);
        updates.push("contrasena = ?");
        params.push(hashed);
      }
      if (rol) {
        updates.push("rol = ?");
        params.push(rol);
      }
      if (updates.length === 0) return res.status(400).json({ msg: "Nada que actualizar" });
      params.push(id);
      const sql = `UPDATE usuarios SET ${updates.join(", ")} WHERE id = ?`;
      await pool.query(sql, params);
      res.json({ msg: "Usuario actualizado" });
    } catch (err) {
      console.error("Actualizar usuario:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

// Eliminar usuario (solo admin)
router.delete(
  "/:id",
  verifyToken,
  requireRole("administrador"),
  [param("id").isInt({ min: 1 })],
  async (req, res) => {
    const id = Number(req.params.id);
    try {
      await pool.query("DELETE FROM usuarios WHERE id = ?", [id]);
      res.json({ msg: "Usuario eliminado" });
    } catch (err) {
      console.error("Eliminar usuario:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

export default router;
