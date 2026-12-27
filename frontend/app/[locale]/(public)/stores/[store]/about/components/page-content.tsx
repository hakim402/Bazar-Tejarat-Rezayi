import type { Locale } from "../../../../../../../lib/i18n/locales";
import { direction } from "../../../../../../../lib/i18n/locales";
import { notFound } from "next/navigation";
import {
	readMarketplace,
	marketMetadata,
	type Search,
} from "../../../../../../../features/marketplace/server";
import type { PublicStore } from "../../../../../../../features/marketplace/types";
import { marketplaceCopy } from "../../../../../../../features/marketplace/copy";
import { storeContactLabels } from "../../../../../../../features/marketplace/types";
import { sellerFeatureCopy } from "../../../../../../../features/marketplace/seller-feature-copy";
import { StoreShell } from "../../components/store-shell";
export async function metadataFor(
	locale: Locale,
	p: { store: string },
	search: Search,
) {
	const r = await readMarketplace<PublicStore>(locale, `stores/${p.store}/`);
	if (r.status === 404) notFound();
	if (!r.data)
		return {
			robots: { index: false, follow: false },
			title: marketplaceCopy[locale].unavailable,
		};
	return marketMetadata(
		locale,
		`/stores/${p.store}/about`,
		r.data.name,
		r.data.description,
		Object.keys(search).length > 0,
	);
}
export async function PageContent({
	locale,
	params,
}: {
	locale: Locale;
	params: { store: string };
	search: Search;
}) {
	const t = marketplaceCopy[locale];
	const seller = sellerFeatureCopy[locale];
	const result = await readMarketplace<PublicStore>(
			locale,
			`stores/${params.store}/`,
		),
		s = result.data;
	return (
		<StoreShell locale={locale} id={params.store} tab="about">
			<section className="space-y-4 rounded-card border border-border bg-surface p-5">
				<h2 className="text-2xl">{t.about}</h2>
				{s?.source_fallback && (
					<p className="text-sm text-muted">{t.fallback}</p>
				)}
				<p
					className="whitespace-pre-wrap break-words"
					lang={s?.resolved_locale}
					dir={direction((s?.resolved_locale || locale) as Locale)}
				>
					{s?.description || t.noAbout}
				</p>
				<p>
					{s?.city} {s?.country}
				</p>
				{s?.approved_at && (
					<p className="text-sm text-muted">
						{seller.approval}{" "}
						<time dateTime={s.approved_at}>
							{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(s.approved_at))}
						</time>
					</p>
				)}
				{s?.trade_history && (
					<section className="space-y-2 border-t border-border pt-3">
						<h3 className="m-0 text-base font-semibold">{seller.trade}</h3>
						<p className="m-0 whitespace-pre-wrap break-words" lang={s.resolved_locale} dir={direction(s.resolved_locale as Locale)}>
							{s.trade_history}
						</p>
					</section>
				)}
				{(s?.shop_pin || !!s?.contacts?.length) && (
					<section id="store-contact" className="scroll-mt-20 space-y-2 border-t border-border pt-3">
						<h3 className="m-0 text-base font-semibold">{seller.contact}</h3>
						<div className="flex flex-wrap gap-4">
							{s.contacts?.map(({ channel, url }) => (
								<a key={channel} href={url} target="_blank" rel="noopener noreferrer" className="text-action">
									{storeContactLabels[channel] ?? t.website}
								</a>
							))}
							{s.shop_pin && (
								<a
									href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(s.shop_pin.latitude)}&mlon=${encodeURIComponent(s.shop_pin.longitude)}#map=16/${encodeURIComponent(s.shop_pin.latitude)}/${encodeURIComponent(s.shop_pin.longitude)}`}
									target="_blank"
									rel="noopener noreferrer"
									className="text-action"
								>
									{seller.map}
								</a>
							)}
						</div>
					</section>
				)}
				<p className="text-sm text-muted">{t.locationNote}</p>
			</section>
		</StoreShell>
	);
}
