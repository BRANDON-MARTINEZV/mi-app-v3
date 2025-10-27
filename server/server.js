// server.js
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
dotenv.config();

import authRoutes from "./routes/auth.js";
import usuariosRoutes from "./routes/usuarios.js";
import productosRoutes from "./routes/productos.js";
import pedidosRoutes from "./routes/pedidos.js";

const app = express();

app.use(helmet());
app.use(express.json({ limit: "1mb" })); // limitar tamaño
app.use(cookieParser());

// CORS: restringir origenes mediante env
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000").split(",");
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true
  })
);

// Rutas
app.use("/api/auth", authRoutes);
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/productos", productosRoutes);
app.use("/api/pedidos", pedidosRoutes);

// Health
app.get("/health", (req, res) => res.json({ ok: true, now: new Date().toISOString() }));

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => console.log(`API escuchando en puerto ${PORT}`));
