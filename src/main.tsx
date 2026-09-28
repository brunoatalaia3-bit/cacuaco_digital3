import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Limpar o localStorage antigo para migração 100% para API PHP / MySQL
if (typeof window !== 'undefined' && window.localStorage) {
  const chavesAntigas = [
    'cacuaco_news_prod_v3',
    'cacuaco_municipal_users_prod_v1',
    'cacuaco_admin_hero_slides_v2',
    'cacuaco_admin_org_data_v2',
    'cacuaco_comunicados_institucional',
    'cacuaco_admin_schools_prod_v3',
    'cacuaco_citizen_protocols_prod_v1',
    'cacuaco_custom_api_url'
  ];
  chavesAntigas.forEach(key => localStorage.removeItem(key));
  console.log('Chaves antigas do localStorage removidas.');
}

// Proteção contra 'Cannot set property fetch of #<Window> which has only a getter'
if (typeof window !== 'undefined') {
  try {
    let currentFetch = window.fetch;
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (!desc || !desc.set) {
      Object.defineProperty(window, 'fetch', {
        get: () => currentFetch,
        set: (val) => {
          currentFetch = val;
        },
        configurable: true,
        enumerable: true,
      });
    }
  } catch {
    // Modo restrito
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
