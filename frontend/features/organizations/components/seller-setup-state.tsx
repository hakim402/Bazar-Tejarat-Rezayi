import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "../../../components/shadcn/button";
import { Card } from "../../../components/shadcn/card";

export function SellerSetupState({
	page,
	title,
	description,
	action,
	href,
	icon,
}: {
	page: string;
	title: string;
	description: string;
	action: string;
	href: string;
	icon: ReactNode;
}) {
	return (
		<section className="mx-auto w-full max-w-6xl space-y-5 text-center">
			<h1 className="m-0 text-page-title font-bold">{page}</h1>
			<Card className="mx-auto max-w-xl items-center gap-3 border-border px-5 py-7 shadow-none">
				{icon}
				<h2 className="m-0 text-lg font-semibold">{title}</h2>
				<p className="m-0 text-sm text-muted">{description}</p>
				<Button asChild size="sm" className="mt-1">
					<Link href={href}>{action}</Link>
				</Button>
			</Card>
		</section>
	);
}
