import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import './index.css';
import App from './App';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import Toaster from './components/Toaster';
import { LanguageProvider } from './i18n';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider><ThemeProvider><AuthProvider><App /><Toaster /></AuthProvider></ThemeProvider></LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
);
