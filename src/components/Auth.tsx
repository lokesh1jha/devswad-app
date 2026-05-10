import React, { useEffect, useState } from 'react'
import { StyleSheet, View, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, Alert, AppState } from 'react-native'
import { supabase } from '../lib/supabase'
import { Input, Button, Text, Image } from 'react-native-elements'
import { Ionicons } from '@expo/vector-icons'
import * as Linking from 'expo-linking'
import * as WebBrowser from 'expo-web-browser'

WebBrowser.maybeCompleteAuthSession()

function getAuthParam(url: string, name: string) {
  const [, fragment = ''] = url.split('#')
  const [, query = ''] = url.split('?')
  const search = new URLSearchParams(`${query.split('#')[0]}&${fragment}`)

  return search.get(name)
}

export default function Auth() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh()
      } else {
        supabase.auth.stopAutoRefresh()
      }
    })

    return () => subscription.remove()
  }, [])

  async function signUpWithEmail(normalizedEmail: string) {
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
    })

    if (error) throw error

    if (!data.session) {
      Alert.alert('Check your email', 'We created your account. Please verify your email before signing in.')
    } else {
      Alert.alert('Success', 'Your account is ready.')
    }
  }

  async function handleEmailAuth() {
    if (!email || !password) {
      Alert.alert('Missing details', 'Please enter both email and password.')
      return
    }

    setLoading(true)
    try {
      const normalizedEmail = email.trim().toLowerCase()

      if (isSignUp) {
        await signUpWithEmail(normalizedEmail)
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        })

        if (error) {
          const message = error.message.toLowerCase()

          if (message.includes('invalid login credentials')) {
            await signUpWithEmail(normalizedEmail)
          } else {
            throw error
          }
        }
      }
    } catch (error: any) {
      Alert.alert('Error', error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleAuth() {
    setGoogleLoading(true)
    try {
      const redirectTo = Linking.createURL('auth/callback')
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      })

      if (error) throw error
      if (!data?.url) throw new Error('Google sign-in did not return an authorization URL.')

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)

      if (result.type !== 'success') return

      const code = getAuthParam(result.url, 'code')
      const accessToken = getAuthParam(result.url, 'access_token')
      const refreshToken = getAuthParam(result.url, 'refresh_token')

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
        if (exchangeError) throw exchangeError
      } else if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        if (sessionError) throw sessionError
      } else {
        throw new Error('Google sign-in completed without a session token.')
      }
    } catch (error: any) {
      Alert.alert('Google sign-in failed', error.message)
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <ImageBackground
      source={{ uri: 'https://unsplash.com/photos/a-close-up-of-a-plant-with-a-sky-background-hu8pNcL9T48' }}
      style={styles.backgroundImage}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollView}>
          <View style={styles.logoContainer}>
            <Image
              source={{ uri: 'https://placeholder.com/wp-content/uploads/2018/10/placeholder.com-logo1.png' }}
              style={styles.logo}
              placeholderStyle={{ backgroundColor: 'transparent' }}
            />
            <Text h2 style={styles.appName}>Devswad</Text>
            <Text style={styles.tagline}>Authentic Bihar Cuisine at Your Doorstep</Text>
          </View>
          <View style={styles.formContainer}>
            <Input
              placeholder="Email"
              leftIcon={<Ionicons name="mail-outline" size={24} color="#6B4423" />}
              onChangeText={setEmail}
              value={email}
              autoCapitalize="none"
              keyboardType="email-address"
              inputStyle={styles.input}
              placeholderTextColor="#6B4423"
            />
            <Input
              placeholder="Password"
              leftIcon={<Ionicons name="lock-closed-outline" size={24} color="#6B4423" />}
              onChangeText={setPassword}
              value={password}
              secureTextEntry
              autoCapitalize="none"
              inputStyle={styles.input}
              placeholderTextColor="#6B4423"
            />
            <Button
              title={isSignUp ? "Create Account" : "Sign In or Register"}
              onPress={handleEmailAuth}
              loading={loading}
              buttonStyle={styles.authButton}
              titleStyle={styles.buttonTitle}
            />
            <Button
              title="Continue with Google"
              onPress={handleGoogleAuth}
              loading={googleLoading}
              icon={<Ionicons name="logo-google" size={20} color="#6B4423" style={styles.googleIcon} />}
              buttonStyle={styles.googleButton}
              titleStyle={styles.googleButtonTitle}
            />
            <Button
              title={isSignUp ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
              onPress={() => setIsSignUp(!isSignUp)}
              type="clear"
              titleStyle={styles.switchAuthTitle}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  )
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    resizeMode: 'cover',
  },
  container: {
    flex: 1,
  },
  scrollView: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 10,
  },
  appName: {
    color: '#347474',
    fontWeight: 'bold',
    // textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  tagline: {
    color: '#347474',
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  formContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 10,
    padding: 20,
    marginHorizontal: 20,
  },
  input: {
    color: '#6B4423',
  },
  authButton: {
    backgroundColor: '#D35400',
    borderRadius: 25,
    paddingVertical: 12,
    marginTop: 20,
  },
  buttonTitle: {
    fontWeight: 'bold',
  },
  switchAuthTitle: {
    color: '#6B4423',
    fontSize: 14,
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#6B4423',
    borderRadius: 25,
    borderWidth: 1,
    marginTop: 12,
    paddingVertical: 12,
  },
  googleButtonTitle: {
    color: '#6B4423',
    fontWeight: 'bold',
  },
  googleIcon: {
    marginRight: 8,
  },
})
