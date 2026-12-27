import { StrictMode, Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/schibsted-grotesk/latin-400.css';
import '@fontsource/schibsted-grotesk/latin-500.css';
import '@fontsource/schibsted-grotesk/latin-600.css';
import './index.css';
import App from './App';
import { useAtlas } from './store/atlas';

class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    return this.state.error
      ? <div className="notice" role="alert"><p>Algo falló y el atlas se detuvo. / The atlas stopped because of an error: {this.state.error.message}</p><button className="btn" onClick={() => location.reload()}>Recargar / Reload</button></div>
      : this.props.children;
  }
}
if (import.meta.env.DEV || import.meta.env.VITE_TEST) (window as unknown as { atlas: unknown }).atlas = useAtlas;
createRoot(document.getElementById('root')!).render(<StrictMode><Boundary><App /></Boundary></StrictMode>);
