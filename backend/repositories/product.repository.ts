import { connectDB } from "@/backend/db/connection";
import { ProductModel, type ProductDoc } from "@/backend/models/product.model";
import type { Product, ProductInput } from "@/shared/types/product";

function toProduct(doc: ProductDoc & { _id: unknown }): Product {
  return {
    _id: String(doc._id),
    key: doc.key,
    name: doc.name,
    domain: doc.domain,
    siteUrl: doc.siteUrl,
    channels: doc.channels ?? {},
    trendTerms: doc.trendTerms ?? [],
    active: doc.active,
    createdAt: doc.createdAt?.toISOString?.() ?? "",
    updatedAt: doc.updatedAt?.toISOString?.() ?? "",
  };
}

export const productRepository = {
  async list(): Promise<Product[]> {
    await connectDB();
    const docs = await ProductModel.find().sort({ createdAt: 1 }).lean();
    return docs.map((d) => toProduct(d as ProductDoc & { _id: unknown }));
  },

  async getById(id: string): Promise<Product | null> {
    await connectDB();
    const doc = await ProductModel.findById(id).lean();
    return doc ? toProduct(doc as ProductDoc & { _id: unknown }) : null;
  },

  async create(input: ProductInput): Promise<Product> {
    await connectDB();
    const doc = await ProductModel.create(input);
    return toProduct(doc.toObject() as ProductDoc & { _id: unknown });
  },

  async update(id: string, input: Partial<ProductInput>): Promise<Product | null> {
    await connectDB();
    const doc = await ProductModel.findByIdAndUpdate(id, input, { new: true }).lean();
    return doc ? toProduct(doc as ProductDoc & { _id: unknown }) : null;
  },

  async remove(id: string): Promise<boolean> {
    await connectDB();
    const res = await ProductModel.findByIdAndDelete(id);
    return res != null;
  },
};
