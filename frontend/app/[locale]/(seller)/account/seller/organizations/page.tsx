import { pageLocale } from "../../../../../../lib/routes/page";
import { PageContent } from "./components/organizations-content";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function Page({
	params,
	searchParams,
}: {
	params: Promise<{ locale: string }>;
	searchParams: Promise<{ register?: string | string[] }>;
}) {
	const [value, query] = await Promise.all([params, searchParams]);
	return (
		<PageContent
			locale={pageLocale(value.locale)}
			register={query.register === "1"}
		/>
	);
}
