import { getServerSession } from "next-auth/next";
import { authOptions } from "../[...nextauth]/route";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Create JWT token that matches what the backend expects
    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) {
      return NextResponse.json({ error: "NEXTAUTH_SECRET not configured" }, { status: 500 });
    }

    console.log("🔑 Creating JWT token for user:", session.user.email);
    console.log("🔐 Secret length:", secret.length);
    
    const token = jwt.sign(
      {
        email: session.user.email,
        name: session.user.name,
      },
      secret,
      { algorithm: "HS512" }
    );
    
    console.log("✅ JWT token created successfully");

    return NextResponse.json({ token });
  } catch (error) {
    console.error("Token generation error:", error);
    return NextResponse.json({ error: "Token generation failed" }, { status: 500 });
  }
}