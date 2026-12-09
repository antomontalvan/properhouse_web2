// Es el componente raíz: de acá cuelga el resto del sitio.
// Un componente es una función que devuelve lo que se ve en pantalla (eso que parece HTML se llama JSX).
// BrowserRouter tiene que envolver toda la app. Header y Footer quedan fuera de <Rutas />, por eso se ven siempre.
// Provider le da el store a toda la app

import { Provider } from 'react-redux'; 
import { BrowserRouter } from 'react-router-dom';
import store from './store';
import Header from './partes/Header';
import Footer from './partes/Footer';
import Rutas from './Rutas';

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Header />
        <main className="pagina">
          <Rutas />
        </main>
        <Footer />
      </BrowserRouter>
    </Provider>
  );
}

export default App;