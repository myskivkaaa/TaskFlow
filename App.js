import React, { useEffect, useState } from 'react';

import {
  View,
  ActivityIndicator,
  Platform,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Navigation from './src/navigation/Navigation';
import { TasksProvider } from './src/context/TasksContext';
import AuthScreen from './src/screens/AuthScreen';
import { supabase } from './src/lib/supabase';

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [webHeight, setWebHeight] = useState(null);

  // Адаптація висоти під мобільний браузер
  useEffect(() => {
    if (
      Platform.OS !== 'web' ||
      typeof window === 'undefined'
    ) {
      return;
    }

    const updateHeight = () => {
      const height =
        window.visualViewport?.height ||
        window.innerHeight;

      setWebHeight(Math.floor(height));
    };

    updateHeight();

    window.addEventListener('resize', updateHeight);

    window.visualViewport?.addEventListener(
      'resize',
      updateHeight
    );

    return () => {
      window.removeEventListener(
        'resize',
        updateHeight
      );

      window.visualViewport?.removeEventListener(
        'resize',
        updateHeight
      );
    };
  }, []);

  // Відновлення сесії користувача
  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        const { data, error } =
          await supabase.auth.getSession();

        if (error) throw error;

        if (mounted) {
          setSession(data.session);
        }
      } catch (error) {
        console.warn(
          'Помилка авторизації:',
          error.message
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initializeAuth();

    const { data: authListener } =
      supabase.auth.onAuthStateChange(
        (event, newSession) => {
          if (!mounted) return;

          setSession(newSession);
        }
      );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Контейнер з урахуванням доступної висоти
  const containerStyle =
    Platform.OS === 'web' && webHeight !== null
      ? {
          height: webHeight,
          width: '100%',
          overflow: 'hidden',
        }
      : {
          flex: 1,
        };

  return (
    <View style={containerStyle}>
      <SafeAreaProvider style={{ flex: 1 }}>
        <StatusBar style="dark" />

        {loading ? (
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
            }}
          >
            <ActivityIndicator
              size="large"
              color="#111111"
            />
          </View>
        ) : session ? (
          <TasksProvider
            key={session.user.id}
            userId={session.user.id}
          >
            <Navigation />
          </TasksProvider>
        ) : (
          <AuthScreen />
        )}
      </SafeAreaProvider>
    </View>
  );
}