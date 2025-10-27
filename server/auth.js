// middleware/auth.js
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "REDACTED_SECRET";

export const getTokenFromReq = (req) => {
  // Prefer Authorization header, fallback to cookie 'token'
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.split(" ")[1];
  }
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }
  return null;
};

export const verifyToken = (req, res, next) => {
  const token = getTokenFromReq(req);
  if (!token) return res.status(401).json({ msg: "No autorizado - token faltante" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    // Attach minimal user info
    req.user = { id: payload.id, rol: payload.rol, nombre_usuario: payload.nombre_usuario };
    next();
  } catch (err) {
    return res.status(401).json({ msg: "Token inválido o expirado" });
  }
};

export const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ msg: "No autorizado" });
    if (req.user.rol !== role) return res.status(403).json({ msg: "Acceso denegado" });
    next();
  };
};
