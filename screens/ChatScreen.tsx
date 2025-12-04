import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    Button,
    FlatList,
    StyleSheet,
    Alert,
    Image,
    TouchableOpacity,
    PermissionsAndroid,
} from "react-native";
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
    launchImageLibrary, 
    launchCamera, 
    ImagePickerResponse, 
    Asset 
} from 'react-native-image-picker';
import {
    addDoc,
    serverTimestamp,
    query,
    orderBy,
    onSnapshot,
    db,
    doc,
    getDoc
} from "../firebase";
import { messagesCollection, auth } from "../firebase";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";
import { signOut } from "firebase/auth";

const MOCK_UPLOAD_URL = "https://picsum.photos/400/300"; 

type MessageType = {
    id: string;
    text?: string;
    imageUrl?: string; 
    user: string;
    createdAt: { seconds: number; nanoseconds: number } | null;
    isOffline?: boolean;
    timestamp?: number;
};

type Props = NativeStackScreenProps<RootStackParamList, "Chat">;

const STORAGE_KEY = 'chat_messages';
const OFFLINE_KEY = 'offline_messages';

export default function ChatScreen({ navigation }: Props) {
    const user = auth.currentUser;
    const [currentUsername, setCurrentUsername] = useState<string>("Memuat..."); 

    const [message, setMessage] = useState<string>("");
    const [messages, setMessages] = useState<MessageType[]>([]);
    const [offlineMessages, setOfflineMessages] = useState<MessageType[]>([]);
    const [isOnline, setIsOnline] = useState<boolean>(true);
    const [isUploading, setIsUploading] = useState<boolean>(false);

    // --- PERBAIKAN: FUNGSI MEMINTA IZIN STORAGE DI RUNTIME ---
    const requestStoragePermission = async () => {
        try {
            // Cek API level untuk menggunakan izin yang sesuai
            const permission = 
                PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES || 
                PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
                
            const granted = await PermissionsAndroid.request(permission, {
                title: "Akses Penyimpanan",
                message: "Izinkan aplikasi mengakses galeri Anda untuk mengirim gambar.",
                buttonNeutral: "Tanya Nanti",
                buttonNegative: "Tolak",
                buttonPositive: "Izinkan"
            });
            if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
                Alert.alert("Izin Ditolak", "Aplikasi tidak dapat mengakses gambar Anda.");
                return false;
            }
            return true;
        } catch (err) {
            console.warn(err);
            return false;
        }
    };
    // ----------------------------------------------------

    const fetchUsername = async (uid: string) => {
        try {
            const userRef = doc(db, "users", uid);
            const userSnap = await getDoc(userRef);

            if (userSnap.exists()) {
                const fetchedUsername = userSnap.data().username;
                setCurrentUsername(fetchedUsername);
            } else {
                setCurrentUsername(user?.email || "Unknown User");
            }
        } catch (error) {
            console.log("Error fetching username:", error);
            setCurrentUsername(user?.email || "Unknown User");
        }
    };
    
    useEffect(() => {
        // Panggil izin saat screen dimuat
        requestStoragePermission(); 
        
        if (user?.uid) {
            fetchUsername(user.uid);
        } else {
            setCurrentUsername("Unknown User");
        }

        loadMessagesFromStorage();
        loadOfflineMessages();

        const unsubscribeNetInfo = NetInfo.addEventListener(state => {
            const connected = state.isConnected === true;
            setIsOnline(connected);
            
            if (connected) {
                syncOfflineMessages();
            }
        });

        const q = query(messagesCollection, orderBy("createdAt", "asc"));
        
        const unsubFirestore = onSnapshot(
            q, 
            (snapshot) => {
                const list: MessageType[] = [];
                snapshot.forEach((doc) => {
                    const data = doc.data() as Omit<MessageType, "id">;
                    list.push({
                        id: doc.id,
                        text: data.text,
                        imageUrl: data.imageUrl,
                        user: data.user,
                        createdAt: data.createdAt || null,
                        isOffline: false,
                    });
                });
                setMessages(list);
                saveMessagesToStorage(list);
            },
            (error) => {
                console.log('Firestore error:', error);
            }
        );

        return () => {
            unsubscribeNetInfo();
            unsubFirestore();
        };
    }, [user?.uid]);

    const loadMessagesFromStorage = async () => {
        try {
            const storedMessages = await AsyncStorage.getItem(STORAGE_KEY);
            if (storedMessages) {
                setMessages(JSON.parse(storedMessages));
            }
        } catch (error) {
            console.log('Error loading messages from storage:', error);
        }
    };

    const saveMessagesToStorage = async (msgs: MessageType[]) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(msgs));
        } catch (error) {
            console.log('Error saving messages to storage:', error);
        }
    };

    const loadOfflineMessages = async () => {
        try {
            const stored = await AsyncStorage.getItem(OFFLINE_KEY);
            if (stored) {
                setOfflineMessages(JSON.parse(stored));
            }
        } catch (error) {
            console.log('Error loading offline messages:', error);
        }
    };

    const saveOfflineMessages = async (msgs: MessageType[]) => {
        try {
            await AsyncStorage.setItem(OFFLINE_KEY, JSON.stringify(msgs));
        } catch (error) {
            console.log('Error saving offline messages:', error);
        }
    };

    const mockUploadImage = async (asset: Asset): Promise<string | null> => {
        setIsUploading(true);
        await new Promise((resolve) => setTimeout(resolve as () => void, 2000)); 
        
        if (asset.uri) {
            setIsUploading(false);
            Alert.alert("Sukses", "Simulasi upload berhasil!");
            return asset.uri; 
        }

        setIsUploading(false);
        return null; 
    };

    const syncOfflineMessages = async () => {
        try {
            const stored = await AsyncStorage.getItem(OFFLINE_KEY);
            if (!stored) return;

            const offlineMsgs: MessageType[] = JSON.parse(stored);
            if (offlineMsgs.length === 0) return;

            for (const msg of offlineMsgs) {
                try {
                    const messageData: any = {
                        user: msg.user, 
                        createdAt: serverTimestamp(),
                    };

                    if (msg.text) {
                        messageData.text = msg.text;
                    }
                    if (msg.imageUrl) {
                        messageData.imageUrl = msg.imageUrl;
                    }

                    await addDoc(messagesCollection, messageData);
                } catch (error) {
                    console.log('Failed to sync message:', error);
                }
            }

            await AsyncStorage.removeItem(OFFLINE_KEY);
            setOfflineMessages([]);
            Alert.alert("Sync Berhasil", `${offlineMsgs.length} pesan offline telah dikirim.`);
        } catch (error) {
            console.log('Error syncing offline messages:', error);
        }
    };

    const handleSignOut = async () => {
        try {
            await AsyncStorage.removeItem('userIdentifier'); 
            await AsyncStorage.removeItem('userPassword');
            await signOut(auth);
        } catch (error) {
            Alert.alert("Sign Out Failed", "Gagal keluar. Coba lagi.");
        }
    };
    
    const sendImageMessage = async (asset: Asset) => {
        setIsUploading(true);
        const imageUrl = await mockUploadImage(asset); 

        if (!imageUrl) {
            setIsUploading(false);
            return;
        }

        const newMessage: MessageType = {
            id: `temp_img_${Date.now()}`,
            imageUrl: imageUrl, 
            user: currentUsername,
            createdAt: null,
            isOffline: !isOnline,
            timestamp: Date.now(),
        };
        
        setOfflineMessages(prev => [...prev, newMessage]);

        if (!isOnline) {
            await saveOfflineMessages([...offlineMessages, newMessage]);
            setIsUploading(false);
            return;
        }

        try {
            await addDoc(messagesCollection, {
                imageUrl: imageUrl, 
                user: currentUsername,
                createdAt: serverTimestamp(),
            } as any);
        } catch (error) {
            console.log('Failed to send image to Firestore:', error);
            Alert.alert('Error', 'Gagal mengirim gambar. Tersimpan di offline.');
            
            await saveOfflineMessages([...offlineMessages, newMessage]);
        } finally {
            setIsUploading(false);
        }
    };

    const openImagePicker = async (source: 'library' | 'camera') => {
        // Cek izin sebelum membuka picker
        const hasPermission = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES || PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
        );
        
        if (!hasPermission) {
            const granted = await requestStoragePermission();
            if (!granted) return;
        }
        
        const options = {
            mediaType: 'photo' as const,
            includeBase64: false,
            maxWidth: 800,
            maxHeight: 800,
        };

        const result: ImagePickerResponse = source === 'camera' 
            ? await launchCamera(options)
            : await launchImageLibrary(options);

        if (result.didCancel || result.errorCode) {
            return;
        }

        const asset = result.assets?.[0];
        if (!asset || !asset.uri) {
            Alert.alert('Error', 'Gambar tidak valid');
            return;
        }
        
        sendImageMessage(asset);
    };


    const pickImage = () => {
        Alert.alert(
            'Pilih Gambar',
            'Pilih sumber gambar',
            [
                { text: 'Galeri', onPress: () => openImagePicker('library') },
                { text: 'Kamera', onPress: () => openImagePicker('camera') },
                { text: 'Batal', style: 'cancel' }
            ]
        );
    };

    const sendMessage = async () => {
        if (!message.trim()) return;

        const newMessage: MessageType = {
            id: `temp_${Date.now()}`,
            text: message,
            user: currentUsername,
            createdAt: null,
            isOffline: true,
            timestamp: Date.now(),
        };

        if (!isOnline) {
            const updatedOffline = [...offlineMessages, newMessage];
            setOfflineMessages(updatedOffline);
            await saveOfflineMessages(updatedOffline);
            setMessage("");
            return;
        }

        try {
            await addDoc(messagesCollection, {
                text: message,
                user: currentUsername,
                createdAt: serverTimestamp(), 
            } as any);
            setMessage("");
        } catch (error) {
            console.log('Failed to send to Firestore:', error);
            
            const updatedOffline = [...offlineMessages, newMessage];
            setOfflineMessages(updatedOffline);
            await saveOfflineMessages(updatedOffline);
            setMessage("");
        }
    };

    const allMessages = [...messages, ...offlineMessages].sort((a, b) => {
        const timeA = a.createdAt?.seconds || a.timestamp || 0;
        const timeB = b.createdAt?.seconds || b.timestamp || 0;
        return timeA - timeB;
    });

    const renderItem = ({ item }: { item: MessageType }) => (
        <View
            style={[
                styles.msgBox,
                item.user === currentUsername ? styles.myMsg : styles.otherMsg,
                item.imageUrl ? styles.msgBoxWithImage : {},
            ]}
        >
            <Text style={styles.sender}>
                {item.user}
                {item.isOffline && " (Belum Terkirim)"}
            </Text>
            
            {item.text && <Text>{item.text}</Text>}
            
            {item.imageUrl && (
                <Image 
                    source={{ uri: item.imageUrl }} 
                    style={styles.imageMessage}
                    resizeMode="contain"
                />
            )}
        </View>
    );

    useEffect(() => {
        navigation.setOptions({
            title: `Chat - ${currentUsername}`,
            headerRight: () => (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {isUploading && (
                        <Text style={{ marginRight: 10, color: 'gray' }}>
                            Mengunggah...
                        </Text>
                    )}
                    <Text style={{ marginRight: 10, fontSize: 16 }}>
                        {isOnline ? '🟢' : '🔴'}
                    </Text>
                    <Button onPress={handleSignOut} title="Logout" color="#FF6347" />
                </View>
            ),
        });
    }, [navigation, currentUsername, isOnline, isUploading]);

    return (
        <View style={{ flex: 1 }}>
            {!isOnline && (
                <View style={styles.offlineBanner}>
                    <Text style={styles.offlineText}>
                        Mode Offline - {offlineMessages.length} pesan belum terkirim
                    </Text>
                </View>
            )}

            {isOnline && offlineMessages.length > 0 && (
                <View style={styles.syncBanner}>
                    <Text style={styles.syncText}>
                        Mengirim {offlineMessages.length} pesan offline...
                    </Text>
                </View>
            )}

            <FlatList
                data={allMessages}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={{ padding: 10 }}
            />

            <View style={styles.inputRow}>
                <TouchableOpacity onPress={pickImage} style={styles.imageButton} disabled={isUploading}>
                    <Text style={styles.imageButtonText}>📷</Text>
                </TouchableOpacity>
                
                <TextInput
                    style={styles.input}
                    placeholder={isUploading ? "Mengunggah gambar..." : "Ketik pesan..."}
                    value={message}
                    onChangeText={setMessage}
                    editable={!isUploading}
                />
                <Button title="Kirim" onPress={sendMessage} disabled={isUploading} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    msgBox: {
        padding: 10,
        marginVertical: 6,
        borderRadius: 6,
        maxWidth: "80%",
    },
    msgBoxWithImage: {
        paddingBottom: 5, 
    },
    myMsg: {
        backgroundColor: "#d1f0ff", 
        alignSelf: "flex-end", 
    },
    otherMsg: {
        backgroundColor: "#eee",
        alignSelf: "flex-start", 
    },
    sender: {
        fontWeight: "bold",
        fontSize: 12,
        marginBottom: 2,
    },
    inputRow: {
        flexDirection: "row",
        padding: 10,
        borderTopWidth: 1,
        borderColor: "#ccc",
        alignItems: 'center',
    },
    input: {
        flex: 1,
        borderWidth: 1,
        marginRight: 10,
        marginLeft: 10,
        padding: 8,
        borderRadius: 6,
    },
    offlineBanner: {
        backgroundColor: '#FFA500',
        padding: 10,
        alignItems: 'center',
    },
    offlineText: {
        color: 'white',
        fontWeight: 'bold',
    },
    syncBanner: {
        backgroundColor: '#4CAF50',
        padding: 10,
        alignItems: 'center',
    },
    syncText: {
        color: 'white',
        fontWeight: 'bold',
    },
    imageButton: {
        padding: 8,
        backgroundColor: '#E0E0E0',
        borderRadius: 6,
    },
    imageButtonText: {
        fontSize: 24,
    },
    imageMessage: {
        width: 200,
        height: 200,
        marginTop: 5,
        borderRadius: 8,
    },
});