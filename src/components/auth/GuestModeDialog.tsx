"use client";

import { useState } from "react";
import { GuestUser } from "@/types";
import { formatGuestSessionTime } from "@/lib/auth/guest-mode";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  UserPlus,
  Clock,
  Shield,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

interface GuestModeDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onGuestCreated: (guest: GuestUser) => void;
  onGuestUpgraded: (user: unknown) => void;
  currentGuest?: GuestUser | null;
}

const GuestModeDialog = ({
  isOpen,
  onOpenChange,
  onGuestCreated,
  onGuestUpgraded,
  currentGuest,
}: GuestModeDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("join");

  // Guest creation state
  const [guestName, setGuestName] = useState("");

  // Upgrade state
  const [upgradeData, setUpgradeData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [availability, setAvailability] = useState<{
    username?: boolean;
    email?: boolean;
  }>({});

  const handleCreateGuest = async () => {
    if (!guestName.trim()) {
      setError("Please enter a display name");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: guestName }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as { error?: string }).error ?? "Failed to create guest session"
        );
      }

      onGuestCreated((data as { user: GuestUser }).user);
      onOpenChange(false);
      setGuestName("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create guest session"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpgradeGuest = async () => {
    if (!currentGuest) {
      setError("No guest session found");
      return;
    }

    if (!upgradeData.username || !upgradeData.password) {
      setError("Username and password are required");
      return;
    }

    if (upgradeData.password !== upgradeData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId: currentGuest.id,
          username: upgradeData.username,
          email: upgradeData.email || undefined,
          password: upgradeData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as { error?: string }).error ?? "Failed to upgrade account"
        );
      }

      onGuestUpgraded((data as { user: unknown }).user);
      onOpenChange(false);
      setUpgradeData({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upgrade account"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const checkAvailability = async (
    field: "username" | "email",
    value: string
  ) => {
    if (!value) {
      return;
    }

    try {
      const response = await fetch(
        `/api/auth/upgrade/check?${field}=${encodeURIComponent(value)}`
      );
      const data = await response.json();

      const typedData = data as {
        success?: boolean;
        availability?: Record<string, { available: boolean }>;
      };
      if (typedData.success && typedData.availability?.[field]) {
        setAvailability((prev) => ({
          ...prev,
          [field]: typedData.availability?.[field]?.available ?? false,
        }));
      }
    } catch (err) {
      console.error("Failed to check availability:", err);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            {currentGuest ? "Upgrade Account" : "Join UnTelevised Live"}
          </DialogTitle>
          <DialogDescription>
            {currentGuest
              ? "Upgrade your guest account to a full user account"
              : "Join as a guest or create an account to participate"}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="join" disabled={!!currentGuest}>
              Join as Guest
            </TabsTrigger>
            <TabsTrigger value="upgrade" disabled={!currentGuest}>
              Upgrade Account
            </TabsTrigger>
          </TabsList>

          <TabsContent value="join" className="space-y-4">
            {currentGuest ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">
                    Current Guest Session
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Display Name:</span>
                    <span className="text-sm">{currentGuest.displayName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Session:</span>
                    <Badge variant="secondary" className="text-xs">
                      <Clock className="w-3 h-3 mr-1" />
                      {formatGuestSessionTime(currentGuest)}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Permissions:</span>
                    <Badge variant="outline" className="text-xs">
                      <Shield className="w-3 h-3 mr-1" />
                      Chat Only
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="guestName">Display Name</Label>
                  <Input
                    id="guestName"
                    placeholder="Enter your display name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    maxLength={50}
                  />
                  <p className="text-xs text-muted-foreground">
                    This is how others will see you in chat
                  </p>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-blue-600 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <p className="font-medium text-blue-900 dark:text-blue-100">
                        Guest Account Benefits:
                      </p>
                      <ul className="text-blue-700 dark:text-blue-300 space-y-0.5">
                        <li>• Participate in chat immediately</li>
                        <li>• No registration required</li>
                        <li>• 24-hour session duration</li>
                        <li>• Upgrade to full account anytime</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleCreateGuest}
                  disabled={isLoading || !guestName.trim()}
                  className="w-full"
                >
                  {isLoading ? "Creating..." : "Join as Guest"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="upgrade" className="space-y-4">
            {currentGuest && (
              <div className="space-y-4">
                <div className="bg-green-50 dark:bg-green-950 p-3 rounded-lg border border-green-200 dark:border-green-800">
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <p className="font-medium text-green-900 dark:text-green-100">
                        Full Account Benefits:
                      </p>
                      <ul className="text-green-700 dark:text-green-300 space-y-0.5">
                        <li>• Permanent account with no expiration</li>
                        <li>• Custom profile and preferences</li>
                        <li>• Access to additional features</li>
                        <li>• Message history and favorites</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="username">Username *</Label>
                    <Input
                      id="username"
                      placeholder="Choose a username"
                      value={upgradeData.username}
                      onChange={(e) => {
                        setUpgradeData((prev) => ({
                          ...prev,
                          username: e.target.value,
                        }));
                        checkAvailability("username", e.target.value);
                      }}
                    />
                    {availability.username !== undefined && (
                      <p
                        className={`text-xs ${availability.username ? "text-green-600" : "text-red-600"}`}
                      >
                        {availability.username
                          ? "✓ Username available"
                          : "✗ Username taken"}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email (optional)</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={upgradeData.email}
                      onChange={(e) => {
                        setUpgradeData((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }));
                        if (e.target.value) {
                          checkAvailability("email", e.target.value);
                        }
                      }}
                    />
                    {upgradeData.email && availability.email !== undefined && (
                      <p
                        className={`text-xs ${availability.email ? "text-green-600" : "text-red-600"}`}
                      >
                        {availability.email
                          ? "✓ Email available"
                          : "✗ Email already registered"}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password *</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a secure password"
                        value={upgradeData.password}
                        onChange={(e) =>
                          setUpgradeData((prev) => ({
                            ...prev,
                            password: e.target.value,
                          }))
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm Password *</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="Confirm your password"
                      value={upgradeData.confirmPassword}
                      onChange={(e) =>
                        setUpgradeData((prev) => ({
                          ...prev,
                          confirmPassword: e.target.value,
                        }))
                      }
                    />
                    {upgradeData.confirmPassword &&
                      upgradeData.password !== upgradeData.confirmPassword && (
                        <p className="text-xs text-red-600">
                          ✗ Passwords do not match
                        </p>
                      )}
                  </div>
                </div>

                <Button
                  onClick={handleUpgradeGuest}
                  disabled={
                    isLoading ||
                    !upgradeData.username ||
                    !upgradeData.password ||
                    upgradeData.password !== upgradeData.confirmPassword ||
                    availability.username === false ||
                    availability.email === false
                  }
                  className="w-full"
                >
                  {isLoading ? "Upgrading..." : "Upgrade to Full Account"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default GuestModeDialog;
