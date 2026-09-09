import { prisma } from "@/lib/db";

export async function getFeaturedProducts(limit = 8) {
  return prisma.product.findMany({
    where: { active: true },
    orderBy: [{ bestSeller: "desc" }, { reviews: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getProductsByCategory(slug: string, limit = 8) {
  return prisma.product.findMany({
    where: { active: true, category: { slug } },
    orderBy: [{ reviews: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getSaleProducts(limit = 8) {
  return prisma.product.findMany({
    where: { active: true, onSale: true },
    orderBy: [{ reviews: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getPopularProducts(limit = 8) {
  return prisma.product.findMany({
    where: { active: true },
    orderBy: [{ reviews: "desc" }, { rating: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getNewArrivals(limit = 8) {
  return prisma.product.findMany({
    where: { active: true },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    include: { category: true },
  });
}

export async function getCategories() {
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { products: true } },
    },
  });
}
