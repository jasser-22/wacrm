"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AlertTriangle, CheckCircle } from "lucide-react";

export default function AuthCallbackPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    const nextPath = searchParams.get("next") ?? "/dashboard";
    const urlError = searchParams.get("error");
    const urlErrorDescription = searchParams.get("error_description");

    if (urlError || urlErrorDescription) {
      setLoading(false);
      setError(
        urlErrorDescription || urlError || "Authentication callback returned an error.",
      );
      return;
    }

    async function handleSessionFromUrl() {
      setLoading(true);
      try {
        const { data, error: callbackError } = await supabase.auth.getSessionFromUrl();

        if (callbackError) {
          setError(callbackError.message || "Failed to process authentication callback.");
          return;
        }

        if (data?.session?.user) {
          setSuccess(true);
          window.location.href = nextPath;
          return;
        }

        setError("No valid session was found after authentication callback.");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unexpected error while processing authentication callback.",
        );
      } finally {
        setLoading(false);
      }
    }

    handleSessionFromUrl();
  }, [searchParams, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md border-border bg-card">
        <CardHeader className="items-center text-center">
          {success ? (
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
              <CheckCircle className="h-6 w-6 text-emerald-500" />
            </div>
          ) : (
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10">
              <AlertTriangle className="h-6 w-6 text-red-500" />
            </div>
          )}
          <CardTitle className="text-xl text-foreground">
            {loading ? "Processing authentication callback" : success ? "Authentication successful" : "Authentication callback failed"}
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {loading
              ? "Please wait while we complete your sign-in."
              : success
              ? "Redirecting you to your destination..."
              : "An error occurred during authentication. You can try signing in again."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/login">
              <Button className="w-full">Return to sign in</Button>
            </Link>
            <Link href="/forgot-password" className="text-center text-sm text-muted-foreground hover:text-foreground">
              Need another reset email?
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
