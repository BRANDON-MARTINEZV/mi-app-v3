// routes/pedidos.js
import express from "express";
import pool from "../db.js";
import { body, param, validationResult } from "express-validator";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();

// Crear pedido (usuario autenticado)
router.post(
  "/",
  verifyToken,
  [
    body("cliente_id").isInt({ min: 1 }),
    body("items").isArray({ min: 1 }),
    body("items.*.producto_id").isInt({ min: 1 }),
    body("items.*.cantidad").isInt({ min: 1 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { cliente_id, items } = req.body;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [r] = await conn.query("INSERT INTO pedidos (cliente_id, estado, creado_en) VALUES (?, 'pendiente', NOW())", [
        cliente_id
      ]);
      const pedidoId = r.insertId;

      for (const it of items) {
        await conn.query("INSERT INTO pedido_items (pedido_id, producto_id, cantidad) VALUES (?, ?, ?)", [
          pedidoId,
          it.producto_id,
          it.cantidad
        ]);
      }

      await conn.commit();
      res.status(201).json({ id: pedidoId });
    } catch (err) {
      await conn.rollback();
      console.error("Crear pedido:", err);
      res.status(500).json({ msg: "Error interno" });
    } finally {
      conn.release();
    }
  }
);

// Obtener pedidos de un usuario (propio o admin)
router.get("/cliente/:clienteId", verifyToken, [param("clienteId").isInt({ min: 1 })], async (req, res) => {
  const clienteId = Number(req.params.clienteId);
  // Si no es admin y consulta otro cliente -> denegar
  if (req.user.rol !== "administrador" && req.user.id !== clienteId) {
    return res.status(403).json({ msg: "Acceso denegado" });
  }
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.cliente_id, p.estado, p.creado_en,
        (SELECT COUNT(*) FROM pedido_items pi WHERE pi.pedido_id = p.id) AS items_count
       FROM pedidos p WHERE p.cliente_id = ? ORDER BY p.creado_en DESC`,
      [clienteId]
    );
    res.json(rows);
  } catch (err) {
    console.error("Get pedidos:", err);
    res.status(500).json({ msg: "Error interno" });
  }
});

export default router;
