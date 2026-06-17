/**
 * React Native App Entry Point
 * react-native-gesture-handler MUST be imported first
 */
import 'react-native-gesture-handler';
// Polyfill URL API for @microsoft/signalr (URL.pathname not implemented in RN)
import 'react-native-url-polyfill/auto';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
