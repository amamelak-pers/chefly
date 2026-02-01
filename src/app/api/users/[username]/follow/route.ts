import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

// POST follow a user
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const currentUser = await getSession();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userToFollow = await prisma.user.findUnique({
    where: { username },
  });

  if (!userToFollow) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (userToFollow.id === currentUser.id) {
    return NextResponse.json(
      { error: "You cannot follow yourself" },
      { status: 400 }
    );
  }

  // Check if already following
  const existingFollow = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: currentUser.id,
        followingId: userToFollow.id,
      },
    },
  });

  if (existingFollow) {
    return NextResponse.json(
      { error: "Already following this user" },
      { status: 400 }
    );
  }

  await prisma.follow.create({
    data: {
      followerId: currentUser.id,
      followingId: userToFollow.id,
    },
  });

  return NextResponse.json({ success: true, following: true });
}

// DELETE unfollow a user
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const currentUser = await getSession();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userToUnfollow = await prisma.user.findUnique({
    where: { username },
  });

  if (!userToUnfollow) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const existingFollow = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: currentUser.id,
        followingId: userToUnfollow.id,
      },
    },
  });

  if (!existingFollow) {
    return NextResponse.json(
      { error: "Not following this user" },
      { status: 400 }
    );
  }

  await prisma.follow.delete({
    where: { id: existingFollow.id },
  });

  return NextResponse.json({ success: true, following: false });
}
