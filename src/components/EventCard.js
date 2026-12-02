import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Modal,
} from 'react-native';

import { THEMES } from '../styles/colors';
import { useTasks } from '../context/TasksContext';

export default function EventCard({
  time,
  day,
  color,
  title,
  description,
  onEdit,
  onDelete,
}) {
  const { darkMode } = useTasks();
  const c = darkMode ? THEMES.dark : THEMES.light;
  const styles = createStyles(c);

  const [confirmVisible, setConfirmVisible] = useState(false);

  return (
    <>
      <View style={styles.eventCard}>
        <View style={styles.eventTimeBlock}>
          <Text style={styles.eventHour}>{time}</Text>
          <Text style={styles.eventDay}>{day}</Text>
        </View>

        <View
          style={[
            styles.eventAccent,
            { backgroundColor: color || '#A9C5E5' },
          ]}
        />

        <View style={styles.eventInfo}>
          <Text style={styles.eventTitle}>{title}</Text>

          {description ? (
            <Text style={styles.eventDescription}>
              {description}
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          {onEdit && (
            <Pressable
              style={styles.actionButton}
              onPress={onEdit}
            >
              <Text style={styles.editText}>
                ✎ Редагувати
              </Text>
            </Pressable>
          )}

          {onDelete && (
            <Pressable
              style={styles.actionButton}
              onPress={() => setConfirmVisible(true)}
            >
              <Text style={styles.deleteText}>
                × Видалити
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>
              Видалити подію?
            </Text>

            <Text style={styles.confirmDescription}>
              «{title}» буде видалено.
            </Text>

            <View style={styles.confirmActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setConfirmVisible(false)}
              >
                <Text style={styles.cancelText}>
                  Скасувати
                </Text>
              </Pressable>

              <Pressable
                style={styles.deleteButton}
                onPress={() => {
                  setConfirmVisible(false);
                  onDelete?.();
                }}
              >
                <Text style={styles.deleteButtonText}>
                  Видалити
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

function createStyles(c) {
  return StyleSheet.create({
    eventCard: {
      backgroundColor: c.card,
      borderRadius: 15,
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
    },
    eventTimeBlock: {
      width: 55,
    },
    eventHour: {
      fontSize: 16,
      fontWeight: '700',
      color: c.text,
    },
    eventDay: {
      fontSize: 9,
      color: c.mutedText,
      marginTop: 5,
    },
    eventAccent: {
      width: 3,
      height: 40,
      borderRadius: 3,
      marginHorizontal: 10,
    },
    eventInfo: {
      flex: 1,
      minWidth: 0,
    },
    eventTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: c.text,
    },
    eventDescription: {
      fontSize: 12,
      color: c.mutedText,
      marginTop: 5,
    },
    actions: {
      marginLeft: 8,
      alignItems: 'flex-end',
    },
    actionButton: {
      paddingVertical: 7,
    },
    editText: {
      color: c.secondaryText,
      fontSize: 11,
    },
    deleteText: {
      color: '#D98C8C',
      fontSize: 11,
    },
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    confirmCard: {
      backgroundColor: c.card,
      borderRadius: 18,
      padding: 22,
      width: '100%',
      maxWidth: 400,
    },
    confirmTitle: {
      fontSize: 19,
      fontWeight: '700',
      color: c.text,
      marginBottom: 12,
    },
    confirmDescription: {
      color: c.secondaryText,
      fontSize: 14,
      marginBottom: 20,
    },
    confirmActions: {
      flexDirection: 'row',
      gap: 10,
    },
    cancelButton: {
      flex: 1,
      backgroundColor: c.input,
      borderRadius: 10,
      padding: 12,
      alignItems: 'center',
    },
    cancelText: {
      color: c.text,
      fontWeight: '600',
    },
    deleteButton: {
      flex: 1,
      backgroundColor: '#D9534F',
      borderRadius: 10,
      padding: 12,
      alignItems: 'center',
    },
    deleteButtonText: {
      color: '#FFFFFF',
      fontWeight: '600',
    },
  });
}