import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { listarPosts, listarCategorias } from '../store/slices/communitySlice';
import PostCard from '../partes/PostCard';
import { Link } from 'react-router-dom';

function Community() {
  const [categoriaActiva, setCategoriaActiva] = useState(null); //useState guarda qué categoría está elegida (null significa “todas”).

  const dispatch = useDispatch();
  const { posts, categorias, status, error } = useSelector((state) => state.community);
  const token = useSelector((state) => state.auth.token);

  //Cada useEffect dice “cuando cambie esto, pedí los datos de nuevo”.
  // Las categorías se cargan una sola vez
  useEffect(() => {
    dispatch(listarCategorias());
  }, [dispatch]);

  // Las publicaciones se vuelven a pedir cada vez que cambia la categoría elegida
  useEffect(() => {
    dispatch(listarPosts(categoriaActiva));
  }, [dispatch, categoriaActiva]);

  //.map(...) recorre un array y arma un elemento por cada ítem. La key le permite a React distinguirlos.
  return (
    <section>
      <p className="etiqueta">Community</p>
      <h1 className="titulo">Lo que pasa en la casa.</h1>
      {token && <Link className="boton" to="/community/nueva">Subir publicación</Link>}

      <div className="chips">
        <button
          className={categoriaActiva === null ? 'chip chip-activo' : 'chip'}
          onClick={() => setCategoriaActiva(null)}
        >
          Todas
        </button>
        {categorias.map((c) => (
          <button
            key={c.id}
            className={categoriaActiva === c.id ? 'chip chip-activo' : 'chip'}
            onClick={() => setCategoriaActiva(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {status === 'loading' && <p>Cargando publicaciones...</p>}
      {status === 'failed' && <p className="mensaje-error">No se pudieron cargar: {error}</p>}
      {status === 'succeeded' && posts.length === 0 && <p>No hay publicaciones en esta categoría todavía.</p>}

      <div className="grilla-posts">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>
    </section>
  );
}

export default Community;