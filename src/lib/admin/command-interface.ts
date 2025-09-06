import { ViewData, UnTelevisedUserInfo, Permission } from "@/types";
import { createDefaultViewData } from "@/lib/view-data";

/**
 * Admin Command Interface - Matrix-style slash commands
 *
 * Provides a command-line interface for admin operations,
 * inspired by anchorbot and Matrix room commands.
 */

export interface AdminCommand {
  name: string;
  description: string;
  usage: string;
  aliases: string[];
  permissions: string[];
  handler: (
    args: string[],
    user: UnTelevisedUserInfo
  ) => Promise<AdminCommandResult>;
}

export interface AdminCommandResult {
  success: boolean;
  message: string;
  data?: Record<string, unknown>;
  broadcast?: boolean; // Whether to broadcast the result to all users
}

export interface CommandContext {
  user: UnTelevisedUserInfo;
  roomId: string;
  timestamp: Date;
}

export class AdminCommandProcessor {
  private commands: Map<string, AdminCommand> = new Map();

  constructor() {
    this.registerDefaultCommands();
  }

  /**
   * Register default admin commands
   */
  private registerDefaultCommands() {
    // Announcement commands
    this.registerCommand({
      name: "announce",
      description: "Set a global announcement",
      usage: "/announce <message>",
      aliases: ["a"],
      permissions: ["admin.access"],
      handler: async (args, _user) => {
        const message = args.join(" ");
        if (!message) {
          return {
            success: false,
            message: "Usage: /announce <message>",
          };
        }

        // This would integrate with AnnouncementManager
        return {
          success: true,
          message: `Announcement set: "${message}"`,
          data: { announcement: message },
          broadcast: true,
        };
      },
    });

    this.registerCommand({
      name: "clearannounce",
      description: "Clear the current announcement",
      usage: "/clearannounce",
      aliases: ["ca"],
      permissions: ["admin.access"],
      handler: async (_args, _user) => {
        return {
          success: true,
          message: "Announcement cleared",
          broadcast: true,
        };
      },
    });

    // Stream management commands
    this.registerCommand({
      name: "setstream",
      description: "Set the primary stream URL",
      usage: "/setstream <url> [title]",
      aliases: ["stream"],
      permissions: ["video.mode.switch"],
      handler: async (args, _user) => {
        if (args.length === 0) {
          return {
            success: false,
            message: "Usage: /setstream <url> [title]",
          };
        }

        const url = args[0]!; // Safe because we checked args.length > 0
        const title = args.slice(1).join(" ") || "Live Stream";

        const viewData: ViewData = {
          kind: "primary",
          url,
          title,
          fill: true,
          autoplay: true,
          controls: true,
          muted: false,
        };

        return {
          success: true,
          message: `Primary stream set to: ${url}`,
          data: { view: viewData },
          broadcast: true,
        };
      },
    });

    this.registerCommand({
      name: "offline",
      description: "Set the stream to offline mode",
      usage: "/offline [message]",
      aliases: ["off"],
      permissions: ["video.mode.switch"],
      handler: async (args, _user) => {
        const message = args.join(" ") || "Stream is currently offline";

        const viewData: ViewData = {
          kind: "offline",
          title: "UnTelevised Live",
          message,
          fill: true,
        };

        return {
          success: true,
          message: "Stream set to offline mode",
          data: { view: viewData },
          broadcast: true,
        };
      },
    });

    this.registerCommand({
      name: "streamwall",
      description: "Switch to stream wall mode",
      usage: "/streamwall",
      aliases: ["wall", "sw"],
      permissions: ["video.mode.switch"],
      handler: async (_args, _user) => {
        const viewData = createDefaultViewData("stream-wall");

        return {
          success: true,
          message: "Switched to stream wall mode",
          data: { view: viewData },
          broadcast: true,
        };
      },
    });

    // User management commands
    this.registerCommand({
      name: "kick",
      description: "Kick a user from the chat",
      usage: "/kick <username> [reason]",
      aliases: ["k"],
      permissions: ["chat.moderate"],
      handler: async (args, _user) => {
        if (args.length === 0) {
          return {
            success: false,
            message: "Usage: /kick <username> [reason]",
          };
        }

        const username = args[0];
        const reason = args.slice(1).join(" ") || "No reason provided";

        return {
          success: true,
          message: `User ${username} has been kicked. Reason: ${reason}`,
          data: { action: "kick", username, reason },
          broadcast: true,
        };
      },
    });

    this.registerCommand({
      name: "ban",
      description: "Ban a user from the chat",
      usage: "/ban <username> [duration] [reason]",
      aliases: ["b"],
      permissions: ["user.ban"],
      handler: async (args, _user) => {
        if (args.length === 0) {
          return {
            success: false,
            message: "Usage: /ban <username> [duration] [reason]",
          };
        }

        const username = args[0];
        const duration = args[1] ?? "permanent";
        const reason = args.slice(2).join(" ") || "No reason provided";

        return {
          success: true,
          message: `User ${username} has been banned for ${duration}. Reason: ${reason}`,
          data: { action: "ban", username, duration, reason },
          broadcast: true,
        };
      },
    });

    // System commands
    this.registerCommand({
      name: "help",
      description: "Show available commands",
      usage: "/help [command]",
      aliases: ["h", "?"],
      permissions: [],
      handler: async (args, user) => {
        if (args.length > 0) {
          const commandName = args[0]!; // Safe because we checked args.length > 0
          const command = this.getCommand(commandName);

          if (!command) {
            return {
              success: false,
              message: `Unknown command: ${commandName}`,
            };
          }

          return {
            success: true,
            message: `**${command.name}** - ${command.description}\nUsage: ${command.usage}\nAliases: ${command.aliases.join(", ")}`,
          };
        }

        const availableCommands = this.getAvailableCommands(user);
        const commandList = availableCommands
          .map((cmd) => `**/${cmd.name}** - ${cmd.description}`)
          .join("\n");

        return {
          success: true,
          message: `Available commands:\n${commandList}\n\nUse \`/help <command>\` for detailed usage.`,
        };
      },
    });

    this.registerCommand({
      name: "status",
      description: "Show system status",
      usage: "/status",
      aliases: ["stat"],
      permissions: ["admin.access"],
      handler: async (_args, _user) => {
        // This would integrate with system monitoring
        return {
          success: true,
          message: "System Status: All services operational",
          data: {
            uptime: "2h 34m",
            activeUsers: 42,
            memoryUsage: "156MB",
            cpuUsage: "12%",
          },
        };
      },
    });
  }

  /**
   * Register a new command
   */
  registerCommand(command: AdminCommand) {
    this.commands.set(command.name, command);

    // Register aliases
    command.aliases.forEach((alias) => {
      this.commands.set(alias, command);
    });
  }

  /**
   * Process a command message
   */
  async processCommand(
    message: string,
    context: CommandContext
  ): Promise<AdminCommandResult> {
    // Check if message is a command
    if (!message.startsWith("/")) {
      return {
        success: false,
        message: "Not a command",
      };
    }

    // Parse command and arguments
    const parts = message
      .slice(1)
      .split(/\s+/)
      .filter((part) => part.length > 0);
    if (parts.length === 0) {
      return {
        success: false,
        message: "Invalid command format",
      };
    }
    const commandName = parts[0]!.toLowerCase(); // Safe because we checked parts.length > 0
    const args = parts.slice(1);

    // Get command
    const command = this.getCommand(commandName);
    if (!command) {
      return {
        success: false,
        message: `Unknown command: /${commandName}. Type /help for available commands.`,
      };
    }

    // Check permissions
    if (!this.hasPermission(context.user, command.permissions)) {
      return {
        success: false,
        message: `Insufficient permissions for command: /${commandName}`,
      };
    }

    try {
      // Execute command
      return await command.handler(args, context.user);
    } catch (error) {
      console.error(`Command execution failed: /${commandName}`, error);
      return {
        success: false,
        message: `Command execution failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Get a command by name or alias
   */
  private getCommand(name: string): AdminCommand | undefined {
    return this.commands.get(name.toLowerCase());
  }

  /**
   * Check if user has required permissions
   */
  private hasPermission(
    user: UnTelevisedUserInfo,
    requiredPermissions: string[]
  ): boolean {
    if (requiredPermissions.length === 0) {
      return true;
    }

    return requiredPermissions.some((permission) =>
      user.permissions.includes(permission as Permission)
    );
  }

  /**
   * Get available commands for a user
   */
  getAvailableCommands(user: UnTelevisedUserInfo): AdminCommand[] {
    const uniqueCommands = new Map<string, AdminCommand>();

    for (const [name, command] of this.commands) {
      // Skip aliases, only include main command names
      if (
        name === command.name &&
        this.hasPermission(user, command.permissions)
      ) {
        uniqueCommands.set(name, command);
      }
    }

    return Array.from(uniqueCommands.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  /**
   * Check if a message is a command
   */
  isCommand(message: string): boolean {
    return message.startsWith("/") && message.length > 1;
  }

  /**
   * Get command suggestions for autocomplete
   */
  getCommandSuggestions(partial: string, user: UnTelevisedUserInfo): string[] {
    if (!partial.startsWith("/")) {
      return [];
    }

    const query = partial.slice(1).toLowerCase();
    const availableCommands = this.getAvailableCommands(user);

    return availableCommands
      .filter(
        (cmd) =>
          cmd.name.startsWith(query) ||
          cmd.aliases.some((alias) => alias.startsWith(query))
      )
      .map((cmd) => `/${cmd.name}`)
      .slice(0, 10); // Limit to 10 suggestions
  }
}

// Global instance
export const adminCommandProcessor = new AdminCommandProcessor();

// Utility functions for client-side usage
export function formatCommandResult(result: AdminCommandResult): string {
  const prefix = result.success ? "✅" : "❌";
  return `${prefix} ${result.message}`;
}

export function isAdminCommand(message: string): boolean {
  return adminCommandProcessor.isCommand(message);
}

export function getCommandHelp(
  commandName: string,
  user: UnTelevisedUserInfo
): string | null {
  const availableCommands = adminCommandProcessor.getAvailableCommands(user);
  const command = availableCommands.find((cmd) => cmd.name === commandName);

  if (!command) {
    return null;
  }

  return `**/${command.name}** - ${command.description}\nUsage: ${command.usage}\nAliases: ${command.aliases.join(", ")}`;
}
