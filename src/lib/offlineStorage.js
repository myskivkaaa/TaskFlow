import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'taskflow_offline_v1:';

// Окреме сховище для кожного акаунта
function getKey(userId) {
  if (!userId) {
    throw new Error('Не вказано ID користувача');
  }

  return `${PREFIX}${userId}`;
}

// Завантаження локальних даних
export async function loadOfflineData(userId) {
  const saved = await AsyncStorage.getItem(
    getKey(userId)
  );

  return saved ? JSON.parse(saved) : null;
}

// Збереження локальних даних
export async function saveOfflineData(userId, state) {
  await AsyncStorage.setItem(
    getKey(userId),
    JSON.stringify(state)
  );
}

// Видалення локальної копії
export async function clearOfflineData(userId) {
  await AsyncStorage.removeItem(getKey(userId));
}