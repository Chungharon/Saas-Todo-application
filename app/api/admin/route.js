import { NextResponse, NextRequest } from "next/server"
import { auth, clerkClient } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";


async function isAdmin(userId) {
    const user = await clerkClient.users.getUser(userId)
    return user.privateMetadata?.role === 'admin'
}