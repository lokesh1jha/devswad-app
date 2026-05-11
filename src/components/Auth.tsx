import React, { useState } from 'react'
import { StyleSheet, View, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, Alert, AppState } from 'react-native'
import { supabase } from '../lib/supabase'
import { Input, Button, Text, Image } from 'react-native-elements'
import { Ionicons } from '@expo/vector-icons'
import * as Linking from 'expo-linking'
import * as QueryParams from 'expo-auth-session/build/QueryParams'
import * as WebBrowser from 'expo-web-browser'

WebBrowser.maybeCompleteAuthSession()

AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh()
  } else {
    supabase.auth.stopAutoRefresh()
  }
})

export default function Auth() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const redirectTo = Linking.createURL('auth/callback')

  function getErrorMessage(error: unknown) {
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
  }

  function shouldTryRegistration(error: unknown) {
    const message = getErrorMessage(error).toLowerCase()
    return message.includes('invalid login') || message.includes('invalid credentials')
  }

  async function registerNewUser(emailAddress: string, userPassword: string) {
    const { data, error } = await supabase.auth.signUp({
      email: emailAddress,
      password: userPassword,
    })

    if (error) throw error

    if (!data.session) {
      Alert.alert('Check your email', 'We created your account. Please verify your email to finish signing in.')
    }
  }

  async function handleEmailAuth() {
    const emailAddress = email.trim()
    const userPassword = password

    if (!emailAddress || !userPassword) {
      Alert.alert('Error', 'Please fill in all fields ')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailAddress,
        password: userPassword,
      })

      if (error) {
        if (shouldTryRegistration(error)) {
          await registerNewUser(emailAddress, userPassword)
        } else {
          throw error
        }
      }
    } catch (error: unknown) {
      Alert.alert('Error', getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  async function createSessionFromOAuthUrl(url: string) {
    const { params, errorCode } = QueryParams.getQueryParams(url)

    if (errorCode) throw new Error(errorCode)

    const accessToken = params.access_token
    const refreshToken = params.refresh_token

    if (!accessToken || !refreshToken) {
      throw new Error('Google sign-in did not return a valid session.')
    }

    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })

    if (error) throw error
  }

  async function handleGoogleSignIn() {
    setGoogleLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      })

      if (error) throw error
      if (!data.url) throw new Error('Google sign-in could not be started.')

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)

      if (result.type === 'success') {
        await createSessionFromOAuthUrl(result.url)
      } else if (result.type === 'cancel') {
        Alert.alert('Cancelled', 'Google sign-in was cancelled.')
      }
    } catch (error: unknown) {
      Alert.alert('Error', getErrorMessage(error))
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
              title="Continue with Email"
              onPress={handleEmailAuth}
              loading={loading}
              disabled={googleLoading}
              buttonStyle={styles.authButton}
              titleStyle={styles.buttonTitle}
            />
            <Button
              title="Continue with Google"
              icon={<Ionicons name="logo-google" size={20} color="#6B4423" style={styles.googleIcon} />}
              onPress={handleGoogleSignIn}
              loading={googleLoading}
              disabled={loading}
              type="outline"
              buttonStyle={styles.googleButton}
              titleStyle={styles.googleButtonTitle}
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
  googleButton: {
    borderColor: '#6B4423',
    borderRadius: 25,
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
