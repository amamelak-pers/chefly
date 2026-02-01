import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function getRecipe(id: string) {
  const recipe = await prisma.recipe.findUnique({
    where: { id },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          name: true,
          avatarUrl: true,
        },
      },
      ingredients: {
        orderBy: { order: "asc" },
      },
      steps: {
        orderBy: { order: "asc" },
      },
      media: {
        orderBy: { order: "asc" },
      },
      ratings: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!recipe) return null;

  const avgRating = await prisma.rating.aggregate({
    where: { recipeId: id },
    _avg: { score: true },
  });

  return {
    ...recipe,
    averageRating: avgRating._avg.score || 0,
  };
}

export default async function RecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const recipe = await getRecipe(id);
  const user = await getSession();

  if (!recipe) {
    notFound();
  }

  if (!recipe.isPublic && recipe.authorId !== user?.id) {
    notFound();
  }

  const totalTime = (recipe.prepTime || 0) + (recipe.cookTime || 0);
  const coverImage = recipe.media.find((m) => m.type === "image")?.url;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        {coverImage && (
          <div className="aspect-video rounded-xl overflow-hidden mb-6">
            <img
              src={coverImage}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <h1 className="text-4xl font-bold mb-4">{recipe.title}</h1>

        {recipe.description && (
          <p className="text-lg text-gray-600 mb-4">{recipe.description}</p>
        )}

        <div className="flex flex-wrap items-center gap-4 text-gray-500">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-sm font-medium text-orange-600">
              {recipe.author.name?.[0] || recipe.author.username[0].toUpperCase()}
            </div>
            <span>@{recipe.author.username}</span>
          </div>

          {totalTime > 0 && (
            <span className="flex items-center gap-1">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {totalTime} min
            </span>
          )}

          {recipe.difficulty && (
            <span className="capitalize px-2 py-1 bg-gray-100 rounded">
              {recipe.difficulty}
            </span>
          )}

          {recipe.averageRating > 0 && (
            <span className="flex items-center gap-1">
              <svg className="w-5 h-5 text-yellow-400 fill-current" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              {recipe.averageRating.toFixed(1)} ({recipe.ratings.length} reviews)
            </span>
          )}

          <span>Serves {recipe.servings}</span>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Ingredients */}
        <div className="md:col-span-1">
          <div className="bg-white rounded-xl border p-6 sticky top-24">
            <h2 className="text-xl font-semibold mb-4">Ingredients</h2>
            <ul className="space-y-3">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id} className="flex gap-2">
                  <span className="font-medium text-orange-600">
                    {ingredient.amount} {ingredient.unit}
                  </span>
                  <span>{ingredient.name}</span>
                  {ingredient.notes && (
                    <span className="text-gray-400 text-sm">({ingredient.notes})</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Steps */}
        <div className="md:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Instructions</h2>
          <ol className="space-y-6">
            {recipe.steps.map((step, index) => (
              <li key={step.id} className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-orange-600 text-white rounded-full flex items-center justify-center font-medium">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="text-gray-700">{step.instruction}</p>
                  {step.duration && (
                    <span className="text-sm text-gray-400 mt-1 block">
                      ~{step.duration} min
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {/* Reviews */}
          {recipe.ratings.length > 0 && (
            <div className="mt-12">
              <h2 className="text-xl font-semibold mb-4">Reviews</h2>
              <div className="space-y-4">
                {recipe.ratings.map((rating) => (
                  <div key={rating.id} className="bg-white rounded-xl border p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <svg
                            key={star}
                            className={`w-4 h-4 ${
                              star <= rating.score
                                ? "text-yellow-400 fill-current"
                                : "text-gray-300"
                            }`}
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                      </div>
                      <span className="text-sm text-gray-500">
                        by @{rating.user.username}
                      </span>
                    </div>
                    {rating.review && <p className="text-gray-600">{rating.review}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
