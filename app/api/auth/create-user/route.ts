import { NextRequest, NextResponse } from 'next/server'
import { auth } from "@clerk/nextjs/server"
import prisma from "@/lib/prisma"

export async function POST(req: NextRequest) {
    try {
        const { userId } = await auth()
        
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { email } = await req.json()

        if (!email) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 })
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { id: userId }
        })

        if (existingUser) {
            console.log("User already exists in database:", userId)
            return NextResponse.json({ success: true, user: existingUser })
        }

        // Create new user in database
        const newUser = await prisma.user.create({
            data: {
                id: userId,
                email: email,
                isSubscribed: false,
            },
        })

        console.log("New user created in DB:", newUser.id, "Email:", newUser.email)
        return NextResponse.json({ success: true, user: newUser })

    } catch (error) {
        console.error("Error creating user:", error)
        return NextResponse.json(
            { error: "Failed to create user" },
            { status: 500 }
        )
    }
}
