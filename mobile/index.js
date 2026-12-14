// index.js
import './polyfill'
// Defines the notification background task at start, as expo-notifications requires (ARCHITECTURE.md §7).
import './src/features/alarms/data-access/alarm-task'
// Registers the task that draws the home-screen widgets with the app closed (ARCHITECTURE.md §8).
import './src/features/widget/data-access/widget-task'
import 'expo-router/entry'
