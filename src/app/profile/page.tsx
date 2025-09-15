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
import { Separator } from "@/components/ui/separator";
import {
  User,
  Mail,
  Shield,
  Eye,
  EyeOff,
  Save,
  ArrowLeft,
  Crown,
  Settings,
} from "lucide-react";
import Link from "next/link";

const ProfilePage = () => {
  const { state, updateUser } = useUser();
  const user = state.currentUser;
  const router = useRouter();

  const [formData, setFormData] = useState({
    displayName: "",
    email: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }

    setFormData({
      displayName: user.displayName ?? "",
      email: user.email ?? "",
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  }, [user, router]);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    // Display name validation
    if (formData.displayName && formData.displayName.length > 50) {
      errors.displayName = "Display name must be less than 50 characters";
    }

    // Email validation (optional)
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Please enter a valid email address";
    }

    // Password validation (only if changing password)
    if (
      formData.newPassword ||
      formData.currentPassword ||
      formData.confirmPassword
    ) {
      if (!formData.currentPassword) {
        errors.currentPassword =
          "Current password is required to change password";
      }

      if (!formData.newPassword) {
        errors.newPassword = "New password is required";
      } else if (formData.newPassword.length < 6) {
        errors.newPassword = "New password must be at least 6 characters";
      } else if (formData.newPassword.length > 128) {
        errors.newPassword = "New password must be less than 128 characters";
      }

      if (!formData.confirmPassword) {
        errors.confirmPassword = "Please confirm your new password";
      } else if (formData.newPassword !== formData.confirmPassword) {
        errors.confirmPassword = "Passwords do not match";
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear validation error for this field
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: "" }));
    }
    // Clear message when user starts typing
    if (message) {
      setMessage(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const token = localStorage.getItem("authToken");
      if (!token) {
        setMessage({ type: "error", text: "Authentication required" });
        return;
      }

      const updateData: Record<string, string> = {};

      // Only include changed fields
      if (formData.displayName !== user?.displayName) {
        updateData.displayName = formData.displayName;
      }

      if (formData.email !== user?.email) {
        updateData.email = formData.email;
      }

      // Include password change if provided
      if (formData.newPassword) {
        updateData.currentPassword = formData.currentPassword;
        updateData.newPassword = formData.newPassword;
      }

      // Only make request if there are changes
      if (Object.keys(updateData).length === 0) {
        setMessage({ type: "success", text: "No changes to save" });
        return;
      }

      const response = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      const data: unknown = await response.json();

      if (
        response.ok &&
        data &&
        typeof data === "object" &&
        "success" in data &&
        data.success
      ) {
        interface ProfileUpdateResponse {
          user?: {
            displayName: string;
            email: string;
          };
        }
        const responseData = data as ProfileUpdateResponse;
        if (responseData.user) {
          // Update user in context
          updateUser({
            displayName: responseData.user.displayName,
            email: responseData.user.email,
          });

          // Clear password fields
          setFormData((prev) => ({
            ...prev,
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
          }));

          setMessage({ type: "success", text: "Profile updated successfully" });
        }
      } else {
        const errorData = data as { error?: string };
        setMessage({
          type: "error",
          text: errorData.error ?? "Failed to update profile",
        });
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      setMessage({ type: "error", text: "Failed to update profile" });
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case "moderator":
        return <Shield className="w-4 h-4 text-blue-500" />;
      default:
        return <User className="w-4 h-4 text-gray-500" />;
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin":
        return "default";
      case "moderator":
        return "secondary";
      default:
        return "outline";
    }
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="container mx-auto max-w-2xl">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          <h1 className="text-3xl font-bold text-white">Profile Settings</h1>
          <p className="text-gray-400">
            Manage your account information and preferences
          </p>
        </div>

        <div className="space-y-6">
          {/* User Info Card */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Account Information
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
                <span className="text-gray-300">Role</span>
                <Badge
                  variant={getRoleBadgeVariant(user.role)}
                  className="flex items-center"
                >
                  {getRoleIcon(user.role)}
                  <span className="ml-1 capitalize">{user.role}</span>
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Member Since</span>
                <span className="text-white">
                  {user.createdAt instanceof Date
                    ? user.createdAt.toLocaleDateString()
                    : new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Last Active</span>
                <span className="text-white">
                  {user.lastActiveAt instanceof Date
                    ? user.lastActiveAt.toLocaleDateString()
                    : new Date(user.lastActiveAt).toLocaleDateString()}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Edit Profile Form */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Edit Profile</CardTitle>
              <CardDescription className="text-gray-400">
                Update your profile information and password
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Display Name */}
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
                    value={formData.displayName}
                    onChange={(e) =>
                      handleInputChange("displayName", e.target.value)
                    }
                    placeholder="How others will see you"
                    className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                  />
                  {validationErrors.displayName && (
                    <p className="text-red-400 text-xs">
                      {validationErrors.displayName}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-gray-300"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        handleInputChange("email", e.target.value)
                      }
                      placeholder="your@email.com"
                      className="bg-gray-700 border-gray-600 text-white placeholder-gray-400 pl-10"
                    />
                  </div>
                  {validationErrors.email && (
                    <p className="text-red-400 text-xs">
                      {validationErrors.email}
                    </p>
                  )}
                </div>

                <Separator className="bg-gray-600" />

                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-white">
                    Change Password
                  </h3>
                  <p className="text-sm text-gray-400">
                    Leave blank to keep your current password
                  </p>

                  {/* Current Password */}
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
                        value={formData.currentPassword}
                        onChange={(e) =>
                          handleInputChange("currentPassword", e.target.value)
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
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-300"
                      >
                        {showPasswords.current ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                    {validationErrors.currentPassword && (
                      <p className="text-red-400 text-xs">
                        {validationErrors.currentPassword}
                      </p>
                    )}
                  </div>

                  {/* New Password */}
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
                        value={formData.newPassword}
                        onChange={(e) =>
                          handleInputChange("newPassword", e.target.value)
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
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-300"
                      >
                        {showPasswords.new ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                    {validationErrors.newPassword && (
                      <p className="text-red-400 text-xs">
                        {validationErrors.newPassword}
                      </p>
                    )}
                  </div>

                  {/* Confirm Password */}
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
                        value={formData.confirmPassword}
                        onChange={(e) =>
                          handleInputChange("confirmPassword", e.target.value)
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
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-300"
                      >
                        {showPasswords.confirm ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                    {validationErrors.confirmPassword && (
                      <p className="text-red-400 text-xs">
                        {validationErrors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>

                {message && (
                  <Alert
                    className={
                      message.type === "error"
                        ? "bg-red-900/20 border-red-800"
                        : "bg-green-900/20 border-green-800"
                    }
                  >
                    <AlertDescription
                      className={
                        message.type === "error"
                          ? "text-red-400"
                          : "text-green-400"
                      }
                    >
                      {message.text}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white"
                >
                  {isLoading ? (
                    "Saving..."
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
