// Es un componente que envuelve a otro: si hay permiso, muestra lo que tiene adentro (children); si no, redirige. 

import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

function RutaProtegida({ children, soloAdmin }) {
  const { token, user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const sinPermiso = !token || (soloAdmin && user?.role !== 'admin');

  useEffect(() => {
    if (!token) {
      navigate('/login');
    } else if (soloAdmin && user?.role !== 'admin') {
      navigate('/');
    }
  }, [token, user, soloAdmin, navigate]);

  if (sinPermiso) {
    return null;
  }
  return children;
}

export default RutaProtegida;