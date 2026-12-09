import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../config';
import { listarCategorias } from '../store/slices/communitySlice';

const TIPOS_VALIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 3 * 1024 * 1024; // 3 MB, igual que en el servidor

function NuevoPost() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [imagen, setImagen] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const token = useSelector((state) => state.auth.token);
  const categorias = useSelector((state) => state.community.categorias);

  useEffect(() => {
    dispatch(listarCategorias());
  }, [dispatch]);

  // Cuando el usuario elige un archivo, lo validamos y lo convertimos a texto base64
  const elegirArchivo = (e) => {
    const archivo = e.target.files[0];
    if (!archivo) {
      return;
    }
    if (!TIPOS_VALIDOS.includes(archivo.type)) {
      setImagen('');
      setError('Solo se aceptan imágenes JPG, PNG o WEBP');
      return;
    }
    if (archivo.size > MAX_BYTES) {
      setImagen('');
      setError('La imagen no puede superar los 3 MB');
      return;
    }

    setError(null);
    const lector = new FileReader();
    lector.onload = () => setImagen(lector.result);
    lector.readAsDataURL(archivo);
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (!imagen) {
      setError('Elegí una imagen');
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      const response = await axios.post(
        `${API}/posts`,
        { title, description, category_id: categoryId || null, image: imagen },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate(`/community/${response.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear la publicación');
      setEnviando(false);
    }
  };

  return (
    <section className="form-caja">
      <Link className="volver" to="/community">← Volver a Community</Link>
      <h1 className="titulo">Nueva publicación</h1>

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

        <label>Imagen (JPG, PNG o WEBP, hasta 3 MB)</label>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={elegirArchivo} />

        {imagen && <img className="vista-previa" src={imagen} alt="Vista previa" />}

        {error && <p className="mensaje-error">{error}</p>}

        <button className="boton" type="submit" disabled={enviando}>
          {enviando ? 'Publicando...' : 'Publicar'}
        </button>
      </form>
    </section>
  );
}

export default NuevoPost;