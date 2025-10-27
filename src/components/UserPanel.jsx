import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  FaImage, FaVideo, FaList, FaBox, FaEnvelope, FaUndo,
  FaSignOutAlt
} from 'react-icons/fa';
import './UserPanel.css';

/* ---------- === ADICIONES PARA MAPA (Leaflet) === ---------- */
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from 'leaflet';
import "leaflet/dist/leaflet.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});
/* ---------- === FIN ADICIONES MAPA === ---------- */

const UserPanel = ({ onLogout }) => {
  const [seccion, setSeccion] = useState('imagenes');
  const [mostrarMas, setMostrarMas] = useState(false);
  const [clima, setClima] = useState(null);
  const [medicamento, setMedicamento] = useState(null);
  const [busquedaMed, setBusquedaMed] = useState('');
  const [carrito, setCarrito] = useState([]);
  const [notificacion, setNotificacion] = useState(null);

  /* ====== ESTADOS DE PAGO SIMULADO ====== */
  const [showPagoModal, setShowPagoModal] = useState(false);
  const [pagoEstado, setPagoEstado] = useState('idle'); // 'idle' | 'processing' | 'success' | 'error'
  const [pagoForm, setPagoForm] = useState({
    nombre: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    direccion: ''
  });
  const [ultimoPedido, setUltimoPedido] = useState(null);

  const position = [19.2752, -99.0096];

  // ===== CLIMA =====
  useEffect(() => {
    const key = process.env.REACT_APP_OPENWEATHER_KEY || 'TU_API_KEY';
    fetch(`https://api.openweathermap.org/data/2.5/weather?q=Mexico&appid=${key}&units=metric&lang=es`)
      .then(res => res.json())
      .then(data => {
        if (data && data.main && data.weather) {
          setClima({
            temp: data.main.temp,
            desc: data.weather[0].description
          });
        }
      })
      .catch(err => console.error('Error al obtener clima:', err));
  }, []);

  // ===== BÚSQUEDA MEDICAMENTO =====
  const buscarMedicamento = async (nombre) => {
    if (!nombre || nombre.trim() === '') return;
    setMedicamento(null);
    try {
      const q = encodeURIComponent(nombre.trim());
      let res = await fetch(`https://api.fda.gov/drug/label.json?search=openfda.generic_name:${q}&limit=1`);
      let data = await res.json();
      if (!data.results || data.results.length === 0) {
        res = await fetch(`https://api.fda.gov/drug/label.json?search=openfda.brand_name:${q}&limit=1`);
        data = await res.json();
      }
      if (data.results && data.results.length > 0) {
        const info = data.results[0];
        setMedicamento({
          nombre: nombre,
          uso: info.indications_and_usage ? info.indications_and_usage[0] : 'No disponible',
          efectos: info.adverse_reactions ? info.adverse_reactions[0] : 'No disponible',
          genericos: info.openfda?.generic_name ? info.openfda.generic_name.join(', ') : 'No disponible',
          clasificacion: info.openfda?.pharm_class_epc?.join(', ')
                       || info.openfda?.pharm_class_cs?.join(', ')
                       || 'No disponible'
        });
      } else {
        setMedicamento({ nombre, uso: 'No encontrado', efectos: 'No encontrado', genericos: 'No encontrado', clasificacion: 'No encontrado' });
      }
    } catch (err) {
      console.error('Error en búsqueda de medicamento:', err);
      setMedicamento({ nombre, uso: 'Error', efectos: 'Error', genericos: '-', clasificacion: '-' });
    }
  };

  // ===== FUNCIONES CARRITO =====
  const mostrarNotificacion = (msg) => {
    setNotificacion(msg);
    setTimeout(() => setNotificacion(null), 2000);
  };

  const agregarAlCarrito = (producto) => {
    setCarrito(prev => {
      const existente = prev.find(item => item.id === producto.id);
      if (existente) {
        return prev.map(item =>
          item.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
    mostrarNotificacion(`"${producto.nombre}" agregado al carrito`);
  };

  const eliminarDelCarrito = (id) => {
    setCarrito(prev => prev.filter(item => item.id !== id));
  };

  const cambiarCantidad = (id, cantidad) => {
    if (!Number.isInteger(cantidad) || cantidad < 1) return;
    setCarrito(prev => prev.map(item =>
      item.id === id ? { ...item, cantidad } : item
    ));
  };

  // ===== FUNCIONES PAGO SIMULADO =====

  // Validación básica del formulario de pago (frontend-only)
  const validarDatosPago = () => {
    const { nombre, cardNumber, expiry, cvv } = pagoForm;
    if (!nombre.trim()) return { ok: false, msg: 'Ingresa el nombre del titular.' };

    const onlyDigits = (s) => /^\d+$/.test(s);
    const cleanCard = cardNumber.replace(/\s+/g, '');
    if (!onlyDigits(cleanCard) || (cleanCard.length !== 16 && cleanCard.length !== 15)) {
      return { ok: false, msg: 'Número de tarjeta inválido. Debe tener 15 o 16 dígitos (esto es una simulación).' };
    }

    // expiry en formato MM/YY o MM/YYYY
    const expMatch = expiry.match(/^(\d{1,2})\/(\d{2}|\d{4})$/);
    if (!expMatch) return { ok: false, msg: 'Fecha de expiración inválida. Usa MM/YY.' };
    const mm = parseInt(expMatch[1], 10);
    const yy = parseInt(expMatch[2].length === 2 ? '20' + expMatch[2] : expMatch[2], 10);
    if (mm < 1 || mm > 12) return { ok: false, msg: 'Mes de expiración inválido.' };
    // comparar con fecha actual
    const now = new Date();
    const expDate = new Date(yy, mm - 1, 1);
    if (expDate < new Date(now.getFullYear(), now.getMonth(), 1)) return { ok: false, msg: 'Tarjeta expirada.' };

    if (!onlyDigits(cvv) || !(cvv.length === 3 || cvv.length === 4)) return { ok: false, msg: 'CVV inválido.' };

    if (carrito.length === 0) return { ok: false, msg: 'El carrito está vacío.' };

    return { ok: true };
  };

  // Iniciar pago simulado
const iniciarPagoSimulado = async () => {
  const v = validarDatosPago();
  if (!v.ok) {
    setPagoEstado('error');
    mostrarNotificacion(v.msg);
    return;
  }

  setPagoEstado('processing');

  // simulación: "procesamiento"
  setTimeout(async () => {
    const exito = Math.random() < 0.9;
    if (exito) {
      setPagoEstado('success');
      const orderId = 'FT-' + Date.now().toString(36).slice(-8).toUpperCase();
      const nuevoPedido = {
        id: orderId,
        fecha: new Date().toLocaleString(),
        total: carrito.reduce((acc, it) => acc + (it.precio * it.cantidad), 0),
        items: carrito
      };
      setUltimoPedido(nuevoPedido);
      mostrarNotificacion(`Pago aceptado — Orden ${orderId}`);

      // 🔹 Enviar pedido al backend real (MySQL)
      try {
        await fetch("http://localhost:3001/api/pedidos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cliente: pagoForm.nombre || "Cliente sin nombre",
            total: nuevoPedido.total,
            fecha: new Date().toISOString().slice(0, 19).replace("T", " ")
          })
        });
        console.log("✅ Pedido guardado en la base de datos");
      } catch (error) {
        console.error("❌ Error al guardar el pedido:", error);
      }

      // limpiar carrito
      setCarrito([]);
      setTimeout(() => {
        setShowPagoModal(false);
        setPagoEstado('idle');
        setPagoForm({ nombre: '', cardNumber: '', expiry: '', cvv: '', direccion: '' });
      }, 1400);
    } else {
      setPagoEstado('error');
      mostrarNotificacion('Pago fallido. Intenta otra tarjeta (esto es una simulación).');
    }
  }, 1500);
};
  const total = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  // ===== RENDER CONTENIDO =====
  const renderContenido = () => {
    switch (seccion) {

      case 'imagenes':
        const productos = [
          { id: 1, nombre: 'Tapabocas KN95', img: 'imagen1.jpg', precio: 20 },
          { id: 2, nombre: 'Paracetamol', img: 'imagen2.jpg', precio: 35 },
          { id: 3, nombre: 'Xl-3 Extra', img: 'imagen3.jpg', precio: 45 },
          { id: 4, nombre: 'Bio Electro', img: 'imagen4.jpg', precio: 15 },
          { id: 5, nombre: 'Tylex', img: 'imagen5.jpg', precio: 50 },
          { id: 6, nombre: 'Sedalmerk', img: 'imagen6.jpg', precio: 10 },
          { id: 7, nombre: 'Aspirina', img: 'imagen7.jpg', precio: 50 },
          { id: 8, nombre: 'Voltaren', img: 'imagen8.png', precio: 10 },
          { id: 9, nombre: 'Valsartan', img: 'imagen9.jpg', precio: 20 },
          { id: 10, nombre: 'Nolotin', img: 'imagen10.webp', precio: 50 },
          { id: 11, nombre: 'Advil', img: 'imagen11.png', precio: 30 },
          { id: 12, nombre: 'Paracetamol (LCH)', img: 'imagen12.jpg', precio: 15 },
          { id: 13, nombre: 'Antiflu-Des', img: 'imagen13.png', precio: 5 },
          { id: 14, nombre: 'Azitromicina', img: 'imagen14.png', precio: 30 },
          { id: 15, nombre: 'Tempra-Forte', img: 'imagen15.png', precio: 10 },
        ];

        return (
          <motion.div key="imagenes" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2>Productos Disponibles</h2>

            <ul className="lista-imagenes">
              {productos.map((prod) => (
                <li key={prod.id} className="producto-item">
                  <img src={prod.img} alt={prod.nombre} className="imagen" />
                  <div style={{ width: '100%', display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                    <span style={{ fontWeight: 700 }}>${prod.precio}</span>
                    <button className="btn-carrito" onClick={() => agregarAlCarrito(prod)}>
                      Agregar al carrito
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Notificación */}
            {notificacion && <div className="notificacion">{notificacion}</div>}

            {/* Carrito */}
            <div className="carrito" style={{ marginTop: 20 }}>
              <h3>Carrito de Compras:</h3>
              {carrito.length === 0 ? (
                <p>El carrito está vacío</p>
              ) : (
                <>
                  <ul>
                    {carrito.map((item) => (
                      <li key={item.id} className="carrito-item">
                        <img src={item.img} alt={item.nombre} className="mini-img"/>
                        <span style={{ flex: 1 }}>{item.nombre}</span>
                        <input
                          type="number"
                          min="1"
                          value={item.cantidad}
                          onChange={(e) => {
                            const v = parseInt(e.target.value || '0', 10);
                            cambiarCantidad(item.id, isNaN(v) ? 1 : v);
                          }}
                          className="cantidad-input"
                        />
                        <span style={{ minWidth: 80, textAlign: 'right' }}>${item.precio * item.cantidad}</span>
                        <button className="btn-eliminar" onClick={() => eliminarDelCarrito(item.id)}>Eliminar</button>
                      </li>
                    ))}
                  </ul>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                    <h4>Total estimado: <strong>${total}</strong></h4>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn-secondary" onClick={() => { setCarrito([]); mostrarNotificacion('Carrito vaciado'); }}>Vaciar carrito</button>
                      <button className="btn-primary" onClick={() => { setShowPagoModal(true); setPagoEstado('idle'); }}>Pagar</button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Si hay último pedido, mostrar resumen breve */}
            {ultimoPedido && (
              <div className="tarjeta" style={{ marginTop: 16 }}>
                <h4>Última orden: {ultimoPedido.id}</h4>
                <p>Fecha: {ultimoPedido.fecha}</p>
                <p>Total: ${ultimoPedido.total}</p>
                <small>Gracias por su compra (simulada).</small>
              </div>
            )}
          </motion.div>
        );

      case 'videos':
        return (
          <motion.div key="videos" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2>Video Promocional</h2>
            <video controls width="100%">
              <source src="video_farma-tec.mp4" type="video/mp4" />
            </video>
            <audio controls>
              <source src="California Love (Original Version).mp3" type="audio/mp3" />
            </audio>
          </motion.div>
        );

case 'listas':
  return (
    <motion.div key="listas" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <h2>🌟 Productos Recomendados</h2>
      <p>
        Estos productos son seleccionados por su eficacia, demanda y satisfacción de nuestros clientes.
        Todos cuentan con garantía de calidad y respaldo médico.
      </p>

      <ul className="lista-estetica">
        <li>💊 <strong>Paracetamol 500mg</strong> — Analgésico y antipirético de uso común.</li>
        <li>🧴 <strong>Alcohol etílico 70%</strong> — Ideal para desinfección de manos y superficies.</li>
        <li>🧪 <strong>Jarabe para la tos infantil</strong> — Alivia la tos seca y mejora el descanso.</li>
        <li>🩹 <strong>Curitas adhesivas</strong> — Protección práctica para pequeñas heridas.</li>
        <li>🦠 <strong>Vitamina C 1000mg</strong> — Refuerza el sistema inmune y combate el cansancio.</li>
        <li>🫀 <strong>Omega 3</strong> — Apoya la salud cardiovascular y cerebral.</li>
      </ul>

      <h3>🧠 Consejos Farmacéuticos</h3>
      <ol className="lista-estetica">
        <li>Evita automedicarte. Consulta siempre a tu médico o farmacéutico.</li>
        <li>Lee cuidadosamente las etiquetas y fechas de caducidad.</li>
        <li>No mezcles medicamentos sin supervisión médica.</li>
        <li>Guarda los productos en lugares frescos y secos.</li>
      </ol>

      <p
        onClick={() => setMostrarMas(!mostrarMas)}
        className="toggle-ver-mas"
      >
        {mostrarMas ? 'Ver menos ▲' : 'Ver más ▼'}
      </p>

      {mostrarMas && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <h3>💸 Promociones del mes</h3>
          <ul className="lista-estetica">
            <li>🧼 Gel antibacterial (x3) — <strong>2x1</strong> en presentación familiar.</li>
            <li>🩺 Termómetro digital — 10% de descuento.</li>
            <li>😷 Mascarillas N95 — Paquete de 10 con envío gratis.</li>
            <li>💧 Solución salina — 20% off en compra de 3 unidades.</li>
          </ul>

          <h3>🧴 Nuevos lanzamientos</h3>
          <ul className="lista-estetica">
            <li>🌿 <strong>Pomada Natural Relax</strong> — Antiinflamatorio con ingredientes orgánicos.</li>
            <li>💤 <strong>Melatonina Plus</strong> — Suplemento natural para el descanso.</li>
            <li>🦷 <strong>Enjuague Bucal Herbal</strong> — Previene caries y refresca el aliento.</li>
          </ul>
        </motion.div>
      )}
    </motion.div>
  );

case 'contenedores':
  return (
    <motion.div key="contenedores" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <h2>💊 Información sobre Medicamentos</h2>
      <p>
        En esta sección puedes conocer más sobre los medicamentos disponibles, sus usos, efectos y clasificación.
      </p>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Buscar medicamento (ej: ibuprofen)"
          value={busquedaMed}
          onChange={(e) => setBusquedaMed(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') buscarMedicamento(busquedaMed); }}
          style={{ padding: '8px', width: '70%', marginRight: 8 }}
        />
        <button onClick={() => buscarMedicamento(busquedaMed)} style={{ padding: '8px 12px' }}>
          Buscar
        </button>
      </div>

      {medicamento && (
        <motion.div className="tarjeta" whileHover={{ scale: 1.02 }}>
          <h3>{medicamento.nombre}</h3>
          <p><strong>Clasificación:</strong> {medicamento.clasificacion}</p>
          <p><strong>Genéricos:</strong> {medicamento.genericos}</p>
          <p><strong>Uso:</strong> {medicamento.uso}</p>
          <p><strong>Efectos secundarios:</strong> {medicamento.efectos}</p>
        </motion.div>
      )}

      <div className="tarjetas-contenedor" style={{ marginTop: 18 }}>
        <motion.div className="tarjeta" whileHover={{ scale: 1.02 }}>
          <h3>🧪 ¿Qué son los medicamentos?</h3>
          <p>
            Son sustancias químicas utilizadas para prevenir, tratar o curar enfermedades.
            Pueden ser naturales, semisintéticos o totalmente sintéticos.
          </p>
        </motion.div>

        <motion.div className="tarjeta" whileHover={{ scale: 1.02 }}>
          <h3>📂 Clasificación de medicamentos</h3>
          <ul>
            <li><strong>Por su uso:</strong> Analgésicos, antibióticos, antihistamínicos, antivirales, antidepresivos.</li>
            <li><strong>Por su vía de administración:</strong> Oral, inyectable, tópica, oftálmica, nasal, rectal.</li>
            <li><strong>Por su disponibilidad:</strong> De venta libre o con receta médica.</li>
          </ul>
        </motion.div>

        <motion.div className="tarjeta" whileHover={{ scale: 1.02 }}>
          <h3>⚠️ Uso responsable</h3>
          <ul>
            <li>No automedicarse ni modificar dosis sin indicación médica.</li>
            <li>Consultar a un especialista si se presentan efectos secundarios.</li>
            <li>Verificar siempre la fecha de caducidad antes de consumir.</li>
            <li>Almacenar lejos de la luz directa y la humedad.</li>
          </ul>
        </motion.div>

        <motion.div className="tarjeta" whileHover={{ scale: 1.02 }}>
          <h3>💡 Datos curiosos</h3>
          <ul>
            <li>El primer antibiótico descubierto fue la <strong>penicilina</strong> en 1928.</li>
            <li>Los medicamentos genéricos tienen el mismo principio activo que los de marca.</li>
            <li>Más del 50% de los medicamentos provienen de compuestos naturales.</li>
          </ul>
        </motion.div>
      </div>
    </motion.div>
  );


      case 'contacto':
        return (
          <motion.div key="contacto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="contacto">
            <h2>📞 Contacto de la Farmacia</h2>
            <p>Bienvenido a la sección de contacto de nuestra farmacia. Aquí podrás encontrar los detalles sobre cómo ponerte en contacto con nosotros.</p>

            <div className="contacto-info">
              <h3>📍 Información de la Empresa</h3>
              <ul>
                <li><strong>Nombre:</strong> Farma-Tec</li>
                <li><strong>Dirección:</strong> Av Estanislao Ramírez Ruiz 301,<br />Amp. Selene, Tláhuac, 13420 Ciudad de México, CDMX</li>
                <li><strong>Correo Electrónico:</strong> <a href="mailto:farma-tec@gmail.com">farma-tec@gmail.com</a></li>
                <li><strong>Teléfono:</strong> <a href="tel:+525589785474">+52 55-89-78-54-74</a></li>
              </ul>

              <h3>🕐 Horario de Atención</h3>
              <p>De <strong>lunes a viernes</strong>, de <strong>9:00 AM a 6:00 PM</strong>.<br />
                <strong>Sábados</strong> de <strong>10:00 AM a 2:00 PM</strong>.</p>
            </div>

            <h3>📍 Ubicación</h3>
            <div style={{ height: 320, width: '100%', borderRadius: 8, overflow: 'hidden', marginTop: 8 }}>
              <MapContainer center={position} zoom={15} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
                />
                <Marker position={position}>
                  <Popup>
                    Farma-Tec <br /> Av Estanislao Ramírez Ruiz 301
                  </Popup>
                </Marker>
              </MapContainer>
            </div>
          </motion.div>
        );

      case 'devoluciones':
        return (
          <motion.div key="devoluciones" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="devoluciones">
            <h2>📦 Formulario de Devolución de Producto</h2>
            <p>Por favor, completa el siguiente formulario para iniciar el proceso de devolución:</p>

            <form className="formulario-devolucion">
              <label>
                Nombre completo:
                <input type="text" placeholder="Ej. Juan Pérez" required />
              </label>

              <label>
                Correo electrónico:
                <input type="email" placeholder="Ej. juan@example.com" required />
              </label>

              <label>
                Producto a devolver:
                <input type="text" placeholder="Nombre del producto" required />
              </label>

              <label>
                Fecha de compra:
                <input type="date" required />
              </label>

              <label>
                Motivo de la devolución:
                <textarea placeholder="Describe el motivo..." rows="4" required></textarea>
              </label>

              <label>
                Evidencia (foto del producto, ticket, etc.):
                <input type="file" accept="image/*,.pdf" />
              </label>

              <button type="submit">Enviar solicitud</button>
            </form>

            <audio autoPlay loop>
              <source src="Write this down 2pac,The notorious,Biggie,Snoop dogg,Ice cube.mp3" type="audio/mpeg" />
            </audio>
          </motion.div>
        );

      default:
        return <p>Sección no encontrada</p>;
    }
  };

  return (
    <div className="contenedor">
      <div className="menu-lateral">
        <h1>Farma-Tec</h1>
        <img src="/logo.jpg" alt="Logo Farma-Tec" className="logo-farmatec" />
        <nav className="menu-farmacia">
          <ul>
            <motion.li whileHover={{ scale: 1.05 }}><button onClick={() => setSeccion('imagenes')}><FaImage /> Productos</button></motion.li>
            <motion.li whileHover={{ scale: 1.05 }}><button onClick={() => setSeccion('videos')}><FaVideo /> Quienes somos</button></motion.li>
            <motion.li whileHover={{ scale: 1.05 }}><button onClick={() => setSeccion('listas')}><FaList /> Productos Recomendados</button></motion.li>
            <motion.li whileHover={{ scale: 1.05 }}><button onClick={() => setSeccion('contenedores')}><FaBox /> Informacion sobre los Medicamentos</button></motion.li>
            <motion.li whileHover={{ scale: 1.05 }}><button onClick={() => setSeccion('contacto')}><FaEnvelope /> Contacto</button></motion.li>
            <motion.li whileHover={{ scale: 1.05 }}><button onClick={() => setSeccion('devoluciones')}><FaUndo /> Devoluciones</button></motion.li>
            <motion.li whileHover={{ scale: 1.05 }}><button onClick={onLogout}><FaSignOutAlt /> Cerrar sesión</button></motion.li>
          </ul>
        </nav>
      </div>

      <div className="contenido">
        {renderContenido()}
      </div>

      {/* ====== MODAL DE PAGO SIMULADO ====== */}
      {showPagoModal && (
        <div className="modal-backdrop" onClick={() => { if (pagoEstado !== 'processing') setShowPagoModal(false); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Pagar - Resumen</h3>

            <div style={{ marginBottom: 8 }}>
              <strong>Items:</strong> {carrito.length} — Total: <strong>${total}</strong>
            </div>

            <div className="form-pago">
              <label>Nombre en tarjeta
                <input value={pagoForm.nombre} onChange={(e) => setPagoForm({...pagoForm, nombre: e.target.value})} placeholder="Nombre completo" />
              </label>

              <label>Número de tarjeta
                <input value={pagoForm.cardNumber} onChange={(e) => setPagoForm({...pagoForm, cardNumber: e.target.value})} placeholder="1234 5678 9012 3456" />
              </label>

              <div style={{ display: 'flex', gap: 8 }}>
                <label>Expiración (MM/YY)
                  <input value={pagoForm.expiry} onChange={(e) => setPagoForm({...pagoForm, expiry: e.target.value})} placeholder="MM/YY" />
                </label>

                <label>CVV
                  <input value={pagoForm.cvv} onChange={(e) => setPagoForm({...pagoForm, cvv: e.target.value})} placeholder="123" />
                </label>
              </div>

              <label>Dirección (opcional)
                <input value={pagoForm.direccion} onChange={(e) => setPagoForm({...pagoForm, direccion: e.target.value})} placeholder="Calle, número, ciudad" />
              </label>
            </div>

            <div style={{ marginTop: 12, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn-secondary" onClick={() => { if (pagoEstado !== 'processing') setShowPagoModal(false); }}>Cancelar</button>

              <button
                className="btn-primary"
                onClick={iniciarPagoSimulado}
                disabled={pagoEstado === 'processing'}
              >
                {pagoEstado === 'processing' ? 'Procesando...' : 'Pagar ahora'}
              </button>
            </div>

            {pagoEstado === 'success' && ultimoPedido && (
              <div style={{ marginTop: 12, background: '#eef9f0', padding: 10, borderRadius: 8 }}>
                <strong>Pago aprobado</strong>
                <div>Orden: {ultimoPedido.id}</div>
                <div>Total: ${ultimoPedido.total}</div>
              </div>
            )}

            {pagoEstado === 'error' && (
              <div style={{ marginTop: 12, background: '#feecec', padding: 10, borderRadius: 8, color: '#9b1c1c' }}>
                <strong>Error en el pago (simulado). Intenta con otros datos.</strong>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserPanel;
