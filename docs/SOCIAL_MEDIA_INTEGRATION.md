# Social Media Stream Integration System

## Overview

The UnTelevised Live platform now includes a comprehensive social media stream integration system that supports YouTube, Twitch, TikTok, and Facebook platforms with API integration, fallback mechanisms, and proper error handling.

## Architecture

### Core Components

1. **Platform-Specific Services**
   - `YouTubeService` - YouTube Data API v3 integration
   - `TwitchService` - Twitch Helix API integration
   - `StreamScraperService` - Browser automation fallback

2. **Enhanced Main Service**
   - `SocialStreamService` - Orchestrates platform services
   - Async validation with API integration
   - Fallback mechanisms when APIs are unavailable

3. **Type Safety**
   - Comprehensive TypeScript interfaces
   - Platform-specific API response types
   - Error handling types

4. **Component Integration**
   - Enhanced `EmbedPlayer` with validation states
   - Dynamic embed URL generation
   - Proper error handling and retry logic

## Features Implemented

### ✅ YouTube Integration
- **API Integration**: YouTube Data API v3 for live status checking
- **Metadata Extraction**: Title, channel name, viewer count, thumbnails
- **Live Detection**: Automatic detection of live streams vs videos
- **Embed URL Generation**: Optimized embed URLs with autoplay, mute, controls
- **Fallback**: Basic validation when API is unavailable

### ✅ Twitch Integration
- **API Integration**: Twitch Helix API with OAuth token management
- **Stream Status**: Real-time stream status and metadata
- **Parent Domain Handling**: Proper parent domain configuration for embeds
- **Token Caching**: In-memory token caching with expiration
- **Fallback**: Basic validation when API is unavailable

### ✅ TikTok & Facebook Support
- **URL Validation**: Enhanced URL parsing and validation
- **Embed Generation**: Platform-specific embed URL generation
- **Scraping Ready**: Foundation for browser automation scraping

### ✅ Stream Scraper Service
- **Browser Automation Foundation**: Ready for Electron integration
- **Rate Limiting**: Basic rate limiting implementation
- **Error Handling**: Comprehensive error handling with retries
- **Platform Support**: YouTube and Twitch scraping implementations

### ✅ Enhanced EmbedPlayer
- **Validation States**: Loading states for social stream validation
- **Dynamic URLs**: Uses validated embed URLs from services
- **Error Handling**: Comprehensive error types and retry logic
- **User Experience**: Smooth transitions and loading indicators

## Configuration

### Environment Variables

Add these to your `.env.local` file:

```bash
# YouTube Data API v3
YOUTUBE_API_KEY=your_youtube_api_key_here

# Twitch API
TWITCH_CLIENT_ID=your_twitch_client_id_here
TWITCH_CLIENT_SECRET=your_twitch_client_secret_here

# Facebook Graph API (optional)
FACEBOOK_APP_ID=your_facebook_app_id_here
FACEBOOK_APP_SECRET=your_facebook_app_secret_here

# Stream scraping settings
ENABLE_STREAM_SCRAPING=true
SCRAPING_TIMEOUT=10000
```

### API Setup

#### YouTube Data API v3
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable YouTube Data API v3
4. Create credentials (API Key)
5. Add the API key to your environment

#### Twitch API
1. Go to [Twitch Developer Console](https://dev.twitch.tv/console)
2. Register a new application
3. Get Client ID and Client Secret
4. Add credentials to your environment

## Usage Examples

### Basic Social Stream Validation

```typescript
import { SocialStreamService } from '@/lib/services/social-stream-service';

// Validate a YouTube URL
const result = await SocialStreamService.validateSocialStreamUrl(
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
);

if (result.isValid && result.metadata) {
  console.log('Platform:', result.metadata.platform);
  console.log('Embed URL:', result.metadata.embedUrl);
  console.log('Is Live:', result.metadata.isLive);
  console.log('Title:', result.metadata.title);
  console.log('Viewer Count:', result.metadata.viewerCount);
}
```

### Creating Social Streams

```typescript
// Create a stream from social media URL
const streamResult = await SocialStreamService.createSocialStream(
  'https://www.twitch.tv/ninja',
  'Custom Stream Title'
);

if (streamResult.success && streamResult.stream) {
  // Use the stream object
  console.log('Stream created:', streamResult.stream);
}
```

### Using Enhanced EmbedPlayer

```tsx
import { EmbedPlayer } from '@/components/video/EmbedPlayer';

// The EmbedPlayer automatically handles social stream validation
<EmbedPlayer
  stream={{
    id: 'social_stream_1',
    title: 'Social Stream',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    type: 'social-stream',
    status: 'live'
  }}
  autoplay={true}
  muted={true}
  onLoad={() => console.log('Stream loaded')}
  onError={(error) => console.error('Stream error:', error)}
/>
```

## Error Handling

The system includes comprehensive error handling:

### Error Types
- `validation_failed` - URL validation failed
- `api_error` - API request failed
- `network_error` - Network connectivity issues
- `rate_limit` - API rate limit exceeded
- `auth_error` - Authentication failed

### Fallback Mechanisms
1. **API Unavailable**: Falls back to basic URL validation
2. **Rate Limiting**: Implements exponential backoff
3. **Network Issues**: Retry logic with configurable attempts
4. **Invalid URLs**: Clear error messages for debugging

## Performance Considerations

### API Rate Limiting
- YouTube: 10,000 units per day (default quota)
- Twitch: 800 requests per minute per client ID
- Token caching reduces API calls

### Caching Strategy
- Twitch tokens cached in memory with expiration
- Could be extended to Redis for production
- Metadata caching for frequently accessed streams

### Browser Automation
- Stream scraper service ready for Electron integration
- Rate limiting prevents abuse
- Configurable timeouts and retries

## Future Enhancements

### Planned Features
1. **Advanced Scraping**: Full browser automation with Puppeteer/Electron
2. **Real-time Updates**: WebSocket connections for live metadata updates
3. **Analytics**: Stream performance and viewer analytics
4. **Caching Layer**: Redis integration for production deployments
5. **Health Monitoring**: Service health checks and monitoring

### Platform Extensions
1. **Instagram Live**: API integration when available
2. **Twitter Spaces**: Audio stream support
3. **LinkedIn Live**: Professional streaming support
4. **Custom RTMP**: Direct RTMP stream integration

## Testing

### Running Tests

```bash
# TypeScript compilation
npx tsc --noEmit

# ESLint checks
npx eslint src/ --ext .ts,.tsx

# Test social stream service
npm run test:social-streams
```

### Test Coverage
- URL validation for all platforms
- API integration with mock responses
- Error handling scenarios
- Fallback mechanism testing

## Troubleshooting

### Common Issues

1. **API Keys Not Working**
   - Verify API keys are correctly set in environment
   - Check API quotas and limits
   - Ensure APIs are enabled in respective consoles

2. **CORS Issues**
   - Twitch requires proper parent domain configuration
   - YouTube embeds need origin parameter

3. **Rate Limiting**
   - Implement exponential backoff
   - Consider caching strategies
   - Monitor API usage

### Debug Mode

Enable debug logging by setting:
```bash
DEBUG=social-streams
```

## Security Considerations

1. **API Keys**: Store securely, never commit to version control
2. **Rate Limiting**: Implement proper rate limiting to prevent abuse
3. **Input Validation**: All URLs are validated before processing
4. **Error Handling**: Sensitive information not exposed in error messages

## Contributing

When adding new platform support:

1. Create platform-specific service in `src/lib/services/`
2. Add TypeScript interfaces in `src/lib/types/social-stream-types.ts`
3. Update main `SocialStreamService` with new platform
4. Add comprehensive tests
5. Update documentation

## License

This implementation follows the same license as the UnTelevised Live project.
