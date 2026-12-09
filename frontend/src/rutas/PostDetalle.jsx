import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../config';
import CompartirPost from '../partes/CompartirPost';

function PostDetalle() {
  const { id } = useParams();
  const { token, user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comentarios, setComentarios] = useState([]);
  const [guardado, setGuardado] = useState(false);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  // Al entrar (o si cambia el id o la sesión) cargamos todo lo de la publicación
  useEffect(() => {
    const cargar = async () => {
      try {
        const respPost = await axios.get(`${API}/posts/${id}`);
        setPost(respPost.data);

        const respComentarios = await axios.get(`${API}/posts/${id}/comments`);
        setComentarios(respComentarios.data);

        if (token) {
          const respGuardados = await axios.get(`${API}/guardados`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setGuardado(respGuardados.data.some((p) => p.id === Number(id)));
        }
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudo cargar la publicación');
      }
    };
    cargar();
  }, [id, token]);

  const alternarGuardado = async () => {
    setAviso(null);
    try {
      const response = await axios.post(
        `${API}/posts/${id}/save`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setGuardado(response.data.guardado);
    } catch (err) {
      setAviso(err.response?.data?.error || 'No se pudo guardar');
    }
  };

  const enviarComentario = async (e) => {
    e.preventDefault();
    setAviso(null);
    try {
      await axios.post(
        `${API}/posts/${id}/comments`,
        { texto },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTexto('');
      const response = await axios.get(`${API}/posts/${id}/comments`);
      setComentarios(response.data);
    } catch (err) {
      setAviso(err.response?.data?.error || 'No se pudo enviar el comentario');
    }
  };

  const borrarPost = async () => {
    if (!window.confirm('¿Seguro que querés borrar esta publicación? No se puede deshacer.')) {
      return;
    }
    try {
      await axios.delete(`${API}/posts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      navigate('/community');
    } catch (err) {
      setAviso(err.response?.data?.error || 'No se pudo borrar la publicación');
    }
  };

  if (error) {
    return (
      <section>
        <p className="mensaje-error">{error}</p>
        <Link to="/community">← Volver a Community</Link>
      </section>
    );
  }

  if (!post) {
    return <p>Cargando...</p>;
  }

  const fecha = new Date(post.created_at).toLocaleDateString('es-AR');
  const puedeEditar = user && (user.id === post.user_id || user.role === 'admin');

  return (
    <section>
      <Link className="volver" to="/community">← Volver a Community</Link>

      <div className="detalle">
        <img className="detalle-imagen" src={`${API}${post.image}`} alt={post.title} />

        <div>
          <p className="etiqueta">{post.categoria || 'Sin categoría'} · {fecha}</p>
          <h1 className="titulo">{post.title}</h1>
          <p className="post-autor">por {post.autor} {post.username}</p>
          {post.description && <p>{post.description}</p>}

          <div className="acciones">
            {token && (
              <button className="boton" onClick={alternarGuardado}>
                {guardado ? 'Quitar de guardados' : 'Guardar'}
              </button>
            )}

            {puedeEditar && (
              <>
                <Link className="boton boton-borde" to={`/community/${id}/editar`}>Editar</Link>
                <button className="boton boton-borde" onClick={borrarPost}>Borrar</button>
              </>
            )}
          </div>

          {token && <CompartirPost postId={id} />}

          {aviso && <p className="mensaje-error">{aviso}</p>}

          <h2 className="subtitulo">Comentarios ({comentarios.length})</h2>

          {comentarios.length === 0 && <p>Todavía no hay comentarios.</p>}

          <ul className="comentarios">
            {comentarios.map((c) => (
              <li key={c.id}>
                <div className="comentario-meta">
                  <span>{c.autor}</span>
                  <span>{new Date(c.created_at).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}</span>
                </div>
                <p>{c.texto}</p>
              </li>
            ))}
          </ul>

          {token ? (
            <form onSubmit={enviarComentario}>
              <label>Tu comentario</label>
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={500}
                rows={3}
                required
              />
              <button className="boton" type="submit">Comentar</button>
            </form>
          ) : (
            <p className="form-pie">
              <Link to="/login">Ingresá</Link> para comentar o guardar esta publicación.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default PostDetalle;