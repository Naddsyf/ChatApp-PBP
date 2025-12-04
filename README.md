# ChatApp Sederhana (Komunikasi Aplikasi Perangkat Bergerak)

Proyek ini adalah implementasi aplikasi chat real-time menggunakan React Native dan Firebase Firestore. Proyek ini dikembangkan sebagai pemenuhan Tugas Pengembangan Aplikasi Perangkat Bergerak yang berfokus pada fitur konektivitas dan manajemen data.

## Fitur Tugas Wajib yang Diimplementasikan

Proyek ini berhasil mengimplementasikan seluruh fitur wajib:
1. **Autentikasi Pengguna menggunakan Username & Password:**

    * Pengguna masuk menggunakan Username dan Password.

    * Sistem secara internal memetakan Username ke Email palsu (@chatapp.dev) untuk otentikasi Firebase.

    * Username asli disimpan di koleksi Firestore (users) untuk ditampilkan di antarmuka chat (ChatScreen.tsx).

2. **Auto-Login (Sesi Persisten):**

    * Kredensial Username dan Password disimpan di AsyncStorage setelah login pertama.

    * App.tsx secara otomatis mencoba login kembali (signInWithEmailAndPassword) saat aplikasi dibuka untuk mempertahankan sesi.

3. **Mode Offline (Offline-First):**

    * Menggunakan NetInfo untuk mendeteksi status koneksi.

    * Pesan yang dikirim saat offline disimpan di AsyncStorage.

    * Pesan diantrekan dan disinkronkan ke Firestore secara otomatis saat koneksi internet pulih.

4. **Upload Gambar:**

    * Pengguna dapat memilih gambar dari galeri/kamera menggunakan react-native-image-picker.

    * Implementasi Mock: Untuk tujuan demonstrasi dan menghindari biaya Cloud Storage, fitur ini menggunakan Simulasi Upload (Mock Upload). Aplikasi menyimpan URI lokal/cache gambar dan tidak mengirimkannya ke server sungguhan. Dalam produksi, mock ini harus diganti dengan logika pengiriman file biner ke layanan hosting (seperti AWS S3 atau server kustom).

## Persyaratan Sistem

Untuk menjalankan proyek ini, pastikan Anda memiliki lingkungan pengembangan React Native yang sudah disiapkan di Windows:

* Node.js (Versi LTS)

* Java Development Kit (JDK)

* Android Studio (dengan SDK dan Emulator yang berfungsi)

* Git Bash atau Command Prompt (CMD)

## Cara Menjalankan Proyek (Windows)

Lakukan semua langkah di bawah ini di folder utama proyek (D:\Chat\ChatApp).

1. **Instalasi Dependensi**

    Pastikan semua package sudah terinstal:

    ```npm install``` 


    ```npm install @react-native-community/netinfo @react-native-async-storage/async-storage react-native-image-picker```


2. **Konfigurasi Awal**

    * Pastikan file firebase.ts telah dikonfigurasi dengan kunci Firebase Anda dan mengekspor semua fungsi yang diperlukan (db, doc, getDoc, setDoc).
    * Pastikan emulator Android Anda sudah terbuka dan berjalan.

3. **Luncurkan Aplikasi (Dua Terminal)**

    Buka dua jendela terminal (CMD/Git Bash) yang berbeda:

    **Terminal 1: Metro Bundler (Compiler)**


    ```npx react-native start```


    (Biarkan terminal ini berjalan di latar belakang.)

    **Terminal 2: Build dan Install Aplikasi**

    ```npx react-native run-android```


4. **Pengujian Fitur Username Login**

    * Saat aplikasi muncul, lakukan Register menggunakan Username (bukan email). Username ini akan menjadi identitas Anda di chat.

    * Uji fitur Auto-Login dengan menutup aplikasi dari recent apps dan membukanya kembali.

5. **Pengujian Fitur Upload Gambar**

    Untuk menguji upload gambar di emulator yang galeri/mediascanner-nya rusak:

    * Gunakan adb push untuk memasukkan gambar ke folder DCIM/Camera di emulator.

        ```adb push "D:\lokasi\gambar\anda.jpg" /sdcard/DCIM/Camera```


    * Di aplikasi, tekan tombol 📷 dan cari file tersebut melalui jalur Penyimpanan Internal di pemilih media.

