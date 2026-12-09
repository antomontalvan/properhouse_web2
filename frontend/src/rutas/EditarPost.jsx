import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../config';
import { listarCategorias } from '../store/slices/communitySlice';

function EditarPost() {
  const { id } = useParams();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [cargado, setCargado] = useState(false);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, user } = useSelector((state) => state.auth);
  const categorias = useSelector((state) => state.community.categorias);

  useEffect(() => {
    dispatch(listarCategorias());
  }, [dispatch]);

  // Cargamos la publicación actual para rellenar el formulario
  useEffect(() => {
    const cargar = async () => {
      try {
        const response = await axios.get(`${API}/posts/${id}`);
        const post = response.data;

        if (user.id !== post.user_id && user.role !== 'admin') {
          setError('No podés editar esta publicación');
          return;
        }
        setTitle(post.title);
        setDescription(post.description || '');
        setCategoryId(post.category_id || '');
        setCargado(true);
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudo cargar la publicación');
      }
    };
    cargar();
  }, [id, user]);

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await axios.patch(
        `${API}/posts/${id}`,
        { title, description, category_id: categoryId || null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate(`/community/${id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar');
      setEnviando(false);
    }
  };

  return (
    <section className="form-caja">
      <Link className="volver" to={`/community/${id}`}>← Volver a la publicación</Link>
      <h1 className="titulo">Editar publicación</h1>

      {error && <p className="mensaje-error">{error}</p>}

      {cargado && (
        <form onSubmit={enviar}>
          <label>Título</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />

          <label>Descripción (opcional)</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={4} />

          <label>Categoría</label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Sin categoría</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <button className="boton" type="submit" disabled={enviando}>
            {enviando ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      )}
    </section>
  );
}

export default EditarPost;