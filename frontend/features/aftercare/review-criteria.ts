export const reviewCriteria = [
	"product_quality",
	"on_time_delivery",
	"seller_communication",
	"price_fairness",
] as const;
export type ReviewCriterion = (typeof reviewCriteria)[number];

export const reviewLabels = {
	en: [
		"Product quality",
		"On-time delivery",
		"Seller communication",
		"Price fairness",
		"Comment",
	],
	"fa-AF": [
		"کیفیت محصول",
		"تحویل به‌موقع",
		"ارتباط فروشنده",
		"منصفانه بودن قیمت",
		"نظر",
	],
	ps: [
		"د محصول کیفیت",
		"پر وخت سپارل",
		"له پلورونکي سره اړیکه",
		"د بیې انصاف",
		"تبصره",
	],
	ar: [
		"جودة المنتج",
		"التسليم في الموعد",
		"تواصل البائع",
		"عدالة السعر",
		"تعليق",
	],
};
