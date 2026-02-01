import Link from "next/link";

interface Recipe {
  id: string;
  title: string;
  description: string | null;
  prepTime: number | null;
  cookTime: number | null;
  difficulty: string | null;
  averageRating: number;
  author: {
    id: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
  };
  media: Array<{
    id: string;
    url: string;
    type: string;
  }>;
  _count: {
    ratings: number;
  };
}

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  const totalTime =
    (recipe.prepTime || 0) + (recipe.cookTime || 0);
  const coverImage = recipe.media.find((m) => m.type === "image")?.url;

  return (
    <Link href={`/recipes/${recipe.id}`}>
      <div className="bg-white rounded-xl shadow-sm border hover:shadow-md transition overflow-hidden">
        {coverImage ? (
          <div className="aspect-video bg-gray-100">
            <img
              src={coverImage}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="aspect-video bg-gradient-to-br from-orange-100 to-orange-200 flex items-center justify-center">
            <span className="text-4xl">🍳</span>
          </div>
        )}

        <div className="p-4">
          <h3 className="font-semibold text-lg text-gray-900 line-clamp-1">
            {recipe.title}
          </h3>

          {recipe.description && (
            <p className="text-gray-500 text-sm mt-1 line-clamp-2">
              {recipe.description}
            </p>
          )}

          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
            {totalTime > 0 && (
              <span className="flex items-center gap-1">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {totalTime} min
              </span>
            )}

            {recipe.difficulty && (
              <span className="capitalize">{recipe.difficulty}</span>
            )}

            {recipe.averageRating > 0 && (
              <span className="flex items-center gap-1">
                <svg
                  className="w-4 h-4 text-yellow-400 fill-current"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                {recipe.averageRating.toFixed(1)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 mt-3 pt-3 border-t">
            <div className="w-6 h-6 bg-orange-100 rounded-full flex items-center justify-center text-xs font-medium text-orange-600">
              {recipe.author.name?.[0] || recipe.author.username[0].toUpperCase()}
            </div>
            <span className="text-sm text-gray-600">
              @{recipe.author.username}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
