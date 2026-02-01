import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import RecipeCard from "@/components/RecipeCard";
import FeedTabs from "@/components/FeedTabs";

export const dynamic = "force-dynamic";

async function getDiscoverRecipes() {
  const recipes = await prisma.recipe.findMany({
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
      ingredients: true,
      steps: true,
      media: true,
      _count: {
        select: { ratings: true },
      },
    },
    orderBy: [{ ratings: { _count: "desc" } }, { createdAt: "desc" }],
    take: 6,
  });

  const recipesWithRatings = await Promise.all(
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

  return recipesWithRatings;
}

async function getFollowingRecipes(userId: string) {
  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    select: { followingId: true },
  });

  const followingIds = following.map((f) => f.followingId);

  if (followingIds.length === 0) {
    return { recipes: [], followingCount: 0 };
  }

  const recipes = await prisma.recipe.findMany({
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
      ingredients: true,
      steps: true,
      media: true,
      _count: {
        select: { ratings: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  const recipesWithRatings = await Promise.all(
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

  return { recipes: recipesWithRatings, followingCount: followingIds.length };
}

export default async function Home() {
  const user = await getSession();
  const discoverRecipes = await getDiscoverRecipes();

  let followingRecipes: typeof discoverRecipes = [];
  let followingCount = 0;

  if (user) {
    const result = await getFollowingRecipes(user.id);
    followingRecipes = result.recipes;
    followingCount = result.followingCount;
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-orange-500 to-red-500 text-white">
        <div className="max-w-6xl mx-auto px-4 py-20">
          <h1 className="text-5xl font-bold mb-4">
            Share Your Culinary Creations
          </h1>
          <p className="text-xl text-orange-100 mb-8 max-w-2xl">
            Discover recipes from friends and food lovers around the world.
            Share your own creations and build your culinary reputation.
          </p>
          <div className="flex gap-4">
            {user ? (
              <Link
                href="/recipes/new"
                className="bg-white text-orange-600 px-6 py-3 rounded-lg font-semibold hover:bg-orange-50 transition"
              >
                Create Recipe
              </Link>
            ) : (
              <Link
                href="/register"
                className="bg-white text-orange-600 px-6 py-3 rounded-lg font-semibold hover:bg-orange-50 transition"
              >
                Get Started
              </Link>
            )}
            <Link
              href="/recipes"
              className="border-2 border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/10 transition"
            >
              Browse Recipes
            </Link>
          </div>
        </div>
      </section>

      {/* Features - Only show for logged out users */}
      {!user && (
        <section className="max-w-6xl mx-auto px-4 py-16">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📝</span>
              </div>
              <h3 className="font-semibold text-lg mb-2">Share Recipes</h3>
              <p className="text-gray-600">
                Document your recipes with detailed ingredients, steps, and photos
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">⭐</span>
              </div>
              <h3 className="font-semibold text-lg mb-2">Rate & Review</h3>
              <p className="text-gray-600">
                Rate recipes you&apos;ve tried and help others discover the best dishes
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">👥</span>
              </div>
              <h3 className="font-semibold text-lg mb-2">Follow Friends</h3>
              <p className="text-gray-600">
                See what your friends are cooking and get inspired
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Feed Section */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        {user ? (
          <FeedTabs
            followingRecipes={followingRecipes}
            discoverRecipes={discoverRecipes}
            followingCount={followingCount}
          />
        ) : (
          <>
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold">Discover Recipes</h2>
              <Link
                href="/recipes"
                className="text-orange-600 hover:text-orange-700 font-medium"
              >
                View all →
              </Link>
            </div>

            {discoverRecipes.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {discoverRecipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border">
                <span className="text-4xl mb-4 block">🍳</span>
                <p className="text-gray-500">
                  No recipes yet. Be the first to share one!
                </p>
                <Link
                  href="/register"
                  className="inline-block mt-4 text-orange-600 hover:text-orange-700 font-medium"
                >
                  Create an account →
                </Link>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
