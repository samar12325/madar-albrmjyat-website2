# مدار البرمجيات

موقع مدار البرمجيات بالعربية والإنجليزية. توجد واجهة React وVite في `frontend/`، وخادم NestJS في `backend/`. تُثبّت اعتماديات المشروع من المجلد الرئيسي عبر npm workspaces. يحتاج الخادم إلى إصدار حديث من Node.js يدعم `node:sqlite`، مثل Node.js 24 أو أحدث.

## التشغيل محليًا

```sh
npm install
```

شغّل كل أمر في نافذة تيرمنال مستقلة من جذر المشروع.

```sh
npm run dev:backend
```

```sh
npm run dev
```

افتح [صفحة التواصل](http://localhost:5173/#/ar/contact) للوصول إلى نموذج «اكتب رسالتك». يحفظ `POST /api/contact` الرسالة في `backend/data/contact.sqlite` ويعيد `202` بعد الحفظ. يرسل عامل في NestJS الرسالة لاحقًا عبر FormSubmit إلى `madar.software@outlook.com` ويعيد المحاولة عند تعذّر التأكيد. افتح رسالة التفعيل التي يرسلها FormSubmit إلى بريد الشركة إذا طلبت الخدمة تفعيل النموذج. [دليل FormSubmit](https://formsubmit.co/help)

يمكن تعديل مسار قاعدة البيانات وعنوان النموذج المعرّف لدى FormSubmit في `backend/.env` حسب `backend/.env.example`. يتضمّن كل بريد مرجع الرسالة المحفوظة لتسهيل التعرّف عليها عند إعادة المحاولة.

## بناء نسخة الإنتاج

ينشئ `npm run build` ملفات الواجهة في `frontend/dist/` وملفات الخادم في `backend/dist/`. يستخدم `npm run start:backend` وخدمة NestJS على Vercel ملف الدخول `backend/dist/vercel/main.mjs`. يمكن معاينة الواجهة بـ `npm run preview`.

استضف الواجهة من `frontend/dist/` وشغّل NestJS كخدمة مستمرة لمعالجة الرسائل. اضبط `CONTACT_DB_PATH` على ملف داخل وحدة تخزين دائمة. عند استخدام نطاق واحد، وجّه `/api` إلى NestJS. عند استخدام نطاقين، اضبط `VITE_API_URL` على أصل الباك اند قبل بناء الواجهة واضبط `FRONTEND_ORIGIN` على أصل الواجهة في الباك اند. اضبط `CONTACT_FORM_URL` على رابط صفحة التواصل المنشورة، و`HOST=0.0.0.0` إذا تطلبت الاستضافة ذلك.

تتضمن روابط الواجهة اللغة بعد `#`، مثل `#/ar/services` و`#/en/services`. يحفظ `POST /api/quotes` طلبات عرض السعر لجميع الخدمات ومرفقاتها في قاعدة البيانات نفسها، ثم يرسلها في الخلفية إلى بريد مدار عبر FormSubmit. يستخدم الخادم مسار رفع الملفات الموثّق في FormSubmit عند وجود مرفق. يستخدم البريد عنوان العميل للرد، ويراجع فريق مدار الطلب ويتواصل مع العميل عند مناسبة المشروع. نصوص الخصوصية والشروط مسودات للمعاينة.

## إعداد Vercel Services المقترح

استخدم جذر المستودع للمشروع واختر **Services** في إعدادات البناء والنشر. يوجّه `vercel.json` مسار `/api` وفروعه إلى `backend`، وبقية الطلبات إلى `frontend`. تُرسل النماذج طلباتها إلى `/api/contact` و`/api/quotes` على النطاق نفسه.

- اضبط إصدار Node.js على `24.x`، واترك `VITE_API_URL` و`FRONTEND_ORIGIN` فارغين عند استخدام نطاق واحد. `CONTACT_API_PROXY_TARGET` مخصص للتطوير المحلي.
- اضبط `CONTACT_FORM_URL` على رابط صفحة التواصل المنشورة. `CONTACT_DELIVERY_URL` اختياري عند استخدام عنوان FormSubmit الافتراضي. احفظ أي عنوان إرسال يتضمّن رمزًا أو بيانات اعتماد في متغيرات Vercel على الخادم.
- يعتمد الإرسال الحالي على SQLite وعامل يعمل باستمرار. يتطلب تشغيله على Vercel مخزنًا دائمًا ومعالجًا للرسائل يدعم إعادة المحاولة. ملفات `/tmp` في Vercel Functions مؤقتة. استخدم [توثيق Vercel Services](https://vercel.com/docs/services) و[حدود نظام الملفات](https://vercel.com/docs/functions/runtimes#file-system-support) عند تهيئة بيئة الإنتاج.
- لدعم حد المرفقات الحالي البالغ 10 MB على Vercel Functions، يتطلب خيار الطلبات الأكبر تفعيل Fluid Compute وذاكرة Performance ‏(4 GB) على Pro أو Enterprise وضبط `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`. [توثيق الطلبات حتى 20 MiB](https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib)
