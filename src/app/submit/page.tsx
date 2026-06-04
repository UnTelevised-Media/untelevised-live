"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Send,
  Link as LinkIcon,
  Music,
  Video,
  AlertCircle,
  CheckCircle,
  Loader2,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { FaYoutube, FaTwitch, FaFacebook, FaInstagram, FaTwitter } from "react-icons/fa";
import type { ComponentType } from "react";

interface StreamSubmission {
  url: string;
  title: string;
  description?: string;
  platform: string;
  category: string;
  tags: string[];
  submitterName?: string;
  submitterEmail?: string;
}

interface Platform {
  id: string;
  name: string;
  icon: ComponentType<{ className?: string }>;
  color: string;
}

const SUPPORTED_PLATFORMS: Platform[] = [
  { id: "youtube", name: "YouTube", icon: FaYoutube, color: "bg-red-600" },
  { id: "twitch", name: "Twitch", icon: FaTwitch, color: "bg-purple-600" },
  { id: "facebook", name: "Facebook", icon: FaFacebook, color: "bg-blue-600" },
  { id: "tiktok", name: "TikTok", icon: Music, color: "bg-black" },
  { id: "rumble", name: "Rumble", icon: Video, color: "bg-green-600" },
  { id: "instagram", name: "Instagram", icon: FaInstagram, color: "bg-pink-600" },
  { id: "twitter", name: "X/Twitter", icon: FaTwitter, color: "bg-gray-800" },
  { id: "threads", name: "Threads", icon: LinkIcon, color: "bg-gray-700" },
  { id: "other", name: "Other", icon: LinkIcon, color: "bg-gray-600" },
];

const CATEGORIES = [
  "News & Politics",
  "Entertainment",
  "Gaming",
  "Sports",
  "Music",
  "Education",
  "Technology",
  "Lifestyle",
  "Other",
];

const SubmitPage = () => {
  const router = useRouter();
  const [formData, setFormData] = useState<StreamSubmission>({
    url: "",
    title: "",
    description: "",
    platform: "",
    category: "",
    tags: [],
    submitterName: "",
    submitterEmail: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [tagInput, setTagInput] = useState("");

  const detectPlatform = useCallback((url: string) => {
    if (url.includes("youtube.com") || url.includes("youtu.be")) {
      return "youtube";
    }
    if (url.includes("twitch.tv")) {
      return "twitch";
    }
    if (url.includes("facebook.com")) {
      return "facebook";
    }
    if (url.includes("tiktok.com")) {
      return "tiktok";
    }
    if (url.includes("rumble.com")) {
      return "rumble";
    }
    if (url.includes("instagram.com")) {
      return "instagram";
    }
    if (url.includes("twitter.com") || url.includes("x.com")) {
      return "twitter";
    }
    if (url.includes("threads.net")) {
      return "threads";
    }
    return "other";
  }, []);

  const handleUrlChange = useCallback(
    (url: string) => {
      setFormData((prev) => ({
        ...prev,
        url,
        platform: detectPlatform(url),
      }));
    },
    [detectPlatform]
  );

  const handleAddTag = useCallback(() => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }));
      setTagInput("");
    }
  }, [tagInput, formData.tags]);

  const handleRemoveTag = useCallback((tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  }, []);

  const validateForm = useCallback(() => {
    if (!formData.url.trim()) {
      setErrorMessage("Stream URL is required");
      return false;
    }
    if (!formData.title.trim()) {
      setErrorMessage("Stream title is required");
      return false;
    }
    if (!formData.platform) {
      setErrorMessage("Platform selection is required");
      return false;
    }
    if (!formData.category) {
      setErrorMessage("Category selection is required");
      return false;
    }

    // Basic URL validation
    try {
      new URL(formData.url);
    } catch {
      setErrorMessage("Please enter a valid URL");
      return false;
    }

    return true;
  }, [formData]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!validateForm()) {
        setSubmitStatus("error");
        return;
      }

      setIsSubmitting(true);
      setSubmitStatus("idle");
      setErrorMessage("");

      try {
        // Submit to API
        const response = await fetch("/api/streams/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        });

        if (!response.ok) {
          throw new Error("Failed to submit stream");
        }

        setSubmitStatus("success");

        // Reset form after successful submission
        setTimeout(() => {
          setFormData({
            url: "",
            title: "",
            description: "",
            platform: "",
            category: "",
            tags: [],
            submitterName: "",
            submitterEmail: "",
          });
          setSubmitStatus("idle");
        }, 3000);
      } catch (error) {
        setSubmitStatus("error");
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to submit stream"
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [formData, validateForm]
  );

  const selectedPlatform = SUPPORTED_PLATFORMS.find(
    (p) => p.id === formData.platform
  );

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 text-slate-300 hover:text-white transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <h1 className="text-3xl font-black uppercase tracking-widest mb-2">Submit a Stream</h1>
          <p className="text-slate-300">
            Share live streams and videos from social media platforms to be
            featured on UnTelevised Live
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* URL Input */}
              <div>
                <label htmlFor="url" className="block text-sm font-medium mb-2">
                  Stream URL *
                </label>
                <div className="relative">
                  <LinkIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input
                    type="url"
                    id="url"
                    value={formData.url}
                    onChange={(e) => handleUrlChange(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
                    required
                  />
                </div>
                {selectedPlatform && (
                  <div className="mt-2 flex items-center space-x-2">
                    <selectedPlatform.icon className="w-4 h-4" />
                    <span className="text-sm text-slate-300">
                      Detected platform: {selectedPlatform.name}
                    </span>
                  </div>
                )}
              </div>

              {/* Platform Selection */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Platform *
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {SUPPORTED_PLATFORMS.map((platform) => (
                    <button
                      key={platform.id}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          platform: platform.id,
                        }))
                      }
                      className={cn(
                        "flex flex-col items-center p-3 rounded-lg border-2 transition-all",
                        formData.platform === platform.id
                          ? "border-untele bg-untele/10"
                          : "border-slate-700 hover:border-slate-600"
                      )}
                    >
                      <platform.icon className="w-6 h-6 mb-1" />
                      <span className="text-xs text-center">
                        {platform.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label
                  htmlFor="title"
                  className="block text-sm font-medium mb-2"
                >
                  Stream Title *
                </label>
                <input
                  type="text"
                  id="title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Enter a descriptive title for the stream"
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-medium mb-2"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Optional description or context for the stream"
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
                />
              </div>

              {/* Category */}
              <div>
                <label
                  htmlFor="category"
                  className="block text-sm font-medium mb-2"
                >
                  Category *
                </label>
                <select
                  id="category"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
                  required
                >
                  <option value="">Select a category</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-sm font-medium mb-2">Tags</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-3 py-1 bg-untele text-white rounded-full text-sm"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-2 text-white/70 hover:text-white"
                      >
                        �
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) =>
                      e.key === "Enter" && (e.preventDefault(), handleAddTag())
                    }
                    placeholder="Add tags (press Enter)"
                    className="flex-1 px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-4 py-2 bg-untele hover:bg-red-700 text-white rounded-lg transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Submitter Information */}
              <div className="border-t border-slate-700 pt-6">
                <h3 className="text-lg font-medium mb-4">
                  Submitter Information (Optional)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="submitterName"
                      className="block text-sm font-medium mb-2"
                    >
                      Your Name
                    </label>
                    <input
                      type="text"
                      id="submitterName"
                      value={formData.submitterName}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          submitterName: e.target.value,
                        }))
                      }
                      placeholder="Your name (optional)"
                      className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="submitterEmail"
                      className="block text-sm font-medium mb-2"
                    >
                      Your Email
                    </label>
                    <input
                      type="email"
                      id="submitterEmail"
                      value={formData.submitterEmail}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          submitterEmail: e.target.value,
                        }))
                      }
                      placeholder="your@email.com (optional)"
                      className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-untele/60 focus:ring-1 focus:ring-untele/40"
                    />
                  </div>
                </div>
              </div>

              {/* Error Message */}
              {submitStatus === "error" && (
                <div className="flex items-center space-x-2 p-4 bg-red-600/10 border border-red-600/20 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-400" />
                  <span className="text-red-400">{errorMessage}</span>
                </div>
              )}

              {/* Success Message */}
              {submitStatus === "success" && (
                <div className="flex items-center space-x-2 p-4 bg-green-600/10 border border-green-600/20 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span className="text-green-400">
                    Stream submitted successfully! It will be reviewed and may
                    appear on the platform soon.
                  </span>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={cn(
                    "flex items-center space-x-2 px-6 py-3 font-black uppercase tracking-widest text-xs transition-colors",
                    isSubmitting
                      ? "bg-slate-800 cursor-not-allowed"
                      : "bg-untele hover:bg-red-700 text-white"
                  )}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                  <span>
                    {isSubmitting ? "Submitting..." : "Submit Stream"}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Guidelines */}
            <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
              <h3 className="text-lg font-medium mb-4">
                Submission Guidelines
              </h3>
              <ul className="space-y-2 text-sm text-slate-300">
                <li className="flex items-start space-x-2">
                  <span className="text-untele mt-1">�</span>
                  <span>
                    Only submit publicly accessible streams and videos
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-untele mt-1">�</span>
                  <span>
                    Content should be appropriate for a general audience
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-untele mt-1">�</span>
                  <span>
                    Live streams are preferred but archived videos are also
                    accepted
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-untele mt-1">�</span>
                  <span>
                    Submissions are reviewed before appearing on the platform
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-untele mt-1">�</span>
                  <span>
                    Duplicate submissions will be automatically filtered
                  </span>
                </li>
              </ul>
            </div>

            {/* Supported Platforms */}
            <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
              <h3 className="text-lg font-medium mb-4">Supported Platforms</h3>
              <div className="space-y-3">
                {SUPPORTED_PLATFORMS.slice(0, -1).map((platform) => (
                  <div
                    key={platform.id}
                    className="flex items-center space-x-3"
                  >
                    <div className={cn("p-2 rounded", platform.color)}>
                      <platform.icon className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm">{platform.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Help */}
            <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
              <h3 className="text-lg font-medium mb-4">Need Help?</h3>
              <p className="text-sm text-slate-300 mb-4">
                Having trouble submitting a stream? Check our help resources or
                contact support.
              </p>
              <div className="space-y-2">
                <a
                  href="/help"
                  className="flex items-center space-x-2 text-untele hover:text-untele/80 text-sm transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Help Documentation</span>
                </a>
                <a
                  href="mailto:support@untelevised.live"
                  className="flex items-center space-x-2 text-untele hover:text-untele/80 text-sm transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Contact Support</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubmitPage;
