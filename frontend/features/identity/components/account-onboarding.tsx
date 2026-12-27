"use client";

import { Store } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/shadcn/button";
import type { Locale } from "@/lib/i18n/locales";
import { verificationCodeCopy } from "@/lib/i18n/verification-code";
import { registrationCopy } from "@/features/verification/registration-copy";
import { reviewFlowCopy } from "@/lib/i18n/review-flow";
import {
	orgRequest,
	profilePath,
	type Profile,
} from "@/features/organizations/api/organizations";
import { useCommunicationSession } from "@/features/messaging/hooks";
import { SellerSetupState } from "@/features/organizations/components/seller-setup-state";
import { sellerSetupCopy } from "@/features/organizations/seller-setup-copy";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { inventoryCopy } from "@/lib/i18n/inventory";
import { sellerHref } from "@/lib/routes/account-routes";
import type { AccountContext } from "../api/accounts";

export function AccountOnboarding({
	locale,
	context,
	children,
}: {
	locale: Locale;
	context: AccountContext;
	children?: ReactNode;
}) {
	const session = useCommunicationSession(context);
	const [result, setResult] = useState<{
		identity: string;
		profiles: Profile[] | null;
	}>();
	const identity = session.session
		? `${context}:${session.session.identity.id}:${session.session.accounts[0]?.id}`
		: "";
	const profiles = result?.identity === identity ? result?.profiles : undefined;
	const t = reviewFlowCopy[locale];
	useEffect(() => {
		if (!identity) return;
		let controller: AbortController | undefined;
		function refresh() {
			controller?.abort();
			controller = new AbortController();
			const { signal } = controller;
			void orgRequest<{ profiles: Profile[] }>(
				profilePath(context),
				undefined,
				"GET",
				{ signal },
			)
				.then((data) => {
					if (!signal.aborted) setResult({ identity, profiles: data.profiles });
				})
				.catch(() => {
					if (!signal.aborted) setResult({ identity, profiles: null });
				});
		}
		refresh();
		if (context === "seller") window.addEventListener("focus", refresh);
		return () => {
			controller?.abort();
			window.removeEventListener("focus", refresh);
		};
	}, [context, identity]);
	if (
		context === "seller" &&
		(session.loading || (identity && profiles === undefined))
	) {
		return (
			<div role="status" aria-label={inventoryCopy[locale].loading}>
				<DashboardSkeleton />
			</div>
		);
	}
	if (!identity || !profiles || profiles.some((profile) => profile.entitlement))
		return children ?? null;
	const hasBusiness = profiles.length > 0;
	const pending = profiles.some((profile) =>
		["submitted", "under_review"].includes(profile.review_status),
	);
	if (context === "seller") {
		const setup = sellerSetupCopy[locale];
		const manageable = profiles.filter((profile) => profile.can_manage);
		const selected =
			manageable.find(({ review_status }) =>
				["submitted", "under_review"].includes(review_status),
			) ?? manageable[0];
		const href = selected
			? sellerHref(locale, `organizations/${selected.id}`)
			: sellerHref(
					locale,
					"organizations",
					null,
					undefined,
					hasBusiness ? {} : { register: "1" },
				);
		return (
			<SellerSetupState
				page={inventoryCopy[locale].overview}
				title={pending ? registrationCopy[locale].pending : setup.overviewTitle}
				description={
					pending ? t.firstPending : hasBusiness ? t.draft : setup.overviewHelp
				}
				action={pending ? setup.viewStatus : registrationCopy[locale].title}
				href={href}
				icon={<Store className="size-9 text-action" aria-hidden="true" />}
			/>
		);
	}
	return (
		<aside
			className="space-y-2 border-0 border-s-2 border-solid border-action ps-4 text-sm"
			role="status"
		>
			<p className="m-0 font-semibold">
				{verificationCodeCopy[locale][context]}
			</p>
			<p className="m-0 leading-relaxed text-muted">
				{pending ? t.firstPending : hasBusiness ? t.draft : t.buyer}
			</p>
			<Button asChild variant="link" className="h-auto px-0">
				<Link href={`/${locale}/account/${context}/organizations`}>
					{t.open}
				</Link>
			</Button>
		</aside>
	);
}
