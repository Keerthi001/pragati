import prisma from '../config/database';
import { NotFoundError } from '../utils/AppError';

/**
 * Complete agent profile data structure
 */
export interface AgentProfile {
  id: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  tattvaId?: string;
  designation?: string;
  team?: string;
  center?: string;
  employeeCode?: string;
  teamLead?: string;
  shift?: string;
  status: 'active' | 'inactive';
}

/**
 * Agent hierarchy/reporting structure
 */
export interface AgentHierarchy {
  agent: {
    id: string;
    name: string;
    email: string;
    designation?: string;
  };
  teamMembers?: Array<{
    id: string;
    name: string;
    email: string;
  }>;
}

/**
 * Agent Service
 * Handles profile fetching and hierarchy management using raw SQL
 */
export class AgentService {
  /**
   * Get complete agent profile by user ID
   * @param userId - User ID from JWT token
   * @returns Complete agent profile
   * @throws NotFoundError if user not found
   */
  async getProfile(userId: string): Promise<AgentProfile> {
    console.log(`[AgentService] getProfile called for userId: ${userId}`);

    // Fetch user from users table using raw SQL
    const userQuery = `SELECT [_id], [email], [firstName], [lastName], [team] FROM [dbo].[users] WHERE [_id] = '${userId}'`;
    console.log(`[AgentService] Executing user query: ${userQuery}`);
    const userRecords: any[] = await prisma.$queryRawUnsafe(userQuery);

    console.log(`[AgentService] User records found: ${userRecords?.length || 0}`);

    if (!userRecords || userRecords.length === 0) {
      console.log(`[AgentService] User not found for userId: ${userId}`);
      throw new NotFoundError('User');
    }

    const userRecord = userRecords[0];
    console.log(`[AgentService] User record:`, {
      id: userRecord._id,
      email: userRecord.email,
      firstName: userRecord.firstName,
      lastName: userRecord.lastName,
    });

    // Fetch latest HRM record for additional details including Team Lead Name and Shift
    const hrmQuery = `SELECT [Employee Code], [Tattva Login id's], [Designation], [Location], [Status], [Team Name], [Team Lead Name], [Reporting Manager], [Shift Timing] FROM [dbo].[247HRM] WHERE [Email Id] = '${userRecord.email}' ORDER BY [Employee Code] DESC`;
    console.log(`[AgentService] Executing HRM query for email: ${userRecord.email}`);
    const hrmRecords: any[] = await prisma.$queryRawUnsafe(hrmQuery);
    console.log(`[AgentService] HRM records found: ${hrmRecords?.length || 0}`);
    const hrmRecord = hrmRecords.length > 0 ? hrmRecords[0] : null;

    if (hrmRecord) {
      console.log(`[AgentService] HRM record found:`, {
        employeeCode: hrmRecord['Employee Code'],
        tattvaId: hrmRecord["Tattva Login id's"],
        designation: hrmRecord.Designation,
        location: hrmRecord.Location,
        status: hrmRecord.Status,
        teamName: hrmRecord['Team Name'],
        teamLead: hrmRecord['Team Lead Name'],
        shift: hrmRecord['Shift Timing'],
      });
    } else {
      console.log(`[AgentService] No HRM record found for email: ${userRecord.email}`);
    }

    // Build complete name
    const fullName = `${userRecord.firstName || ''} ${userRecord.lastName || ''}`.trim();

    // Get clean IDs without ObjectId wrapper
    const cleanUserId =
      userRecord._id?.toString().replace(/ObjectId\(['"](.+)['"]\)/, '$1') || userRecord._id;
    const employeeCode =
      hrmRecord?.['Employee Code']?.toString().replace(/ObjectId\(['"](.+)['"]\)/, '$1') ||
      hrmRecord?.['Employee Code'];
    const cleanTattvaId =
      hrmRecord?.["Tattva Login id's"]?.toString().replace(/ObjectId\(['"](.+)['"]\)/, '$1') ||
      hrmRecord?.["Tattva Login id's"];
    const cleanTeam =
      hrmRecord?.['Team Name']?.toString().replace(/ObjectId\(['"](.+)['"]\)/, '$1') ||
      userRecord.team?.toString().replace(/ObjectId\(['"](.+)['"]\)/, '$1');
    const cleanCenter =
      hrmRecord?.Location?.toString().replace(/ObjectId\(['"](.+)['"]\)/, '$1') || undefined;

    // Construct profile object with proper ID formatting
    const profile: AgentProfile = {
      id: cleanUserId,
      email: userRecord.email || '',
      name: fullName || 'Unknown',
      firstName: userRecord.firstName || undefined,
      lastName: userRecord.lastName || undefined,
      tattvaId: cleanTattvaId || undefined,
      designation: hrmRecord?.Designation || undefined,
      team: cleanTeam || undefined,
      center: cleanCenter || undefined,
      employeeCode: employeeCode || cleanUserId,
      teamLead: hrmRecord?.['Team Lead Name'] || hrmRecord?.['Reporting Manager'] || undefined,
      shift: hrmRecord?.['Shift Timing'] || 'Day Shift',
      status: hrmRecord?.Status === 'Active' ? 'active' : 'inactive',
    };

    console.log(`[AgentService] Profile constructed:`, JSON.stringify(profile, null, 2));

    return profile;
  }

  /**
   * Get agent hierarchy and reporting structure
   * @param userId - User ID to get hierarchy for
   * @returns Hierarchy information including manager and team members
   */
  async getHierarchy(userId: string): Promise<AgentHierarchy> {
    // Get current user
    const userQuery = `SELECT [_id], [email], [firstName], [lastName], [team] FROM [dbo].[users] WHERE [_id] = '${userId}'`;
    const userRecords: any[] = await prisma.$queryRawUnsafe(userQuery);

    if (!userRecords || userRecords.length === 0) {
      throw new NotFoundError('User');
    }

    const userRecord = userRecords[0];
    const fullName = `${userRecord.firstName || ''} ${userRecord.lastName || ''}`.trim();

    // Get HRM data
    const hrmQuery = `SELECT [Designation], [Reporting Manager] FROM [dbo].[247HRM] WHERE [Email Id] = '${userRecord.email}'`;
    const hrmRecords: any[] = await prisma.$queryRawUnsafe(hrmQuery);
    const hrmRecord = hrmRecords.length > 0 ? hrmRecords[0] : null;

    // Build agent info
    const agent = {
      id: userRecord._id,
      name: fullName || 'Unknown',
      email: userRecord.email || '',
      designation: hrmRecord?.Designation || undefined,
    };

    // Get team members (users with same team)
    let teamMembers: Array<{ id: string; name: string; email: string }> = [];
    if (userRecord.team) {
      const teamQuery = `SELECT [_id], [email], [firstName], [lastName] FROM [dbo].[users] WHERE [team] = '${userRecord.team}' AND [_id] != '${userId}'`;
      const teamUsers: any[] = await prisma.$queryRawUnsafe(teamQuery);

      teamMembers = teamUsers.map((u) => ({
        id: u._id,
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown',
        email: u.email || '',
      }));
    }

    return {
      agent,
      teamMembers: teamMembers.length > 0 ? teamMembers : undefined,
    };
  }

  /**
   * Get agent by email
   * @param email - User email address
   * @returns Agent profile or null
   */
  async getByEmail(email: string): Promise<AgentProfile | null> {
    try {
      const userQuery = `SELECT [_id], [email], [firstName], [lastName], [team] FROM [dbo].[users] WHERE [email] = '${email}'`;
      const userRecords: any[] = await prisma.$queryRawUnsafe(userQuery);

      if (!userRecords || userRecords.length === 0) {
        return null;
      }

      return this.getProfile(userRecords[0]._id);
    } catch (error) {
      console.error('GetByEmail error:', error);
      return null;
    }
  }

  /**
   * Check if agent exists
   * @param userId - User ID to check
   * @returns Boolean indicating if user exists
   */
  async exists(userId: string): Promise<boolean> {
    try {
      const query = `SELECT COUNT(*) as count FROM [dbo].[users] WHERE [_id] = '${userId}'`;
      const result: any[] = await prisma.$queryRawUnsafe(query);
      return result[0]?.count > 0;
    } catch (error) {
      console.error('Exists error:', error);
      return false;
    }
  }

  /**
   * Get all agents (for admin/manager use)
   * @param options - Query options (limit, offset, team)
   * @returns Array of agent profiles
   */
  async getAllAgents(
    options: {
      limit?: number;
      offset?: number;
      team?: string;
    } = {}
  ): Promise<AgentProfile[]> {
    const { limit = 50, offset = 0, team } = options;

    let whereClause = '';
    if (team) {
      whereClause = `WHERE [team] = '${team}'`;
    }

    const query = `SELECT [_id] FROM [dbo].[users] ${whereClause} ORDER BY [firstName] OFFSET ${offset} ROWS FETCH NEXT ${limit} ROWS ONLY`;
    const users: any[] = await prisma.$queryRawUnsafe(query);

    // Fetch profiles for each user
    const profiles = await Promise.all(
      users.map((user) => this.getProfile(user._id).catch(() => null))
    );

    // Filter out nulls
    return profiles.filter((p): p is AgentProfile => p !== null);
  }
}

// Export singleton instance
export const agentService = new AgentService();
export default agentService;
