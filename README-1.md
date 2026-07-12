# سيرفر MedGuide الوسيط (Proxy Server) - نسخة Gemini المجانية

السيرفر ده شغلته إنه يحتفظ بمفتاح Google Gemini API بأمان، وصفحة دليل الأدوية (`MedGuide.html`) بتكلمه هو بدل ما تكلم Gemini مباشرة. Gemini بيدي رصيد مجاني حقيقي من غير بطاقة ائتمان.

---

## 1) هات مفتاح Gemini المجاني

- روح على https://aistudio.google.com/app/apikey
- سجّل دخول بحساب Google عادي (من غير بطاقة ائتمان)
- دوس **Create API key** وانسخه (بيبدأ بـ `AIza...`)

---

## 2) شغّل السيرفر - عندك خيارين

### الخيار أ) نشر مجاني على Railway أو Render

1. ارفع مجلد `medguide-server` ده على GitHub (repo جديد)
2. من Railway/Render: اعمل Web Service جديد واختار الـ repo
3. Build Command: `npm install`
4. Start Command: `npm start` (أو `node server.js`)
5. من قسم Variables/Environment Variables ضيف:
   - `GEMINI_API_KEY` = المفتاح اللي نسخته فوق
6. اضغط Deploy - هياخد دقيقة أو اتنين
7. لو Railway: اعمل Generate Domain من تبويب Settings → Networking عشان تاخد رابط عام

### الخيار ب) تشغيل على جهازك محليًا (للتجربة بس)

```bash
cd medguide-server
npm install
cp .env.example .env
# افتح ملف .env وحط مفتاحك الحقيقي بدل القيمة اللي فيه
npm start
```

هيشتغل على `http://localhost:3000`

---

## 3) اربط الصفحة بالسيرفر

في ملف `MedGuide.html`، دور على السطر ده:

```js
const PROXY_URL = 'https://your-server-url.example.com/api/autofill';
```

وغيّر الرابط برابط سيرفرك الحقيقي.

---

## ملاحظات مهمة

- **الحد المجاني**: موديل `gemini-2.5-flash` بيدي حوالي 1500 طلب يوميًا مجانًا، أكتر من كفاية للاستخدام الشخصي
- **مفيش بحث مباشر في الإنترنت**: النسخة دي بتعتمد على معرفة النموذج المدمجة، مش بتبحث لحظيًا على الإنترنت (خاصية البحث بتتحاسب لوحدها حتى مع الموديل المجاني). ده بيشتغل كويس مع الأدوية المعروفة، وممكن يكون أقل دقة مع أدوية جديدة أو نادرة جدًا
- المفتاح مش موجود في كود الصفحة خالص - موجود بس في متغيرات البيئة بتاعة السيرفر
- الـ CORS مفتوح لأي حد يكلم السيرفر - لو حابب تقفله على دومين معين بس، عدّل سطر `app.use(cors())` في `server.js`
- فيه مهلة (timeout) 30 ثانية للطلب، وحد أقصى لطول الـ prompt
