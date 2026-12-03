import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';

import App from './App';

if (
  Platform.OS === 'web' &&
  typeof document !== 'undefined'
) {
  const style = document.createElement('style');

  style.textContent = `
    html, body {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      overflow: hidden;
      overscroll-behavior: none;
    }

    #root {
      width: 100%;
      height: 100%;
      height: 100dvh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* Закріплення нижньої навігації */
    #taskflow-tab-bar {
      position: fixed !important;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 100;
      box-sizing: border-box;
      height: calc(76px + env(safe-area-inset-bottom, 0px));
      padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px));
    }

    /* Резервування місця під навігацію */
    #taskflow-tab-space {
      height: calc(76px + env(safe-area-inset-bottom, 0px));
      flex-shrink: 0;
    }

    /* Запобігання автоматичному масштабуванню */
    @media (max-width: 768px) {
      input, textarea, select {
        font-size: 16px !important;
      }
    }
  `;

  document.head.appendChild(style);

  // Іконка початкового екрана iPhone
  const icon = document.createElement('link');

  icon.rel = 'apple-touch-icon';
  icon.href = '/apple-touch-icon.png';
  icon.sizes = '180x180';

  document.head.appendChild(icon);

  document.title = 'TaskFlow';
}

registerRootComponent(App);