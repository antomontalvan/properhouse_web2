import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../../config';

// ABM de publicaciones: el admin puede crear (como cualquier usuario), editar y borrar cualquiera.
// Crear y editar usan las mismas pantallas de Community; el backend deja editar al autor o al admin.
function AdminPublicaciones() {
  const { token } = useSelector((state) => state.auth);
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await axios.get(`${API}/posts`);
        setPosts(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    cargar();
  }, []);

  const eliminarPost = async (id) => {
    if (!window.confirm('¿Eliminar esta publicación?')) return;
    try {
      await axios.delete(`${API}/posts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts(posts.filter((p) => p.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo eliminar la publicación');
    }
  };

  return (
    <>
      <div className="admin-cabecera">
        <div>
          <p className="etiqueta">Community · {posts.length} publicaciones</p>
          <h1 className="titulo">Publicaciones.</h1>
        </div>
        <Link className="boton boton-reserva" to="/community/nueva">+ Nueva publicación</Link>
      </div>

      <ul className="admin-caja admin-lista">
        {posts.map((p) => (
          <li key={p.id}>
            <span>
              <Link to={`/community/${p.id}`}>{p.title}</Link>
              <span className="etiqueta"> · {p.autor} ({p.username})</span>
            </span>
            <div className="admin-acciones">
              <Link className="boton boton-borde" to={`/community/${p.id}/editar`}>Editar</Link>
              <button className="boton boton-borde" onClick={() => eliminarPost(p.id)}>Eliminar</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default AdminPublicaciones;
