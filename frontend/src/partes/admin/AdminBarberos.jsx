import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../../config';

const SEDES = ['Parque Chas', 'Villa Urquiza'];

// Días en el orden en que se muestran (lunes primero). numero: 0 = domingo ... 6 = sábado, como en la base
const DIAS = [
  { numero: 1, nombre: 'Lunes' },
  { numero: 2, nombre: 'Martes' },
  { numero: 3, nombre: 'Miércoles' },
  { numero: 4, nombre: 'Jueves' },
  { numero: 5, nombre: 'Viernes' },
  { numero: 6, nombre: 'Sábado' },
  { numero: 0, nombre: 'Domingo' },
];

// Opciones de hora para los select: de 08:00 a 21:00 cada 30 minutos
const HORAS = [];
for (let m = 8 * 60; m <= 21 * 60; m += 30) {
  HORAS.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
}

function AdminBarberos() {
  const { token } = useSelector((state) => state.auth);

  const [barberos, setBarberos] = useState([]);
  const [recarga, setRecarga] = useState(0);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [mostrarNuevo, setMostrarNuevo] = useState(false);

  // Configuración de la barbería
  const [dias, setDias] = useState([]);
  const [almuerzo, setAlmuerzo] = useState(false);
  const [almuerzoDesde, setAlmuerzoDesde] = useState('13:00');
  const [almuerzoHasta, setAlmuerzoHasta] = useState('14:00');
  const [mensajeConfig, setMensajeConfig] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        const resC = await axios.get(`${API}/settings`);
        setDias(resC.data.dias);
        setAlmuerzo(resC.data.almuerzo);
        setAlmuerzoDesde(resC.data.almuerzo_desde);
        setAlmuerzoHasta(resC.data.almuerzo_hasta);
      } catch (err) {
        console.error(err);
      }
    };
    cargar();
  }, []);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await axios.get(`${API}/admin/barbers`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setBarberos(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    cargar();
  }, [token, recarga]);

  // Prende o apaga un día en la lista de días de atención
  const cambiarDia = (numero) => {
    if (dias.includes(numero)) {
      setDias(dias.filter((d) => d !== numero));
    } else {
      setDias([...dias, numero]);
    }
  };

  const guardarConfig = async () => {
    try {
      await axios.put(
        `${API}/admin/settings`,
        { dias, almuerzo, almuerzo_desde: almuerzoDesde, almuerzo_hasta: almuerzoHasta },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMensajeConfig('Guardado.');
    } catch (err) {
      setMensajeConfig(err.response?.data?.error || 'No se pudo guardar');
    }
  };

  const crearBarbero = async (e) => {
    e.preventDefault();
    try {
      await axios.post(
        `${API}/admin/barbers`,
        { name: nuevoNombre },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNuevoNombre('');
      setMostrarNuevo(false);
      setRecarga(recarga + 1);
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo crear el barbero');
    }
  };

  return (
    <>
      <div className="admin-cabecera">
        <div>
          <p className="etiqueta">Equipo · Horarios</p>
          <h1 className="titulo">Barberos.</h1>
        </div>
        <button className="boton boton-reserva" onClick={() => setMostrarNuevo(!mostrarNuevo)}>
          {mostrarNuevo ? 'Cerrar' : '+ Nuevo barbero'}
        </button>
      </div>
      <p className="home-bajada admin-ayuda">
        Para cada día elegí en qué sede trabaja y su primer y último turno. Los cambios se ven en el
        turnero apenas guardás. Los turnos ya reservados no se mueven.
      </p>

      {mostrarNuevo && (
        <form className="admin-caja admin-form-linea" onSubmit={crearBarbero}>
          <input value={nuevoNombre} onChange={(e) => setNuevoNombre(e.target.value)} placeholder="Nombre del barbero" />
          <button className="boton boton-reserva" type="submit">Crear</button>
        </form>
      )}

      {/* DÍAS DE ATENCIÓN Y ALMUERZO */}
      <div className="admin-caja admin-caja-borde">
        <div className="admin-caja-cuerpo">
          <p className="etiqueta">Días de atención de la barbería</p>
          <div className="chips">
            {DIAS.map((d) => (
              <button
                key={d.numero}
                className={dias.includes(d.numero) ? 'chip chip-naranja' : 'chip'}
                onClick={() => cambiarDia(d.numero)}
              >
                {d.nombre}
              </button>
            ))}
          </div>

          <label className="interruptor">
            <input type="checkbox" checked={almuerzo} onChange={(e) => setAlmuerzo(e.target.checked)} />
            <span className="interruptor-boton"></span>
            Hay horario de almuerzo
          </label>

          {almuerzo && (
            <div className="admin-campos">
              <label>
                Desde las
                <select value={almuerzoDesde} onChange={(e) => setAlmuerzoDesde(e.target.value)}>
                  {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </label>
              <label>
                Hasta las (vuelven a atender)
                <select value={almuerzoHasta} onChange={(e) => setAlmuerzoHasta(e.target.value)}>
                  {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </label>
            </div>
          )}
          <p className="servicio-desc">
            Los días que cierra no se ofrecen en el turnero. En el almuerzo no se dan turnos a los
            barberos que tienen marcado “Corta para almorzar”.
          </p>
        </div>
        <div className="admin-pie">
          {mensajeConfig && <span className="etiqueta">{mensajeConfig}</span>}
          <button className="boton boton-reserva" onClick={guardarConfig}>Guardar días y almuerzo</button>
        </div>
      </div>

      {/* UNA TARJETA POR BARBERO. key cambia con "recarga" para que se vuelvan a armar con los datos nuevos */}
      {barberos.map((b) => (
        <TarjetaBarbero
          key={`${b.id}-${recarga}`}
          barbero={b}
          diasAbiertos={dias}
          almuerzo={almuerzo ? `${almuerzoDesde} a ${almuerzoHasta}` : null}
          token={token}
          alBorrar={() => setRecarga(recarga + 1)}
        />
      ))}
    </>
  );
}

// Arma un objeto { numeroDeDia: { sede, primero, ultimo } } con los horarios que vienen de la base
function horariosPorDia(horarios) {
  const resultado = {};
  horarios.forEach((h) => {
    resultado[h.day_of_week] = { sede: h.sede, primero: h.primero, ultimo: h.ultimo };
  });
  return resultado;
}

function TarjetaBarbero({ barbero, diasAbiertos, almuerzo, token, alBorrar }) {
  // Copia local de los datos: se editan acá y se mandan al tocar "Guardar cambios"
  const [nombre, setNombre] = useState(barbero.name);
  const [activo, setActivo] = useState(barbero.active);
  const [cortaAlmuerzo, setCortaAlmuerzo] = useState(barbero.lunch_break);
  const [horarios, setHorarios] = useState(horariosPorDia(barbero.horarios));
  const [mensaje, setMensaje] = useState(null);

  // Cambia un dato (sede, primero o ultimo) de un día
  const cambiarHorario = (dia, campo, valor) => {
    const actual = horarios[dia] || { sede: '', primero: '10:00', ultimo: '19:30' };
    setHorarios({ ...horarios, [dia]: { ...actual, [campo]: valor } });
  };

  const guardar = async () => {
    // Pasamos el objeto a la lista que espera el backend. Los días sin sede ("No trabaja") no se mandan.
    const lista = [];
    Object.keys(horarios).forEach((dia) => {
      const h = horarios[dia];
      if (h.sede) {
        lista.push({ day_of_week: Number(dia), sede: h.sede, primero: h.primero, ultimo: h.ultimo });
      }
    });
    try {
      await axios.put(
        `${API}/admin/barbers/${barbero.id}/horarios`,
        { name: nombre, active: activo, lunch_break: cortaAlmuerzo, horarios: lista },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMensaje('Cambios guardados.');
    } catch (err) {
      setMensaje(err.response?.data?.error || 'No se pudo guardar');
    }
  };

  const borrar = async () => {
    if (!window.confirm(`¿Borrar a ${barbero.name}?`)) return;
    try {
      await axios.delete(`${API}/admin/barbers/${barbero.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alBorrar();
    } catch (err) {
      setMensaje(err.response?.data?.error || 'No se pudo borrar');
    }
  };

  // Solo mostramos los días que abre la barbería
  const diasVisibles = DIAS.filter((d) => diasAbiertos.includes(d.numero));

  return (
    <div className="admin-caja admin-barbero">
      <div className="admin-barbero-cabecera">
        <label>
          Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <label className="interruptor">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
          <span className="interruptor-boton"></span>
          Aparece en el turnero
        </label>
        <label className="interruptor">
          <input type="checkbox" checked={cortaAlmuerzo} onChange={(e) => setCortaAlmuerzo(e.target.checked)} />
          <span className="interruptor-boton"></span>
          Corta para almorzar{almuerzo ? ` (${almuerzo})` : ''}
        </label>
      </div>

      <table className="admin-tabla">
        <thead>
          <tr>
            <th>Día</th>
            <th>Sede</th>
            <th>Primer turno</th>
            <th>Último turno</th>
          </tr>
        </thead>
        <tbody>
          {diasVisibles.map((d) => {
            const h = horarios[d.numero] || { sede: '', primero: '10:00', ultimo: '19:30' };
            return (
              <tr key={d.numero}>
                <td className="etiqueta">{d.nombre}</td>
                <td>
                  <select value={h.sede} onChange={(e) => cambiarHorario(d.numero, 'sede', e.target.value)}>
                    <option value="">No trabaja</option>
                    {SEDES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  {h.sede && (
                    <select value={h.primero} onChange={(e) => cambiarHorario(d.numero, 'primero', e.target.value)}>
                      {HORAS.map((x) => <option key={x} value={x}>{x}</option>)}
                    </select>
                  )}
                </td>
                <td>
                  {h.sede && (
                    <select value={h.ultimo} onChange={(e) => cambiarHorario(d.numero, 'ultimo', e.target.value)}>
                      {HORAS.map((x) => <option key={x} value={x}>{x}</option>)}
                    </select>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="admin-pie">
        {mensaje && <span className="etiqueta">{mensaje}</span>}
        <button className="boton boton-borde" onClick={borrar}>Borrar</button>
        <button className="boton boton-reserva" onClick={guardar}>Guardar cambios</button>
      </div>
    </div>
  );
}

export default AdminBarberos;
