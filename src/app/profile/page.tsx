"use client";

import { useState, useEffect } from "react";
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
  const isAuthLoading = state.isLoading;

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
    if (user) {
      setFormData({
        displayName: user.displayName ?? "",
        email: user.email ?? "",
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    }
  }, [user]);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (formData.displayName && formData.displayName.length > 50) {
      errors.displayName = "Display name must be less than 50 characters";
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Please enter a valid email address";
    }

    if (
      formData.newPassword ||
      formData.currentPassword ||
      formData.confirmPassword
    ) {
      if (!formData.currentPassword) {
        errors.currentPassword = "Current password is required to change password";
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
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: "" }));
    }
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

      if (formData.displayName !== user?.displayName) {
        updateData.displayName = formData.displayName;
      }

      if (formData.email !== user?.email) {
        updateData.email = formData.email;
      }

      if (formData.newPassword) {
        updateData.currentPassword = formData.currentPassword;
        updateData.newPassword = formData.newPassword;
      }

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
          updateUser({
            displayName: responseData.user.displayName,
            email: responseData.user.email,
          });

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
        return <Crown className="w-4 h-4 text-yellow-400" />;
      case "moderator":
        return <Shield className="w-4 h-4 text-amethyst-400" />;
      default:
        return <User className="w-4 h-4 text-slate-400" />;
    }
  };

  const getRoleBadgeClass = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-untele/20 text-untele border-untele/30";
      case "moderator":
        return "bg-amethyst-500/20 text-amethyst-400 border-amethyst-500/30";
      default:
        return "bg-slate-900 text-slate-300 border-slate-700";
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-slate-800 border-t-untele rounded-full animate-spin mx-auto mb-3" />
          <div className="text-slate-400 text-sm">Loading...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-untele/10 border border-untele/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-untele" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Sign In Required</h2>
          <p className="text-slate-400 mb-6">You need to be signed in to view your profile.</p>
          <Link href="/login" className="px-6 py-2 bg-untele hover:bg-red-700 text-white text-sm font-black uppercase tracking-widest transition-all">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const inputClass = "bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-untele/60 focus:ring-1 focus:ring-untele/40";

  return (
    <div className="min-h-screen bg-black p-4">
      <div className="container mx-auto max-w-2xl">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center text-untele hover:text-untele/80 mb-4 text-sm"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          <h1 className="text-3xl font-black uppercase tracking-widest text-white">Profile Settings</h1>
          <p className="text-slate-400">
            Manage your account information and preferences
          </p>
        </div>

        <div className="space-y-6">
          {/* User Info Card */}
          <Card className="bg-slate-950 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Settings className="w-5 h-5 mr-2 text-untele" />
                Account Information
              </CardTitle>
              <CardDescription className="text-slate-400">
                Your current account details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Username</span>
                <span className="text-white font-medium">{user.username}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Role</span>
                <Badge className={`flex items-center gap-1 border ${getRoleBadgeClass(user.role)}`}>
                  {getRoleIcon(user.role)}
                  <span className="capitalize">{user.role}</span>
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Member Since</span>
                <span className="text-white">
                  {user.createdAt instanceof Date
                    ? user.createdAt.toLocaleDateString()
                    : new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Last Active</span>
                <span className="text-white">
                  {user.lastActiveAt instanceof Date
                    ? user.lastActiveAt.toLocaleDateString()
                    : new Date(user.lastActiveAt).toLocaleDateString()}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Edit Profile Form */}
          <Card className="bg-slate-950 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Edit Profile</CardTitle>
              <CardDescription className="text-slate-400">
                Update your profile information and password
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Display Name */}
                <div className="space-y-2">
                  <label htmlFor="displayName" className="text-sm font-medium text-slate-300">
                    Display Name
                  </label>
                  <Input
                    id="displayName"
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => handleInputChange("displayName", e.target.value)}
                    placeholder="How others will see you"
                    className={inputClass}
                  />
                  {validationErrors.displayName && (
                    <p className="text-untele text-xs">{validationErrors.displayName}</p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-medium text-slate-300">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      placeholder="your@email.com"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                  {validationErrors.email && (
                    <p className="text-untele text-xs">{validationErrors.email}</p>
                  )}
                </div>

                <Separator className="bg-slate-800" />

                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium text-white">Change Password</h3>
                    <p className="text-sm text-slate-400">Leave blank to keep your current password</p>
                  </div>

                  {/* Current Password */}
                  <div className="space-y-2">
                    <label htmlFor="currentPassword" className="text-sm font-medium text-slate-300">
                      Current Password
                    </label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showPasswords.current ? "text" : "password"}
                        value={formData.currentPassword}
                        onChange={(e) => handleInputChange("currentPassword", e.target.value)}
                        placeholder="Enter current password"
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords((prev) => ({ ...prev, current: !prev.current }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
                      >
                        {showPasswords.current ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {validationErrors.currentPassword && (
                      <p className="text-untele text-xs">{validationErrors.currentPassword}</p>
                    )}
                  </div>

                  {/* New Password */}
                  <div className="space-y-2">
                    <label htmlFor="newPassword" className="text-sm font-medium text-slate-300">
                      New Password
                    </label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showPasswords.new ? "text" : "password"}
                        value={formData.newPassword}
                        onChange={(e) => handleInputChange("newPassword", e.target.value)}
                        placeholder="Enter new password"
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords((prev) => ({ ...prev, new: !prev.new }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
                      >
                        {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {validationErrors.newPassword && (
                      <p className="text-untele text-xs">{validationErrors.newPassword}</p>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-2">
                    <label htmlFor="confirmPassword" className="text-sm font-medium text-slate-300">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showPasswords.confirm ? "text" : "password"}
                        value={formData.confirmPassword}
                        onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                        placeholder="Confirm new password"
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords((prev) => ({ ...prev, confirm: !prev.confirm }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
                      >
                        {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {validationErrors.confirmPassword && (
                      <p className="text-untele text-xs">{validationErrors.confirmPassword}</p>
                    )}
                  </div>
                </div>

                {message && (
                  <Alert
                    className={
                      message.type === "error"
                        ? "bg-untele/10 border-untele/30"
                        : "bg-emerald-500/10 border-emerald-500/30"
                    }
                  >
                    <AlertDescription
                      className={message.type === "error" ? "text-untele" : "text-emerald-400"}
                    >
                      {message.text}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-untele hover:bg-red-700 text-white"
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
