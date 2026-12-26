"use client";
import Link from "next/link";
import { useState } from "react";
import { useMobile } from "@comwit/ui";
import { BellIcon, CheckIcon } from "@comwit/ui/icons";
import type { ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { Checkbox } from "@/lib/components/ui/checkbox";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
} from "@/lib/components/ui/bottom-sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/lib/components/ui/dialog";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { sampleShop } from "@/lib/shop-mode";
import { useAlerts } from "@/services/app/state/alerts";
import { useUser } from "@/services/app/state/user";

/** 예약을 열기 전이거나 마감한 상품에 놓는 알림 신청. 신청해 두었으면 그 상태를 보여 주고 다시 누르면 취소한다. */
export function AlertButton({
  product,
  className,
  variant = "outline",
}: {
  product: Pick<ProductView, "id" | "name">;
  className?: string;
  variant?: "outline" | "default";
}) {
  const { isMobile } = useMobile();
  const [open, setOpen] = useState(false);
  const me = useUser((s) => s.me.data);
  const alerts = useAlerts((s) => ({
    mine: me ? s.mine.load(me.id).data : [],
    busy: s.isSaving,
    actions: s.actions,
  }));
  if (!me)
    return (
      <Button asChild variant={variant} size="lg" className={className}>
        <Link href="/login">
          <BellIcon /> 로그인하고 알림 신청
        </Link>
      </Button>
    );
  if (alerts.mine.includes(product.id))
    return (
      <Button
        variant="secondary"
        size="lg"
        className={className}
        disabled={alerts.busy}
        aria-label={`${product.name} 알림 신청 취소`}
        onClick={() => void alerts.actions.cancel(product.id)}
      >
        <CheckIcon /> 알림 신청 취소
      </Button>
    );
  const title = "다음 예약 판매 알림 신청";
  const form = <AlertForm product={product} onDone={() => setOpen(false)} />;
  return (
    <>
      <Button
        variant={variant}
        size="lg"
        className={className}
        aria-label={`${product.name} 알림 신청`}
        onClick={() => setOpen(true)}
      >
        <BellIcon /> 알림 신청
      </Button>
      {isMobile ? (
        <BottomSheet open={open} onOpenChange={setOpen}>
          <BottomSheetContent>
            <BottomSheetHeader>
              <BottomSheetTitle>{title}</BottomSheetTitle>
            </BottomSheetHeader>
            <div className="min-h-0 overflow-y-auto px-5 pb-6">{form}</div>
          </BottomSheetContent>
        </BottomSheet>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription className="sr-only">
                {product.name} 알림 신청
              </DialogDescription>
            </DialogHeader>
            {form}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

function AlertForm({
  product,
  onDone,
}: {
  product: Pick<ProductView, "id" | "name">;
  onDone(): void;
}) {
  const [agreed, setAgreed] = useState(false);
  const alerts = useAlerts((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  return (
    <form
      className="sm-alert-form grid gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        const phone = String(new FormData(event.currentTarget).get("phone"));
        if (
          agreed &&
          (await alerts.actions.request({
            productId: product.id,
            phone,
            agreed: true,
          }))
        )
          onDone();
      }}
    >
      <p>{product.name}</p>
      <TextField label="휴대폰 번호" required>
        <Input
          name="phone"
          inputMode="tel"
          autoComplete={sampleShop ? "off" : "tel"}
          defaultValue={sampleShop ? "010-0000-0000" : undefined}
          readOnly={sampleShop}
          placeholder="010-0000-0000"
          required
        />
      </TextField>
      <label className="flex items-start gap-3 text-body-sm">
        <Checkbox
          className="mt-0.5"
          checked={agreed}
          onCheckedChange={(value) => setAgreed(value === true)}
        />
        <span>
          예약 판매 시작 알림 문자 1회 발송을 위한 휴대폰 번호 수집·이용에
          동의합니다. 발송 후 번호를 삭제합니다.
        </span>
      </label>
      {sampleShop && (
        <p className="text-caption text-muted-foreground">
          이 브라우저에만 신청 상태를 저장합니다. 번호를 수집하거나 문자를
          보내지 않습니다.
        </p>
      )}
      {alerts.error && <p role="alert">{alerts.error}</p>}
      <Button type="submit" size="lg" disabled={!agreed || alerts.busy}>
        {sampleShop ? "알림 신청 체험" : "알림 신청하기"}
      </Button>
    </form>
  );
}
