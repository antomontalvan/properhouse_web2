//Es el punto de entrada: lo primero que ejecuta Vite.
//.render(<App />) dibuja ahí adentro el componente App.

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css'; // Carga los estilos para toda la pagina
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);