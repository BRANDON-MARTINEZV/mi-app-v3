// routes/productos.js
import express from "express";
import pool from "../db.js";
import { body, param, validationResult, query } from "express-validator";
import { verifyToken, requireRole } from "../middleware/auth.js";

const router = express.Router();

// Crear producto (admin)
router.post(
  "/",
  verifyToken,
  requireRole("administrador"),
  [
    body("nombre").isString().isLength({ min: 1, max: 150 }),
    body("descripcion").optional().isString().isLength({ max: 1000 }),
    body("precio").isFloat({ min: 0 }),
    body("stock").isInt({ min: 0 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { nombre, descripcion = null, precio, stock } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO productos (nombre, descripcion, precio, stock) VALUES (?, ?, ?, ?)",
        [nombre, descripcion, precio, stock]
      );
      res.status(201).json({ id: result.insertId, nombre, precio, stock });
    } catch (err) {
      console.error("Crear producto:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

// Listar productos con paginación opcional
router.get(
  "/",
  [
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("page").optional().isInt({ min: 1 })
  ],
  async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const page = Number(req.query.page) || 1;
    const offset = (page - 1) * limit;
    try {
      const [rows] = await pool.query("SELECT id, nombre, descripcion, precio, stock FROM productos LIMIT ? OFFSET ?", [
        limit,
        offset
      ]);
      res.json({ page, limit, data: rows });
    } catch (err) {
      console.error("Listar productos:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

// Obtener producto por id
router.get(
  "/:id",
  [param("id").isInt({ min: 1 })],
  async (req, res) => {
    const id = Number(req.params.id);
    try {
      const [rows] = await pool.query("SELECT id, nombre, descripcion, precio, stock FROM productos WHERE id = ?", [id]);
      if (rows.length === 0) return res.status(404).json({ msg: "No encontrado" });
      res.json(rows[0]);
    } catch (err) {
      console.error("Get producto:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

// Actualizar producto (admin)
router.put(
  "/:id",
  verifyToken,
  requireRole("administrador"),
  [
    param("id").isInt({ min: 1 }),
    body("nombre").optional().isString().isLength({ min: 1, max: 150 }),
    body("descripcion").optional().isString().isLength({ max: 1000 }),
    body("precio").optional().isFloat({ min: 0 }),
    body("stock").optional().isInt({ min: 0 })
  ],
  async (req, res) => {
    const id = Number(req.params.id);
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const updates = [];
    const params = [];
    const { nombre, descripcion, precio, stock } = req.body;
    if (nombre !== undefined) { updates.push("nombre = ?"); params.push(nombre); }
    if (descripcion !== undefined) { updates.push("descripcion = ?"); params.push(descripcion); }
    if (precio !== undefined) { updates.push("precio = ?"); params.push(precio); }
    if (stock !== undefined) { updates.push("stock = ?"); params.push(stock); }

    if (updates.length === 0) return res.status(400).json({ msg: "Nada que actualizar" });

    params.push(id);
    const sql = `UPDATE productos SET ${updates.join(", ")} WHERE id = ?`;
    try {
      await pool.query(sql, params);
      res.json({ msg: "Producto actualizado" });
    } catch (err) {
      console.error("Actualizar producto:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

// Eliminar producto (admin)
router.delete(
  "/:id",
  verifyToken,
  requireRole("administrador"),
  [param("id").isInt({ min: 1 })],
  async (req, res) => {
    const id = Number(req.params.id);
    try {
      await pool.query("DELETE FROM productos WHERE id = ?", [id]);
      res.json({ msg: "Producto eliminado" });
    } catch (err) {
      console.error("Eliminar producto:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

export default router;
