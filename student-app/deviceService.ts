import * as Device from 'expo-device';
import * as Application from 'expo-application';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = '@smart_attendance_device_id';

/**
 * Get a persistent unique device ID
 * Combines OS-specific IDs with local storage to ensure persistence
 */
export async function getDeviceId(): Promise<string> {
    try {
        // 1. Try to get from storage first
        const storedId = await AsyncStorage.getItem(DEVICE_ID_KEY);
        if (storedId) {
            return storedId;
        }

        // 2. Generate new ID based on platform
        let newId;
        if (Platform.OS === 'android') {
            newId = Application.getAndroidId();
        } else if (Platform.OS === 'ios') {
            newId = await Application.getIosIdForVendorAsync();
        } else {
            newId = `${Device.modelName}-${Date.now()}`;
        }

        // Fallback if platform APIs fail
        if (!newId) {
            newId = `fallback-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        }

        // 3. Store for future use
        await AsyncStorage.setItem(DEVICE_ID_KEY, newId);
        return newId;
    } catch (error) {
        console.error('Error getting device ID:', error);
        return `error-${Date.now()}`;
    }
}

export async function getDeviceInfo() {
    return {
        deviceId: await getDeviceId(),
        model: Device.modelName,
        osVersion: Device.osVersion,
        platform: Platform.OS,
    };
}
