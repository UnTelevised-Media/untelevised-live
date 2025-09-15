"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/stores/user-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EnhancedAvatar } from "@/components/ui/enhanced-avatar";
import {
  User as UserIcon,
  Shield,
  Eye,
  EyeOff,
  Save,
  ArrowLeft,
  Crown,
  Settings,
  Upload,
  Camera,
  Check,
  X,
} from "lucide-react";
import { User } from "@/types";
import Link from "next/link";

const AccountSettingsPage = () => {
  const { state, updateUser } = useUser();
  const user = state.currentUser;
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("profile");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Profile form data
  const [profileData, setProfileData] = useState({
    displayName: "",
    email: "",
  });

  // Username change data
  const [usernameData, setUsernameData] = useState({
    newUsername: "",
    isChecking: false,
    isAvailable: null as boolean | null,
    reason: "" as string,
    checkTimeout: null as NodeJS.Timeout | null,
  });

  // Password change data
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  // Avatar upload data
  const [avatarData, setAvatarData] = useState({
    file: null as File | null,
    preview: null as string | null,
    isUploading: false,
  });

  // Validation errors
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Handle authentication state and redirect if needed
  useEffect(() => {
    // Don't redirect while still loading user data
    if (state.isLoading) {
      return undefined;
    }

    // Check if we have a token in localStorage before redirecting
    const hasToken =
      typeof window !== "undefined" && localStorage.getItem("authToken");

    // Only redirect if we're sure there's no authentication
    if (!state.isAuthenticated && !user && !hasToken) {
      // Add a small delay to prevent rapid redirects and allow for auth state to settle
      const timer = setTimeout(() => {
        router.push("/login");
      }, 500);
      return () => clearTimeout(timer);
    }

    // Initialize form data once user is loaded
    if (user) {
      setProfileData({
        displayName: user.displayName ?? "",
        email: user.email ?? "",
      });
    }

    return undefined;
  }, [state.isAuthenticated, state.isLoading, user, router]);

  // Clear message after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [message]);

  const handleInputChange = (
    field: string,
    value: string,
    section: string = "profile"
  ) => {
    if (section === "profile") {
      setProfileData((prev) => ({ ...prev, [field]: value }));
    } else if (section === "username") {
      setUsernameData((prev) => ({ ...prev, [field]: value }));

      // Check username availability with debouncing
      if (field === "newUsername" && value.trim().length >= 3) {
        // Clear existing timeout
        if (usernameData.checkTimeout) {
          clearTimeout(usernameData.checkTimeout);
        }

        // Set new timeout
        const timeout = setTimeout(() => {
          checkUsernameAvailability(value.trim());
        }, 500);

        setUsernameData((prev) => ({
          ...prev,
          checkTimeout: timeout,
          isAvailable: null,
          reason: "",
        }));
      } else if (field === "newUsername") {
        setUsernameData((prev) => ({ ...prev, isAvailable: null, reason: "" }));
      }
    } else if (section === "password") {
      setPasswordData((prev) => ({ ...prev, [field]: value }));
    }

    // Clear validation error for this field
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validateForm = (section: string): boolean => {
    const errors: Record<string, string> = {};

    if (section === "profile") {
      if (!profileData.displayName.trim()) {
        errors.displayName = "Display name is required";
      }
      if (
        profileData.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email)
      ) {
        errors.email = "Please enter a valid email address";
      }
    } else if (section === "username") {
      if (!usernameData.newUsername.trim()) {
        errors.newUsername = "Username is required";
      } else if (usernameData.newUsername.length < 3) {
        errors.newUsername = "Username must be at least 3 characters";
      } else if (!/^[a-zA-Z0-9_]+$/.test(usernameData.newUsername)) {
        errors.newUsername =
          "Username can only contain letters, numbers, and underscores";
      }
    } else if (section === "password") {
      if (!passwordData.currentPassword) {
        errors.currentPassword = "Current password is required";
      }
      if (!passwordData.newPassword) {
        errors.newPassword = "New password is required";
      } else if (passwordData.newPassword.length < 8) {
        errors.newPassword = "Password must be at least 8 characters";
      }
      if (passwordData.newPassword !== passwordData.confirmPassword) {
        errors.confirmPassword = "Passwords do not match";
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin":
        return "destructive";
      case "moderator":
        return "default";
      case "streamer":
        return "secondary";
      default:
        return "outline";
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return <Crown className="w-3 h-3 mr-1" />;
      case "moderator":
        return <Shield className="w-3 h-3 mr-1" />;
      default:
        return <UserIcon className="w-3 h-3 mr-1" />;
    }
  };

  // Check username availability
  const checkUsernameAvailability = async (username: string) => {
    if (!username || username.length < 3) {
      return;
    }

    setUsernameData((prev) => ({ ...prev, isChecking: true }));

    try {
      const response = await fetch(
        `/api/auth/username?username=${encodeURIComponent(username)}`
      );
      const data = (await response.json()) as {
        success: boolean;
        data?: { available: boolean; username?: string; reason?: string };
        error?: string;
      };

      if (response.ok && data.success && data.data) {
        setUsernameData((prev) => ({
          ...prev,
          isChecking: false,
          isAvailable: data.data!.available,
          reason: data.data!.reason ?? "",
        }));
      } else {
        setUsernameData((prev) => ({
          ...prev,
          isChecking: false,
          isAvailable: false,
          reason: data.error ?? "Failed to check username availability",
        }));
      }
    } catch (error) {
      console.error("Error checking username availability:", error);
      setUsernameData((prev) => ({
        ...prev,
        isChecking: false,
        isAvailable: false,
      }));
    }
  };

  // Handle username change
  const handleUsernameChange = async () => {
    if (!usernameData.newUsername || usernameData.isAvailable !== true) {
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/username", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({
          newUsername: usernameData.newUsername,
        }),
      });

      const data = (await response.json()) as {
        success: boolean;
        data?: { user: User };
        error?: string;
      };

      if (response.ok && data.success) {
        // Update user in context
        if (updateUser && data.data?.user) {
          updateUser(data.data.user);
        }

        setMessage({ type: "success", text: "Username updated successfully!" });
        setUsernameData({
          newUsername: "",
          isChecking: false,
          isAvailable: null,
          reason: "",
          checkTimeout: null,
        });
      } else {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to update username",
        });
      }
    } catch (error) {
      console.error("Error updating username:", error);
      setMessage({ type: "error", text: "Failed to update username" });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle password change
  const handlePasswordChange = async () => {
    if (!validateForm("password")) {
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/password", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      const data = (await response.json()) as {
        success: boolean;
        error?: string;
      };

      if (response.ok && data.success) {
        setMessage({ type: "success", text: "Password updated successfully!" });
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to update password",
        });
      }
    } catch (error) {
      console.error("Error updating password:", error);
      setMessage({ type: "error", text: "Failed to update password" });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle avatar upload
  const handleAvatarUpload = async () => {
    if (!avatarData.file) {
      return;
    }

    setAvatarData((prev) => ({ ...prev, isUploading: true }));
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("avatar", avatarData.file);

      const response = await fetch("/api/auth/avatar", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: formData,
      });

      const data = (await response.json()) as {
        success: boolean;
        data?: { user: User };
        error?: string;
      };

      if (response.ok && data.success) {
        // Update user in context
        if (updateUser && data.data?.user) {
          updateUser(data.data.user);
        }

        setMessage({ type: "success", text: "Avatar uploaded successfully!" });
        setAvatarData({
          file: null,
          preview: null,
          isUploading: false,
        });
      } else {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to upload avatar",
        });
      }
    } catch (error) {
      console.error("Error uploading avatar:", error);
      setMessage({ type: "error", text: "Failed to upload avatar" });
    } finally {
      setAvatarData((prev) => ({ ...prev, isUploading: false }));
    }
  };

  // Handle avatar removal
  const handleAvatarRemove = async () => {
    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/avatar", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });

      const data = (await response.json()) as {
        success: boolean;
        data?: { user: User };
        error?: string;
      };

      if (response.ok && data.success) {
        // Update user in context
        if (updateUser && data.data?.user) {
          updateUser(data.data.user);
        }

        setMessage({ type: "success", text: "Avatar removed successfully!" });
      } else {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to remove avatar",
        });
      }
    } catch (error) {
      console.error("Error removing avatar:", error);
      setMessage({ type: "error", text: "Failed to remove avatar" });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle profile update
  const handleProfileUpdate = async () => {
    if (!validateForm("profile")) {
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({
          displayName: profileData.displayName,
          email: profileData.email,
        }),
      });

      const data = (await response.json()) as {
        success: boolean;
        data?: { user: User };
        error?: string;
      };

      if (response.ok && data.success) {
        // Update user in context
        if (updateUser && data.data?.user) {
          updateUser(data.data.user);
        }

        setMessage({ type: "success", text: "Profile updated successfully!" });
      } else {
        setMessage({
          type: "error",
          text: data.error ?? "Failed to update profile",
        });
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      setMessage({ type: "error", text: "Failed to update profile" });
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading state while authentication is being checked
  if (state.isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  // Show loading state if not authenticated (will redirect)
  if (!state.isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Checking authentication...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="container mx-auto max-w-4xl">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          <h1 className="text-3xl font-bold text-white">Account Settings</h1>
          <p className="text-gray-400">
            Manage your account information and preferences
          </p>
        </div>

        {message && (
          <Alert
            className={`mb-6 ${message.type === "error" ? "border-red-500" : "border-green-500"}`}
          >
            <AlertDescription
              className={
                message.type === "error" ? "text-red-400" : "text-green-400"
              }
            >
              {message.text}
            </AlertDescription>
          </Alert>
        )}

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-4 bg-gray-800">
            <TabsTrigger
              value="profile"
              className="data-[state=active]:bg-primary-600"
            >
              Profile
            </TabsTrigger>
            <TabsTrigger
              value="username"
              className="data-[state=active]:bg-primary-600"
            >
              Username
            </TabsTrigger>
            <TabsTrigger
              value="password"
              className="data-[state=active]:bg-primary-600"
            >
              Password
            </TabsTrigger>
            <TabsTrigger
              value="avatar"
              className="data-[state=active]:bg-primary-600"
            >
              Avatar
            </TabsTrigger>
          </TabsList>

          {/* Current Account Info */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Current Account Information
              </CardTitle>
              <CardDescription className="text-gray-400">
                Your current account details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Username</span>
                <span className="text-white font-medium">{user.username}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Display Name</span>
                <span className="text-white font-medium">
                  {user.displayName ?? "Not set"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Email</span>
                <span className="text-white font-medium">
                  {user.email ?? "Not set"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Role</span>
                <Badge
                  variant={getRoleBadgeVariant(user.role)}
                  className="flex items-center"
                >
                  {getRoleIcon(user.role)}
                  {user.role}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Member Since</span>
                <span className="text-white font-medium">
                  {user.createdAt instanceof Date
                    ? user.createdAt.toLocaleDateString()
                    : new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">
                  Profile Information
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Update your display name and email address
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleProfileUpdate();
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label
                      htmlFor="displayName"
                      className="text-sm font-medium text-gray-300"
                    >
                      Display Name
                    </label>
                    <Input
                      id="displayName"
                      type="text"
                      value={profileData.displayName}
                      onChange={(e) =>
                        handleInputChange(
                          "displayName",
                          e.target.value,
                          "profile"
                        )
                      }
                      placeholder="How others will see you"
                      className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                    />
                    {validationErrors.displayName && (
                      <p className="text-sm text-red-400">
                        {validationErrors.displayName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="email"
                      className="text-sm font-medium text-gray-300"
                    >
                      Email Address
                    </label>
                    <Input
                      id="email"
                      type="email"
                      value={profileData.email}
                      onChange={(e) =>
                        handleInputChange("email", e.target.value, "profile")
                      }
                      placeholder="your.email@example.com"
                      className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                    />
                    {validationErrors.email && (
                      <p className="text-sm text-red-400">
                        {validationErrors.email}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="bg-primary-600 hover:bg-primary-700 text-white"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isLoading ? "Saving..." : "Save Changes"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Username Tab */}
          <TabsContent value="username">
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Change Username</CardTitle>
                <CardDescription className="text-gray-400">
                  Choose a new username for your account
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (validateForm("username")) {
                      handleUsernameChange();
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label
                      htmlFor="newUsername"
                      className="text-sm font-medium text-gray-300"
                    >
                      New Username
                    </label>
                    <div className="relative">
                      <Input
                        id="newUsername"
                        type="text"
                        value={usernameData.newUsername}
                        onChange={(e) =>
                          handleInputChange(
                            "newUsername",
                            e.target.value,
                            "username"
                          )
                        }
                        placeholder="Enter new username"
                        className="bg-gray-700 border-gray-600 text-white placeholder-gray-400 pr-10"
                      />
                      {usernameData.isChecking && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-500" />
                        </div>
                      )}
                      {usernameData.isAvailable === true && (
                        <Check className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-green-500" />
                      )}
                      {usernameData.isAvailable === false && (
                        <X className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-red-500" />
                      )}
                    </div>
                    {validationErrors.newUsername && (
                      <p className="text-sm text-red-400">
                        {validationErrors.newUsername}
                      </p>
                    )}
                    {usernameData.isAvailable === false && (
                      <p className="text-sm text-red-400">
                        {usernameData.reason || "Username is already taken"}
                      </p>
                    )}
                    {usernameData.isAvailable === true && (
                      <p className="text-sm text-green-400">
                        {usernameData.reason || "Username is available"}
                      </p>
                    )}
                  </div>

                  <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4">
                    <p className="text-yellow-400 text-sm">
                      <strong>Warning:</strong> Changing your username will
                      affect how others mention you in chat and may break
                      existing links to your profile.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading || usernameData.isAvailable !== true}
                    className="bg-primary-600 hover:bg-primary-700 text-white"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isLoading ? "Changing..." : "Change Username"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Password Tab */}
          <TabsContent value="password">
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Change Password</CardTitle>
                <CardDescription className="text-gray-400">
                  Update your account password
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handlePasswordChange();
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label
                      htmlFor="currentPassword"
                      className="text-sm font-medium text-gray-300"
                    >
                      Current Password
                    </label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showPasswords.current ? "text" : "password"}
                        value={passwordData.currentPassword}
                        onChange={(e) =>
                          handleInputChange(
                            "currentPassword",
                            e.target.value,
                            "password"
                          )
                        }
                        placeholder="Enter current password"
                        className="bg-gray-700 border-gray-600 text-white placeholder-gray-400 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords((prev) => ({
                            ...prev,
                            current: !prev.current,
                          }))
                        }
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                      >
                        {showPasswords.current ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {validationErrors.currentPassword && (
                      <p className="text-sm text-red-400">
                        {validationErrors.currentPassword}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="newPassword"
                      className="text-sm font-medium text-gray-300"
                    >
                      New Password
                    </label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showPasswords.new ? "text" : "password"}
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          handleInputChange(
                            "newPassword",
                            e.target.value,
                            "password"
                          )
                        }
                        placeholder="Enter new password"
                        className="bg-gray-700 border-gray-600 text-white placeholder-gray-400 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords((prev) => ({
                            ...prev,
                            new: !prev.new,
                          }))
                        }
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                      >
                        {showPasswords.new ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {validationErrors.newPassword && (
                      <p className="text-sm text-red-400">
                        {validationErrors.newPassword}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="confirmPassword"
                      className="text-sm font-medium text-gray-300"
                    >
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showPasswords.confirm ? "text" : "password"}
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          handleInputChange(
                            "confirmPassword",
                            e.target.value,
                            "password"
                          )
                        }
                        placeholder="Confirm new password"
                        className="bg-gray-700 border-gray-600 text-white placeholder-gray-400 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords((prev) => ({
                            ...prev,
                            confirm: !prev.confirm,
                          }))
                        }
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                      >
                        {showPasswords.confirm ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {validationErrors.confirmPassword && (
                      <p className="text-sm text-red-400">
                        {validationErrors.confirmPassword}
                      </p>
                    )}
                  </div>

                  <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
                    <p className="text-blue-400 text-sm">
                      <strong>Password Requirements:</strong>
                      <br />• At least 8 characters long
                      <br />• Mix of letters, numbers, and symbols recommended
                    </p>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="bg-primary-600 hover:bg-primary-700 text-white"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isLoading ? "Changing..." : "Change Password"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Avatar Tab */}
          <TabsContent value="avatar">
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Profile Avatar</CardTitle>
                <CardDescription className="text-gray-400">
                  Upload and manage your profile picture
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Current Avatar */}
                <div className="flex items-center space-x-4">
                  <EnhancedAvatar
                    src={user.avatar ?? avatarData.preview}
                    size="xl"
                    fallbackText={user.displayName ?? user.username}
                    showErrorIndicator={true}
                    onImageError={(error) => {
                      console.error("Avatar failed to load:", error);
                      setMessage({
                        type: "error",
                        text: "Avatar image failed to load. Please try uploading a new one.",
                      });
                    }}
                  />
                  <div className="flex-1">
                    <h3 className="text-white font-medium">Current Avatar</h3>
                    <p className="text-gray-400 text-sm">
                      {user.avatar
                        ? "Custom avatar uploaded"
                        : "Using default avatar"}
                    </p>
                    {user.avatar && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleAvatarRemove}
                        disabled={isLoading}
                        className="mt-2 border-red-600 text-red-400 hover:bg-red-600 hover:text-white"
                      >
                        Remove Avatar
                      </Button>
                    )}
                  </div>
                </div>

                {/* Upload New Avatar */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">
                      Upload New Avatar
                    </label>
                    <div className="flex items-center space-x-4">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setAvatarData((prev) => ({ ...prev, file }));
                            const reader = new FileReader();
                            reader.onload = (e) => {
                              setAvatarData((prev) => ({
                                ...prev,
                                preview: e.target?.result as string,
                              }));
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                        id="avatar-upload"
                      />
                      <label
                        htmlFor="avatar-upload"
                        className="cursor-pointer inline-flex items-center px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Choose File
                      </label>
                      {avatarData.file && (
                        <span className="text-gray-300 text-sm">
                          {avatarData.file.name}
                        </span>
                      )}
                    </div>
                  </div>

                  {avatarData.preview && (
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-white font-medium mb-2">Preview</h4>
                        <Avatar className="w-20 h-20">
                          <AvatarImage src={avatarData.preview} />
                          <AvatarFallback>Preview</AvatarFallback>
                        </Avatar>
                      </div>

                      <div className="flex space-x-2">
                        <Button
                          onClick={handleAvatarUpload}
                          disabled={avatarData.isUploading}
                          className="bg-primary-600 hover:bg-primary-700 text-white"
                        >
                          <Camera className="w-4 h-4 mr-2" />
                          {avatarData.isUploading
                            ? "Uploading..."
                            : "Upload Avatar"}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setAvatarData({
                              file: null,
                              preview: null,
                              isUploading: false,
                            });
                          }}
                          className="border-gray-600 text-gray-300 hover:bg-gray-700"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="bg-gray-900/50 border border-gray-600 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">
                      <strong>Image Requirements:</strong>
                      <br />• Maximum file size: 5MB
                      <br />• Supported formats: JPG, PNG, GIF
                      <br />• Recommended size: 256x256 pixels
                      <br />• Square images work best
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AccountSettingsPage;
