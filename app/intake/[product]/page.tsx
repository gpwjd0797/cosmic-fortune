import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BirthIntake } from "@/components/intake/birth-intake";
import { getProduct, isProductType } from "@/lib/products";

type PageProps = {
  params: Promise<{ product: string }>;
};

export function generateStaticParams() {
  return [
    { product: "total" },
    { product: "new-year" },
    { product: "compatibility" },
  ];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { product: productId } = await params;
  if (!isProductType(productId)) return { title: "상품을 찾을 수 없습니다 | COSMIC FORTUNE" };

  return { title: `${getProduct(productId).name} 정보 입력 | COSMIC FORTUNE` };
}

export default async function BirthIntakePage({ params }: PageProps) {
  const { product: productId } = await params;
  if (!isProductType(productId)) notFound();

  return (
    <Suspense fallback={<div className="site-shell birth-shell" role="status">입력 화면을 준비하고 있어요.</div>}>
      <BirthIntake product={getProduct(productId)} />
    </Suspense>
  );
}
