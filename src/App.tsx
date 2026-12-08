import { TurnaroundProvider } from './state/TurnaroundContext';
import { Workspace } from './components/Workspace';

export function App() {
  return (
    <TurnaroundProvider>
      <Workspace />
    </TurnaroundProvider>
  );
}
