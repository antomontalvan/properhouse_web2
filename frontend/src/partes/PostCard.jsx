import { Link } from 'react-router-dom';
import { API } from '../config';

function PostCard({ post }) {
  const fecha = new Date(post.created_at).toLocaleDateString('es-AR');

  // Lo que se muestra arriba a la izquierda depende de dónde viene la tarjeta
  let etiqueta = '';
  if (post.compartido_por) {
    etiqueta = `De ${post.compartido_por}`;
  } else if (post.categoria !== undefined) {
    etiqueta = post.categoria || 'Sin categoría';
  }

  return (
    <Link className="post-card" to={`/community/${post.id}`}>
      <img className="post-imagen" src={`${API}${post.image}`} alt={post.title} />

      <div className="post-info">
        <div className="post-meta">
          <span>{etiqueta}</span>
          <span>{fecha}</span>
        </div>
        <h3 className="post-titulo">{post.title}</h3>
        <p className="post-autor">por {post.autor}</p>
      </div>
    </Link>
  );
}

export default PostCard;