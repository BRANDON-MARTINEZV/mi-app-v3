import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login";
import AdminPanel from "./components/AdminPanel";
import "./index.css";

function App() {
  const [usuario, setUsuario] = useState(() => localStorage.getItem("usuario"));
  const [rol, setRol] = useState(() => localStorage.getItem("rol"));
  const [temaOscuro, setTemaOscuro] = useState(() => localStorage.getItem("tema") === "oscuro");

  // Cambiar modo oscuro / claro
  useEffect(() => {
    document.body.className = temaOscuro ? "dark" : "";
    localStorage.setItem("tema", temaOscuro ? "oscuro" : "claro");
  }, [temaOscuro]);

  const toggleTema = () => setTemaOscuro((prev) => !prev);

  // Guardar usuario y rol tras login
  const handleLogin = (user, rolUsuario) => {
    setUsuario(user);
    setRol(rolUsuario);
    localStorage.setItem("usuario", user);
    localStorage.setItem("rol", rolUsuario);
  };

  // Cerrar sesión
  const handleLogout = () => {
    localStorage.removeItem("usuario");
    localStorage.removeItem("rol");
    setUsuario(null);
    setRol(null);
  };

  return (
    <Router>
      <button onClick={toggleTema} className="boton-tema">
        {temaOscuro ? "Modo Claro" : "Modo Oscuro"}
      </button>

      <Routes>

        <Route path="/login" element={<Login onLogin={handleLogin} />} />

       
        <Route
          path="/admin"
          element={
            usuario && rol === "administrador" ? (
              <AdminPanel usuario={usuario} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        <Route
          path="/"
          element={
            usuario && rol === "administrador" ? (
              <Navigate to="/admin" />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
