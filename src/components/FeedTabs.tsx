"use client";

import { useState } from "react";
import Link from "next/link";
import RecipeCard from "./RecipeCard";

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

interface FeedTabsProps {
  followingRecipes: Recipe[];
  discoverRecipes: Recipe[];
  followingCount: number;
}

export default function FeedTabs({
  followingRecipes,
  discoverRecipes,
  followingCount,
}: FeedTabsProps) {
  const [activeTab, setActiveTab] = useState<"forYou" | "following">("forYou");

  return (
    <div>
      {/* Tab Headers */}
      <div className="mb-8">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg inline-flex">
          <button
            onClick={() => setActiveTab("forYou")}
            className={`px-4 py-2 rounded-md font-medium transition ${
              activeTab === "forYou"
                ? "bg-white text-orange-600 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            For You
          </button>
          <button
            onClick={() => setActiveTab("following")}
            className={`px-4 py-2 rounded-md font-medium transition ${
              activeTab === "following"
                ? "bg-white text-orange-600 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Following
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "forYou" ? (
        <>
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
                href="/recipes/new"
                className="inline-block mt-4 text-orange-600 hover:text-orange-700 font-medium"
              >
                Create a recipe →
              </Link>
            </div>
          )}
        </>
      ) : (
        <>
          {followingCount === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border">
              <span className="text-4xl mb-4 block">👥</span>
              <h3 className="font-semibold text-lg mb-2">
                Follow people to see their recipes
              </h3>
              <p className="text-gray-500 mb-4">
                Start following other cooks to see their recipes here.
              </p>
              <button
                onClick={() => setActiveTab("forYou")}
                className="text-orange-600 hover:text-orange-700 font-medium"
              >
                Browse For You to find people to follow →
              </button>
            </div>
          ) : followingRecipes.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border">
              <span className="text-4xl mb-4 block">🍳</span>
              <h3 className="font-semibold text-lg mb-2">No recipes yet</h3>
              <p className="text-gray-500 mb-4">
                People you follow haven&apos;t posted any recipes yet.
              </p>
              <button
                onClick={() => setActiveTab("forYou")}
                className="text-orange-600 hover:text-orange-700 font-medium"
              >
                Check out For You for more recipes →
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {followingRecipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
