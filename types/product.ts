export type ProductType = "total" | "new-year" | "compatibility";

export type ProductTone = "purple" | "pink" | "blue";

export interface ProductInfo {
  id: ProductType;
  number: string;
  name: string;
  englishName: string;
  description: string;
  tone: ProductTone;
  symbol: string;
}
