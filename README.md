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

افتح [صفحة التواصل](http://localhost:5173/#/ar/contact) للوصول إلى نموذج «اكتب رسالتك». يرسل `POST /api/contact` الرسالة إلى FormSubmit مباشرة ويعيد `202` بعد تأكيد قبولها من المزوّد. عند الرفض أو تعذّر التأكيد تبقى البيانات في النموذج ويمكن للمستخدم إعادة المحاولة. افتح رسالة التفعيل التي يرسلها FormSubmit إلى بريد الشركة إذا طلبت الخدمة تفعيل النموذج. [دليل FormSubmit](https://formsubmit.co/help)

يمكن تعديل عنوان النموذج المعرّف لدى FormSubmit في `backend/.env` حسب `backend/.env.example`. يتضمّن كل بريد مرجع الطلب لتسهيل التعرّف عليه إذا أعاد المستخدم الإرسال. إذا كانت استضافة سابقة تحتوي على رسائل معلّقة في SQLite، عالجها بالنسخة السابقة قبل الانتقال إلى الإرسال المباشر.

## بناء نسخة الإنتاج

ينشئ `npm run build` ملفات الواجهة في `frontend/dist/` وملفات الخادم في `backend/dist/`. يستخدم `npm run start:backend` وخدمة NestJS على Vercel ملف الدخول `backend/dist/vercel/main.mjs`. يمكن معاينة الواجهة بـ `npm run preview`.

استضف الواجهة من `frontend/dist/` ووجّه `/api` إلى NestJS عند استخدام نطاق واحد. عند استخدام نطاقين، اضبط `VITE_API_URL` على أصل الباك اند قبل بناء الواجهة واضبط `FRONTEND_ORIGIN` على أصل الواجهة في الباك اند. اضبط `CONTACT_FORM_URL` على رابط صفحة التواصل المنشورة، و`HOST=0.0.0.0` إذا تطلبت الاستضافة ذلك.

تتضمن روابط الواجهة اللغة بعد `#`، مثل `#/ar/services` و`#/en/services`. ينتظر `POST /api/quotes` تأكيد FormSubmit أيضًا، ويستخدم مسار رفع الملفات الموثّق عند وجود مرفق. يستخدم البريد عنوان العميل للرد، ويراجع فريق مدار الطلب ويتواصل مع العميل عند مناسبة المشروع. نصوص الخصوصية والشروط مسودات للمعاينة.

## إعداد Vercel Services المقترح

استخدم جذر المستودع للمشروع واختر **Services** في إعدادات البناء والنشر. يوجّه `vercel.json` مسار `/api` وفروعه إلى `backend`، وبقية الطلبات إلى `frontend`. تُرسل النماذج طلباتها إلى `/api/contact` و`/api/quotes` على النطاق نفسه.

- اضبط إصدار Node.js على `24.x`، واترك `VITE_API_URL` و`FRONTEND_ORIGIN` فارغين عند استخدام نطاق واحد. `CONTACT_API_PROXY_TARGET` مخصص للتطوير المحلي.
- اضبط `CONTACT_FORM_URL` على رابط صفحة التواصل المنشورة. `CONTACT_DELIVERY_URL` اختياري عند استخدام عنوان FormSubmit الافتراضي. احفظ أي عنوان إرسال يتضمّن رمزًا أو بيانات اعتماد في متغيرات Vercel على الخادم.
- استخدم رابط Production الثابت `https://madar-albrmjyat-website2.vercel.app/#/ar/contact` لهذا المشروع. عند ظهور `cloudflare_challenge` أو `403` من FormSubmit، يساعد `cloudflareRay` في مراجعة الطلب مع دعم FormSubmit عند توفره.
- ترسل الطلبات النصية إلى واجهة FormSubmit بنمط JSON، وتُرسل المرفقات عبر multipart. عند ظهور `502`، ابحث في **Runtime Logs** عن `form_request_received` و`formsubmit_request` لتتبع وصول الطلب إلى الخادم والمزوّد. يسجّل `formsubmit_failure` حالة HTTP لدى المزوّد ونوع الرد عند توفره وتصنيف الخطأ والمهلة. عند ظهور `activation_required`، أكّد تفعيل النموذج من رسالة FormSubmit في صندوق الشركة. [توثيق FormSubmit](https://formsubmit.co/ajax-documentation) · [مساعدة التفعيل](https://formsubmit.co/help)
- يتم الإرسال داخل طلب HTTP. يحتاج الخادم إلى مهلة تكفي لانتظار FormSubmit، حتى 15 ثانية للطلبات النصية و90 ثانية عند وجود مرفق. تكفي إعدادات المدة الافتراضية مع Fluid Compute. [توثيق مدة Vercel Functions](https://vercel.com/docs/functions/configuring-functions/duration)
- لدعم حد المرفقات الحالي البالغ 10 MB على Vercel Functions، يتطلب خيار الطلبات الأكبر تفعيل Fluid Compute وذاكرة Performance ‏(4 GB) على Pro أو Enterprise وضبط `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`. [توثيق الطلبات حتى 20 MiB](https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib)
