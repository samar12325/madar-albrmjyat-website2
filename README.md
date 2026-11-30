# مدار البرمجيات

موقع مدار البرمجيات بالعربية والإنجليزية. توجد واجهة React وVite في `frontend/`، وخادم NestJS في `backend/`. تُثبّت اعتماديات المشروع من المجلد الرئيسي عبر npm workspaces باستخدام Node.js 24.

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

افتح [صفحة التواصل](http://localhost:5173/#/ar/contact) للوصول إلى نموذج «اكتب رسالتك». ترسل واجهة React الرسالة مباشرة إلى عنوان FormSubmit الحالي عبر AJAX. تبقى البيانات في النموذج حتى يؤكد المزوّد القبول. إذا لم يصل التأكيد، تظهر حالة غير مؤكدة ويُمنع تكرار الإرسال ما دامت البيانات كما هي. افتح رسالة التفعيل التي يرسلها FormSubmit إلى بريد الشركة إذا طلبت الخدمة تفعيل النموذج. [دليل FormSubmit](https://formsubmit.co/help)

يمكن تعديل عنوان النموذج المعرّف لدى FormSubmit في `backend/.env` حسب `backend/.env.example`. يتضمّن كل بريد مرجع الطلب لتسهيل التعرّف عليه إذا أعاد المستخدم الإرسال. إذا كانت استضافة سابقة تحتوي على رسائل معلّقة في SQLite، عالجها بالنسخة السابقة قبل الانتقال إلى الإرسال المباشر.

## بناء نسخة الإنتاج

ينشئ `npm run build` ملفات الواجهة في `frontend/dist/` وملفات الخادم في `backend/dist/`. يستخدم `npm run start:backend` وخدمة NestJS على Vercel ملف الدخول `backend/dist/vercel/main.mjs`. يمكن معاينة الواجهة بـ `npm run preview`.

استضف الواجهة من `frontend/dist/` ووجّه `/api` إلى NestJS عند استخدام نطاق واحد. لمسارات الخادم القائمة، اضبط `FRONTEND_ORIGIN` إذا كانت التطبيقات على نطاقين، و`CONTACT_FORM_URL` على رابط صفحة التواصل المنشورة، و`HOST=0.0.0.0` إذا تطلبت الاستضافة ذلك.

تتضمن روابط الواجهة اللغة بعد `#`، مثل `#/ar/services` و`#/en/services`. يرسل نموذج عرض السعر الطلبات دون مرفقات عبر AJAX. عند إرفاق ملف، ترسله الواجهة بنموذج `multipart/form-data` إلى FormSubmit وتنتظر عودة التأكيد إلى `formsubmit-confirmation.html` دون مغادرة صفحة عرض السعر. الحد الأقصى للملف 10 MB. يستخدم البريد عنوان العميل للرد. [توثيق FormSubmit](https://formsubmit.co/documentation)

## إعداد Vercel Services المقترح

استخدم جذر المستودع للمشروع واختر **Services** في إعدادات البناء والنشر. يوجّه `vercel.json` مسار `/api` وفروعه إلى `backend`، وبقية الطلبات إلى `frontend`. النماذج في الواجهة تتصل مباشرةً بـ FormSubmit ولا تحتاج إلى متغيرات بيئة جديدة.

- اضبط إصدار Node.js على `24.x`. `CONTACT_API_PROXY_TARGET` مخصص للتطوير المحلي، و`FRONTEND_ORIGIN` خاص بمسارات الخادم عند استخدام نطاقين.
- اضبط `CONTACT_FORM_URL` على رابط صفحة التواصل المنشورة. `CONTACT_DELIVERY_URL` اختياري عند استخدام عنوان FormSubmit الافتراضي. احفظ أي عنوان إرسال يتضمّن رمزًا أو بيانات اعتماد في متغيرات Vercel على الخادم.
- استخدم رابط Production الثابت `https://madar-albrmjyat-website2.vercel.app/#/ar/contact` لهذا المشروع. عند ظهور `cloudflare_challenge` أو `403` من FormSubmit، يساعد `cloudflareRay` في مراجعة الطلب مع دعم FormSubmit عند توفره.
- ترسل الطلبات النصية إلى واجهة FormSubmit بنمط JSON، وتُرسل المرفقات عبر multipart. عند ظهور `502`، ابحث في **Runtime Logs** عن `form_request_received` و`formsubmit_request` لتتبع وصول الطلب إلى الخادم والمزوّد. يسجّل `formsubmit_failure` حالة HTTP لدى المزوّد ونوع الرد عند توفره وتصنيف الخطأ والمهلة. عند ظهور `activation_required`، أكّد تفعيل النموذج من رسالة FormSubmit في صندوق الشركة. [توثيق FormSubmit](https://formsubmit.co/ajax-documentation) · [مساعدة التفعيل](https://formsubmit.co/help)
- يتم الإرسال داخل طلب HTTP. يحتاج الخادم إلى مهلة تكفي لانتظار FormSubmit، حتى 15 ثانية للطلبات النصية و90 ثانية عند وجود مرفق. تكفي إعدادات المدة الافتراضية مع Fluid Compute. [توثيق مدة Vercel Functions](https://vercel.com/docs/functions/configuring-functions/duration)
