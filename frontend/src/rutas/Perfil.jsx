import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../config';
import PostCard from '../partes/PostCard';

const PESTANIAS = [
  { clave: 'mias', texto: 'Mis publicaciones', ruta: '/posts/mine', vacio: 'Todavía no subiste ninguna publicación.' },
  { clave: 'guardadas', texto: 'Guardadas', ruta: '/guardados', vacio: 'No guardaste ninguna publicación.' },
  { clave: 'compartidas', texto: 'Compartidas conmigo', ruta: '/compartidos', vacio: 'Todavía nadie te compartió una publicación.' },
];

function Perfil() {
  const { token, user } = useSelector((state) => state.auth);

  const [pestania, setPestania] = useState(PESTANIAS[0]);
  const [posts, setPosts] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Cada vez que cambia la pestaña, pedimos la lista que le corresponde
  useEffect(() => {
    let cancelado = false;

    const cargar = async () => {
      setCargando(true);
      setError(null);
      setPosts([]);
      try {
        const response = await axios.get(`${API}${pestania.ruta}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelado) {
          setPosts(response.data);
        }
      } catch (err) {
        if (!cancelado) {
          setError(err.response?.data?.error || 'No se pudieron cargar las publicaciones');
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
      {!cargando && !error && posts.length === 0 && <p>{pestania.vacio}</p>}

      <div className="grilla-posts">
        {posts.map((p) => (
          <PostCard key={p.id + '-' + (p.compartido_por || '')} post={p} />
        ))}
      </div>
    </section>
  );
}

export default Perfil;