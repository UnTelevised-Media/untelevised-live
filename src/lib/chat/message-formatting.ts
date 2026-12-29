import { ChatMessage, User } from "@/types";

/**
 * Matrix-style Chat Message Formatting
 *
 * Provides rich text formatting, user mentions, reactions, and other
 * advanced chat features inspired by Matrix protocol.
 */

export interface FormattedMessage extends Omit<ChatMessage, "mentions"> {
  mentions: UserMention[];
  reactions: MessageReaction[];
  formatting: MessageFormatting;
  replyTo?: string; // Message ID this is replying to
  edited?: boolean;
  editedAt?: Date;
}

export interface UserMention {
  userId: string;
  username: string;
  displayName: string;
  startIndex: number;
  endIndex: number;
}

export interface MessageReaction {
  emoji: string;
  users: string[]; // User IDs who reacted
  count: number;
}

export interface MessageFormatting {
  bold: TextRange[];
  italic: TextRange[];
  code: TextRange[];
  codeBlock: CodeBlock[];
  links: LinkRange[];
  spoiler: TextRange[];
}

export interface TextRange {
  start: number;
  end: number;
}

export interface CodeBlock extends TextRange {
  language?: string;
}

export interface LinkRange extends TextRange {
  url: string;
  title?: string;
}

export class MessageFormatter {
  private static readonly MENTION_REGEX = /@([a-zA-Z0-9_-]+)/g;
  private static readonly BOLD_REGEX = /\*\*(.*?)\*\*/g;
  private static readonly ITALIC_REGEX = /\*(.*?)\*/g;
  private static readonly CODE_REGEX = /`([^`]+)`/g;
  private static readonly CODE_BLOCK_REGEX = /```(\w+)?\n([\s\S]*?)```/g;
  private static readonly LINK_REGEX = /https?:\/\/[^\s]+/g;
  private static readonly SPOILER_REGEX = /\|\|(.*?)\|\|/g;

  /**
   * Format a raw message with rich text features
   */
  static formatMessage(
    message: ChatMessage,
    availableUsers: User[]
  ): FormattedMessage {
    const content = message.content;

    return {
      ...message,
      mentions: this.extractMentions(content, availableUsers),
      reactions: [],
      formatting: this.extractFormatting(content),
      edited: false,
    };
  }

  /**
   * Extract user mentions from message content
   */
  private static extractMentions(
    content: string,
    availableUsers: User[]
  ): UserMention[] {
    const mentions: UserMention[] = [];
    const userMap = new Map(
      availableUsers.map((u) => [u.username.toLowerCase(), u])
    );

    let match;
    while ((match = this.MENTION_REGEX.exec(content)) !== null) {
      const username = match[1]?.toLowerCase();
      if (!username) {
        continue;
      }
      const user = userMap.get(username);

      if (user) {
        mentions.push({
          userId: user.id,
          username: user.username,
          displayName: user.displayName ?? user.username,
          startIndex: match.index,
          endIndex: match.index + match[0].length,
        });
      }
    }

    return mentions;
  }

  /**
   * Extract formatting information from message content
   */
  private static extractFormatting(content: string): MessageFormatting {
    return {
      bold: this.extractTextRanges(content, this.BOLD_REGEX),
      italic: this.extractTextRanges(content, this.ITALIC_REGEX),
      code: this.extractTextRanges(content, this.CODE_REGEX),
      codeBlock: this.extractCodeBlocks(content),
      links: this.extractLinks(content),
      spoiler: this.extractTextRanges(content, this.SPOILER_REGEX),
    };
  }

  /**
   * Extract text ranges for formatting
   */
  private static extractTextRanges(
    content: string,
    regex: RegExp
  ): TextRange[] {
    const ranges: TextRange[] = [];
    let match;

    while ((match = regex.exec(content)) !== null) {
      ranges.push({
        start: match.index,
        end: match.index + match[0].length,
      });
    }

    return ranges;
  }

  /**
   * Extract code blocks with language information
   */
  private static extractCodeBlocks(content: string): CodeBlock[] {
    const blocks: CodeBlock[] = [];
    let match;

    while ((match = this.CODE_BLOCK_REGEX.exec(content)) !== null) {
      blocks.push({
        start: match.index,
        end: match.index + match[0].length,
        language: match[1] ?? undefined,
      });
    }

    return blocks;
  }

  /**
   * Extract links from content
   */
  private static extractLinks(content: string): LinkRange[] {
    const links: LinkRange[] = [];
    let match;

    while ((match = this.LINK_REGEX.exec(content)) !== null) {
      links.push({
        start: match.index,
        end: match.index + match[0].length,
        url: match[0],
      });
    }

    return links;
  }

  /**
   * Render formatted message to HTML
   */
  static renderToHtml(message: FormattedMessage): string {
    // Walk the raw text once, escaping every piece as it is written out, so
    // nothing a user typed can reach the page as markup.
    const raw = message.content;
    let html = "";
    let cursor = 0;

    const allRanges = [
      ...message.formatting.spoiler.map((r) => ({ ...r, type: "spoiler" })),
      ...message.formatting.links.map((r) => ({ ...r, type: "link" })),
      ...message.formatting.codeBlock.map((r) => ({ ...r, type: "codeBlock" })),
      ...message.formatting.code.map((r) => ({ ...r, type: "code" })),
      ...message.formatting.bold.map((r) => ({ ...r, type: "bold" })),
      ...message.formatting.italic.map((r) => ({ ...r, type: "italic" })),
      ...message.mentions.map((m) => ({
        start: m.startIndex,
        end: m.endIndex,
        type: "mention",
        mention: m,
      })),
    ].sort((a, b) => a.start - b.start || b.end - a.end);

    // Apply formatting
    for (const range of allRanges) {
      // Skip ranges nested inside one that has already been written
      if (range.start < cursor) { continue; }
      html += this.escapeHtml(raw.substring(cursor, range.start));
      cursor = range.end;

      const content = this.escapeHtml(raw.substring(range.start, range.end));

      let replacement = content;

      switch (range.type) {
        case "bold":
          replacement = `<strong>${content.slice(2, -2)}</strong>`;
          break;
        case "italic":
          replacement = `<em>${content.slice(1, -1)}</em>`;
          break;
        case "code":
          replacement = `<code>${content.slice(1, -1)}</code>`;
          break;
        case "codeBlock":
          const lang = ((range as { language?: string }).language ?? "").replace(/\W/g, "");
          const code = content.replace(/```\w*\n/, "").replace(/```$/, "");
          replacement = `<pre><code class="language-${lang}">${code}</code></pre>`;
          break;
        case "link":
          replacement = `<a href="${content}" target="_blank" rel="noopener noreferrer">${content}</a>`;
          break;
        case "spoiler":
          replacement = `<span class="spoiler">${content.slice(2, -2)}</span>`;
          break;
        case "mention":
          if ("mention" in range) {
            const mention = range.mention as UserMention;
            replacement = `<span class="mention" data-user-id="${this.escapeHtml(String(mention.userId))}">@${this.escapeHtml(String(mention.username))}</span>`;
          }
          break;
      }

      html += replacement;
    }

    html += this.escapeHtml(raw.substring(cursor));
    return html;
  }

  /**
   * Render formatted message to plain text (for notifications)
   */
  static renderToPlainText(message: FormattedMessage): string {
    let text = message.content;

    // Remove formatting markers
    text = text.replace(this.BOLD_REGEX, "$1");
    text = text.replace(this.ITALIC_REGEX, "$1");
    text = text.replace(this.CODE_REGEX, "$1");
    text = text.replace(this.CODE_BLOCK_REGEX, "$2");
    text = text.replace(this.SPOILER_REGEX, "[spoiler]");

    return text;
  }

  /**
   * Check if message mentions a specific user
   */
  static mentionsUser(message: FormattedMessage, userId: string): boolean {
    return message.mentions.some((mention) => mention.userId === userId);
  }

  /**
   * Get all mentioned users in a message
   */
  static getMentionedUsers(message: FormattedMessage): string[] {
    return message.mentions.map((mention) => mention.userId);
  }

  /**
   * Add reaction to message
   */
  static addReaction(
    message: FormattedMessage,
    emoji: string,
    userId: string
  ): FormattedMessage {
    const existingReaction = message.reactions.find((r) => r.emoji === emoji);

    if (existingReaction) {
      if (!existingReaction.users.includes(userId)) {
        existingReaction.users.push(userId);
        existingReaction.count++;
      }
    } else {
      message.reactions.push({
        emoji,
        users: [userId],
        count: 1,
      });
    }

    return { ...message };
  }

  /**
   * Remove reaction from message
   */
  static removeReaction(
    message: FormattedMessage,
    emoji: string,
    userId: string
  ): FormattedMessage {
    const reactionIndex = message.reactions.findIndex((r) => r.emoji === emoji);

    if (reactionIndex >= 0) {
      const reaction = message.reactions[reactionIndex];
      const userIndex = reaction!.users.indexOf(userId);

      if (userIndex >= 0) {
        reaction!.users.splice(userIndex, 1);
        reaction!.count--;

        if (reaction!.count === 0) {
          message.reactions.splice(reactionIndex, 1);
        }
      }
    }

    return { ...message };
  }

  /**
   * Escape HTML characters
   */
  private static escapeHtml(text: string): string {
    // Quotes must be escaped too: this text is also placed inside href="...".
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
}

// Common emoji reactions
export const COMMON_REACTIONS = [
  "👍",
  "👎",
  "❤️",
  "😂",
  "😮",
  "😢",
  "😡",
  "🎉",
  "🔥",
  "💯",
];

// Message validation
export function validateMessageContent(content: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!content || content.trim().length === 0) {
    errors.push("Message cannot be empty");
  }

  if (content.length > 2000) {
    errors.push("Message too long (max 2000 characters)");
  }

  // Check for excessive mentions
  const mentions = (content.match(MessageFormatter["MENTION_REGEX"]) ?? [])
    .length;
  if (mentions > 10) {
    errors.push("Too many mentions (max 10 per message)");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
