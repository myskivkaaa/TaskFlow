import React, { useEffect, useState } from 'react';
import {
  View,
  ActivityIndicator,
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

  useEffect(() => {
    let mounted = true;

    // Відновлення збереженої сесії користувача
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

    // Відстеження входу та виходу з акаунта
    const { data: authListener } =
      supabase.auth.onAuthStateChange(
        (event, newSession) => {
          if (!mounted) return;

          setSession(newSession);
        }
      );

    // Очищення підписки
    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Екран завантаження
  if (loading) {
    return (
      <SafeAreaProvider>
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
      </SafeAreaProvider>
    );
  }

  // Основний інтерфейс застосунку
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />

      {session ? (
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
  );
}