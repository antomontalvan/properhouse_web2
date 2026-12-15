import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { login, limpiarErrores } from '../store/slices/authSlice';
import { API } from '../config';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, status, error } = useSelector((state) => state.auth);

  // Al entrar a la pantalla borramos errores viejos
  useEffect(() => {
    dispatch(limpiarErrores());
  }, [dispatch]);

  // Si hay sesión iniciada, vamos a la community
  useEffect(() => {
    if (token) {
      navigate('/community');
    }
  }, [token, navigate]);

  const enviar = (e) => {
    e.preventDefault();
    dispatch(login({ email, password }));
  };

  return (
    // Dos columnas: la foto a la izquierda y el formulario a la derecha (en celular, solo el formulario)
    <div className="acceso">
      <img className="acceso-foto" src={`${API}/images/silla-proper.png`} alt="Silla de barbero de Proper House" />

      <section className="form-caja">
        <h1 className="titulo">Ingresar</h1>

        <form onSubmit={enviar}>
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

          <label>Contraseña</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

          {error && <p className="mensaje-error">{error}</p>}

          <button className="boton" type="submit" disabled={status === 'loading'}>
            {status === 'loading' ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p className="form-pie">
          ¿No tenés cuenta? <Link to="/registro">Registrate</Link>
        </p>
      </section>
    </div>
  );
}

export default Login;