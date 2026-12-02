import { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { THEMES } from '../styles/colors';
import { useTasks } from '../context/TasksContext';

export default function AddEventModal({
  visible,
  onClose,
  onSave,
  event = null,
  selectedDate,
}) {
  const { darkMode } = useTasks();
  const c = darkMode ? THEMES.dark : THEMES.light;
  const styles = createStyles(c);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('12:00');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setTitle(event?.title || '');
      setDescription(event?.description || '');
      setDate(event?.date || selectedDate || '');
      setTime(event?.time || '12:00');
      setError('');
    }
  }, [visible, event, selectedDate]);

  const saveEvent = () => {
    if (!title.trim()) {
      setError('Введи назву події');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Введи дату у форматі РРРР-ММ-ДД');
      return;
    }

    const [year, month, day] = date.split('-').map(Number);
    const parsedDate = new Date(year, month - 1, day);

    if (
      parsedDate.getFullYear() !== year ||
      parsedDate.getMonth() !== month - 1 ||
      parsedDate.getDate() !== day
    ) {
      setError('Введи правильну дату');
      return;
    }

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      setError('Введи правильний час у форматі ГГ:ХХ');
      return;
    }

    const eventData = {
      title: title.trim(),
      description: description.trim(),
      date,
      time,
      color: event?.color || '#A9C5E5',
    };

    onSave(
      event
        ? { ...eventData, id: event.id }
        : eventData
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modal}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.heading}>
              {event ? 'Редагувати подію' : 'Нова подія'}
            </Text>

            <Text style={styles.label}>Назва</Text>
            <TextInput
              style={styles.input}
              placeholder="Назва події"
              placeholderTextColor={c.mutedText}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Дата</Text>
            <TextInput
              style={styles.input}
              placeholder="РРРР-ММ-ДД"
              placeholderTextColor={c.mutedText}
              value={date}
              onChangeText={setDate}
            />

            <Text style={styles.label}>Час</Text>
            <TextInput
              style={styles.input}
              placeholder="ГГ:ХХ"
              placeholderTextColor={c.mutedText}
              value={time}
              onChangeText={setTime}
            />

            <Text style={styles.label}>Опис або місце</Text>
            <TextInput
              style={[styles.input, styles.description]}
              placeholder="Необов'язково"
              placeholderTextColor={c.mutedText}
              value={description}
              onChangeText={setDescription}
              multiline
            />

            {error ? (
              <Text style={styles.error}>{error}</Text>
            ) : null}

            <Pressable
              style={styles.saveButton}
              onPress={saveEvent}
            >
              <Text style={styles.saveText}>
                {event ? 'Зберегти зміни' : 'Додати подію'}
              </Text>
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={onClose}
            >
              <Text style={styles.cancelText}>
                Скасувати
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createStyles(c) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'center',
      padding: 20,
    },
    modal: {
      backgroundColor: c.card,
      borderRadius: 20,
      padding: 22,
      maxHeight: '90%',
      width: '100%',
      maxWidth: 540,
      alignSelf: 'center',
    },
    heading: {
      fontSize: 21,
      fontWeight: '700',
      color: c.text,
      marginBottom: 20,
    },
    label: {
      fontSize: 13,
      color: c.secondaryText,
      fontWeight: '600',
      marginBottom: 8,
    },
    input: {
      backgroundColor: c.input,
      borderRadius: 11,
      padding: 14,
      fontSize: 14,
      color: c.text,
      marginBottom: 15,
    },
    description: {
      minHeight: 75,
      textAlignVertical: 'top',
    },
    error: {
      color: '#D98C8C',
      fontSize: 12,
      marginBottom: 12,
    },
    saveButton: {
      backgroundColor: c.button,
      padding: 15,
      borderRadius: 11,
      alignItems: 'center',
    },
    saveText: {
      color: c.buttonText,
      fontWeight: '600',
    },
    cancelButton: {
      padding: 13,
      alignItems: 'center',
    },
    cancelText: {
      color: c.secondaryText,
    },
  });
}