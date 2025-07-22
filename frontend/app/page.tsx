"use client";

import { signIn, useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function SignInPage() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div>Loading...</div>;
  }

  if (session) {
    redirect("/new");
  }

  return (
    <div className="flex h-screen items-center justify-center">
      <Button onClick={() => signIn("github")}>Sign in with GitHub</Button>
    </div>
  );
}
