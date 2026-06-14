import { Platform, PermissionsAndroid, Alert, Linking } from 'react-native';

const PERMISSIONS = {
  android: {
    location: PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    coarseLocation: PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    backgroundLocation: PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
    microphone: PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    camera: PermissionsAndroid.PERMISSIONS.CAMERA,
    phoneState: PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
  },
  ios: {
    location: 'NSLocationWhenInUseUsageDescription',
    backgroundLocation: 'NSLocationAlwaysAndWhenInUseUsageDescription',
    microphone: 'NSMicrophoneUsageDescription',
    camera: 'NSCameraUsageDescription',
  },
} as const;

interface PermissionStatus {
  location: boolean;
  backgroundLocation: boolean;
  microphone: boolean;
  camera: boolean;
}

export async function requestPermissions(): Promise<PermissionStatus> {
  if (Platform.OS === 'android') {
    return requestAndroidPermissions();
  }
  return requestIOSPermissions();
}

async function requestAndroidPermissions(): Promise<PermissionStatus> {
  const result: PermissionStatus = {
    location: false,
    backgroundLocation: false,
    microphone: false,
    camera: false,
  };

  try {
    const granted = await PermissionsAndroid.requestMultiple([
      PERMISSIONS.android.location,
      PERMISSIONS.android.coarseLocation,
      PERMISSIONS.android.microphone,
      PERMISSIONS.android.camera,
    ]);

    result.location =
      granted[PERMISSIONS.android.location] === PermissionsAndroid.RESULTS.GRANTED;
    result.microphone =
      granted[PERMISSIONS.android.microphone] === PermissionsAndroid.RESULTS.GRANTED;
    result.camera =
      granted[PERMISSIONS.android.camera] === PermissionsAndroid.RESULTS.GRANTED;

    if (result.location) {
      const bgGranted = await PermissionsAndroid.request(
        PERMISSIONS.android.backgroundLocation
      );
      result.backgroundLocation =
        bgGranted === PermissionsAndroid.RESULTS.GRANTED;
    }
  } catch (error) {
    console.error('Android permission request error:', error);
  }

  return result;
}

async function requestIOSPermissions(): Promise<PermissionStatus> {
  return {
    location: true,
    backgroundLocation: true,
    microphone: true,
    camera: true,
  };
}

export async function checkPermissions(): Promise<PermissionStatus> {
  if (Platform.OS === 'android') {
    return checkAndroidPermissions();
  }
  return { location: true, backgroundLocation: true, microphone: true, camera: true };
}

async function checkAndroidPermissions(): Promise<PermissionStatus> {
  const result: PermissionStatus = {
    location: false,
    backgroundLocation: false,
    microphone: false,
    camera: false,
  };

  try {
    result.location =
      (await PermissionsAndroid.check(PERMISSIONS.android.location)) ||
      (await PermissionsAndroid.check(PERMISSIONS.android.coarseLocation));
    result.microphone = await PermissionsAndroid.check(
      PERMISSIONS.android.microphone
    );
    result.camera = await PermissionsAndroid.check(PERMISSIONS.android.camera);
    result.backgroundLocation = await PermissionsAndroid.check(
      PERMISSIONS.android.backgroundLocation
    );
  } catch (error) {
    console.error('Android permission check error:', error);
  }

  return result;
}

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PERMISSIONS.android.location,
        {
          title: 'Location Permission',
          message:
            'Guardian AI needs access to your location for accident detection and emergency response.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }
  return true;
}

export async function requestMicrophonePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PERMISSIONS.android.microphone,
        {
          title: 'Microphone Permission',
          message:
            'Guardian AI needs microphone access to record witness statements after an accident.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }
  return true;
}

export async function requestBackgroundLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PERMISSIONS.android.backgroundLocation,
        {
          title: 'Background Location Permission',
          message:
            'Guardian AI needs background location access to protect you while driving.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }
  return true;
}

export function showPermissionDeniedAlert(permission: string): void {
  Alert.alert(
    'Permission Required',
    `Guardian AI needs ${permission} access to function properly. Please enable it in Settings.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open Settings', onPress: () => Linking.openSettings() },
    ]
  );
}
