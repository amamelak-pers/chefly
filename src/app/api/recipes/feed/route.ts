import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

// Helper to calculate average ratings for recipes
async function addRatingsToRecipes<T extends { id: string }>(recipes: T[]) {
  return Promise.all(
    recipes.map(async (recipe) => {
      const avgRating = await prisma.rating.aggregate({
        where: { recipeId: recipe.id },
        _avg: { score: true },
      });
      return {
        ...recipe,
        averageRating: avgRating._avg.score || 0,
      };
    })
  );
}

// GET personalized feed for logged-in users
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const skip = (page - 1) * limit;

  const user = await getSession();

  // Get discover/trending recipes (public recipes, ordered by rating count and recency)
  const discoverRecipes = await prisma.recipe.findMany({
    where: { isPublic: true },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          name: true,
          avatarUrl: true,
        },
      },
      ingredients: { orderBy: { order: "asc" } },
      steps: { orderBy: { order: "asc" } },
      media: { orderBy: { order: "asc" } },
      _count: { select: { ratings: true } },
    },
    orderBy: [{ ratings: { _count: "desc" } }, { createdAt: "desc" }],
    take: 6,
  });

  const discoverWithRatings = await addRatingsToRecipes(discoverRecipes);

  // If not logged in, return only discover recipes
  if (!user) {
    return NextResponse.json({
      recipes: [],
      discover: discoverWithRatings,
      followingCount: 0,
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
    });
  }

  // Get users the current user follows
  const following = await prisma.follow.findMany({
    where: { followerId: user.id },
    select: { followingId: true },
  });

  const followingIds = following.map((f) => f.followingId);

  // If not following anyone, return empty feed with discover
  if (followingIds.length === 0) {
    return NextResponse.json({
      recipes: [],
      discover: discoverWithRatings,
      followingCount: 0,
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
    });
  }

  // Get recipes from followed users (public recipes only)
  const [followingRecipes, total] = await Promise.all([
    prisma.recipe.findMany({
      where: {
        authorId: { in: followingIds },
        isPublic: true,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
          },
        },
        ingredients: { orderBy: { order: "asc" } },
        steps: { orderBy: { order: "asc" } },
        media: { orderBy: { order: "asc" } },
        _count: { select: { ratings: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.recipe.count({
      where: {
        authorId: { in: followingIds },
        isPublic: true,
      },
    }),
  ]);

  const recipesWithRatings = await addRatingsToRecipes(followingRecipes);

  return NextResponse.json({
    recipes: recipesWithRatings,
    discover: discoverWithRatings,
    followingCount: followingIds.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}
