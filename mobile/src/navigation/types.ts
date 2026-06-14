import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  DashboardTab: undefined;
  RiskMonitorTab: undefined;
  EmergencyTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
  CrashHistory: undefined;
  CrashDetail: { crashId: string };
  Insurance: undefined;
  InsuranceDetail: { reportId: string };
  Witness: { crashEventId: string };
  Settings: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
