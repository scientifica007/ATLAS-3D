# تجربتي · AWE-001-C05

تبدأ الجلسة في الذاكرة عند تشغيل المصنع. لا يلزم بدء تسجيل يدوي. لتسليم تجربة قابلة للتحليل، نزّل الملف من «تجربتي» وأرفقه في المحادثة قبل إغلاق الصفحة. لا يرسله التطبيق إلى أي جهة. لا يمكن استعادة جلسة إصدار سابق بأثر رجعي.

## خطوات عملية

1. أثناء المشي أو التحليق اضغط M عند لحظة تستحق المراجعة. تُحفظ حالة الكاميرا والآلة ومؤشرات الخط لحظتها. يمكن وضع علامات في جميع أنماط العرض.
2. افتح «تجربتي» بالضغط على J أو زر JSON في أعلى الشريط الجانبي. خريطة المسار تعرض التجوّل بالأخضر الفيروزي والتحليق بالبرتقالي، والدوائر البيضاء لعلامات هذين الوضعين. الخريطة لقطة عند فتح اللوحة وإسقاط علوي لمسار ثلاثي الأبعاد.
3. اكتب إن شئت ملاحظة لكل علامة، أو رأيًا عامًا وتقييمًا من خمس درجات. التقييم اختياري ومستقل عن شبكة قبول المشروع. أثناء الكتابة تتعطل اختصارات التحكم عدا Esc.
4. اضغط «تصدير تجربتي JSON». يُنزّل ملف يبدأ اسمه بـ ATLAS-Experience-v0.6.1. يمكن مواصلة العمل وتصدير نسخة أحدث. بدء دورية جديدة يحفظ ملخص الدورية السابقة داخل الجلسة نفسها. إعادة تحميل الصفحة أو إغلاقها ينهي التسجيل الحالي.
5. يمكنك مراجعة الملف قبل مشاركته. لا تضع معلومات شخصية في النصوص الحرة. لا توجد لقطات شاشة أو صوت أو سجل مفاتيح أو عناوين مواقع أو أسماء مستخدمين ضمن التصدير التلقائي. بيانات المسار تخص القاعة الافتراضية فقط. يتضمن اسم الملف وقت التصدير بالتوقيت العالمي.

لا يزال «تصدير بيانات الدورية» من سجل الأحداث متاحًا لتصدير التفاصيل الصناعية للدورية الحالية، مثل تاريخ انتقال كل وحدة. تقرير تجربة المستخدم يركز على تسلسل التفاعلات والنتائج والأداء. يكفي إرفاقه وحده لتحليل الاستخدام.

## تصحيح العلامات · C05

راجع رقم العلامة وتوقيتها بالدقائق والثواني وأجزاء الثانية. يبدأ القياس عند فتح التطبيق. اضغط «حذف» بجانب العلامة الزائدة. ينقص عدد العلامات وتزول نقطتها من الخريطة إذا كانت في التجوّل أو التحليق. يعيد «تراجع عن الحذف» آخر علامة محذوفة مع توقيتها الأصلي وتعليقها ومكانها في القائمة. يظل التراجع متاحًا بعد إغلاق اللوحة وإعادة فتحها أو التصدير في الصفحة نفسها.

تتشارك العلامات المحفوظة والمحذوفة القابلة للاستعادة حدًا أقصى قدره 100 علامة في الذاكرة. عند إضافة علامة تتجاوز هذا الحد تنتهي أولًا إمكانية استعادة أقدم عملية حذف. إذا كانت المئة كلها نشطة تُستبعد أقدم علامة نشطة ويُسجّل ذلك ضمن حدود الاحتفاظ. لا يعيد البرنامج استخدام أرقام العلامات المحذوفة، وقد تظهر فجوات بين الأرقام.

يقتصر ملف JSON على العلامات الموجودة وقت التصدير مع أحداثها المطابقة. يُعاد ترقيم تسلسل الأحداث من دون تغيير التوقيت أو مسار الحركة أو قرارات الإنتاج. لا يتضمن التصدير سجل التراجع. لا يؤثر الحذف في ملاحظتك العامة أو تقييمك. نزّل ملفًا جديدًا لإدراج التعديلات بعد أي تصدير سابق.

## Data dictionary · atlas3d.experience/1

| Key | Meaning |
|---|---|
| browser, version, cycle | Browser family inferred from the declared browser string and major version only, application version and cycle. Chromium variants can share a family. |
| summary | Elapsed and visible time, time per camera in ms, route lengths in simulated metres, shift, event and marker counts. Visible time includes idle time. Inspection uses the orbit camera. |
| initial, completedShifts, final | Initial line, prior shift summaries and current production, camera, visible settings, station activity and recent events. First shift begins after warm-up. |
| events | Ordered actions with sequence, relative elapsedMs, shift number and tick (60 per virtual second). Includes machine and display changes. Laboratory trials store the proposed settings and both 120 s projections, including accepted totals every 10 s. |
| route | Sampled XYZ for walking and flight, approximately every 0.4 m plus endpoints. New segments at camera changes prevent false jumps. Totals use actual frame displacements including vertical travel. |
| marks, feedback | Optional plain text, rating and contextual bookmarks. Pose angles in radians. A marker may contain partial frame statistics. |
| performance | Frame interval groups by mode, quality and lighting, short samples with drawing dimensions and explicit 10 s benchmarks. Excludes hidden tabs and mixed-setting frame intervals. Short windows can be noisy. This measures callback timing, not GPU execution time. |
| retention | Bounded history with oldest-first eviction and explicit loss counts. Up to 6,000 events, 5,000 route points, 1,800 sample windows and 100 each of marks, completed shifts and benchmarks. Export periodically for long sessions. |

## Optional local analysis

Run `node check-session.mjs /path/to/ATLAS-Experience-....json` with modern Node from the matching version. No Node installation is needed for normal use or export. The checker replays production commands and compares counters, retained marks, completed shifts and decision lab outcomes. It does not replay pixels, reconstruct exact camera movement, authenticate the file or validate the reported frame timing. It refuses incomplete event/shift histories, incompatible versions, more than 20 million live ticks or more than 1,000 trials. A failed check warrants investigation before using the affected results.

## إضافات C03

عند تسجيل علامة بالمفتاح M أثناء الجولة يحفظ الملف رقم اللقطة والزمن داخلها وزاوية الرؤية وحالة تثبيت الكاميرا. يسجّل تغيير اللقطة والتثبيت والغروب والانعكاسات، ويفصل بيانات الأداء حسب الإضاءة والانعكاسات الفعلية. تستمر صيغة الإصدار الأول من التقرير.

للتحقق من ملفين من الجلسة نفسها، صدّر بيانات الدورية أولًا، ثم صدّر تجربتك بعد ذلك. يمكن أن تواصل التشغيل بينهما. المثال التالي يستعمل اسمين مختصرين.

```bash
node check-session.mjs experience.json shift.json
```

يدعم المدقق تجارب v0.4.0 وv0.5.0 وv0.6.0 وv0.6.1. يبحث عن حدث تصدير مطابق في سجل التجربة ويقارن الحالة التشغيلية عنده، بما فيها اللوحات الجارية والأرشيف وحالة كل آلة. يستثني النصوص وسجل الإشعارات وقياسات المتصفح. يظهر رقم الدورية وخطوة المحاكاة عند نجاح المقارنة. لا تثبت المطابقة مصدر الملف. إذا كان ملف الدورية أحدث من تقرير التجربة فقد لا يتضمن التقرير لحظة تصديره.

## إضافات C04

تغطي الخريطة القاعتين والساحة ومساحة التحليق. يفتح الانتقال السريع مقطعًا جديدًا في المسار، ويُستثنى طول القفزة من مجموع المسافة. يسجّل الحدث `site-stop` رقم الاختصار ويصف `site-crossing` الانتقال المستمر بين المناطق. قيم `area` هي `assembly` و`yard` و`packing` حسب إسقاط موضع الكاميرا على الأرض. تُفصل عينات الأداء حسب المنطقة في التجوّل والتحليق. تُسند عروض الخط الموجّهة إلى الوحدة 01.

يشمل `final.packing` عدد الرباعيات المكتملة `count`، وعدد الطرود المخزّنة `stored`، ووجود طرد على الناقل `moving`، وعدد القطع المتبقية `loose`، والزمن التشغيلي منذ اكتمال أحدث رباعية `age` إن وُجدت في الأرشيف. يتحقق المدقق من هذه الحقول عند إعادة تنفيذ تقارير الإصدارين 0.6.0 و0.6.1. تصدير تفاصيل الدورية وحده يحتفظ بصيغته السابقة.
