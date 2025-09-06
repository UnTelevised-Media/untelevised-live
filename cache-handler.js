const path = require('path');

module.exports = class CacheHandler {
  constructor(options) {
    this.options = options;
    this.cacheDir = path.join(process.cwd(), '.next-cache');
  }

  async get(key) {
    // For Cloudflare Pages, disable caching
    if (process.env.CF_PAGES) {
      return null;
    }
    
    // Use default file system cache outside dist directory
    const fs = require('fs').promises;
    try {
      const filePath = path.join(this.cacheDir, `${key}.json`);
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  async set(key, data) {
    // For Cloudflare Pages, skip caching
    if (process.env.CF_PAGES) {
      return;
    }

    // Use default file system cache outside dist directory
    const fs = require('fs').promises;
    try {
      await fs.mkdir(this.cacheDir, { recursive: true });
      const filePath = path.join(this.cacheDir, `${key}.json`);
      await fs.writeFile(filePath, JSON.stringify(data));
    } catch {
      // Ignore cache write errors
    }
  }
};
