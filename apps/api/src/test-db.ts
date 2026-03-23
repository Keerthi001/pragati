import prisma, { testConnection, disconnectDatabase } from './config/database';

async function main(): Promise<void> {
  console.log('Testing database connection...\n');

  try {
    // Test connection
    const connected = await testConnection();
    if (!connected) {
      process.exit(1);
    }

    // Test query - Try to fetch a user using raw SQL
    console.log('\nRunning test query...');
    const userQuery = `SELECT TOP 1 [_id], [email], [firstName], [lastName] FROM [dbo].[users]`;
    const users: any[] = await prisma.$queryRawUnsafe(userQuery);
    const user = users.length > 0 ? users[0] : null;

    if (user) {
      console.log('Test query successful!');
      console.log('Sample user data:', {
        id: user._id,
        email: user.email,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      });
    } else {
      console.log('No users found in the database');
    }
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await disconnectDatabase();
  }
}

main();
