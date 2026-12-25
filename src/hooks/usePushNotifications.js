import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { notificationsAPI } from "../services/api";

// How incoming notifications are presented while the app is foregrounded.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Registers the device's Expo push token with the backend for the logged-in
// user. Both members (to receive notifications) and admins (to receive
// password reset requests) register their tokens.
export default function usePushNotifications(user) {
  const registered = useRef(false);

  useEffect(() => {
    if (!user || registered.current) return;
    registered.current = true;

    const register = async () => {
      try {
        if (!Device.isDevice) {
          console.log("Push notifications require a physical device");
          return;
        }

        const { status: existingStatus } =
          await Notifications.getPermissionsAsync();
        let status = existingStatus;
        if (existingStatus !== "granted") {
          const requested = await Notifications.requestPermissionsAsync();
          status = requested.status;
        }
        if (status !== "granted") {
          console.log("Push notification permission not granted");
          return;
        }

        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
          });
        }

        const projectId =
          Constants?.expoConfig?.extra?.eas?.projectId ||
          Constants?.easConfig?.projectId;

        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId,
        });
        if (tokenData?.data) {
          await notificationsAPI.registerToken(tokenData.data);
        }
      } catch (error) {
        console.log("Push registration failed:", error?.message || error);
      }
    };

    register();
  }, [user]);
}
