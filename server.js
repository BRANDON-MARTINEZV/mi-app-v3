// server.js
import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

// Credenciales fijas
const credenciales = {
  admin: "1234",
  usuario: "abcd",
};

// 🔐 Login básico
app.post("/login", (req, res) => {
  try {
    const { usuario, clave } = req.body;
    if (!usuario || !clave)
      return res.status(400).json({ mensaje: "Faltan credenciales" });

    if (credenciales[usuario] && credenciales[usuario] === clave) {
      return res.status(200).json({ mensaje: "Acceso concedido", usuario });
    } else {
      return res.status(401).json({ mensaje: "Credenciales incorrectas" });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
});

// 📦 Ruta normal
app.get("/productos/:id", (req, res) => {
  const productos = {
    1: { id: 1, nombre: "Paracetamol 500mg" },
    2: { id: 2, nombre: "Alcohol en gel" },
  };

  const producto = productos[req.params.id];
  if (producto) return res.status(200).json(producto);
  else return res.status(404).json({ mensaje: "Producto no encontrado" });
});

// 🔒 Ruta protegida: solo el admin puede acceder
app.get("/admin", (req, res) => {
  const usuario = req.headers["x-usuario"]; // o token

  if (!usuario) return res.status(401).json({ mensaje: "No autenticado" });

  if (usuario !== "admin")
    return res
      .status(403)
      .json({ mensaje: "Acceso prohibido: no tienes permisos" });

  return res.status(200).json({ mensaje: "Bienvenido al panel de administrador" });
});

// Ruta no encontrada
app.use((req, res) => res.status(404).json({ mensaje: "Ruta no encontrada" }));

// Iniciar servidor
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));



