import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Modal,
} from 'react-native';

import { CATEGORY_COLORS, THEMES } from '../styles/colors';
import { useTasks } from '../context/TasksContext';

export default function TaskCard({
  task,
  onToggle,
  onEdit,
  onDelete,
}) {
  const { darkMode } = useTasks();
  const c = darkMode ? THEMES.dark : THEMES.light;
  const styles = createStyles(c);

  const [deleteVisible, setDeleteVisible] = useState(false);

  const confirmDelete = () => {
    setDeleteVisible(false);
    onDelete?.();
  };

  return (
    <View style={styles.taskCard}>
      <Pressable
        style={styles.checkbox}
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{
          checked: Boolean(task.done),
        }}
      >
        <View
          style={[
            styles.checkboxInner,
            task.done && styles.checked,
          ]}
        >
          {task.done && (
            <Text style={styles.checkmark}>✓</Text>
          )}
        </View>
      </Pressable>

      <View style={styles.taskInfo}>
        <Text
          style={[
            styles.taskTitle,
            task.done && styles.completed,
          ]}
        >
          {task.title}
        </Text>

        {task.description ? (
          <Text style={styles.taskDescription}>
            {task.description}
          </Text>
        ) : null}

        <View style={styles.taskMetadata}>
          <View
            style={[
              styles.categoryDot,
              {
                backgroundColor:
                  CATEGORY_COLORS[task.category] || '#D4C5E8',
              },
            ]}
          />

          <Text style={styles.taskCategory}>
            {task.category}
          </Text>
        </View>

        <Text
          style={[
            styles.priority,
            task.priority === 'Високий' &&
              styles.highPriority,
            task.priority === 'Низький' &&
              styles.lowPriority,
          ]}
        >
          {task.priority} пріоритет
        </Text>
      </View>

      <View style={styles.actions}>
        {onEdit && (
          <Pressable
            style={styles.actionButton}
            onPress={onEdit}
            accessibilityLabel="Редагувати завдання"
          >
            <Text style={styles.editText}>
              ✎ Редагувати
            </Text>
          </Pressable>
        )}

        {onDelete && (
          <Pressable
            style={styles.actionButton}
            onPress={() => setDeleteVisible(true)}
            accessibilityLabel="Видалити завдання"
          >
            <Text style={styles.deleteText}>
              × Видалити
            </Text>
          </Pressable>
        )}
      </View>

      {/* Підтвердження видалення */}
      <Modal
        visible={deleteVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.confirmModal}>
            <Text style={styles.confirmTitle}>
              Видалити завдання?
            </Text>

            <Text style={styles.confirmDescription}>
              «{task.title}» буде видалено.
            </Text>

            <View style={styles.confirmActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setDeleteVisible(false)}
              >
                <Text style={styles.cancelText}>
                  Скасувати
                </Text>
              </Pressable>

              <Pressable
                style={styles.deleteButton}
                onPress={confirmDelete}
              >
                <Text style={styles.deleteButtonText}>
                  Видалити
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function createStyles(c) {
  return StyleSheet.create({
    taskCard: {
      backgroundColor: c.card,
      borderRadius: 15,
      padding: 15,
      flexDirection: 'row',
      alignItems: 'center',
    },

    checkbox: {
      marginRight: 12,
      paddingVertical: 5,
    },

    checkboxInner: {
      width: 23,
      height: 23,
      borderRadius: 7,
      borderWidth: 1.5,
      borderColor: c.mutedText,
      alignItems: 'center',
      justifyContent: 'center',
    },

    checked: {
      backgroundColor: c.button,
      borderColor: c.button,
    },

    checkmark: {
      color: c.buttonText,
      fontSize: 15,
      fontWeight: '700',
    },

    taskInfo: {
      flex: 1,
      minWidth: 0,
    },

    taskTitle: {
      fontSize: 14,
      color: c.text,
      fontWeight: '600',
    },

    completed: {
      textDecorationLine: 'line-through',
      color: c.mutedText,
    },

    taskDescription: {
      fontSize: 12,
      color: c.secondaryText,
      marginTop: 5,
    },

    taskMetadata: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 8,
      gap: 6,
    },

    categoryDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },

    taskCategory: {
      fontSize: 11,
      color: c.secondaryText,
    },

    priority: {
      fontSize: 11,
      color: c.secondaryText,
      marginTop: 5,
    },

    highPriority: {
      color: '#D98C8C',
    },

    lowPriority: {
      color: '#8DBB9A',
    },

    actions: {
      marginLeft: 8,
      alignItems: 'flex-end',
      gap: 3,
    },

    actionButton: {
      paddingVertical: 8,
      paddingHorizontal: 4,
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

    confirmModal: {
      backgroundColor: c.card,
      width: '100%',
      maxWidth: 380,
      borderRadius: 18,
      padding: 22,
    },

    confirmTitle: {
      color: c.text,
      fontSize: 18,
      fontWeight: '700',
      marginBottom: 12,
    },

    confirmDescription: {
      color: c.secondaryText,
      fontSize: 13,
      lineHeight: 20,
      marginBottom: 20,
    },

    confirmActions: {
      flexDirection: 'row',
      gap: 10,
    },

    cancelButton: {
      flex: 1,
      padding: 13,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
    },

    cancelText: {
      color: c.text,
      fontSize: 12,
      fontWeight: '600',
    },

    deleteButton: {
      flex: 1,
      padding: 13,
      borderRadius: 10,
      backgroundColor: '#B95F5F',
      alignItems: 'center',
    },

    deleteButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
  });
}