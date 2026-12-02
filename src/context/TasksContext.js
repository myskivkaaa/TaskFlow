
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Text,
  View,
  AppState,
  Platform,
} from 'react-native';

import { initialTasks } from '../data/initialTasks';
import { supabase } from '../lib/supabase';

import {
  loadOfflineData,
  saveOfflineData,
} from '../lib/offlineStorage';

import {
  mergeData,
  isEqual,
} from '../lib/mergeData';

const TasksContext = createContext();

const defaultHabits = [
  { id: '1', name: 'Кроки', records: {} },
  { id: '2', name: 'Читання', records: {} },
  { id: '3', name: 'Вода', records: {} },
];

const defaultWeeklyBlocks = [
  {
    id: 'university',
    title: 'УНІВЕРСИТЕТ',
    items: [],
  },
];

function createTimeoutSignal(ms = 15000) {
  const controller = new AbortController();

  setTimeout(() => {
    controller.abort();
  }, ms);

  return controller.signal;
}

function createId() {
  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

function createDefaultData() {
  return {
    tasks: initialTasks,
    events: [],
    habits: defaultHabits,
    weeklyBlocks: defaultWeeklyBlocks,
    showWeeklyBlock: true,
    showHabitsBlock: true,
    userName: '',
    darkMode: false,
  };
}

function normalizeData(saved) {
  return {
    tasks: Array.isArray(saved?.tasks)
      ? saved.tasks
      : initialTasks,

    events: Array.isArray(saved?.events)
      ? saved.events
      : [],

    habits: Array.isArray(saved?.habits)
      ? saved.habits
      : defaultHabits,

    weeklyBlocks: Array.isArray(saved?.weeklyBlocks)
      ? saved.weeklyBlocks
      : defaultWeeklyBlocks,

    showWeeklyBlock: saved?.showWeeklyBlock ?? true,
    showHabitsBlock: saved?.showHabitsBlock ?? true,

    userName: saved?.userName ?? '',
    darkMode: saved?.darkMode ?? false,

  };
}

export function TasksProvider({ children, userId }) {
  const [data, setData] = useState(createDefaultData);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const [syncStatus, setSyncStatus] =
    useState('loading');

  const [syncConflict, setSyncConflict] =
    useState(false);

  const currentRef = useRef(createDefaultData());
  const baseRef = useRef(null);
  const versionRef = useRef(null);

  const readyRef = useRef(false);
  const mountedRef = useRef(false);
  const syncingRef = useRef(false);
  const syncRequestedRef = useRef(false);
  const initializedRef = useRef(false);

  const timerRef = useRef(null);
  const storageQueueRef = useRef(Promise.resolve());
  const syncRef = useRef(null);

  // Збереження даних у пам'яті пристрою
  const persistLocal = () => {
    const snapshot = {
      data: currentRef.current,
      base: baseRef.current,
      version: versionRef.current,
    };

    storageQueueRef.current =
      storageQueueRef.current
        .catch(() => {})
        .then(() =>
          saveOfflineData(userId, snapshot)
        )
        .catch((error) => {
          console.error(
            'Помилка локального збереження:',
            error.message
          );

          if (mountedRef.current) {
            setSaveError(error.message);
            setSyncStatus('error');
          }

          throw error;
        });

    return storageQueueRef.current;
  };

  // Застосування даних до екранів
  const applyData = (nextData) => {
    currentRef.current = nextData;

    if (mountedRef.current) {
      setData(nextData);
    }
  };

  // Планування синхронізації
  const scheduleSync = (delay = 500) => {
    if (!mountedRef.current) return;

    clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      syncRef.current?.();
    }, delay);
  };

  // Зміна локальних даних
  const changeData = (updater) => {
    if (!readyRef.current) return;

    const previous = currentRef.current;
    const next = updater(previous);

    if (isEqual(previous, next)) return;

    applyData(next);

    setSyncStatus('pending');

    persistLocal().catch(() => {});

    scheduleSync();
  };

  // Оновлення окремого поля
  const setField = (field, value) => {
    changeData((previous) => ({
      ...previous,

      [field]:
        typeof value === 'function'
          ? value(previous[field])
          : value,
    }));
  };

  // Синхронізація із Supabase
  const syncWithSupabase = async () => {
  if (
    !mountedRef.current ||
    !userId ||
    !initializedRef.current
  ) {
    return;
  }

  if (syncingRef.current) {
    syncRequestedRef.current = true;
    return;
  }

  syncingRef.current = true;
  syncRequestedRef.current = false;

  console.log('TaskFlow: початок синхронізації');

    try {
      if (
        Platform.OS === 'web' &&
        typeof navigator !== 'undefined' &&
        navigator.onLine === false
      ) {
        throw new Error('Немає інтернету');
      }

      setSyncStatus('syncing');

      // Очікуємо локального збереження
      try {
        await storageQueueRef.current;
      } catch {
        await persistLocal();
      }

      // Максимум 5 спроб при одночасних змінах
      for (let attempt = 0; attempt < 5; attempt++) {
        if (!mountedRef.current) return;

        const { data: row, error: readError } =
          await supabase
            .from('user_data')
            .select('data, version')
            .eq('user_id', userId)
            .abortSignal(createTimeoutSignal())
            .maybeSingle();

        if (readError) throw readError;

        if (!mountedRef.current) return;

        // Створення запису нового користувача
        if (!row) {
          // Не відновлюємо автоматично видалений запис
          if (baseRef.current !== null) {
            throw new Error(
              'Запис користувача відсутній у Supabase'
            );
          }

          const snapshot = currentRef.current;

          const { data: inserted, error } =
            await supabase
              .from('user_data')
              .insert({
                user_id: userId,
                data: snapshot,
              })
              .select('data, version')
              .abortSignal(createTimeoutSignal())
              .single();

          // Інший пристрій міг створити запис раніше
          if (error?.code === '23505') {
            continue;
          }

          if (error) throw error;

          if (!mountedRef.current) return;

          baseRef.current = normalizeData(inserted.data);
          versionRef.current = inserted.version;

          readyRef.current = true;

          await persistLocal();

          setLoading(false);
          setLoadError(null);

          continue;
        }

        const remote = normalizeData(row.data);

        // Перше завантаження
        if (baseRef.current === null) {
          baseRef.current = remote;
          versionRef.current = row.version;

          applyData(remote);

          readyRef.current = true;

          await persistLocal();

          setLoading(false);
          setLoadError(null);
        }

        // Об'єднання локальних і серверних змін
        const merged = mergeData(
          baseRef.current,
          currentRef.current,
          remote
        );

        baseRef.current = remote;
        versionRef.current = row.version;

        applyData(merged);

        readyRef.current = true;

        await persistLocal();

        setLoading(false);
        setLoadError(null);

        if (!mountedRef.current) return;

        // Якщо змін немає, записувати нічого не потрібно
        if (isEqual(currentRef.current, remote)) {
          setSyncStatus('synced');
          setSyncConflict(false);
          setSaveError(null);

          console.log(
            'TaskFlow: дані синхронізовано'
          );

          return;
        }

        const snapshot = currentRef.current;
        const expectedVersion = versionRef.current;

        // Оновлення тільки за умови збігу версій
        const { data: updated, error: updateError } =
          await supabase
            .from('user_data')
            .update({
              data: snapshot,
            })
            .eq('user_id', userId)
            .eq('version', expectedVersion)
            .select('data, version')
            .abortSignal(createTimeoutSignal())
            .maybeSingle();

        if (updateError) throw updateError;

        if (!mountedRef.current) return;

        // Версія змінилася на іншому пристрої
        if (!updated) {
          setSyncConflict(true);

          console.log(
            'TaskFlow: повторне об’єднання даних'
          );

          continue;
        }

        const confirmed = normalizeData(updated.data);

        // Зберігаємо зміни, зроблені під час запиту
        const latest = mergeData(
          snapshot,
          currentRef.current,
          confirmed
        );

        baseRef.current = confirmed;
        versionRef.current = updated.version;

        applyData(latest);

        await persistLocal();

        if (
          isEqual(currentRef.current, baseRef.current)
        ) {
          setSyncStatus('synced');
          setSyncConflict(false);
          setSaveError(null);

          console.log(
            'TaskFlow: дані збережено в Supabase'
          );

          return;
        }
      }

      setSyncStatus('pending');

      scheduleSync(2000);
    } catch (error) {
      console.warn(
        'TaskFlow: синхронізація недоступна:',
        error.message
      );

      if (!mountedRef.current) return;

      setSaveError(error.message);
      setSyncStatus('error');

      if (!readyRef.current) {
        setLoadError(error.message);
        setLoading(false);
      }

      // Повторна спроба через 10 секунд
      scheduleSync(10000);
    } finally {
      syncingRef.current = false;

      if (mountedRef.current) {
        if (syncRequestedRef.current) {
          syncRequestedRef.current = false;

          if (!timerRef.current) {
            scheduleSync(300);
          }
        } else if (
          readyRef.current &&
          !isEqual(
            currentRef.current,
            baseRef.current
          ) &&
          !timerRef.current
        ) {
          scheduleSync(1000);
        }
      }
    }
  };

  syncRef.current = syncWithSupabase;

  // Початкове завантаження та Realtime
  useEffect(() => {
    mountedRef.current = true;

    let cancelled = false;
    let channel = null;

    async function initialize() {
      try {
        if (!userId) {
          throw new Error(
            'Користувач не авторизований'
          );
        }

        // Спочатку читаємо локальні дані
        const cached = await loadOfflineData(userId);

        if (cancelled) return;

        if (cached?.data && cached?.base) {
          baseRef.current =
            normalizeData(cached.base);

          versionRef.current = cached.version;

          applyData(
            normalizeData(cached.data)
          );

          readyRef.current = true;

          setLoading(false);
          setLoadError(null);
          setSyncStatus('pending');

          console.log(
            'TaskFlow: локальні дані завантажено'
          );
        }

        initializedRef.current = true;

        // Підписка на зміни з інших пристроїв
        channel = supabase
          .channel(`taskflow-user-${userId}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'user_data',
              filter: `user_id=eq.${userId}`,
            },
            (payload) => {
              if (cancelled) return;

              console.log(
                'TaskFlow Realtime: отримано зміни',
                payload.eventType
              );

              scheduleSync(100);
            }
          )
          .subscribe((status, error) => {
            if (cancelled) return;

            console.log('TaskFlow Realtime:', status);

            if (status === 'SUBSCRIBED') {
              scheduleSync(100);
            }

            if (
              status === 'CHANNEL_ERROR' ||
              status === 'TIMED_OUT' ||
              status === 'CLOSED'
            ) {
              console.warn(
                'TaskFlow Realtime: проблема підключення',
                error?.message || status
              );
            }
          });

        await syncRef.current?.();
      } catch (error) {
        if (cancelled) return;

        setLoadError(error.message);
        setLoading(false);
        setSyncStatus('error');
      }
    }

    initialize();

    // Регулярна перевірка синхронізації
    const interval = setInterval(() => {
      syncRef.current?.();
    }, 10000);

    // Синхронізація при поверненні в застосунок
    const appSubscription =
      AppState.addEventListener(
        'change',
        (state) => {
          if (state === 'active') {
            scheduleSync(100);
          }
        }
      );

    const handleOnline = () => {
      scheduleSync(100);
    };

    const handleOffline = () => {
      if (!cancelled) {
        setSyncStatus('offline');
      }
    };

    // Події підключення до інтернету у браузері
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined'
    ) {
      window.addEventListener(
        'online',
        handleOnline
      );

      window.addEventListener(
        'offline',
        handleOffline
      );
    }

    return () => {
      cancelled = true;
      mountedRef.current = false;
      readyRef.current = false;
      initializedRef.current = false;
      syncRequestedRef.current = false;

      clearTimeout(timerRef.current);
      timerRef.current = null;
      clearInterval(interval);

      appSubscription.remove();

      if (channel) {
        supabase.removeChannel(channel);
      }

      if (
        Platform.OS === 'web' &&
        typeof window !== 'undefined'
      ) {
        window.removeEventListener(
          'online',
          handleOnline
        );

        window.removeEventListener(
          'offline',
          handleOffline
        );
      }
    };
  }, [userId]);

  // Дані застосунку
  const {
    tasks,
    events,
    habits,
    weeklyBlocks,
    showWeeklyBlock,
    showHabitsBlock,
    userName,
    darkMode,
  } = data;

  // ==========================
  // ЗАВДАННЯ
  // ==========================

  const addTask = (newTask) => {
    setField('tasks', (previous) => [
      ...previous,
      {
        ...newTask,
        id: newTask.id ?? createId(),
      },
    ]);
  };

  const updateTask = (updatedTask) => {
    setField('tasks', (previous) =>
      previous.map((task) =>
        task.id === updatedTask.id
          ? { ...task, ...updatedTask }
          : task
      )
    );
  };

  const deleteTask = (id) => {
    setField('tasks', (previous) =>
      previous.filter((task) => task.id !== id)
    );
  };

  const toggleTask = (id) => {
    setField('tasks', (previous) =>
      previous.map((task) =>
        task.id === id
          ? { ...task, done: !task.done }
          : task
      )
    );
  };

  // ==========================
  // ПОДІЇ
  // ==========================

  const addEvent = (newEvent) => {
    setField('events', (previous) => [
      ...previous,
      {
        ...newEvent,
        id: newEvent.id ?? createId(),
      },
    ]);
  };

  const updateEvent = (updatedEvent) => {
    setField('events', (previous) =>
      previous.map((event) =>
        event.id === updatedEvent.id
          ? { ...event, ...updatedEvent }
          : event
      )
    );
  };

  const deleteEvent = (id) => {
    setField('events', (previous) =>
      previous.filter((event) => event.id !== id)
    );
  };

  // ==========================
  // ЗВИЧКИ
  // ==========================

  const addHabit = (name) => {
    if (!name?.trim()) return;

    setField('habits', (previous) => [
      ...previous,
      {
        id: createId(),
        name: name.trim(),
        records: {},
      },
    ]);
  };

  const updateHabit = (id, name) => {
    if (!name?.trim()) return;

    setField('habits', (previous) =>
      previous.map((habit) =>
        habit.id === id
          ? { ...habit, name: name.trim() }
          : habit
      )
    );
  };

  const deleteHabit = (id) => {
    setField('habits', (previous) =>
      previous.filter((habit) => habit.id !== id)
    );
  };

  const toggleHabit = (id, date) => {
    setField('habits', (previous) =>
      previous.map((habit) => {
        if (habit.id !== id) return habit;

        const records = { ...habit.records };

        if (records[date]) {
          delete records[date];
        } else {
          records[date] = true;
        }

        return { ...habit, records };
      })
    );
  };

  // ==========================
  // ТИЖНЕВІ БЛОКИ
  // ==========================

  const addWeeklyBlock = (title) => {
    if (!title?.trim()) return;

    const newBlock = {
      id: createId(),
      title: title.trim(),
      items: [],
    };

    setField('weeklyBlocks', (previous) => [
      ...previous,
      newBlock,
    ]);

    return newBlock;
  };

  const updateWeeklyBlock = (id, title) => {
    if (!title?.trim()) return;

    setField('weeklyBlocks', (previous) =>
      previous.map((block) =>
        block.id === id
          ? { ...block, title: title.trim() }
          : block
      )
    );
  };

  const deleteWeeklyBlock = (id) => {
    if (id === 'university') return;

    setField('weeklyBlocks', (previous) =>
      previous.filter((block) => block.id !== id)
    );
  };

  const addWeeklyItem = (
    item,
    blockId = 'university'
  ) => {
    if (!item?.title?.trim() || !item.date) return;

    const newItem = {
      id: createId(),
      title: item.title.trim(),
      date: item.date,
      done: false,
    };

    setField('weeklyBlocks', (previous) =>
      previous.map((block) =>
        block.id === blockId
          ? {
              ...block,
              items: [...block.items, newItem],
            }
          : block
      )
    );
  };

  const toggleWeeklyItem = (
    id,
    blockId = 'university'
  ) => {
    setField('weeklyBlocks', (previous) =>
      previous.map((block) =>
        block.id === blockId
          ? {
              ...block,
              items: block.items.map((item) =>
                item.id === id
                  ? { ...item, done: !item.done }
                  : item
              ),
            }
          : block
      )
    );
  };

  const deleteWeeklyItem = (
    id,
    blockId = 'university'
  ) => {
    setField('weeklyBlocks', (previous) =>
      previous.map((block) =>
        block.id === blockId
          ? {
              ...block,
              items: block.items.filter(
                (item) => item.id !== id
              ),
            }
          : block
      )
    );
  };

  // ==========================
  // НАЛАШТУВАННЯ
  // ==========================

  const setShowWeeklyBlock = (value) =>
    setField('showWeeklyBlock', value);

  const setShowHabitsBlock = (value) =>
    setField('showHabitsBlock', value);

  const setUserName = (value) =>
    setField('userName', value);

  const setDarkMode = (value) =>
    setField('darkMode', value);

  // Сумісність з іншими екранами
  const universityBlock = weeklyBlocks.find(
    (block) => block.id === 'university'
  );

  const weeklyItems =
    universityBlock?.items || [];

  const weeklyTitle =
    universityBlock?.title || 'УНІВЕРСИТЕТ';

  const setWeeklyTitle = (title) => {
    updateWeeklyBlock('university', title);
  };

  // Екран завантаження
  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <ActivityIndicator
          size="large"
          color="#111111"
        />
      </View>
    );
  }

  // Помилка, якщо локальних даних ще немає
  if (loadError && !readyRef.current) {
    return (
      <View
        style={{
          flex: 1,
          padding: 30,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            color: '#D9534F',
            textAlign: 'center',
          }}
        >
          Не вдалося завантажити дані.
          Перевірте підключення до інтернету.
        </Text>

        <Text
          onPress={() => syncRef.current?.()}
          style={{
            marginTop: 20,
            textDecorationLine: 'underline',
          }}
        >
          Спробувати ще раз
        </Text>
      </View>
    );
  }

  return (
    <TasksContext.Provider
      value={{
        tasks,
        events,
        habits,

        weeklyBlocks,
        weeklyItems,
        weeklyTitle,

        showWeeklyBlock,
        showHabitsBlock,

        userName,
        darkMode,
        

        addTask,
        updateTask,
        deleteTask,
        toggleTask,

        addEvent,
        updateEvent,
        deleteEvent,

        addHabit,
        updateHabit,
        deleteHabit,
        toggleHabit,

        addWeeklyBlock,
        updateWeeklyBlock,
        deleteWeeklyBlock,

        addWeeklyItem,
        toggleWeeklyItem,
        deleteWeeklyItem,

        setWeeklyTitle,
        setShowWeeklyBlock,
        setShowHabitsBlock,

        setUserName,
        setDarkMode,

        syncStatus,
        syncConflict,
        saveError,

        syncNow: () => syncRef.current?.(),
      }}
    >
      {children}
    </TasksContext.Provider>
  );
}

export function useTasks() {
  return useContext(TasksContext);
}
