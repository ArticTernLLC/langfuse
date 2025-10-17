import { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@langfuse/shared/src/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/src/server/auth";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const session = await getServerSession(req, res, authOptions);
    
    if (!session?.user?.email) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const { orgId, email } = req.body;

    if (!orgId || !email) {
      return res.status(400).json({ message: "orgId and email are required" });
    }

    // Find pending invitations for this user
    const invitationsForUser = await prisma.membershipInvitation.findMany({
      where: {
        email: email.toLowerCase(),
      },
    });

    if (invitationsForUser.length === 0) {
      return res.status(404).json({ message: "No pending invitations found" });
    }

    // Create organization memberships
    const createOrgMembershipData = invitationsForUser.map((invitation) => ({
      userId: session.user.id,
      orgId: invitation.orgId,
      role: invitation.orgRole,
      ...(invitation.projectId && invitation.projectRole
        ? {
            ProjectMemberships: {
              create: {
                userId: session.user.id,
                projectId: invitation.projectId,
                role: invitation.projectRole,
              },
            },
          }
        : {}),
    }));

    const createOrgMembershipsPromises = createOrgMembershipData.map(
      (inviteData) => prisma.organizationMembership.create({ data: inviteData }),
    );

    await prisma.$transaction([
      ...createOrgMembershipsPromises,
      prisma.membershipInvitation.deleteMany({
        where: {
          id: {
            in: invitationsForUser.map((invitation) => invitation.id),
          },
          email: email.toLowerCase(),
        },
      }),
    ]);

    return res.status(200).json({ 
      success: true, 
      processed: invitationsForUser.length,
      message: "Invitations processed successfully" 
    });

  } catch (error) {
    console.error("Error processing invitation:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
