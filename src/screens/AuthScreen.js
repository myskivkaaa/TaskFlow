import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';

import { supabase } from '../lib/supabase';

export default function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const showMessage = (text) => {
    setMessage(text);

    if (Platform.OS !== 'web') {
      Alert.alert('TaskFlow', text);
    }
  };

  // Вхід або реєстрація
  const handleSubmit = async () => {
    if (loading) return;

    setMessage('');

    if (!email.trim() || !password) {
      showMessage('Введи email і пароль.');
      return;
    }

    if (mode === 'register' && password.length < 6) {
      showMessage(
        'Пароль має містити мінімум 6 символів.'
      );
      return;
    }

    setLoading(true);

    try {
      if (mode === 'register') {
        const { data, error } =
          await supabase.auth.signUp({
            email: email.trim(),
            password,
          });

        if (error) throw error;

        if (!data.session) {
          showMessage(
            'Перевір пошту та підтвердь email, після чого увійди.'
          );
        }
      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (error) throw error;
      }
    } catch (error) {
      showMessage(
        error.message || 'Виникла помилка. Спробуй ще раз.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Перемикання між входом і реєстрацією
  const changeMode = (nextMode) => {
    if (loading) return;

    setMode(nextMode);
    setMessage('');
    setPassword('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === 'ios' ? 'padding' : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.logo}>
          TaskFlow
        </Text>

        <Text style={styles.subtitle}>
          Плануй свій день. Керуй своїм часом.
        </Text>

        <View style={styles.card}>
          <Text style={styles.title}>
            {mode === 'register'
              ? 'Реєстрація'
              : 'Вхід'}
          </Text>

          <Text style={styles.label}>
            Електронна пошта
          </Text>

          <TextInput
            style={styles.input}
            placeholder="example@gmail.com"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />

          <Text style={styles.label}>
            Пароль
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Введи пароль"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />

          {message ? (
            <Text style={styles.message}>
              {message}
            </Text>
          ) : null}

          <TouchableOpacity
            style={[
              styles.button,
              loading && styles.disabledButton,
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading
                ? 'Зачекай...'
                : mode === 'register'
                  ? 'Зареєструватися'
                  : 'Увійти'}
            </Text>
          </TouchableOpacity>

          {mode === 'login' ? (
            <TouchableOpacity
              onPress={() => changeMode('register')}
              disabled={loading}
            >
              <Text style={styles.switchText}>
                Немає акаунта? Зареєструватися
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => changeMode('login')}
              disabled={loading}
            >
              <Text style={styles.switchText}>
                Повернутися до входу
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },

  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  logo: {
    fontSize: 36,
    fontWeight: '800',
    color: '#111111',
    textAlign: 'center',
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 14,
    color: '#777777',
    textAlign: 'center',
    marginBottom: 35,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    width: '100%',
    maxWidth: 420,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111111',
    marginBottom: 24,
    textAlign: 'center',
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },

  input: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: '#111111',
    backgroundColor: '#FFFFFF',
    marginBottom: 18,
  },

  button: {
    backgroundColor: '#111111',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  switchText: {
    color: '#555555',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 20,
  },

  message: {
    color: '#555555',
    fontSize: 13,
    marginBottom: 12,
    textAlign: 'center',
  },
});