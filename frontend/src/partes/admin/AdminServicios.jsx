import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../../config';

const VACIO = { name: '', description: '', duration: 30, price: 0 };

// ABM de servicios (los cortes / estilos que aparecen en la Home y en el turnero)
function AdminServicios() {
  const { token } = useSelector((state) => state.auth);
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const [servicios, setServicios] = useState([]);
  const [recarga, setRecarga] = useState(0);
  const [error, setError] = useState(null);
  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [nuevo, setNuevo] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [editado, setEditado] = useState(VACIO);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await axios.get(`${API}/services`);
        setServicios(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    cargar();
  }, [recarga]);

  const crear = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/admin/services`, nuevo, auth);
      setNuevo(VACIO);
      setMostrarNuevo(false);
      setError(null);
      setRecarga(recarga + 1);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear el servicio');
    }
  };

  const guardarEdicion = async () => {
    try {
      await axios.patch(`${API}/admin/services/${editandoId}`, editado, auth);
      setEditandoId(null);
      setError(null);
      setRecarga(recarga + 1);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el servicio');
    }
  };

  const eliminar = async (id) => {
    if (!window.confirm('¿Eliminar este servicio?')) return;
    try {
      await axios.delete(`${API}/admin/services/${id}`, auth);
      setServicios(servicios.filter((s) => s.id !== id));
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar el servicio');
    }
  };

  const campo = (datos, setDatos, nombre) => (e) => setDatos({ ...datos, [nombre]: e.target.value });

  return (
    <>
      <div className="admin-cabecera">
        <div>
          <p className="etiqueta">Estilos · {servicios.length} servicios</p>
          <h1 className="titulo">Servicios.</h1>
        </div>
        <button className="boton boton-reserva" onClick={() => setMostrarNuevo(!mostrarNuevo)}>
          {mostrarNuevo ? 'Cerrar' : '+ Nuevo servicio'}
        </button>
      </div>
      <p className="home-bajada admin-ayuda">
        Son los cortes que se ven en la Home y los que se eligen en el turnero. La duración define cuánto
        ocupa el turno. El precio es solo de referencia: el sitio no lo muestra.
      </p>

      {error && <p className="mensaje-error">{error}</p>}

      {mostrarNuevo && (
        <form className="admin-caja admin-filtros" onSubmit={crear}>
          <div className="admin-campos">
            <label>Nombre<input value={nuevo.name} onChange={campo(nuevo, setNuevo, 'name')} required /></label>
            <label className="admin-campo-ancho">
              Descripción<input value={nuevo.description} onChange={campo(nuevo, setNuevo, 'description')} />
            </label>
            <label>Duración (min)<input type="number" value={nuevo.duration} onChange={campo(nuevo, setNuevo, 'duration')} /></label>
            <label>Precio<input type="number" value={nuevo.price} onChange={campo(nuevo, setNuevo, 'price')} /></label>
          </div>
          <div className="admin-pie">
            <button className="boton boton-reserva" type="submit">Crear servicio</button>
          </div>
        </form>
      )}

      <div className="admin-caja">
        <table className="admin-tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Duración</th>
              <th>Precio</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {servicios.map((s) =>
              editandoId === s.id ? (
                <tr key={s.id}>
                  <td><input value={editado.name} onChange={campo(editado, setEditado, 'name')} /></td>
                  <td><input value={editado.description} onChange={campo(editado, setEditado, 'description')} /></td>
                  <td><input type="number" value={editado.duration} onChange={campo(editado, setEditado, 'duration')} /></td>
                  <td><input type="number" value={editado.price} onChange={campo(editado, setEditado, 'price')} /></td>
                  <td>
                    <div className="admin-acciones">
                      <button className="boton boton-borde" onClick={() => setEditandoId(null)}>Cancelar</button>
                      <button className="boton boton-reserva" onClick={guardarEdicion}>Guardar</button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td className="servicio-desc">{s.description}</td>
                  <td>{s.duration} min</td>
                  <td>${Number(s.price)}</td>
                  <td>
                    <div className="admin-acciones">
                      <button
                        className="boton boton-borde"
                        onClick={() => {
                          setEditandoId(s.id);
                          setEditado({ name: s.name, description: s.description || '', duration: s.duration, price: s.price });
                        }}
                      >
                        Editar
                      </button>
                      <button className="boton boton-borde" onClick={() => eliminar(s.id)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default AdminServicios;
