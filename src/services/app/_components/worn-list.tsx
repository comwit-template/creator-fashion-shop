import Link from "next/link";
import type { ProductLink } from "@/lib/storefront";

/** 사진 옆에 적는 그날 입은 옷. 사진, 이름, 값이고 받은 옷에는 협찬이라고 적는다. */
export function WornList({ products }: { products: ProductLink[] }) {
  return (
    <ul className="sm-worn">
      {products.map(({ id, name, priceLabel, images: [image], sponsored }) => (
        <li key={id}>
          <Link href={`/products/${id}`}>
            {image && (
              <img
                src={image.thumb ?? image.url}
                width={image.width}
                height={image.height}
                alt=""
              />
            )}
            <span>
              {name}
              <small>
                {priceLabel}
                {sponsored && <em>협찬</em>}
              </small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
