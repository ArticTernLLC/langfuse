import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import Head from "next/head";
import { LangfuseIcon } from "@/src/components/LangfuseLogo";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { api } from "@/src/utils/api";
import { Loader2, CheckCircle, XCircle } from "lucide-react";

export default function AcceptInvitation() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    processedCount?: number;
  } | null>(null);

  const orgId = router.query.orgId as string;
  const email = router.query.email as string;

  const processInvitations =
    api.members.processInvitationForOrganization.useMutation({
      onSuccess: (data) => {
        setResult({
          success: true,
          message: `Successfully joined the organization!`,
          processedCount: data.processed,
        });
        setIsProcessing(false);

        // Redirect to the organization after a short delay
        setTimeout(() => {
          router.push(`/organization/${orgId}`);
        }, 2000);
      },
      onError: (error) => {
        setResult({
          success: false,
          message: error.message || "Failed to process invitation",
        });
        setIsProcessing(false);
      },
    });

  useEffect(() => {
    // Only process if we have the required parameters and user is authenticated
    if (orgId && email && session?.user && !isProcessing && !result) {
      setIsProcessing(true);
      processInvitations.mutate({ orgId });
    }
  }, [orgId, email, session?.user, isProcessing, result, processInvitations]);

  // Show loading while session is loading
  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Show sign-in prompt if not authenticated
  if (status === "unauthenticated") {
    return (
      <>
        <Head>
          <title>Accept Invitation | Langfuse</title>
        </Head>
        <div className="flex min-h-screen items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <div className="flex justify-center">
                <LangfuseIcon />
              </div>
              <CardTitle className="text-center">Sign In Required</CardTitle>
              <CardDescription className="text-center">
                You need to sign in to accept this invitation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() =>
                  router.push(
                    `/auth/sign-in?callbackUrl=${encodeURIComponent(router.asPath)}`,
                  )
                }
                className="w-full"
              >
                Sign In
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Accept Invitation | Langfuse</title>
      </Head>
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex justify-center">
              <LangfuseIcon />
            </div>
            <CardTitle className="text-center">Accepting Invitation</CardTitle>
            <CardDescription className="text-center">
              Processing your organization invitation...
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isProcessing && (
              <div className="flex items-center justify-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processing invitation...</span>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="flex items-center justify-center space-x-2">
                  {result.success ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <span
                    className={
                      result.success ? "text-green-700" : "text-red-700"
                    }
                  >
                    {result.message}
                  </span>
                </div>

                {result.success &&
                  result.processedCount &&
                  result.processedCount > 0 && (
                    <p className="text-center text-sm text-muted-foreground">
                      You have been added to {result.processedCount}{" "}
                      organization(s).
                    </p>
                  )}

                {result.success && (
                  <p className="text-center text-sm text-muted-foreground">
                    Redirecting you to the organization...
                  </p>
                )}

                {!result.success && (
                  <Button
                    onClick={() => router.push("/")}
                    variant="outline"
                    className="w-full"
                  >
                    Go to Dashboard
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
