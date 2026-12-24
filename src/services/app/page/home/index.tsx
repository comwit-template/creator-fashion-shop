"use client";
import { Suspense } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { shopInfo } from "@/lib/shop-info";
import { HomeContent } from "./content";
export default function Home() {
  return (
    <AppScreen>
      <h1 className="sr-only">{shopInfo.name}</h1>
      <Suspense
        fallback={
          <div className="sm-mirror" data-empty role="status">
            <span className="sr-only">상품을 불러오는 중…</span>
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </AppScreen>
  );
}
