import { Button } from "../../../components/shadcn/button";
import { Card } from "../../../components/shadcn/card";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "../../../components/shadcn/collapsible";
import { Icon } from "../../../components/ui/icon";
import { StatusBadge } from "../../../components/ui/status-badge";
import { apiOrigin } from "../../../lib/api/client";
import type { Locale } from "../../../lib/i18n/locales";
import { label, organizationCopy } from "../../../lib/i18n/organizations";
import { reviewFlowCopy } from "../../../lib/i18n/review-flow";
import { sellerBusinessCopy } from "../../../lib/i18n/seller-business";
import type {
	Profile,
	ReviewCase,
} from "../../organizations/api/organizations";
import { ApprovedRevisionDetails } from "../../organizations/components/approval-status";
import { registrationCopy } from "../registration-copy";

export function SellerSubmittedReview({
	locale,
	profile,
	review,
	documentLabel,
	disabled,
	onRevise,
}: {
	locale: Locale;
	profile: Profile;
	review: ReviewCase;
	documentLabel: (key: string) => string;
	disabled: boolean;
	onRevise: () => void;
}) {
	const t = organizationCopy[locale];
	const copy = sellerBusinessCopy[locale];
	const flow = reviewFlowCopy[locale];
	const formatNumber = new Intl.NumberFormat(locale);
	const pending =
		review.status === "submitted" || review.status === "under_review";
	const approved = review.status === "approved";
	const needsInformation = review.status === "needs_information";
	const style =
		pending || needsInformation
			? ({
					panel: "border-warning/25 bg-warning-surface",
					ink: "text-warning",
					icon: pending ? "clock" : "alert-triangle",
				} as const)
			: approved
				? ({
						panel: "border-success/25 bg-success-surface",
						ink: "text-success",
						icon: "check-circle",
					} as const)
				: ({
						panel: "border-danger/25 bg-danger-surface",
						ink: "text-danger",
						icon: "alert-triangle",
					} as const);
	const reviewMessage = pending
		? copy.reviewReceived
		: approved
			? profile.entitlement
				? flow.approved
				: flow.unavailable
			: needsInformation
				? copy.reviewUpdate
				: flow.rejected;
	const documentCategories = [
		...new Set([
			...review.categories,
			...review.evidence.map((file) => file.category),
		]),
	];
	const api = apiOrigin(process.env.NEXT_PUBLIC_API_URL);

	return (
		<>
			<Card
				className={`grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1 p-4 shadow-none sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-5 ${style.panel}`}
			>
				<span
					className={`grid size-10 place-items-center rounded-lg border border-current/20 bg-surface ${style.ink}`}
				>
					<Icon name={style.icon} className="size-5" />
				</span>
				<div
					className="min-w-0 space-y-1"
					role="status"
					data-testid="case-status"
				>
					<h2 className={`m-0 text-lg font-bold ${style.ink}`}>
						{pending
							? registrationCopy[locale].pending
							: label(t, review.status)}
					</h2>
					<p className="m-0 text-sm leading-relaxed">{reviewMessage}</p>
					{pending && (
						<p className="m-0 text-sm text-muted">{copy.reviewWait}</p>
					)}
					{!approved && profile.entitlement && (
						<p className="m-0 text-sm text-muted">{flow.retained}</p>
					)}
					{review.reason && (
						<p className="m-0 text-sm font-medium whitespace-pre-wrap wrap-anywhere">
							{review.reason}
						</p>
					)}
					<span className="sr-only">
						{t.revision} {formatNumber.format(review.revision)}
					</span>
				</div>
				<span
					className={`col-start-2 pt-1 text-xs font-semibold sm:col-start-auto ${style.ink}`}
					aria-hidden="true"
				>
					{t.revision} <bdi>{formatNumber.format(review.revision)}</bdi>
				</span>
			</Card>

			<Card className="gap-0 border-border px-4 pt-4 pb-1 shadow-none sm:px-5">
				<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border pb-3">
					<h2 className="m-0 text-base font-bold">{copy.submittedDocuments}</h2>
					<p className="m-0 flex items-start gap-1.5 text-xs text-muted">
						<Icon name="lock" className="mt-0.5 size-3.5 shrink-0" />
						{copy.privateDocuments}
					</p>
				</div>
				{documentCategories.length ? (
					<ul className="m-0 list-none divide-y divide-border p-0">
						{documentCategories.map((key) => {
							const files = review.evidence.filter(
								(file) => file.category === key,
							);
							const accepted = Boolean(review.accepted_alternatives[key]);
							const requested = Boolean(
								review.alternative_requests[key]?.trim(),
							);
							const name = documentLabel(key);
							return (
								<li
									key={key}
									className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5"
								>
									<div className="flex min-w-0 grow basis-48 items-center gap-2.5 text-sm font-medium">
										<span className="grid size-8 shrink-0 place-items-center rounded-lg bg-info text-action">
											<Icon
												name={key.endsWith("_photo") ? "image" : "file"}
												className="size-4"
											/>
										</span>
										<span className="min-w-0 wrap-anywhere">{name}</span>
									</div>
									<div className="ms-auto flex min-w-0 flex-wrap items-center gap-2">
										{files.length ? (
											<StatusBadge size="sm" variant="success" dot={false}>
												<span className="inline-flex items-center gap-1">
													<Icon name="check" className="size-3.5" />
													{copy.documentReceived}
												</span>
											</StatusBadge>
										) : (
											<StatusBadge
												size="sm"
												variant={
													accepted ? "success" : requested ? "info" : "warning"
												}
											>
												{accepted
													? t.acceptedAlternative
													: requested
														? t.requested
														: t.missing}
											</StatusBadge>
										)}
										{files.map((file, index) => (
											<Button
												key={file.id}
												asChild
												variant="outline"
												size="sm"
												className="min-h-10 text-action sm:min-h-8"
											>
												<a
													href={`${api}/api/v1/verification/evidence/seller/${file.id}/`}
													referrerPolicy="no-referrer"
												>
													<Icon name="arrow-down" className="size-3.5" />
													{t.download}
													{files.length > 1 && (
														<bdi>{formatNumber.format(index + 1)}</bdi>
													)}
													<span className="sr-only"> · {name}</span>
												</a>
											</Button>
										))}
									</div>
								</li>
							);
						})}
					</ul>
				) : (
					<p className="m-0 py-3 text-sm text-muted">{t.empty}</p>
				)}
			</Card>

			<ApprovedRevisionDetails profile={profile} locale={locale} />

			<Collapsible className="min-w-0 space-y-2">
				<CollapsibleTrigger asChild>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="group min-h-10 text-muted"
					>
						{copy.editRequest}
						<Icon
							name="chevron-down"
							className="size-3.5 group-data-[state=open]:rotate-180"
						/>
					</Button>
				</CollapsibleTrigger>
				<CollapsibleContent className="space-y-2 px-2.5 pb-1">
					<p className="m-0 text-sm leading-relaxed text-muted">
						{profile.entitlement ? t.reviseHelp : copy.editRequestHelp}
					</p>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={disabled}
						onClick={onRevise}
					>
						<Icon name="plus" className="size-4" />
						{t.revise}
					</Button>
				</CollapsibleContent>
			</Collapsible>
		</>
	);
}
