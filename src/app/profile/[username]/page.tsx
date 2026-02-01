"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface Recipe {
  id: string;
  title: string;
  description: string | null;
  prepTime: number | null;
  cookTime: number | null;
  difficulty: string | null;
  createdAt: string;
  averageRating: number;
  media: Array<{ id: string; url: string; type: string }>;
  _count: { ratings: number };
}

interface UserProfile {
  id: string;
  username: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
  createdAt: string;
  recipesCount: number;
  followersCount: number;
  followingCount: number;
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();
  const username = params.username as string;

  const [user, setUser] = useState<UserProfile | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [canViewFullProfile, setCanViewFullProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`/api/users/${username}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to load profile");
        return;
      }

      setUser(data.user);
      setRecipes(data.recipes);
      setIsFollowing(data.isFollowing);
      setIsOwnProfile(data.isOwnProfile);
      setCanViewFullProfile(data.canViewFullProfile);
    } catch {
      setError("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/users/${username}/follow`, {
        method: isFollowing ? "DELETE" : "POST",
      });

      if (res.ok) {
        setIsFollowing(!isFollowing);
        // Update follower count
        if (user) {
          setUser({
            ...user,
            followersCount: isFollowing
              ? user.followersCount - 1
              : user.followersCount + 1,
          });
        }
        // If we just followed and profile was private, refresh to get recipes
        if (!isFollowing && !canViewFullProfile) {
          fetchProfile();
        }
      }
    } catch {
      console.error("Failed to follow/unfollow");
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="flex items-start gap-6 mb-8">
            <div className="w-24 h-24 bg-gray-200 rounded-full" />
            <div className="flex-1">
              <div className="h-8 bg-gray-200 rounded w-48 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-32" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">User Not Found</h1>
          <p className="text-gray-500 mb-4">{error || "This user doesn't exist."}</p>
          <Link href="/" className="text-orange-600 hover:underline">
            Go back home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Profile Header */}
      <div className="bg-white rounded-xl border p-6 mb-8">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Avatar */}
          <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center text-3xl font-bold text-orange-600 flex-shrink-0">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name || user.username}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              user.name?.[0]?.toUpperCase() || user.username[0].toUpperCase()
            )}
          </div>

          {/* Info */}
          <div className="flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">
                {user.name || user.username}
              </h1>
              {!user.isPublic && (
                <span className="inline-flex items-center gap-1 text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Private
                </span>
              )}
            </div>
            <p className="text-gray-500 mb-3">@{user.username}</p>

            {user.bio && (
              <p className="text-gray-700 mb-4">{user.bio}</p>
            )}

            {/* Stats */}
            <div className="flex gap-6 text-sm">
              <div>
                <span className="font-semibold text-gray-900">{user.recipesCount}</span>
                <span className="text-gray-500 ml-1">recipes</span>
              </div>
              <div>
                <span className="font-semibold text-gray-900">{user.followersCount}</span>
                <span className="text-gray-500 ml-1">followers</span>
              </div>
              <div>
                <span className="font-semibold text-gray-900">{user.followingCount}</span>
                <span className="text-gray-500 ml-1">following</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 w-full sm:w-auto">
            {isOwnProfile ? (
              <Link
                href="/profile/edit"
                className="flex-1 sm:flex-none px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition text-center font-medium"
              >
                Edit Profile
              </Link>
            ) : (
              <button
                onClick={handleFollow}
                disabled={followLoading}
                className={`flex-1 sm:flex-none px-6 py-2 rounded-lg font-medium transition disabled:opacity-50 ${
                  isFollowing
                    ? "border border-gray-300 text-gray-700 hover:bg-gray-50"
                    : "bg-orange-600 text-white hover:bg-orange-700"
                }`}
              >
                {followLoading
                  ? "..."
                  : isFollowing
                  ? "Unfollow"
                  : "Follow"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Recipes */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          {isOwnProfile ? "Your Recipes" : "Recipes"}
        </h2>

        {!canViewFullProfile ? (
          <div className="bg-white rounded-xl border p-8 text-center">
            <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">This account is private</h3>
            <p className="text-gray-500">Follow this user to see their recipes.</p>
          </div>
        ) : recipes.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recipes.map((recipe) => (
              <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
                <div className="bg-white rounded-xl shadow-sm border hover:shadow-md transition overflow-hidden">
                  {recipe.media[0] ? (
                    <div className="aspect-video bg-gray-100">
                      <img
                        src={recipe.media[0].url}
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
                    <h3 className="font-semibold text-gray-900 line-clamp-1">
                      {recipe.title}
                    </h3>
                    {recipe.description && (
                      <p className="text-gray-500 text-sm mt-1 line-clamp-2">
                        {recipe.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-3 text-sm text-gray-500">
                      {(recipe.prepTime || recipe.cookTime) && (
                        <span>
                          {(recipe.prepTime || 0) + (recipe.cookTime || 0)} min
                        </span>
                      )}
                      {recipe.averageRating > 0 && (
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4 text-yellow-400 fill-current" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          {recipe.averageRating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border p-8 text-center">
            <span className="text-4xl block mb-4">🍳</span>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No recipes yet</h3>
            <p className="text-gray-500">
              {isOwnProfile
                ? "Share your first recipe with the world!"
                : "This user hasn't shared any recipes yet."}
            </p>
            {isOwnProfile && (
              <Link
                href="/recipes/new"
                className="inline-block mt-4 bg-orange-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-orange-700 transition"
              >
                Create Recipe
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
