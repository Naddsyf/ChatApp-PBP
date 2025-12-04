import React, { useState } from "react";
import { View, Text, TextInput, Button, StyleSheet, Alert } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword 
} from "firebase/auth";
import { 
    auth, 
    db,
    collection, 
    doc, 
    setDoc 
} from "../firebase";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

const AUTH_DOMAIN = "@chatapp.dev";

export default function LoginScreen({ navigation }: Props) {
    const [username, setUsername] = useState<string>("");
    const [password, setPassword] = useState<string>("");

    const saveCredentials = async (userIdentifier: string, userPassword: string) => {
        try {
            await AsyncStorage.setItem('userIdentifier', userIdentifier);
            await AsyncStorage.setItem('userPassword', userPassword);
        } catch (error) {
            console.log('Error saving credentials:', error);
        }
    };

    const saveUsernameToFirestore = async (uid: string, username: string) => {
        try {
            const userRef = doc(db, "users", uid);
            await setDoc(userRef, {
                username: username,
                createdAt: new Date().toISOString(),
            });
        } catch (error) {
            console.log("Error saving username to Firestore:", error);
        }
    };

    const handleAuth = async (isRegister: boolean) => {
        if (!username.trim() || !password.trim()) {
            Alert.alert("Error", "Username dan Password harus diisi.");
            return;
        }

        const authEmail = username.trim().toLowerCase() + AUTH_DOMAIN;

        try {
            let userCredential;

            if (isRegister) {
                userCredential = await createUserWithEmailAndPassword(auth, authEmail, password);
                
                await saveUsernameToFirestore(userCredential.user.uid, username.trim());
                
                Alert.alert("Success", `Registrasi Username '${username}' Berhasil!`);

            } else {
                userCredential = await signInWithEmailAndPassword(auth, authEmail, password);
                Alert.alert("Success", "Login Berhasil!");
            }
            
            await saveCredentials(username.trim(), password);

        } catch (error: any) {
            const errorMessage = error.message || "Terjadi kesalahan saat otentikasi.";
            Alert.alert(isRegister ? "Register Failed" : "Login Failed", errorMessage);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Login/Register (Username)</Text>
            
            <TextInput
                style={styles.input}
                placeholder="Username"
                value={username}
                onChangeText={setUsername}
                keyboardType="default"
                autoCapitalize="none"
            />
            
            <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />

            <View style={styles.buttonContainer}>
                <Button title="Login" onPress={() => handleAuth(false)} />
                <Button title="Register" onPress={() => handleAuth(true)} color="#2ECC71" />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        justifyContent: "center", 
        padding: 20 
    },
    title: { 
        fontSize: 26, 
        textAlign: "center", 
        marginBottom: 30 
    },
    input: {
        borderWidth: 1,
        padding: 12,
        borderRadius: 8,
        marginBottom: 15,
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: 10,
    }
});