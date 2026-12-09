import { useState } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../config';

function CompartirPost({ postId }) {
  const token = useSelector((state) => state.auth.token);

  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [elegidos, setElegidos] = useState([]);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  const headers = { Authorization: `Bearer ${token}` };

  const buscar = async (e) => {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    setElegidos([]);
    try {
      const response = await axios.get(`${API}/users/search`, {
        headers,
        params: { q: busqueda },
      });
      setResultados(response.data);
      if (response.data.length === 0) {
        setMensaje('No se encontraron usuarios');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo buscar');
    }
  };

  // Marca o desmarca un usuario de la lista
  const alternarElegido = (userId) => {
    if (elegidos.includes(userId)) {
      setElegidos(elegidos.filter((i) => i !== userId));
    } else {
      setElegidos([...elegidos, userId]);
    }
  };

  const compartir = async () => {
    setError(null);
    setMensaje(null);
    try {
      const response = await axios.post(
        `${API}/posts/${postId}/share`,
        { userIds: elegidos },
        { headers }
      );
      const cantidad = response.data.compartidos;
      setMensaje(
        cantidad > 0
          ? `Publicación compartida con ${cantidad} usuario(s)`
          : 'Ya la habías compartido con esos usuarios'
      );
      setElegidos([]);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo compartir');
    }
  };

  return (
    <div className="compartir">
      <button className="boton boton-borde" onClick={() => setAbierto(!abierto)}>
        {abierto ? 'Cerrar' : 'Compartir'}
      </button>

      {abierto && (
        <div className="compartir-panel">
          <form onSubmit={buscar} className="compartir-buscar">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscá por nombre o @usuario"
            />
            <button className="boton" type="submit">Buscar</button>
          </form>

          {resultados.length > 0 && (
            <>
              <ul className="usuarios-lista">
                {resultados.map((u) => (
                  <li key={u.id}>
                    <label className="usuario-fila">
                      <input
                        type="checkbox"
                        checked={elegidos.includes(u.id)}
                        onChange={() => alternarElegido(u.id)}
                      />
                      <span>{u.name} <small>{u.username}</small></span>
                    </label>
                  </li>
                ))}
              </ul>

              <button className="boton" onClick={compartir} disabled={elegidos.length === 0}>
                Compartir con {elegidos.length} usuario(s)
              </button>
            </>
          )}

          {mensaje && <p className="compartir-mensaje">{mensaje}</p>}
          {error && <p className="mensaje-error">{error}</p>}
        </div>
      )}
    </div>
  );
}

export default CompartirPost;