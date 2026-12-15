import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../../config';

// ABM de categorías de las publicaciones: alta, renombrar y baja
function AdminCategorias() {
  const { token } = useSelector((state) => state.auth);
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const [categorias, setCategorias] = useState([]);
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [nombreEditado, setNombreEditado] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await axios.get(`${API}/categories`);
        setCategorias(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    cargar();
  }, []);

  const crearCategoria = async (e) => {
    e.preventDefault(); // evita que el form recargue la página
    try {
      const res = await axios.post(`${API}/admin/categories`, { name: nuevaCategoria }, auth);
      setCategorias([...categorias, { id: res.data.id, name: nuevaCategoria.trim() }]);
      setNuevaCategoria('');
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear la categoría');
    }
  };

  const guardarNombre = async (id) => {
    try {
      await axios.patch(`${API}/admin/categories/${id}`, { name: nombreEditado }, auth);
      setCategorias(categorias.map((c) => (c.id === id ? { ...c, name: nombreEditado.trim() } : c)));
      setEditandoId(null);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo renombrar la categoría');
    }
  };

  const eliminarCategoria = async (id) => {
    if (!window.confirm('¿Eliminar esta categoría?')) return;
    try {
      await axios.delete(`${API}/admin/categories/${id}`, auth);
      setCategorias(categorias.filter((c) => c.id !== id));
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar la categoría');
    }
  };

  return (
    <>
      <div className="admin-cabecera">
        <div>
          <p className="etiqueta">Community</p>
          <h1 className="titulo">Categorías.</h1>
        </div>
      </div>

      {error && <p className="mensaje-error">{error}</p>}

      <form className="admin-caja admin-form-linea" onSubmit={crearCategoria}>
        <input
          value={nuevaCategoria}
          onChange={(e) => setNuevaCategoria(e.target.value)}
          placeholder="Nueva categoría"
        />
        <button className="boton boton-reserva" type="submit">+ Agregar</button>
      </form>

      <ul className="admin-caja admin-lista">
        {categorias.map((c) => (
          <li key={c.id}>
            {editandoId === c.id ? (
              <input value={nombreEditado} onChange={(e) => setNombreEditado(e.target.value)} />
            ) : (
              <span>{c.name}</span>
            )}
            <div className="admin-acciones">
              {editandoId === c.id ? (
                <>
                  <button className="boton boton-borde" onClick={() => setEditandoId(null)}>Cancelar</button>
                  <button className="boton boton-reserva" onClick={() => guardarNombre(c.id)}>Guardar</button>
                </>
              ) : (
                <>
                  <button
                    className="boton boton-borde"
                    onClick={() => {
                      setEditandoId(c.id);
                      setNombreEditado(c.name);
                    }}
                  >
                    Renombrar
                  </button>
                  <button className="boton boton-borde" onClick={() => eliminarCategoria(c.id)}>Eliminar</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default AdminCategorias;
