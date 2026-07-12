// سيرفر وسيط بسيط لدليل الأدوية
// - بيحتفظ بمفتاح Google Gemini API بأمان في متغير بيئة (environment variable)
// - Gemini بيدي رصيد مجاني حقيقي (من غير بطاقة ائتمان) لعدد سخي من الطلبات يوميًا
// - الصفحة (MedGuide.html) بتكلم السيرفر ده بدل ما تكلم Gemini مباشرة

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = 'gemini-flash-latest'; // اسم دايم التحديث - بيوجّه تلقائيًا لأحدث موديل Flash متاح

if (!API_KEY) {
  console.error('❌ لازم تحط GEMINI_API_KEY في متغيرات البيئة (environment variables) قبل ما تشغل السيرفر.');
  process.exit(1);
}

app.use(cors()); // مسموح لأي أصل يكلم السيرفر ده - غيّرها لو عايز تقيد الوصول لدومين معين فقط
app.use(express.json({ limit: '100kb' }));

// نقطة وصول بسيطة للتأكد إن السيرفر شغال
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'MedGuide proxy server is running' });
});

app.post('/api/autofill', async (req, res) => {
  const { prompt } = req.body || {};

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'الـ prompt مطلوب ولازم يكون نص.' });
  }
  if (prompt.length > 4000) {
    return res.status(400).json({ error: 'الـ prompt طويل جدًا.' });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30 ثانية مهلة

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 3000,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API error:', data);
      return res.status(response.status).json({
        error: data?.error?.message || 'حصل خطأ من خدمة Gemini.',
      });
    }

    // بنحوّل رد Gemini لنفس الشكل اللي كود الصفحة متوقعه: { content: [{ type: "text", text: "..." }] }
    let text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    // شبكة أمان: لو النموذج حط علامات markdown حوالين الـ JSON بالغلط، بنشيلها
    text = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    return res.json({ content: [{ type: 'text', text }] });
  } catch (err) {
    if (err.name === 'AbortError') {
      console.error('Request timed out');
      return res.status(504).json({ error: 'الطلب استغرق وقت طويل جدًا. جرب تاني.' });
    }
    console.error('Proxy error:', err);
    return res.status(500).json({ error: 'حصل خطأ في السيرفر الوسيط.' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ MedGuide proxy server running on port ${PORT}`);
});
