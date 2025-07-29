// Helper function to get JWT token for backend API calls
export async function getJWTToken(): Promise<string | null> {
  try {
    const response = await fetch('/api/auth/token');
    if (!response.ok) {
      throw new Error('Failed to get token');
    }
    const { token } = await response.json();
    return token;
  } catch (error) {
    console.error('Error getting JWT token:', error);
    return null;
  }
}