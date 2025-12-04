import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { View, Text, StyleSheet } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from "./screens/LoginScreen";
import ChatScreen from "./screens/ChatScreen";
import { auth, onAuthStateChanged, signInWithEmailAndPassword } from "./firebase";

type UserType = {
    uid: string;
    email: string | null;
} | null;

export type RootStackParamList = {
    Login: undefined;
    Chat: { name: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// Domain palsu, harus sama dengan di LoginScreen.tsx
const AUTH_DOMAIN = "@chatapp.dev"; 

export default function App() {
    const [user, setUser] = useState<UserType>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isSubscribed = true;

        const attemptAutoLogin = async () => {
            const savedIdentifier = await AsyncStorage.getItem('userIdentifier');
            const savedPassword = await AsyncStorage.getItem('userPassword');

            if (savedIdentifier && savedPassword && isSubscribed) {
                const authEmail = savedIdentifier.toLowerCase() + AUTH_DOMAIN;
                
                try {
                    const userCredential = await signInWithEmailAndPassword(auth, authEmail, savedPassword);
                    const userData = {
                        uid: userCredential.user.uid,
                        email: userCredential.user.email
                    };
                    setUser(userData);
                } catch (error) {
                    console.log('Auto-login failed. Clearing credentials.', error);
                    // Jika auto-login gagal (password berubah atau user dihapus), hapus kredensial lama
                    await AsyncStorage.removeItem('userIdentifier');
                    await AsyncStorage.removeItem('userPassword');
                }
            }
            
            if (isSubscribed) {
                setLoading(false);
            }
        };

        // Langsung cek status Auth Firebase, yang akan dipicu jika login manual/auto-login berhasil
        const unsub = onAuthStateChanged(auth, async (u) => {
            if (isSubscribed) {
                const userData = u ? { uid: u.uid, email: u.email } : null;
                setUser(userData);
                setLoading(false);
            }
        });

        // Panggil auto-login jika tidak ada sesi aktif (u=null pada onAuthStateChanged awal)
        if (!user && loading) {
            attemptAutoLogin();
        }

        return () => {
            isSubscribed = false;
            unsub();
        };
    }, []);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <Text>Checking Authentication Status...</Text>
            </View>
        );
    }

    if (!user) {
        return (
            <NavigationContainer>
                <Stack.Navigator>
                    <Stack.Screen 
                        name="Login" 
                        component={LoginScreen} 
                        options={{ headerShown: false }}
                    />
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    return (
        <NavigationContainer>
            <Stack.Navigator>
                <Stack.Screen name="Chat" component={ChatScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
});