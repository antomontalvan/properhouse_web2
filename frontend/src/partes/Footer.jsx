import { useLocation } from 'react-router-dom';

function Footer() {
  const location = useLocation();

  // En el panel de admin no va el footer del sitio
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="footer">
      <div className="footer-fila">
        <span className="footer-marca">PROPER HOUSE.<sup>®</sup></span>
        <p className="footer-frase">
          Un buen corte. Una charla que sigue.<br />
          Un lugar al que siempre volvés.
        </p>
      </div>
      <div className="footer-pie">
        <span>© Proper House Studio · Since 2019</span>
        <span>Buenos Aires, AR</span>
      </div>
    </footer>
  );
}

export default Footer;