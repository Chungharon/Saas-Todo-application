"use client"
import React, { useState } from 'react'
import { useSignUp } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EyeOff, Eye } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

function Signup() {
    const { signUp, setActive, isLoaded } = useSignUp();
    const [ emailAddress, setEmailAddress ] = useState("");
    const [ password, setPassword ] = useState("");
    const [ pendingVerification, setPendingVerification ] = useState(false);
    const [ code, setCode ] = useState("");
    const [ error, setError ] = useState("");
    const [ showPassword, setShowPassword ] = useState(false);
    const [ isVerifying, setIsVerifying ] = useState(false);
    const router = useRouter();

    if (!isLoaded) {
        return null;
    }
    async function submit(e: React.FormEvent) {
        e.preventDefault();
        if (!isLoaded) {
            return;
        } 

        try {
            setError("");
            await signUp.create({
                emailAddress,
                password
            });
            await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
            setPendingVerification(true);
        } catch (error: any) {
            console.error("Sign up error:", error?.message || error);
            setError(error?.errors?.[0]?.message || error?.message || 'An error occurred');
        }
            
    }

    async function onPressVerify(e: React.FormEvent) {
        e.preventDefault();
        if(!isLoaded || isVerifying) {
            return;
        }

        setIsVerifying(true);
        try {
            setError("");
            const completeSignup = await signUp.attemptEmailAddressVerification({ code });

            if (completeSignup.status !== 'complete') {
                console.log("Verification status:", completeSignup.status);
                setError("Verification incomplete. Please try again.");
                setIsVerifying(false);
                return;
            }

            // Verification was successful
            console.log("Email verified successfully, user ID:", completeSignup.createdUserId);
            
            // Set the active session
            await setActive({ session: completeSignup.createdSessionId });
            
            // Create user in database after successful verification
            try {
                const createUserResponse = await fetch('/api/auth/create-user', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: emailAddress })
                });
                
                if (!createUserResponse.ok) {
                    console.error('Failed to create user in database:', await createUserResponse.text());
                } else {
                    console.log('User created in database successfully');
                }
            } catch (dbError) {
                console.error('Error calling create-user endpoint:', dbError);
            }
            
            // Wait a moment for the session to be set, then redirect
            setTimeout(() => {
                router.push('/dashboard');
            }, 500);

        } catch ( error: any) {
            console.error("Verification error:", error?.message || error);
            
            // Check if the error is because verification was already done
            if (error?.errors?.[0]?.code === 'verification_already_verified') {
                console.log("Verification already completed, redirecting to dashboard");
                await setActive({ session: signUp.createdSessionId });
                setTimeout(() => {
                    router.push('/dashboard');
                }, 500);
            } else {
                setError(error?.errors?.[0]?.message || error?.message || 'Verification failed. Please try again.');
                setIsVerifying(false);
            }
        }
    }

    return (
        <div className='flex items-center justify-center min-h-screen bg-background'>
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle className='text-2xl font-bold text-center'>
                        Sign Up Todo App
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {!pendingVerification ? (
                        <form onSubmit={submit} className='space-y-4'>
                            <div className='space-y-2'>
                                <label htmlFor="email">Email</label>
                                <Input 
                                    type='email'
                                    id='email'
                                    value={emailAddress}
                                    onChange={(e) => setEmailAddress(e.target.value)}
                                    required
                                />
                            </div>
                            <div className='space-y-2'>
                                <label htmlFor="password">Password</label>
                                <div className='relative'>
                                    <Input 
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required 
                                />
                                <button
                                    type='button'
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2"
                                >
                                    {showPassword ? (
                                        <EyeOff className='h-4 w-4 text-gray-500' />
                                    ) : (
                                        <Eye className='h-4 w-4 text-gray-500'/>
                                    )}
                                </button>
                                </div>
                            </div>
                            {error && (
                                <Alert variant="destructive">
                                    <AlertDescription>
                                        {error}
                                    </AlertDescription>
                                </Alert>
                            )}
                            <Button
                                type='submit' className='w-full'
                            >
                                Sign Up
                            </Button>
                        </form>
                    ) : (
                        <form onSubmit={onPressVerify} className='space-y-4'>
                            <div className='space-y-2'>
                                <Label className='space-y-2'>
                                    Verification Code
                                </Label>
                                <Input
                                    id='code'
                                    value={code}
                                    onChange={(e) => setCode(e.target.value)}
                                    placeholder='Enter verification code'
                                    required
                                />
                            </div>
                            {error && (
                                <Alert variant="destructive">
                                    <AlertDescription>
                                        {error}
                                    </AlertDescription>
                                </Alert>
                            )}
                            <Button className='w-full' type='submit'>
                                Verify Email
                            </Button>
                        </form>
                    )}
                </CardContent>
                <CardFooter className='justify-center'>
                    <p className='text-sm text-muted-foreground'>
                        Already have an account? {" "}
                        <Link
                            href="/sign-in"
                            className='font-medium text-primary hover:underline'
                        >
                            Sign in
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    )
}

export default Signup
