import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { authService } from "@/services/auth.service";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";

// Splash Screen
import { SplashScreen } from "@/screens/SplashScreen";

// Auth Screens
import { LoginScreen } from "@/screens/auth/LoginScreen";
import { SignupScreen } from "@/screens/auth/SignupScreen";
import { OnboardingScreen } from "@/screens/auth/OnboardingScreen";

// Main Screens
import { HomeScreen } from "@/screens/home/HomeScreen";
import { DiscoverScreen } from "@/screens/discover/DiscoverScreen";
import { DestinationDetailsScreen } from "@/screens/discover/DestinationDetailsScreen";
import { TripsScreen } from "@/screens/trips/TripsScreen";
import { CreateTripScreen } from "@/screens/trips/CreateTripScreen";
import { MatchesScreen } from "@/screens/matches/MatchesScreen";
import { CommunityScreen } from "@/screens/community/CommunityScreen";
import { ProfileScreen } from "@/screens/profile/ProfileScreen";
import { EditProfileScreen } from "@/screens/profile/EditProfileScreen";
import { LanguagesScreen } from "@/screens/profile/LanguagesScreen";
import { NotificationsScreen } from "@/screens/profile/NotificationsScreen";
import { SafetyPrivacyScreen } from "@/screens/profile/SafetyPrivacyScreen";
import { MyInterestsScreen } from "@/screens/profile/MyInterestsScreen";
import { UserProfileScreen } from "@/screens/profile/UserProfileScreen";
import { TravelMatesScreen } from "@/screens/profile/TravelMatesScreen";
import { ConversationScreen } from "@/screens/chat/ConversationScreen";

// Contexts
import { LanguageProvider } from "@/contexts/LanguageContext";

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AuthCallbackListener = ({ onAuthenticated }: { onAuthenticated: (authed: boolean) => void }) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let handle: { remove: () => Promise<void> } | null = null;

    const setup = async () => {
      handle = await CapacitorApp.addListener('appUrlOpen', async ({ url }) => {
        try {
          // Close the in-app/system browser when the callback arrives
          await Browser.close();
        } catch {
          // ignore
        }

        const result = await authService.handleOAuthCallback(url);
        onAuthenticated(result.success);
        if (result.success) {
          navigate('/home', { replace: true });
        }
      });
    };

    setup();

    return () => {
      if (handle) {
        void handle.remove();
      }
    };
  }, [navigate, onAuthenticated]);

  return null;
};

const App = () => {
  const [sessionChecked, setSessionChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check for existing session on app load
    const checkSession = async () => {
      try {
        // Check if we're coming back from OAuth redirect (implicit flow: access_token in hash, or PKCE: code in query)
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');

        if (accessToken || code) {
          const result = await authService.handleOAuthCallback(window.location.href);
          setIsAuthenticated(result.success);
        } else {
          // Regular session restore
          const result = await authService.restoreSession();
          setIsAuthenticated(result.success);
        }
      } catch (error) {
        console.error('Session check error:', error);
        setIsAuthenticated(false);
      } finally {
        setSessionChecked(true);
      }
    };

    checkSession();
  }, []);

  // Show loading while checking session
  if (!sessionChecked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthCallbackListener onAuthenticated={setIsAuthenticated} />
            <Routes>
              {/* Splash Screen - First screen */}
              <Route path="/" element={<SplashScreen />} />
              
              {/* Auth Routes */}
              <Route path="/login" element={<LoginScreen />} />
              <Route path="/signup" element={<SignupScreen />} />
              <Route path="/onboarding" element={<OnboardingScreen />} />
              
              {/* Main App Routes */}
              <Route path="/home" element={<HomeScreen />} />
              <Route path="/discover" element={<DiscoverScreen />} />
              <Route path="/destination/:id" element={<DestinationDetailsScreen />} />
              <Route path="/trips" element={<TripsScreen />} />
              <Route path="/trips/create" element={<CreateTripScreen />} />
              <Route path="/matches" element={<MatchesScreen />} />
              <Route path="/community" element={<CommunityScreen />} />
              <Route path="/profile" element={<ProfileScreen />} />
              <Route path="/profile/:userId" element={<UserProfileScreen />} />
              <Route path="/profile/edit" element={<EditProfileScreen />} />
              <Route path="/profile/interests" element={<MyInterestsScreen />} />
              <Route path="/profile/languages" element={<LanguagesScreen />} />
              <Route path="/travel-mates" element={<TravelMatesScreen />} />
              <Route path="/notifications" element={<NotificationsScreen />} />
              <Route path="/profile/safety" element={<SafetyPrivacyScreen />} />
              
              {/* Chat Routes */}
              <Route path="/conversation/:userId" element={<ConversationScreen />} />
              
              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
};

export default App;
