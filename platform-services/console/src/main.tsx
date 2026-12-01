import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ensureAuthenticated } from './auth';
import { App } from './App';
import './index.css';

const root = createRoot(document.getElementById('root')!);

ensureAuthenticated()
  .then(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch((error: unknown) =>
    root.render(
      <div className="m-6 rounded-lg border border-bad/40 bg-bad/5 p-4 text-bad">
        {error instanceof Error ? error.message : String(error)}
      </div>,
    ),
  );
