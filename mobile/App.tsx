import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from './src/context/AuthContext';
import { SensorProvider } from './src/context/SensorContext';
import { EmergencyProvider } from './src/context/EmergencyContext';
import AppNavigator from './src/navigation/AppNavigator';
import { theme, colors } from './src/theme';
import { initializeNotifications } from './src/utils/notifications';
import { requestPermissions } from './src/utils/permissions';

LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
  'Sending `onAnimatedValueUpdate` with no listeners registered',
]);

function AppContent() {
  return <AppNavigator />;
}

export default function App() {
  useEffect(() => {
    initializeNotifications();
    requestPermissions();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={theme}>
          <AuthProvider>
            <SensorProvider>
              <EmergencyProvider>
                <StatusBar
                  barStyle="light-content"
                  backgroundColor={colors.background}
                  translucent={false}
                />
                <AppContent />
              </EmergencyProvider>
            </SensorProvider>
          </AuthProvider>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
