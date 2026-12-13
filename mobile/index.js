// index.js
import './polyfill'
// Defines the notification background task at start, as expo-notifications requires (ARCHITECTURE.md §7).
import './src/features/alarms/data-access/alarm-task'
import 'expo-router/entry'
