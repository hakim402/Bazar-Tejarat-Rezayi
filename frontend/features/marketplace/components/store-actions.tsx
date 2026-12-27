"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Button } from "../../../components/shadcn/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "../../../components/shadcn/dialog";
import { AccountError, privateRequest } from "../../../lib/api/private-client";
import { direction, type Locale } from "../../../lib/i18n/locales";
import { ACCOUNT_SESSION_CHANGED } from "../../identity/api/accounts";
import { EnquiryEntry } from "../../messaging/components/enquiry-entry";
import { publicRequest } from "../api";
import { marketplaceCopy } from "../copy";
import { sellerFeatureCopy } from "../seller-feature-copy";
import type { ProductPage } from "../types";

export function StoreActions({
	id,
	locale,
	canMessage,
}: {
	id: string;
	locale: Locale;
	canMessage: boolean;
}) {
	const router = useRouter();
	const t = sellerFeatureCopy[locale];
	const market = marketplaceCopy[locale];
	const path = `marketplace/buyer/stores/${id}/follow/`;
	const [following, setFollowing] = useState(false);
	const [reading, setReading] = useState(true);
	const [pending, setPending] = useState(false);
	const [open, setOpen] = useState(false);
	const [products, setProducts] = useState<ProductPage["results"]>();
	const [error, setError] = useState(false);
	const session = useRef(0);
	const lock = useRef(false);

	useEffect(() => {
		let controller: AbortController | undefined;
		function load() {
			controller?.abort();
			controller = new AbortController();
			const signal = controller.signal;
			++session.current;
			setReading(true);
			setFollowing(false);
			void privateRequest<{ following: boolean }>(path, undefined, "GET", {
				signal,
			})
				.then((state) => {
					if (!signal.aborted && !lock.current) setFollowing(state.following);
				})
				.catch(() => {})
				.finally(() => {
					if (!signal.aborted) setReading(false);
				});
		}
		load();
		window.addEventListener(ACCOUNT_SESSION_CHANGED, load);
		return () => {
			controller?.abort();
			++session.current;
			window.removeEventListener(ACCOUNT_SESSION_CHANGED, load);
		};
	}, [path]);

	useEffect(() => {
		if (!open) return;
		const controller = new AbortController();
		setProducts(undefined);
		setError(false);
		void publicRequest<ProductPage>(
			locale,
			`stores/${id}/products/`,
			controller.signal,
		)
			.then((data) => {
				if (!controller.signal.aborted) setProducts(data.results);
			})
			.catch(() => {
				if (!controller.signal.aborted) setError(true);
			});
		return () => controller.abort();
	}, [id, locale, open]);

	async function toggleFollow() {
		if (lock.current) return;
		lock.current = true;
		setPending(true);
		const owner = session.current;
		try {
			const result = await privateRequest<{ following: boolean }>(path, {
				following: !following,
			});
			if (owner !== session.current) return;
			setFollowing(result.following);
			toast.success(result.following ? t.followed : t.unfollowed);
		} catch (cause) {
			if (owner !== session.current) return;
			if (
				cause instanceof AccountError &&
				[401, 403].includes(cause.status ?? 0)
			) {
				const url = new URL(location.href);
				url.searchParams.set("auth", "buyer-sign-in");
				url.searchParams.set("return", `/${locale}/stores/${id}`);
				router.push(url.pathname + url.search);
			} else {
				toast.error(t.followError);
				// A lost acknowledgment can still represent a committed write.
				try {
					const result = await privateRequest<{ following: boolean }>(path);
					if (owner === session.current) setFollowing(result.following);
				} catch {
					// The next session or page refresh reads the current state.
				}
			}
		} finally {
			lock.current = false;
			setPending(false);
		}
	}

	return (
		<div className="flex flex-wrap gap-2">
			<Button
				type="button"
				variant="outline"
				size="sm"
				aria-pressed={following}
				disabled={pending || reading}
				onClick={() => void toggleFollow()}
			>
				{following ? t.following : t.follow}
			</Button>
			{canMessage && (
				<Dialog open={open} onOpenChange={setOpen}>
					<DialogTrigger asChild>
						<Button type="button" size="sm">
							{t.message}
						</Button>
					</DialogTrigger>
					<DialogContent
						dir={direction(locale)}
						className="max-h-[80dvh] overflow-y-auto"
					>
						<DialogTitle>{t.message}</DialogTitle>
						<DialogDescription>{t.choose}</DialogDescription>
						{error ? (
							<p role="alert">{market.unavailable}</p>
						) : !products ? (
							<p role="status">{market.loading}</p>
						) : products.length ? (
							<ul className="m-0 list-none divide-y divide-border p-0">
								{products.map((product) => (
									<li
										key={product.id}
										className="flex flex-wrap items-center justify-between gap-2 py-2"
									>
										<bdi className="text-sm font-medium">
											{product.body.title}
										</bdi>
										<EnquiryEntry locale={locale} product={product.id} />
									</li>
								))}
							</ul>
						) : (
							<p>{market.noMatches}</p>
						)}
					</DialogContent>
				</Dialog>
			)}
		</div>
	);
}
