import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Check, X, Loader } from 'lucide-react';

interface ConnectionStatus {
  connected: boolean;
  message: string;
  details?: any;
}

interface TableCount {
  table: string;
  count: number;
  status: 'success' | 'error';
  error?: string;
}

export const DatabaseDebugger: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus | null>(null);
  const [tableCounts, setTableCounts] = useState<TableCount[]>([]);
  const [userTest, setUserTest] = useState<any>(null);

  const testConnection = async () => {
    setTesting(true);
    setConnectionStatus(null);
    setTableCounts([]);
    setUserTest(null);

    try {
      // Test 1: Check Supabase connection
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        setConnectionStatus({
          connected: false,
          message: 'Failed to get session',
          details: sessionError
        });
        return;
      }

      setConnectionStatus({
        connected: true,
        message: 'Connected to Supabase',
        details: {
          hasSession: !!session,
          userId: session?.user?.id
        }
      });

      // Test 2: Check table counts
      const tables = ['users', 'interests', 'languages', 'user_interests', 'user_languages'];
      const counts: TableCount[] = [];

      for (const table of tables) {
        try {
          const { count, error } = await supabase
            .from(table)
            .select('*', { count: 'exact', head: true });

          counts.push({
            table,
            count: count || 0,
            status: error ? 'error' : 'success',
            error: error?.message
          });
        } catch (err: any) {
          counts.push({
            table,
            count: 0,
            status: 'error',
            error: err.message
          });
        }
      }

      setTableCounts(counts);

      // Test 3: Try to fetch current user profile
      if (session?.user) {
        try {
          const { data: profile, error: profileError } = await supabase
            .from('users')
            .select(`
              *,
              user_interests(interest:interests(name)),
              user_languages(language:languages(name))
            `)
            .eq('id', session.user.id)
            .maybeSingle();

          setUserTest({
            success: !profileError,
            profile,
            error: profileError?.message
          });
        } catch (err: any) {
          setUserTest({
            success: false,
            error: err.message
          });
        }
      }
    } catch (error: any) {
      setConnectionStatus({
        connected: false,
        message: 'Connection test failed',
        details: error
      });
    } finally {
      setTesting(false);
    }
  };

  const testInterestsFetch = async () => {
    try {
      const { data, error } = await supabase
        .from('interests')
        .select('*')
        .limit(5);

      console.log('Interests test:', { data, error });
      alert(`Found ${data?.length || 0} interests. Check console for details.`);
    } catch (err) {
      console.error('Interests fetch error:', err);
    }
  };

  const testLanguagesFetch = async () => {
    try {
      const { data, error } = await supabase
        .from('languages')
        .select('*')
        .limit(5);

      console.log('Languages test:', { data, error });
      alert(`Found ${data?.length || 0} languages. Check console for details.`);
    } catch (err) {
      console.error('Languages fetch error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card variant="elevated" className="p-6">
          <h1 className="text-2xl font-bold mb-4">Database Connection Debugger</h1>
          <p className="text-muted-foreground mb-4">
            Test the Supabase database connection and verify table setup.
          </p>
          
          <Button 
            onClick={testConnection} 
            loading={testing}
            className="w-full"
          >
            {testing ? 'Testing Connection...' : 'Test Database Connection'}
          </Button>
        </Card>

        {/* Connection Status */}
        {connectionStatus && (
          <Card variant="elevated" className="p-6">
            <div className="flex items-start gap-3">
              {connectionStatus.connected ? (
                <Check className="h-6 w-6 text-green-500 flex-shrink-0" />
              ) : (
                <X className="h-6 w-6 text-red-500 flex-shrink-0" />
              )}
              <div className="flex-1">
                <h3 className={`font-semibold ${connectionStatus.connected ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                  {connectionStatus.message}
                </h3>
                {connectionStatus.details && (
                  <pre className="mt-2 text-xs bg-muted p-3 rounded overflow-auto">
                    {JSON.stringify(connectionStatus.details, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Table Counts */}
        {tableCounts.length > 0 && (
          <Card variant="elevated" className="p-6">
            <h3 className="font-semibold mb-4">Table Status</h3>
            <div className="space-y-3">
              {tableCounts.map((table) => (
                <div key={table.table} className="flex items-center justify-between p-3 bg-muted rounded">
                  <div className="flex items-center gap-3">
                    {table.status === 'success' ? (
                      <Check className="h-5 w-5 text-green-500" />
                    ) : (
                      <X className="h-5 w-5 text-red-500" />
                    )}
                    <span className="font-medium">{table.table}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold">{table.count}</span>
                    <span className="text-sm text-muted-foreground ml-2">records</span>
                    {table.error && (
                      <p className="text-xs text-red-500 mt-1">{table.error}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* User Profile Test */}
        {userTest && (
          <Card variant="elevated" className="p-6">
            <h3 className="font-semibold mb-4">User Profile Test</h3>
            <div className="flex items-start gap-3">
              {userTest.success ? (
                <Check className="h-6 w-6 text-green-500 flex-shrink-0" />
              ) : (
                <X className="h-6 w-6 text-red-500 flex-shrink-0" />
              )}
              <div className="flex-1">
                {userTest.success ? (
                  <>
                    <p className="text-green-700 dark:text-green-400 font-semibold">
                      Successfully fetched user profile
                    </p>
                    {userTest.profile && (
                      <pre className="mt-2 text-xs bg-muted p-3 rounded overflow-auto max-h-64">
                        {JSON.stringify(userTest.profile, null, 2)}
                      </pre>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-red-700 dark:text-red-400 font-semibold">
                      Failed to fetch user profile
                    </p>
                    {userTest.error && (
                      <p className="text-sm text-red-600 mt-1">{userTest.error}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Quick Tests */}
        <Card variant="elevated" className="p-6">
          <h3 className="font-semibold mb-4">Quick Tests</h3>
          <div className="grid grid-cols-2 gap-3">
            <Button 
              onClick={testInterestsFetch} 
              variant="outline"
              size="sm"
            >
              Test Interests Fetch
            </Button>
            <Button 
              onClick={testLanguagesFetch} 
              variant="outline"
              size="sm"
            >
              Test Languages Fetch
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Results will appear in the browser console
          </p>
        </Card>

        {/* Environment Info */}
        <Card variant="elevated" className="p-6">
          <h3 className="font-semibold mb-4">Environment Configuration</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Supabase URL:</span>
              <span className="font-mono text-xs">
                {import.meta.env.VITE_SUPABASE_URL ? '✓ Configured' : '✗ Missing'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Supabase Key:</span>
              <span className="font-mono text-xs">
                {import.meta.env.VITE_SUPABASE_ANON_KEY ? '✓ Configured' : '✗ Missing'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Auth Token:</span>
              <span className="font-mono text-xs">
                {localStorage.getItem('auth_token') ? '✓ Present' : '✗ Not found'}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
