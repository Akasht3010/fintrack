import { View, Text, TouchableOpacity, TextInput, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { StatusBar } from "expo-status-bar"
import { Ionicons } from "@expo/vector-icons"
import { router, useLocalSearchParams } from "expo-router"
import { storage as SecureStore } from "@/utils/storage"
import { authApi } from "@/api/endpoints/auth"
import { extractErrorMessage } from "@/api/client"
import { showAlert } from "@/utils/alert"
import { useState, useEffect } from "react"
import { classifyIdentifier } from "@/utils/identifier"
import { useGoogleAuth } from "@/hooks/useGoogleAuth"
import { useIsDesktop } from "@/hooks/useIsDesktop"
import { BrandMark } from "@/components/shared/BrandMark"

export default function LoginScreen() {
  const params = useLocalSearchParams<{ identifier?: string }>()
  const [identifierInput, setIdentifierInput] = useState(params.identifier ?? "")
  const [password, setPassword] = useState("")
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { signIn: signInWithGoogle, isLoading: isGoogleLoading } = useGoogleAuth()
  const isDesktop = useIsDesktop()

  const clearOldTokens = async () => {
    try {
      await SecureStore.deleteItemAsync("access_token")
      await SecureStore.deleteItemAsync("user")
    } catch {
      console.log("Failed to clear old tokens")
    }
  }

  useEffect(() => {
    clearOldTokens()
  }, [])

  const { kind, value, isValid } = classifyIdentifier(identifierInput)

  const handleGoogleSignIn = async () => {
    const result = await signInWithGoogle()
    if (result.success) {
      router.replace("/(tabs)")
    } else if (result.error) {
      showAlert("Google sign-in failed", result.error)
    }
  }

  const handleLogin = async () => {
    if (!identifierInput.trim()) {
      showAlert("Error", "Please enter a phone number or email")
      return
    }

    if (!isValid) {
      showAlert(
        "Invalid input",
        kind === "email"
          ? "Please enter a valid email address"
          : "Please enter a valid 10-digit phone number"
      )
      return
    }

    if (!password) {
      showAlert("Error", "Please enter your password")
      return
    }

    setIsLoading(true)

    try {
      const response = await authApi.login({ identifier: value, password })

      router.push({
        pathname: "/(auth)/verify-otp",
        params: { pendingToken: response.pending_token, emailHint: response.email_hint }
      })
    } catch (error: any) {
      // The backend deliberately returns the same 401 + message whether the
      // identifier is unknown or the password is wrong (avoids leaking
      // whether a phone/email owns an account) — so there's no "offer to
      // sign up" branch here anymore; just show the generic failure.
      showAlert("Sign in failed", extractErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-white dark:bg-neutral-950">
      <StatusBar style="auto" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-1 items-center justify-center px-6">
            {isDesktop ? (
              <>
              {/* The desktop brand panel already carries the logo and tagline. */}
              <Text className="text-2xl font-bold text-neutral-900 dark:text-white text-center mb-2">
                Welcome back
              </Text>
              <Text className="text-sm text-muted text-center mb-7">Sign in to continue to your account</Text>
              </>
            ) : (
              <>
                <View className="mb-8">
                  <BrandMark size={80} />
                </View>
                <Text className="text-4xl font-bold text-neutral-900 dark:text-white text-center mb-3 tracking-tight">
                  Fintrack
                </Text>
                <Text className="text-base text-muted dark:text-neutral-400 text-center leading-6 mb-12">
                  All your expenses across every app,{"\n"}in one clear view.
                </Text>
              </>
            )}

            <View className="w-full gap-4">
              <View>
                <TextInput
                  placeholder="Phone number or email"
                  value={identifierInput}
                  onChangeText={setIdentifierInput}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                  className="w-full bg-white dark:bg-neutral-900 border border-border dark:border-neutral-700 rounded-2xl px-4 py-4 text-base text-neutral-900 dark:text-white"
                  placeholderTextColor="#9ca3af"
                />
                {identifierInput.trim().length > 0 && !isValid && (
                  <Text className="text-xs text-red-500 mt-2">
                    {kind === "email"
                      ? "Please enter a valid email address"
                      : "Please enter a valid 10-digit phone number"}
                  </Text>
                )}
              </View>

              <View className="relative">
                <TextInput
                  placeholder="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!isPasswordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                  className="w-full bg-white dark:bg-neutral-900 border border-border dark:border-neutral-700 rounded-2xl px-4 py-4 pr-12 text-base text-neutral-900 dark:text-white"
                  placeholderTextColor="#9ca3af"
                />
                <TouchableOpacity
                  onPress={() => setIsPasswordVisible(v => !v)}
                  className="absolute right-4 top-0 bottom-0 items-center justify-center"
                >
                  <Ionicons name={isPasswordVisible ? "eye-off" : "eye"} size={20} color="#9ca3af" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => router.push({ pathname: "/(auth)/forgot-password", params: { identifier: identifierInput } })}
                disabled={isLoading}
                className="items-end"
              >
                <Text className="text-sm text-primary-600 dark:text-primary-400 font-semibold">
                  Forgot password?
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleLogin}
                disabled={isLoading || !isValid || !password}
                className={`w-full flex-row items-center justify-center ${isLoading || !isValid || !password ? 'bg-neutral-200 dark:bg-neutral-800' : 'bg-primary-600'} rounded-2xl py-4`}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className={`text-base font-semibold ${isLoading || !isValid || !password ? 'text-neutral-400' : 'text-white'}`}>
                    Log In
                  </Text>
                )}
              </TouchableOpacity>

              <View className="flex-row items-center gap-3 my-1">
                <View className="flex-1 h-px bg-border dark:bg-neutral-800" />
                <Text className="text-xs text-muted dark:text-neutral-400">or</Text>
                <View className="flex-1 h-px bg-border dark:bg-neutral-800" />
              </View>

              <TouchableOpacity
                onPress={handleGoogleSignIn}
                disabled={isLoading || isGoogleLoading}
                className="w-full flex-row items-center justify-center bg-white dark:bg-neutral-900 border border-border dark:border-neutral-700 rounded-2xl py-4"
              >
                {isGoogleLoading ? (
                  <ActivityIndicator color="#111827" />
                ) : (
                  <Text className="text-base font-semibold text-neutral-900 dark:text-white">
                    Continue with Google
                  </Text>
                )}
              </TouchableOpacity>

              <Text className="text-sm text-center text-amber-700 dark:text-amber-400">
                Google sign-in is currently not working. We&apos;re working on a fix.
              </Text>

              <TouchableOpacity
                onPress={() => router.push({ pathname: "/(auth)/signup", params: { identifier: identifierInput } })}
                disabled={isLoading}
                className="w-full items-center py-2"
              >
                <Text className="text-sm text-muted dark:text-neutral-400">
                  Don&apos;t have an account?{" "}
                  <Text className="text-primary-600 dark:text-primary-400 font-semibold">Sign Up</Text>
                </Text>
              </TouchableOpacity>

              <Text className="text-xs text-muted dark:text-neutral-400 text-center mt-4 leading-5">
                By continuing, you agree to our{" "}
                <Text className="text-primary-600 dark:text-primary-400">Terms of Service</Text>
                {" "}and{" "}
                <Text className="text-primary-600 dark:text-primary-400">Privacy Policy</Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
