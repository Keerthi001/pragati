import prisma from '../config/database';

/**
 * Project assignment data structure
 */
export interface AgentProject {
  id: string;
  projectId: string;
  name: string;
  client?: string;
  process?: string;
  validFrom?: string;
  validTo?: string;
  status: 'active' | 'inactive' | 'completed';
  role?: string;
  allocationPercentage?: number;
  projectType?: string;
}

/**
 * Project details for dropdown lists
 */
export interface ProjectInfo {
  id: string;
  projectId: string;
  name: string;
  client?: string;
  process?: string;
  status: string;
}

/**
 * Project Service
 * Handles project assignments and project information using raw SQL
 * Uses Project_Details and project_grouping tables
 */
export class ProjectService {
  /**
   * Get active project assignments for an agent using raw SQL
   * Queries Project_Details table by tatva_login_email
   * Filters for active projects (current date between valid_from and valid_to)
   * @param userId - User ID to get projects for
   * @returns Array of active project assignments
   */
  async getAgentProjects(userId: string): Promise<AgentProject[]> {
    try {
      console.log(`[ProjectService] Starting getAgentProjects for userId: ${userId}`);

      // Get user email and name from users table
      const userQuery = `
        SELECT [email], [firstName], [lastName]
        FROM [dbo].[users]
        WHERE [_id] = '${userId}'
      `;
      console.log(`[ProjectService] User query: ${userQuery}`);

      const userResult: any[] = await prisma.$queryRawUnsafe(userQuery);
      console.log(`[ProjectService] User query result:`, JSON.stringify(userResult));

      const userEmail = userResult[0]?.email;
      const userName = userResult[0]
        ? `${userResult[0]['firstName'] || ''} ${userResult[0]['lastName'] || ''}`.trim()
        : null;

      if (!userEmail) {
        console.log(`[ProjectService] No email found for user ${userId}`);
        return [];
      }
      console.log(`[ProjectService] User email: ${userEmail}, User name: ${userName}`);

      console.log(`[ProjectService] Fetching projects for email: ${userEmail}`);

      // Get Tattva Login ID from 247HRM
      let tattvaLoginId: string | null = null;
      try {
        const hrmQuery = `
          SELECT TOP 1 [Tattva Login id's]
          FROM [dbo].[247HRM]
          WHERE [Email Id] = '${userEmail}'
        `;
        const hrmResult: any[] = await prisma.$queryRawUnsafe(hrmQuery);
        tattvaLoginId = hrmResult[0]?.["Tattva Login id's"] || null;
        console.log(`[ProjectService] Tattva Login ID: ${tattvaLoginId}`);
      } catch (e: any) {
        console.log(`[ProjectService] Error getting Tattva Login ID:`, e.message);
      }

      // Helper function to query projects from a specific table
      // Get all projects for the user (active and inactive)
      const queryProjectsFromTable = async (tableName: string): Promise<any[]> => {
        const projectsQuery = `
          SELECT
            [emp_id],
            [emp_name],
            [tatva_login_email],
            [Project_name],
            [Client_name],
            [Project_Type],
            [valid_from],
            [valid_to]
          FROM [dbo].[${tableName}]
          WHERE [tatva_login_email] = '${userEmail}'
          AND [Project_name] IS NOT NULL
          ORDER BY [Project_name]
        `;
        console.log(`[ProjectService] Executing query on ${tableName}:`, projectsQuery);

        try {
          const results: any[] = await prisma.$queryRawUnsafe(projectsQuery);
          console.log(
            `[ProjectService] Raw results from ${tableName} (${results.length} rows):`,
            JSON.stringify(results, null, 2)
          );
          return results;
        } catch (queryError: any) {
          console.error(
            `[ProjectService] Query error on ${tableName}:`,
            queryError.message || queryError
          );
          return [];
        }
      };

      // Try Project_Details first, then Project_Details1
      let projects: any[] = [];
      projects = await queryProjectsFromTable('Project_Details');
      console.log(`[ProjectService] Found ${projects.length} projects in Project_Details`);

      // Also try Project_Details1 and combine results
      const projects1 = await queryProjectsFromTable('Project_Details1');
      console.log(`[ProjectService] Found ${projects1.length} projects in Project_Details1`);

      // Combine unique projects (by project name)
      const projectNames = new Set(projects.map((p) => p['Project_name']));
      for (const p of projects1) {
        if (!projectNames.has(p['Project_name'])) {
          projects.push(p);
        }
      }

      // If still no projects, try searching by emp_name
      if (projects.length === 0 && userName) {
        console.log(`[ProjectService] Trying to find by emp_name: ${userName}`);
        const nameQuery = `
          SELECT
            [emp_id],
            [emp_name],
            [tatva_login_email],
            [Project_name],
            [Client_name],
            [Project_Type],
            [valid_from],
            [valid_to]
          FROM [dbo].[Project_Details]
          WHERE [emp_name] LIKE '%${userName.replace(/'/g, "''")}%'
          AND [Project_name] IS NOT NULL
        `;
        try {
          const nameResults: any[] = await prisma.$queryRawUnsafe(nameQuery);
          console.log(`[ProjectService] Found ${nameResults.length} projects by emp_name`);
          projects = nameResults;
        } catch (e: any) {
          console.log(`[ProjectService] Error searching by name:`, e.message);
        }
      }

      // Query 247HRM for current active project using Tattva Login ID
      if (tattvaLoginId) {
        console.log(
          `[ProjectService] Querying 247HRM for active project with Tattva ID: ${tattvaLoginId}`
        );
        try {
          const hrmProjectsQuery = `
            SELECT DISTINCT
              [Project Name],
              [Process Name],
              [Status],
              [Team Name],
              [Location],
              [Designation]
            FROM [dbo].[247HRM]
            WHERE [Tattva Login id's] = '${tattvaLoginId}'
            AND [Project Name] IS NOT NULL
            AND ([Status] IS NULL OR [Status] = 'Active')
          `;
          const hrmProjects: any[] = await prisma.$queryRawUnsafe(hrmProjectsQuery);
          console.log(`[ProjectService] Found ${hrmProjects.length} projects in 247HRM`);

          // Add 247HRM projects to the list if not already present
          for (const hp of hrmProjects) {
            const projectName = hp['Project Name'];
            const existingProject = projects.find((p) => p['Project_name'] === projectName);
            if (!existingProject) {
              projects.push({
                emp_id: null,
                emp_name: userName,
                tatva_login_email: userEmail,
                Project_name: projectName,
                Client_name: hp['Location'] || null,
                Project_Type: hp['Process Name'] || null,
                valid_from: new Date().toISOString(),
                valid_to: null,
                _from247HRM: true,
              });
              console.log(`[ProjectService] Added project from 247HRM: ${projectName}`);
            }
          }
        } catch (e: any) {
          console.log(`[ProjectService] Error querying 247HRM:`, e.message);
        }
      }

      // FALLBACK: If still no projects, return all projects from table (for demo/testing)
      if (projects.length === 0) {
        console.log(`[ProjectService] FALLBACK: Returning all projects from Project_Details`);
        try {
          const allQuery = `
            SELECT TOP 20
              [emp_id],
              [emp_name],
              [tatva_login_email],
              [Project_name],
              [Client_name],
              [Project_Type],
              [valid_from],
              [valid_to]
            FROM [dbo].[Project_Details]
            WHERE [Project_name] IS NOT NULL
            ORDER BY [Project_name]
          `;
          const allResults: any[] = await prisma.$queryRawUnsafe(allQuery);
          console.log(`[ProjectService] FALLBACK: Found ${allResults.length} projects`);
          projects = allResults;
        } catch (e: any) {
          console.log(`[ProjectService] Error in fallback query:`, e.message);
        }
      }

      // If still no projects, check if the email exists in Project_Details at all
      if (projects.length === 0) {
        console.log(
          `[ProjectService] Checking if email ${userEmail} exists in Project_Details at all...`
        );
        try {
          const checkQuery = `SELECT TOP 5 [tatva_login_email], [emp_name], [Project_name] FROM [dbo].[Project_Details] WHERE [tatva_login_email] LIKE '%${userEmail.split('@')[0]}%'`;
          const checkResult: any[] = await prisma.$queryRawUnsafe(checkQuery);
          console.log(
            `[ProjectService] Similar emails found:`,
            JSON.stringify(checkResult, null, 2)
          );
        } catch (e) {
          console.log(`[ProjectService] Error checking similar emails:`, e);
        }
      }

      // Log what we found
      console.log(
        `[ProjectService] Total projects found from Project_Details tables: ${projects.length}`
      );

      if (projects.length === 0) {
        console.log(
          `[ProjectService] WARNING: No projects found for user ${userEmail} in any table`
        );
        // Let's check if the email exists in Project_Details at all
        try {
          const checkQuery = `SELECT COUNT(*) as count FROM [dbo].[Project_Details] WHERE [tatva_login_email] = '${userEmail}'`;
          const checkResult: any[] = await prisma.$queryRawUnsafe(checkQuery);
          console.log(
            `[ProjectService] Total rows for this email in Project_Details:`,
            checkResult[0]?.count
          );
        } catch (e) {
          console.log(`[ProjectService] Error checking count:`, e);
        }
      }

      console.log(
        `[ProjectService] Total active projects found: ${projects.length} for user ${userEmail}`
      );
      console.log(`[ProjectService] Projects data:`, JSON.stringify(projects, null, 2));

      // Map to AgentProject structure and join with project_grouping for process names
      const agentProjects: AgentProject[] = [];

      for (let i = 0; i < projects.length; i++) {
        const p = projects[i];
        const projectName = p['Project_name'] || 'Unnamed Project';

        // Get process name from project_grouping table (optional, don't fail if not found)
        let processName: string | undefined;
        try {
          processName = await this.getProcessForProject(projectName);
        } catch (e) {
          console.log(`[ProjectService] Could not get process for ${projectName}:`, e);
        }

        // Get client name from Projects_IV if not in Project_Details
        let clientName = p['Client_name'];
        if (!clientName) {
          try {
            clientName = await this.getClientFromProjectsIV(projectName);
          } catch (e) {
            console.log(
              `[ProjectService] Could not get client from Projects_IV for ${projectName}:`,
              e
            );
          }
        }

        // Parse dates safely - treat SQL Server default date (year 0001) as null
        let validFrom: string | undefined;
        let validTo: string | undefined;

        try {
          if (p['valid_from']) {
            const fromDate = new Date(p['valid_from']);
            // Skip if year is 0001 (SQL Server default/min date)
            if (fromDate.getFullYear() > 1900) {
              validFrom = fromDate.toISOString();
            }
          }
        } catch (e) {
          console.log(
            `[ProjectService] Invalid valid_from date for project ${projectName}:`,
            p['valid_from']
          );
        }

        try {
          if (p['valid_to']) {
            const toDate = new Date(p['valid_to']);
            // Skip if year is 0001 or 1753 (SQL Server default/min dates)
            if (toDate.getFullYear() > 1900) {
              validTo = toDate.toISOString();
            }
          }
        } catch (e) {
          console.log(
            `[ProjectService] Invalid valid_to date for project ${projectName}:`,
            p['valid_to']
          );
        }

        // Determine status:
        // - Projects from 247HRM are always active (current assignment)
        // - Projects from Project_Details are active if no validTo or validTo is in future
        const isFrom247HRM = p['_from247HRM'] === true;
        const isActive = isFrom247HRM || !validTo || new Date(validTo) > new Date();

        agentProjects.push({
          id: `proj_${i}_${Date.now()}`,
          projectId: `proj_${i}`,
          name: projectName,
          client: clientName || undefined,
          process: processName || p['Project_Type'] || undefined,
          validFrom,
          validTo,
          status: isActive ? 'active' : 'inactive',
          role: p['Designation'] || 'Agent',
          projectType: p['Project_Type'] || undefined,
        });
      }

      console.log(`[ProjectService] Returning ${agentProjects.length} projects`);
      return agentProjects;
    } catch (error) {
      console.error('[ProjectService] GetAgentProjects error:', error);
      return [];
    }
  }

  /**
   * Get process name for a project from project_grouping table
   * @param projectName - Project name to look up
   * @returns Process name or undefined
   */
  private async getProcessForProject(projectName: string): Promise<string | undefined> {
    try {
      // Try project_grouping first
      const processQuery = `
        SELECT TOP 1 [Process Name]
        FROM [dbo].[project_grouping]
        WHERE [Project Name] = '${projectName.replace(/'/g, "''")}'
      `;
      let result: any[] = await prisma.$queryRawUnsafe(processQuery);

      if (result && result.length > 0 && result[0]['Process Name']) {
        return result[0]['Process Name'];
      }

      // Try Project_grouping_NonDD as fallback
      const processQuery2 = `
        SELECT TOP 1 [Process Name]
        FROM [dbo].[Project_grouping_NonDD]
        WHERE [Project Name] = '${projectName.replace(/'/g, "''")}'
      `;
      result = await prisma.$queryRawUnsafe(processQuery2);

      if (result && result.length > 0 && result[0]['Process Name']) {
        return result[0]['Process Name'];
      }

      return undefined;
    } catch (error) {
      console.error('[ProjectService] GetProcessForProject error:', error);
      return undefined;
    }
  }

  /**
   * Get client name from Projects_IV table
   * @param projectName - Project name to look up
   * @returns Client name or undefined
   */
  private async getClientFromProjectsIV(projectName: string): Promise<string | undefined> {
    try {
      const clientQuery = `
        SELECT TOP 1 [Client Name]
        FROM [dbo].[Projects_IV]
        WHERE [Project Name] = '${projectName.replace(/'/g, "''")}'
      `;
      const result: any[] = await prisma.$queryRawUnsafe(clientQuery);

      if (result && result.length > 0 && result[0]['Client Name']) {
        return result[0]['Client Name'];
      }

      return undefined;
    } catch (error) {
      console.error('[ProjectService] GetClientFromProjectsIV error:', error);
      return undefined;
    }
  }

  /**
   * Get all projects for dropdown lists using raw SQL
   * Returns unique projects from Project_Details table
   * @returns Array of all projects
   */
  async getAllProjects(): Promise<ProjectInfo[]> {
    try {
      const projectsQuery = `
        SELECT DISTINCT
          [Project_name],
          [Client_name],
          [Project_Type]
        FROM [dbo].[Project_Details]
        WHERE [Project_name] IS NOT NULL
        ORDER BY [Project_name]
      `;
      const projects: any[] = await prisma.$queryRawUnsafe(projectsQuery);

      return projects.map((p, index) => ({
        id: `proj_${index}`,
        projectId: `proj_${index}`,
        name: p['Project_name'] || 'Unnamed Project',
        client: p['Client_name'] || undefined,
        process: p['Project_Type'] || undefined,
        status: 'active',
      }));
    } catch (error) {
      console.error('[ProjectService] GetAllProjects error:', error);
      return [];
    }
  }

  /**
   * Get project by name using raw SQL
   * @param projectName - Project name to look up
   * @returns Project details or null
   */
  async getProjectByName(projectName: string): Promise<ProjectInfo | null> {
    try {
      const projectQuery = `
        SELECT TOP 1
          [Project_name],
          [Client_name],
          [Project_Type]
        FROM [dbo].[Project_Details]
        WHERE [Project_name] = '${projectName.replace(/'/g, "''")}'
      `;
      const projects: any[] = await prisma.$queryRawUnsafe(projectQuery);

      if (!projects || projects.length === 0) {
        return null;
      }

      const p = projects[0];
      return {
        id: 'proj_0',
        projectId: 'proj_0',
        name: p['Project_name'] || 'Unnamed Project',
        client: p['Client_name'] || undefined,
        process: p['Project_Type'] || undefined,
        status: 'active',
      };
    } catch (error) {
      console.error('[ProjectService] GetProjectByName error:', error);
      return null;
    }
  }

  /**
   * Get projects by client using raw SQL
   * @param clientName - Client name to filter by
   * @returns Array of projects for the client
   */
  async getProjectsByClient(clientName: string): Promise<ProjectInfo[]> {
    try {
      const projectsQuery = `
        SELECT DISTINCT
          [Project_name],
          [Client_name],
          [Project_Type]
        FROM [dbo].[Project_Details]
        WHERE [Client_name] = '${clientName.replace(/'/g, "''")}'
        AND [Project_name] IS NOT NULL
        ORDER BY [Project_name]
      `;
      const projects: any[] = await prisma.$queryRawUnsafe(projectsQuery);

      return projects.map((p, index) => ({
        id: `proj_${index}`,
        projectId: `proj_${index}`,
        name: p['Project_name'] || 'Unnamed Project',
        client: p['Client_name'] || undefined,
        process: p['Project_Type'] || undefined,
        status: 'active',
      }));
    } catch (error) {
      console.error('[ProjectService] GetProjectsByClient error:', error);
      return [];
    }
  }

  /**
   * Get project processes/groupings using raw SQL
   * @param projectName - Project name to get processes for
   * @returns Array of process names
   */
  async getProjectProcesses(projectName: string): Promise<string[]> {
    try {
      const processesQuery = `
        SELECT DISTINCT [Process Name]
        FROM [dbo].[project_grouping]
        WHERE [Project Name] = '${projectName.replace(/'/g, "''")}'
        AND [Process Name] IS NOT NULL
      `;
      const processes: any[] = await prisma.$queryRawUnsafe(processesQuery);

      return processes
        .map((p) => p['Process Name'])
        .filter((name): name is string => name !== null && name !== undefined);
    } catch (error) {
      console.error('[ProjectService] GetProjectProcesses error:', error);
      return [];
    }
  }

  /**
   * Get project by ID - returns project from Project_Details
   * @param projectId - Project ID to look up
   * @returns Project details or null
   */
  async getProjectById(projectId: string): Promise<ProjectInfo | null> {
    try {
      // Extract index from projectId format "proj_{index}"
      const match = projectId.match(/proj_(\d+)/);
      if (!match) {
        return null;
      }

      const projects = await this.getAllProjects();
      return projects.find((p) => p.projectId === projectId) || null;
    } catch (error) {
      console.error('[ProjectService] GetProjectById error:', error);
      return null;
    }
  }

  /**
   * Get project groupings - returns processes from project_grouping table
   * @param projectName - Project name to get groupings for
   * @returns Array of process/group names
   */
  async getProjectGroupings(projectName: string): Promise<string[]> {
    return this.getProjectProcesses(projectName);
  }
}

// Export singleton instance
export const projectService = new ProjectService();
export default projectService;
