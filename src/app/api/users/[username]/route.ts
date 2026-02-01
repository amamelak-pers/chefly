import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

// GET user profile
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const currentUser = await getSession();

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      name: true,
      bio: true,
      avatarUrl: true,
      isPublic: true,
      createdAt: true,
      _count: {
        select: {
          recipes: true,
          followers: true,
          following: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Check if current user is following this user
  let isFollowing = false;
  let isOwnProfile = false;

  if (currentUser) {
    isOwnProfile = currentUser.id === user.id;

    if (!isOwnProfile) {
      const follow = await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: currentUser.id,
            followingId: user.id,
          },
        },
      });
      isFollowing = !!follow;
    }
  }

  // If account is private and user is not following, limit info
  const canViewFullProfile = user.isPublic || isFollowing || isOwnProfile;

  // Get user's recipes if profile is viewable
  let recipes: Array<{
    id: string;
    title: string;
    description: string | null;
    prepTime: number | null;
    cookTime: number | null;
    difficulty: string | null;
    createdAt: Date;
    averageRating: number;
    _count: { ratings: number };
    media: Array<{ id: string; url: string; type: string }>;
  }> = [];

  if (canViewFullProfile) {
    const userRecipes = await prisma.recipe.findMany({
      where: {
        authorId: user.id,
        // Show all recipes for own profile, only public for others
        ...(isOwnProfile ? {} : { isPublic: true }),
      },
      select: {
        id: true,
        title: true,
        description: true,
        prepTime: true,
        cookTime: true,
        difficulty: true,
        createdAt: true,
        media: {
          select: {
            id: true,
            url: true,
            type: true,
          },
          take: 1,
        },
        _count: {
          select: { ratings: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Add average ratings
    recipes = await Promise.all(
      userRecipes.map(async (recipe) => {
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

  return NextResponse.json({
    user: {
      ...user,
      recipesCount: user._count.recipes,
      followersCount: user._count.followers,
      followingCount: user._count.following,
    },
    recipes,
    isFollowing,
    isOwnProfile,
    canViewFullProfile,
  });
}

// PUT update user profile
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const currentUser = await getSession();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (user.id !== currentUser.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, bio, avatarUrl, isPublic } = body;

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        bio,
        avatarUrl,
        isPublic,
      },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
        avatarUrl: true,
        isPublic: true,
      },
    });

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error("Error updating profile:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
