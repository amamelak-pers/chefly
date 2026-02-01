import { prisma } from "@/lib/db";
import RecipeCard from "@/components/RecipeCard";

export const dynamic = "force-dynamic";

async function getRecipes() {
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
    orderBy: { createdAt: "desc" },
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

export default async function RecipesPage() {
  const recipes = await getRecipes();

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Browse Recipes</h1>

      {recipes.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl border">
          <span className="text-4xl mb-4 block">🍳</span>
          <p className="text-gray-500">No recipes yet. Be the first to share one!</p>
        </div>
      )}
    </div>
  );
}
