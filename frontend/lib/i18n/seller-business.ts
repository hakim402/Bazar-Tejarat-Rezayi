import type { Locale } from "./locales";
const en = {
	title: "Business profiles",
	help: "Manage your individual and company business profiles, verification and team access for eligible companies.",
	back: "Back to profiles",
	signInHelp:
		"Sign in with your seller account to manage your business profiles.",
	signIn: "Sign in",
	individualHelp:
		"Individual and company profiles have separate verification requirements. Team access depends on company eligibility and your role.",
	authorityHelp:
		"Business approval and profile management do not grant permission to sell, manage stock or view messages. Each destination checks its own current access.",
	email: "Account email verification",
	verified: "Verified",
	unverified: "Not verified",
	verification: "Verification",
	profileTitle: "Business profile",
	businessDetails: "Business details",
	verificationTitle: "Business verification",
	reviewReceived:
		"We received your application. We’ll notify you of the decision by notification and email.",
	reviewWait: "No action is needed right now.",
	reviewUpdate:
		"Review the feedback and correct your details in a new revision.",
	submittedDocuments: "Submitted documents",
	privateDocuments:
		"Only you and authorized reviewers can access these documents.",
	documentReceived: "Received",
	editRequest: "Update application",
	editRequestHelp:
		"Start a new draft to update the details or documents you submitted.",
	historySubmitted: "Submitted for review",
	historyDraft: "New draft created",
	refreshFailed:
		"Could not refresh the current state. A saved command must not be posted again. Reload before making another change.",
};
type Copy = typeof en;
export const sellerBusinessCopy: Record<Locale, Copy> = {
	en,
	"fa-AF": {
		title: "پروفایل‌های کسب‌وکار",
		help: "پروفایل‌های کسب‌وکار فردی و شرکتی، تأیید آن‌ها و دسترسی تیمی شرکت‌های واجد شرایط را مدیریت کنید.",
		back: "بازگشت به پروفایل‌ها",
		signInHelp: "برای مدیریت پروفایل‌های تجارتی با حساب فروشندهٔ خود وارد شوید.",
		signIn: "ورود",
		individualHelp:
			"پروفایل‌های فردی و شرکتی شرایط تأیید جداگانه دارند. دسترسی تیمی به واجد شرایط بودن شرکت و نقش شما بستگی دارد.",
		authorityHelp:
			"تأیید کسب‌وکار و مدیریت پروفایل، صلاحیت فروش، مدیریت موجودی یا دیدن پیام‌ها را نمی‌دهد. هر بخش دسترسی فعلی خود را بررسی می‌کند.",
		email: "تأیید ایمیل حساب",
		verified: "تأییدشده",
		unverified: "تأیید نشده",
		verification: "تأیید",
		profileTitle: "پروفایل کسب‌وکار",
		businessDetails: "معلومات کسب‌وکار",
		verificationTitle: "تأیید کسب‌وکار",
		reviewReceived:
			"درخواست شما دریافت شد. نتیجهٔ بررسی را از طریق اطلاعیه‌ها و ایمیل دریافت می‌کنید.",
		reviewWait: "در حال حاضر اقدامی لازم نیست.",
		reviewUpdate:
			"بازخورد بررسی را بخوانید و معلومات خود را در نسخهٔ تازه اصلاح کنید.",
		submittedDocuments: "اسناد ارسال‌شده",
		privateDocuments:
			"فقط شما و بررسی‌کنندگان باصلاحیت به این اسناد دسترسی دارید.",
		documentReceived: "دریافت شد",
		editRequest: "اصلاح درخواست",
		editRequestHelp:
			"برای تغییر معلومات یا اسناد ارسال‌شده، پیش‌نویس تازه بسازید.",
		historySubmitted: "برای بررسی ارسال شد",
		historyDraft: "پیش‌نویس تازه ایجاد شد",
		refreshFailed:
			"وضعیت فعلی دوباره بارگیری نشد. دستور ذخیره‌شده را دوباره ارسال نکنید. پیش از تغییر بعدی، دوباره بارگیری کنید.",
	},
	ps: {
		title: "د سوداګرۍ پروفایلونه",
		help: "خپل انفرادي او شرکتي سوداګریز پروفایلونه، تایید او د وړ شرکتونو د ټیم لاسرسی اداره کړئ.",
		back: "پروفایلونو ته ستنېدل",
		signInHelp:
			"د سوداګریزو پروفایلونو د ادارې لپاره خپل پلورونکي حساب ته ننوځئ.",
		signIn: "ننوتل",
		individualHelp:
			"انفرادي او شرکتي پروفایلونه د تایید جلا شرایط لري. د ټیم لاسرسی د شرکت په وړتیا او ستاسو په رول پورې اړه لري.",
		authorityHelp:
			"د سوداګرۍ تایید او د پروفایل اداره د پلور، موجودۍ ادارې یا پیغامونو لیدلو اجازه نه ورکوي. هره برخه خپل اوسنی لاسرسی ګوري.",
		email: "د حساب برېښنالیک تایید",
		verified: "تایید شوی",
		unverified: "تایید نه دی شوی",
		verification: "تایید",
		profileTitle: "د سوداګرۍ پروفایل",
		businessDetails: "د سوداګرۍ معلومات",
		verificationTitle: "د سوداګرۍ تایید",
		reviewReceived:
			"ستاسو غوښتنه مو ترلاسه کړه. پایله به د خبرتیا او برېښنالیک له لارې درته ورسېږي.",
		reviewWait: "اوس کوم اقدام ته اړتیا نشته.",
		reviewUpdate: "د کتنې نظر ولولئ او په نوې نسخه کې خپل معلومات سم کړئ.",
		submittedDocuments: "لېږل شوي اسناد",
		privateDocuments: "یوازې تاسو او باصلاحیته کتونکي دې اسنادو ته لاسرسی لرئ.",
		documentReceived: "ترلاسه شو",
		editRequest: "غوښتنه سمول",
		editRequestHelp:
			"د لېږل شوو معلوماتو یا اسنادو د بدلولو لپاره نوې مسوده جوړه کړئ.",
		historySubmitted: "د کتنې لپاره ولېږل شو",
		historyDraft: "نوې مسوده جوړه شوه",
		refreshFailed:
			"اوسنی حالت بیا پورته نه شو. خوندي شوی امر بیا مه لېږئ. د بل بدلون مخکې حالت بیا پورته کړئ.",
	},
	ar: {
		title: "ملفات الأعمال",
		help: "أدر ملفات أعمالك الفردية وملفات الشركات والتحقق منها وصلاحيات فرق الشركات المؤهلة.",
		back: "العودة إلى الملفات",
		signInHelp: "سجّل الدخول بحساب البائع لإدارة ملفات نشاطك التجاري.",
		signIn: "تسجيل الدخول",
		individualHelp:
			"للملفات الفردية وملفات الشركات متطلبات تحقق مختلفة. تعتمد صلاحيات الفريق على أهلية الشركة ودورك.",
		authorityHelp:
			"اعتماد النشاط وإدارة الملف لا يمنحان صلاحية البيع أو إدارة المخزون أو عرض الرسائل. تتحقق كل وجهة من صلاحياتها الحالية.",
		email: "التحقق من بريد الحساب",
		verified: "تم التحقق",
		unverified: "لم يتم التحقق",
		verification: "التحقق",
		profileTitle: "ملف النشاط التجاري",
		businessDetails: "معلومات النشاط التجاري",
		verificationTitle: "التحقق من النشاط التجاري",
		reviewReceived:
			"استلمنا طلبك. سنبلغك بنتيجة المراجعة عبر الإشعارات والبريد الإلكتروني.",
		reviewWait: "لا يلزم اتخاذ أي إجراء الآن.",
		reviewUpdate: "راجع ملاحظات المراجعة وصحح معلوماتك في نسخة جديدة.",
		submittedDocuments: "المستندات المرسلة",
		privateDocuments:
			"يمكنك أنت والمراجعون المخوّلون فقط الوصول إلى هذه المستندات.",
		documentReceived: "تم الاستلام",
		editRequest: "تعديل الطلب",
		editRequestHelp:
			"ابدأ مسودة جديدة لتعديل المعلومات أو المستندات التي أرسلتها.",
		historySubmitted: "أُرسل للمراجعة",
		historyDraft: "أُنشئت مسودة جديدة",
		refreshFailed:
			"تعذر تحديث الحالة الحالية. لا ترسل الأمر المحفوظ مرة أخرى. أعد تحميل الحالة قبل إجراء تغيير آخر.",
	},
};
