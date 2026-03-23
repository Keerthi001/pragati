import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/authenticate';
import { AuthenticatedRequest } from '../types/auth.types';
import prisma from '../config/database';
import { projectService } from '../services/project.service';

const router: Router = Router();

// Helper to clean ObjectId strings
const cleanId = (value: unknown): string => {
  if (!value) return '';
  const str = String(value).trim();
  // Remove ObjectId wrapper and return just the ID
  const match = str.match(/ObjectId\(['"]([a-f0-9]+)['"]\)/i);
  if (match) return match[1];
  return str;
};

// GET /api/v1/me/profile
router.get(
  '/profile',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as AuthenticatedRequest).user;
      console.log('[API /me/profile] User from token:', user?.userId, user?.email);

      if (!user) {
        res
          .status(401)
          .json({ success: false, error: 'Authentication required', code: 'AUTH_REQUIRED' });
        return;
      }

      // Find user by ID with parameterized query
      let userRecord: any = null;
      try {
        console.log('[API /me/profile] Querying users table for ID:', user.userId);
        const users = await prisma.$queryRaw`
        SELECT [_id], [email], [firstName], [lastName], [team]
        FROM [dbo].[users]
        WHERE [_id] = ${user.userId}
        OR CAST([_id] AS NVARCHAR(MAX)) LIKE ${'%' + user.userId + '%'}
      `;

        console.log(
          '[API /me/profile] Users query result count:',
          Array.isArray(users) ? users.length : 0
        );

        if (Array.isArray(users) && users.length > 0) {
          userRecord = users[0];
          console.log('[API /me/profile] Found user:', userRecord.email);
        } else {
          console.log('[API /me/profile] No user found in database for ID:', user.userId);
        }
      } catch (e) {
        console.error('[API /me/profile] Error fetching user:', e);
      }

      // If no user found, return JWT data as fallback
      if (!userRecord) {
        res.status(200).json({
          success: true,
          data: {
            profile: {
              id: user.userId,
              email: user.email,
              name: user.email.split('@')[0],
              role: user.role || 'agent',
              status: 'active',
            },
          },
        });
        return;
      }

      const userEmail = userRecord.email || user.email;
      console.log('[API /me/profile] Looking up HRM data for email:', userEmail);

      // Fetch HRM data
      let hrmRecord: any = null;
      try {
        const hrmData = await prisma.$queryRaw`
        SELECT TOP 1
          [Employee Code],
          [Tattva Login id's],
          [Designation],
          [Location],
          [Status],
          [Team Name],
          [Team Lead Name],
          [Reporting Manager],
          [Shift Timing]
        FROM [dbo].[247HRM]
        WHERE [Email Id] = ${userEmail}
      `;

        console.log(
          '[API /me/profile] HRM query result count:',
          Array.isArray(hrmData) ? hrmData.length : 0
        );

        if (Array.isArray(hrmData) && hrmData.length > 0) {
          hrmRecord = hrmData[0];
          console.log(
            '[API /me/profile] Found HRM record with designation:',
            hrmRecord.Designation
          );
        } else {
          console.log('[API /me/profile] No HRM record found for email:', userEmail);
        }
      } catch (e) {
        console.error('[API /me/profile] Error fetching HRM:', e);
      }

      // Get team details from teams table if we have a team ID
      let teamName = hrmRecord?.['Team Name'];
      let teamLeaderId = hrmRecord?.['Team Lead Name'] || hrmRecord?.['Reporting Manager'];
      let teamLeaderName = teamLeaderId;
      let centerName = hrmRecord?.Location;

      // If team is an ObjectId, try to look up the team name
      if (userRecord.team && !teamName) {
        try {
          const teamId = cleanId(userRecord.team);
          const teamData = await prisma.$queryRaw`
            SELECT [name], [team_leader]
            FROM [dbo].[teams]
            WHERE [_id] = ${teamId}
            OR CAST([_id] AS NVARCHAR(MAX)) LIKE ${'%' + teamId + '%'}
          `;
          if (Array.isArray(teamData) && teamData.length > 0) {
            teamName = teamData[0].name;
            if (!teamLeaderId) {
              teamLeaderId = teamData[0].team_leader;
            }
            console.log('[API /me/profile] Found team from teams table:', teamName);
          }
        } catch (e) {
          console.error('[API /me/profile] Error fetching team:', e);
        }
      }

      // If teamLeader is an ObjectId, look up the name from users table
      if (teamLeaderId && String(teamLeaderId).match(/ObjectId|^[a-f0-9]{24}$/i)) {
        try {
          const leaderId = cleanId(teamLeaderId);
          const leaderData = await prisma.$queryRaw`
            SELECT [firstName], [lastName], [email]
            FROM [dbo].[users]
            WHERE [_id] = ${leaderId}
            OR CAST([_id] AS NVARCHAR(MAX)) LIKE ${'%' + leaderId + '%'}
          `;
          if (Array.isArray(leaderData) && leaderData.length > 0) {
            const leader = leaderData[0];
            teamLeaderName =
              `${leader.firstName || ''} ${leader.lastName || ''}`.trim() || leader.email;
            console.log('[API /me/profile] Found team leader name:', teamLeaderName);
          }
        } catch (e) {
          console.error('[API /me/profile] Error fetching team leader:', e);
        }
      }

      // Try to get center name from center table
      // First try by location, then by team name
      try {
        const lookupValue = centerName || teamName;
        if (lookupValue && lookupValue !== 'Not Assigned') {
          const centerData = await prisma.$queryRaw`
            SELECT TOP 1 [team_name], [center]
            FROM [dbo].[center]
            WHERE [team_name] = ${lookupValue}
            OR [center] = ${lookupValue}
            OR [team_name] LIKE ${'%' + lookupValue + '%'}
          `;
          if (Array.isArray(centerData) && centerData.length > 0) {
            centerName = centerData[0].center || centerName;
          }
        }
      } catch (e) {
        // center table might not exist, use HRM location
        console.log('[API /me/profile] Center table lookup failed, using HRM location');
      }

      // If still no center, try to extract from team name (some teams include center info)
      if (!centerName || centerName === 'Not Assigned') {
        // Common patterns: "Center-Team" or "Center_Team" or just use Location as fallback
        centerName = hrmRecord?.Location || 'Not Assigned';
      }

      // Build profile response
      const fullName = `${userRecord.firstName || ''} ${userRecord.lastName || ''}`.trim();
      const profile = {
        id: cleanId(userRecord._id) || user.userId,
        email: userRecord.email || user.email,
        name: fullName || user.email.split('@')[0],
        firstName: userRecord.firstName || undefined,
        lastName: userRecord.lastName || undefined,
        role: (user.role || 'agent').toLowerCase(),
        status: (hrmRecord?.Status || 'Active').toLowerCase() === 'active' ? 'active' : 'inactive',
        team: teamName || 'Not Assigned',
        center: centerName || 'Not Assigned',
        designation: hrmRecord?.Designation || 'Not Assigned',
        tattvaId: hrmRecord?.["Tattva Login id's"]
          ? cleanId(hrmRecord["Tattva Login id's"])
          : undefined,
        employeeCode:
          hrmRecord?.['Employee Code'] &&
          hrmRecord['Employee Code'] !== 'Not Assigned' &&
          hrmRecord['Employee Code'].trim() !== ''
            ? cleanId(hrmRecord['Employee Code'])
            : undefined,
        teamLead: teamLeaderName || 'Not Assigned',
        shift: hrmRecord?.['Shift Timing'] || 'Day Shift',
      };

      console.log('[API /me/profile] Sending profile:', JSON.stringify(profile, null, 2));
      res.status(200).json({ success: true, data: { profile } });
    } catch (error) {
      console.error('[API /me/profile] Unexpected error:', error);
      next(error);
    }
  }
);

// GET /api/v1/me/hierarchy
router.get(
  '/hierarchy',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as AuthenticatedRequest).user;
      if (!user) {
        res.status(401).json({ success: false, error: 'Authentication required' });
        return;
      }

      const users = await prisma.$queryRaw`
      SELECT [_id], [email], [firstName], [lastName], [team]
      FROM [dbo].[users]
      WHERE [_id] = ${user.userId}
    `;

      const userRecord = Array.isArray(users) && users.length > 0 ? users[0] : null;

      if (!userRecord) {
        res.status(200).json({
          success: true,
          data: {
            hierarchy: {
              agent: {
                id: user.userId,
                name: user.email.split('@')[0],
                email: user.email,
              },
              teamMembers: [],
            },
          },
        });
        return;
      }

      const hrmData = await prisma.$queryRaw`
      SELECT TOP 1 [Designation], [Reporting Manager]
      FROM [dbo].[247HRM]
      WHERE [Email Id] = ${userRecord.email || user.email}
      ORDER BY [Date] DESC
    `;

      const hrmRecord = Array.isArray(hrmData) && hrmData.length > 0 ? hrmData[0] : null;

      // Get team members
      let teamMembers: any[] = [];
      if (userRecord.team) {
        const teamUsers = await prisma.$queryRaw`
        SELECT [_id], [email], [name]
        FROM [dbo].[users]
        WHERE [team] = ${userRecord.team}
        AND [_id] != ${user.userId}
      `;

        if (Array.isArray(teamUsers)) {
          teamMembers = teamUsers.map((u: any) => ({
            id: cleanId(u._id),
            name: u.name || u.email.split('@')[0],
            email: u.email,
          }));
        }
      }

      res.status(200).json({
        success: true,
        data: {
          hierarchy: {
            agent: {
              id: cleanId(userRecord._id),
              name:
                `${userRecord.firstName || ''} ${userRecord.lastName || ''}`.trim() ||
                user.email.split('@')[0],
              email: userRecord.email || user.email,
              designation: hrmRecord?.Designation,
            },
            reportingManager: hrmRecord?.['Reporting Manager'],
            teamMembers: teamMembers.length > 0 ? teamMembers : undefined,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/v1/me/projects
router.get('/projects', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as AuthenticatedRequest).user;
    console.log(`[API /me/projects] Request received for user:`, user?.userId, user?.email);

    if (!user) {
      console.log(`[API /me/projects] No user found in request`);
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    // Use project service to get active projects for the agent
    console.log(
      `[API /me/projects] Calling projectService.getAgentProjects for userId: ${user.userId}`
    );
    const projects = await projectService.getAgentProjects(user.userId);
    console.log(`[API /me/projects] Service returned ${projects.length} projects`);

    res.status(200).json({
      success: true,
      data: {
        projects,
        count: projects.length,
      },
    });
  } catch (error) {
    console.error('[API /me/projects] Error fetching projects:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch projects',
    });
  }
});

// GET /api/v1/me
router.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as AuthenticatedRequest).user;
    if (!user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const users = await prisma.$queryRaw`
      SELECT [_id], [email], [firstName], [lastName], [team]
      FROM [dbo].[users]
      WHERE [_id] = ${user.userId}
    `;

    const userRecord = Array.isArray(users) && users.length > 0 ? users[0] : null;

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: userRecord ? cleanId(userRecord._id) : user.userId,
          email: userRecord?.email || user.email,
          name: userRecord
            ? `${userRecord.firstName || ''} ${userRecord.lastName || ''}`.trim() ||
              user.email.split('@')[0]
            : user.email.split('@')[0],
          role: (user.role || 'agent').toLowerCase(),
        },
      },
    });
  } catch (error) {
    // Return JWT data on error
    const user = (req as AuthenticatedRequest).user;
    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user?.userId || '',
          email: user?.email || '',
          name: user?.email?.split('@')[0] || '',
          role: user?.role || 'agent',
        },
      },
    });
  }
});

export default router;
