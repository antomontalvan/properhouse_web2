import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../../config';

const SEDES = ['Parque Chas', 'Villa Urquiza'];
const PERIODOS = [
  { clave: 'hoy', texto: 'Hoy' },
  { clave: 'proximos', texto: 'Próximos' },
  { clave: 'pasados', texto: 'Pasados' },
  { clave: 'todos', texto: 'Todos' },
];
const NOMBRES_DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const NOMBRES_MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

// '2026-12-15' -> 'HOY · MAR 15 DIC' (o 'MIÉ 16 DIC' si no es hoy)
function tituloDia(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  const d = new Date(anio, mes - 1, dia);
  const nombre = `${NOMBRES_DIAS[d.getDay()]} ${dia} ${NOMBRES_MESES[mes - 1]}`;
  const hoy = new Date();
  const esHoy = d.toDateString() === hoy.toDateString();
  return esHoy ? `Hoy · ${nombre}` : nombre;
}

// Agrupa los turnos por fecha, respetando el orden en que vienen del backend
function agruparPorDia(turnos) {
  const grupos = [];
  turnos.forEach((t) => {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.fecha === t.appointment_date) {
      ultimo.turnos.push(t);
    } else {
      grupos.push({ fecha: t.appointment_date, turnos: [t] });
    }
  });
  return grupos;
}

function AdminTurnos() {
  const { token } = useSelector((state) => state.auth);
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const [turnos, setTurnos] = useState([]);
  const [barberos, setBarberos] = useState([]);
  const [error, setError] = useState(null);
  const [recarga, setRecarga] = useState(0);

  // Filtros
  const [periodo, setPeriodo] = useState('proximos');
  const [dia, setDia] = useState('');
  const [sede, setSede] = useState('');
  const [barbero, setBarbero] = useState('');
  const [buscar, setBuscar] = useState('');

  const [mostrarNuevo, setMostrarNuevo] = useState(false);

  // Barberos para el filtro y para el formulario de nuevo turno
  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await axios.get(`${API}/barbers`);
        setBarberos(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    cargar();
  }, []);

  // Turnos: se vuelven a pedir cada vez que cambia un filtro
  useEffect(() => {
    const cargar = async () => {
      // Solo mandamos los filtros que tienen algo. Si se eligió un día, el período no hace falta.
      const params = {};
      if (dia) params.date = dia;
      else if (periodo !== 'todos') params.periodo = periodo;
      if (sede) params.sede = sede;
      if (barbero) params.barber_id = barbero;
      if (buscar.trim()) params.q = buscar.trim();

      try {
        const res = await axios.get(`${API}/admin/appointments`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setTurnos(res.data);
        setError(null);
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudieron cargar los turnos');
      }
    };
    cargar();
  }, [token, periodo, dia, sede, barbero, buscar, recarga]);

  const cancelar = async (id) => {
    if (!window.confirm('¿Cancelar este turno?')) return;
    try {
      await axios.patch(`${API}/appointments/${id}/cancel`, {}, auth);
      setTurnos(turnos.map((t) => (t.id === id ? { ...t, status: 'cancelled' } : t)));
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo cancelar el turno');
    }
  };

  return (
    <>
      <div className="admin-cabecera">
        <div>
          <p className="etiqueta">Agenda</p>
          <h1 className="titulo">Turnos.</h1>
        </div>
        <button className="boton boton-reserva" onClick={() => setMostrarNuevo(!mostrarNuevo)}>
          {mostrarNuevo ? 'Cerrar' : '+ Nuevo turno'}
        </button>
      </div>

      {mostrarNuevo && (
        <NuevoTurno
          barberos={barberos}
          token={token}
          alGuardar={() => {
            setMostrarNuevo(false);
            setRecarga(recarga + 1);
          }}
        />
      )}

      {/* FILTROS */}
      <div className="admin-caja admin-filtros">
        <div className="chips">
          {PERIODOS.map((p) => (
            <button
              key={p.clave}
              className={!dia && periodo === p.clave ? 'chip chip-activo' : 'chip'}
              onClick={() => {
                setPeriodo(p.clave);
                setDia('');
              }}
            >
              {p.texto}
            </button>
          ))}
        </div>
        <div className="admin-campos">
          <label>
            Día
            <input type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
          </label>
          <label>
            Sede
            <select value={sede} onChange={(e) => setSede(e.target.value)}>
              <option value="">Todas</option>
              {SEDES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Barbero
            <select value={barbero} onChange={(e) => setBarbero(e.target.value)}>
              <option value="">Todos</option>
              {barberos.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label className="admin-campo-ancho">
            Buscar
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Nombre o email" />
          </label>
        </div>
      </div>

      {error && <p className="mensaje-error">{error}</p>}
      {turnos.length === 0 && <p className="admin-vacio">No hay turnos con esos filtros.</p>}

      {/* LISTA AGRUPADA POR DÍA */}
      {agruparPorDia(turnos).map((g) => (
        <section key={g.fecha} className="admin-dia">
          <div className="admin-dia-titulo">
            <h2>{tituloDia(g.fecha)}</h2>
            <span className="etiqueta">{g.turnos.length} {g.turnos.length === 1 ? 'turno' : 'turnos'}</span>
          </div>
          <ul className="admin-caja admin-turnos">
            {g.turnos.map((t) => (
              <li key={t.id} className={t.status === 'cancelled' ? 'turno-cancelado' : ''}>
                <strong className="admin-hora">{t.appointment_time}</strong>
                <div>
                  <p className="servicio-nombre">{t.cliente}</p>
                  <p className="post-meta">{t.email || 'Sin cuenta · cargado por el admin'}</p>
                </div>
                <div>
                  <p className="post-meta">{t.sede} · #{t.id} · Cargado {t.creado}</p>
                  <p>{t.barber}</p>
                </div>
                <p className="servicio-desc">{t.service}</p>
                <span className={t.status === 'cancelled' ? 'estado estado-cancelado' : 'estado'}>
                  ● {t.status === 'cancelled' ? 'Cancelado' : 'Confirmado'}
                </span>
                <div className="admin-acciones">
                  {t.status === 'confirmed' && (
                    <button className="boton" onClick={() => cancelar(t.id)}>Cancelar</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

// Formulario para que el admin cargue un turno a mano (ej. alguien que llamó por teléfono).
// El cliente no necesita cuenta: solo se escribe su nombre y apellido.
function NuevoTurno({ barberos, token, alGuardar }) {
  const [servicios, setServicios] = useState([]);
  const [horarios, setHorarios] = useState([]);

  const [cliente, setCliente] = useState('');
  const [sede, setSede] = useState('');
  const [barberoId, setBarberoId] = useState('');
  const [servicioId, setServicioId] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        const resS = await axios.get(`${API}/services`);
        setServicios(resS.data);
      } catch (err) {
        console.error(err);
      }
    };
    cargar();
  }, []);

  // Horarios libres del barbero elegido
  useEffect(() => {
    if (!sede || !barberoId || !fecha) return;
    const buscar = async () => {
      try {
        const res = await axios.get(`${API}/appointments/availability`, {
          params: { barber_id: barberoId, sede, service_id: servicioId, date: fecha },
        });
        setHorarios(res.data.horarios);
        setHora('');
        setError(null);
      } catch (err) {
        setHorarios([]);
        setError(err.response?.data?.error || 'No se pudieron cargar los horarios');
      }
    };
    buscar();
  }, [sede, barberoId, servicioId, fecha]);

  const barberosSede = barberos.filter((b) => b.active && b.sedes && b.sedes.split(',').includes(sede));

  const guardar = async (e) => {
    e.preventDefault();
    try {
      await axios.post(
        `${API}/admin/appointments`,
        { cliente, sede, barber_id: barberoId, service_id: servicioId, date: fecha, time: hora },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alGuardar();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo cargar el turno');
    }
  };

  return (
    <form className="admin-caja admin-filtros" onSubmit={guardar}>
      <div className="admin-campos">
        <label>
          Cliente
          <input value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nombre y apellido" maxLength={100} />
        </label>
        <label>
          Sede
          <select
            value={sede}
            onChange={(e) => {
              setSede(e.target.value);
              setBarberoId('');
            }}
          >
            <option value="">Elegí</option>
            {SEDES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Barbero
          <select value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
            <option value="">Elegí</option>
            {barberosSede.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label>
          Servicio (opcional)
          <select value={servicioId} onChange={(e) => setServicioId(e.target.value)}>
            <option value="">Sin servicio</option>
            {servicios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>
          Día
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <label>
          Hora
          <select value={hora} onChange={(e) => setHora(e.target.value)}>
            <option value="">{horarios.length === 0 ? 'Sin horarios' : 'Elegí'}</option>
            {horarios.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="mensaje-error">{error}</p>}
      <div className="admin-pie">
        <button className="boton boton-reserva" type="submit" disabled={!cliente.trim() || !sede || !barberoId || !fecha || !hora}>
          Guardar turno
        </button>
      </div>
    </form>
  );
}

export default AdminTurnos;
