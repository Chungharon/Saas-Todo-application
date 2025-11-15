import { Webhook } from "svix";
import { headers } from "next/headers"
import { WebhookEvent } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";


export async function POST(req: Request) {
    const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

    if (!WEBHOOK_SECRET) {
        throw new Error("Please add webhook secret in env")
    }

    const headerPayload = await headers();
    const svix_id = headerPayload.get("svix-id")
    const svix_timestamp = headerPayload.get("svix-timestamp")
    const svix_signature = headerPayload.get("svix-signature")

    if (!svix_id || !svix_signature || !svix_timestamp) {
        return new Response("Error occurred - missing Svix headers", { status: 400 })
    }

    const payload = await req.json()
    const body = JSON.stringify(payload)

    const wh = new Webhook(WEBHOOK_SECRET);

    let evt: WebhookEvent

    try {
        evt = wh.verify(body, {
            "svix-id": svix_id,
            "svix-timestamp": svix_timestamp,
            "svix-signature": svix_signature
        }) as WebhookEvent;
    } catch (error) {
        console.error("Error verifying webhook", error)
        return new Response("Webhook signature verification failed", { status: 400 })
    }


    const {id} = evt.data
    const eventType = evt.type

    //logs


    if (eventType === "user.created") {
        try {
            const { email_addresses, primary_email_address_id } = evt.data as any

            console.log("Webhook data:", {
                userId: evt.data.id,
                email_addresses,
                primary_email_address_id
            })

            let userEmail = null

            // Try to extract email from the primary email address
            if (Array.isArray(email_addresses) && email_addresses.length > 0) {
                const primaryEmail = email_addresses.find((email: any) => email.id === primary_email_address_id)
                
                if (primaryEmail) {
                    // Try different possible email property names
                    userEmail = primaryEmail.email_address || primaryEmail.email || primaryEmail
                    console.log("Found primary email:", userEmail)
                } else {
                    // If no primary email found, use the first one
                    userEmail = email_addresses[0].email_address || email_addresses[0].email || email_addresses[0]
                    console.log("Using first email:", userEmail)
                }
            }

            if (!userEmail) {
                console.warn("No email found for user:", evt.data.id)
                return new Response("Webhook received successfully", { status: 200 })
            }

            // Ensure email is a string
            const emailString = typeof userEmail === 'string' ? userEmail : userEmail.email_address || userEmail.email
            
            if (!emailString) {
                console.warn("Could not extract email string for user:", evt.data.id)
                return new Response("Webhook received successfully", { status: 200 })
            }

            // create a user in the database
            const newUser = await prisma.user.create({
                data: {
                    id: evt.data.id,
                    email: emailString,
                    isSubscribed: false,
                },
            })

            console.log("New user created in DB:", newUser.id, "Email:", newUser.email)
        } catch (error) {
            console.error("Error creating user in database", error)
            // Still return 200 to prevent Clerk from retrying the webhook
            // This prevents rate limiting on subsequent verification attempts
        }
    }

    return new Response("Webhook received successfully", { status: 200 })
    
}