import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../config';
import PostCard from '../partes/PostCard';

const PESTANIAS = [
  { clave: 'mias', texto: 'Mis publicaciones', ruta: '/posts/mine', vacio: 'Todavía no subiste ninguna publicación.' },
  { clave: 'guardadas', texto: 'Guardadas', ruta: '/guardados', vacio: 'No guardaste ninguna publicación.' },
  { clave: 'compartidas', texto: 'Compartidas conmigo', ruta: '/compartidos', vacio: 'Todavía nadie te compartió una publicación.' },
  { clave: 'turnos', texto: 'Mis turnos', ruta: '/appointments/mine', vacio: 'Todavía no reservaste ningún turno.' },
];

// Un turno se puede cancelar si está confirmado y todavía no pasó
function sePuedeCancelar(t) {
  return t.status === 'confirmed' && new Date(`${t.appointment_date}T${t.appointment_time}:00`) > new Date();
}

function Perfil() {
  const { token, user } = useSelector((state) => state.auth);

  const [pestania, setPestania] = useState(PESTANIAS[0]);
  const [datos, setDatos] = useState([]); // publicaciones o turnos, según la pestaña
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Cada vez que cambia la pestaña, pedimos la lista que le corresponde
  useEffect(() => {
    let cancelado = false;

    const cargar = async () => {
      setCargando(true);
      setError(null);
      setDatos([]);
      try {
        const response = await axios.get(`${API}${pestania.ruta}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelado) {
          setDatos(response.data);
        }
      } catch (err) {
        if (!cancelado) {
          setError(err.response?.data?.error || 'No se pudieron cargar los datos');
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    };
    cargar();

    // Si el usuario cambia de pestaña antes de que llegue la respuesta, la ignoramos
    return () => {
      cancelado = true;
    };
  }, [pestania, token]);

  const cancelarTurno = async (id) => {
    if (!window.confirm('¿Cancelar este turno?')) return;
    try {
      await axios.patch(`${API}/appointments/${id}/cancel`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Lo marcamos como cancelado en la lista sin volver a pedirla
      setDatos(datos.map((t) => (t.id === id ? { ...t, status: 'cancelled' } : t)));
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo cancelar el turno');
    }
  };

  if (!user) {
    return null;
  }

  return (
    <section>
      <p className="etiqueta">{user.email}</p>
      <h1 className="titulo">{user.name}</h1>

      <div className="chips">
        {PESTANIAS.map((p) => (
          <button
            key={p.clave}
            className={pestania.clave === p.clave ? 'chip chip-activo' : 'chip'}
            onClick={() => setPestania(p)}
          >
            {p.texto}
          </button>
        ))}
      </div>

      {cargando && <p>Cargando...</p>}
      {error && <p className="mensaje-error">{error}</p>}
      {!cargando && !error && datos.length === 0 && <p>{pestania.vacio}</p>}

      {pestania.clave === 'turnos' ? (
        <ul className="lista-turnos">
          {datos.map((t) => (
            <li key={t.id} className={t.status === 'cancelled' ? 'turno-cancelado' : ''}>
              <span className="servicio-nombre">{t.appointment_date} · {t.appointment_time} hs</span>
              <span className="servicio-desc">
                {t.service} con {t.barber} — {t.sede}
              </span>
              {sePuedeCancelar(t) ? (
                <button className="boton boton-borde" onClick={() => cancelarTurno(t.id)}>Cancelar</button>
              ) : (
                <span className="etiqueta">{t.status === 'cancelled' ? 'Cancelado' : 'Pasado'}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="grilla-posts">
          {datos.map((p) => (
            <PostCard key={p.id + '-' + (p.compartido_por || '')} post={p} />
          ))}
        </div>
      )}
    </section>
  );
}

export default Perfil;