import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../config';

// Los nombres tienen que ser iguales a SEDES_VALIDAS en server.js
const SEDES = [
  { nombre: 'Parque Chas', direccion: 'Av. de los Incas 4573' },
  { nombre: 'Villa Urquiza', direccion: 'Av. Juramento 5273' },
];

const NOMBRES_DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const NOMBRES_MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

// Fecha de JS -> texto 'AAAA-MM-DD' (el formato que pide el backend)
function fechaATexto(d) {
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// Los próximos días en que abre la barbería (diasAbiertos viene de GET /settings: 0 = domingo ... 6 = sábado)
function proximosDias(cantidad, diasAbiertos) {
  const dias = [];
  if (diasAbiertos.length === 0) return dias;
  const d = new Date();
  while (dias.length < cantidad) {
    if (diasAbiertos.includes(d.getDay())) {
      dias.push({
        valor: fechaATexto(d),
        semana: NOMBRES_DIAS[d.getDay()],
        numero: d.getDate(),
        mes: NOMBRES_MESES[d.getMonth()],
      });
    }
    d.setDate(d.getDate() + 1);
  }
  return dias;
}

// sede y setSede vienen de la Home: así el botón "Reservar en..." de Nosotros deja la sede elegida
function Turnos({ sede, setSede }) {
  const { token } = useSelector((state) => state.auth);

  // Listas que vienen del backend
  const [barberos, setBarberos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [diasAbiertos, setDiasAbiertos] = useState([]);
  // Horarios libres de cada barbero: [{ barberId, horarios: ['10:00', ...] }]
  const [disponibles, setDisponibles] = useState([]);

  // Lo que va eligiendo el usuario
  const [barberoId, setBarberoId] = useState('cualquiera'); // 'cualquiera' = sin preferencia
  const [servicioId, setServicioId] = useState('');         // '' = sin servicio (es opcional)
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');

  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const [recarga, setRecarga] = useState(0); // lo sumamos después de reservar para volver a pedir horarios

  // 1) Al entrar: barberos, servicios y días que abre la barbería (todo público)
  useEffect(() => {
    const cargar = async () => {
      try {
        const resB = await axios.get(`${API}/barbers`);
        setBarberos(resB.data);
        const resS = await axios.get(`${API}/services`);
        setServicios(resS.data);
        const resC = await axios.get(`${API}/settings`);
        setDiasAbiertos(resC.data.dias);
      } catch {
        setError('No se pudieron cargar los datos. ¿Está prendido el backend?');
      }
    };
    cargar();
  }, []);

  // Solo los barberos que aparecen en el turnero y trabajan en la sede elegida
  // (b.sedes viene como texto: 'Parque Chas' o 'Parque Chas,Villa Urquiza')
  const barberosSede = barberos.filter((b) => b.active && b.sedes && b.sedes.split(',').includes(sede));

  // Si el barbero elegido no trabaja en esta sede, volvemos a "sin preferencia"
  const barberoValido = barberosSede.some((b) => String(b.id) === barberoId) ? barberoId : 'cualquiera';
  // Texto con los ids, para usarlo en el useEffect (un texto se compara mejor que un array nuevo)
  const idsSede = barberosSede.map((b) => b.id).join(',');

  // 2) Horarios libres. Con "sin preferencia" se pregunta por cada barbero de la sede.
  useEffect(() => {
    if (!sede || !fecha || idsSede === '') return;

    const ids = barberoValido === 'cualquiera' ? idsSede.split(',') : [barberoValido];

    const buscar = async () => {
      try {
        const resultado = [];
        for (const id of ids) {
          const res = await axios.get(`${API}/appointments/availability`, {
            params: { barber_id: id, sede, service_id: servicioId, date: fecha },
          });
          resultado.push({ barberId: Number(id), horarios: res.data.horarios });
        }
        setError(null);
        setDisponibles(resultado);
        setHora(''); // cambió algo: la hora elegida antes ya no vale
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudieron cargar los horarios');
        setDisponibles([]);
        setHora('');
      }
    };
    buscar();
  }, [sede, barberoValido, servicioId, fecha, idsSede, recarga]);

  // Todos los horarios libres juntos, sin repetir y ordenados
  const horarios = [];
  disponibles.forEach((d) => {
    d.horarios.forEach((h) => {
      if (!horarios.includes(h)) horarios.push(h);
    });
  });
  horarios.sort();

  // El servicio se puede elegir y también "des-elegir" tocándolo de nuevo
  const elegirServicio = (id) => {
    setServicioId(servicioId === id ? '' : id);
  };

  // 3) Reservar
  const reservar = async () => {
    setMensaje(null);
    setError(null);

    // El primer barbero que tenga libre esa hora (si eligió uno, es ese mismo)
    const libre = disponibles.find((d) => d.horarios.includes(hora));
    if (!libre) {
      setError('Ese horario ya no está disponible. Elegí otro.');
      return;
    }
    const barbero = barberos.find((b) => b.id === libre.barberId);

    try {
      await axios.post(
        `${API}/appointments`,
        { sede, barber_id: libre.barberId, service_id: servicioId, date: fecha, time: hora },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMensaje(`Listo: ${fecha} a las ${hora} hs en ${sede} con ${barbero.name}.`);
      setRecarga(recarga + 1); // vuelve a pedir los horarios libres
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo reservar el turno');
    }
  };

  const completo = sede && fecha && hora;
  const hayHorarios = sede && fecha && barberosSede.length > 0;

  return (
    <div>
      <div className="turnos-cabecera">
        <p className="etiqueta">Turnos</p>
        <h2 className="titulo">Reservá tu turno.</h2>
      </div>

      <div className="turnero">
        {/* PASO 1: sede */}
        <section className="paso">
          <span className="numero-contorno">1</span>
          <div>
            <div className="paso-titulo">
              <h2>Elegí la sede</h2>
              <span className="etiqueta">{SEDES.length} sedes</span>
            </div>
            <div className="opciones">
              {SEDES.map((s) => (
                <button
                  type="button"
                  key={s.nombre}
                  className={sede === s.nombre ? 'opcion opcion-activa' : 'opcion'}
                  onClick={() => setSede(s.nombre)}
                >
                  {s.nombre}
                  <span className="etiqueta">{s.direccion}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* PASO 2: barbero (solo los de la sede elegida) */}
        <section className="paso">
          <span className="numero-contorno">2</span>
          <div>
            <div className="paso-titulo">
              <h2>Elegí tu barbero</h2>
              {sede && <span className="etiqueta">{barberosSede.length} barberos</span>}
            </div>
            {!sede ? (
              <p className="etiqueta">Primero elegí la sede.</p>
            ) : (
              <div className="opciones">
                <button
                  type="button"
                  className={barberoValido === 'cualquiera' ? 'opcion opcion-activa' : 'opcion'}
                  onClick={() => setBarberoId('cualquiera')}
                >
                  Sin preferencia
                  <span className="etiqueta">El primero libre</span>
                </button>
                {barberosSede.map((b) => (
                  <button
                    type="button"
                    key={b.id}
                    className={barberoValido === String(b.id) ? 'opcion opcion-activa' : 'opcion'}
                    onClick={() => setBarberoId(String(b.id))}
                  >
                    {b.name}
                    <span className="etiqueta">{b.desde}–{b.hasta} hs</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* PASO 3: servicio (opcional) */}
        <section className="paso">
          <span className="numero-contorno">3</span>
          <div>
            <div className="paso-titulo">
              <h2>¿Qué te hacés?</h2>
              <span className="etiqueta">Opcional</span>
            </div>
            <div className="chips">
              {servicios.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  className={servicioId === String(s.id) ? 'chip chip-activo' : 'chip'}
                  onClick={() => elegirServicio(String(s.id))}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* PASO 4: día y horario */}
        <section className="paso">
          <span className="numero-contorno">4</span>
          <div>
            <div className="paso-titulo">
              <h2>Día y horario</h2>
            </div>
            <div className="dias">
              {proximosDias(12, diasAbiertos).map((d) => (
                <button
                  type="button"
                  key={d.valor}
                  className={fecha === d.valor ? 'dia dia-activo' : 'dia'}
                  onClick={() => setFecha(d.valor)}
                >
                  <span>{d.semana}</span>
                  <strong>{d.numero}</strong>
                  <span>{d.mes}</span>
                </button>
              ))}
            </div>

            {!sede && fecha && <p className="etiqueta">Elegí la sede para ver los horarios.</p>}
            {hayHorarios && (
              horarios.length > 0 ? (
                <div className="chips">
                  {horarios.map((h) => (
                    <button
                      type="button"
                      key={h}
                      className={hora === h ? 'chip chip-activo' : 'chip'}
                      onClick={() => setHora(h)}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="etiqueta">No quedan horarios libres ese día.</p>
              )
            )}
          </div>
        </section>

        <div className="turnos-reserva">
          {error && <p className="mensaje-error">{error}</p>}
          {mensaje && (
            <p className="compartir-mensaje">
              {mensaje} Lo podés ver o cancelar en <Link to="/perfil">Mi perfil</Link>.
            </p>
          )}

          {token ? (
            <button className="boton boton-reserva" type="button" onClick={reservar} disabled={!completo}>
              Reservar turno →
            </button>
          ) : (
            <p><Link to="/login">Ingresá</Link> para reservar tu turno.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Turnos;
