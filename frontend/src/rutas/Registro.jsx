import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { registrar, limpiarErrores } from '../store/slices/authSlice';
import { API } from '../config';

function Registro() {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { registroStatus, registroError } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(limpiarErrores());
  }, [dispatch]);

  // Cuando el registro sale bien, mandamos al login
  useEffect(() => {
    if (registroStatus === 'succeeded') {
      navigate('/login');
    }
  }, [registroStatus, navigate]);

  const enviar = (e) => {
    e.preventDefault();
    dispatch(registrar({ name, username, email, password }));
  };

  return (
    // Dos columnas: la foto a la izquierda y el formulario a la derecha (en celular, solo el formulario)
    <div className="acceso">
      <img className="acceso-foto" src={`${API}/images/silla-proper.png`} alt="Silla de barbero de Proper House" />

      <section className="form-caja">
        <h1 className="titulo">Crear cuenta</h1>

        <form onSubmit={enviar}>
          <label>Nombre y apellido</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />

          <label>Usuario</label>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="@tuusuario" required />

          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

          <label>Contraseña (mínimo 6 caracteres)</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />

          {registroError && <p className="mensaje-error">{registroError}</p>}

          <button className="boton" type="submit" disabled={registroStatus === 'loading'}>
            {registroStatus === 'loading' ? 'Creando...' : 'Crear cuenta'}
          </button>
        </form>

        <p className="form-pie">
          ¿Ya tenés cuenta? <Link to="/login">Ingresá</Link>
        </p>
      </section>
    </div>
  );
}

export default Registro;