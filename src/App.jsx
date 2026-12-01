import { useEffect, useRef } from 'react';
import { Game } from './game/engine.js';

// React hosts the game: one full-screen canvas, sized to the device,
// with the game loop and all rendering living in the Game class.
export default function App() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const game = new Game(canvasRef.current);
    const onResize = () => game.resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    // pause the game and its sound whenever the app isn't on screen
    const onVis = () => game.setPaused(document.hidden);
    const onHide = () => game.setPaused(true);
    const onShow = () => { if (!document.hidden) game.setPaused(false); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('pageshow', onShow);
    window.addEventListener('blur', onHide);
    window.addEventListener('focus', onShow);
    game.start();
    return () => {
      game.stop();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('pageshow', onShow);
      window.removeEventListener('blur', onHide);
      window.removeEventListener('focus', onShow);
    };
  }, []);

  return (
    <div style={{
      position: 'fixed', inset: 0, display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)',
      boxSizing: 'border-box',
    }}>
      <canvas ref={canvasRef} style={{ imageRendering: 'pixelated', display: 'block', touchAction: 'none' }} />
    </div>
  );
}
