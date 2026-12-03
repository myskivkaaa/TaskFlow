import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';

import {
  Platform,
  View,
  Text,
  Pressable,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import TasksScreen from '../screens/TasksScreen';
import CalendarScreen from '../screens/CalendarScreen';
import SettingsScreen from '../screens/SettingsScreen';

import { useTasks } from '../context/TasksContext';
import { THEMES } from '../styles/colors';

const Tab = createBottomTabNavigator();

// Іконки нижньої навігації
const TAB_ICONS = {
  'Головна': 'home-outline',
  'Завдання': 'list-outline',
  'Календар': 'calendar-outline',
  'Налаштування': 'settings-outline',
};

// Закріплена панель для вебверсії
function WebTabBar({ state, navigation, colors }) {
  return (
    <View
      nativeID="taskflow-tab-space"
      style={{
        height: 76,
        flexShrink: 0,
      }}
    >
      <View
        nativeID="taskflow-tab-bar"
        style={{
          flexDirection: 'row',
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 76,
          flexShrink: 0,
          paddingTop: 8,
          paddingBottom: 10,
        }}
      >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;

          const color = isFocused
            ? colors.text
            : colors.mutedText;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{
                selected: isFocused,
              }}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });

                if (
                  !isFocused &&
                  !event.defaultPrevented
                ) {
                  navigation.navigate(
                    route.name,
                    route.params
                  );
                }
              }}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 0,
              }}
            >
              <Ionicons
                name={TAB_ICONS[route.name]}
                size={22}
                color={color}
              />

              <Text
                numberOfLines={1}
                style={{
                  fontSize: 10,
                  lineHeight: 16,
                  marginTop: 3,
                  color,
                  fontWeight: isFocused
                    ? '600'
                    : '400',
                }}
              >
                {route.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function Navigation() {
  const { darkMode } = useTasks();
  const insets = useSafeAreaInsets();

  const colors = darkMode
    ? THEMES.dark
    : THEMES.light;

  const isWeb = Platform.OS === 'web';

  const navigationTheme = {
    ...(darkMode ? DarkTheme : DefaultTheme),

    colors: {
      ...(darkMode
        ? DarkTheme.colors
        : DefaultTheme.colors),

      primary: colors.text,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Tab.Navigator
        tabBar={
          isWeb
            ? (props) => (
                <WebTabBar
                  {...props}
                  colors={colors}
                />
              )
            : undefined
        }
        screenOptions={({ route }) => ({
          headerShown: false,

          tabBarIcon: ({ color }) => (
            <Ionicons
              name={TAB_ICONS[route.name]}
              size={22}
              color={color}
            />
          ),

          tabBarActiveTintColor: colors.text,
          tabBarInactiveTintColor: colors.mutedText,

          tabBarStyle: {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            height: 58 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 6),
            paddingTop: 7,
          },

          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '500',
          },

          sceneStyle: {
            backgroundColor: colors.background,
          },
        })}
      >
        <Tab.Screen
          name="Головна"
          component={HomeScreen}
        />

        <Tab.Screen
          name="Завдання"
          component={TasksScreen}
        />

        <Tab.Screen
          name="Календар"
          component={CalendarScreen}
        />

        <Tab.Screen
          name="Налаштування"
          component={SettingsScreen}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}