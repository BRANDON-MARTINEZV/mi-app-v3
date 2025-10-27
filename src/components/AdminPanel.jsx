import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import "./AdminPanel.css";

const AdminPanel = ({ usuario, onLogout }) => {
  const [usuarios, setUsuarios] = useState([]);
  const [productos, setProductos] = useState([]);
  const [nuevoUsuario, setNuevoUsuario] = useState({
    nombre_usuario: "",
    contrasena: "",
    rol: "usuario",
  });
  const [nuevoProducto, setNuevoProducto] = useState({
    nombre: "",
    descripcion: "",
    precio: 0,
    imagen: "",
    stock: 0,
  });

  // ====== Cargar datos desde backend ======
  const cargarDatos = async () => {
    const resUsuarios = await fetch("http://localhost:3001/api/usuarios");
    const resProductos = await fetch("http://localhost:3001/api/productos");
    setUsuarios(await resUsuarios.json());
    setProductos(await resProductos.json());
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // ====== CRUD USUARIOS ======
  const crearUsuario = async () => {
    await fetch("http://localhost:3001/api/usuarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevoUsuario),
    });
    setNuevoUsuario({ nombre_usuario: "", contrasena: "", rol: "usuario" });
    cargarDatos();
  };

  const eliminarUsuario = async (id) => {
    await fetch(`http://localhost:3001/api/usuarios/${id}`, { method: "DELETE" });
    cargarDatos();
  };

  // ====== CRUD PRODUCTOS ======
  const crearProducto = async () => {
    await fetch("http://localhost:3001/api/productos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevoProducto),
    });
    setNuevoProducto({ nombre: "", descripcion: "", precio: 0, imagen: "", stock: 0 });
    cargarDatos();
  };

  const eliminarProducto = async (id) => {
    await fetch(`http://localhost:3001/api/productos/${id}`, { method: "DELETE" });
    cargarDatos();
  };

  return (
    <motion.div
      className="admin-container"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <header className="admin-header">
        <h1>Panel de Administración — FarmaTec</h1>
        <div>
          <strong>👋 Bienvenido, {usuario}</strong>
          <button onClick={onLogout}>Cerrar sesión</button>
        </div>
      </header>

      <section className="admin-seccion">
        <h2>👥 Usuarios</h2>
        <div className="formulario">
          <input
            placeholder="Usuario"
            value={nuevoUsuario.nombre_usuario}
            onChange={(e) =>
              setNuevoUsuario({ ...nuevoUsuario, nombre_usuario: e.target.value })
            }
          />
          <input
            placeholder="Contraseña"
            value={nuevoUsuario.contrasena}
            onChange={(e) =>
              setNuevoUsuario({ ...nuevoUsuario, contrasena: e.target.value })
            }
          />
          <select
            value={nuevoUsuario.rol}
            onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, rol: e.target.value })}
          >
            <option value="usuario">Usuario</option>
            <option value="administrador">Administrador</option>
          </select>
          <button onClick={crearUsuario}>Agregar</button>
        </div>

        <ul>
          {usuarios.map((u) => (
            <li key={u.id}>
              {u.nombre_usuario} — {u.rol}
              <button className="btn-eliminar" onClick={() => eliminarUsuario(u.id)}>
                🗑️
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="admin-seccion">
        <h2>💊 Productos</h2>
        <div className="formulario">
          <input
            placeholder="Nombre"
            value={nuevoProducto.nombre}
            onChange={(e) =>
              setNuevoProducto({ ...nuevoProducto, nombre: e.target.value })
            }
          />
          <input
            placeholder="Precio"
            type="number"
            value={nuevoProducto.precio}
            onChange={(e) =>
              setNuevoProducto({ ...nuevoProducto, precio: e.target.value })
            }
          />
          <input
            placeholder="Stock"
            type="number"
            value={nuevoProducto.stock}
            onChange={(e) =>
              setNuevoProducto({ ...nuevoProducto, stock: e.target.value })
            }
          />
          <button onClick={crearProducto}>Agregar</button>
        </div>

        <ul>
          {productos.map((p) => (
            <li key={p.id}>
              {p.nombre} — ${p.precio} — Stock: {p.stock}
              <button className="btn-eliminar" onClick={() => eliminarProducto(p.id)}>
                🗑️
              </button>
            </li>
          ))}
        </ul>
      </section>
    </motion.div>
  );
};

export default AdminPanel;
