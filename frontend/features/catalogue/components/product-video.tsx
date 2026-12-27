"use client";

import { useContext, useId, useState } from "react";
import {
	ChevronDown,
	CloudUpload,
	LoaderCircle,
	Video,
	Trash2,
} from "lucide-react";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "../../../components/shadcn/collapsible";
import { Button as ShadcnButton } from "../../../components/shadcn/button";
import { Input } from "../../../components/shadcn/input";
import { apiOrigin } from "../../../lib/api/client";
import type { Locale } from "../../../lib/i18n/locales";
import { ConfirmDialog } from "../../orders/components/detail-dialog";
import type { ProductVideoAsset } from "../types";
import { videoCopy } from "../video-copy";
import { mediaCopy } from "../media-copy";
import { CatalogueValidation, fieldId } from "./catalogue-fields";
import { Button, ProductSection } from "./product-controls";

export function ProductVideo({
	locale,
	videos,
	selected,
	busy,
	uploading,
	onUpload,
	onChange,
}: {
	locale: Locale;
	videos: ProductVideoAsset[];
	selected?: string | null;
	busy: boolean;
	uploading: boolean;
	onUpload: (file: File) => void;
	onChange: (id: string | null) => void;
}) {
	const t = videoCopy[locale];
	const media = mediaCopy[locale];
	const uid = useId();
	const [remove, setRemove] = useState(false);
	const { issues } = useContext(CatalogueValidation);
	const issue = issues.find(({ path }) => path === "body.video")?.code;
	const error =
		issue === "video_duration"
			? t.duration
			: issue === "video_size"
				? t.size
				: issue === "video_count"
					? t.count
					: issue === "video_timeout"
						? media.videoTimeout
						: issue
							? t.invalid
							: null;
	const current = videos.find(({ id }) => id === selected);
	const available = videos.filter(({ id }) => id !== selected);
	const origin = apiOrigin(process.env.NEXT_PUBLIC_API_URL);

	function player(asset: ProductVideoAsset) {
		return (
			<video
				src={origin + asset.url}
				preload="none"
				controls
				playsInline
				aria-label={t.title}
				className="aspect-video w-52 max-w-full rounded-lg bg-black"
			/>
		);
	}

	return (
		<ProductSection
			id={fieldId("body.video")}
			tabIndex={-1}
			title={`${t.title} (${media.optional})`}
			icon={<Video className="size-4" />}
		>
			<div className="space-y-4">
				{current && (
					<div className="flex flex-wrap items-center gap-3">
						{player(current)}
						<Button
							variant="secondary"
							compact
							disabled={busy}
							onClick={() => setRemove(true)}
						>
							<Trash2 className="size-4" />
							{t.remove}
						</Button>
					</div>
				)}
				<div className="space-y-2">
					<label
						htmlFor={uid}
						className={`relative flex min-w-0 items-center gap-3 rounded-xl border border-dashed border-border bg-page p-3 focus-within:ring-2 focus-within:ring-action/40 ${busy ? "cursor-default" : "cursor-pointer hover:border-action/60 hover:bg-info/50"}`}
					>
						<span className="grid size-9 shrink-0 place-items-center rounded-lg bg-info text-action">
							{uploading ? (
								<LoaderCircle className="size-5 motion-safe:animate-spin" />
							) : (
								<CloudUpload className="size-5" />
							)}
						</span>
						<span className="min-w-0 flex-1">
							<span className="block text-sm font-semibold text-action">
								{t.upload}
							</span>
							<span
								id={`${uid}-limits`}
								className="block text-caption text-muted"
							>
								{t.limit}
							</span>
						</span>
						<Input
							id={uid}
							className="sr-only"
							type="file"
							accept="video/mp4,video/webm,.mp4,.webm"
							disabled={busy}
							aria-label={t.upload}
							aria-invalid={!!error}
							aria-describedby={
								error ? `${uid}-limits ${uid}-error` : `${uid}-limits`
							}
							onChange={(event) => {
								const file = event.target.files?.[0];
								event.target.value = "";
								if (file && !busy) onUpload(file);
							}}
						/>
					</label>
					{uploading && (
						<p role="status" className="m-0 text-sm text-muted">
							{media.uploadingVideo}
						</p>
					)}
					{error && (
						<p id={`${uid}-error`} role="alert" className="text-sm text-danger">
							{error}
						</p>
					)}
				</div>
				{available.length > 0 && (
					<Collapsible className="border-t border-border pt-2">
						<CollapsibleTrigger asChild>
							<ShadcnButton
								type="button"
								variant="ghost"
								size="sm"
								className="group min-h-9"
							>
								{t.staged}
								<ChevronDown className="size-3.5 group-data-[state=open]:rotate-180" />
							</ShadcnButton>
						</CollapsibleTrigger>
						<CollapsibleContent className="mt-2 flex flex-wrap gap-4">
							{available.map((asset) => (
								<div key={asset.id} className="space-y-2">
									{player(asset)}
									<Button
										variant="secondary"
										compact
										disabled={busy}
										onClick={() => onChange(asset.id)}
									>
										{t.attach}
									</Button>
								</div>
							))}
						</CollapsibleContent>
					</Collapsible>
				)}
			</div>
			<ConfirmDialog
				locale={locale}
				open={remove}
				title={t.remove}
				body={t.confirm}
				confirmLabel={t.remove}
				destructive
				busy={busy}
				onCancel={() => setRemove(false)}
				onConfirm={() => {
					onChange(null);
					setRemove(false);
				}}
			/>
		</ProductSection>
	);
}
