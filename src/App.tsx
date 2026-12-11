import { StudioShell } from './core/components/StudioShell';
import { PlatformProvider } from './core/PlatformContext';

export function App() {
  return (
    <PlatformProvider>
      <StudioShell />
    </PlatformProvider>
  );
}

export default App;
