import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';

import App from './App';

if (
  Platform.OS === 'web' &&
  typeof document !== 'undefined'
) {
  // Запобігання автоматичному масштабуванню
  // під час введення тексту в Safari
  const style = document.createElement('style');

  style.textContent = `
    @media (max-width: 768px) {
      input, textarea, select {
        font-size: 16px !important;
      }
    }
  `;

  document.head.appendChild(style);

  // Іконка для початкового екрана iPhone
  const icon = document.createElement('link');

  icon.rel = 'apple-touch-icon';
  icon.href = '/apple-touch-icon.png';
  icon.sizes = '180x180';

  document.head.appendChild(icon);

  // Назва вебзастосунку
  document.title = 'TaskFlow';
}

registerRootComponent(App);