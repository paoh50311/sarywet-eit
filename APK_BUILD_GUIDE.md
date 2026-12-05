# Smart ID — ဖုန်း App & Android APK ထုတ်နည်းလမ်းညွှန်

ဖုန်းတွင် အသုံးပြုရန် **နည်းလမ်း (၂) မျိုး** အသင့်ပြင်ဆင်ပေးထားပါသည်။

---

## နည်းလမ်း (၁) — အမြန်ဆုံး & Google Login အပြည့်အစုံ (PWA Install)
APK မထုတ်ဘဲ ချက်ချင်း ဖုန်း App အတိုင်း ထည့်သုံးနိုင်ပါသည် (Offline cache + Full-screen icon အပါအဝင်):
1. Android တွင် **Google Chrome** (သို့) iPhone တွင် **Safari** ဖြင့် App URL ကို ဖွင့်ပါ။
2. App ထဲရှိ **Install App** ခလုတ် (Login အောက်ခြေ၊ မီနူး သို့မဟုတ် Settings ထဲ) ကို နှိပ်ပြီး **Install / Add to Home screen** လုပ်ပါ။

---

## နည်းလမ်း (၂) — GitHub Actions မှ Android APK ထုတ်ယူနည်း

### အဆင့် (၁) — GitHub ထဲသို့ Push လုပ်ပါ
1. GitHub တွင် Repository အသစ်တစ်ခု ဖန်တီးပါ (ဥပမာ `smart-id`)။
2. ဤပရောဂျက်ဖိုင်အားလုံးကို `main` branch ထဲသို့ Push လုပ်ပါ (AI Studio မှ **Export to GitHub** နှိပ်နိုင်သည်)။
   > ⚠️ `.env` ဖိုင်ကို GitHub ပေါ် မတင်ပါနှင့် (`.gitignore` တွင် ကာကွယ်ထားပြီးဖြစ်သည်)။

### အဆင့် (၂) — APK အလိုအလျောက် တည်ဆောက်ပြီး ဒေါင်းလုဒ်ဆွဲပါ
- **AI စာရွက်ဖတ်စနစ် Backend URL (`VITE_API_BASE_URL`)** ကို workflow ထဲတွင် မူလတန်ဖိုး အသင့်ထည့်ပေးထားပြီး Server CORS ကိုပါ ဖွင့်ပေးထားပြီးဖြစ်ပါသည်။ (နောက်ပိုင်း Server URL ပြောင်းလျှင် GitHub Secret `VITE_API_BASE_URL` တွင် သို့မဟုတ် App → **Settings → APK အတွက် AI Server URL** တွင် ပြောင်းနိုင်သည်။)
- Custom 4-color LED launcher icon + Android adaptive maskable icon များကို အလိုအလျောက် ထည့်ပေးမည်။
1. GitHub Repository → **Actions** tab → **Build Android APK** ကို စစ်ဆေးပါ။
2. ၃–၅ မိနစ်အတွင်း အစိမ်းရောင် ✔ ပြီးသွားလျှင် GitHub Repository ပင်မစာမျက်နှာရှိ **Releases → Latest (`Smart ID v1.0.x`)** မှ **`smart-id-debug.apk`** ကို zip မဖြည်ဘဲ တိုက်ရိုက် ဒေါင်းလုဒ်ဆွဲ Install လုပ်နိုင်ပါပြီ (Actions → Artifacts ထဲတွင်လည်း `smart-id-android-apk` ပါရှိသည်)။

### အဆင့် (၃) — Native Android Google Sign-In ဖွင့်လိုပါက (အကြံပြု)
Android WebView APK ထဲတွင် Google OAuth popup ကို Google မှ ကန့်သတ်တတ်သောကြောင့် APK ထဲ၌ Google Login ချောမွေ့စွာ ဝင်နိုင်ရန် —
1. [Firebase Console](https://console.firebase.google.com/) → **Project Settings** → **Your apps** → **Add app (Android)** နှိပ်ပြီး Package name `com.smartid.vault` နှင့် SHA-1 fingerprint ထည့်ပါ။
2. `google-services.json` ဖိုင်ကို ဒေါင်းလုဒ်ဆွဲပြီး base64 ပြောင်းပါ (`base64 -w 0 google-services.json`)။
3. GitHub Repository → **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `GOOGLE_SERVICES_JSON`
   - Value: base64 စာသား
4. **Actions → Build Android APK → Run workflow** ပြန်နှိပ်လိုက်လျှင် Native Google Sign-In plugin (`@capawesome/capacitor-firebase-authentication`) ကို workflow မှ အလိုအလျောက် တပ်ဆင်ချိတ်ဆက်ပေးမည်။

### *(ရွေးချယ်နိုင်)* Signed Release APK ထုတ်လိုပါက
GitHub Actions Secrets ထဲတွင် အောက်ပါ ၄ ခု ထည့်ထားပါက `smart-id-release.apk` ကိုပါ အတူတူ ထုတ်ပေးမည်:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

---

## English Quick Summary
- **Instant Install (PWA)**: Open the shared URL in Chrome/Safari and tap **Install App** (offline support + full-screen icon + native Google Sign-In).
- **Android APK via GitHub Actions**: Push to `main` → **Actions → Build Android APK** → download **`smart-id-android-apk`**.
  - Default `VITE_API_BASE_URL` and Express CORS for `https://localhost` are pre-configured (and editable inside Settings).
  - Add optional `GOOGLE_SERVICES_JSON` (base64) in GitHub Secrets to auto-enable native Android Google Sign-In (`com.smartid.vault`).
  - Add optional Android keystore secrets to also output a signed `smart-id-release.apk`.
