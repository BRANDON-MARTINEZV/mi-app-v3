// routes/auth.js
import express from "express";
import pool from "../db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { body, validationResult } from "express-validator";
dotenv.config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "REDACTED_SECRET";
const JWT_EXPIRES = process.env.JWT_EXPIRES || "2h";
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true"; // set true in prod with https

// Login: recibe { nombre_usuario, contrasena }
router.post(
  "/login",
  [
    body("nombre_usuario").isString().trim().notEmpty(),
    body("contrasena").isString().notEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { nombre_usuario, contrasena } = req.body;
    try {
      const [rows] = await pool.query(
        "SELECT id, nombre_usuario, contrasena, rol FROM usuarios WHERE nombre_usuario = ?",
        [nombre_usuario]
      );
      if (rows.length === 0) {
        return res.status(401).json({ msg: "Usuario o contraseña incorrectos" });
      }
      const user = rows[0];
      const match = await bcrypt.compare(contrasena, user.contrasena);
      if (!match) return res.status(401).json({ msg: "Usuario o contraseña incorrectos" });

      const token = jwt.sign(
        { id: user.id, rol: user.rol, nombre_usuario: user.nombre_usuario },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES }
      );

      // Set cookie httpOnly (safer than localStorage)
      res.cookie("token", token, {
        httpOnly: true,
        secure: COOKIE_SECURE,
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 2 // 2 hours
      });

      // Return minimal user info (no password)
      res.json({ id: user.id, nombre_usuario: user.nombre_usuario, rol: user.rol });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ msg: "Error interno" });
    }
  }
);

// Logout: borra cookie
router.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ msg: "Sesión cerrada" });
});

// Me: devuelve info del usuario si el token es válido (usa middleware en server)
router.get("/me", async (req, res) => {
  // verify token manually to avoid circular import of middleware
  const token = req.cookies?.token || (req.headers.authorization && req.headers.authorization.split(" ")[1]);
  if (!token) return res.status(401).json({ msg: "No autorizado" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    // opcional: consultar DB para obtener info más reciente
    res.json({ id: payload.id, nombre_usuario: payload.nombre_usuario, rol: payload.rol });
  } catch (err) {
    return res.status(401).json({ msg: "Token inválido" });
  }
});

export default router;
