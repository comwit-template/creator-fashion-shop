import type { Creator } from "@/lib/storefront";

/** 소개 화면의 큰 사진. 휴대폰에서는 따로 올린 세로 사진이 나온다. */
export function ArtistPhoto({
  creator: { name, image, phoneImage },
  eager,
}: {
  creator: Creator;
  eager?: boolean;
}) {
  const main = image ?? phoneImage;
  if (!main) return <div className="sm-about-outline" aria-hidden="true" />;
  return (
    <picture>
      {phoneImage && (
        <source
          media="(max-width: 767px)"
          srcSet={phoneImage.url}
          width={phoneImage.width}
          height={phoneImage.height}
        />
      )}
      <img
        src={main.url}
        width={main.width}
        height={main.height}
        alt={`${name || "가게"} 소개 사진`}
        loading={eager ? "eager" : "lazy"}
      />
    </picture>
  );
}
