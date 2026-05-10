import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { Alert, LogBox } from 'react-native';
import { useState, useEffect } from 'react'
// import Account from './components/Account'
// import { View } from 'react-native'
import { Session } from '@supabase/supabase-js'
import { supabase } from './src/lib/supabase';
import Auth from './src/components/Auth';


// Add this near the top of your main app file
LogBox.ignoreLogs([
  'Warning: TextElement: Support for defaultProps will be removed from function components in a future major release. Use JavaScript default parameters instead.',
]);

export default function App() {

  const [session, setSession] = useState<Session | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      Alert.alert('Sign out failed', error.message)
      return
    }

    setSession(null)
  }

  return (
    <SafeAreaProvider>
      {session && session.user ?
        //  <Account key={session.user.id} session={session} /> 
        <NavigationContainer>
          <AppNavigator onSignOut={handleSignOut} />
        </NavigationContainer>

        : <Auth />}
    </SafeAreaProvider>
  );
}
