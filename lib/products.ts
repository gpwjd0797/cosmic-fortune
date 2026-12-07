import type { ProductInfo, ProductType } from "@/types/product";

export const PRODUCTS: ProductInfo[] = [
  {
    id: "total",
    number: "01",
    name: "종합 운세",
    englishName: "YOUR COSMIC MAP",
    description: "타고난 기질부터 일과 관계의 흐름까지, 나를 이루는 별의 지도를 살펴봐요.",
    tone: "purple",
    symbol: "✳",
  },
  {
    id: "new-year",
    number: "02",
    name: "새해 운세",
    englishName: "A YEAR AHEAD",
    description: "다가오는 한 해의 기회와 변화의 시기를 차분히 미리 들여다봐요.",
    tone: "pink",
    symbol: "☼",
  },
  {
    id: "compatibility",
    number: "03",
    name: "궁합 분석",
    englishName: "TWO IN ORBIT",
    description: "서로 다른 두 사람의 리듬과 마음이 만나는 지점을 발견해요.",
    tone: "blue",
    symbol: "☾",
  },
];

export function isProductType(value: string): value is ProductType {
  return PRODUCTS.some((product) => product.id === value);
}

export function getProduct(value: ProductType): ProductInfo {
  return PRODUCTS.find((product) => product.id === value)!;
}
